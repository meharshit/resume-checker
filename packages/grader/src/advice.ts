/**
 * Specific, evidence-backed suggestions for resume grading.
 * Never emit vague cheerleading ("looks solid", "keep doing X").
 */
import type { ResumeSignals } from "./signals.js";

export type AdviceItem = {
  tip: string;
  evidence?: string;
  rewrite?: string;
};

function quote(line: string, max = 100): string {
  const clean = line.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1)}…`;
}

function withEvidence(tip: string, evidence?: string, rewrite?: string): string {
  const parts = [tip];
  if (evidence) parts.push(`Found: “${quote(evidence)}”`);
  if (rewrite) parts.push(`Rewrite to: “${rewrite}”`);
  return parts.join(" ");
}

function rewriteTaskBullet(line: string): string {
  const stripped = line.replace(/^[-•*●▪▸►]\s*/, "").trim();
  const lower = stripped.toLowerCase();

  if (lower.startsWith("wrote ") || lower.startsWith("created ")) {
    const rest = stripped.replace(/^(wrote|created)\s+/i, "");
    return `Cut [metric] by [N%] by shipping ${rest} that [who] used for [outcome]`;
  }
  if (lower.startsWith("maintained ") || lower.startsWith("updated ")) {
    const rest = stripped.replace(/^(maintained|updated)\s+/i, "");
    return `Kept ${rest} current across [N] releases, reducing [stale-doc / support] issues by [N%]`;
  }
  if (lower.startsWith("managed ") || lower.includes("responsible for")) {
    return `Owned ${stripped.replace(/^.*?\bfor\s+/i, "")} end-to-end; shipped [N] updates that improved [adoption / time-to-value] by [N%]`;
  }
  if (lower.startsWith("helped ") || lower.startsWith("assisted ") || lower.startsWith("worked on ")) {
    return `Partnered with [team] on ${stripped.replace(/^(helped with|helped|assisted with|assisted|worked on)\s+/i, "")}; result: [metric]`;
  }
  return `Turn “${quote(stripped, 60)}” into: action + system + measurable result for a named audience`;
}

export function clarityAdvice(signals: ResumeSignals): AdviceItem[] {
  const items: AdviceItem[] = [];
  const longest = [...signals.lines].sort((a, b) => b.length - a.length)[0];
  const avgLine =
    signals.lines.reduce((sum, line) => sum + line.length, 0) /
    Math.max(signals.lines.length, 1);

  if (avgLine > 180 && longest) {
    items.push({
      tip: `Split this ${longest.length}-character line into two bullets (claim + proof).`,
      evidence: longest,
      rewrite: `${quote(longest, 70)} → [outcome]. [How/tooling that produced it].`,
    });
  }

  if (signals.unexplainedAcronyms.length) {
    const sample = signals.unexplainedAcronyms.slice(0, 4);
    const first = sample[0];
    const lineWithAcronym = signals.lines.find((line) =>
      new RegExp(`\\b${first}\\b`).test(line),
    );
    items.push({
      tip: `Spell out ${sample.join(", ")} on first use (e.g. “${first} (full phrase)”). Recruiters outside your niche will bounce.`,
      evidence: lineWithAcronym,
      rewrite: lineWithAcronym
        ? lineWithAcronym.replace(
            new RegExp(`\\b${first}\\b`),
            `${first} ([expand once])`,
          )
        : undefined,
    });
  }

  const jargonHeavy = signals.lines.filter((line) => {
    const hits = (line.match(/\b[A-Z]{2,6}\b/g) ?? []).length;
    return hits >= 3 && !/\b(\d+%|reduced|increased|cut|saved)\b/i.test(line);
  });
  if (jargonHeavy[0]) {
    items.push({
      tip: "This bullet stacks acronyms without saying who benefited or what changed. Add audience + outcome.",
      evidence: jargonHeavy[0],
      rewrite: `${quote(jargonHeavy[0], 55)} for [developers/support], cutting [metric] by [N%]`,
    });
  }

  if (!items.length && signals.impactBullets[0]) {
    items.push({
      tip: "Clarity is earned here because the outcome is explicit - keep this pattern on weaker bullets.",
      evidence: signals.impactBullets[0],
    });
  }

  return items.slice(0, 3);
}

export function structureAdvice(
  signals: ResumeSignals,
  requiredSections: string[],
  presentSections: string[],
): AdviceItem[] {
  const items: AdviceItem[] = [];
  const missing = requiredSections.filter((s) => !presentSections.includes(s));

  if (missing.length) {
    items.push({
      tip: `Add these exact headings so ATS maps fields correctly: ${missing
        .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
        .join(", ")}. Creative titles like “What I do” often fail parsers.`,
    });
  }

  if (signals.bullets.length < 6) {
    const prose = signals.lines.find(
      (line) =>
        line.length > 90 &&
        !/^[-•*]/.test(line) &&
        !/^(summary|experience|skills|education)\b/i.test(line),
    );
    items.push({
      tip: `Only ${signals.bullets.length} bullet(s) detected. Convert paragraph experience into 3–5 bullets per role.`,
      evidence: prose,
      rewrite: prose
        ? `- ${quote(prose, 80)}`
        : "- [Action] [system] for [audience], resulting in [metric]",
    });
  }

  if (signals.wordCount < 220) {
    items.push({
      tip: `Body is only ${signals.wordCount} words - too thin for senior screeners. Add 4–6 bullets with tools + metrics under the latest role.`,
    });
  } else if (signals.wordCount > 1200) {
    items.push({
      tip: `Body is ${signals.wordCount} words. Cut older roles to 2 bullets each and drop duties that lack metrics.`,
      evidence: signals.taskOnlyBullets[0],
    });
  }

  if (signals.urls.length > 8) {
    items.push({
      tip: `Header has ${signals.urls.length} URLs. Collapse to one line: email | phone | LinkedIn | portfolio.`,
      evidence: signals.urls.slice(0, 3).join(" · "),
      rewrite: "name@email.com | +1-555-0100 | linkedin.com/in/you | github.com/you",
    });
  }

  return items.slice(0, 3);
}

export function technicalAdvice(
  signals: ResumeSignals,
  matched: string[],
  missing: string[],
  roleLabel: string,
  depthSignals: string[],
  impactExamples: string[],
): AdviceItem[] {
  const items: AdviceItem[] = [];
  const depthHit = depthSignals.filter((signal) =>
    signals.lower.includes(signal.toLowerCase()),
  );

  if (missing.length) {
    const top = missing.slice(0, 5);
    const hostBullet =
      signals.impactBullets[0] ||
      signals.bullets[0] ||
      signals.lines.find((l) => l.length > 40);
    items.push({
      tip: `For ${roleLabel}, these high-value terms are missing: ${top.join(", ")}. Add them only where you truly used them.`,
      evidence: hostBullet,
      rewrite: hostBullet
        ? `${quote(hostBullet, 70)} using ${top.slice(0, 2).join(" and ")}`
        : impactExamples[0] ??
          `Built [artifact] with ${top.slice(0, 2).join(" and ")}, improving [metric]`,
    });
  }

  if (depthHit.length < 2) {
    items.push({
      tip: `${roleLabel} depth signals are thin (found: ${depthHit.join(", ") || "none"}). Prefer experience proof of: ${depthSignals.slice(0, 5).join(", ")}.`,
      rewrite: impactExamples[0],
    });
  }

  const skillsOnly =
    /\bskills\b/i.test(signals.text) &&
    depthHit.every((signal) => !signals.bullets.join("\n").toLowerCase().includes(signal));
  if (skillsOnly && matched.length) {
    items.push({
      tip: `“${matched.slice(0, 3).join(", ")}” appear as skills but not in experience bullets. Move 1–2 into a shipped-work bullet.`,
      evidence: signals.bullets[0],
      rewrite: `- Shipped [artifact] with ${matched.slice(0, 2).join(" / ")}, used by [audience] to [outcome]`,
    });
  }

  if (!matched.length) {
    items.push({
      tip: `No ${roleLabel} stack keywords found.`,
      rewrite: impactExamples[0] ?? `Add ${roleLabel} tools and systems you actually used.`,
    });
  }

  if (!items.length && matched.length) {
    items.push({
      tip: `Stack proof is present (${matched.slice(0, 5).join(", ")}). Pair each tool with a ${roleLabel}-relevant metric in the same bullet.`,
      evidence: signals.bullets.find((b) =>
        matched.some((m) => b.toLowerCase().includes(m.toLowerCase())),
      ),
      rewrite: impactExamples[0],
    });
  }

  return items.slice(0, 3);
}

export function impactAdvice(
  signals: ResumeSignals,
  impactExamples: string[],
  weakTaskVerbs: string[],
): AdviceItem[] {
  const items: AdviceItem[] = [];
  const example = impactExamples[0] ?? "Action + artifact + measurable result for a named audience";

  const weakHits = signals.lines.filter((line) =>
    weakTaskVerbs.some((verb) => line.toLowerCase().includes(verb.toLowerCase())),
  );

  for (const line of weakHits.slice(0, 2)) {
    items.push({
      tip: "This line matches a weak task pattern for this role. Replace with a role-specific outcome.",
      evidence: line,
      rewrite: example,
    });
  }

  for (const line of signals.taskOnlyBullets.slice(0, 2)) {
    if (weakHits.includes(line)) continue;
    items.push({
      tip: "This bullet describes activity, not outcome. Hiring managers filter task verbs first.",
      evidence: line,
      rewrite: rewriteTaskBullet(line),
    });
  }

  if (signals.metrics.length < 3) {
    items.push({
      tip: `Only ${signals.metrics.length} numeric marker(s) found. Use metrics that matter for this role.`,
      evidence: signals.bullets[0] || signals.taskOnlyBullets[0],
      rewrite: `- ${example}`,
    });
  }

  if (
    signals.impactBullets.length > 0 &&
    signals.taskOnlyBullets.length > signals.impactBullets.length
  ) {
    items.push({
      tip: `Too many bullets describe tasks, not results. Convert the weakest ones before you add new content.`,
      evidence: signals.taskOnlyBullets[0],
      rewrite: example,
    });
  }

  if (!items.length && signals.impactBullets[0]) {
    items.push({
      tip: "Strong before/after metric - duplicate this shape on every role’s top bullet.",
      evidence: signals.impactBullets[0],
    });
  }

  return items.slice(0, 3);
}

export function atsAdvice(params: {
  signals: ResumeSignals;
  sectionScore: number;
  matched: string[];
  missing: string[];
  jdMode: boolean;
  parseability: number;
}): AdviceItem[] {
  const { signals, sectionScore, matched, missing, jdMode, parseability } = params;
  const items: AdviceItem[] = [];

  if (!signals.email) {
    items.push({
      tip: "No plain-text email detected. ATS contact parsers often miss icon-only or image headers - put email on line 1 as text.",
      rewrite: "you@domain.com | +1-555-0100 | linkedin.com/in/you",
    });
  }

  if (signals.futureDates[0]) {
    items.push({
      tip: "Future or impossible date detected - fix typos before applying (common ATS/recruiter reject signal).",
      evidence: signals.futureDates[0].raw,
      rewrite: "Replace with the real start month/year (e.g. Jun 2024).",
    });
  }

  if (parseability < 70) {
    items.push({
      tip: "Export a single-column, text-based PDF. Tables, text boxes, and two-column layouts often break ATS parsers.",
    });
  }

  if (sectionScore < 70) {
    items.push({
      tip: "Use standard headings: Experience, Skills, Education (and Publications if relevant).",
    });
  }

  if (missing.length) {
    items.push({
      tip: jdMode
        ? `Job-description keyword gaps (add only if truthful): ${missing.slice(0, 8).join(", ")}.`
        : `Role keyword gaps (add only if truthful): ${missing.slice(0, 8).join(", ")}.`,
      evidence: matched.length
        ? `Already matching: ${matched.slice(0, 6).join(", ")}`
        : undefined,
      rewrite: `- Delivered [work] with ${missing.slice(0, 2).join(" and ")} for [audience], improving [metric]`,
    });
  }

  return items.slice(0, 3);
}

export function formatAdvice(items: AdviceItem[]): string[] {
  return items.map((item) => withEvidence(item.tip, item.evidence, item.rewrite));
}

export function personalizedQuickTips(
  signals: ResumeSignals,
  missingKeywords: string[],
  taskBullet?: string,
): { title: string; body: string }[] {
  const tips: { title: string; body: string }[] = [];

  if (taskBullet) {
    tips.push({
      title: "Fix this task bullet first",
      body: withEvidence(
        "Replace activity language with a measurable result.",
        taskBullet,
        rewriteTaskBullet(taskBullet),
      ),
    });
  } else if (signals.impactBullets[0]) {
    tips.push({
      title: "Reuse your best impact pattern",
      body: withEvidence(
        "Put this shape on the first bullet of every role.",
        signals.impactBullets[0],
      ),
    });
  }

  if (missingKeywords.length) {
    tips.push({
      title: "Close the top keyword gaps",
      body: `Weave these in where truthful: ${missingKeywords.slice(0, 6).join(", ")}. Prefer experience bullets over a stuffed skills list.`,
    });
  } else {
    tips.push({
      title: "Keep ATS headings boring",
      body: "Experience / Skills / Education parse more reliably than creative labels. Keep contact info as plain text.",
    });
  }

  if (signals.metrics.length < 3) {
    tips.push({
      title: "Add three hard numbers",
      body: "Target: support volume, time-to-first-success, and adoption or coverage. Example: “Cut time to first API call 60% with a revised quickstart.”",
    });
  } else if (signals.unexplainedAcronyms.length) {
    tips.push({
      title: "Expand niche acronyms once",
      body: `Define on first use: ${signals.unexplainedAcronyms.slice(0, 4).join(", ")}. After that, the short form is fine.`,
    });
  } else {
    tips.push({
      title: "Lead with audience + outcome",
      body: "Each top bullet should answer: who used it, what changed, by how much.",
    });
  }

  return tips.slice(0, 3);
}
