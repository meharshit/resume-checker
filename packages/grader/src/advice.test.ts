import { describe, expect, it } from "vitest";
import { getRole } from "@tw-resume-grader/rubric";
import { formatAdvice, impactAdvice, personalizedQuickTips } from "./advice.js";
import { extractSignals } from "./signals.js";

describe("advice quality", () => {
  it("returns rewrite-backed tips for task-only bullets", () => {
    const role = getRole("technical-writer");
    const signals = extractSignals(`
Jane Writer
jane@example.com

EXPERIENCE
Acme — Technical Writer
- Wrote documentation for the API.
- Reduced tickets from 40 to 5 with troubleshooting guides.

SKILLS
Markdown

EDUCATION
BS
`);
    const tips = formatAdvice(
      impactAdvice(signals, role.impactExamples, role.weakTaskVerbs),
    );
    expect(tips.length).toBeGreaterThan(0);
    expect(tips.some((tip) => /Found:|Rewrite to:/.test(tip))).toBe(true);
    expect(tips.join(" ")).toMatch(/Wrote documentation|support tickets/i);
    expect(tips.join(" ")).not.toMatch(/looks solid|keep doing/i);
  });

  it("personalizes quick tips from missing keywords", () => {
    const signals = extractSignals(`
Sam
sam@example.com
EXPERIENCE
- Wrote docs
SKILLS
Writing
EDUCATION
BA
`);
    const tips = personalizedQuickTips(signals, ["openapi", "docs-as-code"], "- Wrote docs");
    expect(tips).toHaveLength(3);
    expect(tips[0].body).toMatch(/Rewrite to:|Found:/);
    expect(tips[1].body).toMatch(/openapi|docs-as-code/);
  });
});
