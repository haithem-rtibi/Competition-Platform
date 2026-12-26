import React from 'react';

interface MarkdownRendererProps {
  content?: string | null;
  className?: string;
}

/**
 * A lightweight, zero-dependency, safe Markdown renderer for React 19 / Next.js 16.
 * Renders headings, bold, italics, links, blockquotes, lists, code, and paragraphs.
 * Completely immune to hydration mismatches and runs seamlessly at the edge / Cloudflare CDN.
 */
export function MarkdownRenderer({ content, className = '' }: MarkdownRendererProps) {
  if (!content || !content.trim()) {
    return <p className="text-muted-foreground italic text-sm">No biography or CV details provided yet.</p>;
  }

  // Pre-process inline tokens (bold, italic, code, links)
  const renderInline = (text: string): React.ReactNode[] => {
    // Regex for inline code, links, bold, italic
    const parts: React.ReactNode[] = [];
    let remaining = text;
    let keyIdx = 0;

    while (remaining.length > 0) {
      // 1. Inline code: `code`
      const codeMatch = remaining.match(/^`([^`]+)`/);
      if (codeMatch) {
        parts.push(
          <code
            key={`c-${keyIdx++}`}
            className="px-1.5 py-0.5 rounded bg-muted font-mono text-xs text-primary"
          >
            {codeMatch[1]}
          </code>
        );
        remaining = remaining.slice(codeMatch[0].length);
        continue;
      }

      // 2. Links: [label](url)
      const linkMatch = remaining.match(/^\[([^\]]+)\]\(([^)]+)\)/);
      if (linkMatch) {
        const url = linkMatch[2].trim();
        const safeUrl = url.startsWith('http://') || url.startsWith('https://') || url.startsWith('mailto:') ? url : '#';
        parts.push(
          <a
            key={`l-${keyIdx++}`}
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline font-medium inline-flex items-center gap-0.5"
          >
            {linkMatch[1]}
          </a>
        );
        remaining = remaining.slice(linkMatch[0].length);
        continue;
      }

      // 3. Bold: **bold** or __bold__
      const boldMatch = remaining.match(/^(\*\*|__)(.*?)\1/);
      if (boldMatch) {
        parts.push(
          <strong key={`b-${keyIdx++}`} className="font-bold text-foreground">
            {boldMatch[2]}
          </strong>
        );
        remaining = remaining.slice(boldMatch[0].length);
        continue;
      }

      // 4. Italic: *italic* or _italic_
      const italicMatch = remaining.match(/^(\*|_)(.*?)\1/);
      if (italicMatch) {
        parts.push(
          <em key={`i-${keyIdx++}`} className="italic">
            {italicMatch[2]}
          </em>
        );
        remaining = remaining.slice(italicMatch[0].length);
        continue;
      }

      // 5. Normal text chunk up to next special character
      const nextSpecial = remaining.search(/[`\[*_]/);
      if (nextSpecial === -1) {
        parts.push(remaining);
        break;
      } else if (nextSpecial === 0) {
        // Special char wasn't part of a valid token, output raw char
        parts.push(remaining[0]);
        remaining = remaining.slice(1);
      } else {
        parts.push(remaining.slice(0, nextSpecial));
        remaining = remaining.slice(nextSpecial);
      }
    }

    return parts;
  };

  // Block level parser
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const elements: React.ReactNode[] = [];
  let inCodeBlock = false;
  let codeBlockLines: string[] = [];
  let inList = false;
  let listItems: React.ReactNode[] = [];
  let listType: 'ul' | 'ol' = 'ul';

  const flushList = (key: string) => {
    if (inList && listItems.length > 0) {
      if (listType === 'ol') {
        elements.push(
          <ol key={key} className="list-decimal pl-5 space-y-1.5 text-sm text-foreground my-2">
            {listItems}
          </ol>
        );
      } else {
        elements.push(
          <ul key={key} className="list-disc pl-5 space-y-1.5 text-sm text-foreground my-2">
            {listItems}
          </ul>
        );
      }
      listItems = [];
      inList = false;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Fenced code block toggle
    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        elements.push(
          <pre
            key={`codeblock-${i}`}
            className="p-3.5 my-3 rounded-lg bg-muted/80 text-foreground font-mono text-xs overflow-x-auto border"
          >
            <code>{codeBlockLines.join('\n')}</code>
          </pre>
        );
        codeBlockLines = [];
        inCodeBlock = false;
      } else {
        flushList(`list-before-code-${i}`);
        inCodeBlock = true;
      }
      continue;
    }

    if (inCodeBlock) {
      codeBlockLines.push(line);
      continue;
    }

    const trimmed = line.trim();

    // Empty lines
    if (!trimmed) {
      flushList(`list-flush-${i}`);
      continue;
    }

    // Headings
    if (trimmed.startsWith('# ')) {
      flushList(`list-before-h1-${i}`);
      elements.push(
        <h1 key={`h1-${i}`} className="text-xl sm:text-2xl font-extrabold text-foreground mt-4 mb-2">
          {renderInline(trimmed.slice(2))}
        </h1>
      );
      continue;
    }
    if (trimmed.startsWith('## ')) {
      flushList(`list-before-h2-${i}`);
      elements.push(
        <h2 key={`h2-${i}`} className="text-lg sm:text-xl font-bold text-foreground mt-3.5 mb-1.5 border-b pb-1">
          {renderInline(trimmed.slice(3))}
        </h2>
      );
      continue;
    }
    if (trimmed.startsWith('### ')) {
      flushList(`list-before-h3-${i}`);
      elements.push(
        <h3 key={`h3-${i}`} className="text-base sm:text-lg font-semibold text-foreground mt-3 mb-1">
          {renderInline(trimmed.slice(4))}
        </h3>
      );
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      flushList(`list-before-quote-${i}`);
      elements.push(
        <blockquote
          key={`quote-${i}`}
          className="pl-3.5 my-2 border-l-2 border-primary/60 text-muted-foreground italic text-sm"
        >
          {renderInline(trimmed.slice(2))}
        </blockquote>
      );
      continue;
    }

    // Unordered List (- or *)
    const ulMatch = trimmed.match(/^[-*]\s+(.*)$/);
    if (ulMatch) {
      if (!inList || listType !== 'ul') {
        flushList(`switch-to-ul-${i}`);
        inList = true;
        listType = 'ul';
      }
      listItems.push(<li key={`li-${i}`}>{renderInline(ulMatch[1])}</li>);
      continue;
    }

    // Ordered List (1. 2.)
    const olMatch = trimmed.match(/^\d+\.\s+(.*)$/);
    if (olMatch) {
      if (!inList || listType !== 'ol') {
        flushList(`switch-to-ol-${i}`);
        inList = true;
        listType = 'ol';
      }
      listItems.push(<li key={`li-${i}`}>{renderInline(olMatch[1])}</li>);
      continue;
    }

    // Normal paragraph
    flushList(`list-before-p-${i}`);
    elements.push(
      <p key={`p-${i}`} className="text-sm text-foreground/90 leading-relaxed my-1.5">
        {renderInline(line)}
      </p>
    );
  }

  flushList('final-list');

  return <div className={`space-y-1.5 text-left ${className}`}>{elements}</div>;
}
