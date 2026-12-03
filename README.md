# Technical Writer Resume Grader

**Free resume scoring for technical writing careers — ATS, impact, clarity, technical depth, and role fit.**

[![license](https://img.shields.io/badge/license-MIT-17261E.svg)](./LICENSE)
[![repo](https://img.shields.io/badge/github-meharshit%2Fresume--checker-181717?logo=github)](https://github.com/meharshit/resume-checker)

**Related:** [Docs AEO Scorer](https://github.com/meharshit/docs-aeo-scorer) · **Writing:** [World of Technical Writing](https://tech-writing.hashnode.dev/)

Upload a PDF or DOCX. The browser extracts text locally, then a **resume/ATS engine** (not the Docs AEO scorer) returns category scores, ATS sub-scores, keyword gaps vs role or pasted JD, strengths, and priority fixes.

**What is shared with AEO:** visual design tokens only (Docsense deep green + gold) so it fits World of Technical Writing.

**What is different:** scoring logic. AEO probes live docs URLs (`llms.txt`, MCP, skills). This tool parses resume text and grades hiring signals: contacts, sections, dates, metrics, task-vs-impact bullets, and keyword overlap.

## Quickstart

```bash
git clone https://github.com/meharshit/resume-checker.git
cd resume-checker
npm install
npm run build
npm run dev:web
```

Open [http://127.0.0.1:5176](http://127.0.0.1:5176) (or the port Vite prints).

Optional LLM narrative (still free tier):

```bash
cp .env.example .env
# Add GEMINI_API_KEY from https://aistudio.google.com/apikey
```

Without a key, heuristic scoring still runs end-to-end at $0.

## What we judge

| Category | Weight | Focus |
| --- | --- | --- |
| Content Clarity | 20 | Plain language, acronym hygiene |
| Structure & Scannability | 20 | Sections, bullets, length |
| Technical Depth | 20 | Role stack keywords and tooling proof |
| Impact & Metrics | 20 | Numbers and outcomes vs task verbs |
| ATS Alignment | 20 | Parseability, sections, keyword overlap |

Roles: Technical Writer, UX Writer, Grant Writer, Proposal Writer, Medical Writer, Knowledge Manager, Documentation Engineer.

## Architecture

```
tech-writer-resume-grader/
  packages/rubric/     # Roles, weights, grade bands
  packages/grader/     # Heuristic engine + optional Gemini/Groq
  apps/web/            # Vite UI + local /api/grade plugin
  api/grade.ts         # Vercel serverless handler
```

## Deploy on Vercel

1. Import the GitHub repo into Vercel.
2. Framework preset: Other / Vite. `vercel.json` sets build + output.
3. Optional env: `GEMINI_API_KEY`, `GROQ_API_KEY`.
4. Deploy.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev:web` | Local UI + API |
| `npm test` | Rubric, grader, rate-limit tests |
| `npm run typecheck` | TypeScript across workspaces |
| `npm run build` | Production build for Vercel |

## License

MIT © meharshit
