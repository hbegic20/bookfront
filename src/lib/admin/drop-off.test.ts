import { describe, expect, it } from 'vitest';
import { dropOffLabel, readDropOffTime } from './drop-off';

describe('readDropOffTime', () => {
  it('treats an empty field as the shop default', () => {
    expect(readDropOffTime('')).toEqual({ ok: true, time: null });
    expect(readDropOffTime(null)).toEqual({ ok: true, time: null });
  });

  it('accepts times typed with a colon or a dot', () => {
    expect(readDropOffTime('09:30')).toEqual({ ok: true, time: '09:30' });
    expect(readDropOffTime('9:30')).toEqual({ ok: true, time: '09:30' });
    expect(readDropOffTime(' 14.00 ')).toEqual({ ok: true, time: '14:00' });
  });

  it('rejects impossible or malformed times', () => {
    for (const bad of ['24:00', '9:60', '930', 'abc', '9:3', '-1:00']) expect(readDropOffTime(bad)).toEqual({ ok: false });
  });
});

describe('dropOffLabel', () => {
  it('shows hours and minutes of a stored time', () => {
    expect(dropOffLabel('09:30:00')).toBe('09:30');
    expect(dropOffLabel(null)).toBeNull();
  });
});
