import { z } from 'zod';
import { tenantConfigSchema, type SectionId } from '../tenant/schema';

export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const PHOTO_MAX_INPUT_BYTES = 25 * 1024 * 1024;
export const PHOTO_MAX_SIDE = 2000;
export const GALLERY_MAX_ITEMS = 60;
export const CAPTION_MAX = 120;

export const captionSchema = z.string().trim().max(CAPTION_MAX);

export const detailsSchema = z.object({
  caption: captionSchema,
  car: z.string().trim().max(60),
  service: z.string().trim().max(80),
  duration: z.string().trim().max(40),
});
export type GalleryDetails = z.infer<typeof detailsSchema>;

export const emptyDetails: GalleryDetails = { caption: '', car: '', service: '', duration: '' };

export function hasDetails(d: GalleryDetails): boolean {
  return Object.values(d).some(Boolean);
}

export type PhotoCheck = 'ok' | 'type' | 'size';

export function checkPhotoFile(file: { type: string; size: number }): PhotoCheck {
  if (!(PHOTO_TYPES as readonly string[]).includes(file.type)) return 'type';
  if (file.size > PHOTO_MAX_INPUT_BYTES) return 'size';
  return 'ok';
}

export function fitWithin(width: number, height: number, max = PHOTO_MAX_SIDE): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

export function galleryPath(tenantId: string, key: string, side: 'before' | 'after'): string {
  return `${tenantId}/${key}-${side}.jpg`;
}

export function galleryFileKey(fileName: string): string | null {
  return /^(.+)-(before|after)\.(jpe?g|png|webp)$/i.exec(fileName)?.[1] ?? null;
}

export function isGalleryKey(key: string): boolean {
  return /^[A-Za-z0-9_-]{1,40}$/.test(key);
}

export function withGallerySection(sections: SectionId[]): SectionId[] {
  if (sections.includes('gallery')) return sections;
  const anchor = Math.max(...(['process', 'services', 'priceList', 'team'] as const).map((s) => sections.indexOf(s)));
  if (anchor >= 0) return [...sections.slice(0, anchor + 1), 'gallery', ...sections.slice(anchor + 1)];
  const before = ['cta', 'contact'].map((s) => sections.indexOf(s as SectionId)).find((i) => i >= 0);
  return before === undefined ? [...sections, 'gallery'] : [...sections.slice(0, before), 'gallery', ...sections.slice(before)];
}

export type VisibilityResult = { ok: true; config: Record<string, unknown> } | { ok: false };

export function applyGalleryVisibility(rawConfig: unknown, visible: boolean): VisibilityResult {
  const base = rawConfig && typeof rawConfig === 'object' ? (rawConfig as Record<string, unknown>) : {};
  const current = tenantConfigSchema.safeParse(base);
  if (!current.success) return { ok: false };
  const { features, sections } = current.data;
  const config = {
    ...base,
    features: { ...features, gallery: visible },
    sections: visible ? withGallerySection(sections) : sections,
  };
  return tenantConfigSchema.safeParse(config).success ? { ok: true, config } : { ok: false };
}
