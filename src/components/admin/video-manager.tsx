'use client';

import { useId, useState, useTransition, type ChangeEvent } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, Clapperboard } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { deleteVideo, moveVideo, saveVideoCaption, setVideosVisible, videoAdded } from '@/app/admin/[tenant]/(panel)/videos/actions';
import { CaptionEditor, DeleteButton, VisibilitySwitch, mediaCard, mediaIconButton } from '@/components/admin/media-controls';
import { Field, inputClass } from '@/components/booking/field';
import { Alert } from '@/components/ui/alert';
import { bigButton, quietLinkButton } from '@/components/ui/styles';
import { CAPTION_MAX } from '@/lib/admin/gallery';
import { readVideo } from '@/lib/admin/read-video';
import { uploadWithProgress } from '@/lib/admin/upload-with-progress';
import { SHARP_VIDEO_SIDE, VIDEOS_MAX, checkVideoFile, isLowResolution, posterPath, videoExt, videoPath } from '@/lib/admin/videos';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { publicStorageUrl } from '@/lib/supabase/storage-url';
import type { PublicVideo } from '@/lib/tenant/get-tenant';

type Picked = { file: File; url: string } | null;
type UploadError = 'errorType' | 'errorSize' | 'errorUpload' | 'errorRead' | 'errorSave' | 'full';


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
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [busy, setBusy] = useState<'preparing' | 'uploading' | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<UploadError | null>(null);
  const [added, setAdded] = useState(false);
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
    setSize(null);
    setPicked({ file, url: URL.createObjectURL(file) });
  }

  function clear() {
    if (picked) URL.revokeObjectURL(picked.url);
    setPicked(null);
    setSize(null);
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

  return (
    <div className="flex flex-col gap-8">
      <VisibilitySwitch
        id="videos-visible"
        title={t('visible.title')}
        status={visible ? t('visible.on') : t('visible.off')}
        visible={visible}
        onToggle={(next) => setVideosVisible(slug, next)}
      />

      <section className={mediaCard} aria-labelledby="videos-add">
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
                  <video
                    src={picked.url}
                    muted
                    playsInline
                    preload="metadata"
                    onLoadedMetadata={(e) => setSize({ width: e.currentTarget.videoWidth, height: e.currentTarget.videoHeight })}
                    className="absolute inset-0 size-full bg-ink object-contain"
                  />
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
                {size && isLowResolution(size) ? (
                  <Alert role="status">{t('add.lowRes', { width: size.width, height: size.height, min: SHARP_VIDEO_SIDE })}</Alert>
                ) : null}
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
  const [failed, setFailed] = useState<'deleteFailed' | 'moveFailed' | null>(null);
  const [pending, start] = useTransition();

  function run(action: () => Promise<{ ok: boolean }>, error: 'deleteFailed' | 'moveFailed') {
    start(async () => {
      const result = await action();
      setFailed(result.ok ? null : error);
      if (result.ok) router.refresh();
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
        {isLowResolution(video) ? (
          <span className="absolute inset-x-2 bottom-2 rounded-brand bg-bg px-2.5 py-1.5 text-[12px] font-semibold text-fg">
            {t('lowRes', { width: video.width, height: video.height })}
          </span>
        ) : null}
      </div>
      <div className="border-b border-border px-3 py-2">
        <CaptionEditor
          id={`video-caption-${video.key}`}
          caption={video.caption}
          maxLength={CAPTION_MAX}
          labels={{
            caption: t('caption'),
            add: t('addCaption'),
            edit: t('editCaption', { n }),
            save: t('saveCaption'),
            cancel: t('cancel'),
            failed: t('captionFailed'),
          }}
          onSave={(caption) => saveVideoCaption(slug, video.key, caption)}
        />
      </div>
      <div className="flex min-h-14 items-center justify-between gap-2 px-3 py-2">
        <span className="flex gap-1">
          <button
            type="button"
            onClick={() => run(() => moveVideo(slug, video.key, -1), 'moveFailed')}
            disabled={pending || n === 1}
            aria-label={t('moveUp', { n })}
            className={mediaIconButton}
          >
            <ArrowUp aria-hidden="true" size={18} />
          </button>
          <button
            type="button"
            onClick={() => run(() => moveVideo(slug, video.key, 1), 'moveFailed')}
            disabled={pending || last}
            aria-label={t('moveDown', { n })}
            className={mediaIconButton}
          >
            <ArrowDown aria-hidden="true" size={18} />
          </button>
        </span>
        <DeleteButton
          label={t('delete', { n })}
          confirm={t('confirm')}
          cancel={t('cancel')}
          pending={pending}
          onDelete={() => run(() => deleteVideo(slug, video.key), 'deleteFailed')}
        />
      </div>
      {failed ? (
        <p role="alert" className="px-3 pb-3 text-sm font-medium">
          {t(failed)}
        </p>
      ) : null}
    </li>
  );
}
