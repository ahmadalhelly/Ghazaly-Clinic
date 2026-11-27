const CACHE = 'ghazaly-shell-v1'
const OFFLINE_PAGE = '/offline.html'
const PRECACHE = [OFFLINE_PAGE, '/icons/icon-192.png', '/images/logo-white.webp', '/images/logo-black.webp']
const MAX_ENTRIES = 200

// Only build output with hashed names and fixed brand images are kept. Pages are never cached:
// they carry the visitor's theme, live clinic data, and staff sessions.
const CACHEABLE = /^\/(_next\/static|icons|images)\//

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_PAGE)))
    return
  }
  if (CACHEABLE.test(url.pathname)) event.respondWith(fromCache(request))
})

async function fromCache(request) {
  const cache = await caches.open(CACHE)
  const hit = await cache.match(request, { ignoreVary: true })
  if (hit) return hit
  const response = await fetch(request)
  if (response.ok && response.type === 'basic') {
    await cache.put(request, response.clone())
    await trim(cache)
  }
  return response
}

async function trim(cache) {
  const keys = await cache.keys()
  const excess = keys.length - MAX_ENTRIES
  for (const key of keys.slice(0, Math.max(excess, 0))) {
    if (!PRECACHE.includes(new URL(key.url).pathname)) await cache.delete(key)
  }
}
