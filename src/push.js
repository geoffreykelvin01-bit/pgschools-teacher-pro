/* Web Push without payload (VAPID). Used by the morning reminder. */
export const b64u=u8=>{let s='';for(const b of u8)s+=String.fromCharCode(b);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
export const unb64u=s=>{s=String(s).replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const bin=atob(s),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u};
export async function makeKeys(){const k=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
 const pub=new Uint8Array(await crypto.subtle.exportKey('raw',k.publicKey)),jwk=await crypto.subtle.exportKey('jwk',k.privateKey);return {public:b64u(pub),private:jwk.d}}
export async function vapidHeader(endpoint,pub,priv,subject){
 const u8=unb64u(pub),jwk={kty:'EC',crv:'P-256',x:b64u(u8.slice(1,33)),y:b64u(u8.slice(33,65)),d:priv,ext:true};
 const key=await crypto.subtle.importKey('jwk',jwk,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
 const enc=new TextEncoder(),h=b64u(enc.encode(JSON.stringify({typ:'JWT',alg:'ES256'}))),p=b64u(enc.encode(JSON.stringify({aud:new URL(endpoint).origin,exp:Math.floor(Date.now()/1000)+12*3600,sub:subject})));
 const sig=new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,enc.encode(h+'.'+p)));
 return `vapid t=${h}.${p}.${b64u(sig)}, k=${pub}`}
export async function sendTickle(endpoint,env){
 const auth=await vapidHeader(endpoint,env.VAPID_PUBLIC,env.VAPID_PRIVATE,'mailto:'+(String(env.ADMIN_EMAILS||'admin@example.com').split(/[\s,;]+/)[0]||'admin@example.com'));
 return fetch(endpoint,{method:'POST',headers:{Authorization:auth,TTL:'7200',Urgency:'normal','Content-Length':'0'}})}
