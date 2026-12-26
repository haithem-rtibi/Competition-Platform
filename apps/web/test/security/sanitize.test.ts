import { describe, it, expect } from 'vitest';
import {
  sanitizeSvg,
  validateMarkdownUpload,
} from '../../lib/security/sanitize';

describe('Upload Security & Content Sanitization', () => {
  describe('sanitizeSvg', () => {
    it('allows valid clean SVG with paths and shapes', () => {
      const cleanSvg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="40" fill="blue" />
          <path d="M10 10 H 90 V 90 H 10 Z" fill="red" />
        </svg>
      `;
      const result = sanitizeSvg(cleanSvg);
      expect(result.valid).toBe(true);
      expect(result.sanitized).toContain('<circle');
      expect(result.sanitized).toContain('<path');
    });

    it('strips <script> tags completely to prevent XSS', () => {
      const dirtySvg = `
        <svg xmlns="http://www.w3.org/2000/svg">
          <script type="text/javascript">alert('xss');</script>
          <rect width="100" height="100" fill="green" />
        </svg>
      `;
      const result = sanitizeSvg(dirtySvg);
      expect(result.valid).toBe(true);
      expect(result.sanitized).not.toContain('<script');
      expect(result.sanitized).not.toContain("alert('xss')");
      expect(result.sanitized).toContain('<rect');
    });

    it('strips inline on* event handler attributes', () => {
      const dirtySvg = `
        <svg xmlns="http://www.w3.org/2000/svg" onload="alert('pwned')" onerror="console.log('err')">
          <circle cx="20" cy="20" r="10" onclick="alert('click')" />
        </svg>
      `;
      const result = sanitizeSvg(dirtySvg);
      expect(result.valid).toBe(true);
      expect(result.sanitized).not.toContain('onload');
      expect(result.sanitized).not.toContain('onerror');
      expect(result.sanitized).not.toContain('onclick');
      expect(result.sanitized).toContain('<circle');
    });

    it('neutralizes javascript: URI schemes in href and xlink:href', () => {
      const dirtySvg = `
        <svg xmlns="http://www.w3.org/2000/svg">
          <a href="javascript:alert('xss')">
            <text>Click me</text>
          </a>
          <image xlink:href="javascript:evil()" />
        </svg>
      `;
      const result = sanitizeSvg(dirtySvg);
      expect(result.valid).toBe(true);
      expect(result.sanitized).not.toContain('javascript:alert');
      expect(result.sanitized).not.toContain('javascript:evil');
    });

    it('rejects external entity declarations (XXE vulnerability protection)', () => {
      const xxeSvg = `
        <?xml version="1.0" encoding="ISO-8859-1"?>
        <!DOCTYPE foo [
          <!ELEMENT foo ANY >
          <!ENTITY xxe SYSTEM "file:///etc/passwd" >
        ]>
        <svg>&xxe;</svg>
      `;
      const result = sanitizeSvg(xxeSvg);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('XXE');
    });

    it('strips dangerous embedded elements (<foreignObject>, <iframe>, <embed>)', () => {
      const dangerousSvg = `
        <svg xmlns="http://www.w3.org/2000/svg">
          <foreignObject width="100" height="50">
            <body xmlns="http://www.w3.org/1999/xhtml">
              <iframe src="https://attacker.com/evil"></iframe>
            </body>
          </foreignObject>
          <embed src="malware.swf" />
          <circle cx="10" cy="10" r="5" />
        </svg>
      `;
      const result = sanitizeSvg(dangerousSvg);
      expect(result.valid).toBe(true);
      expect(result.sanitized).not.toContain('<foreignObject');
      expect(result.sanitized).not.toContain('<iframe');
      expect(result.sanitized).not.toContain('<embed');
      expect(result.sanitized).toContain('<circle');
    });
  });

  describe('validateMarkdownUpload', () => {
    it('accepts legitimate Markdown files under 5MB', () => {
      const validFile = {
        name: 'architecture.md',
        size: 150 * 1024, // 150 KB
        type: 'text/markdown',
      };
      const res = validateMarkdownUpload(validFile);
      expect(res.valid).toBe(true);
      expect(res.error).toBeUndefined();
    });

    it('rejects non-markdown file extensions', () => {
      const invalidFiles = [
        { name: 'payload.exe', size: 1000, type: 'application/octet-stream' },
        { name: 'script.js', size: 1000, type: 'text/javascript' },
        { name: 'page.html', size: 1000, type: 'text/html' },
        { name: 'document.pdf', size: 1000, type: 'application/pdf' },
      ];

      for (const f of invalidFiles) {
        const res = validateMarkdownUpload(f);
        expect(res.valid).toBe(false);
        expect(res.error).toContain('Only Markdown (.md) documents are accepted');
      }
    });

    it('rejects files exceeding 5MB limit', () => {
      const oversizedFile = {
        name: 'huge_document.md',
        size: 6 * 1024 * 1024, // 6 MB > 5 MB
        type: 'text/markdown',
      };
      const res = validateMarkdownUpload(oversizedFile);
      expect(res.valid).toBe(false);
      expect(res.error).toContain('exceeds the 5 MB limit');
    });

    it('rejects null byte injection in file names', () => {
      const maliciousFile = {
        name: 'safe.md\0.exe',
        size: 2000,
        type: 'text/markdown',
      };
      const res = validateMarkdownUpload(maliciousFile);
      expect(res.valid).toBe(false);
      expect(res.error).toContain('null byte detected');
    });

    it('rejects 0-byte empty files', () => {
      const emptyFile = {
        name: 'empty.md',
        size: 0,
        type: 'text/markdown',
      };
      const res = validateMarkdownUpload(emptyFile);
      expect(res.valid).toBe(false);
      expect(res.error).toContain('empty');
    });
  });
});
