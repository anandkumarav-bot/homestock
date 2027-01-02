/* Service worker: makes the app open offline. HTML and the manifest are network-first (so a new version shows up as soon as you are online),
   everything else is cache-first. Bump VERSION to force an update.
   Only this app's own caches (core-hs-*) are ever deleted: other apps on the same github.io address keep theirs. */
const VERSION='hs-1.10.1',CORE='core-'+VERSION,FONTS='fonts-v1';
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CORE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('core-hs-')&&k!==CORE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.searchParams.has('chk'))return; /* update check: always go to the network */
  if(u.origin===location.origin){
    if(u.pathname.endsWith('/manifest.webmanifest')){ /* network-first, so a new app name reaches the phone */
      e.respondWith(fetch(r).then(x=>{if(x.ok){const c=x.clone();caches.open(CORE).then(k=>k.put(r,c))}return x}).catch(()=>caches.match(r)));
      return;
    }
    if(r.mode==='navigate'){
      const idx=u.pathname.endsWith('/')||u.pathname.endsWith('/index.html');
      e.respondWith(fetch(r).then(x=>{if(idx&&x.ok){const c=x.clone();caches.open(CORE).then(k=>k.put('./index.html',c))}return x}).catch(()=>caches.match('./index.html')));
      return;
    }
    e.respondWith(caches.match(r).then(h=>h||fetch(r).then(x=>{if(x.ok){const c=x.clone();caches.open(CORE).then(k=>k.put(r,c))}return x})));
    return;
  }
  if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'){
    e.respondWith(caches.open(FONTS).then(c=>c.match(r).then(h=>{const n=fetch(r).then(x=>{if(x.ok||x.type==='opaque')c.put(r,x.clone());return x}).catch(()=>h);return h||n})));
  }
});
