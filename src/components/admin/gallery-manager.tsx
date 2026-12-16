'use client';

import { useId, useState, useTransition, type ChangeEvent } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ImagePlus, Pencil, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { deleteGalleryItem, galleryAdded, saveGalleryCaption, setGalleryVisible } from '@/app/admin/[tenant]/gallery/actions';
import { Field, inputClass } from '@/components/booking/field';
import { Alert } from '@/components/ui/alert';
import { bigButton, quietLinkButton } from '@/components/ui/styles';
import { CAPTION_MAX, GALLERY_MAX_ITEMS, checkPhotoFile, galleryPath } from '@/lib/admin/gallery';
import { resizePhoto } from '@/lib/admin/resize-photo';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { publicStorageUrl } from '@/lib/supabase/storage-url';
import type { GalleryPhotoItem } from '@/lib/tenant/get-tenant';

type Picked = { file: File; url: string } | null;
type UploadError = 'errorType' | 'errorSize' | 'errorUpload' | 'errorRead' | 'errorCaption';

const card = 'flex flex-col gap-4 rounded-brand border border-border p-5';

export function GalleryManager({
  slug,
  tenantId,
  items,
  visible,
  publicHref,
}: {
  slug: string;
  tenantId: string;
  items: GalleryPhotoItem[];
  visible: boolean;
  publicHref: string;
}) {
  const t = useTranslations('admin.gallery');
  const router = useRouter();
  const [after, setAfter] = useState<Picked>(null);
  const [before, setBefore] = useState<Picked>(null);
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState<'resizing' | 'uploading' | null>(null);
  const [error, setError] = useState<UploadError | null>(null);
  const [added, setAdded] = useState(false);
  const [pendingVisible, startVisible] = useTransition();
  const full = items.length >= GALLERY_MAX_ITEMS;
  const heroKey = (items.find((item) => item.before) ?? items[0])?.key;

  function pick(set: (p: Picked) => void, current: Picked) {
    return (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      const check = checkPhotoFile(file);
      if (check !== 'ok') {
        setError(check === 'type' ? 'errorType' : 'errorSize');
        return;
      }
      if (current) URL.revokeObjectURL(current.url);
      setError(null);
      setAdded(false);
      set({ file, url: URL.createObjectURL(file) });
    };
  }

  function clear(set: (p: Picked) => void, current: Picked) {
    if (current) URL.revokeObjectURL(current.url);
    set(null);
  }

  async function upload() {
    if (!after) return;
    setError(null);
    setAdded(false);
    const key = String(Date.now());
    let blobs: { side: 'before' | 'after'; blob: Blob }[];
    try {
      setBusy('resizing');
      blobs = [{ side: 'after', blob: await resizePhoto(after.file) }];
      if (before) blobs.push({ side: 'before', blob: await resizePhoto(before.file) });
    } catch {
      setBusy(null);
      setError('errorRead');
      return;
    }

    setBusy('uploading');
    const storage = createSupabaseBrowserClient().storage.from('gallery');
    const done: string[] = [];
    for (const { side, blob } of blobs) {
      const path = galleryPath(tenantId, key, side);
      const { error: uploadError } = await storage.upload(path, blob, {
        contentType: 'image/jpeg',
        cacheControl: '31536000',
        upsert: false,
      });
      if (uploadError) {
        if (done.length > 0) await storage.remove(done);
        setBusy(null);
        setError('errorUpload');
        return;
      }
      done.push(path);
    }

    const saved = await galleryAdded(slug, key, caption);
    clear(setAfter, after);
    clear(setBefore, before);
    setCaption('');
    if (!saved.ok) setError('errorCaption');
    setBusy(null);
    setAdded(true);
    router.refresh();
  }

  function toggleVisible() {
    startVisible(async () => {
      await setGalleryVisible(slug, !visible);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-8">
      <section className={`${card} sm:flex-row sm:items-center sm:justify-between`} aria-labelledby="gallery-visible">
        <div>
          <h2 id="gallery-visible" className="text-xl font-bold">
            {t('visible.title')}
          </h2>
          <p className="mt-1 text-sm text-muted">{visible ? t('visible.on') : t('visible.off')}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={visible}
          aria-labelledby="gallery-visible"
          disabled={pendingVisible}
          onClick={toggleVisible}
          className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60 ${
            visible ? 'border-primary bg-primary' : 'border-border bg-surface'
          }`}
        >
          <span
            aria-hidden="true"
            className={`inline-block size-6 rounded-full bg-bg shadow transition-transform ${visible ? 'translate-x-6' : 'translate-x-0.5'}`}
          />
        </button>
      </section>

      <section className={card} aria-labelledby="gallery-add">
        <div>
          <h2 id="gallery-add" className="text-xl font-bold">
            {t('add.title')}
          </h2>
          <p className="mt-1 text-sm text-muted">{t('add.intro')}</p>
        </div>
        {full ? (
          <Alert role="status">{t('add.full', { max: GALLERY_MAX_ITEMS })}</Alert>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <PhotoPicker
                label={t('add.after')}
                hint={t('add.afterHint')}
                picked={after}
                onChange={pick(setAfter, after)}
                onClear={() => clear(setAfter, after)}
                disabled={busy !== null}
              />
              <PhotoPicker
                label={t('add.before')}
                hint={t('add.beforeHint')}
                picked={before}
                onChange={pick(setBefore, before)}
                onClear={() => clear(setBefore, before)}
                disabled={busy !== null}
              />
            </div>
            <Field label={t('add.caption')} htmlFor="new-caption" hint={t('add.captionHint')}>
              <input
                id="new-caption"
                value={caption}
                maxLength={CAPTION_MAX}
                placeholder={t('add.captionPlaceholder')}
                aria-describedby="new-caption-hint"
                onChange={(e) => setCaption(e.target.value)}
                disabled={busy !== null}
                className={inputClass}
              />
            </Field>
            {error ? <Alert>{t(`add.${error}`)}</Alert> : null}
            {added ? <Alert role="status">{t('add.done')}</Alert> : null}
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={upload} disabled={!after || busy !== null} className={`${bigButton} min-w-48`}>
                {busy === 'resizing' ? t('add.resizing') : busy === 'uploading' ? t('add.uploading') : t('add.submit')}
              </button>
              <a href={publicHref} target="_blank" rel="noopener" className={`${quietLinkButton} min-h-12`}>
                {t('view')}
              </a>
            </div>
          </>
        )}
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="gallery-list">
        <h2 id="gallery-list" className="text-xl font-bold">
          {t('list.title', { count: items.length })}
        </h2>
        {items.length === 0 ? (
          <p className="rounded-brand border border-dashed border-border p-6 text-center text-muted">{t('list.empty')}</p>
        ) : (
          <ul className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(220px,1fr))]">
            {items.map((item, i) => (
              <GalleryTile key={item.key} slug={slug} item={item} n={i + 1} inHero={item.key === heroKey} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function PhotoPicker({
  label,
  hint,
  picked,
  onChange,
  onClear,
  disabled,
}: {
  label: string;
  hint: string;
  picked: Picked;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onClear: () => void;
  disabled: boolean;
}) {
  const t = useTranslations('admin.gallery.add');
  const id = useId();

  return (
    <div className="flex flex-col gap-2">
      <p className="font-medium">{label}</p>
      <label
        htmlFor={id}
        className="relative flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-brand border-2 border-dashed border-border bg-surface text-muted focus-within:outline-2 focus-within:outline-primary hover:border-primary hover:text-primary"
      >
        {picked ? (
          <Image src={picked.url} alt="" fill unoptimized className="object-cover" />
        ) : (
          <>
            <ImagePlus aria-hidden="true" size={28} />
            <span className="font-semibold">{t('choose')}</span>
          </>
        )}
        <input
          id={id}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label={label}
          aria-describedby={`${id}-hint`}
          onChange={onChange}
          disabled={disabled}
          className="sr-only"
        />
      </label>
      <div className="flex items-start justify-between gap-3">
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
        {picked && !disabled ? (
          <button type="button" onClick={onClear} className="min-h-11 shrink-0 px-2 text-sm font-semibold text-fg underline-offset-4 hover:underline">
            {t('clear')}
          </button>
        ) : null}
      </div>
    </div>
  );
}

function GalleryTile({ slug, item, n, inHero }: { slug: string; item: GalleryPhotoItem; n: number; inHero: boolean }) {
  const t = useTranslations('admin.gallery.list');
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.caption);
  const [captionFailed, setCaptionFailed] = useState(false);

  function saveCaption() {
    start(async () => {
      const result = await saveGalleryCaption(slug, item.key, draft);
      if (!result.ok) {
        setCaptionFailed(true);
        return;
      }
      setCaptionFailed(false);
      setEditing(false);
      router.refresh();
    });
  }

  function remove() {
    start(async () => {
      const result = await deleteGalleryItem(slug, item.key);
      if (!result.ok) {
        setFailed(true);
        return;
      }
      router.refresh();
    });
  }

  return (
    <li className={`flex flex-col overflow-hidden rounded-brand border border-border ${pending ? 'opacity-60' : ''}`}>
      <div className="relative grid aspect-[4/3] grid-cols-2 bg-surface">
        {item.before ? (
          <div className="relative">
            <Image src={publicStorageUrl('gallery', item.before)} alt={t('beforeAlt', { n })} fill sizes="160px" className="object-cover" />
          </div>
        ) : null}
        <div className={`relative ${item.before ? '' : 'col-span-2'}`}>
          <Image src={publicStorageUrl('gallery', item.after)} alt={t('afterAlt', { n })} fill sizes="320px" className="object-cover" />
        </div>
        {inHero ? (
          <span className="absolute top-2 left-2 rounded-full bg-primary px-2.5 py-1 text-[12px] font-semibold text-primary-fg">
            {t('inHero')}
          </span>
        ) : null}
      </div>
      <div className="border-b border-border px-3 py-2">
        {editing ? (
          <div className="flex flex-col gap-2">
            <label htmlFor={`caption-${item.key}`} className="text-sm font-medium">
              {t('caption')}
            </label>
            <input
              id={`caption-${item.key}`}
              value={draft}
              maxLength={CAPTION_MAX}
              autoFocus
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveCaption();
                if (e.key === 'Escape') {
                  setDraft(item.caption);
                  setEditing(false);
                }
              }}
              className={inputClass}
            />
            <span className="flex gap-1">
              <button
                type="button"
                onClick={saveCaption}
                disabled={pending}
                className="min-h-11 rounded-brand bg-primary px-3 text-sm font-semibold text-primary-fg hover:bg-primary/90"
              >
                {t('saveCaption')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft(item.caption);
                  setEditing(false);
                }}
                className="min-h-11 px-2 text-sm font-semibold text-fg hover:underline"
              >
                {t('cancel')}
              </button>
            </span>
            {captionFailed ? (
              <p role="alert" className="text-sm font-medium">
                {t('captionFailed')}
              </p>
            ) : null}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            aria-label={t('editCaption', { n })}
            className="flex min-h-11 w-full items-center justify-between gap-2 text-left hover:text-primary"
          >
            <span className={item.caption ? 'font-medium' : 'text-sm text-muted'}>{item.caption || t('addCaption')}</span>
            <Pencil aria-hidden="true" size={16} className="shrink-0" />
          </button>
        )}
      </div>
      <div className="flex min-h-14 items-center justify-between gap-2 px-3 py-2">
        <span className="text-sm text-muted">{item.before ? t('pair') : t('single')}</span>
        {confirming ? (
          <span className="flex gap-1">
            <button
              type="button"
              onClick={remove}
              disabled={pending}
              className="min-h-11 rounded-brand bg-fg px-3 text-sm font-semibold text-bg hover:bg-fg/90"
            >
              {t('confirm')}
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="min-h-11 px-2 text-sm font-semibold text-fg hover:underline">
              {t('cancel')}
            </button>
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            aria-label={t('delete', { n })}
            className="inline-flex size-11 items-center justify-center rounded-brand border border-border text-fg hover:border-primary hover:text-primary"
          >
            <Trash2 aria-hidden="true" size={18} />
          </button>
        )}
      </div>
      {failed ? (
        <p role="alert" className="px-3 pb-3 text-sm font-medium">
          {t('deleteFailed')}
        </p>
      ) : null}
    </li>
  );
}
