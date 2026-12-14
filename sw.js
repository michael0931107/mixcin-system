// MIXCIN App 測試版 service worker：只快取 App 外殼，資料一律走網路
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js', 'https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
firebase.initializeApp({ apiKey: 'AIzaSyCpsZG8X_Q7cnr5sXZuVIAwaV8Q2yeiGOA', authDomain: 'mixcin-rep.firebaseapp.com', projectId: 'mixcin-rep', storageBucket: 'mixcin-rep.firebasestorage.app', messagingSenderId: '843065326334', appId: '1:843065326334:web:aa14ebf70ca13bb49a83af' });
firebase.messaging();   // 背景通知由 Firebase 自動顯示，點了會打開通知裡的連結
const SHELL = 'mixcin-app-v4';
// App 開著時由頁面自己跳的通知：點了打開對應頁面
self.addEventListener('notificationclick', e => {
  const link = e.notification.data && e.notification.data.mxLink;
  if (!link) return;
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    const w = ws.find(c => c.url.indexOf(self.registration.scope) === 0);
    return w ? w.focus().then(c => c.navigate(link)) : clients.openWindow(link);
  }));
});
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
  const base = new URL('./', self.registration.scope).pathname;
  const rel = url.pathname.slice(base.length);
  if (url.pathname.indexOf(base) !== 0 || rel.indexOf('/') >= 0) return;   // 子資料夾（app/、admin/…）不處理
  if (req.mode === 'navigate' && (rel === '' || rel === 'index.html')) {
    // 先拿最新版，沒網路才用快取
    e.respondWith(fetch(req).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(SHELL).then(c => c.put('./index.html', copy)); }
      return r;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  if (FILES.indexOf('./' + rel) > 0) e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
