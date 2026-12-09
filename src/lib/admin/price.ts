export function suggestedPrice(
  price: number | null,
  priceFrom: number | null,
  priceTo: number | null,
  locale = 'en',
): string {
  const value = price ?? (priceFrom !== null && priceFrom === priceTo ? priceFrom : null);
  if (value === null) return '';
  const text = Number.isInteger(value) ? String(value) : value.toFixed(2);
  return locale === 'en' ? text : text.replace('.', ',');
}

export type PriceInput = { ok: true; price: number | null } | { ok: false };

export function readPrice(raw: FormDataEntryValue | null, parse: (v: string) => number | null): PriceInput {
  const value = String(raw ?? '').trim();
  if (value === '') return { ok: true, price: null };
  const price = parse(value);
  return price === null ? { ok: false } : { ok: true, price };
}
