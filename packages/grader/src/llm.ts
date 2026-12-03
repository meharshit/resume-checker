import { getRole } from "@tw-resume-grader/rubric";
import type { GradeRequest, GradeResult } from "./types.js";
import { gradeHeuristic } from "./heuristic.js";

type LlmEngine = "gemini" | "groq";

const GENERIC_PATTERNS =
  /\b(looks solid|keep doing|great job|nicely done|overall good|consider improving|make sure to|try to be more|strengthen your)\b/i;

function extractJson(raw: string): unknown {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = (fenced?.[1] ?? raw).trim();
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("Model returned no JSON object");
  return JSON.parse(body.slice(start, end + 1));
}

function isSpecificTip(tip: string): boolean {
  if (!tip || tip.length < 40) return false;
  if (GENERIC_PATTERNS.test(tip)) return false;
  // Prefer tips that quote evidence, name keywords, or offer a rewrite.
  return (
    /Found:|Rewrite to:|“|".+"|missing:|keyword|bullet|heading|email|date|\d+%/i.test(
      tip,
    ) || tip.length > 80
  );
}

function pickTips(preferred: string[] | undefined, fallback: string[]): string[] {
  const cleaned = (preferred ?? [])
    .map((tip) => tip.trim())
    .filter(isSpecificTip)
    .slice(0, 3);
  if (cleaned.length >= 2) return cleaned;
  return fallback;
}

function mergeNarrative(
  base: GradeResult,
  narrative: Partial<GradeResult>,
  engine: LlmEngine,
): GradeResult {
  const categories = base.categories.map((category) => {
    const override = narrative.categories?.find((item) => item.id === category.id);
    if (!override) return category;
    return {
      ...category,
      summary: override.summary?.trim() || category.summary,
      tips: pickTips(override.tips, category.tips),
      // Keep heuristic score dominant; LLM may nudge slightly when specific.
      score:
        typeof override.score === "number"
          ? Math.round(category.score * 0.85 + override.score * 0.15)
          : category.score,
    };
  });

  const overallScore = Math.round(
    categories.reduce((sum, category) => sum + category.score, 0) / categories.length,
  );

  const strengths = (narrative.strengths ?? [])
    .map((s) => s.trim())
    .filter(isSpecificTip)
    .slice(0, 4);

  const priority = (narrative.priorityImprovements ?? [])
    .map((s) => s.trim())
    .filter(isSpecificTip)
    .slice(0, 3);

  return {
    ...base,
    engine,
    overallScore,
    categories,
    strengths: strengths.length ? strengths : base.strengths,
    priorityImprovements: priority.length ? priority : base.priorityImprovements,
    companyAdvice:
      narrative.companyAdvice && isSpecificTip(narrative.companyAdvice)
        ? narrative.companyAdvice.trim()
        : base.companyAdvice,
    salaryAdvice:
      narrative.salaryAdvice && isSpecificTip(narrative.salaryAdvice)
        ? narrative.salaryAdvice.trim()
        : base.salaryAdvice,
  };
}

function buildPrompt(input: GradeRequest, base: GradeResult): string {
  const role = getRole(base.roleId);
  return `You are grading ONE resume for the role pack: ${base.roleLabel}.
Role blurb: ${base.roleBlurb}
Category weights for this role: ${JSON.stringify(base.categoryWeights)}

ROLE-SPECIFIC COACHING BRIEF:
${role.promptFocus}

Return ONLY valid JSON.

Hard rules for every tip/strength/improvement/advice string:
1. Be specific to THIS resume - quote a phrase, name a missing keyword, or give an exact rewrite.
2. Never write generic advice ("looks solid", "be more quantitative", "improve clarity").
3. Each tip must include either: a quoted resume snippet, a concrete rewrite, or a named keyword/section gap.
4. Obey the role coaching brief - do not judge a UX Writer like a Documentation Engineer.
5. Salary and market advice must use the selected country and currency. Never assume USD or the US market.
6. Never mention internal counters such as "impact bullets", "stack matches", parseability scores, or section detection scores.
7. Keep scores close to the heuristic baseline unless you found a clear miss.

JSON shape:
{
  "categories": [{"id":"clarity|structure|technical|impact|ats","score":0-100,"summary":"string","tips":["string"]}],
  "strengths": ["string"],
  "priorityImprovements": ["string"],
  "companyAdvice": "string or omit",
  "salaryAdvice": "string or omit"
}

Ideal company: ${input.company || "n/a"}
Target salary: ${input.salary || "n/a"} ${input.currency || base.currencyCode || ""}
Country / market: ${input.country || base.countryCode || "n/a"} (${base.countryLabel || "n/a"})
Market note: ${base.marketAdvice || "n/a"}
Target industry: ${input.industry || "n/a"}
Heuristic baseline score: ${base.overallScore}
Heuristic salary advice: ${base.salaryAdvice || "n/a"}
Heuristic category tips (use/extend, do not dilute):
${base.categories.map((c) => `- ${c.id} ${c.score}: ${c.tips.join(" | ")}`).join("\n")}
ATS missing keywords: ${base.ats.missingKeywords.join(", ") || "none"}
ATS matched keywords: ${base.ats.matchedKeywords.join(", ") || "none"}

Job description (optional):
${input.jobDescription?.slice(0, 4000) || "n/a"}

Resume text:
${input.text.slice(0, 9000)}
`;
}

/** Skip Gemini for a bit after quota / auth failures so grades stay fast. */
let geminiCooldownUntil = 0;

function geminiOnCooldown(): boolean {
  return Date.now() < geminiCooldownUntil;
}

function startGeminiCooldown(ms: number): void {
  geminiCooldownUntil = Math.max(geminiCooldownUntil, Date.now() + ms);
}

async function callGemini(prompt: string, apiKey: string): Promise<unknown> {
  if (geminiOnCooldown()) {
    throw new Error("Gemini cooldown after rate limit");
  }

  // Lite first: Flash 3.8/3.6 often 503 under free-tier load and stall the UI.
  const models = [
    "gemini-3.5-flash-lite",
    "gemini-3.8-flash",
    "gemini-3.6-flash",
  ];
  const body = JSON.stringify({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.15,
      responseMimeType: "application/json",
    },
  });

  let lastError = "Gemini unavailable";
  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8_000);
    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        signal: controller.signal,
      });
    } catch (error) {
      clearTimeout(timer);
      lastError =
        error instanceof Error ? error.message : `Gemini ${model} network error`;
      continue;
    }
    clearTimeout(timer);

    if (!response.ok) {
      lastError = `Gemini ${model} error ${response.status}`;
      // Quota / auth: stop trying models and cool down so the app stays on heuristic.
      if (response.status === 429 || response.status === 403) {
        startGeminiCooldown(60_000);
        break;
      }
      // Retired model → try next. Capacity spike → try next once.
      continue;
    }

    const data = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text =
      data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("\n") ??
      "";
    return extractJson(text);
  }
  throw new Error(lastError);
}

async function callGroq(prompt: string, apiKey: string): Promise<unknown> {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      temperature: 0.15,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Return only valid JSON. Tips must quote resume evidence or give exact rewrites. No generic advice.",
        },
        { role: "user", content: prompt },
      ],
    }),
  });
  if (!response.ok) {
    throw new Error(`Groq error ${response.status}`);
  }
  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return extractJson(data.choices?.[0]?.message?.content ?? "");
}

export async function gradeWithOptionalLlm(
  input: GradeRequest,
): Promise<GradeResult> {
  // Heuristic always wins as the safe result. LLM only enriches when it works.
  const base = gradeHeuristic(input);
  if (input.skipLlm) return base;

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const groqKey = process.env.GROQ_API_KEY?.trim();
  const prompt = buildPrompt(input, base);

  if (geminiKey) {
    try {
      const narrative = (await callGemini(prompt, geminiKey)) as Partial<GradeResult>;
      return mergeNarrative(base, narrative, "gemini");
    } catch {
      // Rate limit, timeout, bad JSON, capacity → keep grading with heuristic.
    }
  }

  if (groqKey) {
    try {
      const narrative = (await callGroq(prompt, groqKey)) as Partial<GradeResult>;
      return mergeNarrative(base, narrative, "groq");
    } catch {
      // Same rule: never fail the grade because an LLM call failed.
    }
  }

  return base;
}
