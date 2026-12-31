/* Lets phones install La Cadie Sports as an app. It does not cache anything: data always comes live from the server. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).pathname.indexOf('/api/') >= 0) return;
  e.respondWith(fetch(e.request));
});
