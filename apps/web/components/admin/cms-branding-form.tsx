'use client';

import React, { useState, useTransition } from 'react';
import { updateBrandingAction, uploadBrandingAssetAction } from '../../lib/actions/admin';
import { Input, Button, Card, Alert } from '@competition/ui';
import { Palette, CheckCircle2, AlertCircle, Loader2, Save, Upload, ImageIcon } from 'lucide-react';

interface CmsBrandingFormProps {
  initialColors: Record<string, string>;
  initialLogos: Record<string, string>;
}

function toValidHex(color: string | undefined | null, fallback: string): string {
  if (!color || typeof color !== 'string') return fallback;
  const trimmed = color.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed;
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    return '#' + trimmed.substring(1).split('').map((c) => c + c).join('');
  }
  const hslMatch =
    trimmed.match(/^hsl\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%\s*\)$/i) ||
    trimmed.match(/^([\d.]+)\s+([\d.]+)%\s+([\d.]+)%$/);
  if (hslMatch) {
    const h = parseFloat(hslMatch[1]);
    const s = parseFloat(hslMatch[2]);
    let l = parseFloat(hslMatch[3]) / 100;
    const a = (s * Math.min(l, 1 - l)) / 100;
    const f = (n: number) => {
      const k = (n + h / 30) % 12;
      const col = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
      return Math.round(255 * col).toString(16).padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
  }
  return fallback;
}

export function CmsBrandingForm({
  initialColors,
  initialLogos,
}: CmsBrandingFormProps) {
  const [colors, setColors] = useState({
    primary: toValidHex(initialColors.primary, '#0284c7'),
    secondary: toValidHex(initialColors.secondary, '#0f172a'),
    accent: toValidHex(initialColors.accent, '#f59e0b'),
  });

  const [logos, setLogos] = useState({
    light: initialLogos.light || '',
    dark: initialLogos.dark || '',
    favicon: initialLogos.favicon || '',
  });

  const [uploadingField, setUploadingField] = useState<string | null>(null);

  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [isPending, startTransition] = useTransition();

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    fieldKey: 'light' | 'dark' | 'favicon'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingField(fieldKey);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('assetType', fieldKey);

    const res = await uploadBrandingAssetAction(formData);
    setUploadingField(null);

    if (res.success && res.url) {
      setLogos((prev) => ({ ...prev, [fieldKey]: res.url }));
      setNotification({
        type: 'success',
        message: `${fieldKey === 'favicon' ? 'Favicon' : 'Logo'} uploaded to Supabase Storage successfully.`,
      });
    } else {
      setNotification({
        type: 'error',
        message: res.error || 'Failed to upload image.',
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateBrandingAction(colors, logos);
      if (res.success) {
        setNotification({
          type: 'success',
          message: 'Branding and theme colors saved successfully! Public pages updated.',
        });
      } else {
        setNotification({
          type: 'error',
          message: res.error || 'Failed to update branding settings.',
        });
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {notification && (
        <Alert
          variant={notification.type === 'error' ? 'destructive' : 'default'}
          className={`flex items-start justify-between py-3 text-xs ${
            notification.type === 'success'
              ? 'border-primary/40 bg-primary/10 text-primary'
              : ''
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-muted-foreground hover:text-foreground text-xs underline"
          >
            Dismiss
          </button>
        </Alert>
      )}

      {/* Brand Color Theme */}
      <Card className="p-5 border bg-card/60 backdrop-blur space-y-4">
        <h3 className="text-sm font-bold border-b pb-2 text-foreground flex items-center gap-2">
          <Palette className="h-4 w-4 text-primary" />
          <span>Brand Colors & CSS Theme</span>
        </h3>
        <p className="text-xs text-muted-foreground">
          Hex colors are automatically converted into dynamic HSL variables used across all public and leader interfaces.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Primary */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Primary Color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={toValidHex(colors.primary, '#0284c7')}
                onChange={(e) => setColors({ ...colors, primary: e.target.value })}
                className="h-9 w-10 p-0.5 rounded border border-input cursor-pointer bg-background"
              />
              <Input
                value={colors.primary}
                onChange={(e) => setColors({ ...colors, primary: e.target.value })}
                className="font-mono text-xs uppercase"
              />
            </div>
          </div>

          {/* Secondary */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Secondary Dark</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={toValidHex(colors.secondary, '#0f172a')}
                onChange={(e) => setColors({ ...colors, secondary: e.target.value })}
                className="h-9 w-10 p-0.5 rounded border border-input cursor-pointer bg-background"
              />
              <Input
                value={colors.secondary}
                onChange={(e) => setColors({ ...colors, secondary: e.target.value })}
                className="font-mono text-xs uppercase"
              />
            </div>
          </div>

          {/* Accent */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold">Accent Color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={toValidHex(colors.accent, '#f59e0b')}
                onChange={(e) => setColors({ ...colors, accent: e.target.value })}
                className="h-9 w-10 p-0.5 rounded border border-input cursor-pointer bg-background"
              />
              <Input
                value={colors.accent}
                onChange={(e) => setColors({ ...colors, accent: e.target.value })}
                className="font-mono text-xs uppercase"
              />
            </div>
          </div>
        </div>

        {/* Live Preview Swatch */}
        <div className="p-3 rounded-lg border bg-muted/40 space-y-1.5 mt-2">
          <p className="text-[11px] font-semibold text-muted-foreground">Live Theme Swatch:</p>
          <div className="flex items-center gap-3">
            <div
              className="px-3 py-1.5 rounded-md text-xs font-semibold shadow-xs"
              style={{
                backgroundColor: toValidHex(colors.primary, '#0284c7'),
                color: '#ffffff',
              }}
            >
              Primary Button
            </div>
            <div
              className="px-3 py-1.5 rounded-md text-xs font-semibold shadow-xs"
              style={{
                backgroundColor: toValidHex(colors.secondary, '#0f172a'),
                color: '#ffffff',
              }}
            >
              Secondary Dark
            </div>
            <div
              className="px-3 py-1.5 rounded-md text-xs font-semibold shadow-xs"
              style={{
                backgroundColor: toValidHex(colors.accent, '#f59e0b'),
                color: '#ffffff',
              }}
            >
              Accent Highlight
            </div>
          </div>
        </div>
      </Card>

      {/* Logos and Assets with Supabase Storage Integration */}
      <Card className="p-5 border bg-card/60 backdrop-blur space-y-4">
        <h3 className="text-sm font-bold border-b pb-2 text-foreground flex items-center gap-2">
          <ImageIcon className="h-4 w-4 text-primary" />
          <span>Logos & Brand Assets (Supabase Storage Enabled)</span>
        </h3>
        <p className="text-xs text-muted-foreground">
          Upload logo files directly to the public Supabase Storage bucket, or supply external CDN image URLs.
        </p>

        <div className="space-y-4">
          {/* Light Theme Logo */}
          <div className="space-y-2 p-3.5 rounded-lg border bg-muted/15">
            <label className="text-xs font-semibold">Light Theme Logo</label>
            <div className="flex items-center gap-3">
              {logos.light ? (
                <img
                  src={logos.light}
                  alt="Light Logo Preview"
                  className="h-10 w-24 object-contain rounded border bg-white p-1"
                />
              ) : (
                <div className="h-10 w-24 rounded border bg-muted flex items-center justify-center text-[10px] text-muted-foreground">
                  No Logo
                </div>
              )}
              <div className="flex-1">
                <Input
                  value={logos.light}
                  onChange={(e) => setLogos({ ...logos, light: e.target.value })}
                  placeholder="https://... or upload below"
                  className="text-xs"
                />
              </div>
              <div className="relative">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(e) => handleFileUpload(e, 'light')}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  disabled={uploadingField === 'light'}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploadingField === 'light'}
                  className="gap-1.5 text-xs"
                >
                  {uploadingField === 'light' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>Upload</span>
                </Button>
              </div>
            </div>
          </div>

          {/* Dark Theme Logo */}
          <div className="space-y-2 p-3.5 rounded-lg border bg-muted/15">
            <label className="text-xs font-semibold">Dark Theme Logo</label>
            <div className="flex items-center gap-3">
              {logos.dark ? (
                <img
                  src={logos.dark}
                  alt="Dark Logo Preview"
                  className="h-10 w-24 object-contain rounded border bg-slate-900 p-1"
                />
              ) : (
                <div className="h-10 w-24 rounded border bg-muted flex items-center justify-center text-[10px] text-muted-foreground">
                  No Logo
                </div>
              )}
              <div className="flex-1">
                <Input
                  value={logos.dark}
                  onChange={(e) => setLogos({ ...logos, dark: e.target.value })}
                  placeholder="https://... or upload below"
                  className="text-xs"
                />
              </div>
              <div className="relative">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(e) => handleFileUpload(e, 'dark')}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  disabled={uploadingField === 'dark'}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploadingField === 'dark'}
                  className="gap-1.5 text-xs"
                >
                  {uploadingField === 'dark' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>Upload</span>
                </Button>
              </div>
            </div>
          </div>

          {/* Favicon */}
          <div className="space-y-2 p-3.5 rounded-lg border bg-muted/15">
            <label className="text-xs font-semibold">Favicon Icon (.ico, .png, .svg)</label>
            <div className="flex items-center gap-3">
              {logos.favicon ? (
                <img
                  src={logos.favicon}
                  alt="Favicon Preview"
                  className="h-8 w-8 object-contain rounded border bg-white p-0.5"
                />
              ) : (
                <div className="h-8 w-8 rounded border bg-muted flex items-center justify-center text-[10px] text-muted-foreground">
                  ICO
                </div>
              )}
              <div className="flex-1">
                <Input
                  value={logos.favicon}
                  onChange={(e) => setLogos({ ...logos, favicon: e.target.value })}
                  placeholder="https://... or upload icon"
                  className="text-xs"
                />
              </div>
              <div className="relative">
                <input
                  type="file"
                  accept="image/png,image/x-icon,image/svg+xml,image/vnd.microsoft.icon"
                  onChange={(e) => handleFileUpload(e, 'favicon')}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  disabled={uploadingField === 'favicon'}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploadingField === 'favicon'}
                  className="gap-1.5 text-xs"
                >
                  {uploadingField === 'favicon' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>Upload</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending} className="gap-2 font-semibold shadow-md">
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>Apply Theme Branding</span>
        </Button>
      </div>
    </form>
  );
}
