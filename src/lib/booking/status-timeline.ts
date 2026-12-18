import type { BookingStatus } from '../admin/dashboard';

export type TimelineStep = 'received' | 'confirmed' | 'in_progress' | 'ready' | 'completed';
export type StepState = 'done' | 'current' | 'upcoming';

export interface StatusTimeline {
  steps: { key: TimelineStep; state: StepState }[];
  cancelled: boolean;
  waitingMaterial: boolean;
}

const DAY_STEPS: TimelineStep[] = ['received', 'confirmed', 'in_progress', 'ready', 'completed'];
const SLOT_STEPS: TimelineStep[] = ['received', 'confirmed', 'completed'];

const STEP_OF: Record<Exclude<BookingStatus, 'cancelled' | 'no_show'>, TimelineStep> = {
  pending: 'received',
  confirmed: 'confirmed',
  waiting_material: 'confirmed',
  in_progress: 'in_progress',
  ready: 'ready',
  completed: 'completed',
};

export function statusTimeline(status: BookingStatus, mode: 'day_capacity' | 'time_slots'): StatusTimeline {
  if (status === 'cancelled' || status === 'no_show') return { steps: [], cancelled: true, waitingMaterial: false };
  const keys = mode === 'day_capacity' ? DAY_STEPS : SLOT_STEPS;
  const step = STEP_OF[status];
  const index = keys.includes(step) ? keys.indexOf(step) : keys.indexOf('confirmed');
  const finished = status === 'completed';
  return {
    steps: keys.map((key, i) => ({
      key,
      state: i < index || (finished && i === index) ? 'done' : i === index ? 'current' : 'upcoming',
    })),
    cancelled: false,
    waitingMaterial: status === 'waiting_material',
  };
}
