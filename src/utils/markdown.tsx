import React from 'react';
import type { QuickEntityRef } from '../types/world';

export interface TocHeading {
  id: string;
  level: number;
  text: string;
}

export function extractMarkdownToc(markdown: string): TocHeading[] {
  const lines = markdown.split(/\r?\n/);
  const headings: TocHeading[] = [];
  let idx = 0;
  for (const rawLine of lines) {
    const match = /^(#{1,3})\s+(.+)$/.exec(rawLine.trim());
    if (match) {
      idx += 1;
      const level = match[1].length;
      const text = match[2]
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/\*(.+?)\*/g, '$1')
        .replace(/\[\[(.+?)\]\]/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .trim();
      headings.push({
        id: `heading-${idx}`,
        level,
        text
      });
    }
  }
  return headings;
}

interface MarkdownRendererProps {
  content: string;
  entityLookup: Map<string, QuickEntityRef>;
  onSelectEntity: (ref: QuickEntityRef) => void;
}

function renderInline(
  text: string,
  entityLookup: Map<string, QuickEntityRef>,
  onSelectEntity: (ref: QuickEntityRef) => void,
  keyPrefix: string
): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // 匹配 [[双链]]、**加粗**、*斜体*、`行内代码`
  const tokenRegex = /(\[\[[^[\]]+\]\]|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let partIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    partIdx += 1;
    const key = `${keyPrefix}-${partIdx}`;

    if (token.startsWith('[[') && token.endsWith(']]')) {
      const label = token.slice(2, -2).trim();
      if (!label) {
        nodes.push(token);
      } else {
        const ref = entityLookup.get(label);
        if (ref) {
          nodes.push(
            <button
              key={key}
              type="button"
              className={`wiki-link wiki-link--${ref.kind}`}
              onClick={() => onSelectEntity(ref)}
              title={`查看档案：${label}`}
            >
              {label}
            </button>
          );
        } else {
          nodes.push(
            <span key={key} className="wiki-link wiki-link--unresolved" title="待建档词条">
              {label}
            </span>
          );
        }
      }
    } else if (token.startsWith('**') && token.endsWith('**')) {
      const inner = token.slice(2, -2);
      nodes.push(
        <strong key={key}>
          {renderInline(inner, entityLookup, onSelectEntity, `${key}-b`)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      const inner = token.slice(1, -1);
      nodes.push(
        <em key={key}>
          {renderInline(inner, entityLookup, onSelectEntity, `${key}-i`)}
        </em>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(<code key={key}>{token.slice(1, -1)}</code>);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  entityLookup,
  onSelectEntity
}) => {
  const lines = content.split(/\r?\n/);
  const elements: React.ReactNode[] = [];
  let i = 0;
  let headingCounter = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // 水平分隔线
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      elements.push(<hr key={`hr-${i}`} className="md-hr" />);
      i += 1;
      continue;
    }

    // 标题
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      headingCounter += 1;
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      const id = `heading-${headingCounter}`;
      const children = renderInline(text, entityLookup, onSelectEntity, `h-${i}`);
      if (level === 1) {
        elements.push(<h1 key={`h-${i}`} id={id}>{children}</h1>);
      } else if (level === 2) {
        elements.push(<h2 key={`h-${i}`} id={id}>{children}</h2>);
      } else {
        elements.push(<h3 key={`h-${i}`} id={id}>{children}</h3>);
      }
      i += 1;
      continue;
    }

    // 引用块
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      elements.push(
        <blockquote key={`bq-${i}`} className="md-quote">
          {quoteLines.map((ql, qIdx) => (
            <p key={qIdx}>
              {renderInline(ql, entityLookup, onSelectEntity, `bq-${i}-${qIdx}`)}
            </p>
          ))}
        </blockquote>
      );
      continue;
    }

    // 表格
    if (trimmed.startsWith('|') && i + 1 < lines.length && /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())) {
      const parseRow = (rowStr: string) =>
        rowStr
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((cell) => cell.trim());

      const headers = parseRow(trimmed);
      i += 2; // 跳过分隔行
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseRow(lines[i]));
        i += 1;
      }
      elements.push(
        <div key={`tbl-${i}`} className="md-table-wrap">
          <table className="md-table">
            <thead>
              <tr>
                {headers.map((h, hIdx) => (
                  <th key={hIdx}>
                    {renderInline(h, entityLookup, onSelectEntity, `th-${i}-${hIdx}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, rIdx) => (
                <tr key={rIdx}>
                  {r.map((cell, cIdx) => (
                    <td key={cIdx}>
                      {renderInline(cell, entityLookup, onSelectEntity, `td-${i}-${rIdx}-${cIdx}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // 无序列表
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
        i += 1;
      }
      elements.push(
        <ul key={`ul-${i}`} className="md-list">
          {items.map((item, idx) => (
            <li key={idx}>
              {renderInline(item, entityLookup, onSelectEntity, `ul-${i}-${idx}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // 有序列表
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      elements.push(
        <ol key={`ol-${i}`} className="md-list md-list--ordered">
          {items.map((item, idx) => (
            <li key={idx}>
              {renderInline(item, entityLookup, onSelectEntity, `ol-${i}-${idx}`)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // 普通段落（合并连续非特殊行）
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,3}\s+|>|[-*+]\s+|\d+\.\s+|\||-{3,}|\*{3,})/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    const paraText = paraLines.join(' ');
    const leadingText = paraText.replace(/^[*_`\s]+/, '');
    const startsWithOpeningPunct = /^[“”‘’「」『』【】《》〈〉〔〕（）()[\]"'—…·]/.test(
      leadingText
    );
    elements.push(
      <p
        key={`p-${i}`}
        className={startsWithOpeningPunct ? 'md-p md-p--no-dropcap' : 'md-p'}
      >
        {renderInline(paraText, entityLookup, onSelectEntity, `p-${i}`)}
      </p>
    );
  }

  return <div className="md-prose">{elements}</div>;
};
