import { describe, expect, it } from 'vitest';
import { parsePrice } from '../quote/price';
import { readPrice, suggestedPrice } from './price';

describe('suggestedPrice', () => {
  it('keeps a price that was already set', () => {
    expect(suggestedPrice(180, 100, 200)).toBe('180');
  });

  it('suggests the service price only when it is fixed', () => {
    expect(suggestedPrice(null, 150, 150)).toBe('150');
    expect(suggestedPrice(null, 100, 200)).toBe('');
    expect(suggestedPrice(null, 100, null)).toBe('');
    expect(suggestedPrice(null, null, null)).toBe('');
  });

  it('writes decimals the way the owner types them', () => {
    expect(suggestedPrice(149.5, null, null)).toBe('149.50');
    expect(suggestedPrice(149.5, null, null, 'bs')).toBe('149,50');
  });
});

describe('readPrice', () => {
  it('treats an empty field as no price', () => {
    expect(readPrice('  ', parsePrice)).toEqual({ ok: true, price: null });
    expect(readPrice(null, parsePrice)).toEqual({ ok: true, price: null });
  });

  it('accepts a comma as decimal separator and rejects junk', () => {
    expect(readPrice('149,50', parsePrice)).toEqual({ ok: true, price: 149.5 });
    expect(readPrice('abc', parsePrice)).toEqual({ ok: false });
    expect(readPrice('-5', parsePrice)).toEqual({ ok: false });
  });
});
