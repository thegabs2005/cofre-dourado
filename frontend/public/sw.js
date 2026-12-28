// Rede primeiro; o cache só serve a interface quando não há conexão. A API nunca é cacheada.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open('cofre-v1').then(c => c.put(e.request, copy)); return r })
    .catch(() => caches.match(e.request)))
})
