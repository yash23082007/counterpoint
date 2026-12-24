import type { ReactNode } from "react";

export function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!,
  );
}

export function formatText(text: string, sourceCount = 0): string {
  const lines = text
    .replace(/\r\n?/g, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/\u3010(\d+)(?:\u2020[^\u3011]*)?\u3011/g, "[$1]")
    .split("\n");
  const blocks: string[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];
  let listType: "ul" | "ol" | null = null;

  const inline = (value: string) =>
    escapeHtml(value)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\[(\d{1,2})\]/g, (citation, index: string) =>
        Number(index) <= sourceCount
          ? `<a class="inline-citation" href="#source-${index}">[${index}]</a>`
          : citation,
      );

  const flushParagraph = () => {
    if (paragraph.length)
      blocks.push(`<p>${paragraph.map(inline).join("<br>")}</p>`);
    paragraph = [];
  };

  const flushList = () => {
    if (listType && list.length)
      blocks.push(
        `<${listType}>${list.map((item) => `<li>${inline(item)}</li>`).join("")}</${listType}>`,
      );
    list = [];
    listType = null;
  };

  const isTableRow = (line: string) => /^\s*\|.*\|\s*$/.test(line);
  const isTableDivider = (line: string) =>
    /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
  const cells = (line: string) =>
    line
      .trim()
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((cell) => cell.trim());

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }
    if (
      isTableRow(line) &&
      i + 1 < lines.length &&
      isTableDivider(lines[i + 1])
    ) {
      flushParagraph();
      flushList();
      const headers = cells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && isTableRow(lines[i]))
        rows.push(cells(lines[i++]));
      i--;
      blocks.push(
        `<div class="table-scroll"><table><thead><tr>${headers.map((cell) => `<th>${inline(cell)}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${headers.map((header, index) => `<td data-label="${escapeHtml(header)}">${inline(row[index] ?? "")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`,
      );
      continue;
    }
    const heading = line.match(/^#{1,3}\s+(.+)$/);
    if (heading) {
      flushParagraph();
      flushList();
      blocks.push(`<h4>${inline(heading[1])}</h4>`);
      continue;
    }
    const namedHeading = line
      .replace(/:$/, "")
      .match(
        /^(Bottom line|Recommendation|Key unknowns?|What could change[^:]*|Next step|Assumptions?|Evidence|Inference|Fault line)$/i,
      );
    if (namedHeading) {
      flushParagraph();
      flushList();
      blocks.push(`<h4 class="section-label">${inline(namedHeading[1])}</h4>`);
      continue;
    }
    const item =
      line.match(/^(?:[-*•]\s+)(.*)$/) ?? line.match(/^\d+[.)]\s+(.*)$/);
    if (item) {
      flushParagraph();
      const nextType = /^\d+[.)]\s+/.test(line) ? "ol" : "ul";
      if (listType && listType !== nextType) flushList();
      listType = nextType;
      list.push(item[1]);
      continue;
    }
    flushList();
    paragraph.push(line.replace(/\s{2,}$/g, ""));
  }
  flushParagraph();
  flushList();
  return blocks.join("");
}

interface FormattedTextProps {
  text: string;
  sourceCount?: number;
  className?: string;
}

export function FormattedText({ text, sourceCount = 0, className = "" }: FormattedTextProps): ReactNode {
  return (
    <div
      className={className}
      dangerouslySetInnerHTML={{ __html: formatText(text, sourceCount) }}
    />
  );
}
