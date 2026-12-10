/* Teacher Pro: the simple tab layout. Settings, Schemes of work, Lesson plans, Today's lessons and Records of work. */
(()=>{
const R=PGR,S=PGS,ST=PGStore,L=PGL,esc=R.esc;
const P=()=>(typeof profile==='object'&&profile)||{};
const today=()=>R.fmt(new Date());
const friendly=m=>String(m||'Something went wrong. Please try again.').replace(/\bthe AI\b/gi,'the lesson writer').replace(/\bAI\b/g,'automatic').replace(/gemini/gi,'service');
const fd=s=>String(s||'').split('-').reverse().join('/');
const ln=t=>String(t||'').split('\n').map(x=>x.replace(/^\s*[•\-*]\s*/,'').trim()).filter(Boolean);

/* ================= logo and signature ================= */
const B={d:{},async load(){try{B.d=(await ST.kvGet('brand'))||{}}catch{B.d={}}},forDoc(){const d=B.d||{};return {logo:d.logo,logoAR:d.logoAR,sign:d.sign,signAR:d.signAR}}};
window.PGBrand=B;
const loadImg=src=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error('That file is not a picture. Choose a PNG or JPG photo.'));i.src=src});
const fileUrl=f=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(new Error('Could not read that file.'));r.readAsDataURL(f)});
function fit(img,max){const k=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.width*k));c.height=Math.max(1,Math.round(img.height*k));c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c}
function clearBg(c,kind){
 const x=c.getContext('2d'),w=c.width,h=c.height,im=x.getImageData(0,0,w,h),d=im.data,lum=i=>.299*d[i]+.587*d[i+1]+.114*d[i+2];
 for(let i=3;i<d.length;i+=4)if(d[i]<250)return c;
 const edge=[];for(let X=0;X<w;X++){edge.push(lum(X*4),lum(((h-1)*w+X)*4))}for(let Y=0;Y<h;Y++){edge.push(lum(Y*w*4),lum((Y*w+w-1)*4))}
 edge.sort((a,b)=>a-b);const bg=edge[edge.length>>1];if(bg<170)return c;
 if(kind==='sign'){for(let i=0;i<d.length;i+=4){const df=bg-lum(i);if(df<=16)d[i+3]=0;else if(df<52)d[i+3]=Math.round(255*(df-16)/36)}}
 else{const seen=new Uint8Array(w*h),st=[],ok=p=>Math.abs(lum(p*4)-bg)<=34;
  const seed=p=>{if(!seen[p]&&ok(p)){seen[p]=1;st.push(p)}};
  for(let X=0;X<w;X++){seed(X);seed((h-1)*w+X)}for(let Y=0;Y<h;Y++){seed(Y*w);seed(Y*w+w-1)}
  while(st.length){const p=st.pop(),X=p%w,Y=(p-X)/w;d[p*4+3]=0;if(X>0)seed(p-1);if(X<w-1)seed(p+1);if(Y>0)seed(p-w);if(Y<h-1)seed(p+w)}}
 x.putImageData(im,0,0);return c}
function trim(c){const x=c.getContext('2d'),w=c.width,h=c.height,d=x.getImageData(0,0,w,h).data;let x0=w,y0=h,x1=-1,y1=-1;
 for(let y=0;y<h;y++)for(let X=0;X<w;X++)if(d[(y*w+X)*4+3]>20){if(X<x0)x0=X;if(X>x1)x1=X;if(y<y0)y0=y;if(y>y1)y1=y}
 if(x1<0)return c;const pad=2,sx=Math.max(0,x0-pad),sy=Math.max(0,y0-pad),sw=Math.min(w-sx,x1-x0+1+2*pad),sh=Math.min(h-sy,y1-y0+1+2*pad),o=document.createElement('canvas');o.width=sw;o.height=sh;o.getContext('2d').drawImage(c,sx,sy,sw,sh,0,0,sw,sh);return o}
async function processImg(raw,kind,transparent){const img=await loadImg(raw);let c=fit(img,kind==='sign'?560:380);if(transparent)c=clearBg(c,kind);c=trim(c);return {url:c.toDataURL('image/png'),ar:c.width/c.height}}

/* ================= pages ================= */
const PAGES={};
function addPage(key,title,label,html,onShow){
 const sec=document.createElement('section');sec.id='page-'+key;sec.className='page hidden';sec.innerHTML=html;document.querySelector('#page-home').before(sec);
 PAGES[key]={title,sec,label,onShow};return sec}
const _go=window.go;
window.go=function(p){const pg=PAGES[p];if(!pg)return _go(p);
 document.querySelectorAll('.page').forEach(x=>x.classList.add('hidden'));pg.sec.classList.remove('hidden');
 document.querySelectorAll('.nav[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===p));
 document.querySelector('#pageTitle').textContent=pg.title;document.querySelector('.sidebar').classList.remove('open');window.scrollTo(0,0);pg.onShow&&pg.onShow()};

/* ---------- shared helpers ---------- */
function range(kind,d,m){if(kind==='day')return [d,d];if(kind==='week'){const w=R.weekDays(d);return [w[0],w[4]]}
 if(kind==='month'){const [y,mo]=m.split('-'),last=new Date(+y,+mo,0).getDate();return [`${y}-${mo}-01`,`${y}-${mo}-${String(last).padStart(2,'0')}`]}return ['0000-01-01','9999-12-31']}
function periodBar(host,onChange){
 host.innerHTML=`<div class="seg">${[['day','Daily'],['week','Weekly'],['month','Monthly'],['term','Termly']].map(([k,t])=>`<button type="button" data-k="${k}">${t}</button>`).join('')}</div><div class="pb-in"><input type="date" class="pb-d"><input type="month" class="pb-m"></div>`;
 let kind='week';const dt=host.querySelector('.pb-d'),mo=host.querySelector('.pb-m');dt.value=today();mo.value=today().slice(0,7);
 const upd=()=>{host.querySelectorAll('.seg button').forEach(b=>b.classList.toggle('on',b.dataset.k===kind));dt.classList.toggle('hidden',!(kind==='day'||kind==='week'));mo.classList.toggle('hidden',kind!=='month')};
 host.querySelectorAll('.seg button').forEach(b=>b.onclick=()=>{kind=b.dataset.k;upd();onChange()});dt.onchange=mo.onchange=()=>{if(dt.value&&mo.value)onChange()};upd();
 return {get(){if(!dt.value)dt.value=today();if(!mo.value)mo.value=today().slice(0,7);const [from,to]=range(kind,dt.value,mo.value);
  const label=kind==='day'?R.longDate(dt.value):kind==='week'?'Week '+fd(from)+' to '+fd(to):kind==='month'?new Date(mo.value+'-15T12:00:00').toLocaleDateString('en-GB',{month:'long',year:'numeric'}):'Whole term';
  return {kind,from,to,label,file:kind==='day'?dt.value:kind==='week'?'Week of '+from:kind==='month'?mo.value:'Term'}}}}
async function saveDoc(m,meta,sub){const ext=PGF.fmt();
 try{const r=await PGF.save(m,ext,sub);toast(r.where==='folder'?'Saved in '+r.folder+': '+r.name:'Saved to your Downloads folder: '+r.name);if(window.PGH)PGH.log({...meta,format:ext,file:r.name}).catch(()=>{})}
 catch(e){if(e&&e.name==='AbortError')return;toast(friendly(e.message))}}
const tkLabel=t=>`${t.class_name} · ${t.subject}${t.term?' · '+t.term:''}`;
async function classSelect(sel,keep,all){const tr=(await ST.allTracks()).filter(t=>t.class_name&&t.subject),prev=keep||sel.value;
 sel.innerHTML=(all&&tr.length>1?'<option value="*">All my classes</option>':'')+tr.map(t=>`<option value="${esc(t.class_name)}|||${esc(t.subject)}">${esc(tkLabel(t))}</option>`).join('');if(prev&&[...sel.options].some(o=>o.value===prev))sel.value=prev;return tr}
const noClass=(host)=>{host.innerHTML='<div class="empty-card"><b>No lesson plans yet</b><p class="muted">Create your termly lesson plans from a scheme of work first. They will then appear here and in Today\'s lessons.</p><button class="primary" type="button" id="goSch">Go to Schemes of work</button></div>';host.querySelector('#goSch').onclick=()=>go('st-schemes')};
const lessonModels=(ls,p,file)=>{const ms=ls.map(l=>R.lessonModel(l,p));if(ms.length)ms[0].file=file;return ms};
function recModel(c,s,tr,ls,pd){const m=R.recordModel({track:{term:tr&&tr.term,learners:tr&&tr.learners},rows:L.recordRows(ls)},c,s,P());
 m.title=({day:'DAILY',week:'WEEKLY',month:'MONTHLY',term:'TERMLY'})[pd.kind]+' RECORDS OF WORK';if(pd.kind!=='term')m.header.push('Period: '+pd.label);m.file=`Records of work ${c} ${s} - ${pd.file}`;return m}
function schemeModel(tr,c,s){return PGSD.schemeModel(tr.rows,{c,s,term:tr.term,learners:tr.learners,p:P(),year:tr.term_start?String(tr.term_start).slice(0,4):'',extra:R.brand(P())})}
const meta=(kind,c,s,term,count,title)=>({kind,title,class_name:c,subject:s,term:term||'',count:count||1});


function coverModel(kind,pd,groups){const p=P(),H=t=>({t,b:true,fill:'F1F5FA'});
 return {title:kind==='plans'?'LESSON PLANS':'RECORDS OF WORK',header:[(p.school_name||'SCHOOL NAME').toUpperCase(),pd.kind==='term'?'Whole term':pd.label,PGSD.teacherLine(p)],
  tables:[{cols:[8,38,34,12,8],rows:[['No.','Class','Learning area','Term','Lessons'].map(H),...groups.map((g,i)=>[{t:String(i+1)},{t:g.c},{t:g.s},{t:(g.tr&&g.tr.term)||''},{t:String(g.ls.length)}])]}],file:'Cover',...R.brand(p)}}
async function scopeOf(sel,bar){const v=sel.value,pd=bar.get(),all=(await ST.allTracks()).filter(t=>t.class_name&&t.subject).sort((a,b)=>(a.class_name+a.subject).localeCompare(b.class_name+b.subject,undefined,{numeric:true})),
 list=v==='*'?all:all.filter(t=>t.class_name+'|||'+t.subject===v),items=[];
 for(const t of list){const ls=(await ST.lessons(t.class_name,t.subject)).filter(l=>l.date>=pd.from&&l.date<=pd.to);items.push({c:t.class_name,s:t.subject,tr:t,ls})}
 return {all:v==='*',pd,items}}
async function shiftPlan(c,s,date,reason){
 const tr=await ST.getTrack(c,s),st=await R.loadSettings(),ctx=L.ctxFor(tr,st),cal={...(st.calendar||{}),term_end:''},wd=ctx.weekdays||[];
 const valid=d=>R.isTeaching(R.fmt(d),cal)&&(!wd.length||wd.includes(d.getDay()));
 const ls=(await ST.lessons(c,s)).filter(l=>l.date>=date);if(!ls.length)return 0;
 const next=d0=>{const d=R.parse(d0);let g=0;do{d.setDate(d.getDate()+1)}while(!valid(d)&&g++<400);return R.fmt(d)};
 const dates=ls.map(l=>l.date),nd=dates.slice(1).concat([next(dates[dates.length-1])]);
 for(const l of ls)await ST.delLesson(c,s,l.date);
 await ST.putMany(c,s,ls.map((l,i)=>({...l,date:nd[i],moved_from:l.moved_from||l.date})));
 const f=ls[0];await ST.putLesson(c,s,{...f,date:f.date,status:'missed',shifted:true,content:{...f.content,remark:'Not taught'+(reason?': '+reason:'')}});
 return ls.length}
const tagOf=l=>l.status==='taught'?'<span class="tag ok">✔ Taught</span>':l.status==='missed'?`<span class="tag no">✖ Not taught${l.shifted?'. Plan moved forward':''}</span>`:'';

/* ---- lesson plan layout + ink saver controls (used in Settings and on the Lesson plans page) ---- */
const LPF_HELP={detailed:'Strand, outcomes, experiences, then a table of teacher and learner activities.',cbc:'Administrative details (with TSC number), strand, outcomes, key inquiry question, competencies, values, lesson steps and reflection.',simple:'One short table. Quick to write and cheap to print.',t5:'The lesson is split into rows of about 5 minutes, each with the teacher and learner activity.',t10:'The same, in steps of about 10 minutes.'};
function styleCtl(host){if(!host)return;
 host.innerHTML=`<div class="form-grid"><label>Lesson plan layout<select class="lpf">${R.LPF.map(([k,n])=>`<option value="${k}">${esc(n)}</option>`).join('')}</select></label></div><p class="muted lpf-h"></p><label class="bt-chk"><input type="checkbox" class="ink"> Ink saver: black and white, no coloured shading</label>`;
 const sel=host.querySelector('.lpf'),h=host.querySelector('.lpf-h'),ink=host.querySelector('.ink');
 sel.value=R.lpFormat();h.textContent=LPF_HELP[sel.value]||'';ink.checked=PGSD.inkOn();
 sel.onchange=()=>{R.setLpFormat(sel.value);h.textContent=LPF_HELP[sel.value]||'';document.querySelectorAll('.lpf').forEach(x=>{if(x!==sel){x.value=sel.value;const hh=x.closest('div').parentElement.querySelector('.lpf-h');if(hh)hh.textContent=LPF_HELP[sel.value]||''}});toast('Layout saved')};
 ink.onchange=()=>{PGSD.setInk(ink.checked);document.querySelectorAll('.ink').forEach(x=>x.checked=ink.checked)}}

/* ================= 1. SETTINGS ================= */
const DN=['Monday','Tuesday','Wednesday','Thursday','Friday'];
const tile=(k,t,hint)=>`<div class="brand-tile" data-k="${k}"><b>${t}</b><div class="checker"><img alt="" class="bt-img hidden"><span class="bt-empty muted">${hint}</span></div><label class="bt-up secondary">Choose picture<input type="file" accept="image/*" hidden></label><label class="bt-chk"><input type="checkbox" checked> Remove the white background</label><button type="button" class="text-btn bt-rm hidden">Remove</button></div>`;
const se=addPage('st-settings','Settings','⚙ <span>Settings</span>',`
<div class="page-heading"><p class="eyebrow">START HERE</p><h1>Settings</h1><p>Set these up once. Your name, school, logo and signature appear on every scheme of work, lesson plan and record of work you save.</p></div>
<div class="panel guide" id="gd"></div>
<div class="panel form-panel"><h3>Teacher and school</h3><div class="form-grid"><label>Your full name<input id="sName" autocomplete="name" placeholder="e.g. Mr. Geoffrey Kelvin"></label><label>School<input id="sSchool" placeholder="School name"></label><label>TSC number<input id="sTsc" inputmode="text" maxlength="20" placeholder="e.g. 123456" autocomplete="off"></label></div><p class="muted">Your name, TSC number and school are printed at the top of every scheme of work, lesson plan and record of work.</p></div>
<div class="panel form-panel"><h3>Password and recovery</h3><div class="form-grid"><label>Current password<input type="password" id="pwCur" autocomplete="current-password"></label><label>New password<input type="password" id="pwNew" minlength="10" autocomplete="new-password" placeholder="At least 10 characters"></label></div><div class="actions"><span class="message" id="pwMsg"></span><button class="secondary" type="button" id="pwGo">Change password</button></div><p class="muted">Forgot your password one day? Set a recovery question now. You can then reset your own password on the sign-in page. Use your current password above to confirm.</p><div class="form-grid"><label>Recovery question<input id="rcQ" maxlength="120" placeholder="e.g. Name of my first school"></label><label>Answer<input id="rcA" autocomplete="off"></label></div><div class="actions"><span class="message" id="rcMsg"></span><button class="secondary" type="button" id="rcGo">Save recovery question</button></div></div>
<div class="panel form-panel"><h3>Lesson plan layout and printing</h3><div id="sStyle"></div></div>
<div class="panel form-panel"><h3>School logo and signature</h3><p class="muted">Choose a clear picture or a photo of your signature on white paper. The white background is removed, so it prints cleanly on the page.</p><div class="brand-grid">${tile('logo','School logo','No logo yet')}${tile('sign','Your signature','No signature yet')}</div></div>
<div class="panel form-panel"><h3>Term dates</h3><div class="form-grid"><label>Term opens<input type="date" id="sStart"></label><label>Term closes<input type="date" id="sEnd"></label><label>Mid-term break starts<input type="date" id="sBs"></label><label>Mid-term break ends<input type="date" id="sBe"></label><label class="wide">Public holidays and closures <small class="muted">One per line, date first: 2027-04-02 Good Friday</small><textarea id="sHol" rows="3" placeholder="2027-04-02 Good Friday"></textarea></label></div></div>
<div class="panel form-panel"><h3>My weekly timetable</h3><label>Curriculum<select id="sCur"><option value="CBC">CBC / CBE</option><option value="8-4-4">8-4-4</option></select></label>
<div class="tt-up"><b>Have your timetable as a PDF?</b><p class="muted">Upload it as a PDF or a clear, straight photo. The app reads your lessons for you. Only its text is kept, squeezed to a few KB. Photos are read on your phone and are never uploaded.</p><input type="file" id="ttFile" accept=".pdf,application/pdf,image/*"><p class="message" id="ttMsg"></p><div id="ttRev"></div>
<div class="tt-join"><b>Does your school share a timetable code?</b><div class="actions" style="justify-content:flex-start;gap:8px;margin-top:6px"><input id="jCode" maxlength="6" placeholder="6-letter code" style="max-width:170px;text-transform:uppercase"><button class="secondary" type="button" id="jGo">Find my lessons</button></div><div id="jOut"></div></div></div>
<p class="muted">Or build it yourself. Tap <b>Add lesson</b> under a day, then choose the time, the class and the learning area.</p><div id="sTT"></div></div>
<div class="panel form-panel"><h3>Morning reminder</h3><p class="muted">Get a reminder at 6:30 am on school days that tells you how many lessons you have today.</p><label class="bt-chk"><input type="checkbox" id="remOn"> Remind me every school morning</label><p class="message" id="remMsg"></p></div>
<div class="panel form-panel"><h3>For the head teacher or deputy: share one school timetable</h3><p class="muted">Upload the school's master timetable (PDF or photo) once. Teachers then type your school code in their own Settings and tap their name to get their lessons.</p><div id="shCur"></div><input type="file" id="shFile" accept=".pdf,application/pdf,image/*"><p class="message" id="shMsg"></p><div id="shOut"></div></div>
<div class="panel form-panel"><h3>Saving files</h3><div class="form-grid"><label>Save files as<select id="sFmt"><option value="pdf">PDF (best for printing and sharing)</option><option value="docx">Word (.docx, editable)</option></select></label></div><p class="muted" id="sFolderMsg"></p><div class="actions"><button class="secondary" type="button" id="sFolder">Choose my folder</button><button class="secondary hidden" type="button" id="sFolderClear">Use Downloads instead</button></div></div>
<div class="actions"><span class="message" id="sMsg"></span><button class="primary" type="button" id="sSave">Save settings</button></div>`,()=>loadSettingsPage());
const $s=s=>se.querySelector(s);
let TT={1:[],2:[],3:[],4:[],5:[]};
const curKey=()=>$s('#sCur').value,nrm=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const optList=(list,val,ph)=>`<option value="">${ph}</option>`+list.concat(val&&!list.includes(val)?[val]:[]).map(v=>`<option value="${esc(v)}"${v===val?' selected':''}>${esc(v)}</option>`).join('')+'<option value="__o">Other…</option>';
const gradesFor=()=>uniq((libIdx||[]).filter(e=>curOf(e)===curKey()).map(e=>e.grade)).sort((a,b)=>gOrder(a)-gOrder(b));
const subjectsFor=c=>uniq((libIdx||[]).filter(e=>curOf(e)===curKey()&&nrm(e.grade)===nrm(c)).map(e=>e.subject)).sort();
const ttRow=(d,k,r)=>`<div class="tt-row" data-d="${d}" data-k="${k}"><input type="time" class="tt-t" value="${esc(r.time||'')}" aria-label="Time"><select class="tt-c" aria-label="Class">${optList(gradesFor(),r.class_name,'Class')}</select><select class="tt-s" aria-label="Learning area">${optList(subjectsFor(r.class_name),r.subject,'Learning area')}</select><button type="button" class="tt-x" aria-label="Remove">✕</button></div>`;
function renderTT(){const host=$s('#sTT');
 host.innerHTML=DN.map((n,i)=>`<div class="tt-day"><b>${n}</b><div class="tt-items">${TT[i+1].map((r,k)=>ttRow(i+1,k,r)).join('')||'<small class="muted">No lessons yet.</small>'}</div><button type="button" class="secondary tt-add" data-d="${i+1}">+ Add lesson</button></div>`).join('');
 host.querySelectorAll('.tt-add').forEach(b=>b.onclick=()=>{const d=+b.dataset.d,last=TT[d][TT[d].length-1];TT[d].push({time:'',class_name:last?last.class_name:'',subject:''});renderTT()});
 host.querySelectorAll('.tt-row').forEach(row=>{const d=+row.dataset.d,k=+row.dataset.k,r=TT[d][k];
  row.querySelector('.tt-t').onchange=e=>{r.time=e.target.value};
  row.querySelector('.tt-c').onchange=e=>{let v=e.target.value;if(v==='__o')v=(prompt('Type the class, for example Grade 7')||'').trim();r.class_name=v;if(!subjectsFor(v).includes(r.subject))r.subject='';renderTT()};
  row.querySelector('.tt-s').onchange=e=>{let v=e.target.value;if(v==='__o')v=(prompt('Type the learning area, for example Mathematics')||'').trim();r.subject=v;renderTT()};
  row.querySelector('.tt-x').onclick=()=>{TT[d].splice(k,1);renderTT()}})}
$s('#sCur').onchange=renderTT;
const kb=n=>(n/1024).toFixed(1)+' KB';
function showReview(r,orig,packed,photo){const ms=$s('#ttMsg'),box=$s('#ttRev'),mine=r.lessons.filter(l=>l.mine).length;
 if(packed)ms.textContent=`Timetable kept as ${kb(packed)} (the ${photo?'photo':'PDF'} was ${kb(orig)}).`;else ms.textContent='';
 box.innerHTML=`<div class="tt-rev"><p><b>${r.lessons.length} lessons found.</b> ${r.teacher?'Teacher on the timetable: '+esc(r.teacher)+'. ':''}${r.fromSchool?'These are the lessons for your name in the school timetable.':r.matched?`Your name was found in ${mine} lessons, so only those are ticked.`:'Your name was not found in the file, so every lesson is ticked. Untick any that are not yours.'}${photo?' Photos can be misread, so check each lesson and use Add lesson for any that are missing.':''}</p><div class="tt-list">${r.lessons.map((l,i)=>`<label class="tt-li"><input type="checkbox" data-i="${i}"${l.pick?' checked':''}> ${DN[l.day-1].slice(0,3)} ${esc(l.time||'')} · ${esc(l.class_name)} · ${esc(l.subject)}</label>`).join('')}</div><button class="primary" type="button" id="ttUse">Add ticked lessons to my timetable</button></div>`;
 box.querySelector('#ttUse').onclick=()=>{const pick=[...box.querySelectorAll('input:checked')].map(c=>r.lessons[+c.dataset.i]);
  TT={1:[],2:[],3:[],4:[],5:[]};pick.forEach(l=>TT[l.day].push({time:l.time,class_name:l.class_name,subject:l.subject}));
  if(!$s('#sName').value.trim()&&r.teacher)$s('#sName').value=r.teacher;
  const sub=uniq(pick.map(l=>l.subject)),cl=uniq(pick.map(l=>l.class_name));
  box.innerHTML=`<p class="message">✔ ${pick.length} lessons added. You teach ${esc(sub.join(', ')||'-')} to ${esc(cl.join(', ')||'-')}. Check them below, then press Save settings.</p>`;renderTT()}}
async function readTT(f,name,ms){
 if(/\.pdf$/i.test(f.name)||f.type==='application/pdf'){await loadIndex();const buf=new Uint8Array(await f.arrayBuffer()),pages=await PGSIO.pdfPages(buf);
  if(!pages.some(p=>p.items.length>10))throw new Error('This PDF has no readable text, so it looks like a scan. Take a clear photo of it and upload the photo, or build your timetable below.');
  return {pages,orig:buf.length,photo:false}}
 if(/^image\//.test(f.type)||/\.(jpe?g|png|webp|heic)$/i.test(f.name)){await loadIndex();ms.textContent='Loading the picture reader (about 10 MB, only the first time)…';
  const pages=await PGOCR.read(f,p=>{ms.textContent='Reading the picture… '+Math.round(p*100)+'%'});return {pages,orig:f.size,photo:true}}
 throw new Error('Choose a PDF file or a photo (JPG or PNG).')}
async function parseTT(f,name,ms){const src=await readTT(f,name,ms),r=PGTT.parse(src.pages,{name,subjects:uniq((libIdx||[]).map(x=>x.subject))});
 if(!r.lessons.length)throw new Error(src.photo?'No lessons could be read from this photo. Use a straight, well-lit photo with the whole timetable in view, or build your timetable below.':'No lessons were found. The PDF needs the days Monday to Friday, the times, and the class and learning area in each box. You can build your timetable below instead.');
 return {...src,r}}
$s('#ttFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const ms=$s('#ttMsg');$s('#ttRev').innerHTML='';ms.textContent='Reading your timetable…';
 try{const {r,pages,orig,photo}=await parseTT(f,$s('#sName').value||P().full_name,ms),packed=await PGTT.pack(pages);try{await ST.kvSet('ttSource',{name:f.name,at:Date.now(),orig,packed})}catch{}
  showReview(r,orig,packed.length,photo)}catch(err){ms.textContent=friendly(err.message)}};
$s('#jGo').onclick=async()=>{const code=$s('#jCode').value.trim().toUpperCase(),box=$s('#jOut');if(code.length!==6){box.innerHTML='<p class="message">Type the 6-letter school code.</p>';return}box.innerHTML='<p class="muted">Looking…</p>';
 try{const r=await api('/school/'+code);if(!r.teachers.length){box.innerHTML='<p class="message">This timetable has no teacher names, so lessons cannot be matched to you.</p>';return}
  box.innerHTML=`<p><b>${esc(r.school_name||'School timetable')}</b>. Tap your name:</p><div class="chips">${r.teachers.map((t,i)=>`<button type="button" class="chip" data-i="${i}">${esc(t.name)} (${t.count})</button>`).join('')}</div>`;
  box.querySelectorAll('.chip').forEach(b=>b.onclick=()=>{const t=r.teachers[+b.dataset.i],ls=r.lessons.filter(l=>l.teacher.toLowerCase()===t.name.toLowerCase()).map(l=>({...l,mine:true,pick:true}));box.innerHTML='';showReview({lessons:ls,teacher:t.name,matched:true,fromSchool:true},0,0)})}
 catch(err){box.innerHTML=`<p class="message">${esc(friendly(err.message))}</p>`}};
function paintTile(k){const t=se.querySelector(`.brand-tile[data-k="${k}"]`),d=B.d||{},img=t.querySelector('.bt-img');
 img.classList.toggle('hidden',!d[k]);t.querySelector('.bt-empty').classList.toggle('hidden',!!d[k]);t.querySelector('.bt-rm').classList.toggle('hidden',!d[k]);if(d[k])img.src=d[k];t.querySelector('.bt-chk input').checked=d[k+'T']!==false}
async function applyBrand(k){const d=B.d;if(!d[k+'Raw']){delete d[k];delete d[k+'AR']}else{const o=await processImg(d[k+'Raw'],k,d[k+'T']!==false);d[k]=o.url;d[k+'AR']=o.ar}await ST.kvSet('brand',d);paintTile(k)}
se.querySelectorAll('.brand-tile').forEach(t=>{const k=t.dataset.k;
 t.querySelector('input[type=file]').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const img=await loadImg(await fileUrl(f));B.d[k+'Raw']=fit(img,800).toDataURL('image/png');B.d[k+'T']=t.querySelector('.bt-chk input').checked;await applyBrand(k);toast(k==='logo'?'Logo saved':'Signature saved');renderGuide()}catch(err){toast(friendly(err.message))}};
 t.querySelector('.bt-chk input').onchange=async e=>{B.d[k+'T']=e.target.checked;if(B.d[k+'Raw'])await applyBrand(k)};
 t.querySelector('.bt-rm').onclick=async()=>{delete B.d[k+'Raw'];await applyBrand(k);renderGuide()}});
async function renderGuide(){const tr=await ST.allTracks(),ok1=!!(P().full_name&&P().school_name),ok2=tr.length>0;
 const steps=[['Fill in your name and school, add your logo and signature, then set your term dates and weekly timetable (pick from the lists, or upload it as a PDF).',ok1,'st-settings','Settings'],['Pick a scheme of work and create your termly lesson plans.',ok2,'st-schemes','Schemes of work'],["Open Today's lessons to see each day's plan. Save daily, weekly, monthly or termly plans to your folder.",ok2,'st-today',"Today's lessons"]];
 const next=steps.findIndex(s=>!s[1]);
 se.querySelector('#gd').innerHTML='<h3>How it works</h3><ol class="guide-list">'+steps.map((s,i)=>`<li class="${s[1]?'done':i===next?'next':''}"><span class="gn">${s[1]?'✔':i+1}</span><div>${esc(s[0])}</div>${i>0?`<button type="button" class="secondary" data-g="${s[2]}">${esc(s[3])} →</button>`:''}</li>`).join('')+'</ol>';
 se.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>go(b.dataset.g))}
async function loadSettingsPage(){
 const st=await R.loadSettings(true),c=st.calendar||{};
 $s('#sName').value=P().full_name||'';$s('#sSchool').value=P().school_name||'';$s('#sTsc').value=P().tsc_number||'';api('/auth/recovery').then(r=>{$s('#rcQ').value=r.question||''}).catch(()=>{});styleCtl($s('#sStyle'));
 $s('#sStart').value=c.term_start||'';$s('#sEnd').value=c.term_end||'';$s('#sBs').value=c.break_start||'';$s('#sBe').value=c.break_end||'';$s('#sHol').value=c.holidays_text||'';
 await loadIndex();$s('#sCur').value=/8-4-4/.test(P().curriculum||'')?'8-4-4':'CBC';TT={1:[],2:[],3:[],4:[],5:[]};(st.timetable||[]).forEach(x=>{if(TT[x.day])TT[x.day]=(x.items||[]).map(i=>({time:i.time||'',class_name:i.class_name,subject:i.subject}))});renderTT();
 $s('#sFmt').value=PGF.fmt();paintTile('logo');paintTile('sign');folderMsg();renderGuide();remInit();shLoad()}
async function folderMsg(){const n=await PGF.folderName().catch(()=>'');$s('#sFolderMsg').textContent=PGF.canFolder()?(n?'Your files are saved into the folder: '+n+'. Each class gets its own sub-folder.':'Choose a folder once and every file you save goes there, in a sub-folder for each class.'):'On a phone, saved files go to your Downloads folder. You can move them from there.';$s('#sFolder').classList.toggle('hidden',!PGF.canFolder());$s('#sFolderClear').classList.toggle('hidden',!n)}
$s('#sFolder').onclick=async()=>{try{await PGF.chooseFolder();folderMsg()}catch(e){if(e&&e.name!=='AbortError')toast(friendly(e.message))}};
$s('#sFolderClear').onclick=async()=>{await PGF.clearFolder();folderMsg()};
$s('#sFmt').onchange=()=>PGF.setFmt($s('#sFmt').value);
$s('#sSave').onclick=async()=>{const msg=$s('#sMsg');msg.textContent='Saving…';
 try{const base=P(),b={full_name:$s('#sName').value.trim(),school_name:$s('#sSchool').value.trim(),country:base.country||'Kenya',curriculum:curKey()==='8-4-4'?'8-4-4':'CBC/CBE',level:base.level||'',subjects:uniq([1,2,3,4,5].flatMap(d=>TT[d].map(r=>r.subject).filter(Boolean))),classes:uniq([1,2,3,4,5].flatMap(d=>TT[d].map(r=>r.class_name).filter(Boolean))),academic_year:base.academic_year||'',tsc_number:$s('#sTsc').value.trim()};
  const pr=await api('/profile',{method:'PUT',body:JSON.stringify(b)});if(pr&&pr.tsc_saved===false)toast('Saved, but the TSC number could not be stored yet. Ask the administrator to run migration 0012.');profile={...base,...b,subjects_json:JSON.stringify(b.subjects),classes_json:JSON.stringify(b.classes)};
  const st0=await R.loadSettings(true),timetable=[1,2,3,4,5].map(d=>({day:d,items:TT[d].filter(r=>r.class_name&&r.subject).map(r=>({class_name:r.class_name,subject:r.subject,time:r.time||''}))}));
  await api('/settings',{method:'PUT',body:JSON.stringify({calendar:{term_start:$s('#sStart').value,term_end:$s('#sEnd').value,break_start:$s('#sBs').value,break_end:$s('#sBe').value,holidays_text:$s('#sHol').value},timetable,curriculum_notes:st0.curriculum_notes||''})});
  R.settings=await api('/settings');PGF.setFmt($s('#sFmt').value);msg.textContent='Saved.';toast('Settings saved');renderGuide()}catch(e){msg.textContent=friendly(e.message)}};

$s('#pwGo').onclick=async()=>{const m=$s('#pwMsg');m.textContent='';try{await api('/auth/change-password',{method:'POST',body:JSON.stringify({current:$s('#pwCur').value,password:$s('#pwNew').value})});m.textContent='✔ Password changed.';$s('#pwCur').value=$s('#pwNew').value=''}catch(e){m.textContent=friendly(e.message)}};
$s('#rcGo').onclick=async()=>{const m=$s('#rcMsg');m.textContent='';try{await api('/auth/recovery',{method:'PUT',body:JSON.stringify({question:$s('#rcQ').value,answer:$s('#rcA').value,current:$s('#pwCur').value})});m.textContent='✔ Recovery question saved.';$s('#rcA').value=''}catch(e){m.textContent=friendly(e.message)}};
/* ---- school timetable (head teacher) ---- */
let shPending=null;
async function shLoad(){const box=$s('#shCur');try{const m=await api('/school/mine');box.innerHTML=m.none?'':`<p class="message">✔ Published: code <b class="code">${esc(m.code)}</b> · ${m.count} lessons · ${m.teachers.length} teachers. Upload a new file below to update it.</p>`}catch{box.innerHTML=''}}
$s('#shFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const ms=$s('#shMsg'),out=$s('#shOut');out.innerHTML='';ms.textContent='Reading the timetable…';
 try{const {r,photo}=await parseTT(f,'',ms),named=r.lessons.filter(l=>l.teacher),ts=uniq(named.map(l=>l.teacher));shPending=r.lessons.map(l=>({day:l.day,time:l.time,class_name:l.class_name,subject:l.subject,teacher:l.teacher}));
  ms.textContent='';out.innerHTML=`<p><b>${r.lessons.length} lessons</b> found, ${named.length} with a teacher name (${ts.length} teachers: ${esc(ts.slice(0,12).join(', '))}${ts.length>12?'…':''}).${named.length<r.lessons.length/2?' Many lessons have no teacher name, so teachers may not find all of theirs.':''}${photo?' This was read from a photo, so mistakes are possible.':''}</p><button class="primary" type="button" id="shPub">Publish for my teachers</button>`;
  $s('#shPub').onclick=async()=>{ms.textContent='Publishing…';try{const p=await api('/school',{method:'POST',body:JSON.stringify({school_name:$s('#sSchool').value.trim()||P().school_name||'',lessons:shPending})});out.innerHTML=`<p class="message">✔ Published. Your school code is <b class="code">${esc(p.code)}</b>. Give it to your teachers. They open Settings, type it under My weekly timetable, and tap their name.</p>`;ms.textContent='';shLoad()}catch(err){ms.textContent=friendly(err.message)}}}
 catch(err){ms.textContent=friendly(err.message)}};
/* ---- morning reminder ---- */
const u8key=b=>{b=String(b).replace(/-/g,'+').replace(/_/g,'/');while(b.length%4)b+='=';const r=atob(b),u=new Uint8Array(r.length);for(let i=0;i<r.length;i++)u[i]=r.charCodeAt(i);return u};
async function remInit(){const cb=$s('#remOn'),m=$s('#remMsg');m.textContent='';
 if(!('serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window)){cb.disabled=true;m.textContent='Reminders are not available in this browser. On an iPhone, first add the app to your Home Screen, then open it from there.';return}
 try{const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();cb.checked=!!sub&&Notification.permission==='granted'}catch{}}
$s('#remOn').onchange=async e=>{const cb=e.target,m=$s('#remMsg');m.textContent='';
 try{const reg=await navigator.serviceWorker.ready;
  if(!cb.checked){const sub=await reg.pushManager.getSubscription();if(sub){try{await api('/push/unsubscribe',{method:'POST',body:JSON.stringify({endpoint:sub.endpoint})})}catch{}await sub.unsubscribe()}m.textContent='Reminder switched off.';return}
  const perm=await Notification.requestPermission();if(perm!=='granted'){cb.checked=false;m.textContent='Notifications are blocked. Allow notifications for this app in your phone or browser settings, then try again.';return}
  const k=await api('/push/key');if(!k.key){cb.checked=false;m.textContent='Morning reminders have not been switched on by the administrator yet.';return}
  let sub=await reg.pushManager.getSubscription();if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8key(k.key)});
  await api('/push/subscribe',{method:'POST',body:JSON.stringify({endpoint:sub.endpoint})});m.textContent='✔ You will get a reminder at 6:30 am on school days.'}
 catch(err){cb.checked=false;m.textContent=friendly(err.message)}};

/* ================= 2. SCHEMES OF WORK ================= */
let libIdx=null,loaded=null;const gradeCache={};
async function loadIndex(){if(!libIdx){let base=[],extra=[];try{const r=await fetch('/library/index.json');base=r.ok?await r.json():[]}catch{}try{const r=await fetch('/api/library/extra');extra=r.ok?await r.json():[]}catch{}libIdx=base.concat(Array.isArray(extra)?extra:[])}return libIdx}
async function libRows(id){const e=(libIdx||[]).find(x=>x.id===id);if(!e)throw new Error('Scheme not found.');
 if(e.x){if(!gradeCache[id]){const r=await fetch('/api/library/extra/'+encodeURIComponent(id));if(!r.ok)throw new Error('Could not load this scheme.');gradeCache[id]=await r.json()}return gradeCache[id]}
 if(!gradeCache[e.f]){const r=await fetch('/library/'+e.f+'.json');if(!r.ok)throw new Error('Could not load this scheme.');gradeCache[e.f]=await r.json()}return gradeCache[e.f][id]}
const sc=addPage('st-schemes','Schemes of work','📚 <span>Schemes of work</span>',`
<div class="page-heading"><p class="eyebrow">SCHEMES OF WORK</p><h1>Schemes of work</h1><p>Pick a ready scheme from the library, or upload your own. Add your class details, then save the scheme with your name, school logo and signature. One tap creates your termly lesson plans.</p></div>
<div class="panel form-panel"><h3>1. Choose a scheme</h3>
<div id="scMine"></div>
<div class="tp-tabs"><button type="button" class="secondary on" id="scTabLib">From the library</button><button type="button" class="secondary" id="scTabUp">Upload my own (Word or PDF)</button></div>
<div id="scLib"><div class="form-grid"><label>Curriculum<select id="lCurr"></select></label><label>Class / grade<select id="lGrade"></select></label><label>Learning area<select id="lSubject"></select></label><label>Term<select id="lTerm"></select></label><label>Edition<select id="lVer"></select></label></div><div class="q-bar-btns"><button type="button" class="primary" id="lUse">Use this scheme</button><button type="button" class="secondary" id="lDown">⬇ Download scheme (PDF or Word)</button></div></div>
<div id="scUp" class="hidden"><label>Your scheme of work<input id="uFile" type="file" accept=".docx,.pdf,application/pdf"></label><small class="muted">Word (.docx) or PDF tables with Week, Lesson, Strand, Sub-strand, Outcomes, Experiences, Resources and Assessment columns. Scanned photos cannot be read.</small></div>
<p class="message" id="scMsg1"></p><div id="scPrev" class="tp-prev"></div></div>
<div class="panel form-panel hidden" id="scStep2"><h3>2. Your class details</h3><div class="form-grid">
<label>Class<input id="cClass" list="cClasses" placeholder="e.g. Grade 7" autocomplete="off"></label><label>Learning area<input id="cSubject" list="cSubjects" placeholder="e.g. Mathematics" autocomplete="off"></label>
<label>Term<select id="cTerm"><option value="">-</option><option>Term 1</option><option>Term 2</option><option>Term 3</option></select></label><label>Term opens<input id="cStart" type="date"></label>
<label>No. of learners<input id="cLearners" type="number" min="0" max="300"></label><label>Lesson length (minutes)<input id="cDur" type="number" min="15" max="180" value="40"></label></div>
<datalist id="cClasses"></datalist><datalist id="cSubjects"></datalist>
<p class="muted" id="scPlan"></p>
<div class="q-bar-btns"><button class="secondary" type="button" id="scDoc">📄 Preview and save scheme of work</button><button class="primary" type="button" id="scMake">Create termly lesson plans</button></div><p class="message" id="scMsg2"></p><div id="scDone"></div></div>
<div class="section-head"><div><h2>My schemes</h2><p>Schemes you have saved on this phone.</p></div></div><div id="scList" class="doc-list"></div>`,()=>initSchemes());
const $c=s=>sc.querySelector(s);
const uniq=a=>[...new Set(a)];
const CUR={'CBC':'CBC / CBE','8-4-4':'8-4-4','Other':'Other'};
const curOf=e=>CUR[e.curriculum]?e.curriculum:'CBC';
const gOrder=g=>g.startsWith('PP')?-1:(/^Form/.test(g)?100:0)+(+g.replace(/\D/g,'')||50);
const inCur=()=>(libIdx||[]).filter(e=>curOf(e)===$c('#lCurr').value);
function fillCurr(){const have=['CBC','8-4-4','Other'].filter(c=>libIdx.some(e=>curOf(e)===c));$c('#lCurr').innerHTML=(have.length?have:['CBC']).map(c=>`<option value="${c}">${CUR[c]}</option>`).join('');fillGrade()}
function fillGrade(){$c('#lGrade').innerHTML=uniq(inCur().map(e=>e.grade)).sort((a,b)=>gOrder(a)-gOrder(b)).map(g=>`<option>${esc(g)}</option>`).join('');fillSubject()}
function fillSubject(){const g=$c('#lGrade').value;$c('#lSubject').innerHTML=uniq(inCur().filter(e=>e.grade===g).map(e=>e.subject)).sort().map(v=>`<option>${esc(v)}</option>`).join('');fillTerm()}
function fillTerm(){const g=$c('#lGrade').value,s=$c('#lSubject').value;$c('#lTerm').innerHTML=uniq(inCur().filter(e=>e.grade===g&&e.subject===s).map(e=>e.term)).sort().map(v=>`<option>${v}</option>`).join('');fillVer()}
function fillVer(){const g=$c('#lGrade').value,s=$c('#lSubject').value,t=$c('#lTerm').value;$c('#lVer').innerHTML=inCur().filter(e=>e.grade===g&&e.subject===s&&e.term===t).map(e=>`<option value="${e.id}">${esc((/^\d{4}$/.test(e.label)?'Edition '+e.label:e.label)||'Standard')} (${e.n} lessons)</option>`).join('')}
$c('#lCurr').onchange=fillGrade;$c('#lGrade').onchange=fillSubject;$c('#lSubject').onchange=fillTerm;$c('#lTerm').onchange=fillVer;
$c('#scTabLib').onclick=()=>{$c('#scLib').classList.remove('hidden');$c('#scUp').classList.add('hidden');$c('#scTabLib').classList.add('on');$c('#scTabUp').classList.remove('on')};
$c('#scTabUp').onclick=()=>{$c('#scUp').classList.remove('hidden');$c('#scLib').classList.add('hidden');$c('#scTabUp').classList.add('on');$c('#scTabLib').classList.remove('on')};
async function initSchemes(){const st=await R.loadSettings();if(!$c('#cStart').value)$c('#cStart').value=(st.calendar||{}).term_start||'';
 const tr=await ST.allTracks();const names=k=>uniq([...tr.map(t=>t[k]),...(st.timetable||[]).flatMap(d=>(d.items||[]).map(i=>i[k==='class_name'?'class_name':'subject']))]);
 $c('#cClasses').innerHTML=names('class_name').map(v=>`<option value="${esc(v)}">`).join('');$c('#cSubjects').innerHTML=names('subject').map(v=>`<option value="${esc(v)}">`).join('');
 await loadIndex();if(!$c('#lCurr').options.length)fillCurr();renderMine(st);renderList()}
function renderMine(st){const seen=new Set(),mine=((st&&st.timetable)||[]).flatMap(d=>d.items||[]).filter(i=>{const k=ST.tkey(i.class_name,i.subject);if(seen.has(k))return false;seen.add(k);return true}),box=$c('#scMine');
 if(!mine.length){box.innerHTML='';return}
 box.innerHTML='<p class="muted">Your classes from your timetable. Tap one to find its scheme:</p><div class="chips">'+mine.map((m,i)=>`<button type="button" class="chip" data-i="${i}">${esc(m.class_name)} · ${esc(m.subject)}</button>`).join('')+'</div>';
 box.querySelectorAll('.chip').forEach(b=>b.onclick=()=>{const m=mine[+b.dataset.i],n=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]/g,''),e=libIdx.find(e=>n(e.grade)===n(m.class_name)&&n(e.subject)===n(m.subject));
  $c('#scTabLib').click();if(!e){$c('#scMsg1').textContent='There is no ready scheme in the library for '+m.class_name+' '+m.subject+'. Use Upload my own.';return}
  $c('#lCurr').value=curOf(e);fillGrade();$c('#lGrade').value=e.grade;fillSubject();$c('#lSubject').value=e.subject;fillTerm();$c('#scMsg1').textContent='Now choose the term and press Use this scheme.'})}
function showLoaded(note){const rows=loaded.rows,wk=rows.map(r=>+r.week||0),H=t=>`<td><b>${t}</b></td>`;
 $c('#scMsg1').textContent=`${rows.length} lessons found, weeks ${Math.min(...wk)} to ${Math.max(...wk)}. ${note}`;
 $c('#scPrev').innerHTML=`<table class="ql-t"><tr>${H('Wk')}${H('Ls')}${H('Strand')}${H('Sub-strand')}${H('Outcome')}</tr>`+rows.slice(0,5).map(r=>`<tr><td>${esc(r.week)}</td><td>${esc(r.lesson)}</td><td>${esc(ln(r.strand).join(' '))}</td><td>${esc(ln(r.sub_strand).join(' '))}</td><td>${esc((S.sloLines(r.slo)||[])[0]||'')}</td></tr>`).join('')+(rows.length>5?`<tr><td colspan="5" class="muted">… and ${rows.length-5} more lessons</td></tr>`:'')+'</table>';
 $c('#scStep2').classList.remove('hidden');$c('#scDone').innerHTML='';updPlan();$c('#scStep2').scrollIntoView({behavior:'smooth',block:'start'})}
$c('#lUse').onclick=async()=>{const id=$c('#lVer').value;if(!id){$c('#scMsg1').textContent='There is no scheme in the library for that choice.';return}
 $c('#scMsg1').textContent='Loading…';
 try{const rows=await libRows(id),e=libIdx.find(x=>x.id===id);loaded={rows,label:`${e.grade} ${e.subject} ${e.term}${e.label?' ('+e.label+')':''}`};
  $c('#cClass').value=e.grade.replace(/^PP(\d)/,'PP $1');$c('#cSubject').value=e.subject;$c('#cTerm').value=e.term;showLoaded('From the library.')}catch(err){$c('#scMsg1').textContent=friendly(err.message)}};
$c('#lDown').onclick=async()=>{const id=$c('#lVer').value;if(!id){$c('#scMsg1').textContent='There is no scheme in the library for that choice.';return}
 $c('#scMsg1').textContent='Preparing the scheme…';
 try{const rows=await libRows(id),e=libIdx.find(x=>x.id===id);$c('#scMsg1').textContent='';
  const m=schemeModel({rows,term:e.term,learners:0},e.grade,e.subject);m.header[1]=PGSD.classLine(e.grade,e.subject,e.term,P().academic_year);
  R.showModal(m,meta('scheme',e.grade,e.subject,e.term,rows.length,`Scheme of work ${e.grade} ${e.subject}`))}
 catch(err){$c('#scMsg1').textContent=friendly(err.message)}};
$c('#uFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;$c('#scMsg1').textContent='Reading your scheme…';
 try{const r=await PGSIO.readFile(f);if(r.rows.length<3)throw new Error('No lesson table was found in this file. Check that it has Week, Lesson, Strand, Sub-strand and Outcomes columns.');
  loaded={rows:r.rows,label:'Uploaded: '+f.name};const d=PGSIO.detect(f.name,r.head,r.meta);
  if(d.grade)$c('#cClass').value=d.grade;if(d.subject)$c('#cSubject').value=d.subject;if(d.term)$c('#cTerm').value=d.term;
  showLoaded('Read from '+(r.kind==='pdf'?'the PDF':'the Word file')+(d.grade||d.subject||d.term?'. The class, learning area and term were filled in from the file. Please check them.':'.'))}
 catch(err){loaded=null;$c('#scStep2').classList.add('hidden');$c('#scPrev').innerHTML='';$c('#scMsg1').textContent=friendly(err.message)}};
const det=()=>({c:$c('#cClass').value.trim(),s:$c('#cSubject').value.trim()});
async function updPlan(){if(!loaded)return;const {c,s}=det(),st=await R.loadSettings(),p=$c('#scPlan'),start=$c('#cStart').value;
 if(!c||!s||!start){p.textContent='Enter the class, learning area and the date the term opens to see your lesson dates.';return}
 try{const tr={...L.blank(c,s),language:''},items=S.buildTerm(loaded.rows,L.ctxFor(tr,st,{term_start:start})),f=items[0],l=items[items.length-1],late=items.filter(i=>i.after_term).length;
  const onTT=(st.timetable||[]).some(d=>(d.items||[]).some(i=>ST.tkey(i.class_name,i.subject)===ST.tkey(c,s)));
  p.textContent=`${items.length} lesson plans from ${R.longDate(f.date)} to ${R.longDate(l.date)}.`+(late?` ${late} fall after your term closing date.`:'')+(onTT?'':' This class is not on your timetable yet, so lessons are placed on the first days of each week. Add it under Settings to use your real lesson days.')}catch(e){p.textContent=friendly(e.message)}}
['cClass','cSubject','cStart'].forEach(id=>$c('#'+id).addEventListener('change',updPlan));
const trackLike=()=>({rows:loaded.rows,term:$c('#cTerm').value,learners:Math.min(300,Math.max(0,parseInt($c('#cLearners').value)||0))});
$c('#scDoc').onclick=()=>{const {c,s}=det();if(!c||!s){$c('#scMsg2').textContent='Enter the class and the learning area first.';return}$c('#scMsg2').textContent='';
 const tr=trackLike();R.showModal(schemeModel(tr,c,s),meta('scheme',c,s,tr.term,tr.rows.length,`Scheme of work ${c} ${s}`))};
$c('#scMake').onclick=async()=>{const {c,s}=det(),btn=$c('#scMake'),msg=$c('#scMsg2');
 if(!c||!s){msg.textContent='Enter the class and the learning area.';return}if(!$c('#cStart').value){msg.textContent='Enter the date the term opens.';return}
 if((await ST.lessons(c,s)).length&&!confirm('This class already has lesson plans. Replace the plans on the same dates? Your remarks are kept.'))return;
 btn.disabled=true;msg.textContent='Creating your lesson plans…';
 try{const tr=await L.trackFor(c,s,{rows:loaded.rows,label:loaded.label,scheme_text:S.rowsToText(loaded.rows).slice(0,60000),term:$c('#cTerm').value,term_start:$c('#cStart').value,learners:trackLike().learners,duration:Math.min(180,Math.max(15,parseInt($c('#cDur').value)||40))});
  const out=await L.createAll(tr,$c('#cStart').value);msg.textContent='';
  $c('#scDone').innerHTML=`<div class="panel q-bar"><div><b>✔ ${out.length} lesson plans are ready</b><small class="muted">${esc(c)} · ${esc(s)} · ${esc(R.longDate(out[0].date))} to ${esc(R.longDate(out[out.length-1].date))}. They now appear in Today's lessons on their dates.</small></div><div class="q-bar-btns"><button class="primary" id="dToday" type="button">Open today's lessons</button><button class="secondary" id="dPlans" type="button">Lesson plans</button></div></div>`;
  $c('#dToday').onclick=()=>go('st-today');$c('#dPlans').onclick=()=>{plKeep=c+'|||'+s;go('st-plans')};renderList()}
 catch(e){msg.textContent=friendly(e.message)}finally{btn.disabled=false}};
async function renderList(){const tr=(await ST.allTracks()).filter(t=>t.rows&&t.rows.length),box=$c('#scList');
 if(!tr.length){box.innerHTML='<p class="muted">No schemes yet. Choose one above.</p>';return}
 box.innerHTML=tr.map((t,i)=>`<div class="doc-row"><div class="doc-symbol">📚</div><div class="doc-meta"><b>${esc(t.class_name)} · ${esc(t.subject)}</b><small>${esc(t.term||'')}${t.term?' · ':''}${t.rows.length} lessons${t.label?' · '+esc(t.label):''}</small></div><div class="doc-actions"><button data-v="${i}">Scheme</button><button data-p="${i}">Plans</button><button data-x="${i}">Delete</button></div></div>`).join('');
 box.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{const t=tr[+b.dataset.v];R.showModal(schemeModel(t,t.class_name,t.subject),meta('scheme',t.class_name,t.subject,t.term,t.rows.length,`Scheme of work ${t.class_name} ${t.subject}`))});
 box.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const t=tr[+b.dataset.p];plKeep=t.class_name+'|||'+t.subject;go('st-plans')});
 box.querySelectorAll('[data-x]').forEach(b=>b.onclick=async()=>{const t=tr[+b.dataset.x];if(!confirm(`Delete the scheme and all lesson plans for ${t.class_name} ${t.subject} from this phone? Files you already saved are not affected.`))return;await ST.delTrack(t.class_name,t.subject);renderList()})}

/* ================= 3. LESSON PLANS ================= */
let plKeep='';
const pl=addPage('st-plans','Lesson plans','✎ <span>Lesson plans</span>',`
<div class="page-heading"><p class="eyebrow">LESSON PLANS</p><h1>Lesson plans</h1><p>Choose a class and a period. Save the daily, weekly, monthly or termly lesson plans to your folder, or share them.</p></div>
<div class="panel form-panel" id="plBody"></div>`,()=>loadPlans());
const $p=s=>pl.querySelector(s);let plBar=null;
async function loadPlans(){const host=$p('#plBody'),tr=await ST.allTracks();if(!tr.filter(t=>t.class_name&&t.subject).length){noClass(host);plBar=null;return}
 if(!plBar||!host.querySelector('#plSel')){host.innerHTML=`<div id="plStyle"></div><label>Class and learning area<select id="plSel"></select></label><div id="plPeriod"></div><div id="plSum" class="muted"></div><div class="q-bar-btns"><button class="primary" id="plSave" type="button">⬇ Save to my folder</button><button class="secondary" id="plView" type="button">Preview, PDF or Word</button><button class="secondary" id="plShare" type="button">↗ Share</button></div><label class="bt-chk"><input type="checkbox" id="plCover"> Add a cover page (contents of the file)</label><div id="plList" class="pl-list"></div>
 <details class="q-more"><summary>Need a lesson on a different topic?</summary><div class="form-grid"><label>Lesson date<input type="date" id="pcDate"></label><label class="wide">Topic or request<textarea id="pcReq" rows="2" maxlength="600" placeholder="e.g. Adding mixed fractions, with group work"></textarea></label></div><div class="actions"><span class="message" id="pcMsg"></span><button class="secondary" type="button" id="pcGo">Write this lesson</button></div></details>`;
  plBar=periodBar($p('#plPeriod'),showPlans);styleCtl($p('#plStyle'));$p('#plSel').onchange=showPlans;$p('#plSave').onclick=()=>doPlans('save');$p('#plView').onclick=()=>doPlans('view');$p('#plShare').onclick=()=>doPlans('share');$p('#pcGo').onclick=customLesson;$p('#pcDate').value=today()}
 await classSelect($p('#plSel'),plKeep,true);plKeep='';showPlans()}
const oneSel=()=>$p('#plSel').value;
async function showPlans(){const {all,pd,items}=await scopeOf($p('#plSel'),plBar),flat=items.flatMap(i=>i.ls.map(l=>({i,l}))).sort((a,b)=>a.l.date<b.l.date?-1:a.l.date>b.l.date?1:(a.i.c+a.i.s)<(b.i.c+b.i.s)?-1:1);
 $p('#plCover').checked=pd.kind==='month'||pd.kind==='term'||all;
 $p('#plSum').textContent=flat.length?`${flat.length} lesson plan${flat.length>1?'s':''} · ${pd.label}`:`No lesson plans for ${pd.label}.`;
 $p('#plList').innerHTML=flat.map((x,n)=>`<button type="button" class="q-hist" data-n="${n}"><b>${all?esc(x.i.c+' · '+x.i.s)+' · ':''}Lesson ${x.l.lesson_no}${x.l.week_no?' · Week '+x.l.week_no:''}</b><small>${esc(R.longDate(x.l.date))}</small><span>${esc(x.l.content.sub_strand||x.l.request||'')} ${tagOf(x.l)}</span></button>`).join('');
 $p('#plList').querySelectorAll('.q-hist').forEach(b=>b.onclick=()=>{const x=flat[+b.dataset.n];R.showModal(R.lessonModel(x.l,P()),meta('lesson-plan',x.i.c,x.i.s,x.l.term,1,`Lesson plan ${x.l.lesson_no} ${x.i.c} ${x.i.s}`))})}
async function doPlans(how){const {all,pd,items}=await scopeOf($p('#plSel'),plBar),used=items.filter(i=>i.ls.length);if(!used.length){toast('There are no lesson plans in this period.');return}
 const ms=[];used.forEach(i=>ms.push(...i.ls.map(l=>R.lessonModel(l,P()))));if($p('#plCover').checked)ms.unshift(coverModel('plans',pd,used));
 const name=all?'All classes':used[0].c+' '+used[0].s,n=used.reduce((a,i)=>a+i.ls.length,0);ms[0].file=`Lesson plans ${name} - ${pd.file}`;
 const mt=meta('lesson-plan',all?'':used[0].c,all?'':used[0].s,used[0].tr&&used[0].tr.term,n,`Lesson plans ${name} (${pd.label})`);
 if(how==='view')R.showModal(ms,mt);else if(how==='share')R.shareDoc(ms,PGF.fmt(),mt);else saveDoc(ms,mt,name)}
async function customLesson(){const [c,s]=$p('#plSel').value.split('|||');if(c==='*'){$p('#pcMsg').textContent='Choose one class first.';return}const _x=0,date=$p('#pcDate').value,req=$p('#pcReq').value.trim(),msg=$p('#pcMsg'),b=$p('#pcGo');
 if(!date){msg.textContent='Choose the lesson date.';return}if(req.length<4){msg.textContent='Write the topic or request.';return}
 b.disabled=true;msg.textContent='Writing the lesson…';
 try{await L.ai(c,s,date,req,null);msg.textContent='Done. The lesson is saved for '+R.longDate(date)+'.';$p('#pcReq').value='';showPlans()}catch(e){msg.textContent=friendly(e.message)}finally{b.disabled=false}}

/* ================= 4. TODAY'S LESSONS ================= */
const td=addPage('st-today',"Today's lessons","📅 <span>Today's lessons</span>",`
<div class="page-heading"><p class="eyebrow">TODAY</p><h1>Today's lessons</h1><p>The lesson plans from your termly plan, for the day you choose. Tap a lesson to open it or save it.</p></div>
<div class="panel form-panel"><div class="t-bar"><button class="secondary" id="tPrev" type="button">◀</button><input id="tDate" type="date"><button class="secondary" id="tNext" type="button">▶</button><button class="secondary" id="tToday" type="button">Today</button></div>
<div class="q-bar-btns"><button class="primary" id="tSaveDay" type="button">⬇ Save this day's plans</button><button class="secondary" id="tSaveWeek" type="button">⬇ Save this week's plans</button></div><div id="tList" style="margin-top:12px"></div></div>`,()=>loadToday());
const $t=s=>td.querySelector(s);
const slotsFor=(date,st)=>{const dow=R.parse(date).getDay(),day=(st.timetable||[]).find(x=>x.day===dow);return (day&&day.items)||[]};
async function dayLessons(from,to){return (await ST.lessonsBetween(from,to)).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:(a.class_name+a.subject)<(b.class_name+b.subject)?-1:1)}
async function loadToday(){const st=await R.loadSettings(true);if(!$t('#tDate').value)$t('#tDate').value=today();const date=$t('#tDate').value,box=$t('#tList');
 const slotsToday=slotsFor(date,st),timeOf=l=>(slotsToday.find(i=>ST.tkey(i.class_name,i.subject)===ST.tkey(l.class_name,l.subject))||{}).time||'',ls=(await dayLessons(date,date)).sort((a,b)=>{const x=timeOf(a)||'99',y=timeOf(b)||'99';return x<y?-1:x>y?1:0}),have=new Set(ls.map(l=>ST.tkey(l.class_name,l.subject))),missing=slotsFor(date,st).filter(i=>!have.has(ST.tkey(i.class_name,i.subject)));
 const seen=new Set(),miss=missing.filter(i=>{const k=ST.tkey(i.class_name,i.subject);if(seen.has(k))return false;seen.add(k);return true});
 let h=`<h3 class="t-day">${esc(R.longDate(date))}</h3>`;
 if(!ls.length&&!miss.length){const tr=await ST.allTracks();h+=tr.length?`<p class="muted">${R.isTeaching(date,st.calendar)?'No lessons are planned for this day.':'This is not a teaching day in your calendar (weekend, holiday, break or outside term).'}</p>`:'<div class="empty-card"><b>No lesson plans yet</b><p class="muted">Create your termly lesson plans first. They will then show here on their dates.</p><button class="primary" id="tGoSch" type="button">Go to Schemes of work</button></div>'}
 h+=ls.map((l,i)=>`<div class="t-row"><div><b>${timeOf(l)?esc(timeOf(l))+' · ':''}${esc(l.class_name)} · ${esc(l.subject)}</b><small class="muted">Lesson ${l.lesson_no}${l.week_no?' · Week '+l.week_no:''}${l.content.sub_strand?' · '+esc(l.content.sub_strand):''}</small>${tagOf(l)}</div><div class="t-btns"><div class="q-bar-btns"><button class="primary" data-o="${i}" type="button">Open</button><button class="secondary" data-s="${i}" type="button">⬇ Save</button></div><div class="q-bar-btns">${l.status==='missed'?(l.shifted?'':`<button class="secondary" data-u="${i}" type="button">Undo</button>`):`<button class="secondary ok" data-t="${i}" type="button">${l.status==='taught'?'✔ Taught (undo)':'✔ Taught'}</button><button class="secondary no" data-n="${i}" type="button">✖ Not taught</button>`}</div></div></div>`).join('');
 h+=miss.map(i=>`<div class="t-row"><div><b>${i.time?esc(i.time)+' · ':''}${esc(i.class_name)} · ${esc(i.subject)}</b><small class="muted">No lesson plan yet. Create the termly plan for this class.</small></div><button class="secondary" data-m="1" type="button">Create plan</button></div>`).join('');
 box.innerHTML=h;const g=box.querySelector('#tGoSch');if(g)g.onclick=()=>go('st-schemes');
 box.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>go('st-schemes'));
 box.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{const l=ls[+b.dataset.o];R.showModal(R.lessonModel(l,P()),meta('lesson-plan',l.class_name,l.subject,l.term,1,`Lesson plan ${l.lesson_no} ${l.class_name} ${l.subject}`))});
 box.querySelectorAll('[data-t]').forEach(b=>b.onclick=async()=>{const l=ls[+b.dataset.t];if(l.status==='taught'){delete l.status;if(l.content.remark==='Taught')l.content.remark=''}else{l.status='taught';if(!l.content.remark||/^Not taught/.test(l.content.remark))l.content.remark='Taught'}await ST.putLesson(l.class_name,l.subject,l);loadToday()});
 box.querySelectorAll('[data-u]').forEach(b=>b.onclick=async()=>{const l=ls[+b.dataset.u];delete l.status;l.content.remark='';await ST.putLesson(l.class_name,l.subject,l);loadToday()});
 box.querySelectorAll('[data-n]').forEach(b=>b.onclick=async()=>{const l=ls[+b.dataset.n],why=prompt('Why was this lesson not taught? You can leave this empty.');if(why===null)return;
  if(confirm('Move this lesson and all the lessons after it to the next lesson days?\n\nOK = move the plan forward\nCancel = only mark it as not taught')){const n=await shiftPlan(l.class_name,l.subject,l.date,why.trim());toast(n+' lessons moved forward.')}
  else{l.status='missed';l.content.remark='Not taught'+(why.trim()?': '+why.trim():'');await ST.putLesson(l.class_name,l.subject,l)}loadToday()});
 box.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{const l=ls[+b.dataset.s];saveDoc(R.lessonModel(l,P()),meta('lesson-plan',l.class_name,l.subject,l.term,1,`Lesson plan ${l.lesson_no} ${l.class_name} ${l.subject}`),l.class_name+' '+l.subject)})}
async function saveRange(from,to,label){const ls=await dayLessons(from,to);if(!ls.length){toast('There are no lesson plans for '+label+'.');return}
 const ms=lessonModels(ls,P(),`Lesson plans ${label}`);saveDoc(ms,meta('lesson-plan','','',ls[0].term,ls.length,`Lesson plans (${label})`),'')}
$t('#tSaveDay').onclick=()=>{const d=$t('#tDate').value||today();saveRange(d,d,d)};
$t('#tSaveWeek').onclick=()=>{const w=R.weekDays($t('#tDate').value||today());saveRange(w[0],w[4],'Week of '+w[0])};
$t('#tDate').onchange=loadToday;
const stepDay=n=>{const d=R.parse($t('#tDate').value||today());d.setDate(d.getDate()+n);$t('#tDate').value=R.fmt(d);loadToday()};
$t('#tPrev').onclick=()=>stepDay(-1);$t('#tNext').onclick=()=>stepDay(1);$t('#tToday').onclick=()=>{$t('#tDate').value=today();loadToday()};

/* ================= 5. RECORDS OF WORK ================= */
const rc=addPage('st-records','Records of work','📋 <span>Records of work</span>',`
<div class="page-heading"><p class="eyebrow">RECORDS OF WORK</p><h1>Records of work</h1><p>Every lesson plan feeds your record of work. After teaching, type a short remark beside the lesson. Then save the daily, weekly, monthly or termly record.</p></div>
<div class="panel form-panel" id="rcBody"></div>`,()=>loadRecords());
const $r=s=>rc.querySelector(s);let rcBar=null;
async function loadRecords(){const host=$r('#rcBody'),tr=await ST.allTracks();if(!tr.filter(t=>t.class_name&&t.subject).length){noClass(host);rcBar=null;return}
 if(!rcBar||!host.querySelector('#rcSel')){host.innerHTML=`<label>Class and learning area<select id="rcSel"></select></label><div id="rcPeriod"></div><div class="q-bar-btns"><button class="primary" id="rcSave" type="button">⬇ Save to my folder</button><button class="secondary" id="rcView" type="button">Preview, PDF or Word</button><button class="secondary" id="rcShare" type="button">↗ Share</button></div><label class="bt-chk"><input type="checkbox" id="rcCover"> Add a cover page (contents of the file)</label><div id="rcTable"></div>`;
  rcBar=periodBar($r('#rcPeriod'),showRecords);$r('#rcSel').onchange=showRecords;$r('#rcSave').onclick=()=>doRec('save');$r('#rcView').onclick=()=>doRec('view');$r('#rcShare').onclick=()=>doRec('share')}
 await classSelect($r('#rcSel'),null,true);showRecords()}
async function showRecords(){const {all,pd,items}=await scopeOf($r('#rcSel'),rcBar),flat=items.flatMap(i=>i.ls.map(l=>({i,l}))).sort((a,b)=>a.l.date<b.l.date?-1:a.l.date>b.l.date?1:(a.i.c+a.i.s)<(b.i.c+b.i.s)?-1:1);
 $r('#rcCover').checked=pd.kind==='month'||pd.kind==='term'||all;
 $r('#rcTable').innerHTML=flat.length?`<p class="muted">${flat.length} lesson${flat.length>1?'s':''} · ${esc(pd.label)}</p><div class="adm-scroll"><table class="adm-t"><tr><th>Wk</th><th>Date</th>${all?'<th>Class</th>':''}<th>Sub-strand / topic</th><th>Remark (what was taught)</th></tr>${flat.map(x=>`<tr><td>${x.l.week_no||''}</td><td>${esc(fd(x.l.date))}</td>${all?`<td>${esc(x.i.c+' · '+x.i.s)}</td>`:''}<td>${esc(x.l.content.sub_strand||'')}</td><td><input class="rr" data-c="${esc(x.i.c)}" data-s="${esc(x.i.s)}" data-d="${esc(x.l.date)}" maxlength="300" value="${esc(x.l.content.remark||'')}" placeholder="e.g. Taught"></td></tr>`).join('')}</table></div>`:`<p class="muted">No lessons in ${esc(pd.label)}.</p>`;
 $r('#rcTable').querySelectorAll('.rr').forEach(i=>i.onchange=async()=>{const l=await ST.getLesson(i.dataset.c,i.dataset.s,i.dataset.d);if(!l)return;l.content.remark=i.value.slice(0,300);await ST.putLesson(i.dataset.c,i.dataset.s,l);toast('Saved')})}
async function doRec(how){const {all,pd,items}=await scopeOf($r('#rcSel'),rcBar),used=items.filter(i=>i.ls.length);if(!used.length){toast('There are no lessons in this period.');return}
 const ms=used.map(i=>recModel(i.c,i.s,i.tr,i.ls,pd));if($r('#rcCover').checked)ms.unshift(coverModel('records',pd,used));
 const name=all?'All classes':used[0].c+' '+used[0].s,n=used.reduce((a,i)=>a+i.ls.length,0);ms[0].file=`Records of work ${name} - ${pd.file}`;
 const mt=meta('record',all?'':used[0].c,all?'':used[0].s,used[0].tr&&used[0].tr.term,n,`Records of work ${name} (${pd.label})`);
 if(how==='view')R.showModal(ms,mt);else if(how==='share')R.shareDoc(ms,PGF.fmt(),mt);else saveDoc(ms,mt,name)}

/* ================= help, tour and page hints ================= */
const HINTS={'st-settings':'Step 1 of 3. Fill this in once. Then go to Schemes of work.','st-schemes':'Step 2 of 3. Choose a scheme, check your class details, then press Create termly lesson plans.','st-plans':'Your termly plans are here. Choose a period, then save them to your folder.','st-today':'Step 3 of 3. Your lessons for the day appear here from your termly plan.','st-records':'Type a short remark after each lesson, then save your record of work.'};
Object.entries(HINTS).forEach(([k,t])=>{const h=PAGES[k].sec.querySelector('.page-heading');if(h)h.insertAdjacentHTML('afterend',`<div class="step-hint">💡 ${esc(t)}</div>`)});
const FAQ=[
['What do I do first?','Open Settings. Type your name and school, add your school logo and your signature, enter your term dates, and write your weekly timetable. Then press Save settings.'],
['How do I get my lesson plans?','Go to Schemes of work. Choose a scheme from the library (class, learning area and term), press Use this scheme, check the details, then press Create termly lesson plans. All your lesson plans for the term are made at once.'],
['Where do I see today\'s lessons?','Open Today\'s lessons. Each lesson plan appears on its date. Tap Open to read it or Save to keep a copy. You can also save the whole day or the whole week.'],
['How do I save daily, weekly, monthly or termly plans?','Open Lesson plans, choose the class, then tap Daily, Weekly, Monthly or Termly and pick the date. Press Save to my folder. Records of work works the same way.'],
['A lesson is missing, or it is on the wrong day.','The lesson days come from your timetable. Open Settings and check the day, time, class and learning area for that lesson. Then create the termly lesson plans again. Your remarks are kept.'],
['Where do my saved files go?','On a computer you can choose a folder in Settings and each class gets its own sub-folder. On a phone, files go to your Downloads folder. Saved files lists everything you have saved.'],
['My logo or signature looks wrong.','Use a clear picture or a photo on plain white paper in good light. If parts of the logo disappear, untick Remove the white background under it. You can remove a picture and upload another one at any time.'],
['I changed phones or cleared my browser.','Your lessons, logo and signature are kept on the device. Before you change phones, open My phone and backup and save a backup file, then restore it on the new phone.'],
['My scheme is not in the library.','Choose Upload my own on the Schemes of work page and add your Word or PDF scheme. Then continue in the same way.']];
const hp=addPage('st-help','Help','❓ <span>Help</span>',`<div class="page-heading"><p class="eyebrow">HELP</p><h1>How to use the app</h1><p>Three steps: set up, create your termly plans, then use them every day.</p></div>
<div class="panel"><ol class="guide-list"><li><span class="gn">1</span><div><b>Settings.</b> Your name, school, logo, signature, term dates and timetable. Do this once.</div></li><li><span class="gn">2</span><div><b>Schemes of work.</b> Pick a scheme and create your termly lesson plans.</div></li><li><span class="gn">3</span><div><b>Every day.</b> Open Today's lessons, then save your lesson plans and records of work daily, weekly, monthly or termly.</div></li></ol><div class="q-bar-btns" style="margin-top:12px"><button class="primary" type="button" id="hTour">Show the welcome tour</button></div></div>
<div class="panel form-panel"><h3>Common questions</h3>${FAQ.map(([q,a])=>`<details class="q-more"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
<div class="panel form-panel"><h3>Still stuck?</h3><p class="muted">Use Contact developer in the menu and tell us what you were trying to do.</p></div>`);
const TOUR=[['👋','Welcome','This app makes your schemes of work, lesson plans and records of work for you, using your name, school logo and signature.'],['⚙','Step 1: Settings','Type your name and school. Add your logo and signature, your term dates and your weekly timetable. You only do this once.'],['📚','Step 2: Schemes of work','Choose a scheme from the library, check your class details and press Create termly lesson plans. The whole term is made in one tap.'],['📅','Step 3: Use it every day','Today\'s lessons shows each day\'s plan. Save daily, weekly, monthly or termly lesson plans and records of work to your folder.']];
function tour(){let i=0;const ov=document.createElement('div');ov.className='tour-ov';document.body.appendChild(ov);
 const done=async go2=>{ov.remove();try{await ST.kvSet('tour',1)}catch{}if(go2)go('st-settings')};
 const draw=()=>{const [ic,t,x]=TOUR[i],last=i===TOUR.length-1;ov.innerHTML=`<div class="tour-card"><div class="tour-ic">${ic}</div><h2>${esc(t)}</h2><p>${esc(x)}</p><div class="tour-dots">${TOUR.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}</div><div class="q-bar-btns">${i?'<button class="secondary" id="tBack" type="button">Back</button>':'<button class="secondary" id="tSkip" type="button">Skip</button>'}<button class="primary" id="tNext2" type="button">${last?'Start with Settings':'Next'}</button></div></div>`;
  const b=ov.querySelector('#tBack'),sk=ov.querySelector('#tSkip');if(b)b.onclick=()=>{i--;draw()};if(sk)sk.onclick=()=>done(false);ov.querySelector('#tNext2').onclick=()=>last?done(true):(i++,draw())};draw()}
hp.querySelector('#hTour').onclick=tour;


async function backupNudge(tr){if(!tr.length)return;let last=0,first=0,snooze=0;try{last=(await ST.kvGet('lastBackup'))||0;first=(await ST.kvGet('firstUse'))||0;snooze=(await ST.kvGet('backupSnooze'))||0}catch{}
 const now=Date.now();if(!first){first=now;try{await ST.kvSet('firstUse',first)}catch{}}
 if(now-(last||first)<(last?30:14)*864e5||now<snooze||document.querySelector('#bkBar'))return;
 const bar=document.createElement('div');bar.id='bkBar';bar.className='banner';bar.innerHTML=`<span>💾 ${last?'It has been a month since your last backup.':'You have not saved a backup yet.'} Save one now so you never lose your lesson plans.</span><button class="primary" id="bkNow" type="button">Save backup</button><button class="secondary" id="bkLater" type="button">Later</button>`;
 document.querySelector('.topbar').after(bar);
 bar.querySelector('#bkNow').onclick=async()=>{const o=await ST.exportAll();PGF.download(new Blob([JSON.stringify(o)],{type:'application/json'}),'TeacherPro-backup-'+today()+'.json');await ST.kvSet('lastBackup',Date.now());bar.remove();toast('Backup saved. Keep the file somewhere safe, for example in Google Drive.')};
 bar.querySelector('#bkLater').onclick=async()=>{await ST.kvSet('backupSnooze',Date.now()+7*864e5);bar.remove()}}

/* ================= navigation and start ================= */
function buildNav(){
 document.querySelectorAll('.sidebar .nav[data-page="home"],.sidebar .nav[data-page="create"],.sidebar .nav[data-page="library"],.sidebar .nav[data-page="profile"]').forEach(n=>n.remove());
 const pb=document.querySelector('.planbox');if(pb)pb.remove();
 const labs=document.querySelectorAll('.sidebar .side-label'),acct=labs[1];if(labs[0])labs[0].textContent='MY WORK';
 const mk=(key,html,fn)=>{const b=document.createElement('button');b.className='nav';b.dataset.page=key;b.innerHTML=html;b.onclick=fn||(()=>go(key));acct.before(b)};
 Object.entries(PAGES).forEach(([k,p])=>mk(k,p.label));
 mk('library','▤ <span>Saved files</span>')}
buildNav();
async function start(){
 try{const p=await api('/profile');profile=p.profile||{}}catch{}
 await B.load();
 let tr=[];try{tr=await ST.allTracks()}catch{}
 go(!(P().full_name&&P().school_name)?'st-settings':tr.length?'st-today':'st-schemes');
 let seen=1;try{seen=await ST.kvGet('tour')}catch{}if(!seen&&!tr.length)tour();backupNudge(tr)}
const _show=window.showApp;
window.showApp=function(){_show.apply(this,arguments);start()};
})();
