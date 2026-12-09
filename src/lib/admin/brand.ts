import { z } from 'zod';
import { tenantConfigSchema, themeSchema, type TenantConfig, type Theme } from '../tenant/schema';
import { checkThemeContrast, type ContrastIssue } from '../theme/theme';

export const BRAND_FONTS = [
  'Inter',
  'Archivo',
  'Barlow',
  'Bebas Neue',
  'DM Sans',
  'Fraunces',
  'Lora',
  'Manrope',
  'Montserrat',
  'Open Sans',
  'Oswald',
  'Outfit',
  'Playfair Display',
  'Plus Jakarta Sans',
  'Poppins',
  'Roboto',
  'Space Grotesk',
  'Work Sans',
] as const;

export const LOGO_TYPES = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' } as const;
export const LOGO_MAX_BYTES = 2 * 1024 * 1024;

export type LogoCheck = 'ok' | 'type' | 'size';

export function checkLogoFile(file: { type: string; size: number }): LogoCheck {
  if (!(file.type in LOGO_TYPES)) return 'type';
  if (file.size > LOGO_MAX_BYTES) return 'size';
  return 'ok';
}

export function logoPath(tenantId: string, type: keyof typeof LOGO_TYPES, stamp: number): string {
  return `${tenantId}/logo-${stamp}.${LOGO_TYPES[type]}`;
}

const fontName = z.string().regex(/^[A-Za-z0-9 ]{1,40}$/);

function brandSchema(tenantId: string) {
  const ownLogo = new RegExp(`^${tenantId}/logo-\\d+\\.(png|jpg|webp)$`);
  return z.object({
    theme: themeSchema.extend({ fontHeading: fontName, fontBody: fontName }),
    logo: z.object({ path: z.string().regex(ownLogo), alt: z.string().trim().min(1).max(120) }).nullable(),
  });
}

export type Brand = { theme: Theme; logo: TenantConfig['logo'] };

export type BrandResult =
  | { ok: true; config: Record<string, unknown>; brand: Brand }
  | { ok: false; reason: 'invalid' }
  | { ok: false; reason: 'contrast'; issues: ContrastIssue[] };

export function applyBrand(rawConfig: unknown, patch: unknown, tenantId: string): BrandResult {
  const parsed = brandSchema(tenantId).safeParse(patch);
  if (!parsed.success) return { ok: false, reason: 'invalid' };
  const issues = checkThemeContrast(parsed.data.theme);
  if (issues.length > 0) return { ok: false, reason: 'contrast', issues };

  const base = rawConfig && typeof rawConfig === 'object' ? (rawConfig as Record<string, unknown>) : {};
  const config = { ...base, theme: parsed.data.theme, logo: parsed.data.logo };
  if (!tenantConfigSchema.safeParse(config).success) return { ok: false, reason: 'invalid' };
  return { ok: true, config, brand: parsed.data };
}

export function staleLogo(previous: TenantConfig['logo'], next: TenantConfig['logo'], tenantId: string): string | null {
  if (!previous || previous.path === next?.path) return null;
  return previous.path.startsWith(`${tenantId}/logo-`) ? previous.path : null;
}
