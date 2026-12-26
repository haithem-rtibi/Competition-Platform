'use client';

import React, { useState } from 'react';
import { Card, Button, Badge, Dialog, DialogContent, DialogHeader, DialogTitle } from '@competition/ui';
import { MarkdownPreview } from '@/components/leader/markdown-preview';
import { UploadCloud, ExternalLink, FileText, Calendar, Code } from 'lucide-react';
import { FormattedDate } from '../common/client-date';

export interface SubmissionRow {
  id: string;
  teamId: string;
  teamName: string;
  githubUrl: string;
  documentationPath: string;
  customFields: Record<string, unknown>;
  submittedAt: string;
}

interface SubmissionsViewerProps {
  submissions: SubmissionRow[];
}

export function SubmissionsViewer({ submissions }: SubmissionsViewerProps) {
  const [selectedDoc, setSelectedDoc] = useState<{
    teamName: string;
    path: string;
    content?: string;
  } | null>(null);

  const handleOpenDoc = async (teamName: string, path: string) => {
    // Show placeholder while previewing or download path
    setSelectedDoc({
      teamName,
      path,
      content: `# Project Documentation: ${teamName}\n\n*Documentation stored at:* \`${path}\`\n\nTo view raw storage object, access the private \`submissions\` Supabase storage bucket.`,
    });
  };

  return (
    <div className="space-y-4">
      <Card className="border bg-card/60 backdrop-blur overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/50 text-muted-foreground uppercase text-[10px] tracking-wider border-b">
              <tr>
                <th className="py-3 px-4">Team</th>
                <th className="py-3 px-4">GitHub Repository</th>
                <th className="py-3 px-4">Documentation File</th>
                <th className="py-3 px-4">Custom Deliverables</th>
                <th className="py-3 px-4">Submitted At</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {submissions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-muted-foreground italic">
                    No project submissions received yet.
                  </td>
                </tr>
              ) : (
                submissions.map((sub) => (
                  <tr key={sub.id} className="hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-4 font-bold text-foreground">
                      {sub.teamName}
                    </td>
                    <td className="py-3 px-4">
                      <a
                        href={sub.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline font-mono inline-flex items-center gap-1"
                      >
                        <span className="truncate max-w-[200px]">{sub.githubUrl}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </td>
                    <td className="py-3 px-4 font-mono text-muted-foreground">
                      <span className="truncate max-w-[160px] inline-block" title={sub.documentationPath}>
                        {sub.documentationPath.split('/').pop()}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      {Object.keys(sub.customFields || {}).length > 0 ? (
                        <div className="flex items-center gap-1 flex-wrap">
                          {Object.entries(sub.customFields).map(([k, v]) => (
                            <Badge key={k} variant="outline" className="text-[10px] font-mono">
                              {k}: {String(v).slice(0, 15)}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <span className="italic text-muted-foreground/60">None</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-muted-foreground/80" suppressHydrationWarning>
                      <FormattedDate date={sub.submittedAt} format="datetime" />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenDoc(sub.teamName, sub.documentationPath)}
                        className="h-7 px-2 text-xs gap-1"
                      >
                        <FileText className="h-3 w-3" />
                        <span>Inspect</span>
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Markdown Inspection Dialog */}
      {selectedDoc && (
        <Dialog open={true} onOpenChange={() => setSelectedDoc(null)}>
          <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                <span>Deliverables: {selectedDoc.teamName}</span>
              </DialogTitle>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-4 border rounded-lg bg-card">
              <MarkdownPreview content={selectedDoc.content || ''} />
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
