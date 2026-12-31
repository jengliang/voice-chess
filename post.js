// Only handle same-scope form navigations. No caching or shared game state.
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', e => {
  const req = e.request
  const root = new URL(self.registration.scope)
  if (req.method !== 'POST' || req.mode !== 'navigate' ||
      req.url !== new URL('position', root).href) return
  e.respondWith((async () => {
    const data = await req.formData()
    for (const key of ['fen','moves','last','view','human']) {
      if (data.has(key)) root.searchParams.set(key, data.get(key))
    }
    if (!root.searchParams.has('fen') && !root.searchParams.has('moves'))
      return new Response('Supply fen or moves', {status:400})
    return Response.redirect(root.href, 303)
  })())
})
