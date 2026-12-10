const CACHE='range-buddy-v78';
const FILES=['./','./index.html','./styles.css','./app.js','./standalone-timer.js','./standalone-timer.legacy.js','./stage-timer.js','./timer-styles.css','./par-time.js','./stage-par.js','./stages.json','./resources/DryFire Training Program.pdf','./manifest.webmanifest','./drill-library.css','./drill-library.js','./drills.js','./icons/icon-192.svg','./icons/icon-512.svg','./assets/topo-pattern.svg'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)));
  self.skipWaiting();
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))));
  self.clients.claim();
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.origin!==self.location.origin){
    if(!['fonts.googleapis.com','fonts.gstatic.com'].includes(url.hostname))return;
    e.respondWith(caches.open(CACHE).then(async cache=>{
      const cached=await cache.match(e.request);
      if(cached)return cached;
      try{
        const response=await fetch(e.request);
        if(response.ok||response.type==='opaque')cache.put(e.request,response.clone()).catch(()=>{});
        return response;
      }catch(error){
        return cached||Response.error();
      }
    }));
    return;
  }
  e.respondWith(fetch(e.request,{cache:'no-store'}).then(response=>{
    if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(e.request,copy));}
    return response;
  }).catch(()=>caches.match(e.request).then(cached=>cached||caches.match('./index.html'))));
});
