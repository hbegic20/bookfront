'use client';

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import Image from 'next/image';
import { ChevronsLeftRight } from 'lucide-react';

export interface HeroStageProps {
  after: { src: string; alt: string };
  before: { src: string; alt: string } | null;
  labels: { before: string; after: string; compare: string; drag: string };
  badge?: ReactNode;
}

const SWEEP_MS = 1700;
const SWEEP_DELAY_MS = 900;
const LOAD_TIMEOUT_MS = 3000;
const REST = 50;
const TILT_X = 7;
const TILT_Y = 9;
const chip = 'rounded-full px-3 py-1 text-[13px] font-semibold shadow';

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

export function HeroStage({ after, before, labels, badge }: HeroStageProps) {
  const card = useRef<HTMLDivElement>(null);
  const frame = useRef<number | null>(null);
  const dragging = useRef(false);
  const played = useRef(false);
  const [split, setSplit] = useState(before ? 100 : REST);
  const [loaded, setLoaded] = useState(0);
  const [touched, setTouched] = useState(false);
  const [tilt, setTilt] = useState<{ x: number; y: number } | null>(null);

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    },
    [],
  );

  useEffect(() => {
    if (!before || played.current || touched) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let start: number | null = null;
    const run = () => {
      played.current = true;
      if (reduce) {
        setSplit(REST);
        return;
      }
      const step = (now: number) => {
        start ??= now;
        const t = Math.min((now - start) / SWEEP_MS, 1);
        setSplit(100 - (100 - REST) * easeInOutCubic(t));
        if (t < 1) frame.current = requestAnimationFrame(step);
      };
      frame.current = requestAnimationFrame(step);
    };
    const timer = window.setTimeout(run, reduce ? 0 : loaded >= 2 ? SWEEP_DELAY_MS : LOAD_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [before, loaded, touched]);

  function stopSweep() {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    setTouched(true);
  }

  function relative(e: PointerEvent<HTMLElement>) {
    const rect = card.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return null;
    return { x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height };
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (!before || (e.target as HTMLElement).closest('input')) return;
    stopSweep();
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = relative(e);
    if (p) setSplit(Math.min(100, Math.max(0, p.x * 100)));
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const p = relative(e);
    if (!p) return;
    if (dragging.current) {
      setSplit(Math.min(100, Math.max(0, p.x * 100)));
      return;
    }
    if (e.pointerType === 'mouse') setTilt({ x: (0.5 - p.y) * TILT_X, y: (p.x - 0.5) * TILT_Y });
  }

  function onPointerEnd() {
    dragging.current = false;
  }

  const onLoad = () => setLoaded((n) => n + 1);
  const tiltVars = (tilt ? { '--rx': `${tilt.x}deg`, '--ry': `${tilt.y}deg` } : {}) as CSSProperties;

  return (
    <div className="hero-in relative [animation-delay:350ms] lg:[perspective:1600px]">
      <div aria-hidden="true" className="drift absolute -inset-8 rounded-full bg-primary/45 blur-3xl" />
      <div
        ref={card}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onPointerLeave={() => setTilt(null)}
        style={tiltVars}
        className={`relative aspect-[4/3] overflow-hidden rounded-brand bg-ink shadow-[0_40px_100px_-30px_rgb(0_0_0/0.7)] ring-1 ring-bg/15 transition-transform duration-500 ease-out [--rx:4deg] [--ry:-8deg] sm:aspect-[16/11] lg:aspect-square lg:motion-safe:[transform:rotateX(var(--rx))_rotateY(var(--ry))] ${
          before ? 'cursor-ew-resize touch-pan-y select-none' : ''
        }`}
      >
        <div className="hero-zoom absolute inset-0">
          <Image src={after.src} alt={after.alt} fill priority sizes="(min-width: 1024px) 45vw, 100vw" onLoad={onLoad} className="object-cover" />
          {before ? (
            <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>
              <Image
                src={before.src}
                alt={before.alt}
                fill
                priority
                sizes="(min-width: 1024px) 45vw, 100vw"
                onLoad={onLoad}
                className="object-cover"
              />
            </div>
          ) : null}
        </div>
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-ink/40 via-transparent to-ink/30" />
        <div aria-hidden="true" className="absolute inset-0 rounded-brand ring-1 ring-bg/20 ring-inset" />

        {before ? (
          <>
            <span aria-hidden="true" className={`${chip} absolute top-4 left-4 bg-ink text-bg transition-opacity ${split < 10 ? 'opacity-0' : ''}`}>
              {labels.before}
            </span>
            <span
              aria-hidden="true"
              className={`${chip} absolute top-4 right-4 bg-primary text-primary-fg transition-opacity ${split > 90 ? 'opacity-0' : ''}`}
            >
              {labels.after}
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(split)}
              onChange={(e) => {
                stopSweep();
                setSplit(Number(e.target.value));
              }}
              aria-label={labels.compare}
              className="peer sr-only"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-bg shadow-[0_0_16px_rgb(0_0_0/0.5)] peer-focus-visible:[&>span:first-child]:outline-2 peer-focus-visible:[&>span:first-child]:outline-offset-4 peer-focus-visible:[&>span:first-child]:outline-bg"
              style={{ left: `${split}%` }}
            >
              <span className="absolute top-1/2 left-1/2 inline-flex size-14 -translate-1/2 items-center justify-center rounded-full bg-bg text-ink shadow-xl">
                <ChevronsLeftRight size={24} />
              </span>
              <span
                className={`${chip} absolute top-1/2 left-1/2 mt-10 -translate-x-1/2 bg-ink/80 whitespace-nowrap text-bg backdrop-blur transition-opacity duration-500 ${
                  touched ? 'opacity-0' : ''
                }`}
              >
                {labels.drag}
              </span>
            </div>
          </>
        ) : null}
      </div>
      {badge}
    </div>
  );
}
