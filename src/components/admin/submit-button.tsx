'use client';

import { LoaderCircle } from 'lucide-react';
import type { ComponentProps } from 'react';
import { useFormStatus } from 'react-dom';

export function SubmitButton({ className = '', children, name, value, disabled, ...props }: Omit<ComponentProps<'button'>, 'type'>) {
  const { pending, data } = useFormStatus();
  const busy = pending && (name === undefined || data?.get(name) === String(value));
  return (
    <button
      {...props}
      type="submit"
      name={name}
      value={value}
      disabled={pending || disabled}
      aria-busy={busy || undefined}
      className={`inline-flex items-center justify-center gap-2 disabled:cursor-wait disabled:opacity-70 ${className}`}
    >
      {busy ? <LoaderCircle aria-hidden="true" size={18} className="shrink-0 animate-spin motion-reduce:animate-none" /> : null}
      {children}
    </button>
  );
}
