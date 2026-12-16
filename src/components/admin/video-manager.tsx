'use client';

import { useId, useState, useTransition, type ChangeEvent } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, Clapperboard, Pencil, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { deleteVideo, moveVideo, saveVideoCaption, setVideosVisible, videoAdded } from '@/app/admin/[tenant]/videos/actions';
import { Field, inputClass } from '@/components/booking/field';
import { Alert } from '@/components/ui/alert';
import { bigButton, quietLinkButton } from '@/components/ui/styles';
import { CAPTION_MAX } from '@/lib/admin/gallery';
import { readVideo } from '@/lib/admin/read-video';
import { uploadWithProgress } from '@/lib/admin/upload-with-progress';
import { VIDEOS_MAX, checkVideoFile, posterPath, videoExt, videoPath } from '@/lib/admin/videos';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { publicStorageUrl } from '@/lib/supabase/storage-url';
import type { PublicVideo } from '@/lib/tenant/get-tenant';

type Picked = { file: File; url: string } | null;
type UploadError = 'errorType' | 'errorSize' | 'errorUpload' | 'errorRead' | 'errorSave' | 'full';

const card = 'flex flex-col gap-4 rounded-brand border border-border p-5';
const iconButton =
  'inline-flex size-11 items-center justify-center rounded-brand border border-border text-fg hover:border-primary hover:text-primary disabled:opacity-40 disabled:hover:border-border disabled:hover:text-fg';

export function VideoManager({
  slug,
  tenantId,
  videos,
  visible,
  publicHref,
}: {
  slug: string;
  tenantId: string;
  videos: PublicVideo[];
  visible: boolean;
  publicHref: string;
}) {
  const t = useTranslations('admin.videos');
  const router = useRouter();
  const inputId = useId();
  const [picked, setPicked] = useState<Picked>(null);
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState<'preparing' | 'uploading' | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<UploadError | null>(null);
  const [added, setAdded] = useState(false);
  const [pendingVisible, startVisible] = useTransition();
  const full = videos.length >= VIDEOS_MAX;

  function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const check = checkVideoFile(file);
    if (check !== 'ok') {
      setError(check === 'type' ? 'errorType' : 'errorSize');
      return;
    }
    if (picked) URL.revokeObjectURL(picked.url);
    setError(null);
    setAdded(false);
    setPicked({ file, url: URL.createObjectURL(file) });
  }

  function clear() {
    if (picked) URL.revokeObjectURL(picked.url);
    setPicked(null);
  }

  async function upload() {
    if (!picked) return;
    const ext = videoExt(picked.file.type);
    if (!ext) return;
    setError(null);
    setAdded(false);
    setBusy('preparing');
    let meta: Awaited<ReturnType<typeof readVideo>>;
    try {
      meta = await readVideo(picked.file);
    } catch {
      setBusy(null);
      setError('errorRead');
      return;
    }

    const key = String(Date.now());
    const storage = createSupabaseBrowserClient().storage.from('videos');
    const poster = posterPath(tenantId, key);
    const video = videoPath(tenantId, key, ext);
    setBusy('uploading');
    setProgress(0);
    const { error: posterError } = await storage.upload(poster, meta.poster, {
      contentType: 'image/jpeg',
      cacheControl: '31536000',
      upsert: false,
    });
    const uploaded = !posterError && (await uploadWithProgress('videos', video, picked.file, picked.file.type, setProgress));
    if (!uploaded) {
      await storage.remove([poster, video]);
      setBusy(null);
      setError('errorUpload');
      return;
    }

    const saved = await videoAdded(slug, { key, ext, caption, width: meta.width, height: meta.height });
    if (!saved.ok) {
      await storage.remove([poster, video]);
      setBusy(null);
      setError(saved.reason === 'full' ? 'full' : 'errorSave');
      return;
    }
    clear();
    setCaption('');
    setBusy(null);
    setAdded(true);
    router.refresh();
  }

  function toggleVisible() {
    startVisible(async () => {
      await setVideosVisible(slug, !visible);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-8">
      <section className={`${card} sm:flex-row sm:items-center sm:justify-between`} aria-labelledby="videos-visible">
        <div>
          <h2 id="videos-visible" className="text-xl font-bold">
            {t('visible.title')}
          </h2>
          <p className="mt-1 text-sm text-muted">{visible ? t('visible.on') : t('visible.off')}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={visible}
          aria-labelledby="videos-visible"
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

      <section className={card} aria-labelledby="videos-add">
        <div>
          <h2 id="videos-add" className="text-xl font-bold">
            {t('add.title')}
          </h2>
          <p className="mt-1 text-sm text-muted">{t('add.intro')}</p>
        </div>
        {full ? (
          <Alert role="status">{t('add.full', { max: VIDEOS_MAX })}</Alert>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-[minmax(0,240px)_1fr]">
              <label
                htmlFor={inputId}
                className="relative flex aspect-[9/16] max-h-96 cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-brand border-2 border-dashed border-border bg-surface text-muted focus-within:outline-2 focus-within:outline-primary hover:border-primary hover:text-primary"
              >
                {picked ? (
                  <video src={picked.url} muted playsInline preload="metadata" className="absolute inset-0 size-full bg-ink object-contain" />
                ) : (
                  <>
                    <Clapperboard aria-hidden="true" size={28} />
                    <span className="font-semibold">{t('add.choose')}</span>
                  </>
                )}
                <input
                  id={inputId}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  aria-label={picked ? t('add.change') : t('add.choose')}
                  aria-describedby={`${inputId}-tip`}
                  onChange={pick}
                  disabled={busy !== null}
                  className="sr-only"
                />
              </label>
              <div className="flex flex-col gap-4">
                <p id={`${inputId}-tip`} className="rounded-brand bg-surface p-4 text-sm text-muted">
                  {t('add.tip')}
                </p>
                {picked && busy === null ? (
                  <button
                    type="button"
                    onClick={clear}
                    className="min-h-11 self-start px-2 text-sm font-semibold text-fg underline-offset-4 hover:underline"
                  >
                    {t('add.clear')}
                  </button>
                ) : null}
                <Field label={t('add.caption')} htmlFor="new-video-caption" hint={t('add.captionHint')}>
                  <input
                    id="new-video-caption"
                    value={caption}
                    maxLength={CAPTION_MAX}
                    placeholder={t('add.captionPlaceholder')}
                    aria-describedby="new-video-caption-hint"
                    onChange={(e) => setCaption(e.target.value)}
                    disabled={busy !== null}
                    className={inputClass}
                  />
                </Field>
              </div>
            </div>
            {busy === 'uploading' ? (
              <div
                role="progressbar"
                aria-label={t('add.uploading', { percent: Math.round(progress * 100) })}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress * 100)}
                className="h-2 overflow-hidden rounded-full bg-surface"
              >
                <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${progress * 100}%` }} />
              </div>
            ) : null}
            {error ? <Alert>{error === 'full' ? t('add.full', { max: VIDEOS_MAX }) : t(`add.${error}`)}</Alert> : null}
            {added ? <Alert role="status">{t('add.done')}</Alert> : null}
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={upload} disabled={!picked || busy !== null} className={`${bigButton} min-w-48`}>
                {busy === 'preparing'
                  ? t('add.preparing')
                  : busy === 'uploading'
                    ? t('add.uploading', { percent: Math.round(progress * 100) })
                    : t('add.submit')}
              </button>
              <a href={publicHref} target="_blank" rel="noopener" className={`${quietLinkButton} min-h-12`}>
                {t('view')}
              </a>
            </div>
          </>
        )}
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="videos-list">
        <h2 id="videos-list" className="text-xl font-bold">
          {t('list.title', { count: videos.length })}
        </h2>
        {videos.length === 0 ? (
          <p className="rounded-brand border border-dashed border-border p-6 text-center text-muted">{t('list.empty')}</p>
        ) : (
          <ol className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(200px,1fr))]">
            {videos.map((video, i) => (
              <VideoTile key={video.key} slug={slug} video={video} n={i + 1} last={i === videos.length - 1} />
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

function VideoTile({ slug, video, n, last }: { slug: string; video: PublicVideo; n: number; last: boolean }) {
  const t = useTranslations('admin.videos.list');
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState<'deleteFailed' | 'moveFailed' | null>(null);
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(video.caption);
  const [captionFailed, setCaptionFailed] = useState(false);

  function saveCaption() {
    start(async () => {
      const result = await saveVideoCaption(slug, video.key, draft);
      if (!result.ok) {
        setCaptionFailed(true);
        return;
      }
      setCaptionFailed(false);
      setEditing(false);
      router.refresh();
    });
  }

  function move(direction: -1 | 1) {
    start(async () => {
      const result = await moveVideo(slug, video.key, direction);
      setFailed(result.ok ? null : 'moveFailed');
      if (result.ok) router.refresh();
    });
  }

  function remove() {
    start(async () => {
      const result = await deleteVideo(slug, video.key);
      if (!result.ok) {
        setFailed('deleteFailed');
        return;
      }
      router.refresh();
    });
  }

  return (
    <li className={`flex flex-col overflow-hidden rounded-brand border border-border ${pending ? 'opacity-60' : ''}`}>
      <div className="relative aspect-[9/16] max-h-80 bg-ink">
        <Image
          src={publicStorageUrl('videos', video.poster)}
          alt={video.caption || t('videoAlt', { n })}
          fill
          sizes="240px"
          className="object-contain"
        />
        <span className="absolute top-2 left-2 rounded-full bg-primary px-2.5 py-1 text-[12px] font-semibold text-primary-fg tabular-nums">
          {n}
        </span>
      </div>
      <div className="border-b border-border px-3 py-2">
        {editing ? (
          <div className="flex flex-col gap-2">
            <label htmlFor={`video-caption-${video.key}`} className="text-sm font-medium">
              {t('caption')}
            </label>
            <input
              id={`video-caption-${video.key}`}
              value={draft}
              maxLength={CAPTION_MAX}
              autoFocus
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveCaption();
                if (e.key === 'Escape') {
                  setDraft(video.caption);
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
                  setDraft(video.caption);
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
            <span className={video.caption ? 'font-medium' : 'text-sm text-muted'}>{video.caption || t('addCaption')}</span>
            <Pencil aria-hidden="true" size={16} className="shrink-0" />
          </button>
        )}
      </div>
      <div className="flex min-h-14 items-center justify-between gap-2 px-3 py-2">
        <span className="flex gap-1">
          <button type="button" onClick={() => move(-1)} disabled={pending || n === 1} aria-label={t('moveUp', { n })} className={iconButton}>
            <ArrowUp aria-hidden="true" size={18} />
          </button>
          <button type="button" onClick={() => move(1)} disabled={pending || last} aria-label={t('moveDown', { n })} className={iconButton}>
            <ArrowDown aria-hidden="true" size={18} />
          </button>
        </span>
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
          <button type="button" onClick={() => setConfirming(true)} aria-label={t('delete', { n })} className={iconButton}>
            <Trash2 aria-hidden="true" size={18} />
          </button>
        )}
      </div>
      {failed ? (
        <p role="alert" className="px-3 pb-3 text-sm font-medium">
          {t(failed)}
        </p>
      ) : null}
    </li>
  );
}
