const CURRENCY = /^(?:km|bam|eur|€)\.?\s*|\s*(?:km|bam|eur|€)\.?$/gi;
const GROUPED = /^\d{1,3}([., ])\d{3}(?:\1\d{3})*$/;
const MAX_PRICE = 100000;

function wholeNumber(text: string, decimalSeparator: string | null): string | null {
  if (/^\d+$/.test(text)) return text;
  const grouped = GROUPED.exec(text);
  if (!grouped || grouped[1] === decimalSeparator) return null;
  return text.replace(/[., ]/g, '');
}

export function parsePrice(value: string): number | null {
  const text = value.replace(/[  ]/g, ' ').trim().replace(CURRENCY, '').trim();
  const decimal = /^(.*)([.,])(\d{1,2})$/.exec(text);
  const whole = wholeNumber(decimal ? decimal[1]! : text, decimal ? decimal[2]! : null);
  if (whole === null) return null;
  const n = Number(decimal ? `${whole}.${decimal[3]}` : whole);
  return n > 0 && n <= MAX_PRICE ? Math.round(n * 100) / 100 : null;
}
