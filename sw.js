// SK PDF Editor 2.0 - offline cache. Change VERSION on every release so installed apps refresh.
const VERSION = 'skpdf-v2.0.0';
const CORE = ['./', './index.html', './manifest.json', './icon.png', './icon-48.png', './icon-192.png', './icon-512.png',
  './lib/pdfjs.js', './lib/pdfjs-worker.js', './lib/pdf-lib.js', './lib/jszip.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const url = new URL(r.url);
  if (url.pathname.includes('/downloads/') || url.pathname.endsWith('update.json')) return; // never cache installers
  const isPage = r.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html') || url.pathname.endsWith('manifest.json');
  if (isPage) {
    // Network first: new versions appear as soon as the app opens online.
    e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match('./index.html'))));
    return;
  }
  // Everything else: cache first, then network (and remember it for offline use).
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {
    if (res.ok && (url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/.test(url.host))) {
      const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp));
    }
    return res;
  })));
});
