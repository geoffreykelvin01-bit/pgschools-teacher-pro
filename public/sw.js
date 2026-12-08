const CACHE='pg-teacher-pro-v6',API='pg-teacher-pro-api';
const CORE=['/','/styles.css','/app.js','/docx.js','/render.js','/scheme.js','/termplan.js','/quick.js','/more.js','/theme.js','/manifest.webmanifest','/assets/teacher-pro-logo.png'];
const OFFLINE_API=/^\/api\/(quick\/(lessons|record|tracks|day)|library\/extra|settings|assessments|auth\/me|profile)/;
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE&&k!==API).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 if(u.pathname.startsWith('/api/')){if(!OFFLINE_API.test(u.pathname))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(API).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{cacheName:API}).then(h=>h||new Response(JSON.stringify({error:'You are offline.'}),{status:503,headers:{'content-type':'application/json'}}))));return}
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request).then(h=>h||caches.match('/'))));
});
