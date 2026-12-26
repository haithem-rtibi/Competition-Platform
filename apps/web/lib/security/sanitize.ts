/**
 * Security Content Sanitization & File Upload Verification (Phase 06 §3)
 * Protects against Stored XSS, XML External Entity (XXE) attacks, and unauthorized file uploads.
 */

export interface SvgSanitizeResult {
  valid: boolean;
  sanitized: string;
  error?: string;
}

export interface MarkdownUploadValidationResult {
  valid: boolean;
  error?: string;
}

const MAX_MARKDOWN_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_MARKDOWN_MIME_TYPES = new Set([
  'text/markdown',
  'text/x-markdown',
  'text/plain',
  'application/octet-stream', // often returned by browsers for .md files on Windows
]);

/**
 * Validates a Markdown file upload before saving to Supabase Storage.
 * Enforces extension check (.md), MIME type verification, null-byte rejection, and 5MB size limit.
 */
export function validateMarkdownUpload(file: {
  name: string;
  size: number;
  type?: string;
}): MarkdownUploadValidationResult {
  if (!file || !file.name) {
    return { valid: false, error: 'No file provided for upload.' };
  }

  // 1. Check for null byte injection
  if (file.name.includes('\0')) {
    return { valid: false, error: 'Invalid file name: null byte detected.' };
  }

  // 2. Enforce extension check
  const lowerName = file.name.toLowerCase().trim();
  if (!lowerName.endsWith('.md')) {
    return {
      valid: false,
      error: 'Invalid file format. Only Markdown (.md) documents are accepted.',
    };
  }

  // 3. Enforce maximum file size check (< 5MB)
  if (file.size <= 0) {
    return { valid: false, error: 'File is empty (0 bytes).' };
  }

  if (file.size > MAX_MARKDOWN_SIZE_BYTES) {
    return {
      valid: false,
      error: `File size exceeds the 5 MB limit (file size: ${(file.size / (1024 * 1024)).toFixed(2)} MB).`,
    };
  }

  // 4. Enforce MIME type if provided
  if (file.type && file.type.trim()) {
    const normalizedType = file.type.toLowerCase().trim();
    if (!ALLOWED_MARKDOWN_MIME_TYPES.has(normalizedType)) {
      return {
        valid: false,
        error: `Invalid file MIME type "${file.type}". Must be text/markdown or text/plain.`,
      };
    }
  }

  return { valid: true };
}

/**
 * Sanitizes SVG XML content to eliminate Stored Cross-Site Scripting (XSS)
 * and XML External Entity (XXE) attacks.
 */
export function sanitizeSvg(svgContent: string): SvgSanitizeResult {
  if (!svgContent || typeof svgContent !== 'string') {
    return { valid: false, sanitized: '', error: 'Empty or invalid SVG content.' };
  }

  const trimmed = svgContent.trim();
  if (!trimmed.includes('<svg') && !trimmed.includes('<SVG')) {
    return { valid: false, sanitized: '', error: 'Content does not contain a valid <svg> root element.' };
  }

  // 1. Prevent XXE attacks (reject DTD with external entity or SYSTEM declaration)
  if (/<!ENTITY/i.test(trimmed) || /<!DOCTYPE[^>]*SYSTEM/i.test(trimmed)) {
    return {
      valid: false,
      sanitized: '',
      error: 'SVG contains prohibited XML entity declarations (XXE risk).',
    };
  }

  let sanitized = trimmed;

  // 2. Strip <script>...</script> tags entirely
  sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');

  // 3. Strip dangerous embedding elements (<foreignObject>, <embed>, <object>, <iframe>, <audio>, <video>)
  const dangerousTags = ['foreignObject', 'embed', 'object', 'iframe', 'audio', 'video'];
  for (const tag of dangerousTags) {
    const regExp = new RegExp(`<${tag}\\b[^<]*(?:(?!<\\/${tag}>)<[^<]*)*<\\/${tag}>`, 'gi');
    sanitized = sanitized.replace(regExp, '');
    const selfClosing = new RegExp(`<${tag}\\b[^>]*\\/?>`, 'gi');
    sanitized = sanitized.replace(selfClosing, '');
  }

  // 4. Strip inline event handlers (on* attributes like onload, onerror, onclick, onmouseover)
  sanitized = sanitized.replace(/\s+on[a-z]+\s*=\s*(['\"]).*?\1/gi, '');
  sanitized = sanitized.replace(/\s+on[a-z]+\s*=\s*[^>\s]+/gi, '');

  // 5. Strip javascript:, vbscript:, and data:text/html URI schemes in attributes (href, xlink:href, src)
  sanitized = sanitized.replace(
    /\b(href|xlink:href|src)\s*=\s*(['\"])\s*(?:javascript|vbscript|data\s*:\s*text\/html):.*?\2/gi,
    '$1=""'
  );

  return {
    valid: true,
    sanitized,
  };
}
