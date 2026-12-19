const CACHE='cleantes-shell-v2';
const ASSETS=['./','./index.html','./style.css','./core.js','./app.js','./icon.svg','./icon-192.png','./icon-512.png','./manifest.json'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('cleantes-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url), base=self.registration.scope;
 if(e.request.method!=='GET'||!u.href.startsWith(base))return;
 if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.open(CACHE).then(c=>c.match('./index.html'))));return;}
 if(ASSETS.some(x=>new URL(x,base).href===u.href))e.respondWith(caches.open(CACHE).then(c=>c.match(e.request).then(hit=>hit||fetch(e.request))));
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>cs.find(c=>c.url.startsWith(self.registration.scope))?.focus()||self.clients.openWindow(self.registration.scope)));});
