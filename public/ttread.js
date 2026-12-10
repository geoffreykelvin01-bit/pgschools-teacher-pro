/* Reads a teacher's timetable PDF (text PDFs only) into day / time / class / subject lessons. Nothing leaves the phone. */
(()=>{
const root=typeof window!=='undefined'?window:globalThis;
const lev=(a,b)=>{const m=a.length,n=b.length,d=Array.from({length:m+1},(_,i)=>[i,...Array(n).fill(0)]);for(let j=1;j<=n;j++)d[0][j]=j;for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[m][n]};
const FULLD=['monday','tuesday','wednesday','thursday','friday'];
const DAY=t=>{const raw=String(t).trim().toLowerCase().replace(/[^a-z]/g,'');const e=DAY0(t);if(e)return e;if(raw.length>=6){const k=FULLD.findIndex(n=>lev(raw,n)<=2);if(k>=0)return k+1}return 0};
const DAY0=t=>{t=String(t).trim().toLowerCase().replace(/[^a-z]/g,'');return /^mon(day)?$/.test(t)?1:/^tue(s|sday)?$/.test(t)?2:/^wed(nesday)?$/.test(t)?3:/^(thu|thur|thurs|thursday)$/.test(t)?4:/^fri(day)?$/.test(t)?5:0};
const TIME=/(\d{1,2})\s*[:.]\s*(\d{2})/;
const toHHMM=s=>{const m=TIME.exec(s);if(!m)return null;let h=+m[1];const mi=+m[2];if(h>23||mi>59)return null;if(h>=1&&h<7)h+=12;return String(h).padStart(2,'0')+':'+String(mi).padStart(2,'0')};
const PERIOD=/^(p(eriod)?\.?\s*)?\d{1,2}$/i;
const ALIAS=[['Integrated Science',/\b(int(egrated)?\.?\s*sci(ence)?)\b/i],['Science and Technology',/\bsci(ence)?\s*(&|and)\s*tech/i],['Pre-Technical Studies',/\bpre[\s-]*tech/i],['Agriculture and Nutrition',/\bagri(culture)?\s*(&|and)?\s*(nutrition)?\b/i],['Creative Arts and Sports',/\bcreative\s*arts?\s*(&|and)\s*sports?/i],['Creative Arts',/\bcreative\s*arts?\b|\bc\.?\s*arts\b/i],['Social Studies',/\b(social\s*studies|sst|soc\.?\s*st)\b/i],['Mathematics',/\b(mathematics|maths?|mat)\b/i],['English',/\b(english|eng|eng\.)\b/i],['Kiswahili',/\b(kiswahili|kisw|kisw\.|kis|swa)\b/i],['CRE',/\b(cre|c\.r\.e)\b/i],['IRE',/\b(ire|i\.r\.e)\b/i],['Business Studies',/\bbus(iness)?\.?\s*st(udies)?\b|\bbst\b/i],['Computer Studies',/\bcomp(uter)?\.?\s*(st(udies)?)?\b/i],['Home Science',/\bhome\s*sci(ence)?\b/i],['Biology',/\bbio(logy)?\b/i],['Chemistry',/\bchem(istry)?\b/i],['Physics',/\bphy(sics)?\b/i],['Geography',/\bgeo(graphy)?\b/i],['History',/\bhist(ory)?\b|\bhistory\s*(&|and)\s*gov/i],['Science',/\bsci(ence)?\b/i]];
const CLS=[[/\bpp\s*\.?\s*([12])\b/i,m=>'PP '+m[1]],[/\bgr[a-z]{2}e\s*\.?\s*(\d{1,2})\b|\bgr\.?\s*(\d{1,2})\b|\bg\s*(\d{1,2})\b/i,m=>'Grade '+(m[1]||m[2]||m[3])],[/\bform\s*\.?\s*([1-4])\b|\bf\s*([1-4])\b/i,m=>'Form '+(m[1]||m[2])],[/\b(?:std|standard|class)\s*\.?\s*(\d{1,2})\b/i,m=>'Class '+m[1]]];
function classOf(t){for(const [re,f] of CLS){const m=re.exec(t);if(m)return f(m)}const m=/^\s*(\d{1,2})\s*[A-Za-z]?\b/.exec(t);if(m&&+m[1]>=1&&+m[1]<=12)return 'Grade '+m[1];return ''}
const cap=s=>s.replace(/\w\S*/g,w=>w[0].toUpperCase()+w.slice(1).toLowerCase());
function labelOf(t,cls,sub,known){let x=' '+t+' ';for(const [re] of CLS)x=x.replace(new RegExp(re.source,'gi'),' ');for(const [,re] of ALIAS)x=x.replace(new RegExp(re.source,'gi'),' ');for(const k of known||[])x=x.replace(new RegExp(k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi'),' ');
 x=x.replace(TIME,' ').replace(/[()\[\]\/|,;:\-–]+/g,' ').replace(/\b\d+\b/g,' ');const w=x.split(/\s+/).filter(s=>s.length>=2&&!/^(grade|gr|std|class|form|pp)$/i.test(s));return cap(w.join(' ').trim()).slice(0,40)}
const WORDS=['Mathematics','Kiswahili','English','Chemistry','Biology','Geography','Science','History','Physics','Agriculture'];
function fuzzySubject(t,known){const names=[...new Set([...(known||[]).filter(k=>!/\s/.test(k)),...WORDS])];for(const w of String(t).toLowerCase().split(/[^a-z]+/).filter(x=>x.length>=5))for(const n of names){const nl=n.toLowerCase();if(lev(w,nl)<=Math.max(1,Math.floor(nl.length*.22)))return n}return ''}
function subjectOf(t,known){const low=t.toLowerCase();let best='';for(const k of known||[]){const kl=k.toLowerCase();if(low.includes(kl)&&kl.length>best.length)best=k}if(best)return best;for(const [n,re] of ALIAS)if(re.test(t))return (known||[]).find(k=>k.toLowerCase()===n.toLowerCase())||n;return fuzzySubject(t,known)}
const NOISE=/\b(break|lunch|tea|assembly|games|clubs?|prep|remedial|devotion|snack|registration)\b/i;
const nameTokens=n=>String(n||'').toLowerCase().replace(/\b(mr|mrs|ms|miss|dr|madam|sir|tr|teacher|prof)\b\.?/g,' ').split(/[^a-z']+/).filter(w=>w.length>=3);
function teacherGuess(text){const m=/teacher(?:'s)?(?:\s*name)?\s*[:\-]\s*([A-Za-z][A-Za-z.']*(?:\s+[A-Za-z][A-Za-z.']*){0,2})/i.exec(text);return m?m[1].trim():''}
function parse(pages,opt={}){
 const tokens=nameTokens(opt.name),known=opt.subjects||[],out=[],all=[];let teacher='';
 for(const pg of pages){const its=pg.items.map(i=>({...i,cx:i.x+(i.w||0)/2}));all.push(its.map(i=>i.s).join(' '));
  const dh=its.filter(i=>DAY(i.s));if(dh.length<3)continue;
  const xs=dh.map(i=>i.cx),ys=dh.map(i=>i.y),across=(Math.max(...xs)-Math.min(...xs))>(Math.max(...ys)-Math.min(...ys));
  const days=[...new Map(dh.map(i=>[DAY(i.s),i])).entries()].map(([d,i])=>({d,i})).sort((a,b)=>across?a.i.cx-b.i.cx:b.i.y-a.i.y);
  const pos=a=>across?a.cx:a.y;const gaps=days.slice(1).map((d,k)=>Math.abs(pos(d.i)-pos(days[k].i)));const gap=gaps.length?gaps.sort((a,b)=>a-b)[gaps.length>>1]:60;
  const topY=Math.max(...ys),minX=Math.min(...dh.map(i=>i.x)),dayRight=Math.max(...dh.map(i=>i.x+(i.w||0))),dayLabelRight=Math.min(...dh.map(i=>i.x+(i.w||0)));
  const isHead=i=>across?(i.x<minX-2&&(TIME.test(i.s)||PERIOD.test(i.s.trim()))):(i.y>topY+2&&(TIME.test(i.s)||PERIOD.test(i.s.trim())));
  const heads=its.filter(i=>!DAY(i.s)&&isHead(i)).map(i=>({...i,t:toHHMM(i.s)||''}));
  const hp=h=>across?h.y:h.cx;
  const body=its.filter(i=>!DAY(i.s)&&!isHead(i)&&(across?(i.y<topY-2&&i.x>minX-gap*.6):(i.x>dayLabelRight-1&&i.y<topY+gap*.6)));
  const hs=heads.map(hp).sort((a,b)=>a-b),hg=hs.slice(1).map((v,k)=>v-hs[k]).filter(v=>v>2).sort((a,b)=>a-b),tol=opt.tol||(hg.length?hg[hg.length>>1]*.55:26*(across?1:2.2));
  const cells=new Map();
  for(const b of body){
   let bd=null,bdist=1e9;for(const d of days){const dist=Math.abs((across?b.cx:b.y)-pos(d.i));if(dist<bdist){bdist=dist;bd=d}}
   if(!bd||bdist>gap*.62)continue;
   let bh=null,hd=1e9;for(const h of heads){const dist=Math.abs((across?b.y:b.cx)-hp(h));if(dist<hd){hd=dist;bh=h}}
   if(heads.length&&(!bh||hd>tol))continue;
   const key=bd.d+'|'+(bh?Math.round(hp(bh)):Math.round(across?b.y:b.cx));
   if(!cells.has(key))cells.set(key,{day:bd.d,time:bh?bh.t:'',parts:[]});cells.get(key).parts.push(b)}
  for(const c of cells.values()){const txt=c.parts.sort((a,b)=>b.y-a.y||a.x-b.x).map(p=>p.s.trim()).join(' ').replace(/\s+/g,' ').trim();
   if(!txt||NOISE.test(txt)&&!subjectOf(txt,known))continue;
   const cls=classOf(txt),sub=subjectOf(txt,known);if(!cls||!sub)continue;
   const low=txt.toLowerCase();out.push({day:c.day,time:c.time,class_name:cls,subject:sub,teacher:labelOf(txt,cls,sub,known),raw:txt,mine:tokens.some(t=>new RegExp('\\b'+t.replace(/'/g,"\\'")+'\\b').test(low))})}}
 const seen=new Set(),res=out.filter(l=>{const k=[l.day,l.time,l.class_name,l.subject,l.mine].join('|');if(seen.has(k))return false;seen.add(k);return true}).sort((a,b)=>a.day-b.day||(a.time<b.time?-1:a.time>b.time?1:0));
 teacher=teacherGuess(all.join(' \n '));
 const anyMine=res.some(l=>l.mine);if(anyMine)res.forEach(l=>{l.pick=l.mine});else res.forEach(l=>{l.pick=true});
 return {lessons:res,teacher,matched:anyMine}}
/* compact + compress the text of the PDF so only a few KB are kept on the phone */
async function pack(pages){const j=JSON.stringify(pages.map(p=>[Math.round(p.h||0),p.items.map(i=>[i.s,Math.round(i.x),Math.round(i.y),Math.round(i.w||0)])]));
 const raw=new TextEncoder().encode(j);if(typeof CompressionStream==='undefined')return raw;
 const cs=new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'));return new Uint8Array(await new Response(cs).arrayBuffer())}
async function unpack(u8){let raw=u8;if(u8[0]===0x1f&&u8[1]===0x8b){const ds=new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'));raw=new Uint8Array(await new Response(ds).arrayBuffer())}
 return JSON.parse(new TextDecoder().decode(raw)).map(([h,its])=>({h,items:its.map(([s,x,y,w])=>({s,x,y,w,fs:9}))}))}
root.PGTT={parse,pack,unpack,nameTokens};
if(typeof module!=='undefined')module.exports=root.PGTT;
})();
