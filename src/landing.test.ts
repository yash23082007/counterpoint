import { describe, expect, it } from "vitest";
import { landingMarkup, sampleBriefMarkup, sampleBriefData } from "./landing";

describe("Landing and Sample Brief", () => {
  it("renders public landing page with headline and try-sample action", () => {
    const html = landingMarkup();
    expect(html).toContain("Make the hard choice");
    expect(html).toContain("Try a sample");
    expect(html).toContain("Start my decision");
    expect(html).toContain("How the analysis works");
  });

  it("renders sample brief clearly labeled as illustrative and not personalized advice", () => {
    const html = sampleBriefMarkup(sampleBriefData);
    expect(html).toContain("ILLUSTRATIVE SAMPLE BRIEF · HYPOTHETICAL EXAMPLE");
    expect(html).toContain(sampleBriefData.topic);
    expect(html).toContain("not a personalized recommendation");
    expect(html).toContain("No live research was run");
    expect(html).toContain("Invented scores for demonstration only");
    expect(html).toContain("Options being compared");
    expect(html).not.toContain('href="#"');
    expect(html).not.toContain("/api/debate");
  });
});
