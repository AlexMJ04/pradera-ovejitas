const CACHE_NAME = 'pradera-ovejitas-v25';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './lib/three.module.js',
  './src/main.js',
  './src/meshHelpers.js',
  './src/models.js',
  './src/worlds.js',
  './src/ui.js',
  './src/minigames.js',
  './src/mpConfig.js',
  './src/multiplayer.js',
];

const AUDIO_ASSETS = [
  './audio/bgm_casa.mp3',
  './audio/bgm_casa_noche.mp3',
  './audio/bgm_ovejas_dormir.mp3',
  './audio/bgm_principal.mp3',
  './audio/bgm_principal_noche.mp3',
  './audio/bgm_nye_map.mp3',
  './audio/bgm_nye_special.mp3',
  './audio/sfx_chick.wav',
  './audio/sfx_cow.wav',
  './audio/sfx_goat.wav',
  './audio/sfx_hen.wav',
  './audio/sfx_horse.wav',
  './audio/sfx_pig.wav',
  './audio/sfx_sheep.wav',
  './audio/song_craving.mp3',
  './audio/song_trees.mp3',
  './audio/song_zelda_lullaby.mp3',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(CORE_ASSETS);
    // Cache audio files gracefully so a slow connection never blocks install
    await Promise.allSettled(
      AUDIO_ASSETS.map(async (url) => {
        try {
          const res = await fetch(url);
          if (res && res.ok) await cache.put(url, res);
        } catch (_) {}
      })
    );
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

// Helper: respond cleanly to iOS Safari HTTP Range requests from cached audio
async function serveRangeResponse(request, cachedResponse) {
  const rangeHeader = request.headers.get('range');
  if (!rangeHeader) return cachedResponse;

  const buf = await cachedResponse.arrayBuffer();
  const total = buf.byteLength;
  const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
  if (!match) return cachedResponse;

  const start = Number(match[1]);
  const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
  if (start >= total || start > end) {
    return new Response(null, {
      status: 416,
      headers: { 'Content-Range': `bytes */${total}` }
    });
  }

  const chunk = buf.slice(start, end + 1);
  const contentType = cachedResponse.headers.get('content-type') || 'application/octet-stream';
  return new Response(chunk, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': contentType,
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Content-Length': String(chunk.byteLength),
      'Accept-Ranges': 'bytes',
    }
  });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const pathname = url.pathname;
  const isStaticAsset = pathname.includes('/audio/') || pathname.includes('/lib/') || pathname.endsWith('.png');

  if (isStaticAsset) {
    // Cache-first for Three.js, audio & icons (with Range support for iOS Safari)
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(req, { ignoreSearch: true });
      if (cached) {
        return req.headers.has('range') ? serveRangeResponse(req, cached) : cached;
      }
      try {
        const net = await fetch(req);
        if (net && net.status === 200) {
          cache.put(req, net.clone());
        }
        return net;
      } catch (_) {
        return new Response('', { status: 503 });
      }
    })());
    return;
  }

  // Network-first with Cache fallback for HTML & src/*.js so updates arrive when online
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const net = await fetch(req);
      if (net && net.status === 200) {
        // Store under clean URL without query string for reliable offline matching
        const cleanUrl = url.origin + url.pathname;
        cache.put(cleanUrl, net.clone());
      }
      return net;
    } catch (_) {
      const cached = await cache.match(req, { ignoreSearch: true });
      if (cached) return cached;
      if (req.mode === 'navigate') {
        const fallback = await cache.match('./index.html', { ignoreSearch: true });
        if (fallback) return fallback;
      }
      return new Response('Sin conexión', { status: 503 });
    }
  })());
});
