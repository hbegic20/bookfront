import { describe, expect, it } from 'vitest';
import { statusTimeline } from './status-timeline';

const states = (t: ReturnType<typeof statusTimeline>) => t.steps.map((s) => `${s.key}:${s.state}`);

describe('statusTimeline', () => {
  it('walks a car job through all five steps', () => {
    expect(states(statusTimeline('pending', 'day_capacity'))).toEqual([
      'received:current',
      'confirmed:upcoming',
      'in_progress:upcoming',
      'ready:upcoming',
      'completed:upcoming',
    ]);
    expect(states(statusTimeline('in_progress', 'day_capacity'))).toEqual([
      'received:done',
      'confirmed:done',
      'in_progress:current',
      'ready:upcoming',
      'completed:upcoming',
    ]);
    expect(states(statusTimeline('ready', 'day_capacity')).at(3)).toBe('ready:current');
  });

  it('marks every step done once the job is completed', () => {
    expect(statusTimeline('completed', 'day_capacity').steps.every((s) => s.state === 'done')).toBe(true);
  });

  it('shows waiting for material as a note on the confirmed step', () => {
    const t = statusTimeline('waiting_material', 'day_capacity');
    expect(t.waitingMaterial).toBe(true);
    expect(states(t).slice(0, 3)).toEqual(['received:done', 'confirmed:current', 'in_progress:upcoming']);
  });

  it('uses three steps for appointments', () => {
    expect(states(statusTimeline('confirmed', 'time_slots'))).toEqual(['received:done', 'confirmed:current', 'completed:upcoming']);
    expect(states(statusTimeline('in_progress', 'time_slots'))).toEqual(['received:done', 'confirmed:current', 'completed:upcoming']);
  });

  it('has no steps for cancelled or missed bookings', () => {
    expect(statusTimeline('cancelled', 'day_capacity')).toEqual({ steps: [], cancelled: true, waitingMaterial: false });
    expect(statusTimeline('no_show', 'time_slots').cancelled).toBe(true);
  });
});
