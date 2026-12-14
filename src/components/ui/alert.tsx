import type { ReactNode } from 'react';

export function Alert({ children, role = 'alert', className = '' }: { children: ReactNode; role?: 'alert' | 'status'; className?: string }) {
  return (
    <p role={role} className={`rounded-brand border border-primary bg-primary-soft px-4 py-3 font-medium text-fg ${className}`}>
      {children}
    </p>
  );
}
