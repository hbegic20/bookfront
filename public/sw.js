const VERSION = 'v4';
const STATIC_CACHE = `static-${VERSION}`;
const RUNTIME_CACHE = `runtime-${VERSION}`;
const PAGES_CACHE = `pages-${VERSION}`;
const OFFLINE_URL = '/offline';
const MAX_PAGES = 30;

function strategyFor(request) {
  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;

  if (request.method !== 'GET') return 'network-only';
  if (request.headers.get('range') || /\.(mp4|webm|mov)$/i.test(url.pathname)) return 'network-only';

  if (!sameOrigin) {
    if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') return 'stale-while-revalidate';
    if (url.pathname.startsWith('/storage/v1/object/public/')) return 'stale-while-revalidate';
    return 'network-only';
  }

  const path = url.pathname;
  const isRsc = request.headers.get('RSC') === '1' || url.searchParams.has('_rsc');

  if (path.startsWith('/api/') || isRsc) return 'network-only';
  if (path.startsWith('/_next/static/')) return 'cache-first';
  if (/\/icons\/[^/]+\.png$/.test(path) || /\.(png|jpe?g|webp|svg|ico|woff2?)$/.test(path)) return 'stale-while-revalidate';

  if (request.mode === 'navigate') {
    if (path.startsWith('/admin') || /\/(book|status)(\/|$)/.test(path)) return 'network-only-offline';
    return 'network-first';
  }
  return 'network-only';
}

async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) cache.put(request, res.clone());
  return res;
}

async function staleWhileRevalidate(request, event) {
  const cache = await caches.open(RUNTIME_CACHE);
  const hit = await cache.match(request);
  const update = fetch(request)
    .then((res) => {
      if (res.ok || res.type === 'opaque') cache.put(request, res.clone());
      return res;
    })
    .catch(() => undefined);
  if (hit) {
    event.waitUntil(update);
    return hit;
  }
  return (await update) || Response.error();
}

async function trimCache(name, max) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((k) => cache.delete(k)));
}

async function preloadOrFetch(request, event) {
  const preloaded = await event.preloadResponse;
  return preloaded || fetch(request);
}

async function networkFirst(request, event) {
  const cache = await caches.open(PAGES_CACHE);
  try {
    const res = await preloadOrFetch(request, event);
    if (res.ok) {
      cache.put(request, res.clone());
      event.waitUntil(trimCache(PAGES_CACHE, MAX_PAGES));
    }
    return res;
  } catch {
    return (await cache.match(request)) || (await caches.match(OFFLINE_URL)) || Response.error();
  }
}

async function networkOnlyOffline(request, event) {
  try {
    return await preloadOrFetch(request, event);
  } catch {
    return (await caches.match(OFFLINE_URL)) || Response.error();
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(PAGES_CACHE)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: 'reload' })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  const keep = new Set([STATIC_CACHE, RUNTIME_CACHE, PAGES_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => !keep.has(n)).map((n) => caches.delete(n))))
      .then(() => self.registration.navigationPreload?.enable())
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const strategy = strategyFor(event.request);
  if (strategy === 'network-only') return;
  if (strategy === 'cache-first') event.respondWith(cacheFirst(event.request));
  else if (strategy === 'stale-while-revalidate') event.respondWith(staleWhileRevalidate(event.request, event));
  else if (strategy === 'network-first') event.respondWith(networkFirst(event.request, event));
  else if (strategy === 'network-only-offline') event.respondWith(networkOnlyOffline(event.request, event));
});

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: 'Obavještenje', body: event.data ? event.data.text() : '' };
  }
  if (self.navigator && 'setAppBadge' in self.navigator) {
    self.navigator.setAppBadge(typeof data.badgeCount === 'number' ? data.badgeCount : undefined).catch(() => {});
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'Obavještenje', {
      body: data.body || '',
      tag: data.tag,
      icon: data.icon,
      badge: data.badge,
      data: { url: data.url || '/' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (self.navigator && 'clearAppBadge' in self.navigator) self.navigator.clearAppBadge().catch(() => {});
  const target = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => c.url === target) || list.find((c) => new URL(c.url).pathname.startsWith('/admin'));
      if (open) {
        return open.focus().then((c) => (c && c.url !== target && 'navigate' in c ? c.navigate(target) : c));
      }
      return self.clients.openWindow(target);
    }),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.__sw = { strategyFor, VERSION };
