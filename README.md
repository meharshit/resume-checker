# AI Powered Resume Checker

**Free resume scoring for technical writing careers — ATS fit, impact, clarity, technical depth, and role match.**

[![license](https://img.shields.io/badge/license-MIT-17261E.svg)](./LICENSE)
[![repo](https://img.shields.io/badge/github-meharshit%2Fresume--checker-181717?logo=github)](https://github.com/meharshit/resume-checker)

**Repo:** [meharshit/resume-checker](https://github.com/meharshit/resume-checker) · **Related:** [Docs AEO Scorer](https://github.com/meharshit/docs-aeo-scorer) · **Writing:** [World of Technical Writing](https://tech-writing.hashnode.dev/)

Upload a PDF or DOCX. The browser extracts text locally, then the grader returns category scores, keyword gaps, strengths, and priority fixes. Optional **Gemini** tips run first when a key is set; if the LLM call fails or hits quota, scoring falls back to the free heuristic engine so the app never fails.

<p align="center">
  <img src="docs/images/feature-landing.png" alt="AI Powered Resume Checker landing page with role pills and upload form" width="900" />
</p>

## Quickstart

### 1. Install

```bash
git clone https://github.com/meharshit/resume-checker.git
cd resume-checker
npm install
npm run build
```

### 2. Run the web UI

```bash
npm run dev:web
```

Open the URL Vite prints (often [http://127.0.0.1:5174](http://127.0.0.1:5174) or `:5176`), pick a role, upload a resume, and grade.

### 3. Optional AI narrative

```bash
cp .env.example .env
# Add GEMINI_API_KEY from https://aistudio.google.com/apikey
```

Without a key, heuristic scoring still runs end-to-end at $0.

## Why this tool?

Most resume checkers are generic. This one is built for **technical writing and docs careers** — API docs, UX writing, proposals, medical writing, knowledge management, and documentation engineering.

- **Role-aware tips:** Weights and keyword banks shift with the role you pick.
- **Line-level fixes:** Advice quotes real resume lines and suggests rewrites.
- **Market context:** Country + salary unlock a senior cash band chart and outbound links to AmbitionBox, Glassdoor, Levels.fyi, and Write the Docs.
- **AI when available:** Gemini first; automatic heuristic fallback on rate limits or errors.
- **Same family as Docs AEO Scorer:** Shared Docsense visual tokens for World of Technical Writing.

## What we judge

| Category | Focus |
| --- | --- |
| **Content Clarity** | Plain language, acronym hygiene |
| **Structure & Scannability** | Headings, bullets, length |
| **Technical Depth** | Role stack keywords and tooling proof |
| **Impact & Metrics** | Numbers and outcomes vs task verbs |
| **ATS Alignment** | Parseability, sections, keyword overlap |

Roles: Technical Writer, UX Writer, Grant Writer, Proposal Writer, Medical Writer, Knowledge Manager, Documentation Engineer.

## Feature gallery

### Landing and upload

Pick a role, drop a PDF or DOCX, optionally add company, country, salary, and a job description.

<p align="center">
  <img src="docs/images/feature-landing.png" alt="Resume Checker landing and upload form" width="900" />
</p>

### Full resume report

Overall score, category rings, market band, company tips, and expandable category details with one-at-a-time fixes.

<p align="center">
  <img src="docs/images/feature-report.png" alt="Resume analysis report with score rings and market chart" width="900" />
</p>

## Architecture

```
resume-checker/
  packages/rubric/     # Roles, weights, grade bands
  packages/grader/     # Heuristic engine + optional Gemini/Groq
  apps/web/            # Vite UI + local /api/grade plugin
  api/grade.ts         # Vercel serverless handler
  docs/images/         # README screenshots
```

| Package | Responsibility |
| --- | --- |
| `@tw-resume-grader/rubric` | Role packs, weights, grade bands |
| `@tw-resume-grader/grader` | Signals, heuristic scoring, market bands, optional LLM |
| `@tw-resume-grader/web` | Upload UI, report, mobile nav, local API plugin |

## Deploy on Vercel

1. Import [meharshit/resume-checker](https://github.com/meharshit/resume-checker) into Vercel.
2. Root directory: repo root. `vercel.json` sets build + `apps/web/dist` output.
3. Optional env: `GEMINI_API_KEY` (and `GROQ_API_KEY` if you want a fallback LLM).
4. Deploy.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev:web` | Local UI + `/api/grade` |
| `npm test` | Rubric, grader, rate-limit tests |
| `npm run typecheck` | TypeScript across workspaces |
| `npm run build` | Production build for Vercel |

## Related

- [Docs AEO Scorer](https://github.com/meharshit/docs-aeo-scorer) — live AEO checks for developer documentation
- [World of Technical Writing](https://tech-writing.hashnode.dev/) — articles on AI-era docs and technical writing careers

## License

MIT © [meharshit](https://github.com/meharshit).

[Explore AI Powered Resume Checker on GitHub](https://github.com/meharshit/resume-checker).
