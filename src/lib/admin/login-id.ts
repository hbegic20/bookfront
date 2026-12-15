import { z } from 'zod';

export type LoginId = { email: string } | { phone: string };

const DEFAULT_COUNTRY_CODE = '387';

const email = z.string().email().max(200);

export function parseLoginId(input: string, countryCode = DEFAULT_COUNTRY_CODE): LoginId | null {
  const value = input.trim();
  if (value.includes('@')) {
    const parsed = email.safeParse(value.toLowerCase());
    return parsed.success ? { email: parsed.data } : null;
  }
  const phone = normalizePhone(value, countryCode);
  return phone ? { phone } : null;
}

export function normalizePhone(input: string, countryCode = DEFAULT_COUNTRY_CODE): string | null {
  if (!/^[\d\s()+./-]+$/.test(input)) return null;
  let digits = input.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) digits = digits.slice(1);
  else if (digits.startsWith('00')) digits = digits.slice(2);
  else if (digits.startsWith('0')) digits = countryCode + digits.slice(1);
  else return null;
  return /^\d{8,15}$/.test(digits) ? `+${digits}` : null;
}
