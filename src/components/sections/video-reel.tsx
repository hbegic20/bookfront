'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Play, X } from 'lucide-react';

export interface ReelVideo {
  key: string;
  src: string;
  poster: string;
  caption: string;
  play: string;
  show: string;
}

interface ReelLabels {
  watch: string;
  close: string;
  prev: string;
  next: string;
  counter: string;
}

const navButton =
  'size-12 items-center justify-center rounded-full bg-bg/15 text-bg backdrop-blur hover:bg-bg/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bg disabled:opacity-30';

const SWIPE_PX = 50;

function canPreview(): boolean {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !connection?.saveData;
}

function placement(offset: number, portrait: boolean): CSSProperties {
  const distance = Math.abs(offset);
  return {
    transform: `translateX(${offset * (portrait ? 72 : 62)}%) scale(${1 - Math.min(distance, 2) * 0.16}) rotateY(${-Math.sign(offset) * Math.min(distance, 1) * 24}deg)`,
    zIndex: 10 - distance,
    opacity: distance > 2 ? 0 : 1,
    filter: distance === 0 ? 'none' : `brightness(${distance === 1 ? 0.55 : 0.35}) saturate(0.7)`,
  };
}

export function VideoReel({ videos, portrait, labels }: { videos: ReelVideo[]; portrait: boolean; labels: ReelLabels }) {
  const stage = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; moved: boolean } | null>(null);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const [inView, setInView] = useState(false);
  const [preview, setPreview] = useState(false);
  const current = videos[active]!;
  const many = videos.length > 1;

  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      setInView(Boolean(entry?.isIntersecting));
      setPreview(canPreview());
    }, { threshold: 0.4 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const go = (i: number) => setActive(Math.min(videos.length - 1, Math.max(0, i)));

  function close() {
    const last = open;
    setOpen(null);
    if (last === null) return;
    setActive(last);
    requestAnimationFrame(() => cards.current[last]?.focus());
  }

  return (
    <>
      <div
        ref={stage}
        onPointerDown={(e) => {
          swipe.current = { x: e.clientX, moved: false };
        }}
        onPointerUp={(e) => {
          const start = swipe.current;
          if (!start) return;
          const dx = e.clientX - start.x;
          if (Math.abs(dx) > SWIPE_PX) {
            start.moved = true;
            go(active + (dx < 0 ? 1 : -1));
          }
        }}
        onClickCapture={(e) => {
          if (swipe.current?.moved) {
            e.stopPropagation();
            e.preventDefault();
          }
          swipe.current = null;
        }}
        className={`relative mx-auto mt-14 touch-pan-y [perspective:1400px] ${
          portrait ? 'aspect-[9/16] w-[min(68vw,340px)]' : 'aspect-video w-[min(86vw,720px)]'
        }`}
      >
        <div aria-hidden="true" className="drift absolute -inset-16 -z-10 rounded-full bg-primary/45 blur-3xl" />
        {videos.map((video, i) => {
          const offset = i - active;
          const isActive = offset === 0;
          return (
            <button
              key={video.key}
              ref={(el) => {
                cards.current[i] = el;
              }}
              type="button"
              tabIndex={Math.abs(offset) > 1 ? -1 : 0}
              aria-hidden={Math.abs(offset) > 2 ? true : undefined}
              aria-label={isActive ? video.play : video.show}
              onClick={() => (isActive ? setOpen(i) : go(i))}
              style={placement(offset, portrait)}
              className="group absolute inset-0 overflow-hidden rounded-[calc(var(--radius-brand)+12px)] bg-ink shadow-[0_40px_80px_-30px_rgb(0_0_0/0.8)] ring-1 ring-bg/15 transition-[transform,filter,opacity] duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bg motion-reduce:transition-none"
            >
              <Image
                src={video.poster}
                alt=""
                fill
                priority={false}
                sizes={portrait ? '340px' : '(min-width: 768px) 720px, 86vw'}
                className="object-cover"
              />
              {isActive && inView && preview ? (
                <video
                  key={video.key}
                  src={video.src}
                  muted
                  loop
                  playsInline
                  autoPlay
                  preload="none"
                  aria-hidden="true"
                  className="absolute inset-0 size-full object-cover"
                />
              ) : null}
              <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent via-40% to-ink/25" />
              <span aria-hidden="true" className="absolute inset-0 rounded-[inherit] ring-1 ring-bg/20 ring-inset" />
              {isActive ? (
                <span
                  aria-hidden="true"
                  className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-bg py-2 pr-5 pl-2 text-[15px] font-semibold whitespace-nowrap text-ink shadow-2xl transition duration-300 group-hover:bg-primary group-hover:text-primary-fg motion-safe:group-hover:scale-105"
                >
                  <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-fg transition group-hover:bg-bg group-hover:text-primary">
                    <Play size={16} className="translate-x-px fill-current" />
                  </span>
                  {labels.watch}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="mx-auto mt-10 flex max-w-xl flex-col items-center gap-5 text-center">
        <p aria-live="polite" className="min-h-8 font-heading text-[22px] leading-snug font-semibold text-balance text-bg md:text-[26px]">
          {current.caption}
        </p>
        {many ? (
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => go(active - 1)} disabled={active === 0} aria-label={labels.prev} className={`${navButton} inline-flex`}>
              <ChevronLeft aria-hidden="true" size={22} />
            </button>
            <span className="font-heading text-sm font-bold tracking-widest text-on-ink tabular-nums">
              {String(active + 1).padStart(2, '0')} / {String(videos.length).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={() => go(active + 1)}
              disabled={active === videos.length - 1}
              aria-label={labels.next}
              className={`${navButton} inline-flex`}
            >
              <ChevronRight aria-hidden="true" size={22} />
            </button>
          </div>
        ) : null}
        {many ? (
          <div className="flex gap-1">
            {videos.map((video, i) => (
              <button
                key={video.key}
                type="button"
                onClick={() => go(i)}
                aria-label={video.show}
                aria-current={i === active ? 'true' : undefined}
                className="group flex min-h-11 min-w-11 items-center justify-center"
              >
                <span
                  className={`block h-1.5 rounded-full transition-all duration-500 ${
                    i === active ? 'w-8 bg-bg' : 'w-1.5 bg-bg/35 group-hover:bg-bg/60'
                  }`}
                />
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {open !== null ? <VideoLightbox videos={videos} index={open} labels={labels} onIndex={setOpen} onClose={close} /> : null}
    </>
  );
}

function VideoLightbox({
  videos,
  index,
  labels,
  onIndex,
  onClose,
}: {
  videos: ReelVideo[];
  index: number;
  labels: ReelLabels;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = videos[index]!;
  const hasPrev = index > 0;
  const hasNext = index < videos.length - 1;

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
      if (e.key === 'ArrowRight' && index < videos.length - 1) onIndex(index + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, videos.length, onIndex]);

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
      aria-label={video.play}
      className="m-0 size-full max-h-none max-w-none bg-ink p-0 text-bg backdrop:bg-ink"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-4 px-4 py-3 md:px-6">
          <p className="text-sm font-semibold tabular-nums text-on-ink" aria-live="polite">
            {labels.counter.replace('{n}', String(index + 1)).replace('{total}', String(videos.length))}
          </p>
          <button type="button" onClick={onClose} aria-label={labels.close} className={`${navButton} inline-flex`}>
            <X aria-hidden="true" size={22} />
          </button>
        </div>
        <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-4 md:px-20">
          <video
            key={video.key}
            src={video.src}
            poster={video.poster}
            controls
            autoPlay
            playsInline
            preload="auto"
            className="max-h-full max-w-full rounded-brand bg-ink"
          />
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
        </div>
        {video.caption ? <p className="px-6 pb-4 text-center text-lg font-semibold text-bg md:pb-6">{video.caption}</p> : null}
        <div className="flex justify-center gap-6 pb-6 md:hidden">
          <button type="button" onClick={() => onIndex(index - 1)} disabled={!hasPrev} aria-label={labels.prev} className={`${navButton} inline-flex`}>
            <ChevronLeft aria-hidden="true" size={24} />
          </button>
          <button type="button" onClick={() => onIndex(index + 1)} disabled={!hasNext} aria-label={labels.next} className={`${navButton} inline-flex`}>
            <ChevronRight aria-hidden="true" size={24} />
          </button>
        </div>
      </div>
    </dialog>
  );
}
