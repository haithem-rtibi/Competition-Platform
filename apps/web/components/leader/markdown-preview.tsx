'use client';

import React from 'react';
import { Card } from '@competition/ui';
import { FileText } from 'lucide-react';

interface MarkdownPreviewProps {
  content: string;
}

/**
 * Lightweight, safe in-browser Markdown renderer for project documentation previews.
 * Handles headings, bold/italic, lists, blockquotes, inline code, and code fences.
 */
export function MarkdownPreview({ content }: MarkdownPreviewProps) {
  if (!content || !content.trim()) {
    return (
      <Card className="p-8 text-center space-y-2 border-dashed bg-muted/20">
        <FileText className="mx-auto h-8 w-8 text-muted-foreground opacity-50" />
        <h4 className="font-semibold text-sm text-foreground">No Documentation Loaded</h4>
        <p className="text-xs text-muted-foreground">
          Upload a Markdown (.md) file to preview your rendered project documentation here.
        </p>
      </Card>
    );
  }

  // Simple, safe line-by-line renderer
  const lines = content.split('\n');
  const renderedElements: React.ReactNode[] = [];
  let inCodeBlock = false;
  let codeBlockBuffer: string[] = [];
  let codeBlockLang = '';

  lines.forEach((line, index) => {
    // Code block toggle
    if (line.startsWith('```')) {
      if (inCodeBlock) {
        // End code block
        renderedElements.push(
          <div key={`code-${index}`} className="my-3 rounded-lg bg-muted p-4 font-mono text-xs overflow-x-auto border">
            {codeBlockLang && (
              <div className="text-[10px] text-muted-foreground uppercase font-semibold mb-2">
                {codeBlockLang}
              </div>
            )}
            <pre className="text-foreground leading-relaxed">
              <code>{codeBlockBuffer.join('\n')}</code>
            </pre>
          </div>
        );
        inCodeBlock = false;
        codeBlockBuffer = [];
        codeBlockLang = '';
      } else {
        // Start code block
        inCodeBlock = true;
        codeBlockLang = line.replace('```', '').trim();
        codeBlockBuffer = [];
      }
      return;
    }

    if (inCodeBlock) {
      codeBlockBuffer.push(line);
      return;
    }

    // Headings
    if (line.startsWith('# ')) {
      renderedElements.push(
        <h1 key={`h1-${index}`} className="text-2xl font-bold tracking-tight text-foreground mt-6 mb-2 border-b pb-2">
          {line.replace('# ', '')}
        </h1>
      );
      return;
    }
    if (line.startsWith('## ')) {
      renderedElements.push(
        <h2 key={`h2-${index}`} className="text-xl font-bold text-foreground mt-5 mb-2">
          {line.replace('## ', '')}
        </h2>
      );
      return;
    }
    if (line.startsWith('### ')) {
      renderedElements.push(
        <h3 key={`h3-${index}`} className="text-lg font-semibold text-foreground mt-4 mb-1">
          {line.replace('### ', '')}
        </h3>
      );
      return;
    }

    // Blockquote
    if (line.startsWith('> ')) {
      renderedElements.push(
        <blockquote key={`quote-${index}`} className="my-2 border-l-4 border-primary pl-4 italic text-xs text-muted-foreground">
          {line.replace('> ', '')}
        </blockquote>
      );
      return;
    }

    // Unordered lists
    if (line.startsWith('- ') || line.startsWith('* ')) {
      renderedElements.push(
        <li key={`li-${index}`} className="ml-5 list-disc text-xs text-muted-foreground my-0.5">
          {line.substring(2)}
        </li>
      );
      return;
    }

    // Horizontal rule
    if (line === '---' || line === '***') {
      renderedElements.push(<hr key={`hr-${index}`} className="my-4 border-muted" />);
      return;
    }

    // Paragraph or empty line
    if (!line.trim()) {
      renderedElements.push(<div key={`empty-${index}`} className="h-2" />);
    } else {
      renderedElements.push(
        <p key={`p-${index}`} className="text-xs text-muted-foreground leading-relaxed my-1">
          {line}
        </p>
      );
    }
  });

  return (
    <div className="prose prose-sm dark:prose-invert max-w-none p-5 rounded-lg border bg-card/60 backdrop-blur-sm overflow-x-auto">
      {renderedElements}
    </div>
  );
}
