export const MAX_PHOTOS = 5;
export const MAX_EDGE = 1600;

export function fitWithin(width: number, height: number, maxEdge = MAX_EDGE): { width: number; height: number } {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
};

export function isAllowedPhotoType(type: string): boolean {
  return type in EXTENSIONS;
}

export function quotePhotoPath(tenantId: string, id: string, type: string): string {
  return `${tenantId}/${id}.${EXTENSIONS[type] ?? 'jpg'}`;
}

export function addPhotos<T>(current: T[], incoming: T[], max = MAX_PHOTOS): { photos: T[]; dropped: number } {
  const room = Math.max(0, max - current.length);
  return { photos: [...current, ...incoming.slice(0, room)], dropped: Math.max(0, incoming.length - room) };
}
