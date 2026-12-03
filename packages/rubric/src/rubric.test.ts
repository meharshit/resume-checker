import { describe, expect, it } from "vitest";
import {
  assertWeights,
  CATEGORY_META,
  gradeBand,
  getRole,
  ROLES,
} from "./index.js";

describe("rubric roles", () => {
  it("exposes seven writing roles with weights totaling 100", () => {
    expect(ROLES).toHaveLength(7);
    for (const role of ROLES) {
      expect(assertWeights(role)).toBe(100);
      expect(role.promptFocus.length).toBeGreaterThan(40);
      expect(role.keywords.length).toBeGreaterThan(8);
      expect(role.depthSignals.length).toBeGreaterThan(3);
    }
    expect(getRole("documentation-engineer").label).toBe(
      "Documentation Engineer",
    );
  });

  it("defines five category labels", () => {
    expect(Object.keys(CATEGORY_META)).toHaveLength(5);
  });

  it("maps score bands", () => {
    expect(gradeBand(96).label).toBe("Excellent");
    expect(gradeBand(72).grade).toBe("C");
    expect(gradeBand(40).grade).toBe("F");
  });

  it("changes emphasis by role", () => {
    const tw = getRole("technical-writer");
    const ux = getRole("ux-writer");
    const docsEng = getRole("documentation-engineer");
    const grant = getRole("grant-writer");

    expect(docsEng.weights.technical).toBeGreaterThan(tw.weights.technical);
    expect(ux.weights.clarity).toBeGreaterThan(docsEng.weights.clarity);
    expect(grant.weights.impact).toBeGreaterThan(tw.weights.impact);
    expect(tw.keywords).toContain("openapi");
    expect(ux.keywords).toContain("microcopy");
    expect(grant.keywords).toContain("nih");
  });
});
