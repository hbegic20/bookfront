import { z } from 'zod';

/**
 * Everything that makes one business different from another.
 * Stored in `tenants.config` (jsonb) and validated with this schema on every load
 * and on every save from the admin "Brand settings" page.
 */

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a 6-digit hex colour like #C9955F');
const weekday = z.number().int().min(0).max(6); // 0 = Sunday

export const sectionIds = [
  'hero',
  'process',
  'services',
  'priceList',
  'gallery',
  'team',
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
    /** Text colour on top of `primary` (buttons). */
    primaryText: hex,
    border: hex,
  }),
  radius: z.number().int().min(0).max(32),
  fontHeading: z.string().min(1),
  fontBody: z.string().min(1),
  /** Optional extra treatment for headings, e.g. barber uses uppercase. */
  headingCase: z.enum(['normal', 'uppercase']).default('normal'),
});
export type Theme = z.infer<typeof themeSchema>;

const dayCapacityBooking = z.object({
  mode: z.literal('day_capacity'),
  capacityPerDay: z.number().int().min(1).max(100),
  openWeekdays: z.array(weekday).min(1),
  /** Shown to customers, e.g. "08:00". */
  dropOffTime: z.string().regex(/^\d{2}:\d{2}$/).default('08:00'),
  fewThreshold: z.number().int().min(0).default(1),
  maxDaysAhead: z.number().int().min(1).max(365).default(60),
});

const timeSlotsBooking = z.object({
  mode: z.literal('time_slots'),
  stepMinutes: z.number().int().min(5).max(120).default(15),
  bufferMinutes: z.number().int().min(0).max(60).default(0),
  /** Customers cannot book closer than this to now. */
  minNoticeMinutes: z.number().int().min(0).default(60),
  maxDaysAhead: z.number().int().min(1).max(365).default(30),
});

export const bookingSchema = z.discriminatedUnion('mode', [dayCapacityBooking, timeSlotsBooking]);
export type BookingConfig = z.infer<typeof bookingSchema>;

export const tenantConfigSchema = z.object({
  name: z.string().min(1).max(80),
  preset: z.enum(['car-upholstery', 'barber', 'salon', 'car-wash', 'custom']),
  logo: z
    .object({
      /** Path in the `branding` storage bucket. */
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
  /** Short texts for the hero; everything longer lives in translations/CMS later. */
  content: z
    .object({
      eyebrow: z.string().default(''),
      headline: z.string().default(''),
      subheadline: z.string().default(''),
    })
    .default({ eyebrow: '', headline: '', subheadline: '' }),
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

/** Throws a readable error so a broken config fails loudly instead of rendering a broken site. */
export function parseTenantConfig(raw: unknown, slug = 'unknown'): TenantConfig {
  const result = tenantConfigSchema.safeParse(raw);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid config for tenant "${slug}":\n${issues}`);
  }
  return result.data;
}
