import { fitWithin } from './gallery';
import { POSTER_MAX_SIDE } from './videos';

const TIMEOUT_MS = 20000;

function once(el: HTMLVideoElement, event: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('Video timed out')), TIMEOUT_MS);
    el.addEventListener(
      event,
      () => {
        window.clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
    el.addEventListener(
      'error',
      () => {
        window.clearTimeout(timer);
        reject(new Error('Video cannot be read'));
      },
      { once: true },
    );
  });
}

export async function readVideo(file: File): Promise<{ width: number; height: number; poster: Blob }> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  try {
    const loaded = once(video, 'loadeddata');
    video.src = url;
    await loaded;
    if (!video.videoWidth || !video.videoHeight) throw new Error('Video has no picture');
    const seeked = once(video, 'seeked');
    video.currentTime = Math.min(1, (video.duration || 0) * 0.1);
    await seeked;

    const { width, height } = fitWithin(video.videoWidth, video.videoHeight, POSTER_MAX_SIDE);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available');
    ctx.drawImage(video, 0, 0, width, height);
    const poster = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not encode poster'))), 'image/jpeg', 0.82),
    );
    return { width: video.videoWidth, height: video.videoHeight, poster };
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}
