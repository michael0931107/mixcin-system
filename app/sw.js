// MIXCIN App 測試版 service worker：只快取 App 外殼，資料一律走網路
const SHELL = 'mixcin-app-v1';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // Google 登入、Apps Script、Firebase 都不經過這裡
  if (req.mode === 'navigate') {
    // 先拿最新版，沒網路才用快取
    e.respondWith(fetch(req).then(r => {
      const copy = r.clone(); caches.open(SHELL).then(c => c.put('./index.html', copy)); return r;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  if (url.pathname.indexOf('/app/') >= 0) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
  }
});
