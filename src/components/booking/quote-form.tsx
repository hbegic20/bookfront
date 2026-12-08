'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, useTransition, type ChangeEvent, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import { createQuoteRequestAction } from '@/app/[tenant]/book/actions';
import { addPhotos, fitWithin, isAllowedPhotoType, MAX_PHOTOS, quotePhotoPath } from '@/lib/quote/photos';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { Field, inputClass } from './field';
import { FlowHeader } from './flow-header';

interface Photo {
  id: string;
  blob: Blob;
  type: string;
  preview: string | null;
}

function photoType(file: File): string {
  if (file.type) return file.type;
  return /\.hei[cf]$/i.test(file.name) ? 'image/heic' : '';
}

async function shrink(file: File, type: string): Promise<{ blob: Blob; type: string }> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const size = fitWithin(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, size.width, size.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    return blob ? { blob, type: 'image/jpeg' } : { blob: file, type };
  } catch {
    return { blob: file, type };
  }
}

export function QuoteForm({
  slug,
  tenantId,
  tenantName,
  basePath,
}: {
  slug: string;
  tenantId: string;
  tenantName: string;
  basePath: string;
}) {
  const t = useTranslations('quote');
  const tBooking = useTranslations('booking');
  const tErrors = useTranslations('errors');
  const [pending, startTransition] = useTransition();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [done, setDone] = useState<{ phone: string } | null>(null);
  const uploaded = useRef(new Map<string, string>());
  const photosRef = useRef(photos);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  useEffect(
    () => () => {
      photosRef.current.forEach((p) => p.preview && URL.revokeObjectURL(p.preview));
    },
    [],
  );

  async function onPick(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    setNotice(null);
    const allowed = files.filter((f) => isAllowedPhotoType(photoType(f)));
    const prepared = await Promise.all(
      allowed.map(async (f) => {
        const { blob, type } = await shrink(f, photoType(f));
        return { id: crypto.randomUUID(), blob, type, preview: type === 'image/heic' ? null : URL.createObjectURL(blob) };
      }),
    );
    const { photos: next, dropped } = addPhotos(photos, prepared);
    prepared.slice(prepared.length - dropped).forEach((p) => p.preview && URL.revokeObjectURL(p.preview));
    setPhotos(next);
    if (allowed.length < files.length) setNotice(t('wrongType'));
    else if (dropped > 0) setNotice(t('tooManyPhotos', { max: MAX_PHOTOS }));
  }

  function remove(id: string) {
    const photo = photos.find((p) => p.id === id);
    if (photo?.preview) URL.revokeObjectURL(photo.preview);
    uploaded.current.delete(id);
    setPhotos(photos.filter((p) => p.id !== id));
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const customer = {
      name: String(form.get('name') ?? ''),
      phone: String(form.get('phone') ?? ''),
      email: String(form.get('email') ?? ''),
      vehicle: String(form.get('vehicle') ?? ''),
      message: String(form.get('message') ?? ''),
    };

    startTransition(async () => {
      setError(null);
      const storage = createSupabaseBrowserClient().storage.from('quote-photos');
      const paths: string[] = [];
      setProgress({ done: 0, total: photos.length });
      for (const [i, photo] of photos.entries()) {
        let path = uploaded.current.get(photo.id);
        if (!path) {
          path = quotePhotoPath(tenantId, photo.id, photo.type);
          const { error: uploadError } = await storage.upload(path, photo.blob, { contentType: photo.type });
          if (uploadError) {
            setProgress(null);
            setError('photo_upload');
            return;
          }
          uploaded.current.set(photo.id, path);
        }
        paths.push(path);
        setProgress({ done: i + 1, total: photos.length });
      }
      setProgress(null);

      const result = await createQuoteRequestAction({ slug, photoPaths: paths, ...customer });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDone({ phone: customer.phone });
      window.scrollTo({ top: 0 });
    });
  }

  return (
    <div>
      <FlowHeader
        tenantName={tenantName}
        title={done ? t('done') : t('title')}
        back={{ href: basePath || '/', label: tBooking('backHome') }}
      />

      <div className="mx-auto max-w-xl px-4 py-6">
        {done ? (
          <div className="flex flex-col gap-5">
            <p className="text-lg">{t('doneBody', { phone: done.phone })}</p>
            <a
              href={basePath || '/'}
              className="inline-flex min-h-11 items-center justify-center rounded-brand border border-border px-5 font-semibold text-fg hover:bg-surface"
            >
              {tBooking('backHome')}
            </a>
          </div>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-5">
            <p className="text-muted">{t('intro')}</p>
            {error ? (
              <p role="alert" className="rounded-brand border border-primary bg-primary-soft px-4 py-3 font-medium text-fg">
                {tErrors(error)}
              </p>
            ) : null}

            <div className="flex flex-col gap-2">
              <p id="photos-label" className="font-medium">
                {t('photos', { max: MAX_PHOTOS })}
              </p>
              <p id="photos-hint" className="text-sm text-muted">
                {t('photosHint')}
              </p>
              {photos.length > 0 ? (
                <ul className="grid grid-cols-3 gap-2" aria-labelledby="photos-label">
                  {photos.map((p, i) => (
                    <li key={p.id} className="relative aspect-square overflow-hidden rounded-brand bg-surface">
                      {p.preview ? (
                        <Image src={p.preview} alt={t('photoAlt', { n: i + 1 })} fill unoptimized className="object-cover" />
                      ) : (
                        <span className="flex size-full items-center justify-center text-sm font-semibold text-muted">HEIC</span>
                      )}
                      <button
                        type="button"
                        onClick={() => remove(p.id)}
                        disabled={pending}
                        aria-label={t('removePhoto', { n: i + 1 })}
                        className="absolute top-1 right-1 inline-flex size-11 items-center justify-center rounded-full bg-ink/80 text-bg hover:bg-ink"
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                          <path d="M6 6l12 12M18 6L6 18" />
                        </svg>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              {photos.length < MAX_PHOTOS ? (
                <label className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 self-start rounded-brand border border-primary px-5 font-semibold text-primary hover:bg-primary-soft has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                    <circle cx="12" cy="13" r="3.5" />
                  </svg>
                  {t('addPhotos')}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/heic,.heic"
                    multiple
                    onChange={onPick}
                    disabled={pending}
                    aria-describedby="photos-hint"
                    className="sr-only"
                  />
                </label>
              ) : null}
              {notice ? (
                <p role="status" className="text-sm font-medium">
                  {notice}
                </p>
              ) : null}
            </div>

            <Field label={t('vehicle')} htmlFor="vehicle">
              <input id="vehicle" name="vehicle" maxLength={200} placeholder={t('vehiclePlaceholder')} className={inputClass} />
            </Field>
            <Field label={t('message')} htmlFor="message">
              <textarea
                id="message"
                name="message"
                rows={4}
                maxLength={2000}
                placeholder={t('messagePlaceholder')}
                className={inputClass}
              />
            </Field>
            <Field label={tBooking('name')} htmlFor="name">
              <input id="name" name="name" required minLength={2} maxLength={80} autoComplete="name" className={inputClass} />
            </Field>
            <Field label={tBooking('phone')} htmlFor="phone" hint={tBooking('phoneHint')}>
              <input
                id="phone"
                name="phone"
                type="tel"
                inputMode="tel"
                required
                minLength={6}
                maxLength={30}
                autoComplete="tel"
                aria-describedby="phone-hint"
                className={inputClass}
              />
            </Field>
            <Field label={tBooking('email')} htmlFor="email">
              <input id="email" name="email" type="email" autoComplete="email" className={inputClass} />
            </Field>

            <button
              type="submit"
              disabled={pending}
              className="min-h-12 w-full rounded-brand bg-primary px-5 text-lg font-semibold text-primary-fg hover:bg-primary/90 disabled:opacity-70"
            >
              {progress ? t('uploading', progress) : pending ? tBooking('sending') : t('submit')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
