export type RoleId =
  | "technical-writer"
  | "ux-writer"
  | "grant-writer"
  | "proposal-writer"
  | "medical-writer"
  | "knowledge-manager"
  | "documentation-engineer";

export type RoleWeights = {
  clarity: number;
  structure: number;
  technical: number;
  impact: number;
  ats: number;
};

export type RoleDefinition = {
  id: RoleId;
  label: string;
  blurb: string;
  keywords: string[];
  sections: string[];
  /** Must sum to 100 */
  weights: RoleWeights;
  /** What “technical depth” means for this role */
  depthSignals: string[];
  /** Concrete impact patterns this role should show */
  impactExamples: string[];
  /** Coach brief injected into LLM prompt - changes per role */
  promptFocus: string;
  /** Task verbs that are especially weak for this role */
  weakTaskVerbs: string[];
};

const BASE_SECTIONS = ["summary", "experience", "skills", "education"] as const;

export const ROLES: RoleDefinition[] = [
  {
    id: "technical-writer",
    label: "Technical Writer",
    blurb: "API docs, developer guides, docs-as-code, and product documentation.",
    keywords: [
      "api",
      "openapi",
      "swagger",
      "markdown",
      "docs-as-code",
      "docusaurus",
      "mkdocs",
      "sphinx",
      "git",
      "github actions",
      "ci/cd",
      "sdk",
      "cli",
      "rest",
      "graphql",
      "style guide",
      "information architecture",
      "release notes",
      "tutorial",
      "how-to",
      "reference",
      "developer experience",
      "llms.txt",
      "mcp",
      "rag",
    ],
    sections: [...BASE_SECTIONS, "publications"],
    weights: {
      clarity: 18,
      structure: 18,
      technical: 22,
      impact: 22,
      ats: 20,
    },
    depthSignals: [
      "openapi",
      "ci/cd",
      "github actions",
      "sdk",
      "docs-as-code",
      "docusaurus",
      "vale",
      "swagger",
    ],
    impactExamples: [
      "Reduced support tickets from 100+ to 3–4/week with troubleshooting docs",
      "Cut time to first API call by 60% via a revised quickstart",
    ],
    promptFocus: `Grade as a Technical Writer / docs-as-code hire.
Prioritize: API/reference quality signals, developer audience outcomes, docs toolchain (OpenAPI, CI, static site gens), and measurable support/DX impact.
Reject generic “wrote documentation” bullets. Prefer SDK/API/tutorial evidence.
When rewriting, use developer-facing metrics (tickets, TTFHW, adoption).`,
    weakTaskVerbs: ["wrote documentation", "created docs", "updated pages", "maintained docs"],
  },
  {
    id: "ux-writer",
    label: "UX Writer",
    blurb: "Product UI copy, content design, microcopy, and voice guidelines.",
    keywords: [
      "ux writing",
      "content design",
      "microcopy",
      "voice and tone",
      "user research",
      "figma",
      "design system",
      "accessibility",
      "localization",
      "a/b test",
      "onboarding",
      "error messages",
      "content strategy",
      "wireframe",
      "persona",
      "usability",
      "product copy",
      "empty states",
    ],
    sections: [...BASE_SECTIONS, "portfolio"],
    weights: {
      clarity: 24,
      structure: 18,
      technical: 16,
      impact: 22,
      ats: 20,
    },
    depthSignals: [
      "figma",
      "design system",
      "a/b",
      "accessibility",
      "localization",
      "content design",
      "microcopy",
      "onboarding",
    ],
    impactExamples: [
      "Raised onboarding completion 18% by rewriting activation empty states",
      "Cut support contacts on checkout errors 30% after microcopy redesign",
    ],
    promptFocus: `Grade as a UX Writer / Content Designer hire.
Prioritize: UI microcopy, voice & tone systems, research partnership, accessibility/localization, and product metrics (activation, completion, error recovery).
Portfolio/case-study signals matter. Do not score API/OpenAPI docs as strongly as product UI writing.
Rewrites should name surfaces (onboarding, errors, settings) and UX metrics.`,
    weakTaskVerbs: ["wrote copy", "created content", "updated text", "worked on messaging"],
  },
  {
    id: "grant-writer",
    label: "Grant Writer",
    blurb: "Funding proposals, foundations, and nonprofit narrative grants.",
    keywords: [
      "grant",
      "foundation",
      "nonprofit",
      "proposal",
      "funding",
      "rfp",
      "budget narrative",
      "logic model",
      "outcomes",
      "donor",
      "compliance",
      "nih",
      "nsf",
      "stewardship",
      "letter of inquiry",
      "loi",
      "federal grant",
      "award rate",
    ],
    sections: [...BASE_SECTIONS, "awards"],
    weights: {
      clarity: 20,
      structure: 18,
      technical: 14,
      impact: 28,
      ats: 20,
    },
    depthSignals: [
      "nih",
      "nsf",
      "logic model",
      "budget narrative",
      "foundation",
      "compliance",
      "loi",
      "federal",
    ],
    impactExamples: [
      "Secured $1.2M across 8 foundation awards (62% proposal win rate)",
      "Rewrote NIH narrative; award increased from $180k to $420k",
    ],
    promptFocus: `Grade as a Grant Writer hire.
Prioritize: dollars raised, win rate, funder types (NIH/NSF/foundation), compliance/budget narrative skill, and stewardship.
Technical depth = funder systems and proposal craft, NOT developer tooling.
Rewrites must include $ amounts, win rates, or funder names when possible.`,
    weakTaskVerbs: ["wrote grants", "submitted proposals", "helped with fundraising"],
  },
  {
    id: "proposal-writer",
    label: "Proposal Writer",
    blurb: "RFP responses, sales proposals, and capture writing.",
    keywords: [
      "rfp",
      "proposal",
      "capture",
      "bid",
      "shipley",
      "compliance matrix",
      "win theme",
      "solutioning",
      "pricing narrative",
      "government",
      "enterprise sales",
      "stakeholder",
      "rfi",
      "orals",
      "pink team",
      "red team",
      "win rate",
    ],
    sections: [...BASE_SECTIONS],
    weights: {
      clarity: 18,
      structure: 20,
      technical: 18,
      impact: 26,
      ats: 18,
    },
    depthSignals: [
      "shipley",
      "compliance matrix",
      "win theme",
      "capture",
      "rfp",
      "red team",
      "orals",
      "pricing narrative",
    ],
    impactExamples: [
      "Supported $48M pipeline with 41% RFP win rate across federal bids",
      "Built compliance matrices that cut reviewer risk findings to zero on 3 pursuits",
    ],
    promptFocus: `Grade as a Proposal / Capture Writer hire.
Prioritize: RFP/RFI volume, win rate, Shipley/color-team process, compliance matrices, win themes, and deal size.
Do not overweight product docs or UX microcopy.
Rewrites should cite pursuits won, $ value, or process artifacts.`,
    weakTaskVerbs: ["wrote proposals", "responded to rfps", "supported sales"],
  },
  {
    id: "medical-writer",
    label: "Medical Writer",
    blurb: "Clinical, regulatory, and scientific communication.",
    keywords: [
      "clinical",
      "regulatory",
      "ich",
      "gcp",
      "protocol",
      "csr",
      "pubmed",
      "pharmacology",
      "meddra",
      "ema",
      "fda",
      "manuscript",
      "amwa",
      "scientific",
      "patient education",
      "ind",
      "nda",
      "ctd",
      "pharmacovigilance",
    ],
    sections: [...BASE_SECTIONS, "publications"],
    weights: {
      clarity: 20,
      structure: 18,
      technical: 24,
      impact: 18,
      ats: 20,
    },
    depthSignals: [
      "ich",
      "gcp",
      "csr",
      "protocol",
      "fda",
      "ema",
      "meddra",
      "ctd",
      "pubmed",
    ],
    impactExamples: [
      "Delivered CSR modules for Phase III study on accelerated FDA timeline",
      "Published 4 peer-reviewed manuscripts; 2 cited in label negotiations",
    ],
    promptFocus: `Grade as a Medical / Regulatory Writer hire.
Prioritize: clinical/regulatory document types (CSR, protocol, CTD), ICH/GCP, FDA/EMA exposure, and scientific publications.
Impact may be timeline, submission success, or publication-not SaaS support tickets.
Reject generic “wrote content” without document type and therapeutic/regulatory context.`,
    weakTaskVerbs: ["wrote medical content", "created scientific documents", "edited papers"],
  },
  {
    id: "knowledge-manager",
    label: "Knowledge Manager",
    blurb: "Knowledge bases, taxonomies, and internal enablement content.",
    keywords: [
      "knowledge base",
      "confluence",
      "taxonomy",
      "ontology",
      "intranet",
      "enablement",
      "search",
      "governance",
      "content ops",
      "lms",
      "sharepoint",
      "single source of truth",
      "knowledge management",
      "findability",
      "content audit",
      "information architecture",
    ],
    sections: [...BASE_SECTIONS],
    weights: {
      clarity: 18,
      structure: 22,
      technical: 18,
      impact: 22,
      ats: 20,
    },
    depthSignals: [
      "confluence",
      "taxonomy",
      "sharepoint",
      "governance",
      "content audit",
      "lms",
      "findability",
      "intranet",
    ],
    impactExamples: [
      "Cut average time-to-find by 40% after taxonomy + Confluence IA redesign",
      "Retired 1,200 stale pages; raised KB CSAT from 3.1 to 4.4",
    ],
    promptFocus: `Grade as a Knowledge Manager / content ops hire.
Prioritize: taxonomy/IA, KB platforms, governance, findability metrics, enablement outcomes.
Not primarily API docs or UX microcopy.
Rewrites should cite search success, stale-content reduction, or enablement adoption.`,
    weakTaskVerbs: ["managed knowledge base", "updated confluence", "organized content"],
  },
  {
    id: "documentation-engineer",
    label: "Documentation Engineer",
    blurb: "Docs tooling, pipelines, SDK samples, and developer portals.",
    keywords: [
      "documentation engineer",
      "docs-as-code",
      "ci/cd",
      "github actions",
      "openapi",
      "sdk",
      "typescript",
      "python",
      "automation",
      "lint",
      "vale",
      "docusaurus",
      "mintlify",
      "playwright",
      "static site",
      "developer portal",
      "docops",
      "markdown lint",
    ],
    sections: [...BASE_SECTIONS, "projects"],
    weights: {
      clarity: 14,
      structure: 16,
      technical: 32,
      impact: 20,
      ats: 18,
    },
    depthSignals: [
      "ci/cd",
      "github actions",
      "typescript",
      "python",
      "vale",
      "playwright",
      "openapi",
      "automation",
      "docusaurus",
      "mintlify",
    ],
    impactExamples: [
      "Automated OpenAPI → reference pipeline; cut publish time from 2 days to 20 minutes",
      "Added Vale + link checks in CI; blocked 120 doc defects pre-merge in one quarter",
    ],
    promptFocus: `Grade as a Documentation Engineer / DocOps hire.
Prioritize: pipelines, CI, linting, SDK sample validity, static site tooling, and engineering collaboration.
Writing craft matters less than systems that keep docs correct at scale.
Rewrites must name tools (GitHub Actions, Vale, OpenAPI) and operational metrics (build time, defect escape, coverage).`,
    weakTaskVerbs: ["wrote docs", "maintained site", "updated documentation"],
  },
];

export function getRole(id: string): RoleDefinition {
  return ROLES.find((role) => role.id === id) ?? ROLES[0];
}

export function assertWeights(role: RoleDefinition): number {
  return Object.values(role.weights).reduce((sum, n) => sum + n, 0);
}
