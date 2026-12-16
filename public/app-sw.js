const CACHE = 'ic-app-shell-v2';
self.addEventListener('install', event => { event.waitUntil(caches.open(CACHE).then(cache => cache.add('/app/hors-connexion.html'))); });
self.addEventListener('activate', event => { event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('ic-app-shell-') && key !== CACHE).map(key => caches.delete(key))))); });
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || event.request.mode !== 'navigate' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(event.request).catch(async () => (await caches.match('/app/hors-connexion.html')) || Response.error()));
});
 // Notifications : seuls les messages explicites de la rédaction sont affichés.
self.addEventListener('push', event => {
  event.waitUntil((async () => {
    let payload;
    try { payload = event.data?.json(); } catch { return; }
    if (!payload || !['audience','requisitions','verdict'].includes(payload.type) || typeof payload.title !== 'string' || typeof payload.url !== 'string') return;
    let url;
    try { url = new URL(payload.url, self.location.origin); } catch { return; }
    if (url.origin !== self.location.origin || !['https:','http:'].includes(url.protocol)) return;
    const title = payload.title.trim().slice(0,120);
    if (!title) return;
    const body = typeof payload.body === 'string' ? payload.body.slice(0,220) : '';
    await self.registration.showNotification(title, { body, icon:'/app/icon-192.png', data:{url:url.href}, tag:typeof payload.id==='string' ? payload.id.slice(0,120) : url.pathname });
  })());
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const url = new URL(event.notification.data?.url || '/app/', self.location.origin);
    if (url.origin !== self.location.origin) return;
    const windows = await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const exact = windows.find(client => client.url === url.href);
    if (exact) return exact.focus();
    return self.clients.openWindow(url.href);
  })());
});
