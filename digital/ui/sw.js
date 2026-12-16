const V='aos-v041';const FILES=['./','index.html','app.js','engine.js','view3d.bundle.js','data.js','manifest.json','img/cover0.webp','img/cover1.webp','img/cover2.webp','img/cover3.webp'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(x=>{if(x.ok&&/\/models\//.test(e.request.url)){const c=x.clone();caches.open(V).then(k=>k.put(e.request,c));}return x;})));});
