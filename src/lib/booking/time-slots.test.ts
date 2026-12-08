import { describe, expect, it } from 'vitest';
import { toMinutes as m } from './dates';
import { getTimeSlots, pickStaffForAny, type StaffDay } from './time-slots';

const ana: StaffDay = { id: 'ana', hours: [{ start: m('09:00'), end: m('12:00') }] };
const ben: StaffDay = {
  id: 'ben',
  hours: [
    { start: m('10:00'), end: m('13:00') },
    { start: m('14:00'), end: m('16:00') }, // lunch 13–14
  ],
};

const labels = (slots: { label: string }[]) => slots.map((s) => s.label);

describe('getTimeSlots', () => {
  it('lists every start that fits inside working hours', () => {
    const slots = getTimeSlots({ staff: [ana], busy: [], durationMinutes: 30, stepMinutes: 30 });
    expect(labels(slots)).toEqual(['09:00', '09:30', '10:00', '10:30', '11:00', '11:30']);
  });

  it('never lets an appointment run past closing time', () => {
    const slots = getTimeSlots({ staff: [ana], busy: [], durationMinutes: 45, stepMinutes: 30 });
    expect(labels(slots).at(-1)).toBe('11:00'); // 11:00–11:45 fits, 11:30–12:15 does not
  });

  it('respects breaks between working ranges', () => {
    const slots = getTimeSlots({ staff: [ben], busy: [], durationMinutes: 60, stepMinutes: 30 });
    expect(labels(slots)).toEqual(['10:00', '10:30', '11:00', '11:30', '12:00', '14:00', '14:30', '15:00']);
  });

  it('removes slots that overlap an existing booking', () => {
    const slots = getTimeSlots({
      staff: [ana],
      busy: [{ staffId: 'ana', start: m('10:00'), end: m('10:30') }],
      durationMinutes: 30,
      stepMinutes: 30,
    });
    expect(labels(slots)).toEqual(['09:00', '09:30', '10:30', '11:00', '11:30']);
  });

  it('applies the buffer on both sides of a booking', () => {
    const slots = getTimeSlots({
      staff: [ana],
      busy: [{ staffId: 'ana', start: m('10:00'), end: m('10:30') }],
      durationMinutes: 30,
      stepMinutes: 15,
      bufferMinutes: 15,
    });
    expect(labels(slots)).not.toContain('09:30'); // would end 10:00, no 15 min gap
    expect(labels(slots)).toContain('09:15');
    expect(labels(slots)).not.toContain('10:30');
    expect(labels(slots)).toContain('10:45');
  });

  it('merges staff for "any" and filters for a specific person', () => {
    const any = getTimeSlots({ staff: [ana, ben], busy: [], durationMinutes: 30, stepMinutes: 60 });
    expect(any.find((s) => s.label === '10:00')?.staffIds).toEqual(['ana', 'ben']);
    expect(any.find((s) => s.label === '14:00')?.staffIds).toEqual(['ben']);

    const onlyBen = getTimeSlots({ staff: [ana, ben], busy: [], durationMinutes: 30, stepMinutes: 60, staffId: 'ben' });
    expect(onlyBen.every((s) => s.staffIds.length === 1 && s.staffIds[0] === 'ben')).toBe(true);
  });

  it('hides times before earliestStart (e.g. later today)', () => {
    const slots = getTimeSlots({
      staff: [ana],
      busy: [],
      durationMinutes: 30,
      stepMinutes: 30,
      earliestStart: m('10:10'),
    });
    expect(labels(slots)).toEqual(['10:30', '11:00', '11:30']);
  });

  it('aligns start times to the step grid', () => {
    const odd: StaffDay = { id: 'x', hours: [{ start: m('09:10'), end: m('10:30') }] };
    const slots = getTimeSlots({ staff: [odd], busy: [], durationMinutes: 30, stepMinutes: 30 });
    expect(labels(slots)).toEqual(['09:30', '10:00']);
  });
});

describe('pickStaffForAny', () => {
  it('gives the booking to whoever has the least work that day', () => {
    const busy = [{ staffId: 'ana', start: m('09:00'), end: m('10:00') }];
    expect(pickStaffForAny({ start: m('11:00'), label: '11:00', staffIds: ['ana', 'ben'] }, busy)).toBe('ben');
  });
});
