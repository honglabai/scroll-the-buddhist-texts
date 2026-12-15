const BUILD_HASH = '__PRECACHE_BUILD_HASH__';
const SHELL_CACHE = `maeumgongdeok-shell-v10-${BUILD_HASH}`;
const AUDIO_CACHE = 'maeumgongdeok-audio-v1';
const MAX_AUDIO_CACHE_ENTRIES = 60;

// Populated at build time by scripts/prepare-web-pwa.ts with Expo hashed JS/CSS/font/image bundles.
// Audio corpus (/audio/) is intentionally excluded here and cached on demand with a bounded quota.
const PRECACHE_ASSETS = /*__PRECACHE_ASSETS__*/ [
  '/',
  '/manifest.webmanifest',
  '/landing-splash.jpg?v=9',
  '/icon-192.png?v=9',
  '/icon-512.png?v=9',
  '/icon-maskable-192.png?v=9',
  '/icon-maskable-512.png?v=9',
  '/apple-touch-icon.png?v=9',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(async (cache) => {
      await Promise.all(
        PRECACHE_ASSETS.map((url) =>
          cache.add(new Request(url, { cache: 'reload' })).catch(() => undefined)
        )
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== SHELL_CACHE && k !== AUDIO_CACHE)
            .map((k) => caches.delete(k))
        )
      )
  );
  self.clients.claim();
});

async function trimAudioCache(cache) {
  const keys = await cache.keys();
  if (keys.length <= MAX_AUDIO_CACHE_ENTRIES) return;
  const excess = keys.length - MAX_AUDIO_CACHE_ENTRIES;
  for (let i = 0; i < excess; i += 1) {
    await cache.delete(keys[i]);
  }
}

async function buildRangeResponse(fullResponse, rangeHeader) {
  const buffer = await fullResponse.arrayBuffer();
  const total = buffer.byteLength;
  const match = /bytes=(\d*)-(\d*)/i.exec(rangeHeader);
  if (!match) {
    return new Response(buffer, {
      status: 200,
      headers: {
        'Content-Type': fullResponse.headers.get('Content-Type') || 'audio/mpeg',
        'Content-Length': String(total),
        'Accept-Ranges': 'bytes',
      },
    });
  }

  let start = match[1] ? Number.parseInt(match[1], 10) : 0;
  let end = match[2] ? Number.parseInt(match[2], 10) : total - 1;
  if (Number.isNaN(start)) start = 0;
  if (Number.isNaN(end) || end >= total) end = total - 1;
  if (start > end || start >= total) {
    return new Response(null, {
      status: 416,
      headers: { 'Content-Range': `bytes */${total}` },
    });
  }

  const chunk = buffer.slice(start, end + 1);
  return new Response(chunk, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': fullResponse.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Content-Length': String(chunk.byteLength),
      'Accept-Ranges': 'bytes',
    },
  });
}

async function handleAudioRequest(request) {
  const rangeHeader = request.headers.get('range');
  const cacheKey = new Request(request.url, { method: 'GET' });
  const audioCache = await caches.open(AUDIO_CACHE);
  const cachedFull = await audioCache.match(cacheKey);

  if (cachedFull) {
    return rangeHeader ? buildRangeResponse(cachedFull, rangeHeader) : cachedFull;
  }

  try {
    const networkResponse = await fetch(request);
    // Only cache complete 200 OK responses (Cache API rejects 206 Partial Content)
    if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
      const clone = networkResponse.clone();
      audioCache
        .put(cacheKey, clone)
        .then(() => trimAudioCache(audioCache))
        .catch(() => {});
    }
    return networkResponse;
  } catch {
    return new Response('', { status: 503, statusText: 'Audio Unavailable Offline' });
  }
}

function isNavigationRequest(request) {
  if (request.mode === 'navigate') return true;
  const accept = request.headers.get('accept') || '';
  return accept.includes('text/html');
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // 1. Audio requests: bounded on-demand cache + Range / 206 slicing support
  if (url.pathname.startsWith('/audio/')) {
    event.respondWith(handleAudioRequest(request));
    return;
  }

  // 2. Navigation requests: network-first, falling back to cached shell HTML
  if (isNavigationRequest(request)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches
              .open(SHELL_CACHE)
              .then((cache) => cache.put(request, clone))
              .catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(SHELL_CACHE);
          return (
            (await cache.match(request)) ||
            (await cache.match('/index.html')) ||
            (await cache.match('/')) ||
            new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } })
          );
        })
    );
    return;
  }

  // 3. Immutable hashed Expo bundles & static shell assets: cache-first, NEVER fall back to HTML
  if (url.pathname.startsWith('/_expo/static/') || url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.open(SHELL_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response && response.status === 200 && response.type === 'basic') {
            cache.put(request, response.clone()).catch(() => {});
          }
          return response;
        } catch {
          return new Response('', { status: 503, statusText: 'Asset Unavailable Offline' });
        }
      })
    );
    return;
  }

  // 4. Other same-origin non-navigation requests (JSON, icons, manifests): network-first, cache fallback without HTML
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const clone = response.clone();
          caches
            .open(SHELL_CACHE)
            .then((cache) => cache.put(request, clone))
            .catch(() => {});
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request, { ignoreSearch: true });
        return cached || new Response('', { status: 503, statusText: 'Offline' });
      })
  );
});
