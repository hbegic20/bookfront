'use client';

import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

const SWIPE_PX = 60;

export const lightboxButton =
  'size-12 items-center justify-center rounded-full bg-bg/15 text-bg backdrop-blur hover:bg-bg/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bg disabled:opacity-30';

export interface LightboxLabels {
  close: string;
  prev: string;
  next: string;
}

export function lightboxCounter(template: string, n: number, total: number): string {
  return template.replace('{n}', String(n)).replace('{total}', String(total));
}

export function useReturnFocus() {
  const triggers = useRef<(HTMLElement | null)[]>([]);
  return {
    register: (i: number) => (el: HTMLElement | null) => {
      triggers.current[i] = el;
    },
    focus: (i: number) => requestAnimationFrame(() => triggers.current[i]?.focus()),
  };
}

function fromInput(e: { target: EventTarget | null }): boolean {
  return (e.target as HTMLElement | null)?.tagName === 'INPUT';
}

export function Lightbox({
  label,
  status,
  index,
  count,
  labels,
  onIndex,
  onClose,
  actions,
  caption,
  children,
}: {
  label: string;
  status: ReactNode;
  index: number;
  count: number;
  labels: LightboxLabels;
  onIndex: (i: number) => void;
  onClose: () => void;
  actions?: ReactNode;
  caption?: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const swipeStart = useRef<number | null>(null);
  const hasPrev = index > 0;
  const hasNext = index < count - 1;
  const many = count > 1;

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    el.showModal();
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previous;
      if (el.open) el.close();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (fromInput(e)) return;
      if (e.key === 'ArrowLeft' && index > 0) onIndex(index - 1);
      if (e.key === 'ArrowRight' && index < count - 1) onIndex(index + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, count, onIndex]);

  function onPointerDown(e: PointerEvent) {
    swipeStart.current = fromInput(e) ? null : e.clientX;
  }

  function onPointerUp(e: PointerEvent) {
    if (swipeStart.current === null) return;
    const dx = e.clientX - swipeStart.current;
    swipeStart.current = null;
    if (dx > SWIPE_PX && hasPrev) onIndex(index - 1);
    if (dx < -SWIPE_PX && hasNext) onIndex(index + 1);
  }

  const arrow = (direction: -1 | 1, className: string) => (
    <button
      type="button"
      onClick={() => onIndex(index + direction)}
      disabled={direction === -1 ? !hasPrev : !hasNext}
      aria-label={direction === -1 ? labels.prev : labels.next}
      className={`${lightboxButton} ${className}`}
    >
      {direction === -1 ? <ChevronLeft aria-hidden="true" size={24} /> : <ChevronRight aria-hidden="true" size={24} />}
    </button>
  );

  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-label={label}
      className="m-0 size-full max-h-none max-w-none bg-ink p-0 text-bg backdrop:bg-ink"
    >
      <div className="flex h-full touch-pan-y flex-col" onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
        <div className="flex items-center justify-between gap-4 px-4 py-3 md:px-6">
          <p className="text-sm font-semibold tabular-nums text-on-ink" aria-live="polite">
            {status}
          </p>
          <div className="flex items-center gap-2">
            {actions}
            <button type="button" onClick={onClose} aria-label={labels.close} className={`${lightboxButton} inline-flex`}>
              <X aria-hidden="true" size={22} />
            </button>
          </div>
        </div>
        <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-4 md:px-20">
          {children}
          {many ? arrow(-1, 'absolute top-1/2 left-4 hidden -translate-y-1/2 md:inline-flex') : null}
          {many ? arrow(1, 'absolute top-1/2 right-4 hidden -translate-y-1/2 md:inline-flex') : null}
        </div>
        {caption ? <p className="px-6 pb-4 text-center text-lg font-semibold text-bg md:pb-6">{caption}</p> : null}
        {many ? (
          <div className="flex justify-center gap-6 pb-6 md:hidden">
            {arrow(-1, 'inline-flex')}
            {arrow(1, 'inline-flex')}
          </div>
        ) : null}
      </div>
    </dialog>
  );
}
