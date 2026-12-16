'use client';

import type { ComponentProps, PointerEvent } from 'react';

export function SpotlightList({ onPointerMove, ...props }: ComponentProps<'ul'>) {
  function track(e: PointerEvent<HTMLUListElement>) {
    onPointerMove?.(e);
    if (e.pointerType !== 'mouse') return;
    const card = (e.target as HTMLElement).closest<HTMLElement>('.spotlight');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--x', `${e.clientX - rect.left}px`);
    card.style.setProperty('--y', `${e.clientY - rect.top}px`);
  }

  return <ul {...props} onPointerMove={track} />;
}
