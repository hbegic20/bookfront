import type { ReactNode } from 'react';

export const inputClass =
  'min-h-11 w-full rounded-brand border border-border bg-bg px-3 py-2 text-fg placeholder:text-muted focus:border-primary focus:outline-2 focus:outline-primary';

export function Field({ label, htmlFor, hint, children }: { label: string; htmlFor: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="font-medium">
        {label}
      </label>
      {children}
      {hint ? (
        <p id={`${htmlFor}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
