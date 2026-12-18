const MANIFEST = '__PRECACHE_MANIFEST__';
const PREFIX = 'yph-site-';
const SCOPE = new URL(self.registration.scope);
const CACHE = `${PREFIX}${typeof MANIFEST === 'object' ? MANIFEST.version : 'dev'}`;
const FILES = typeof MANIFEST === 'object' ? MANIFEST.files : [];

function urlOf(file) {
  return new URL(file, SCOPE).href;
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const missing = [];
    for (const file of FILES) {
      if (!(await cache.match(urlOf(file)))) missing.push(file);
    }
    for (const file of missing) {
      const response = await fetch(urlOf(file), { cache: 'reload' });
      if (response.ok) await cache.put(urlOf(file), response);
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

function cacheKey(request) {
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  if (url.pathname.endsWith('/')) url.pathname += 'index.html';
  return url.href;
}

async function partial(response, range) {
  const blob = await response.blob();
  const match = /bytes=(\d*)-(\d*)/.exec(range);
  const size = blob.size;
  let start = match && match[1] ? Number(match[1]) : 0;
  let end = match && match[2] ? Number(match[2]) : size - 1;
  if (match && !match[1] && match[2]) {
    start = Math.max(0, size - Number(match[2]));
    end = size - 1;
  }
  end = Math.min(end, size - 1);
  if (start > end || start >= size) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  }
  return new Response(blob.slice(start, end + 1), {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

async function respond(request) {
  const cache = await caches.open(CACHE);
  const key = cacheKey(request);
  const cached = (await cache.match(key)) || (await caches.match(key));
  if (cached) {
    const range = request.headers.get('range');
    return range ? partial(cached, range) : cached;
  }
  try {
    return await fetch(request);
  } catch (error) {
    if (request.mode === 'navigate') {
      const shell = await caches.match(urlOf('index.html'));
      if (shell) return shell;
    }
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  event.respondWith(respond(request));
});
