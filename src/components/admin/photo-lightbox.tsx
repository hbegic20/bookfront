'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ExternalLink } from 'lucide-react';
import { Lightbox, lightboxCounter, useReturnFocus, type LightboxLabels } from '@/components/ui/lightbox';

interface PhotoLabels extends LightboxLabels {
  open: string;
  counter: string;
  original: string;
}

export function PhotoGrid({ photos, labels }: { photos: string[]; labels: PhotoLabels }) {
  const [open, setOpen] = useState<number | null>(null);
  const returnFocus = useReturnFocus();
  const url = open === null ? null : photos[open]!;
  const title = open === null ? '' : lightboxCounter(labels.counter, open + 1, photos.length);

  function close() {
    if (open !== null) returnFocus.focus(open);
    setOpen(null);
  }

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map((photo, i) => (
          <li key={photo}>
            <button
              ref={returnFocus.register(i)}
              type="button"
              onClick={() => setOpen(i)}
              aria-label={labels.open.replace('{n}', String(i + 1))}
              className="group relative block aspect-square w-full overflow-hidden rounded-brand bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Image
                src={photo}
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
      {open !== null && url ? (
        <Lightbox
          label={title}
          status={title}
          index={open}
          count={photos.length}
          labels={labels}
          onIndex={setOpen}
          onClose={close}
          actions={
            <a
              href={url}
              target="_blank"
              rel="noopener"
              className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-bg hover:bg-bg/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bg"
            >
              <ExternalLink aria-hidden="true" size={16} />
              {labels.original}
            </a>
          }
        >
          <div className="relative size-full">
            <Image key={url} src={url} alt={title} fill sizes="100vw" draggable={false} className="object-contain select-none" />
          </div>
        </Lightbox>
      ) : null}
    </>
  );
}
