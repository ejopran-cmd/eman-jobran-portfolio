const CACHE='ej-mobile-concepts-v1';
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(['./','governance.html','analytics.html','product.html','automation.html','governance-192.png','analytics-192.png','product-192.png','automation-192.png'])).catch(()=>{}));self.skipWaiting()});
self.addEventListener('activate',event=>{event.waitUntil(self.clients.claim())});
self.addEventListener('fetch',event=>{const req=event.request;if(req.method!=='GET')return;event.respondWith(fetch(req).then(resp=>{if(resp.ok&&new URL(req.url).origin===self.location.origin){const copy=resp.clone();caches.open(CACHE).then(c=>c.put(req,copy)).catch(()=>{})}return resp}).catch(()=>caches.match(req)))});
