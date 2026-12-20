import { describe, expect, it } from "vitest";
import { escapeHtml, formatText } from "./renderText";

describe("renderText", () => {
  it("escapes HTML characters before rendering", () => {
    expect(escapeHtml(`<script title="x">&'`)).toBe(
      "&lt;script title=&quot;x&quot;&gt;&amp;&#39;",
    );
  });

  it("renders only citations that refer to available sources", () => {
    const html = formatText("<img src=x onerror=alert(1)> [1] [2]", 1);

    expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(html).toContain('<a class="inline-citation" href="#source-1">[1]</a>');
    expect(html).toContain("[2]");
    expect(html).not.toContain('href="#source-2"');
    expect(html).not.toContain("<img");
  });

  it("renders headings, ordered lists, and tables with escaped cell labels", () => {
    const html = formatText(
      "# Recommendation\n1. First\n2. Second\n\n| <Option> | Score |\n| --- | --- |\n| A | 4 |",
    );

    expect(html).toContain("<h4>Recommendation</h4>");
    expect(html).toContain("<ol><li>First</li><li>Second</li></ol>");
    expect(html).toContain('<td data-label="&lt;Option&gt;">A</td>');
  });

  it("renders section labels for Evidence, Inference, and Fault line", () => {
    const html = formatText("Evidence\nInference\nFault line");
    expect(html).toContain('<h4 class="section-label">Evidence</h4>');
    expect(html).toContain('<h4 class="section-label">Inference</h4>');
    expect(html).toContain('<h4 class="section-label">Fault line</h4>');
  });
});
