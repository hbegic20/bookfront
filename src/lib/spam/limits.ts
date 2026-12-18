export const HONEYPOT_FIELD = 'website';

export type PublicRequestKind = 'booking' | 'quote' | 'upload';

export const PUBLIC_LIMITS: Record<PublicRequestKind, { max: number; windowSeconds: number }> = {
  booking: { max: 10, windowSeconds: 3600 },
  quote: { max: 5, windowSeconds: 3600 },
  upload: { max: 10, windowSeconds: 3600 },
};

type HeaderReader = { get(name: string): string | null };

export function clientIp(headers: HeaderReader): string | null {
  const direct = headers.get('x-nf-client-connection-ip')?.trim();
  if (direct) return direct;
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || null;
}

export function isHoneypotFilled(value: unknown): boolean {
  return typeof value === 'string' && value.trim() !== '';
}
