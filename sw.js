// Karne servis çalışanı: uygulama kabuğu önbellekte, veri ağdan (yoksa son kayıtlı veri)
const KABUK = 'karne-kabuk-v17';
const DOSYALAR = ['./', 'index.html', 'iletisim.js', 'sogutucu.js', 'vade.js', 'sozler.js', 'zxing.min.js', 'manifest.json', 'ikon-192.png', 'ikon-512.png', 'ikon-180.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(KABUK).then(c => c.addAll(DOSYALAR))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('karne-kabuk') && k !== KABUK).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/d/')) return; // veri dosyalarını sayfa kendisi yönetir
  // kabuk: önce ağ (güncel sürüm), olmazsa önbellek
  e.respondWith(fetch(e.request).then(r => {
    const k = r.clone(); caches.open(KABUK).then(c => c.put(e.request, k)); return r;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
