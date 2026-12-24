import { z } from 'zod';
import { tenantConfigSchema, type SectionId } from '../tenant/schema';
import { captionSchema, type VisibilityResult } from './gallery';

const VIDEO_TYPES = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' } as const;
export type VideoExt = (typeof VIDEO_TYPES)[keyof typeof VIDEO_TYPES];
const VIDEO_MAX_BYTES = 50 * 1024 * 1024;
export const VIDEOS_MAX = 6;
export const POSTER_MAX_SIDE = 1280;

type VideoCheck = 'ok' | 'type' | 'size';

export function videoExt(type: string): VideoExt | null {
  return (VIDEO_TYPES as Record<string, VideoExt>)[type] ?? null;
}

export function checkVideoFile(file: { type: string; size: number }): VideoCheck {
  if (!videoExt(file.type)) return 'type';
  if (file.size > VIDEO_MAX_BYTES) return 'size';
  return 'ok';
}

export function isVideoKey(key: string): boolean {
  return /^[A-Za-z0-9_-]{1,40}$/.test(key);
}

export function videoPath(tenantId: string, key: string, ext: VideoExt): string {
  return `${tenantId}/${key}.${ext}`;
}

export function posterPath(tenantId: string, key: string): string {
  return `${tenantId}/${key}-poster.jpg`;
}

export const newVideoSchema = z.object({
  key: z.string().refine(isVideoKey),
  ext: z.enum(['mp4', 'webm', 'mov']),
  caption: captionSchema,
  width: z.number().int().min(1).max(10000),
  height: z.number().int().min(1).max(10000),
});

export const SHARP_VIDEO_SIDE = 720;

export function isLowResolution(video: { width: number; height: number }): boolean {
  return Math.min(video.width, video.height) < SHARP_VIDEO_SIDE;
}

export function moveKey(keys: string[], key: string, direction: -1 | 1): string[] {
  const from = keys.indexOf(key);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= keys.length) return keys;
  const next = [...keys];
  [next[from], next[to]] = [next[to]!, next[from]!];
  return next;
}

export function isPortrait(videos: { width: number; height: number }[]): boolean {
  const portrait = videos.filter((v) => v.height > v.width).length;
  return portrait * 2 >= videos.length;
}

export function withVideosSection(sections: SectionId[]): SectionId[] {
  if (sections.includes('videos')) return sections;
  const after = ['gallery', 'team', 'priceList', 'services', 'process'] as const;
  const anchor = after.map((s) => sections.indexOf(s)).find((i) => i >= 0);
  if (anchor !== undefined) return [...sections.slice(0, anchor + 1), 'videos', ...sections.slice(anchor + 1)];
  const before = ['cta', 'contact'].map((s) => sections.indexOf(s as SectionId)).find((i) => i >= 0);
  return before === undefined ? [...sections, 'videos'] : [...sections.slice(0, before), 'videos', ...sections.slice(before)];
}

export function applyVideosVisibility(rawConfig: unknown, visible: boolean): VisibilityResult {
  const base = rawConfig && typeof rawConfig === 'object' ? (rawConfig as Record<string, unknown>) : {};
  const current = tenantConfigSchema.safeParse(base);
  if (!current.success) return { ok: false };
  const { sections } = current.data;
  const config = { ...base, sections: visible ? withVideosSection(sections) : sections.filter((s) => s !== 'videos') };
  return tenantConfigSchema.safeParse(config).success ? { ok: true, config } : { ok: false };
}
