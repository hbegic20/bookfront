import type { ComponentProps } from 'react';

const base =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-brand px-5 text-[15px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2';

const variants = {
  primary: 'bg-primary text-primary-fg hover:bg-primary/90 focus-visible:outline-primary',
  secondary: 'border border-border bg-bg text-fg hover:bg-surface focus-visible:outline-primary',
  white: 'bg-bg text-primary hover:bg-primary-soft focus-visible:outline-bg',
  whiteOutline: 'border border-bg text-bg hover:bg-bg/10 focus-visible:outline-bg',
};

export function ButtonLink({
  variant = 'primary',
  className = '',
  ...props
}: ComponentProps<'a'> & { variant?: keyof typeof variants }) {
  return <a {...props} className={`${base} ${variants[variant]} ${className}`} />;
}
