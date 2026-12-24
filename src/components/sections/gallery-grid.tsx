'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ChevronsLeftRight, Expand } from 'lucide-react';
import { Lightbox, lightboxCounter, useReturnFocus } from '@/components/ui/lightbox';

export interface GalleryPhoto {
  key: string;
  after: string;
  before: string | null;
  title: string;
  meta: string[];
  caption: string;
  alt: string;
  beforeAlt: string | null;
}

export interface GalleryLabels {
  before: string;
  after: string;
  open: string;
  close: string;
  prev: string;
  next: string;
  compare: string;
  showMore: string;
  list: string;
  counter: string;
}

const PAGE = 7;
const chip = 'rounded-full px-2.5 py-1 text-[12px] font-semibold';

function tileShape(i: number): string {
  if (i % PAGE === 0) return 'md:col-span-2 md:row-span-2';
  if (i % PAGE === 4 || i % PAGE === 6) return 'md:col-span-2';
  return '';
}

function tileSizes(i: number): string {
  return i % PAGE === 0 || i % PAGE === 4 || i % PAGE === 6 ? '(min-width: 1200px) 600px, (min-width: 768px) 50vw, 85vw' : '(min-width: 1200px) 300px, (min-width: 768px) 25vw, 85vw';
}

export function GalleryGrid({ photos, labels }: { photos: GalleryPhoto[]; labels: GalleryLabels }) {
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<number | null>(null);
  const returnFocus = useReturnFocus();

  function close() {
    if (open !== null) returnFocus.focus(open);
    setOpen(null);
  }

  return (
    <>
      <ul
        aria-label={labels.list}
        className="reveal -mx-6 mt-8 flex snap-x snap-mandatory scroll-px-6 gap-3 overflow-x-auto overscroll-x-contain px-6 pb-2 [scrollbar-width:none] md:mx-0 md:mt-10 md:grid md:grid-flow-dense md:auto-rows-[200px] md:grid-cols-4 md:gap-4 md:overflow-visible md:px-0 md:pb-0 lg:auto-rows-[230px]"
      >
        {photos.map((photo, i) => (
          <li
            key={photo.key}
            className={`aspect-[5/4] w-[85%] shrink-0 snap-start md:aspect-auto md:w-auto ${tileShape(i)} ${i >= shown ? 'md:hidden' : ''}`}
          >
            <button
              ref={returnFocus.register(i)}
              type="button"
              onClick={() => setOpen(i)}
              aria-label={photo.caption ? `${labels.open}: ${photo.caption}` : `${labels.open} ${i + 1}`}
              className="group relative block size-full overflow-hidden rounded-brand bg-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Image
                src={photo.after}
                alt={photo.alt}
                fill
                sizes={tileSizes(i)}
                className="object-cover transition duration-500 motion-safe:group-hover:scale-105"
              />
              {photo.before ? (
                <Image
                  src={photo.before}
                  alt=""
                  fill
                  sizes={tileSizes(i)}
                  className="hidden object-cover opacity-0 transition duration-500 group-hover:opacity-100 motion-safe:group-hover:scale-105 md:block"
                />
              ) : null}
              {photo.caption ? (
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-ink/75 via-ink/20 to-transparent" />
              ) : null}
              {photo.before ? (
                <span aria-hidden="true" className="absolute top-3 left-3 flex gap-1">
                  <span className={`${chip} bg-ink text-bg transition-opacity group-hover:opacity-100 md:opacity-60`}>{labels.before}</span>
                  <span className={`${chip} bg-primary text-primary-fg transition-opacity md:group-hover:opacity-60`}>{labels.after}</span>
                </span>
              ) : null}
              {photo.caption ? (
                <span className="absolute right-16 bottom-3 left-3 text-left text-bg [text-shadow:0_1px_6px_rgb(0_0_0/0.6)]">
                  {photo.title ? <span className="line-clamp-1 block text-[16px] leading-snug font-semibold">{photo.title}</span> : null}
                  {photo.meta.length > 0 ? <span className="line-clamp-1 block text-[13px] leading-snug">{photo.meta.join(' · ')}</span> : null}
                </span>
              ) : null}
              <span
                aria-hidden="true"
                className="absolute right-3 bottom-3 inline-flex size-10 items-center justify-center rounded-full bg-bg/90 text-ink shadow transition md:opacity-0 md:group-hover:opacity-100 md:group-focus-visible:opacity-100"
              >
                <Expand size={18} />
              </span>
            </button>
          </li>
        ))}
      </ul>
      {shown < photos.length ? (
        <div className="mt-8 hidden justify-center md:flex">
          <button
            type="button"
            onClick={() => setShown((n) => n + PAGE)}
            className="inline-flex min-h-12 items-center rounded-brand border border-primary px-6 font-semibold text-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {labels.showMore} ({photos.length - shown})
          </button>
        </div>
      ) : null}
      {open !== null ? (
        <GalleryLightbox
          photos={photos}
          index={open}
          labels={labels}
          onIndex={(i) => {
            setOpen(i);
            if (i >= shown) setShown(Math.ceil((i + 1) / PAGE) * PAGE);
          }}
          onClose={close}
        />
      ) : null}
    </>
  );
}

function GalleryLightbox({
  photos,
  index,
  labels,
  onIndex,
  onClose,
}: {
  photos: GalleryPhoto[];
  index: number;
  labels: GalleryLabels;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const photo = photos[index]!;

  return (
    <Lightbox
      label={photo.alt}
      status={
        <>
          {lightboxCounter(labels.counter, index + 1, photos.length)}
          {photo.caption ? <span className="sr-only">{`, ${photo.caption}`}</span> : null}
        </>
      }
      index={index}
      count={photos.length}
      labels={labels}
      onIndex={onIndex}
      onClose={onClose}
      caption={photo.caption}
    >
      {photo.before ? (
        <Compare key={photo.key} photo={photo} labels={labels} />
      ) : (
        <div className="relative size-full">
          <Image src={photo.after} alt={photo.alt} fill sizes="100vw" draggable={false} className="object-contain select-none" />
        </div>
      )}
    </Lightbox>
  );
}

function Compare({ photo, labels }: { photo: GalleryPhoto; labels: GalleryLabels }) {
  const [split, setSplit] = useState(50);
  const [ratio, setRatio] = useState(4 / 3);

  return (
    <div
      className="relative max-h-full w-full overflow-hidden rounded-brand select-none"
      style={{ aspectRatio: ratio, maxWidth: `min(100%, calc((100dvh - 9rem) * ${ratio}))` }}
    >
      <Image
        src={photo.after}
        alt={photo.alt}
        fill
        sizes="(min-width: 768px) calc(100vw - 10rem), 100vw"
        draggable={false}
        onLoad={(e) => {
          const img = e.currentTarget;
          if (img.naturalWidth && img.naturalHeight) setRatio(img.naturalWidth / img.naturalHeight);
        }}
        className="object-cover"
      />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>
        <Image
          src={photo.before!}
          alt={photo.beforeAlt ?? ''}
          fill
          sizes="(min-width: 768px) calc(100vw - 10rem), 100vw"
          draggable={false}
          className="object-cover"
        />
      </div>
      <span aria-hidden="true" className={`${chip} absolute top-3 left-3 bg-ink text-bg`}>
        {labels.before}
      </span>
      <span aria-hidden="true" className={`${chip} absolute top-3 right-3 bg-primary text-primary-fg`}>
        {labels.after}
      </span>
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-bg shadow" style={{ left: `${split}%` }}>
        <span className="absolute top-1/2 left-1/2 inline-flex size-12 -translate-1/2 items-center justify-center rounded-full bg-bg text-ink shadow-lg">
          <ChevronsLeftRight size={22} />
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={split}
        onChange={(e) => setSplit(Number(e.target.value))}
        aria-label={labels.compare}
        className="absolute inset-0 size-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}
