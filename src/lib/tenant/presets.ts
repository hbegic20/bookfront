import type { TenantConfig } from './schema';

/**
 * Starting points for new businesses. The onboarding wizard copies a preset,
 * then the owner changes name, logo, colours and services.
 * Services are created as rows in `services`, not stored in config.
 */

export interface PresetService {
  name: string;
  description: string;
  durationMinutes?: number; // time_slots
  durationDays?: number; // day_capacity
}

export interface Preset {
  config: Omit<TenantConfig, 'name' | 'logo' | 'contact' | 'social'>;
  services: PresetService[];
  /** Suggested default staff for time-slot businesses. */
  staffCount: number;
}

export const carUpholstery: Preset = {
  config: {
    preset: 'car-upholstery',
    theme: {
      mode: 'dark',
      colors: {
        bg: '#141210',
        surface: '#1C1916',
        text: '#F2EBE1',
        muted: '#A39A8F',
        primary: '#C9955F',
        primaryText: '#141210',
        border: '#2F2923',
      },
      radius: 12,
      fontHeading: 'Space Grotesk',
      fontBody: 'Inter',
      headingCase: 'normal',
    },
    locales: ['bs', 'en'],
    defaultLocale: 'bs',
    timezone: 'Europe/Sarajevo',
    currency: 'BAM',
    booking: {
      mode: 'day_capacity',
      capacityPerDay: 4,
      openWeekdays: [1, 2, 3, 4, 5, 6],
      dropOffTime: '08:00',
      fewThreshold: 1,
      maxDaysAhead: 60,
    },
    features: { quoteRequests: true, staffPicker: false, statusPage: true, gallery: true },
    sections: ['hero', 'process', 'services', 'gallery', 'cta', 'contact'],
    content: {
      eyebrow: 'Auto tapetarija',
      headline: 'Unutrašnjost vašeg auta, kao nova.',
      subheadline: 'Zamjena neba, presvlačenje sjedišta, volana i ručice mjenjača.',
    },
  },
  services: [
    { name: 'Zamjena neba', description: 'Novo platno, uklanjanje mrlja i opuštenog neba.', durationDays: 1 },
    { name: 'Presvlačenje sjedišta', description: 'Prednja, zadnja ili kompletna garnitura.', durationDays: 3 },
    { name: 'Volan i ručica', description: 'Presvlačenje volana i manžetne mjenjača kožom.', durationDays: 1 },
    { name: 'Popravka oštećenja', description: 'Pukotine, progoretine i istrošeni bokovi.', durationDays: 1 },
  ],
  staffCount: 0,
};

export const barber: Preset = {
  config: {
    preset: 'barber',
    theme: {
      mode: 'light',
      colors: {
        bg: '#F7F7F5',
        surface: '#FFFFFF',
        text: '#16181D',
        muted: '#5D6168',
        primary: '#2B59C3',
        primaryText: '#FFFFFF',
        border: '#E3E3DE',
      },
      radius: 6,
      fontHeading: 'Archivo',
      fontBody: 'Inter',
      headingCase: 'uppercase',
    },
    locales: ['bs', 'en'],
    defaultLocale: 'bs',
    timezone: 'Europe/Sarajevo',
    currency: 'BAM',
    booking: {
      mode: 'time_slots',
      stepMinutes: 15,
      bufferMinutes: 0,
      minNoticeMinutes: 60,
      maxDaysAhead: 30,
    },
    features: { quoteRequests: false, staffPicker: true, statusPage: false, gallery: false },
    sections: ['hero', 'priceList', 'team', 'cta', 'contact'],
    content: {
      eyebrow: 'Barber shop',
      headline: 'Šišanje bez čekanja u redu.',
      subheadline: 'Izaberi frizera i slobodan termin u 30 sekundi.',
    },
  },
  services: [
    { name: 'Šišanje', description: '', durationMinutes: 30 },
    { name: 'Šišanje + brada', description: '', durationMinutes: 45 },
    { name: 'Brada i kontura', description: '', durationMinutes: 20 },
    { name: 'Dječije šišanje', description: '', durationMinutes: 20 },
  ],
  staffCount: 3,
};

export const presets = { 'car-upholstery': carUpholstery, barber } as const;
export type PresetId = keyof typeof presets;
