'use client';

import { useEffect, useRef, useState } from 'react';

const DURATION_MS = 1400;
const NUMBER = /^(\D*)(\d{1,3}(?:\.\d{3})+|\d+)(.*)$/;

function digits(n: number, grouped: boolean): string {
  return grouped ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : String(n);
}

export function CountUp({ value, suffixClassName }: { value: string; suffixClassName?: string }) {
  const el = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState<number | null>(null);
  const match = NUMBER.exec(value);

  useEffect(() => {
    const node = el.current;
    const target = Number(NUMBER.exec(value)?.[2]?.replaceAll('.', '') ?? 0);
    if (!node || target === 0) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) {
          setShown(0);
          return;
        }
        observer.disconnect();
        let start: number | null = null;
        const step = (now: number) => {
          start ??= now;
          const t = Math.min((now - start) / DURATION_MS, 1);
          setShown(Math.round(target * (1 - (1 - t) ** 3)));
          if (t < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      },
      { threshold: 0.6 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value]);

  return (
    <span ref={el}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true">
        {match ? (
          <>
            {match[1]}
            {shown === null ? match[2] : digits(shown, match[2]!.includes('.'))}
            <span className={suffixClassName}>{match[3]}</span>
          </>
        ) : (
          value
        )}
      </span>
    </span>
  );
}
