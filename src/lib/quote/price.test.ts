import { describe, expect, it } from 'vitest';
import { parsePrice } from './price';

describe('parsePrice', () => {
  it('accepts a decimal comma or point', () => {
    expect(parsePrice('450,50')).toBe(450.5);
    expect(parsePrice(' 450.5 ')).toBe(450.5);
    expect(parsePrice('300')).toBe(300);
  });

  it('rejects empty, zero, negative, text and absurd prices', () => {
    for (const bad of ['', '0', '-5', 'abc', '1,2,3', '1000000']) expect(parsePrice(bad)).toBe(null);
  });

  it('accepts prices the way owners type them', () => {
    expect(parsePrice('120 KM')).toBe(120);
    expect(parsePrice('120KM')).toBe(120);
    expect(parsePrice('KM 120')).toBe(120);
    expect(parsePrice('99,90 €')).toBe(99.9);
    expect(parsePrice('1 200')).toBe(1200);
    expect(parsePrice('1\u00a0200')).toBe(1200);
    expect(parsePrice('1.200,00 KM')).toBe(1200);
    expect(parsePrice('1,200.50')).toBe(1200.5);
    expect(parsePrice('12.500')).toBe(12500);
  });

  it('reads a separator before exactly three digits as thousands, never as a decimal', () => {
    expect(parsePrice('1.200')).toBe(1200);
    expect(parsePrice('1,200')).toBe(1200);
    expect(parsePrice('1.20')).toBe(1.2);
  });

  it('rejects ambiguous or broken grouping', () => {
    for (const bad of ['1.200.50', '1,200,50', '12.00.000', '1.2000', '.5', '1..2']) expect(parsePrice(bad)).toBe(null);
  });
});
