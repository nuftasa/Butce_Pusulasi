// Adım 20: "Önce ağ" stratejisi: güncel dosya alınır, internet yoksa önbellek kullanılır
const ONBELLEK = 'bp-final-1';
self.addEventListener('fetch', e => {
  // Yalnız kendi dosyalarımız; Supabase ve CDN istekleri önbelleğe alınmaz
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then(cevap => {
        if (cevap.ok) { const kopya = cevap.clone(); caches.open(ONBELLEK).then(c => c.put(e.request, kopya)); }
        return cevap;
      })
      .catch(() => caches.match(e.request))
  );
});
