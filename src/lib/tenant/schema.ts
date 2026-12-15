import { z } from 'zod';

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a 6-digit hex colour like #2563EB');
const weekday = z.number().int().min(0).max(6);
export const webUrl = z.string().url().regex(/^https?:\/\//i, 'Use an http(s) link');

export const sectionIds = [
  'hero',
  'process',
  'services',
  'priceList',
  'gallery',
  'team',
  'stats',
  'reviews',
  'cta',
  'contact',
] as const;
export type SectionId = (typeof sectionIds)[number];

export const themeSchema = z.object({
  mode: z.enum(['light', 'dark']),
  colors: z.object({
    bg: hex,
    surface: hex,
    text: hex,
    muted: hex,
    primary: hex,
    primaryText: hex,
    border: hex,
    ink: hex,
  }),
  radius: z.number().int().min(0).max(32),
  fontHeading: z.string().min(1),
  fontBody: z.string().min(1),
  headingCase: z.enum(['normal', 'uppercase']).default('normal'),
});
export type Theme = z.infer<typeof themeSchema>;

const dayCapacityBooking = z.object({
  mode: z.literal('day_capacity'),
  capacityPerDay: z.number().int().min(1).max(100),
  openWeekdays: z.array(weekday).min(1),
  dropOffTime: z.string().regex(/^\d{2}:\d{2}$/).default('08:00'),
  fewThreshold: z.number().int().min(0).default(1),
  maxDaysAhead: z.number().int().min(1).max(365).default(60),
});

const timeSlotsBooking = z.object({
  mode: z.literal('time_slots'),
  stepMinutes: z.number().int().min(5).max(120).default(15),
  bufferMinutes: z.number().int().min(0).max(60).default(0),
  minNoticeMinutes: z.number().int().min(0).default(60),
  maxDaysAhead: z.number().int().min(1).max(365).default(30),
});

export const bookingSchema = z.discriminatedUnion('mode', [dayCapacityBooking, timeSlotsBooking]);
export type BookingConfig = z.infer<typeof bookingSchema>;

export const pageContentSchema = z.object({
  eyebrow: z.string().default(''),
  headline: z.string().default(''),
  subheadline: z.string().default(''),
  stats: z
    .array(z.object({ value: z.string().min(1).max(12), label: z.string().min(1).max(48) }))
    .max(4)
    .default([]),
  reviews: z
    .array(
      z.object({
        quote: z.string().min(1).max(400),
        author: z.string().min(1).max(60),
        detail: z.string().max(60).default(''),
      }),
    )
    .max(6)
    .default([]),
  reviewsUrl: webUrl.or(z.literal('')).default(''),
});
export type PageContent = z.infer<typeof pageContentSchema>;

export const tenantConfigSchema = z.object({
  name: z.string().min(1).max(80),
  preset: z.enum(['car-upholstery', 'barber', 'salon', 'car-wash', 'custom']),
  logo: z
    .object({
      path: z.string(),
      alt: z.string(),
    })
    .nullable()
    .default(null),
  theme: themeSchema,
  locales: z.array(z.enum(['bs', 'en'])).min(1).default(['bs', 'en']),
  defaultLocale: z.enum(['bs', 'en']).default('bs'),
  timezone: z.string().default('Europe/Sarajevo'),
  currency: z.string().length(3).default('BAM'),
  booking: bookingSchema,
  features: z.object({
    quoteRequests: z.boolean().default(false),
    staffPicker: z.boolean().default(false),
    statusPage: z.boolean().default(true),
    gallery: z.boolean().default(true),
  }),
  sections: z.array(z.enum(sectionIds)).min(1),
  content: pageContentSchema.default({ eyebrow: '', headline: '', subheadline: '', stats: [], reviews: [], reviewsUrl: '' }),
  contact: z.object({
    phone: z.string().default(''),
    email: z.string().email().or(z.literal('')).default(''),
    address: z.string().default(''),
    city: z.string().default(''),
    hoursText: z.string().default(''),
    viber: z.boolean().default(false),
    whatsapp: z.boolean().default(false),
    mapUrl: z.string().url().or(z.literal('')).default(''),
  }),
  social: z
    .object({
      facebook: z.string().url().or(z.literal('')).default(''),
      instagram: z.string().url().or(z.literal('')).default(''),
    })
    .default({ facebook: '', instagram: '' }),
});

export type TenantConfig = z.infer<typeof tenantConfigSchema>;

export function parseTenantConfig(raw: unknown, slug = 'unknown'): TenantConfig {
  const result = tenantConfigSchema.safeParse(raw);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid config for tenant "${slug}":\n${issues}`);
  }
  return result.data;
}
