const CACHE = 'meu-mac-86062edf3a';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const HOME = new URL('./', self.registration.scope).href;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('meu-mac-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Atualiza a página em segundo plano e avisa só se o conteúdo mudou.
async function refresh(oldText, clientId) {
  const res = await fetch(HOME, { cache: 'no-cache' });
  if (!res.ok || res.redirected) return;
  const copy = res.clone();
  if ((await res.text()) === (await oldText)) return;
  await (await caches.open(CACHE)).put(HOME, copy);
  const client = clientId && await self.clients.get(clientId);
  if (client) client.postMessage('nova-versao');
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    const hit = caches.match(HOME);
    const text = hit.then((r) => r && r.clone().text());
    e.respondWith(text.then(() => hit).then((r) => r || fetch(req)));
    e.waitUntil(text.then((t) => t && refresh(t, e.resultingClientId)).catch(() => {}));
    return;
  }
  e.respondWith(caches.match(req).then((r) => r || fetch(req)));
});
