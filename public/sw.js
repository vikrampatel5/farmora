/*
 * FARMORA service worker: lets the storefront open on a slow or dropped
 * connection and makes it installable.
 *
 * - Page loads: network first, falling back to the last saved app shell.
 * - /assets/* (hashed build files): cache first; they never change.
 * - Product photos and fonts: shown from cache, refreshed in the background.
 * - Anything else, including API calls, is never cached here.
 *
 * To switch it off in an emergency, deploy a sw.js that only unregisters itself
 * (see README "Rolling back").
 */
const VERSION = 'v1';
const SHELL = `farmora-shell-${VERSION}`;
const ASSETS = `farmora-assets-${VERSION}`;
const MEDIA = `farmora-media-${VERSION}`;
const MEDIA_LIMIT = 80;
const MEDIA_HOSTS = ['images.unsplash.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((c) => c.addAll(['/', '/site.webmanifest', '/favicon.svg', '/icon-192.png']))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  const keep = new Set([SHELL, ASSETS, MEDIA]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith('farmora-') && !keep.has(k)).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((k) => cache.delete(k)));
}

async function networkFirstPage(request) {
  const cache = await caches.open(SHELL);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put('/', response.clone());
    return response;
  } catch {
    return (await cache.match('/')) || Response.error();
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  const refresh = fetch(request)
    .then((response) => {
      if (response.ok || response.type === 'opaque') {
        cache.put(request, response.clone()).then(() => trim(cacheName, MEDIA_LIMIT));
      }
      return response;
    })
    .catch(() => hit || Response.error());
  return hit || refresh;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;

  if (request.mode === 'navigate' && sameOrigin) {
    event.respondWith(networkFirstPage(request));
  } else if (sameOrigin && url.pathname.startsWith('/assets/')) {
    event.respondWith(cacheFirst(request, ASSETS));
  } else if (sameOrigin && /\.(png|svg|jpg|jpeg|webp|woff2?)$/.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(request, MEDIA));
  } else if (MEDIA_HOSTS.includes(url.hostname)) {
    event.respondWith(staleWhileRevalidate(request, MEDIA));
  }
});
