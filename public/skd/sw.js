/* Arsir: jaringan dulu, simpanan kalau offline. API tidak pernah disimpan. */
const C = 'arsir-6';
const ISI = ['/skd/', ...['app.css', 'app.js', 'inti.js', 'soal.js', 'gen.js', 'impor.js', 'sesi.js', 'font.woff2', 'ikon.svg'].map(f => '/skd/' + f)].map(p => location.origin + p);
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(ISI))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith('/skd/')) return;
  const kunci = u.origin + (e.request.mode === 'navigate' ? '/skd/' : u.pathname);
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const s = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(kunci, s))); } return r; }).catch(async x => (await caches.match(kunci)) || Promise.reject(x)));
});
