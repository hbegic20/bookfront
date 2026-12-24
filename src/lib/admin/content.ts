import { z } from 'zod';
import { tenantConfigSchema, webUrl, type PageContent, type SectionId, type TenantConfig } from '../tenant/schema';

const text = (max: number) => z.string().trim().max(max);

const contentPatchSchema = z.object({
  eyebrow: text(60),
  headline: text(120),
  subheadline: text(240),
  stats: z.array(z.object({ value: text(12).min(1), label: text(48).min(1) })).max(4),
  reviews: z
    .array(z.object({ quote: text(400).min(1), author: text(60).min(1), detail: text(60) }))
    .max(6),
  reviewsUrl: z.string().trim().max(500).pipe(webUrl.or(z.literal(''))),
});

const contactPatchSchema = z.object({
  phone: text(30),
  viber: z.boolean(),
  whatsapp: z.boolean(),
  address: text(120),
  city: text(60),
  mapUrl: z.string().trim().max(500).pipe(webUrl.or(z.literal(''))),
});
export type ContactPatch = z.infer<typeof contactPatchSchema>;

export function contactPatch(contact: TenantConfig['contact']): ContactPatch {
  const { phone, viber, whatsapp, address, city, mapUrl } = contact;
  return { phone, viber, whatsapp, address, city, mapUrl };
}

export type ContactResult = { ok: true; config: Record<string, unknown> } | { ok: false; reason: 'invalid' };

export function applyContact(rawConfig: unknown, patch: unknown): ContactResult {
  const parsed = contactPatchSchema.safeParse(patch);
  if (!parsed.success) return { ok: false, reason: 'invalid' };
  const base = rawConfig && typeof rawConfig === 'object' ? (rawConfig as Record<string, unknown>) : {};
  const current = tenantConfigSchema.safeParse(base);
  if (!current.success) return { ok: false, reason: 'invalid' };
  const contact = { ...(base.contact as Record<string, unknown> | undefined), ...parsed.data };
  const config = { ...base, contact };
  if (!tenantConfigSchema.safeParse(config).success) return { ok: false, reason: 'invalid' };
  return { ok: true, config };
}

export type ContentResult = { ok: true; config: Record<string, unknown>; content: PageContent } | { ok: false; reason: 'invalid' };

export function withContentSections(sections: SectionId[], content: Pick<PageContent, 'stats' | 'reviews'>): SectionId[] {
  let next = [...sections];
  if (content.stats.length > 0 && !next.includes('stats')) {
    const hero = next.indexOf('hero');
    next.splice(hero + 1, 0, 'stats');
  }
  if (content.reviews.length > 0 && !next.includes('reviews')) {
    const before = ['cta', 'contact'].map((s) => next.indexOf(s as SectionId)).find((i) => i >= 0);
    next = before === undefined ? [...next, 'reviews'] : [...next.slice(0, before), 'reviews', ...next.slice(before)];
  }
  return next;
}

export function applyContent(rawConfig: unknown, patch: unknown): ContentResult {
  const parsed = contentPatchSchema.safeParse(patch);
  if (!parsed.success) return { ok: false, reason: 'invalid' };

  const base = rawConfig && typeof rawConfig === 'object' ? (rawConfig as Record<string, unknown>) : {};
  const current = tenantConfigSchema.safeParse(base);
  if (!current.success) return { ok: false, reason: 'invalid' };

  const content = parsed.data;
  const config = { ...base, content, sections: withContentSections(current.data.sections, content) };
  if (!tenantConfigSchema.safeParse(config).success) return { ok: false, reason: 'invalid' };
  return { ok: true, config, content };
}
