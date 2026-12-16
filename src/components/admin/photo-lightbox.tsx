'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';

export interface PhotoLightboxLabels {
  open: string;
  close: string;
  prev: string;
  next: string;
  counter: string;
  original: string;
}

const SWIPE_PX = 60;
const navButton =
  'size-12 items-center justify-center rounded-full bg-bg/15 text-bg backdrop-blur hover:bg-bg/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bg disabled:opacity-30';

function fill(template: string, values: Record<string, number>): string {
  return Object.entries(values).reduce((text, [key, value]) => text.replace(`{${key}}`, String(value)), template);
}

export function PhotoGrid({ photos, labels }: { photos: string[]; labels: PhotoLightboxLabels }) {
  const [open, setOpen] = useState<number | null>(null);
  const triggers = useRef<(HTMLButtonElement | null)[]>([]);

  function close() {
    const last = open;
    setOpen(null);
    if (last !== null) requestAnimationFrame(() => triggers.current[last]?.focus());
  }

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map((url, i) => (
          <li key={url}>
            <button
              ref={(el) => {
                triggers.current[i] = el;
              }}
              type="button"
              onClick={() => setOpen(i)}
              aria-label={fill(labels.open, { n: i + 1 })}
              className="group relative block aspect-square w-full overflow-hidden rounded-brand bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Image
                src={url}
                alt=""
                fill
                loading={i === 0 ? 'eager' : 'lazy'}
                sizes="(min-width: 640px) 240px, 50vw"
                className="object-cover transition duration-300 motion-safe:group-hover:scale-105"
              />
            </button>
          </li>
        ))}
      </ul>
      {open !== null ? <PhotoLightbox photos={photos} index={open} labels={labels} onIndex={setOpen} onClose={close} /> : null}
    </>
  );
}

function PhotoLightbox({
  photos,
  index,
  labels,
  onIndex,
  onClose,
}: {
  photos: string[];
  index: number;
  labels: PhotoLightboxLabels;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const swipeStart = useRef<number | null>(null);
  const url = photos[index]!;
  const hasPrev = index > 0;
  const hasNext = index < photos.length - 1;
  const title = fill(labels.counter, { n: index + 1, total: photos.length });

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
      if (e.key === 'ArrowLeft' && index > 0) onIndex(index - 1);
      if (e.key === 'ArrowRight' && index < photos.length - 1) onIndex(index + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, photos.length, onIndex]);

  function onPointerDown(e: PointerEvent) {
    swipeStart.current = e.clientX;
  }

  function onPointerUp(e: PointerEvent) {
    if (swipeStart.current === null) return;
    const dx = e.clientX - swipeStart.current;
    swipeStart.current = null;
    if (dx > SWIPE_PX && hasPrev) onIndex(index - 1);
    if (dx < -SWIPE_PX && hasNext) onIndex(index + 1);
  }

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
      aria-label={title}
      className="m-0 size-full max-h-none max-w-none bg-ink p-0 text-bg backdrop:bg-ink"
    >
      <div className="flex h-full touch-pan-y flex-col" onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
        <div className="flex items-center justify-between gap-4 px-4 py-3 md:px-6">
          <p className="text-sm font-semibold tabular-nums text-on-ink" aria-live="polite">
            {title}
          </p>
          <div className="flex items-center gap-2">
            <a
              href={url}
              target="_blank"
              rel="noopener"
              className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-bg hover:bg-bg/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bg"
            >
              <ExternalLink aria-hidden="true" size={16} />
              {labels.original}
            </a>
            <button type="button" onClick={onClose} aria-label={labels.close} className={`${navButton} inline-flex`}>
              <X aria-hidden="true" size={22} />
            </button>
          </div>
        </div>
        <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-4 md:px-20">
          <div className="relative size-full">
            <Image key={url} src={url} alt={title} fill sizes="100vw" draggable={false} className="object-contain select-none" />
          </div>
          {photos.length > 1 ? (
            <>
              <button
                type="button"
                onClick={() => onIndex(index - 1)}
                disabled={!hasPrev}
                aria-label={labels.prev}
                className={`${navButton} absolute top-1/2 left-4 hidden -translate-y-1/2 md:inline-flex`}
              >
                <ChevronLeft aria-hidden="true" size={24} />
              </button>
              <button
                type="button"
                onClick={() => onIndex(index + 1)}
                disabled={!hasNext}
                aria-label={labels.next}
                className={`${navButton} absolute top-1/2 right-4 hidden -translate-y-1/2 md:inline-flex`}
              >
                <ChevronRight aria-hidden="true" size={24} />
              </button>
            </>
          ) : null}
        </div>
        {photos.length > 1 ? (
          <div className="flex justify-center gap-6 pb-6 md:hidden">
            <button type="button" onClick={() => onIndex(index - 1)} disabled={!hasPrev} aria-label={labels.prev} className={`${navButton} inline-flex`}>
              <ChevronLeft aria-hidden="true" size={24} />
            </button>
            <button type="button" onClick={() => onIndex(index + 1)} disabled={!hasNext} aria-label={labels.next} className={`${navButton} inline-flex`}>
              <ChevronRight aria-hidden="true" size={24} />
            </button>
          </div>
        ) : null}
      </div>
    </dialog>
  );
}
