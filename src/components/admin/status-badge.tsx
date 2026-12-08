import { statusTone, type StatusLabel, type StatusTone } from '@/lib/admin/dashboard';

const tones: Record<StatusTone, string> = {
  today: 'bg-status-today-bg text-status-today-fg',
  progress: 'bg-status-progress-bg text-status-progress-fg',
  done: 'bg-primary text-primary-fg',
  waiting: 'bg-status-waiting-bg text-status-waiting-fg',
};

export function StatusBadge({ label, text }: { label: StatusLabel; text: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[13px] font-semibold ${tones[statusTone(label)]}`}>
      {text}
    </span>
  );
}
