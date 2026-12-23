'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

export function AdminMenu({
  brand,
  children,
  openLabel,
  closeLabel,
  count,
}: {
  brand: ReactNode;
  children: ReactNode;
  openLabel: string;
  closeLabel: string;
  count: number;
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLElement>('a, button')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    const onResize = () => window.matchMedia('(min-width: 48rem)').matches && setOpen(false);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  return (
    <>
      <div className="flex items-center gap-3 px-4 py-3 md:px-5 md:py-6">
        {brand}
        <button
          ref={button}
          type="button"
          aria-expanded={open}
          aria-controls="admin-menu"
          aria-label={open ? closeLabel : openLabel}
          onClick={() => setOpen((o) => !o)}
          className="relative ml-auto inline-flex size-11 shrink-0 items-center justify-center rounded-brand text-bg hover:bg-bg/10 md:hidden"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
          {count > 0 && !open ? (
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 inline-flex min-w-5 items-center justify-center rounded-full bg-bg px-1 text-[12px] leading-5 font-bold text-fg tabular-nums"
            >
              {count}
            </span>
          ) : null}
        </button>
      </div>
      {open ? (
        <div aria-hidden="true" onClick={() => setOpen(false)} className="fixed inset-0 top-[4.25rem] z-30 bg-fg/50 md:hidden" />
      ) : null}
      <div
        id="admin-menu"
        ref={panel}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('a')) setOpen(false);
        }}
        className={`${open ? 'flex' : 'hidden'} absolute inset-x-0 top-full z-40 max-h-[calc(100dvh-4.25rem)] flex-col overflow-y-auto bg-ink shadow-lg md:static md:flex md:max-h-none md:flex-1 md:overflow-visible md:shadow-none`}
      >
        {children}
      </div>
    </>
  );
}
