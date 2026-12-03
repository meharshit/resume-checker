export {
  ROLES,
  getRole,
  assertWeights,
  type RoleId,
  type RoleDefinition,
  type RoleWeights,
} from "./roles.js";

export const CATEGORY_IDS = [
  "clarity",
  "structure",
  "technical",
  "impact",
  "ats",
] as const;

export type CategoryId = (typeof CATEGORY_IDS)[number];

export const CATEGORY_META: Record<
  CategoryId,
  { label: string; description: string }
> = {
  clarity: {
    label: "Content Clarity",
    description:
      "Can a recruiter follow the work without guessing acronyms or jargon?",
  },
  structure: {
    label: "Structure & Scannability",
    description:
      "Clean sections, short bullets, bold keywords, and a layout ATS and humans can scan in seconds.",
  },
  technical: {
    label: "Technical Depth",
    description:
      "Evidence you can work in the stack for this role - tools and systems, not only ‘wrote content’.",
  },
  impact: {
    label: "Impact & Metrics",
    description:
      "Outcomes with numbers appropriate to the role: tickets, win rate, dollars, adoption, or timelines.",
  },
  ats: {
    label: "ATS Alignment",
    description:
      "Parseable text, expected sections, keyword overlap with the role or job description, and clean contact details.",
  },
};

export function gradeBand(score: number): {
  grade: string;
  label: string;
} {
  if (score >= 90) return { grade: "A", label: "Excellent" };
  if (score >= 80) return { grade: "B", label: "Strong" };
  if (score >= 70) return { grade: "C", label: "Solid" };
  if (score >= 60) return { grade: "D", label: "Needs work" };
  return { grade: "F", label: "Rewrite focus" };
}

export const RUBRIC_VERSION = "0.2.0";
