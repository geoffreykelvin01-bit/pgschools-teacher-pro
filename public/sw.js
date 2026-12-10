const CACHE='pg-teacher-pro-v16',API='pg-teacher-pro-api';
const CORE=['/','/styles.css','/app.js','/docx.js','/pdfout.js','/store.js','/files.js','/schemedoc.js','/kicd.js','/render.js','/scheme.js','/schemeio.js','/lessons.js','/studio.js','/layouts.js','/landing.js','/nav.js','/install.js','/extras.js','/assets/icon-192.png','/ttread.js','/ocr.js','/device.js','/theme.js','/vendor/jspdf.umd.min.js','/vendor/jspdf.plugin.autotable.min.js','/vendor/pgfont.js','/manifest.webmanifest','/assets/teacher-pro-logo.png'];
const OFFLINE_API=/^\/api\/(library\/extra|settings|auth\/me|profile|history)/;
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE&&k!==API).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 if(u.pathname.startsWith('/api/')){if(!OFFLINE_API.test(u.pathname))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(API).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{cacheName:API}).then(h=>h||new Response(JSON.stringify({error:'You are offline.'}),{status:503,headers:{'content-type':'application/json'}}))));return}
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request).then(h=>h||caches.match('/'))));
});

function todayCount(){return new Promise(res=>{try{const r=indexedDB.open('pgtp-device');r.onerror=()=>res(0);r.onsuccess=()=>{try{const d=r.result;if(!d.objectStoreNames.contains('lessons')){res(0);return}const q=d.transaction('lessons').objectStore('lessons').getAll();q.onsuccess=()=>{const n=new Date(),t=n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0');res((q.result||[]).filter(l=>l.date===t&&l.status!=='missed').length)};q.onerror=()=>res(0)}catch{res(0)}}}catch{res(0)}})}
self.addEventListener('push',e=>e.waitUntil((async()=>{const n=await todayCount();return self.registration.showNotification('Good morning from Teacher Pro',{body:n>0?`You have ${n} lesson${n>1?'s':''} planned today. Tap to open your lesson plans.`:'Tap to open your lesson plans for today.',icon:'/assets/teacher-pro-logo.png',badge:'/assets/teacher-pro-logo.png',tag:'morning',data:{url:'/'}})})()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{for(const c of l){if('focus' in c)return c.focus()}return clients.openWindow('/')}))});
