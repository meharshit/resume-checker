import type { CategoryId, RoleId } from "@tw-resume-grader/rubric";
import type { CountryCode, CurrencyCode, MarketSource } from "./markets.js";

export type GradeRequest = {
  text: string;
  role?: RoleId | string;
  company?: string;
  salary?: string;
  currency?: CurrencyCode | string;
  country?: CountryCode | string;
  industry?: string;
  jobDescription?: string;
  /** When true, skip Gemini/Groq and return heuristic only (fast path). */
  skipLlm?: boolean;
};

export type SalaryMarket = {
  countryLabel: string;
  currencyCode: string;
  band: { low: number; mid: number; high: number };
  yourAsk?: number;
  position?: "below" | "around-mid" | "stretch" | "top";
  positionLabel?: string;
  bandBasis: string;
  sources: MarketSource[];
};

export type CategoryResult = {
  id: CategoryId;
  label: string;
  score: number;
  summary: string;
  tips: string[];
};

export type AtsBreakdown = {
  parseability: number;
  sections: number;
  keywords: number;
  matchedKeywords: string[];
  missingKeywords: string[];
};

export type GradeResult = {
  overallScore: number;
  grade: string;
  ratingLabel: string;
  engine: "heuristic" | "gemini" | "groq";
  rubricVersion: string;
  roleId: string;
  roleLabel: string;
  roleBlurb: string;
  categoryWeights: Record<CategoryId, number>;
  countryCode?: string;
  countryLabel?: string;
  currencyCode?: string;
  categories: CategoryResult[];
  strengths: string[];
  priorityImprovements: string[];
  companyAdvice?: string;
  salaryAdvice?: string;
  marketAdvice?: string;
  salaryMarket?: SalaryMarket;
  ats: AtsBreakdown;
  quickTips: { title: string; body: string }[];
};
