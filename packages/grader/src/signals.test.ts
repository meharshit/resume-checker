import { describe, expect, it } from "vitest";
import { extractJdKeywords, extractSignals, keywordCoverage } from "./signals.js";

describe("resume signals", () => {
  it("detects contacts, sections, metrics, and future dates", () => {
    const signals = extractSignals(`
Harshit Example
harsh@example.com | +1 555 0100 | linkedin.com/in/harshit

SUMMARY
Technical writer for APIs.

EXPERIENCE
Suki — Technical Writer
Jun 2027 – Present
- Reduced support tickets from 100 to 4 with SDK guides (60% faster first API call).
- Wrote release notes.

SKILLS
OpenAPI, Markdown, GitHub Actions

EDUCATION
B.S. Computer Science
`);

    expect(signals.email).toBe(true);
    expect(signals.phone).toBe(true);
    expect(signals.linkedin).toBe(true);
    expect(signals.sectionsFound).toEqual(
      expect.arrayContaining(["summary", "experience", "skills", "education"]),
    );
    expect(signals.metrics.length).toBeGreaterThan(0);
    expect(signals.impactBullets.length).toBeGreaterThan(0);
    expect(signals.taskOnlyBullets.length).toBeGreaterThan(0);
    expect(signals.futureDates.length).toBeGreaterThan(0);
  });

  it("computes keyword coverage", () => {
    const result = keywordCoverage(
      "Built OpenAPI docs and CI/CD with GitHub Actions",
      ["openapi", "ci/cd", "figma"],
    );
    expect(result.matched).toEqual(["openapi", "ci/cd"]);
    expect(result.missing).toEqual(["figma"]);
    expect(result.ratio).toBeCloseTo(2 / 3);
  });

  it("extracts JD keywords with useful phrases", () => {
    const keywords = extractJdKeywords(
      "We need technical writing and API documentation experience with docs-as-code and GitHub Actions.",
    );
    expect(keywords).toEqual(
      expect.arrayContaining(["technical writing", "api documentation", "docs-as-code"]),
    );
  });
});
