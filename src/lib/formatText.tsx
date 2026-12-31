import { Fragment, type ReactNode } from "react";

// Only create elements for supported Markdown. Model text remains a text node.
function inlineText(value: string, sourceCount: number, depth = 0): ReactNode {
  if (depth >= 3) return value;
  const tokens = /\*\*(.+?)\*\*|\*([^*]+)\*|`([^`]+)`|\[(\d{1,2})\]/g;
  const result: ReactNode[] = [];
  let offset = 0;
  for (const match of value.matchAll(tokens)) {
    const [raw, strong, emphasis, code, citation] = match;
    const key = match.index;
    result.push(value.slice(offset, key));
    if (strong) result.push(<strong key={key}>{inlineText(strong, sourceCount, depth + 1)}</strong>);
    else if (emphasis) result.push(<em key={key}>{inlineText(emphasis, sourceCount, depth + 1)}</em>);
    else if (code) result.push(<code key={key}>{code}</code>);
    else if (Number(citation) >= 1 && Number(citation) <= sourceCount) {
      result.push(<a key={key} className="inline-citation" href={`#source-${Number(citation)}`}>{raw}</a>);
    } else result.push(raw);
    offset = key + raw.length;
  }
  result.push(value.slice(offset));
  return result;
}

export function formatText(text: string, sourceCount = 0): ReactNode[] {
  const lines = text
    .replace(/\r\n?/g, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/\u3010(\d+)(?:\u2020[^\u3011]*)?\u3011/g, "[$1]")
    .split("\n");
  const blocks: ReactNode[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];
  let listType: "ul" | "ol" | null = null;

  const inline = (value: string) => inlineText(value, sourceCount);

  const flushParagraph = () => {
    if (paragraph.length)
      blocks.push(
        <p key={blocks.length}>{paragraph.map((line, i) => (
          <Fragment key={i}>{i > 0 && <br />}{inline(line)}</Fragment>
        ))}</p>,
      );
    paragraph = [];
  };

  const flushList = () => {
    if (listType && list.length) {
      const List = listType;
      blocks.push(
        <List key={blocks.length}>{list.map((item, i) => <li key={i}>{inline(item)}</li>)}</List>,
      );
    }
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
        <div key={blocks.length} className="table-scroll">
          <table>
            <thead><tr>{headers.map((cell, j) => <th key={j}>{inline(cell)}</th>)}</tr></thead>
            <tbody>{rows.map((row, j) => (
              <tr key={j}>{headers.map((header, k) => (
                <td key={k} data-label={header}>{inline(row[k] ?? "")}</td>
              ))}</tr>
            ))}</tbody>
          </table>
        </div>,
      );
      continue;
    }
    const heading = line.match(/^#{1,3}\s+(.+)$/);
    if (heading) {
      flushParagraph();
      flushList();
      blocks.push(<h4 key={blocks.length}>{inline(heading[1])}</h4>);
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
      blocks.push(<h4 key={blocks.length} className="section-label">{inline(namedHeading[1])}</h4>);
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
  return blocks;
}

interface FormattedTextProps {
  text: string;
  sourceCount?: number;
  className?: string;
}

export function FormattedText({ text, sourceCount = 0, className = "" }: FormattedTextProps): ReactNode {
  return <div className={className}>{formatText(text, sourceCount)}</div>;
}
