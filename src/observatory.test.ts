import { describe, expect, it } from "vitest";
import { observatoryMarkup, type ObservatoryPath } from "./observatory";

describe("Decision Observatory", () => {
  it("renders empty string when no paths provided", () => {
    expect(observatoryMarkup([])).toBe("");
  });

  it("renders visual map with paths, evidence, inferences, and fault lines", () => {
    const samplePaths: ObservatoryPath[] = [
      {
        option: "Accept offer",
        evidence: "Current market compensation data shows a 25% bump.",
        inference: "Higher compensation offsets potential commute friction.",
        faultLine: "If remote policy changes to 5 days in-office.",
      },
      {
        option: "Stay in role",
        evidence: "Current tenure guarantees project leadership.",
        inference: "Guaranteed impact provides better work-life stability.",
        faultLine: "Company reorg could eliminate the team.",
      },
    ];

    const html = observatoryMarkup(samplePaths);

    expect(html).toContain("Decision Observatory");
    expect(html).toContain("Accept offer");
    expect(html).toContain("Stay in role");
    expect(html).toContain("EVIDENCE BASE");
    expect(html).toContain("INFERRED LOGIC");
    expect(html).toContain("Fault line:");
    expect(html).toContain("If remote policy changes to 5 days in-office.");
    expect(html).toContain('role="region"');
    expect(html).toContain('aria-label="Path: Accept offer"');
  });
});
