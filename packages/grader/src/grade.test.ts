import { describe, expect, it } from "vitest";
import { gradeHeuristic } from "./heuristic.js";

const STRONG = `
Harshit Satyaseel
harsh@example.com | +1 555 0100 | linkedin.com/in/harshit | github.com/meharshit
Technical Writer | Docs-as-code | API documentation

SUMMARY
Technical writer focused on developer experience, OpenAPI, and docs-as-code pipelines.

EXPERIENCE
Suki AI — Technical Writer
Jan 2024 – Present
- Reduced support tickets from 100+ to 3–4 per week with troubleshooting docs and SDK guides.
- Cut time to first API call by 60% through a revised quickstart and code samples.
- Built CI/CD docs checks with GitHub Actions, Vale, and OpenAPI linting.
- Published AI-native technical writing guidance covering RAG, MCP, and AEO for docs sites.

Confluent — Documentation Engineer
Mar 2022 – Dec 2023
- Maintained a docs-as-code Markdown repo with automated PR previews and style linting.

SKILLS
OpenAPI, Markdown, Docusaurus, GitHub Actions, SDK validation, CI/CD, style guides

EDUCATION
B.S. Computer Science

PUBLICATIONS
Article on AI-native technical writing
`;

const WEAK = `
Name
somewhere@mail.com

Work
Did writing things for the company website and helped the team.
Updated pages when asked.

School
College
`;

describe("resume grader (not AEO)", () => {
  it("scores a strong technical writer resume highly with ATS breakdown", () => {
    const result = gradeHeuristic({
      text: STRONG,
      role: "technical-writer",
      company: "Google",
      salary: "150000",
      industry: "Tech",
      jobDescription:
        "Technical Writer for API documentation, docs-as-code, OpenAPI, and developer experience.",
    });

    expect(result.engine).toBe("heuristic");
    expect(result.overallScore).toBeGreaterThanOrEqual(80);
    expect(result.categories).toHaveLength(5);
    expect(result.roleLabel).toBe("Technical Writer");
    expect(result.categoryWeights.technical).toBe(22);
    expect(result.ats.parseability).toBeGreaterThanOrEqual(70);
    expect(result.ats.matchedKeywords).toEqual(
      expect.arrayContaining(["openapi", "docs-as-code"]),
    );
    expect(result.companyAdvice).toMatch(/Google/);
    expect(result.priorityImprovements.join(" ")).toMatch(/Found:|Rewrite to:|keyword/i);
  });

  it("changes scoring when the role pack changes", () => {
    const asTw = gradeHeuristic({ text: STRONG, role: "technical-writer" });
    const asUx = gradeHeuristic({ text: STRONG, role: "ux-writer" });
    const asDocsEng = gradeHeuristic({
      text: STRONG,
      role: "documentation-engineer",
    });

    expect(asUx.categoryWeights.clarity).toBeGreaterThan(asDocsEng.categoryWeights.clarity);
    expect(asDocsEng.categoryWeights.technical).toBeGreaterThan(asTw.categoryWeights.technical);
    // Same resume should surface different keyword gaps/advice by role.
    expect(asUx.ats.missingKeywords.join(" ")).toMatch(/microcopy|figma|content design|ux writing/i);
    expect(asTw.priorityImprovements.join(" ")).not.toEqual(
      asUx.priorityImprovements.join(" "),
    );
  });

  it("scores a weak resume lower and flags ATS/impact gaps", () => {
    const result = gradeHeuristic({
      text: WEAK,
      role: "technical-writer",
    });
    expect(result.overallScore).toBeLessThan(70);
    expect(result.categories.find((c) => c.id === "impact")!.score).toBeLessThan(
      60,
    );
  });

  it("rejects tiny text", () => {
    expect(() => gradeHeuristic({ text: "too short" })).toThrow(/too short/i);
  });

  it("changes salary and market advice when country changes", () => {
    const us = gradeHeuristic({
      text: STRONG,
      role: "technical-writer",
      salary: "150000",
      currency: "USD",
      country: "US",
    });
    const india = gradeHeuristic({
      text: STRONG,
      role: "technical-writer",
      salary: "4000000",
      currency: "INR",
      country: "IN",
    });

    expect(us.countryLabel).toBe("United States");
    expect(india.countryLabel).toBe("India");
    expect(us.salaryAdvice).toMatch(/United States/);
    expect(india.salaryAdvice).toMatch(/India/);
    expect(us.marketAdvice).not.toEqual(india.marketAdvice);
    expect(us.salaryAdvice).not.toEqual(india.salaryAdvice);
    expect(us.salaryMarket?.sources.length).toBeGreaterThan(0);
    expect(india.salaryMarket?.sources.some((s) => /ambitionbox/i.test(s.url))).toBe(
      true,
    );
    expect(us.salaryAdvice).not.toMatch(/impact bullets|stack matches/i);
  });
});
