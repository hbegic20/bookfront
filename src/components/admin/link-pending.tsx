'use client';

import { LoaderCircle } from 'lucide-react';
import { useLinkStatus } from 'next/link';

export function LinkPending() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-[inherit] bg-bg/70 text-primary transition-opacity duration-150 ${
        pending ? 'opacity-100 delay-100' : 'opacity-0'
      }`}
    >
      {pending ? <LoaderCircle size={20} className="animate-spin motion-reduce:animate-none" /> : null}
    </span>
  );
}
