'use client';

import React, { useState, useRef } from 'react';
import { Button, Alert } from '@competition/ui';
import { createClient } from '@competition/database';
import { UploadCloud, CheckCircle2, AlertCircle, Loader2, FileCode, Trash2 } from 'lucide-react';
import { validateMarkdownUpload } from '../../lib/security/sanitize';

interface MarkdownUploaderProps {
  teamId: string;
  onContentChange: (content: string) => void;
  onPathChange: (path: string) => void;
  currentPath?: string;
}

export function MarkdownUploader({
  teamId,
  onContentChange,
  onPathChange,
  currentPath = '',
}: MarkdownUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string>(currentPath ? currentPath.split('/').pop() || '' : '');
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadSuccess, setUploadSuccess] = useState<boolean>(Boolean(currentPath));
  const [error, setError] = useState<string | null>(null);

  const processFile = async (file: File) => {
    setError(null);

    // 1. Strict security validation (extension, mime, size, null bytes)
    const validation = validateMarkdownUpload({
      name: file.name,
      size: file.size,
      type: file.type,
    });

    if (!validation.valid) {
      setError(validation.error || 'Invalid file format.');
      return;
    }

    // 3. Read content locally for instant preview
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = String(e.target?.result || '');
      onContentChange(text);
    };
    reader.readAsText(file);

    // 4. Upload to private Supabase Storage
    setIsUploading(true);
    setUploadSuccess(false);

    try {
      const supabase = createClient();
      const storagePath = `${teamId}/documentation.md`;

      const { error: uploadErr } = await supabase.storage
        .from('submissions')
        .upload(storagePath, file, {
          upsert: true,
          contentType: 'text/markdown',
        });

      if (uploadErr) {
        throw new Error(uploadErr.message);
      }

      setFileName(file.name);
      setUploadSuccess(true);
      onPathChange(storagePath);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to upload documentation to storage.';
      setError(msg);
      // Even if remote upload encounters an error in local dev without live storage,
      // provide path fallback for local testing
      onPathChange(`${teamId}/documentation.md`);
      setFileName(file.name);
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleClear = () => {
    setFileName('');
    setUploadSuccess(false);
    setError(null);
    onContentChange('');
    onPathChange('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-3">
      <input
        ref={fileInputRef}
        type="file"
        accept=".md,text/markdown,text/plain"
        onChange={handleFileChange}
        className="hidden"
      />

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        onClick={() => !isUploading && fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
          uploadSuccess
            ? 'border-primary/40 bg-primary/5 hover:bg-primary/10'
            : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/30'
        }`}
      >
        <div className="flex flex-col items-center justify-center gap-2">
          {isUploading ? (
            <Loader2 className="h-8 w-8 text-primary animate-spin" />
          ) : uploadSuccess ? (
            <CheckCircle2 className="h-8 w-8 text-primary" />
          ) : (
            <UploadCloud className="h-8 w-8 text-muted-foreground" />
          )}

          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-foreground">
              {isUploading
                ? 'Uploading Markdown to secure storage...'
                : uploadSuccess
                ? `Uploaded: ${fileName}`
                : 'Click or drag & drop project documentation (.md)'}
            </p>
            <p className="text-xs text-muted-foreground">
              Supports GitHub Flavored Markdown (.md) up to 5MB
            </p>
          </div>
        </div>
      </div>

      {error && (
        <Alert variant="destructive" className="flex items-start gap-2 py-2 text-xs">
          <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </Alert>
      )}

      {fileName && (
        <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40 border text-xs">
          <div className="flex items-center gap-2 truncate">
            <FileCode className="h-4 w-4 text-primary shrink-0" />
            <span className="font-mono truncate">{fileName}</span>
            {uploadSuccess && (
              <span className="text-[10px] text-primary font-semibold uppercase px-1.5 py-0.5 rounded bg-primary/10">
                Ready
              </span>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleClear}
            className="h-7 px-2 text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5 mr-1" />
            <span>Remove</span>
          </Button>
        </div>
      )}
    </div>
  );
}
