/* Sermons app service worker.
   1. Shows preaching reminders (Web Push).
   2. Keeps a copy of the app's own files so the Home Screen app opens with no internet.
      Pages and app files always come from the network first; the saved copy is used only
      when the network fails, so new versions load exactly as before. version.json and this
      file are never cached. Your sermons themselves are saved by the app (IndexedDB), not here. */
const SHELL = 'sermons-shell-v1';
const SCOPE = new URL(self.registration.scope);
const OUTSIDE = /^https:\/\/(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;
const PRECACHE = ['./', 'app.js', 'config.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'];

// keep one copy per file: drop older copies with the same path (other ?v= values) first
async function keep(cache, key, res) {
  const u = new URL(key.url || key);
  if (u.origin === SCOPE.origin) {
    for (const k of await cache.keys()) {
      const ku = new URL(k.url);
      if (ku.origin === u.origin && ku.pathname === u.pathname && ku.href !== u.href) await cache.delete(k);
    }
  }
  await cache.put(key, res);
}
const okToKeep = res => res && !res.redirected && (res.ok || res.type === 'opaque');

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(SHELL).then(c => Promise.all(PRECACHE.map(p => {
    const url = new URL(p, SCOPE).href;
    return fetch(url, { cache: 'reload' }).then(r => okToKeep(r) ? keep(c, url, r) : 0).catch(() => {});
  }))));
});
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('sermons-') && k !== SHELL) await caches.delete(k);
  await self.clients.claim();
})()));

function withTimeout(p, ms) {
  return new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout')), ms); p.then(v => { clearTimeout(t); res(v) }, e => { clearTimeout(t); rej(e) }); });
}
async function networkFirst(req, nav) {
  const cache = await caches.open(SHELL);
  const key = nav ? SCOPE.href : req.url;
  const net = fetch(req);
  net.then(res => { if (okToKeep(res) && res.type !== 'opaque') return keep(cache, key, res.clone()); }).catch(() => {});
  try {
    return await withTimeout(net, nav ? 8000 : 15000);
  } catch (err) {
    const hit = (await cache.match(key)) || (await cache.match(req, { ignoreSearch: true })) || (nav ? await cache.match(new URL('index.html', SCOPE).href, { ignoreSearch: true }) : null);
    if (hit) return hit;
    return net; // no saved copy: wait for the network as before
  }
}
async function savedFirst(e, req) {
  const cache = await caches.open(SHELL);
  const hit = await cache.match(req);
  const net = fetch(req).then(res => { if (okToKeep(res)) cache.put(req, res.clone()).catch(() => {}); return res; });
  if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
  return net;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === SCOPE.origin) {
    if (!u.pathname.startsWith(SCOPE.pathname)) return;
    if (/\/(version\.json|sw\.js)$/.test(u.pathname)) return; // always straight from the network
    e.respondWith(networkFirst(req, req.mode === 'navigate'));
    return;
  }
  if (OUTSIDE.test(req.url)) e.respondWith(savedFirst(e, req)); // Supabase itself is never cached here
});

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'Sermons', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Sermons', {
    body: d.body || '',
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    tag: d.tag || undefined,
    data: { url: d.url || './' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    for (const w of ws) {
      if ('focus' in w) { w.postMessage({ view: 'up' }); return w.focus(); }
    }
    return self.clients.openWindow(url);
  }));
});
