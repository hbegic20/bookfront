import { phoneDigits } from '../text';
import type { SectionId, TenantConfig } from './schema';

const LINKABLE: SectionId[] = ['process', 'services', 'priceList', 'gallery', 'videos', 'team', 'reviews', 'contact'];

export interface SectionData {
  galleryItems: number;
  videos: number;
  services: number;
  staff: number;
}

export function shownSections(config: Pick<TenantConfig, 'sections' | 'features' | 'content'>, data: SectionData): SectionId[] {
  const hasContent: Partial<Record<SectionId, boolean>> = {
    gallery: config.features.gallery && data.galleryItems > 0,
    videos: data.videos > 0,
    services: data.services > 0,
    priceList: data.services > 0,
    team: data.staff > 0,
    stats: config.content.stats.length > 0,
    reviews: config.content.reviews.length > 0,
  };
  return config.sections.filter((s) => hasContent[s] ?? true);
}

export function linkableSections(sections: SectionId[]): SectionId[] {
  return sections.filter((s) => LINKABLE.includes(s));
}

export function splitHeadline(headline: string): [string, string] {
  const text = headline.trim();
  const comma = text.lastIndexOf(',');
  if (comma > 0 && comma < text.length - 1) return [text.slice(0, comma + 1) + ' ', text.slice(comma + 1).trim()];
  const words = text.split(/\s+/);
  if (words.length < 3) return ['', text];
  return [words.slice(0, -2).join(' ') + ' ', words.slice(-2).join(' ')];
}

export type PriceLabel =
  | { kind: 'exact'; price: string }
  | { kind: 'from'; price: string }
  | { kind: 'range'; from: string; to: string }
  | { kind: 'onRequest' };

export function priceLabel(priceFrom: number | null, priceTo: number | null, currency: string, locale: string): PriceLabel {
  if (priceFrom === null) return { kind: 'onRequest' };
  const fractions = [priceFrom, priceTo ?? priceFrom].every(Number.isInteger) ? 0 : 2;
  const fmt = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: fractions,
    maximumFractionDigits: 2,
  });
  if (priceTo === null) return { kind: 'from', price: fmt.format(priceFrom) };
  if (priceTo === priceFrom) return { kind: 'exact', price: fmt.format(priceFrom) };
  return { kind: 'range', from: fmt.format(priceFrom), to: fmt.format(priceTo) };
}

export function formatPrice(value: number, currency: string, locale: string): string {
  const p = priceLabel(value, value, currency, locale);
  return p.kind === 'exact' ? p.price : '';
}

export interface GalleryItem {
  key: string;
  before: string | null;
  after: string;
}

export function galleryItems(fileNames: string[]): GalleryItem[] {
  const byKey = new Map<string, { before?: string; after?: string }>();
  for (const name of fileNames) {
    const m = /^(.+)-(before|after)\.(jpe?g|png|webp)$/i.exec(name);
    if (!m) continue;
    const key = m[1]!;
    const entry = byKey.get(key) ?? {};
    entry[m[2]!.toLowerCase() as 'before' | 'after'] = name;
    byKey.set(key, entry);
  }
  return [...byKey.entries()]
    .filter((e): e is [string, { before?: string; after: string }] => Boolean(e[1].after))
    .sort(([a], [b]) => b.localeCompare(a, undefined, { numeric: true }))
    .map(([key, { before, after }]) => ({ key, before: before ?? null, after }));
}

export function galleryTitle(d: { caption: string; car: string; service: string }): string {
  return d.car || d.caption || d.service;
}

export function galleryMeta(d: { caption: string; car: string; service: string; duration: string }): string[] {
  const title = galleryTitle(d);
  return [d.service, d.duration].filter((v) => v && v !== title);
}

export function bookLabelKey(mode: TenantConfig['booking']['mode']): 'book' | 'bookSlot' {
  return mode === 'time_slots' ? 'bookSlot' : 'book';
}

export function telHref(phone: string): string {
  return `tel:${phoneDigits(phone)}`;
}

export function viberHref(phone: string): string {
  return `viber://chat?number=${encodeURIComponent(phoneDigits(phone))}`;
}

export function fullAddress(contact: Pick<TenantConfig['contact'], 'address' | 'city'>): string {
  return [contact.address, contact.city].filter(Boolean).join(', ');
}

export function mapHref(contact: Pick<TenantConfig['contact'], 'address' | 'city' | 'mapUrl'>): string {
  if (contact.mapUrl) return contact.mapUrl;
  const address = fullAddress(contact);
  return address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : '';
}
