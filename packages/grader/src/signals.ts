/** Resume-native signal extractors. Not docs/AEO probes. */

export type ResumeSignals = {
  text: string;
  lower: string;
  lines: string[];
  bullets: string[];
  wordCount: number;
  charCount: number;
  email: boolean;
  phone: boolean;
  linkedin: boolean;
  github: boolean;
  urls: string[];
  dates: DateHit[];
  futureDates: DateHit[];
  metrics: string[];
  impactBullets: string[];
  taskOnlyBullets: string[];
  sectionsFound: string[];
  unexplainedAcronyms: string[];
};

export type DateHit = {
  raw: string;
  year: number;
  month?: number;
};

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_RE =
  /(?:\+?\d{1,3}[\s().-]*)?(?:\(?\d{3}\)?[\s().-]*){1,2}\d{3,4}(?:[\s-]?\d{4})?|\+\d{10,15}/;
const URL_RE = /https?:\/\/[^\s)]+|www\.[^\s)]+/gi;
const LINKEDIN_RE = /linkedin\.com\/in\/[\w%-]+/i;
const GITHUB_RE = /github\.com\/[\w-]+/i;
const BULLET_RE = /^[-•*●▪▸►]\s+|^\u2022\s+/;
const METRIC_RE =
  /\b\d{1,3}(?:,\d{3})+(?:\.\d+)?%?|\b\d+(?:\.\d+)?%|\b\d+\+\b|\b\d{2,}\b/g;

const MONTHS =
  "jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december";

const DATE_RE = new RegExp(
  `\\b((?:${MONTHS})[.]?\\s+)?(20\\d{2}|19\\d{2})\\b`,
  "gi",
);

const SECTION_MAP: Record<string, RegExp> = {
  contact: /\b(email|phone|linkedin|github|portfolio)\b/i,
  summary: /^\s*(summary|profile|about me|objective|professional summary)\s*$/i,
  experience:
    /^\s*(experience|work experience|professional experience|employment|work history)\s*$/i,
  skills:
    /^\s*(skills|technical skills|core competencies|technologies|tools)\s*$/i,
  education: /^\s*(education|academic|degrees?)\s*$/i,
  publications:
    /^\s*(publications?|writing samples?|selected writing|articles?)\s*$/i,
  projects: /^\s*(projects?|selected projects|key projects)\s*$/i,
  awards: /^\s*(awards?|honors?|recognition)\s*$/i,
  portfolio: /^\s*(portfolio|case studies)\s*$/i,
};

const IMPACT_RE =
  /\b(reduc(?:ed|ing)|increas(?:ed|ing)|improv(?:ed|ing)|cut|grew|saved|boosted|accelerat(?:ed|ing)|decreas(?:ed|ing)|from\s+\d|to\s+\d|\d+%|\d+\s*x\b|before|after|resulting in|led to)\b/i;

const TASK_RE =
  /\b(wrote|created|maintained|updated|edited|managed|responsible for|helped with|worked on|participated in|assisted)\b/i;

const COMMON_ACRONYMS = new Set([
  "API",
  "SDK",
  "CLI",
  "CI",
  "CD",
  "ATS",
  "UX",
  "UI",
  "SEO",
  "AEO",
  "RAG",
  "MCP",
  "LLM",
  "HTML",
  "CSS",
  "SQL",
  "AWS",
  "GCP",
  "USA",
  "EU",
  "UK",
  "PDF",
  "XML",
  "JSON",
  "REST",
  "HTTP",
  "HTTPS",
  "FAQ",
  "PR",
  "PRS",
  "QA",
  "AI",
  "ML",
  "CEO",
  "CTO",
  "VP",
  "CV",
  "HR",
  "IT",
  "OS",
  "IDE",
  "YAML",
  "TOML",
  "NPM",
  "CDN",
  "SSO",
  "OAUTH",
  "JWT",
  "KPI",
  "OKR",
  "SLA",
  "SME",
  "B2B",
  "B2C",
  "SaaS".toUpperCase(),
]);

function monthIndex(raw?: string): number | undefined {
  if (!raw) return undefined;
  const key = raw.toLowerCase().replace(".", "").slice(0, 3);
  const map: Record<string, number> = {
    jan: 1,
    feb: 2,
    mar: 3,
    apr: 4,
    may: 5,
    jun: 6,
    jul: 7,
    aug: 8,
    sep: 9,
    oct: 10,
    nov: 11,
    dec: 12,
  };
  return map[key];
}

export function extractSignals(rawText: string): ResumeSignals {
  const text = rawText.replace(/\u0000/g, " ").replace(/\r/g, "").trim();
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const lower = text.toLowerCase();
  const bullets = lines.filter((line) => BULLET_RE.test(line) || /^[A-Z].{20,}/.test(line) === false && IMPACT_RE.test(line));
  const bulletLines = lines.filter(
    (line) => BULLET_RE.test(line) || line.startsWith("- ") || line.startsWith("• "),
  );

  const dates: DateHit[] = [];
  for (const match of text.matchAll(DATE_RE)) {
    const year = Number(match[2]);
    const month = monthIndex(match[1]?.trim());
    dates.push({ raw: match[0], year, month });
  }

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const futureDates = dates.filter((hit) => {
    if (hit.year > currentYear) return true;
    if (hit.year === currentYear && hit.month && hit.month > currentMonth + 1) {
      return true;
    }
    return false;
  });

  const metrics = [...new Set(text.match(METRIC_RE) ?? [])].slice(0, 40);
  const impactBullets = bulletLines.filter((line) => IMPACT_RE.test(line));
  const taskOnlyBullets = bulletLines.filter(
    (line) => TASK_RE.test(line) && !IMPACT_RE.test(line),
  );

  const sectionsFound: string[] = [];
  for (const [name, pattern] of Object.entries(SECTION_MAP)) {
    if (lines.some((line) => pattern.test(line)) || pattern.test(text)) {
      // Prefer heading-like matches; contact can match body text.
      if (name === "contact") {
        if (EMAIL_RE.test(text) || PHONE_RE.test(text) || LINKEDIN_RE.test(text)) {
          sectionsFound.push(name);
        }
        continue;
      }
      if (lines.some((line) => pattern.test(line))) sectionsFound.push(name);
    }
  }

  const unexplained = new Set<string>();
  for (const match of text.matchAll(/\b([A-Z]{2,6})\b/g)) {
    const token = match[1];
    if (COMMON_ACRONYMS.has(token)) continue;
    // Skip years and lone initials that look like month codes
    if (/^20\d{2}$/.test(token)) continue;
    const defined = new RegExp(
      `${token}\\s*\\(|\\(${token}\\)|${token}\\s+stands\\s+for`,
      "i",
    );
    if (!defined.test(text)) unexplained.add(token);
  }

  return {
    text,
    lower,
    lines,
    bullets: bulletLines,
    wordCount: (text.match(/\b[\w']+\b/g) ?? []).length,
    charCount: text.length,
    email: EMAIL_RE.test(text),
    phone: PHONE_RE.test(text),
    linkedin: LINKEDIN_RE.test(text),
    github: GITHUB_RE.test(text),
    urls: text.match(URL_RE) ?? [],
    dates,
    futureDates,
    metrics,
    impactBullets,
    taskOnlyBullets,
    sectionsFound,
    unexplainedAcronyms: [...unexplained].slice(0, 10),
  };
}

export function keywordCoverage(
  text: string,
  keywords: string[],
): { matched: string[]; missing: string[]; ratio: number } {
  const lower = text.toLowerCase();
  const matched: string[] = [];
  const missing: string[] = [];
  for (const keyword of keywords) {
    const needle = keyword.toLowerCase().trim();
    if (!needle) continue;
    if (lower.includes(needle)) matched.push(keyword);
    else missing.push(keyword);
  }
  const total = matched.length + missing.length || 1;
  return { matched, missing, ratio: matched.length / total };
}

/** Extract likely skill/requirement phrases from a pasted job description. */
export function extractJdKeywords(jobDescription: string): string[] {
  const text = jobDescription.toLowerCase();
  const tokens = text.match(/\b[a-z][a-z0-9+.#/-]{2,}\b/g) ?? [];
  const stop = new Set([
    "the",
    "and",
    "for",
    "with",
    "you",
    "your",
    "will",
    "are",
    "our",
    "this",
    "that",
    "from",
    "have",
    "has",
    "able",
    "work",
    "team",
    "role",
    "job",
    "experience",
    "years",
    "using",
    "across",
    "into",
    "about",
    "must",
    "should",
    "preferred",
    "required",
    "requirements",
    "responsibilities",
    "including",
    "such",
    "ability",
    "strong",
    "excellent",
    "good",
    "etc",
  ]);
  const counts = new Map<string, number>();
  for (const token of tokens) {
    if (stop.has(token) || token.length < 3) continue;
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }

  // Prefer multi-word tech phrases present in JD
  const phrases = [
    "technical writing",
    "docs-as-code",
    "developer experience",
    "api documentation",
    "content design",
    "information architecture",
    "style guide",
    "open source",
    "github actions",
    "user research",
  ].filter((phrase) => text.includes(phrase));

  const ranked = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 30)
    .map(([word]) => word);

  return [...new Set([...phrases, ...ranked])].slice(0, 35);
}
