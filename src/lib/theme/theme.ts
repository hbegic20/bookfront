import type { Theme } from '../tenant/schema';

/**
 * Turns a tenant theme into CSS custom properties. Put the result in the `style`
 * of the tenant layout's root element; `src/styles/theme.css` maps them to
 * Tailwind utilities (bg-bg, text-fg, bg-primary, rounded-brand, font-heading…).
 */
export function themeToCssVars(theme: Theme): Record<string, string> {
  const c = theme.colors;
  return {
    '--brand-bg': c.bg,
    '--brand-surface': c.surface,
    '--brand-fg': c.text,
    '--brand-muted': c.muted,
    '--brand-primary': c.primary,
    '--brand-primary-fg': c.primaryText,
    '--brand-border': c.border,
    '--brand-radius': `${theme.radius}px`,
    '--brand-font-heading': `'${theme.fontHeading}', system-ui, sans-serif`,
    '--brand-font-body': `'${theme.fontBody}', system-ui, sans-serif`,
    '--brand-heading-case': theme.headingCase === 'uppercase' ? 'uppercase' : 'none',
    'color-scheme': theme.mode,
  };
}

/** Google Fonts stylesheet URL for the tenant's two fonts. */
export function googleFontsHref(theme: Theme): string {
  const families = [...new Set([theme.fontHeading, theme.fontBody])]
    .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, '+')}:wght@400;500;600;700;800`)
    .join('&');
  return `https://fonts.googleapis.com/css2?${families}&display=swap`;
}

/* ---------- Contrast check, used by Brand settings to warn the owner ---------- */

function channel(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG contrast ratio between two hex colours, 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export interface ContrastIssue {
  pair: string;
  ratio: number;
  required: number;
}

/** Pairs that must stay readable. Normal text needs 4.5:1 (WCAG AA). */
export function checkThemeContrast(theme: Theme): ContrastIssue[] {
  const c = theme.colors;
  const pairs: [string, string, string, number][] = [
    ['text on background', c.text, c.bg, 4.5],
    ['text on surface', c.text, c.surface, 4.5],
    ['muted text on background', c.muted, c.bg, 4.5],
    ['muted text on surface', c.muted, c.surface, 4.5],
    ['button text on primary', c.primaryText, c.primary, 4.5],
  ];
  return pairs
    .map(([pair, fg, bg, required]) => ({ pair, ratio: Math.round(contrastRatio(fg, bg) * 100) / 100, required }))
    .filter((p) => p.ratio < p.required);
}
