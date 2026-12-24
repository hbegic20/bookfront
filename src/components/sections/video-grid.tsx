'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Play } from 'lucide-react';
import { Lightbox, lightboxCounter, useReturnFocus } from '@/components/ui/lightbox';

interface GridVideo {
  key: string;
  src: string;
  poster: string;
  caption: string;
  play: string;
}

interface GridLabels {
  watch: string;
  close: string;
  prev: string;
  next: string;
  counter: string;
}

function canPreview(): boolean {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !connection?.saveData;
}

export function VideoGrid({ videos, portrait, labels }: { videos: GridVideo[]; portrait: boolean; labels: GridLabels }) {
  const [open, setOpen] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const returnFocus = useReturnFocus();

  function close() {
    if (open !== null) returnFocus.focus(open);
    setOpen(null);
  }

  return (
    <>
      <ul className="reveal mt-8 flex flex-col items-center gap-6 md:mt-10 md:flex-row md:flex-wrap md:items-start md:justify-center">
        {videos.map((video, i) => (
          <li
            key={video.key}
            className={`w-full min-w-0 md:flex-1 ${portrait ? 'max-w-[260px]' : 'max-w-[540px]'}`}
          >
            <button
              ref={returnFocus.register(i)}
              type="button"
              aria-label={video.play}
              onClick={() => setOpen(i)}
              onPointerEnter={() => setHovered(canPreview() ? i : null)}
              onPointerLeave={() => setHovered(null)}
              className={`group relative block w-full overflow-hidden rounded-[calc(var(--radius-brand)+8px)] bg-ink shadow-[0_30px_60px_-30px_rgb(0_0_0/0.8)] ring-1 ring-bg/15 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bg ${
                portrait ? 'aspect-[9/16]' : 'aspect-video'
              }`}
            >
              <Image
                src={video.poster}
                alt=""
                fill
                sizes={portrait ? '260px' : '(min-width: 1200px) 540px, (min-width: 768px) 45vw, 100vw'}
                className="object-cover transition duration-500 motion-safe:group-hover:scale-105"
              />
              {hovered === i ? (
                <video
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
              <span
                aria-hidden="true"
                className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-bg py-2 pr-5 pl-2 text-[15px] font-semibold whitespace-nowrap text-ink shadow-2xl transition duration-300 group-hover:bg-primary group-hover:text-primary-fg motion-safe:group-hover:scale-105"
              >
                <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-fg transition group-hover:bg-bg group-hover:text-primary">
                  <Play size={16} className="translate-x-px fill-current" />
                </span>
                {labels.watch}
              </span>
            </button>
            {video.caption ? (
              <p className="mt-4 text-center font-heading text-[20px] leading-snug font-semibold text-balance text-bg md:text-[22px]">
                {video.caption}
              </p>
            ) : null}
          </li>
        ))}
      </ul>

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
  videos: GridVideo[];
  index: number;
  labels: GridLabels;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const video = videos[index]!;

  return (
    <Lightbox
      label={video.play}
      status={lightboxCounter(labels.counter, index + 1, videos.length)}
      index={index}
      count={videos.length}
      labels={labels}
      onIndex={onIndex}
      onClose={onClose}
      caption={video.caption}
    >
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
    </Lightbox>
  );
}
