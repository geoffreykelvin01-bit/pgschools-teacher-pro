/* On-device storage (IndexedDB). Lesson plans and class settings live on the teacher's phone, not on the server. */
(()=>{
const root=window;let dbp=null;const mem={tracks:{},lessons:{},kv:{}};
function open(){if(dbp)return dbp;dbp=new Promise((res,rej)=>{try{const r=indexedDB.open('pgtp-device',1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('tracks');const l=d.createObjectStore('lessons');l.createIndex('track','track');d.createObjectStore('kv')};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}}).catch(()=>null);return dbp}
const tx=async(store,mode,fn)=>{const d=await open();if(!d)return fn(null);return new Promise((res,rej)=>{const t=d.transaction(store,mode),s=t.objectStore(store);let out;const r=fn(s);if(r&&r.onsuccess!==undefined){r.onsuccess=()=>{out=r.result}}t.oncomplete=()=>res(out);t.onerror=()=>rej(t.error)})};
const tkey=(c,s)=>String(c).trim().toLowerCase()+'|'+String(s).trim().toLowerCase();
const S={
 tkey,
 async getTrack(c,s){const k=tkey(c,s);const d=await open();if(!d)return mem.tracks[k]||null;return tx('tracks','readonly',st=>st.get(k)).then(v=>v||null)},
 async putTrack(t){const k=tkey(t.class_name,t.subject);t.updated=Date.now();const d=await open();if(!d){mem.tracks[k]=t;return t}await tx('tracks','readwrite',st=>st.put(t,k));return t},
 async allTracks(){const d=await open();if(!d)return Object.values(mem.tracks);return new Promise(res=>{const o=[],t=d.transaction('tracks').objectStore('tracks').openCursor();t.onsuccess=()=>{const c=t.result;if(c){o.push(c.value);c.continue()}else res(o.sort((a,b)=>(b.updated||0)-(a.updated||0)))};t.onerror=()=>res(o)})},
 async delTrack(c,s){const k=tkey(c,s);await S.clearLessons(c,s);const d=await open();if(!d){delete mem.tracks[k];return}await tx('tracks','readwrite',st=>st.delete(k))},
 async getLesson(c,s,date){const k=tkey(c,s)+'|'+date;const d=await open();if(!d)return mem.lessons[k]||null;return tx('lessons','readonly',st=>st.get(k)).then(v=>v||null)},
 async putLesson(c,s,l){const t=tkey(c,s),k=t+'|'+l.date;l.track=t;const d=await open();if(!d){mem.lessons[k]=l;return}await tx('lessons','readwrite',st=>st.put(l,k))},
 async delLesson(c,s,date){const k=tkey(c,s)+'|'+date;const d=await open();if(!d){delete mem.lessons[k];return}await tx('lessons','readwrite',st=>st.delete(k))},
 async putMany(c,s,list){const t=tkey(c,s),d=await open();if(!d){list.forEach(l=>{l.track=t;mem.lessons[t+'|'+l.date]=l});return}await new Promise((res,rej)=>{const x=d.transaction('lessons','readwrite'),st=x.objectStore('lessons');list.forEach(l=>{l.track=t;st.put(l,t+'|'+l.date)});x.oncomplete=res;x.onerror=()=>rej(x.error)})},
 async lessons(c,s){const t=tkey(c,s),d=await open();if(!d)return Object.values(mem.lessons).filter(l=>l.track===t).sort((a,b)=>a.date<b.date?-1:1);return new Promise(res=>{const q=d.transaction('lessons').objectStore('lessons').index('track').getAll(t);q.onsuccess=()=>res((q.result||[]).sort((a,b)=>a.date<b.date?-1:1));q.onerror=()=>res([])})},
 async lessonsBetween(from,to){const d=await open();const all=d?await new Promise(res=>{const q=d.transaction('lessons').objectStore('lessons').getAll();q.onsuccess=()=>res(q.result||[]);q.onerror=()=>res([])}):Object.values(mem.lessons);return all.filter(l=>l.date>=from&&l.date<=to)},
 async clearLessons(c,s){const t=tkey(c,s),d=await open();if(!d){Object.keys(mem.lessons).forEach(k=>{if(mem.lessons[k].track===t)delete mem.lessons[k]});return}await new Promise(res=>{const x=d.transaction('lessons','readwrite'),st=x.objectStore('lessons'),q=st.index('track').openCursor(t);q.onsuccess=()=>{const c=q.result;if(c){c.delete();c.continue()}};x.oncomplete=res;x.onerror=res})},
 async kvGet(k){const d=await open();if(!d)return mem.kv[k];return tx('kv','readonly',st=>st.get(k))},
 async kvSet(k,v){const d=await open();if(!d){mem.kv[k]=v;return}return tx('kv','readwrite',st=>st.put(v,k))},
 async kvDel(k){const d=await open();if(!d){delete mem.kv[k];return}return tx('kv','readwrite',st=>st.delete(k))},
 async usage(){const t=await S.allTracks();let n=0,bytes=0;for(const x of t){const ls=await S.lessons(x.class_name,x.subject);n+=ls.length;bytes+=JSON.stringify(ls).length+JSON.stringify(x).length}return {classes:t.length,lessons:n,bytes}},
 async exportAll(){const t=await S.allTracks(),out={app:'pgschools-teacher-pro',version:1,saved:new Date().toISOString(),tracks:[]};for(const x of t)out.tracks.push({track:x,lessons:await S.lessons(x.class_name,x.subject)});return out},
 async importAll(o){if(!o||o.app!=='pgschools-teacher-pro'||!Array.isArray(o.tracks))throw new Error('This is not a Teacher Pro backup file.');let n=0;for(const e of o.tracks){await S.putTrack(e.track);await S.putMany(e.track.class_name,e.track.subject,e.lessons||[]);n+=(e.lessons||[]).length}return n},
 async wipe(){const d=await open();if(!d){mem.tracks={};mem.lessons={};mem.kv={};return}await Promise.all(['tracks','lessons','kv'].map(s=>tx(s,'readwrite',st=>st.clear())))}
};
root.PGStore=S;
})();
