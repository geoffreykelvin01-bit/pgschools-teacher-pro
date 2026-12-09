/* Reads schemes of work from Word (.docx) and PDF files and works out the curriculum, class, learning area and term
   from the top of the document (falling back to the file name). Shared by the teacher app and the administrator portal. */
(()=>{
const root=typeof window!=='undefined'?window:globalThis;
const WORDS={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,i:1,ii:2,iii:3};
const numOf=v=>{v=String(v||'').toLowerCase().trim();return /^\d+$/.test(v)?+v:(WORDS[v]||0)};
const NUMW='\\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve';
const SUBJ=[[/physics/,'Physics'],[/chemistry/,'Chemistry'],[/biology/,'Biology'],[/history/,'History and Government'],[/geograph/,'Geography'],[/business/,'Business Studies'],[/computer|\bict\b/,'Computer Studies'],[/creative/,'Creative Arts and Sports'],[/agricultur|nutrition/,'Agriculture and Nutrition'],[/islamic|\bire\b/,'IRE'],[/christian|\bcre\b/,'CRE'],[/english/,'English'],[/kiswahili|kisw\b/,'Kiswahili'],[/mathematic|\bmaths?\b/,'Mathematics'],[/pre-?technical|pre-?tech/,'Pre-Technical Studies'],[/integrated science|\bscience\b/,'Integrated Science'],[/social studies|\bsst\b/,'Social Studies'],[/french/,'French'],[/hindu/,'Hindu Religious Education'],[/home science/,'Home Science'],[/music/,'Music'],[/physical education|\bp\.?e\b/,'Physical Education']];
const FILEHINT=[[/\bphy\b/,'Physics'],[/\bchem\b/,'Chemistry'],[/\bbio\b/,'Biology'],[/\bhist\b|\bhgc\b/,'History and Government'],[/\bgeo\b/,'Geography'],[/\bbst\b/,'Business Studies'],[/\bcs\b/,'Computer Studies'],[/\bcrt\b|\bcrea\b/,'Creative Arts and Sports'],[/\bagr\b/,'Agriculture and Nutrition'],[/c-r-e|-cre-/,'CRE'],[/\beng\b/,'English'],[/\bkis\b/,'Kiswahili'],[/\bpre\b|-pre-/,'Pre-Technical Studies'],[/\bsci\b/,'Integrated Science']];
const subjOf=(t,hints)=>{t=String(t||'').toLowerCase();let r=SUBJ.find(([x])=>x.test(t));if(!r&&hints)r=FILEHINT.find(([x])=>x.test(t));return r?r[1]:''};
const clsOf=(t)=>{ // returns {curriculum,grade} from free text, or null
 t=String(t||'');let m;
 if((m=t.match(new RegExp('\\bform\\s*[:\\-]?\\s*('+NUMW+')\\b','i')))&&numOf(m[1])>=1&&numOf(m[1])<=4)return {curriculum:'8-4-4',grade:'Form '+numOf(m[1])};
 if((m=t.match(new RegExp('\\b(?:standard|std)\\s*[:\\-.]?\\s*('+NUMW+')\\b','i')))&&numOf(m[1])>=1&&numOf(m[1])<=8)return {curriculum:'8-4-4',grade:'Standard '+numOf(m[1])};
 if((m=t.match(/\bpp\s*([12])\b|\bpre-?primary\s*([12])\b/i)))return {curriculum:'CBC',grade:'PP'+(m[1]||m[2])};
 if((m=t.match(new RegExp('\\b(?:grade|gr|gd)\\.?\\s*[:\\-]?\\s*('+NUMW+')\\b','i')))&&numOf(m[1])>=1&&numOf(m[1])<=12)return {curriculum:'CBC',grade:'Grade '+numOf(m[1])};
 if((m=t.match(new RegExp('\\bclass\\s*[:\\-]?\\s*('+NUMW+')\\b','i')))&&numOf(m[1])>=1&&numOf(m[1])<=8)return {curriculum:'8-4-4',grade:'Standard '+numOf(m[1])};
 if((m=t.match(/\byear\s*[:\-]?\s*(\d{1,2})\b/i)))return {curriculum:'Other',grade:'Year '+m[1]};
 return null};
const termOf=t=>{const m=String(t||'').match(/\bterm\s*[:\-]?\s*(1|2|3|one|two|three|i{1,3})\b/i)||String(t||'').match(/\b(first|second|third)\s+term\b/i);if(!m)return '';const v=m[1].toLowerCase();const n={first:1,second:2,third:3}[v]||numOf(v);return n>=1&&n<=3?'Term '+n:''};
/* work out the details of one scheme. path = file name, head = text at the top of the document, meta = values read from its "Learning area / Grade / Term" table */
function detect(path,head,meta){
 meta=meta||{};const name=String(path||'').split('/').pop().replace(/\.[a-z0-9]+$/i,'').replace(/[_]+/g,' ');
 const src={},out={curriculum:'',grade:'',subject:'',term:''};
 const top=String(head||'').slice(0,1500);
 // 1) the metadata table / labelled lines at the top
 let c=clsOf([meta.grade&&/^\d+$/.test(meta.grade)?'Grade '+meta.grade:meta.grade].join(' '));
 let sub=meta.subject?subjOf(meta.subject)||String(meta.subject).trim().replace(/\s+/g,' ').slice(0,60):'';
 let term=termOf('Term '+(meta.term||''));
 if(c)src.grade='document header';
 // 2) labelled text lines near the top
 if(!c){const lab=top.match(/(?:grade|class|form|standard|std|level)\s*[:\-]\s*[^\n|]{1,25}/i);if(lab){c=clsOf(lab[0]);if(!c&&/^\s*(?:grade|class|level)\s*[:\-]\s*(\d{1,2})\b/i.test(lab[0])){}}}
 if(!c)c=clsOf(top);if(c&&!src.grade)src.grade='document header';
 if(!sub){const m=top.match(/(?:learning\s*area|subject)\s*[:\-]?\s*([^\n|;]{3,60})/i);if(m){sub=subjOf(m[1])||m[1].replace(/\b(grade|term|class|form|year).*$/i,'').trim()}if(!sub)sub=subjOf(top);if(sub)src.subject='document header'}else src.subject='document header';
 if(!term){term=termOf(top);}if(term)src.term='document header';
 // 3) the file name fills only what is still missing
 if(!c){c=clsOf(name.replace(/\bg(\d{1,2})\b/i,'grade $1').replace(/\bgr-?(\d{1,2})\b/i,'grade $1').replace(/\bf([1-4])\b/i,'form $1'));if(c)src.grade='file name'}
 if(!c&&/igcse|cambridge|british|\bib\b|edexcel/i.test(path))c={curriculum:'Other',grade:''};
 if(!sub){sub=subjOf(name,true);if(sub)src.subject='file name'}
 if(!term){const m=name.match(/\bterm\W*([123])\b|\bt([123])\b/i);if(m){term='Term '+(m[1]||m[2]);src.term='file name'}}
 // 4) the folders the file sits in (nearest first), e.g. "Form 4/Term 2/Biology.docx" or "Grade 7 Term 1 schemes.zip/Maths.docx"
 const folders=String(path||'').split('/').slice(0,-1).reverse().map(f=>f.replace(/\.(zip|docx|pdf)$/i,'').replace(/[_]+/g,' ').replace(/\bg(\d{1,2})\b/i,'grade $1').replace(/\bgr-?(\d{1,2})\b/i,'grade $1').replace(/\bf([1-4])\b/i,'form $1'));
 for(const f of folders){
  if(!c){const x=clsOf(f);if(x){c=x;src.grade='folder name'}}
  if(!term){const t=termOf(f)||((f.match(/\bt([123])\b/i)||[])[1]?'Term '+f.match(/\bt([123])\b/i)[1]:'');if(t){term=t;src.term='folder name'}}
  if(!sub){const x=subjOf(f);if(x){sub=x;src.subject='folder name'}}
 }
 if(/8\W?4\W?4/.test(path)&&(!c||c.curriculum==='CBC')&&c&&/^Grade/.test(c.grade)){c={curriculum:'8-4-4',grade:'Standard '+c.grade.replace(/\D/g,'')}}
 out.curriculum=c?c.curriculum:(/8\W?4\W?4/.test(path)?'8-4-4':'CBC');out.grade=c?c.grade:'';out.subject=sub;out.term=term;out.src=src;
 return out;
}
const pubs=p=>{const n=String(p).toLowerCase();return [[/klb/,'Klb'],[/top[- ]scholar/,'Top Scholar'],[/spotlight/,'Spotlight'],[/mentor/,'Mentor'],[/oxford/,'Oxford'],[/smart[- ]minds/,'Smart Minds'],[/moran/,'Moran'],[/msomiplus/,'Msomiplus'],[/skills/,'Skills'],[/master/,'Master'],[/akili[- ]pevu/,'Akili Pevu'],[/active/,'Active'],[/tusome/,'Tusome']].filter(([r])=>r.test(n)).map(x=>x[1])};

/* ---------- PDF ---------- */
let pdfReady=null;
function loadPdfJs(){
 if(root.pdfjsLib)return Promise.resolve(root.pdfjsLib);
 if(!pdfReady)pdfReady=new Promise((res,rej)=>{const s=document.createElement('script');s.src='/vendor/pdf.min.js';s.onload=()=>{pdfjsLib.GlobalWorkerOptions.workerSrc='/vendor/pdf.worker.min.js';res(pdfjsLib)};s.onerror=()=>{pdfReady=null;rej(new Error('Could not load the PDF reader. Check your internet connection once, then try again.'))};document.head.appendChild(s)});
 return pdfReady;
}
async function pdfPages(u8){
 const lib=await loadPdfJs(),doc=await lib.getDocument({data:u8.slice(),useSystemFonts:true,isEvalSupported:false}).promise,pages=[];
 for(let p=1;p<=doc.numPages;p++){const pg=await doc.getPage(p),tc=await pg.getTextContent(),vp=pg.getViewport({scale:1});
  pages.push({h:vp.height,items:tc.items.filter(i=>i.str&&i.str.trim()).map(i=>({s:i.str,x:i.transform[4],y:i.transform[5],w:i.width||0,fs:Math.abs(i.transform[3])||9}))})}
 return pages;
}
const BUL=/^[\u2022\u25cf\u25aa\u25e6\uf0b7\uf0a7\uf0d8\u2023\-\u2013*]\s*/;
function toLines(items){ // group text runs into lines (top to bottom, left to right)
 const its=items.slice().sort((a,b)=>b.y-a.y||a.x-b.x),lines=[];
 for(const it of its){const l=lines.find(l=>Math.abs(l.y-it.y)<=Math.max(2,it.fs*.35));if(l){l.items.push(it)}else lines.push({y:it.y,items:[it]})}
 lines.forEach(l=>l.items.sort((a,b)=>a.x-b.x));return lines.sort((a,b)=>b.y-a.y);
}
function cluster(items){ // merge runs that touch horizontally into columns
 const its=items.slice().sort((a,b)=>a.x-b.x),cs=[];
 for(const it of its){const c=cs.at(-1);if(c&&it.x<=c.right+6){c.items.push(it);c.right=Math.max(c.right,it.x+it.w)}else cs.push({left:it.x,right:it.x+it.w,items:[it]})}
 cs.forEach(c=>{c.text=c.items.slice().sort((a,b)=>b.y-a.y||a.x-b.x).map(i=>i.s).join(' ').replace(/\s+/g,' ').trim();c.field=PGS.fieldOf(c.text)});return cs;
}
function findHeader(lines){
 for(let i=0;i<lines.length;i++){
  if(new Set(cluster(lines[i].items).map(c=>c.field).filter(Boolean)).size<2)continue;
  let best=null;
  for(let k=1;k<=3&&i+k<=lines.length;k++){
   const band=lines.slice(i,i+k);if(band[0].y-band.at(-1).y>45)break;
   if(k>1&&band.at(-1).items.some(it=>/^\d+$/.test(it.s.trim())))break;
   const cs=cluster(band.flatMap(l=>l.items)),fs=new Set(cs.map(c=>c.field).filter(Boolean));
   if(fs.size>=4&&(fs.has('slo')||fs.has('sub')||fs.has('exp'))&&(!best||fs.size>best.n))best={i,k,cs,n:fs.size};
  }
  if(best)return best;
 }
 return null;
}
function parsePdfPages(pages){
 const rows=[];let model=null,headText='';let carry={week:0,strand:'',sub:''},cur=null;
 const flush=()=>{if(!cur)return;const rec={};for(const f of Object.keys(cur.cols)){rec[f]=joinCol(cur.cols[f],f)}cur.rec=rec;cur=null;pushRec(rec)};
 const colMax={};
 function joinCol(ls,f){
  const marked=ls.some(l=>BUL.test(l.t)),ix=model.findIndex(c=>c.field===f),nx=model[ix+1],max=Math.max(colMax[f]||0,nx?nx.left-13:0),out=[];
  ls.forEach((l,i)=>{
   let isNew=!i||BUL.test(l.t);
   if(!isNew&&!marked){const p=ls[i-1];isNew=/^\d+[.)]\s/.test(l.t)||(max-p.r)>=l.fw+3.5||(/[:;.?!]$/.test(p.t)&&/^[A-Z0-9]/.test(l.t))} // the next word would have fitted on the previous line, so a new paragraph started
   if(isNew)out.push(l.t.replace(BUL,'').trim());else out[out.length-1]+=' '+l.t});
  return out.join('\n')}
 const num=t=>{const m=String(t||'').match(/\d+/);return m?parseInt(m[0]):0};
 function pushRec(rec){
  const slo=rec.slo||'',exp=rec.exp||'';if(!slo&&!exp)return;
  const wk=num(rec.week);if(wk)carry.week=wk;if(rec.strand)carry.strand=rec.strand.split('\n').join(' ');
  if(rec.sub)carry.sub=rec.sub.split('\n').map(x=>x.replace(/^\(|\)$/g,'').trim()).filter(Boolean).join(' – ');
  let ls=num(rec.lesson);if(!ls)ls=(rows.length&&rows.at(-1).week===carry.week)?rows.at(-1).lesson+1:1;
  rows.push({week:carry.week||(rows.length?rows.at(-1).week:1),lesson:ls,strand:carry.strand,sub_strand:carry.sub,slo,kiq:rec.kiq||'',exp,res:rec.res||'',ass:rec.ass||''});
 }
 for(const pg of pages){
  const items=pg.items.filter(i=>i.y>34&&i.y<pg.h-10),lines=toLines(items);let start=0;
  const h=findHeader(lines);
  if(h){if(!model){model=h.cs.map(c=>({left:c.left,right:c.right,field:c.field}));model.bounds=model.map((c,j)=>j?(model[j-1].right+c.left)/2:-1e9);headText=lines.slice(0,h.i).map(l=>l.items.map(i=>i.s).join(' ')).join('\n')}start=h.i+h.k}
  else if(!model){headText+=lines.map(l=>l.items.map(i=>i.s).join(' ')).join('\n')+'\n';continue}
  const key=model.find(c=>c.field==='lesson')?'lesson':(model.find(c=>c.field==='week')?'week':'sub');
  const colOf=x=>{let j=0;for(let k=0;k<model.length;k++)if(model.bounds[k]<=x)j=k;return j};
  for(const l of lines.slice(start)){
   const byCol={};for(const it of l.items){const j=colOf(it.x);(byCol[j]=byCol[j]||[]).push(it)}
   const txt=j=>(byCol[j]||[]).map(i=>i.s).join(' ').replace(/\s+/g,' ').trim();
   const keyIdx=model.findIndex(c=>c.field===key);
   // a header repeated mid-page, or a stray page number, is not a lesson
   if(model.filter((c,j)=>c.field&&PGS.fieldOf(txt(j))===c.field&&txt(j).length<30).length>=3)continue;
   const startsRow=key==='sub'?false:/^\d+$/.test(txt(keyIdx).replace(/\s/g,''))&&txt(keyIdx).length<4;
   if(startsRow||(!cur&&key==='sub')){flush();cur={cols:{}}}
   if(!cur)continue;
   for(const j of Object.keys(byCol)){const f=model[j].field;if(!f)continue;{const its=byCol[j].slice().sort((a,b)=>a.x-b.x),r=Math.max(...its.map(i=>i.x+i.w)),t0=its[0],w1=(t0.s.trim().split(/\s+/)[0]||'').length,fw=t0.w*w1/Math.max(1,t0.s.length);colMax[f]=Math.max(colMax[f]||0,r);(cur.cols[f]=cur.cols[f]||[]).push({t:txt(j),r,fw})}}
  }
 }
 flush();
 return {rows:rows.filter(r=>r.slo||r.exp),head:headText.slice(0,1800),meta:{}};
}
async function parsePdf(file){
 const u8=file instanceof Uint8Array?file:new Uint8Array(await file.arrayBuffer());
 const pages=await pdfPages(u8);
 if(!pages.some(p=>p.items.length))throw new Error('This PDF has no readable text (it looks like a scan or photo). Please upload the Word version, or a PDF saved from Word.');
 const r=parsePdfPages(pages);return r;
}
/* any supported file: .docx or .pdf */
async function readFile(file,name){
 const nm=String(name||file.name||'').toLowerCase();
 const u8=file instanceof Uint8Array?file:new Uint8Array(await file.arrayBuffer());
 if(nm.endsWith('.pdf')||(u8[0]===0x25&&u8[1]===0x50&&u8[2]===0x44&&u8[3]===0x46))return Object.assign(await parsePdf(u8),{kind:'pdf'});
 const xml=await (root.PGR?PGR.docxXml(u8):Promise.reject(new Error('no reader')));
 return Object.assign(PGS.parseXml(xml),{kind:'docx'});
}
/* plain text of a .pdf or .docx (used as reference material for AI documents; never stored) */
async function readText(file,max=18000){
 const u8=file instanceof Uint8Array?file:new Uint8Array(await file.arrayBuffer());
 if(u8[0]===0x25&&u8[1]===0x50){const pages=await pdfPages(u8);return pages.map(p=>toLines(p.items).map(l=>l.items.map(i=>i.s).join(' ')).join('\n')).join('\n').slice(0,max)}
 const xml=await PGR.docxXml(u8),W='http://schemas.openxmlformats.org/wordprocessingml/2006/main',doc=new DOMParser().parseFromString(xml,'application/xml');
 return [...doc.getElementsByTagNameNS(W,'p')].map(p=>[...p.getElementsByTagNameNS(W,'t')].map(t=>t.textContent).join('')).filter(x=>x.trim()).join('\n').slice(0,max);
}
/* Items in the same folder usually share a class and term. When the files that do say so all agree and none disagrees,
   the files that say nothing get the same values (marked as assumed so the administrator can glance at them). */
function propagate(items,gradeFits){
 const dir=p=>String(p).split('/').slice(0,-1).join('/'),groups=new Map();
 for(const it of items){const k=dir(it.path);(groups.get(k)||groups.set(k,[]).get(k)).push(it)}
 let filled=0;
 for(const g of groups.values()){
  if(g.length<2)continue;
  const gr=new Map(),tm=new Set(),sure=g.filter(i=>i.grade).length;
  for(const i of g){if(i.grade)gr.set(i.curriculum+'|'+i.grade,[i.curriculum,i.grade]);if(i.term)tm.add(i.term)}
  const okG=gr.size===1&&(g.length<=20||sure>=3),okT=tm.size===1&&(g.length<=20||g.filter(i=>i.term).length>=3);
  for(const i of g){
   if(!i.grade&&okG){const [c,gd]=[...gr.values()][0];if(!gradeFits||gradeFits(c,gd)){i.curriculum=c;i.grade=gd;(i.src=i.src||{}).grade='other files in the same folder (assumed)';filled++}}
   if(!i.term&&okT){i.term=[...tm][0];(i.src=i.src||{}).term='other files in the same folder (assumed)';filled++}
  }
 }
 return filled;
}
root.PGSIO={propagate,readText,detect,readFile,parsePdf,parsePdfPages,pdfPages,clsOf,termOf,subjOf,pubs,SUBJ};
})();
