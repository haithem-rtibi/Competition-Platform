'use client';

import React, { useMemo } from 'react';

interface BrandProviderProps {
  brandColors?: Record<string, string> | null;
  children: React.ReactNode;
}

/**
 * Converts hex (#RGB or #RRGGBB) to [h, s, l] channels (0-360, 0-100, 0-100)
 */
function hexToHsl(hex: string): { h: number; s: number; l: number; luminance: number } | null {
  let cleaned = hex.trim().replace(/^#/, '');
  if (cleaned.length === 3) {
    cleaned = cleaned.split('').map((c) => c + c).join('');
  }
  if (cleaned.length !== 6) return null;

  const r = parseInt(cleaned.substring(0, 2), 16) / 255;
  const g = parseInt(cleaned.substring(2, 4), 16) / 255;
  const b = parseInt(cleaned.substring(4, 6), 16) / 255;

  if (isNaN(r) || isNaN(g) || isNaN(b)) return null;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (delta !== 0) {
    s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    switch (max) {
      case r:
        h = ((g - b) / delta + (g < b ? 6 : 0)) * 60;
        break;
      case g:
        h = ((b - r) / delta + 2) * 60;
        break;
      case b:
        h = ((r - g) / delta + 4) * 60;
        break;
    }
  }

  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;

  return {
    h: Math.round(h * 10) / 10,
    s: Math.round(s * 1000) / 10,
    l: Math.round(l * 1000) / 10,
    luminance,
  };
}

/**
 * Normalizes any color representation (hex, rgb, hsl, or space-separated channels)
 * into Tailwind-compatible HSL channels: "H S% L%"
 */
function normalizeToHslChannels(color: string): { channels: string; isLight: boolean } | null {
  if (!color || typeof color !== 'string') return null;
  const trimmed = color.trim();

  // 1. Raw space-separated channels: "221.2 83.2% 53.3%"
  const rawMatch = trimmed.match(/^([\d.]+)\s+([\d.]+)%\s+([\d.]+)%$/);
  if (rawMatch) {
    const l = parseFloat(rawMatch[3]);
    return {
      channels: trimmed,
      isLight: l > 60,
    };
  }

  // 2. CSS hsl() wrapper: "hsl(221.2, 83.2%, 53.3%)" or "hsl(221.2 83.2% 53.3%)"
  const hslMatch = trimmed.match(/^hsl\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%\s*\)$/i);
  if (hslMatch) {
    const l = parseFloat(hslMatch[3]);
    return {
      channels: `${hslMatch[1]} ${hslMatch[2]}% ${hslMatch[3]}%`,
      isLight: l > 60,
    };
  }

  // 3. CSS rgb() wrapper: "rgb(240, 10, 144)"
  const rgbMatch = trimmed.match(/^rgb\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*\)$/i);
  if (rgbMatch) {
    const r = parseInt(rgbMatch[1], 10) / 255;
    const g = parseInt(rgbMatch[2], 10) / 255;
    const b = parseInt(rgbMatch[3], 10) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;
    if (delta !== 0) {
      s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
      switch (max) {
        case r: h = ((g - b) / delta + (g < b ? 6 : 0)) * 60; break;
        case g: h = ((b - r) / delta + 2) * 60; break;
        case b: h = ((r - g) / delta + 4) * 60; break;
      }
    }
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    return {
      channels: `${Math.round(h * 10) / 10} ${Math.round(s * 1000) / 10}% ${Math.round(l * 1000) / 10}%`,
      isLight: lum > 0.5,
    };
  }

  // 4. Hex string: "#f00a90"
  const hexResult = hexToHsl(trimmed);
  if (hexResult) {
    return {
      channels: `${hexResult.h} ${hexResult.s}% ${hexResult.l}%`,
      isLight: hexResult.luminance > 0.5,
    };
  }

  return null;
}

/**
 * Injects dynamic CSS variables for competition branding colors.
 * Translates input colors (hex, rgb, hsl) into space-separated HSL channels expected by Tailwind CSS.
 */
export function BrandProvider({ brandColors, children }: BrandProviderProps) {
  const cssVariables = useMemo(() => {
    if (!brandColors || typeof brandColors !== 'object') {
      return '';
    }

    const rules: string[] = [];

    // Map primary
    if (brandColors.primary) {
      const parsed = normalizeToHslChannels(brandColors.primary);
      if (parsed) {
        rules.push(`--primary: ${parsed.channels};`);
        rules.push(`--ring: ${parsed.channels};`);
        const fg = parsed.isLight ? '222.2 47.4% 11.2%' : '0 0% 100%';
        rules.push(`--primary-foreground: ${fg};`);
      }
    }

    if (brandColors.primaryForeground) {
      const parsedFg = normalizeToHslChannels(brandColors.primaryForeground);
      if (parsedFg) {
        rules.push(`--primary-foreground: ${parsedFg.channels};`);
      }
    }

    // Map secondary
    if (brandColors.secondary) {
      const parsed = normalizeToHslChannels(brandColors.secondary);
      if (parsed) {
        rules.push(`--secondary: ${parsed.channels};`);
        const fg = parsed.isLight ? '222.2 47.4% 11.2%' : '0 0% 100%';
        rules.push(`--secondary-foreground: ${fg};`);
      }
    }

    if (brandColors.secondaryForeground) {
      const parsedFg = normalizeToHslChannels(brandColors.secondaryForeground);
      if (parsedFg) {
        rules.push(`--secondary-foreground: ${parsedFg.channels};`);
      }
    }

    // Map accent
    if (brandColors.accent) {
      const parsed = normalizeToHslChannels(brandColors.accent);
      if (parsed) {
        rules.push(`--accent: ${parsed.channels};`);
        const fg = parsed.isLight ? '222.2 47.4% 11.2%' : '0 0% 100%';
        rules.push(`--accent-foreground: ${fg};`);
      }
    }

    if (brandColors.accentForeground) {
      const parsedFg = normalizeToHslChannels(brandColors.accentForeground);
      if (parsedFg) {
        rules.push(`--accent-foreground: ${parsedFg.channels};`);
      }
    }

    if (rules.length === 0) return '';
    return `:root, .dark { ${rules.join(' ')} }`;
  }, [brandColors]);

  return (
    <>
      {cssVariables && (
        <style dangerouslySetInnerHTML={{ __html: cssVariables }} />
      )}
      {children}
    </>
  );
}
