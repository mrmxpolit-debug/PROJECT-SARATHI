import type { ReactNode } from 'react';

interface MessageContentProps {
  text: string;
  isUser?: boolean;
}

function renderInline(line: string, keyPrefix: string, isUser: boolean): ReactNode[] {
  const tokens: ReactNode[] = [];
  const regex = /(`[^`]+`|\*\*[^*]+\*\*|https?:\/\/[^\s)]+)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let part = 0;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(line.slice(lastIndex, match.index));
    }
    const raw = match[0];
    if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push(
        <code
          key={`${keyPrefix}-c-${part}`}
          className={`font-mono text-[0.87em] px-1.5 py-0.5 rounded ${
            isUser
              ? 'bg-white/15 text-white'
              : 'bg-slate-100 dark:bg-[#152236] text-slate-900 dark:text-[#F2F6FC] border border-slate-200/80 dark:border-[rgba(142,185,221,0.16)]'
          }`}
        >
          {raw.slice(1, -1)}
        </code>,
      );
    } else if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push(
        <strong key={`${keyPrefix}-b-${part}`} className="font-semibold">
          {raw.slice(2, -2)}
        </strong>,
      );
    } else if (raw.startsWith('http://') || raw.startsWith('https://')) {
      tokens.push(
        <a
          key={`${keyPrefix}-a-${part}`}
          href={raw}
          target="_blank"
          rel="noopener noreferrer"
          className={`underline underline-offset-2 break-all ${
            isUser
              ? 'text-white/95 hover:text-white'
              : 'text-[var(--sarathi-mode-accent)] hover:opacity-80'
          }`}
        >
          {raw}
        </a>,
      );
    }
    lastIndex = regex.lastIndex;
    part += 1;
  }

  if (lastIndex < line.length) {
    tokens.push(line.slice(lastIndex));
  }
  return tokens;
}

function isTableRow(line: string): boolean {
  const t = line.trim();
  return t.startsWith('|') && t.endsWith('|') && t.includes('|');
}

function isTableSeparator(line: string): boolean {
  const cells = line
    .trim()
    .slice(1, -1)
    .split('|')
    .map((c) => c.trim());
  return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

function parseTableCells(line: string): string[] {
  return line
    .trim()
    .slice(1, -1)
    .split('|')
    .map((c) => c.trim());
}

/**
 * Safe pure-React markdown renderer (no dangerouslySetInnerHTML).
 * Supports fenced code blocks, inline code, bold emphasis, headings,
 * ordered/unordered lists, markdown tables, and external links.
 */
export function MessageContent({ text, isUser = false }: MessageContentProps) {
  if (isUser) {
    return <p className="whitespace-pre-wrap break-words leading-relaxed">{text}</p>;
  }

  const segments = text.split(/(```[\s\S]*?```)/g);
  const blocks: ReactNode[] = [];

  segments.forEach((segment, segIdx) => {
    if (segment.startsWith('```') && segment.endsWith('```')) {
      const inner = segment.slice(3, -3);
      const newlineIdx = inner.indexOf('\n');
      const lang = newlineIdx >= 0 ? inner.slice(0, newlineIdx).trim() : '';
      const code = newlineIdx >= 0 ? inner.slice(newlineIdx + 1) : inner;
      blocks.push(
        <div
          key={`code-${segIdx}`}
          className="my-3 rounded-xl overflow-hidden border border-slate-200 dark:border-[rgba(142,185,221,0.16)] bg-slate-50 dark:bg-[#05070E]"
        >
          {lang && (
            <div className="px-3.5 py-1.5 text-[11px] font-mono text-slate-500 dark:text-[#9AAEC5] border-b border-slate-200 dark:border-[rgba(142,185,221,0.16)] bg-slate-100/70 dark:bg-[#0A111D]">
              {lang}
            </div>
          )}
          <pre className="p-3.5 overflow-x-auto text-xs font-mono leading-relaxed text-slate-900 dark:text-[#F2F6FC]">
            <code>{code}</code>
          </pre>
        </div>,
      );
      return;
    }

    const lines = segment.split('\n');
    let listItems: string[] = [];
    let orderedItems: string[] = [];
    let paraLines: string[] = [];

    const flushParagraph = (idx: number) => {
      if (paraLines.length === 0) return;
      blocks.push(
        <p key={`p-${segIdx}-${idx}`} className="leading-[1.68] break-words">
          {paraLines.map((line, lIdx) => (
            <span key={`pl-${lIdx}`}>
              {lIdx > 0 && <br />}
              {renderInline(line, `p-${segIdx}-${idx}-${lIdx}`, false)}
            </span>
          ))}
        </p>,
      );
      paraLines = [];
    };

    const flushUnordered = (idx: number) => {
      if (listItems.length === 0) return;
      blocks.push(
        <ul key={`ul-${segIdx}-${idx}`} className="list-disc pl-5 space-y-1.5 leading-relaxed">
          {listItems.map((item, i) => (
            <li key={`uli-${i}`}>{renderInline(item, `ul-${segIdx}-${idx}-${i}`, false)}</li>
          ))}
        </ul>,
      );
      listItems = [];
    };

    const flushOrdered = (idx: number) => {
      if (orderedItems.length === 0) return;
      blocks.push(
        <ol key={`ol-${segIdx}-${idx}`} className="list-decimal pl-5 space-y-1.5 leading-relaxed">
          {orderedItems.map((item, i) => (
            <li key={`oli-${i}`}>{renderInline(item, `ol-${segIdx}-${idx}-${i}`, false)}</li>
          ))}
        </ol>,
      );
      orderedItems = [];
    };

    for (let lineIdx = 0; lineIdx < lines.length; lineIdx += 1) {
      const rawLine = lines[lineIdx];
      const trimmed = rawLine.trim();

      if (!trimmed) {
        flushParagraph(lineIdx);
        flushUnordered(lineIdx);
        flushOrdered(lineIdx);
        continue;
      }

      // Markdown table block
      if (
        isTableRow(trimmed) &&
        lineIdx + 1 < lines.length &&
        isTableSeparator(lines[lineIdx + 1])
      ) {
        flushParagraph(lineIdx);
        flushUnordered(lineIdx);
        flushOrdered(lineIdx);
        const headers = parseTableCells(trimmed);
        const bodyRows: string[][] = [];
        lineIdx += 2;
        while (lineIdx < lines.length && isTableRow(lines[lineIdx])) {
          bodyRows.push(parseTableCells(lines[lineIdx]));
          lineIdx += 1;
        }
        lineIdx -= 1;
        blocks.push(
          <div
            key={`tbl-${segIdx}-${lineIdx}`}
            className="my-3 overflow-x-auto rounded-xl border border-slate-200 dark:border-[rgba(142,185,221,0.16)]"
          >
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#0A111D] border-b border-slate-200 dark:border-[rgba(142,185,221,0.16)] text-slate-600 dark:text-[#9AAEC5]">
                  {headers.map((h, hIdx) => (
                    <th key={`th-${hIdx}`} className="py-2.5 px-3 font-semibold whitespace-nowrap">
                      {renderInline(h, `th-${segIdx}-${lineIdx}-${hIdx}`, false)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-[rgba(142,185,221,0.12)]">
                {bodyRows.map((row, rIdx) => (
                  <tr key={`tr-${rIdx}`}>
                    {row.map((cell, cIdx) => (
                      <td
                        key={`td-${rIdx}-${cIdx}`}
                        className="py-2 px-3 text-slate-700 dark:text-[#F2F6FC] align-top"
                      >
                        {renderInline(cell, `td-${segIdx}-${lineIdx}-${rIdx}-${cIdx}`, false)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
        continue;
      }

      const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
      if (headingMatch) {
        flushParagraph(lineIdx);
        flushUnordered(lineIdx);
        flushOrdered(lineIdx);
        const level = headingMatch[1].length;
        const content = headingMatch[2];
        const sizeClass =
          level === 1
            ? 'text-base font-semibold pt-2'
            : level === 2
              ? 'text-[15px] font-semibold pt-1.5'
              : 'text-sm font-semibold pt-1';
        blocks.push(
          <h4
            key={`h-${segIdx}-${lineIdx}`}
            className={`${sizeClass} font-display text-slate-900 dark:text-[#F2F6FC]`}
          >
            {renderInline(content, `h-${segIdx}-${lineIdx}`, false)}
          </h4>,
        );
        continue;
      }

      const ulMatch = trimmed.match(/^[-*]\s+(.+)$/);
      if (ulMatch) {
        flushParagraph(lineIdx);
        flushOrdered(lineIdx);
        listItems.push(ulMatch[1]);
        continue;
      }

      const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
      if (olMatch) {
        flushParagraph(lineIdx);
        flushUnordered(lineIdx);
        orderedItems.push(olMatch[1]);
        continue;
      }

      flushUnordered(lineIdx);
      flushOrdered(lineIdx);
      paraLines.push(rawLine);
    }

    flushParagraph(lines.length);
    flushUnordered(lines.length);
    flushOrdered(lines.length);
  });

  return <div className="space-y-3 text-[15px]">{blocks}</div>;
}
