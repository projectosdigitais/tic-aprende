const CACHE_NOME = 'tic-aprende-v3';
const SHELL_BASICO = [
  '/',
  '/manifest.json',
  '/logo-ticaprende.png',
  '/favicon.png',
  '/icons/icon-192.png',
  '/admin.png',
  '/icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NOME)
      .then((cache) => cache.addAll(SHELL_BASICO).catch(() => undefined))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((chaves) =>
        Promise.all(chaves.filter((k) => k !== CACHE_NOME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Nunca guarda chamadas externas (Workers, Firebase, Google) na cache do Service Worker
  if (url.origin !== self.location.origin) return;

  // Navegação HTML: rede primeiro, com fallback em cache se estiver offline
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copia = res.clone();
            caches.open(CACHE_NOME).then((c) => c.put(req, copia)).catch(() => undefined);
          }
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('/')))
    );
    return;
  }

  // Recursos estáticos imutáveis (_next/static, ícones, fontes): cache primeiro
  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.woff2')
  ) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copia = res.clone();
              caches.open(CACHE_NOME).then((c) => c.put(req, copia)).catch(() => undefined);
            }
            return res;
          })
      )
    );
  }
});
