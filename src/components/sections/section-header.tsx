import type { ReactNode } from 'react';
import { sectionTitle } from './types';

type Tone = 'default' | 'primary' | 'ink';

const bar: Record<Tone, string> = {
  default: 'bg-primary',
  primary: 'bg-primary-fg',
  ink: 'bg-primary',
};

const titleTone: Record<Tone, string> = {
  default: '',
  primary: '',
  ink: 'text-bg',
};

const introTone: Record<Tone, string> = {
  default: 'text-muted',
  primary: 'text-primary-fg/85',
  ink: 'text-on-ink',
};

export function SectionHeader({
  title,
  intro,
  aside,
  tone = 'default',
  className = '',
}: {
  title: string;
  intro?: string;
  aside?: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <div className={`reveal flex flex-wrap items-end justify-between gap-x-10 gap-y-5 ${className}`}>
      <div className="max-w-2xl">
        <span aria-hidden="true" className={`mb-5 block h-1 w-12 rounded-full ${bar[tone]}`} />
        <h2 className={`${sectionTitle} ${titleTone[tone]}`}>
          {title}
        </h2>
        {intro ? <p className={`mt-4 text-lg leading-relaxed text-pretty md:text-xl ${introTone[tone]}`}>{intro}</p> : null}
      </div>
      {aside}
    </div>
  );
}
