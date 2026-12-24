'use client';

import { Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';

export function MobileMenu({
  links,
  navLabel,
  openLabel,
  closeLabel,
}: {
  links: { href: string; label: string }[];
  navLabel: string;
  openLabel: string;
  closeLabel: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    root.dataset.menuOpen = '';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      delete root.dataset.menuOpen;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (links.length === 0) return null;

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? closeLabel : openLabel}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex size-11 items-center justify-center rounded-brand border border-border text-fg hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {open ? <X aria-hidden="true" size={20} /> : <Menu aria-hidden="true" size={20} />}
      </button>
      {open ? (
        <nav id="mobile-menu" aria-label={navLabel} className="absolute inset-x-0 top-full border-b border-border bg-bg shadow-lg">
          <ul className="mx-auto flex max-w-[1200px] flex-col px-4 py-2">
            {links.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="flex min-h-12 items-center border-b border-border text-lg font-semibold text-fg last:border-b-0 hover:text-primary"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
