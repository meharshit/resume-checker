/**
 * Resume / ATS grading engine.
 * Role packs change weights, keywords, depth signals, advice, and examples.
 */
import {
  CATEGORY_META,
  getRole,
  gradeBand,
  RUBRIC_VERSION,
  type CategoryId,
  type RoleDefinition,
} from "@tw-resume-grader/rubric";
import {
  atsAdvice,
  clarityAdvice,
  formatAdvice,
  impactAdvice,
  personalizedQuickTips,
  structureAdvice,
  technicalAdvice,
} from "./advice.js";
import {
  findCountry,
  formatMoney,
  getCurrency,
  positionAgainstBand,
  positionLabel,
  type CountryOption,
} from "./markets.js";
import type { SalaryMarket } from "./types.js";
import {
  extractJdKeywords,
  extractSignals,
  keywordCoverage,
  type ResumeSignals,
} from "./signals.js";
import type { CategoryResult, GradeRequest, GradeResult } from "./types.js";

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function scoreClarity(signals: ResumeSignals): CategoryResult {
  let score = 68;
  const avgLine =
    signals.lines.reduce((sum, line) => sum + line.length, 0) /
    Math.max(signals.lines.length, 1);

  if (avgLine <= 130) score += 10;
  else if (avgLine <= 180) score += 4;
  else score -= 8;

  if (signals.unexplainedAcronyms.length === 0) score += 12;
  else if (signals.unexplainedAcronyms.length <= 2) score += 4;
  else score -= 10;

  if (/\b(users?|developers?|customers?|support|adoption|patients?|funders?|win rate)\b/i.test(signals.text)) {
    score += 6;
  }

  return {
    id: "clarity",
    label: CATEGORY_META.clarity.label,
    score: clamp(score),
    summary: CATEGORY_META.clarity.description,
    tips: formatAdvice(clarityAdvice(signals)),
  };
}

function scoreStructure(
  signals: ResumeSignals,
  role: RoleDefinition,
): CategoryResult & { sectionScore: number } {
  const present = role.sections.filter((section) =>
    signals.sectionsFound.includes(section),
  );
  const sectionScore = clamp(
    (present.length / Math.max(role.sections.length, 1)) * 100,
  );

  let score = 45 + sectionScore * 0.35;
  if (signals.bullets.length >= 6) score += 12;
  else score -= 8;

  if (signals.wordCount >= 280 && signals.wordCount <= 900) score += 12;
  else if (signals.wordCount < 220) score -= 12;
  else if (signals.wordCount > 1200) score -= 10;

  if (signals.urls.length > 8) score -= 8;

  return {
    id: "structure",
    label: CATEGORY_META.structure.label,
    score: clamp(score),
    summary: CATEGORY_META.structure.description,
    tips: formatAdvice(structureAdvice(signals, role.sections, present)),
    sectionScore,
  };
}

function scoreTechnical(
  signals: ResumeSignals,
  role: RoleDefinition,
): CategoryResult & { matched: string[]; missing: string[] } {
  const coverage = keywordCoverage(signals.text, role.keywords.slice(0, 18));
  let score = 38 + coverage.ratio * 50;

  const depthHits = role.depthSignals.filter((signal) =>
    signals.lower.includes(signal.toLowerCase()),
  );
  score += Math.min(depthHits.length, 5) * 4;
  if (depthHits.length < 2) score -= 8;
  if (coverage.matched.length < 4) score -= 4;

  return {
    id: "technical",
    label: CATEGORY_META.technical.label,
    score: clamp(score),
    summary: `${CATEGORY_META.technical.description} For ${role.label}: ${role.depthSignals.slice(0, 5).join(", ")}.`,
    tips: formatAdvice(
      technicalAdvice(
        signals,
        coverage.matched,
        coverage.missing,
        role.label,
        role.depthSignals,
        role.impactExamples,
      ),
    ),
    matched: coverage.matched,
    missing: coverage.missing,
  };
}

function scoreImpact(
  signals: ResumeSignals,
  role: RoleDefinition,
): CategoryResult {
  const metricCount = signals.metrics.length;
  const impactCount = signals.impactBullets.length;
  const taskOnly = signals.taskOnlyBullets.length;
  const weakHits = signals.lines.filter((line) =>
    role.weakTaskVerbs.some((verb) =>
      line.toLowerCase().includes(verb.toLowerCase()),
    ),
  ).length;

  let score = 35;
  score += Math.min(metricCount, 10) * 4;
  score += Math.min(impactCount, 8) * 4;
  score -= Math.min(taskOnly, 8) * 3;
  score -= Math.min(weakHits, 4) * 4;

  if (/\b(from\s+\d+.+\bto\s+\d+|\d+%.+|\bticket|\bwin rate|\$\d)/i.test(signals.text)) {
    score += 6;
  }

  return {
    id: "impact",
    label: CATEGORY_META.impact.label,
    score: clamp(score),
    summary: `${CATEGORY_META.impact.description} ${role.label} example: ${role.impactExamples[0]}`,
    tips: formatAdvice(
      impactAdvice(signals, role.impactExamples, role.weakTaskVerbs),
    ),
  };
}

function scoreAts(params: {
  signals: ResumeSignals;
  sectionScore: number;
  role: RoleDefinition;
  jdKeywords: string[];
}): CategoryResult & {
  parseability: number;
  keywords: number;
  matchedKeywords: string[];
  missingKeywords: string[];
} {
  const { signals, sectionScore, role, jdKeywords } = params;

  let parseability = 50;
  if (signals.charCount >= 500) parseability += 15;
  else parseability -= 15;
  if (signals.email) parseability += 12;
  if (signals.phone) parseability += 6;
  if (signals.linkedin || signals.github) parseability += 6;
  if (signals.wordCount >= 200) parseability += 6;
  if (signals.futureDates.length) parseability -= 8;
  parseability = clamp(parseability);

  const target = [
    ...new Set([
      ...(jdKeywords.length ? jdKeywords.slice(0, 20) : []),
      ...role.keywords.slice(0, jdKeywords.length ? 10 : 16),
    ]),
  ];
  const coverage = keywordCoverage(signals.text, target);
  const keywords = clamp(coverage.ratio * 100);
  const score = clamp(parseability * 0.35 + sectionScore * 0.3 + keywords * 0.35);

  return {
    id: "ats",
    label: CATEGORY_META.ats.label,
    score,
    summary: `${CATEGORY_META.ats.description} Active role pack: ${role.label}.`,
    tips: formatAdvice(
      atsAdvice({
        signals,
        sectionScore,
        matched: coverage.matched,
        missing: coverage.missing,
        jdMode: jdKeywords.length > 0,
        parseability,
      }),
    ),
    parseability,
    keywords,
    matchedKeywords: coverage.matched,
    missingKeywords: coverage.missing.slice(0, 12),
  };
}

function buildStrengths(
  categories: CategoryResult[],
  signals: ResumeSignals,
  matched: string[],
  role: RoleDefinition,
): string[] {
  const byId = Object.fromEntries(categories.map((c) => [c.id, c])) as Record<
    CategoryId,
    CategoryResult
  >;
  const out: string[] = [];

  if (byId.technical.score >= 82 && matched.length) {
    out.push(
      `${role.label} stack proof: ${matched.slice(0, 5).join(", ")}.`,
    );
  }
  if (byId.impact.score >= 82 && signals.impactBullets[0]) {
    out.push(
      `Impact-led writing: “${signals.impactBullets[0].replace(/\s+/g, " ").slice(0, 100)}”`,
    );
  }
  if (byId.clarity.score >= 82 && signals.unexplainedAcronyms.length === 0) {
    out.push("Acronym hygiene is clean for non-specialist screeners.");
  }
  if (byId.ats.score >= 82 && signals.email) {
    out.push(
      `ATS contact + sections parse cleanly (sections: ${signals.sectionsFound.slice(0, 4).join(", ")}).`,
    );
  }
  if (!out.length) {
    const weakest = [...categories].sort((a, b) => a.score - b.score)[0];
    out.push(
      `Usable base for ${role.label} - biggest lift is ${weakest.label} (${weakest.score}/100).`,
    );
  }
  return out.slice(0, 4);
}

function buildImprovements(categories: CategoryResult[]): string[] {
  return [...categories]
    .sort((a, b) => a.score - b.score)
    .flatMap((category) => category.tips.slice(0, 1))
    .filter(Boolean)
    .slice(0, 3);
}

function companyAdvice(
  company: string | undefined,
  role: RoleDefinition,
  score: number,
  missingKeywords: string[],
  bestImpact?: string,
): string | undefined {
  if (!company?.trim()) return undefined;
  const name = company.trim();
  if (missingKeywords.length) {
    return `For ${name} ${role.label} roles, close these gaps first (only if truthful): ${missingKeywords
      .slice(0, 6)
      .join(", ")}. ${
      bestImpact
        ? `Lead with: “${bestImpact.replace(/\s+/g, " ").slice(0, 110)}”.`
        : `Model after: “${role.impactExamples[0]}”.`
    }`;
  }
  if (score >= 85) {
    return `Strong fit for ${name} ${role.label}. Mirror their JD language in the summary and keep this impact line first: “${(
      bestImpact ?? role.impactExamples[0]
    )
      .replace(/\s+/g, " ")
      .slice(0, 110)}”.`;
  }
  return `Competitive for ${name} ${role.label} after promoting a quantified bullet and aligning to: ${role.depthSignals.slice(0, 4).join(", ")}.`;
}

function salaryAdvice(params: {
  salary?: string;
  currencyCode?: string;
  countryCode?: string;
  score: number;
  industry?: string;
  impactCount: number;
  matchedCount: number;
  roleLabel: string;
}): string | undefined {
  const {
    salary,
    currencyCode,
    countryCode,
    score,
    industry,
    impactCount,
    matchedCount,
    roleLabel,
  } = params;
  if (!salary?.trim()) return undefined;

  const currency = getCurrency(currencyCode);
  const country = findCountry(countryCode);
  const numeric = Number(String(salary).replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(numeric) || numeric <= 0) {
    const example = country
      ? formatMoney(country.seniorCashHint.mid, getCurrency(country.defaultCurrency))
      : formatMoney(150000, currency);
    return `Enter a numeric target in ${currency.code} (for example ${example}).`;
  }

  const pretty = formatMoney(numeric, currency);
  const industryBit = industry?.trim() ? ` in ${industry.trim()}` : "";
  const evidence =
    score >= 85 && impactCount >= 3 && matchedCount >= 5
      ? "Your resume already shows measurable outcomes and the right tools for this ask."
      : score >= 75
        ? "You are close. Add a few more hard numbers and role keywords before anchoring this high."
        : "Your resume does not yet show enough measured results to defend this number in interviews.";

  if (!country) {
    return `Target ${pretty}${industryBit}. Pick a country so we can compare this against a local senior cash band. ${evidence}`;
  }

  const band = country.seniorCashHint;
  const localCurrency = getCurrency(country.defaultCurrency);
  const bandLine = `Local senior cash guide for ${country.label}: ${formatMoney(band.low, localCurrency)} to ${formatMoney(band.high, localCurrency)} (rough, role-dependent).`;

  if (currency.code !== country.defaultCurrency) {
    return `${pretty}${industryBit} is quoted in ${currency.code}, but ${country.label} bands are usually in ${country.defaultCurrency}. Switch the currency (or convert the number) for a fair local read. ${country.equityNorm} ${evidence} ${bandLine}`;
  }

  const position = positionAgainstBand(numeric, band);
  let stance: string;
  if (position === "below") {
    stance = `${pretty}${industryBit} sits under typical senior cash in ${country.label}. Fine for mid-level; stretch only if the company is brand-name or equity-heavy.`;
  } else if (position === "around-mid") {
    stance = `${pretty}${industryBit} is around a solid senior cash ask in ${country.label}.`;
  } else if (position === "stretch") {
    stance = `${pretty}${industryBit} is a stretch senior ask in ${country.label}. Defend it with metrics and stack proof.`;
  } else {
    stance = `${pretty}${industryBit} is top-of-market cash for many ${roleLabel} roles in ${country.label}. Expect pushback unless the resume clearly reads staff-level.`;
  }

  return `${stance} ${country.equityNorm} ${evidence} ${bandLine}`;
}

function marketAdviceFor(country: CountryOption): string {
  const local = getCurrency(country.defaultCurrency);
  const band = country.seniorCashHint;
  return `${country.marketNote} ${country.equityNorm} Local senior cash guide: ${formatMoney(band.low, local)} · ${formatMoney(band.mid, local)} · ${formatMoney(band.high, local)}.`;
}

export function buildSalaryMarket(params: {
  country?: CountryOption;
  currencyCode: string;
  salary?: string;
}): SalaryMarket | undefined {
  const { country, currencyCode, salary } = params;
  if (!country) return undefined;

  const currency = getCurrency(currencyCode);
  const numeric = Number(String(salary ?? "").replace(/[^0-9.]/g, ""));
  const hasAsk = Number.isFinite(numeric) && numeric > 0;
  const comparable =
    hasAsk && currency.code === country.defaultCurrency ? numeric : undefined;
  const position =
    comparable !== undefined
      ? positionAgainstBand(comparable, country.seniorCashHint)
      : undefined;

  return {
    countryLabel: country.label,
    currencyCode: country.defaultCurrency,
    band: country.seniorCashHint,
    yourAsk: hasAsk ? numeric : undefined,
    position,
    positionLabel: position ? positionLabel(position) : undefined,
    bandBasis: country.bandBasis,
    sources: country.sources,
  };
}

export function gradeHeuristic(input: GradeRequest): GradeResult {
  const raw = (input.text ?? "").trim();
  if (raw.length < 80) {
    throw new Error(
      "Resume text is too short to grade. Upload a text-based PDF or DOCX (not a scan).",
    );
  }

  const role = getRole(input.role ?? "technical-writer");
  const signals = extractSignals(raw);
  const jdKeywords = input.jobDescription?.trim()
    ? extractJdKeywords(input.jobDescription)
    : [];

  const clarity = scoreClarity(signals);
  const structure = scoreStructure(signals, role);
  const technical = scoreTechnical(signals, role);
  const impact = scoreImpact(signals, role);
  const ats = scoreAts({
    signals,
    sectionScore: structure.sectionScore,
    role,
    jdKeywords,
  });

  const categories: CategoryResult[] = [
    clarity,
    structure,
    technical,
    impact,
    ats,
  ];

  const overallScore = clamp(
    categories.reduce(
      (sum, category) =>
        sum + category.score * (role.weights[category.id] / 100),
      0,
    ),
  );
  const band = gradeBand(overallScore);
  const country = findCountry(input.country);
  const currency = getCurrency(
    input.currency ?? country?.defaultCurrency ?? "USD",
  );

  return {
    overallScore,
    grade: band.grade,
    ratingLabel: band.label,
    engine: "heuristic",
    rubricVersion: RUBRIC_VERSION,
    roleId: role.id,
    roleLabel: role.label,
    roleBlurb: role.blurb,
    categoryWeights: role.weights,
    countryCode: country?.code,
    countryLabel: country?.label,
    currencyCode: currency.code,
    categories,
    strengths: buildStrengths(categories, signals, technical.matched, role),
    priorityImprovements: buildImprovements(categories),
    companyAdvice: companyAdvice(
      input.company,
      role,
      overallScore,
      ats.missingKeywords,
      signals.impactBullets[0],
    ),
    salaryAdvice: salaryAdvice({
      salary: input.salary,
      currencyCode: currency.code,
      countryCode: country?.code,
      score: overallScore,
      industry: input.industry,
      impactCount: signals.impactBullets.length,
      matchedCount: technical.matched.length,
      roleLabel: role.label,
    }),
    marketAdvice: country ? marketAdviceFor(country) : undefined,
    salaryMarket: buildSalaryMarket({
      country,
      currencyCode: currency.code,
      salary: input.salary,
    }),
    ats: {
      parseability: ats.parseability,
      sections: structure.sectionScore,
      keywords: ats.keywords,
      matchedKeywords: ats.matchedKeywords,
      missingKeywords: ats.missingKeywords,
    },
    quickTips: personalizedQuickTips(
      signals,
      ats.missingKeywords,
      signals.taskOnlyBullets[0],
    ),
  };
}
