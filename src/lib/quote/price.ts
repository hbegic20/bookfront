export function parsePrice(value: string): number | null {
  const n = Number(value.replace(',', '.').trim());
  return value.trim() !== '' && Number.isFinite(n) && n > 0 && n <= 100000 ? Math.round(n * 100) / 100 : null;
}
