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
});
