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
async function classSelect(sel,keep){const tr=(await ST.allTracks()).filter(t=>t.class_name&&t.subject),prev=keep||sel.value;
 sel.innerHTML=tr.map(t=>`<option value="${esc(t.class_name)}|||${esc(t.subject)}">${esc(tkLabel(t))}</option>`).join('');if(prev&&[...sel.options].some(o=>o.value===prev))sel.value=prev;return tr}
const noClass=(host)=>{host.innerHTML='<div class="empty-card"><b>No lesson plans yet</b><p class="muted">Create your termly lesson plans from a scheme of work first. They will then appear here and in Today\'s lessons.</p><button class="primary" type="button" id="goSch">Go to Schemes of work</button></div>';host.querySelector('#goSch').onclick=()=>go('st-schemes')};
const lessonModels=(ls,p,file)=>{const ms=ls.map(l=>R.lessonModel(l,p));if(ms.length)ms[0].file=file;return ms};
function recModel(c,s,tr,ls,pd){const m=R.recordModel({track:{term:tr&&tr.term,learners:tr&&tr.learners},rows:L.recordRows(ls)},c,s,P());
 m.title=({day:'DAILY',week:'WEEKLY',month:'MONTHLY',term:'TERMLY'})[pd.kind]+' RECORDS OF WORK';if(pd.kind!=='term')m.header.push('Period: '+pd.label);m.file=`Records of work ${c} ${s} - ${pd.file}`;return m}
function schemeModel(tr,c,s){const p=P(),H=t=>({t,b:true,fill:'F1F5FA'});
 const rows=[['Wk','Ls','Strand','Sub-strand / topic','Specific learning outcomes','Learning experiences','Key inquiry questions','Resources','Assessment','Remarks'].map(H)];
 (tr.rows||[]).forEach(r=>rows.push([{t:String(r.week||'')},{t:String(r.lesson||'')},{t:ln(r.strand).join(' ')},{t:ln(r.sub_strand).join(' ')},{t:(S.sloLines(r.slo)||[]).join('\n'),bul:1},{t:ln(r.exp).join('\n'),bul:1},{t:ln(r.kiq).join('\n'),bul:1},{t:ln(r.res).join('\n'),bul:1},{t:ln(r.ass).join('\n'),bul:1},{t:''}]));
 return {title:'SCHEME OF WORK',landscape:true,compact:true,header:[(p.school_name||'SCHOOL NAME').toUpperCase(),`${c} | ${s}${tr.term?' | '+tr.term:''}`,`Teacher: ${p.full_name||'-'}${tr.learners?' | No. of learners: '+tr.learners:''}`],tables:[{cols:[3.5,3.5,9,12,19,20,12,10,8,6],rows}],file:`Scheme of work ${c} ${s}${tr.term?' '+tr.term:''}`,...R.brand(p)}}
const meta=(kind,c,s,term,count,title)=>({kind,title,class_name:c,subject:s,term:term||'',count:count||1});

/* ================= 1. SETTINGS ================= */
const DN=['Monday','Tuesday','Wednesday','Thursday','Friday'];
const tile=(k,t,hint)=>`<div class="brand-tile" data-k="${k}"><b>${t}</b><div class="checker"><img alt="" class="bt-img hidden"><span class="bt-empty muted">${hint}</span></div><label class="bt-up secondary">Choose picture<input type="file" accept="image/*" hidden></label><label class="bt-chk"><input type="checkbox" checked> Remove the white background</label><button type="button" class="text-btn bt-rm hidden">Remove</button></div>`;
const se=addPage('st-settings','Settings','⚙ <span>Settings</span>',`
<div class="page-heading"><p class="eyebrow">START HERE</p><h1>Settings</h1><p>Set these up once. Your name, school, logo and signature appear on every scheme of work, lesson plan and record of work you save.</p></div>
<div class="panel guide" id="gd"></div>
<div class="panel form-panel"><h3>Teacher and school</h3><div class="form-grid"><label>Your full name<input id="sName" autocomplete="name" placeholder="e.g. Mr. Geoffrey Kelvin"></label><label>School<input id="sSchool" placeholder="School name"></label></div></div>
<div class="panel form-panel"><h3>School logo and signature</h3><p class="muted">Choose a clear picture or a photo of your signature on white paper. The white background is removed, so it prints cleanly on the page.</p><div class="brand-grid">${tile('logo','School logo','No logo yet')}${tile('sign','Your signature','No signature yet')}</div></div>
<div class="panel form-panel"><h3>Term dates</h3><div class="form-grid"><label>Term opens<input type="date" id="sStart"></label><label>Term closes<input type="date" id="sEnd"></label><label>Mid-term break starts<input type="date" id="sBs"></label><label>Mid-term break ends<input type="date" id="sBe"></label><label class="wide">Public holidays and closures <small class="muted">One per line, date first: 2027-04-02 Good Friday</small><textarea id="sHol" rows="3" placeholder="2027-04-02 Good Friday"></textarea></label></div></div>
<div class="panel form-panel"><h3>My weekly timetable</h3><p class="muted">Write each lesson on its own line as <b>Class | Learning area</b>, for example <b>Grade 7 | Mathematics</b>. A class with two lessons a week appears on two days. Your lesson plans are placed on these days.</p><div class="form-grid" id="sTT"></div></div>
<div class="panel form-panel"><h3>Saving files</h3><div class="form-grid"><label>Save files as<select id="sFmt"><option value="pdf">PDF (best for printing and sharing)</option><option value="docx">Word (.docx, editable)</option></select></label></div><p class="muted" id="sFolderMsg"></p><div class="actions"><button class="secondary" type="button" id="sFolder">Choose my folder</button><button class="secondary hidden" type="button" id="sFolderClear">Use Downloads instead</button></div></div>
<div class="actions"><span class="message" id="sMsg"></span><button class="primary" type="button" id="sSave">Save settings</button></div>`,()=>loadSettingsPage());
const $s=s=>se.querySelector(s);
$s('#sTT').innerHTML=DN.map((d,i)=>`<label>${d}<textarea id="sD${i+1}" rows="4" placeholder="Grade 7 | Mathematics&#10;Grade 8 | Mathematics"></textarea></label>`).join('');
function paintTile(k){const t=se.querySelector(`.brand-tile[data-k="${k}"]`),d=B.d||{},img=t.querySelector('.bt-img');
 img.classList.toggle('hidden',!d[k]);t.querySelector('.bt-empty').classList.toggle('hidden',!!d[k]);t.querySelector('.bt-rm').classList.toggle('hidden',!d[k]);if(d[k])img.src=d[k];t.querySelector('.bt-chk input').checked=d[k+'T']!==false}
async function applyBrand(k){const d=B.d;if(!d[k+'Raw']){delete d[k];delete d[k+'AR']}else{const o=await processImg(d[k+'Raw'],k,d[k+'T']!==false);d[k]=o.url;d[k+'AR']=o.ar}await ST.kvSet('brand',d);paintTile(k)}
se.querySelectorAll('.brand-tile').forEach(t=>{const k=t.dataset.k;
 t.querySelector('input[type=file]').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const img=await loadImg(await fileUrl(f));B.d[k+'Raw']=fit(img,800).toDataURL('image/png');B.d[k+'T']=t.querySelector('.bt-chk input').checked;await applyBrand(k);toast(k==='logo'?'Logo saved':'Signature saved');renderGuide()}catch(err){toast(friendly(err.message))}};
 t.querySelector('.bt-chk input').onchange=async e=>{B.d[k+'T']=e.target.checked;if(B.d[k+'Raw'])await applyBrand(k)};
 t.querySelector('.bt-rm').onclick=async()=>{delete B.d[k+'Raw'];await applyBrand(k);renderGuide()}});
async function renderGuide(){const tr=await ST.allTracks(),ok1=!!(P().full_name&&P().school_name),ok2=tr.length>0;
 const steps=[['Fill in your name and school, add your logo and signature, then set your term dates and weekly timetable.',ok1,'st-settings','Settings'],['Pick a scheme of work and create your termly lesson plans.',ok2,'st-schemes','Schemes of work'],["Open Today's lessons to see each day's plan. Save daily, weekly, monthly or termly plans to your folder.",ok2,'st-today',"Today's lessons"]];
 const next=steps.findIndex(s=>!s[1]);
 se.querySelector('#gd').innerHTML='<h3>How it works</h3><ol class="guide-list">'+steps.map((s,i)=>`<li class="${s[1]?'done':i===next?'next':''}"><span class="gn">${s[1]?'✔':i+1}</span><div>${esc(s[0])}</div>${i>0?`<button type="button" class="secondary" data-g="${s[2]}">${esc(s[3])} →</button>`:''}</li>`).join('')+'</ol>';
 se.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>go(b.dataset.g))}
async function loadSettingsPage(){
 const st=await R.loadSettings(true),c=st.calendar||{};
 $s('#sName').value=P().full_name||'';$s('#sSchool').value=P().school_name||'';
 $s('#sStart').value=c.term_start||'';$s('#sEnd').value=c.term_end||'';$s('#sBs').value=c.break_start||'';$s('#sBe').value=c.break_end||'';$s('#sHol').value=c.holidays_text||'';
 for(let d=1;d<=5;d++){const day=(st.timetable||[]).find(x=>x.day===d);$s('#sD'+d).value=((day&&day.items)||[]).map(i=>i.class_name+' | '+i.subject).join('\n')}
 $s('#sFmt').value=PGF.fmt();paintTile('logo');paintTile('sign');folderMsg();renderGuide()}
async function folderMsg(){const n=await PGF.folderName().catch(()=>'');$s('#sFolderMsg').textContent=PGF.canFolder()?(n?'Your files are saved into the folder: '+n+'. Each class gets its own sub-folder.':'Choose a folder once and every file you save goes there, in a sub-folder for each class.'):'On a phone, saved files go to your Downloads folder. You can move them from there.';$s('#sFolder').classList.toggle('hidden',!PGF.canFolder());$s('#sFolderClear').classList.toggle('hidden',!n)}
$s('#sFolder').onclick=async()=>{try{await PGF.chooseFolder();folderMsg()}catch(e){if(e&&e.name!=='AbortError')toast(friendly(e.message))}};
$s('#sFolderClear').onclick=async()=>{await PGF.clearFolder();folderMsg()};
$s('#sFmt').onchange=()=>PGF.setFmt($s('#sFmt').value);
$s('#sSave').onclick=async()=>{const msg=$s('#sMsg');msg.textContent='Saving…';
 try{const base=P(),b={full_name:$s('#sName').value.trim(),school_name:$s('#sSchool').value.trim(),country:base.country||'Kenya',curriculum:base.curriculum||'CBC/CBE',level:base.level||'',subjects:JSON.parse(base.subjects_json||'[]'),classes:JSON.parse(base.classes_json||'[]'),academic_year:base.academic_year||''};
  await api('/profile',{method:'PUT',body:JSON.stringify(b)});profile={...base,...b,subjects_json:JSON.stringify(b.subjects),classes_json:JSON.stringify(b.classes)};
  const st0=await R.loadSettings(true),timetable=[1,2,3,4,5].map(d=>({day:d,items:$s('#sD'+d).value.split('\n').map(l=>l.split(/\s*[|,]\s*/)).filter(a=>a.length>=2&&a[0].trim()&&a[1].trim()).map(a=>({class_name:a[0].trim(),subject:a.slice(1).join(', ').trim()}))}));
  await api('/settings',{method:'PUT',body:JSON.stringify({calendar:{term_start:$s('#sStart').value,term_end:$s('#sEnd').value,break_start:$s('#sBs').value,break_end:$s('#sBe').value,holidays_text:$s('#sHol').value},timetable,curriculum_notes:st0.curriculum_notes||''})});
  R.settings=await api('/settings');PGF.setFmt($s('#sFmt').value);msg.textContent='Saved.';toast('Settings saved');renderGuide()}catch(e){msg.textContent=friendly(e.message)}};

/* ================= 2. SCHEMES OF WORK ================= */
let libIdx=null,loaded=null;const gradeCache={};
async function loadIndex(){if(!libIdx){let base=[],extra=[];try{const r=await fetch('/library/index.json');base=r.ok?await r.json():[]}catch{}try{const r=await fetch('/api/library/extra');extra=r.ok?await r.json():[]}catch{}libIdx=base.concat(Array.isArray(extra)?extra:[])}return libIdx}
async function libRows(id){const e=(libIdx||[]).find(x=>x.id===id);if(!e)throw new Error('Scheme not found.');
 if(e.x){if(!gradeCache[id]){const r=await fetch('/api/library/extra/'+encodeURIComponent(id));if(!r.ok)throw new Error('Could not load this scheme.');gradeCache[id]=await r.json()}return gradeCache[id]}
 if(!gradeCache[e.f]){const r=await fetch('/library/'+e.f+'.json');if(!r.ok)throw new Error('Could not load this scheme.');gradeCache[e.f]=await r.json()}return gradeCache[e.f][id]}
const sc=addPage('st-schemes','Schemes of work','📚 <span>Schemes of work</span>',`
<div class="page-heading"><p class="eyebrow">SCHEMES OF WORK</p><h1>Schemes of work</h1><p>Pick a ready scheme from the library, or upload your own. Add your class details, then save the scheme with your name, school logo and signature. One tap creates your termly lesson plans.</p></div>
<div class="panel form-panel"><h3>1. Choose a scheme</h3>
<div class="tp-tabs"><button type="button" class="secondary on" id="scTabLib">From the library</button><button type="button" class="secondary" id="scTabUp">Upload my own (Word or PDF)</button></div>
<div id="scLib"><div class="form-grid"><label>Curriculum<select id="lCurr"></select></label><label>Class / grade<select id="lGrade"></select></label><label>Learning area<select id="lSubject"></select></label><label>Term<select id="lTerm"></select></label><label>Edition<select id="lVer"></select></label></div><button type="button" class="primary" id="lUse">Use this scheme</button></div>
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
 await loadIndex();if(!$c('#lCurr').options.length)fillCurr();renderList()}
function showLoaded(note){const rows=loaded.rows,wk=rows.map(r=>+r.week||0),H=t=>`<td><b>${t}</b></td>`;
 $c('#scMsg1').textContent=`${rows.length} lessons found, weeks ${Math.min(...wk)} to ${Math.max(...wk)}. ${note}`;
 $c('#scPrev').innerHTML=`<table class="ql-t"><tr>${H('Wk')}${H('Ls')}${H('Strand')}${H('Sub-strand')}${H('Outcome')}</tr>`+rows.slice(0,5).map(r=>`<tr><td>${esc(r.week)}</td><td>${esc(r.lesson)}</td><td>${esc(ln(r.strand).join(' '))}</td><td>${esc(ln(r.sub_strand).join(' '))}</td><td>${esc((S.sloLines(r.slo)||[])[0]||'')}</td></tr>`).join('')+(rows.length>5?`<tr><td colspan="5" class="muted">… and ${rows.length-5} more lessons</td></tr>`:'')+'</table>';
 $c('#scStep2').classList.remove('hidden');$c('#scDone').innerHTML='';updPlan();$c('#scStep2').scrollIntoView({behavior:'smooth',block:'start'})}
$c('#lUse').onclick=async()=>{const id=$c('#lVer').value;if(!id){$c('#scMsg1').textContent='There is no scheme in the library for that choice.';return}
 $c('#scMsg1').textContent='Loading…';
 try{const rows=await libRows(id),e=libIdx.find(x=>x.id===id);loaded={rows,label:`${e.grade} ${e.subject} ${e.term}${e.label?' ('+e.label+')':''}`};
  $c('#cClass').value=e.grade.replace(/^PP(\d)/,'PP $1');$c('#cSubject').value=e.subject;$c('#cTerm').value=e.term;showLoaded('From the library.')}catch(err){$c('#scMsg1').textContent=friendly(err.message)}};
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
 if(!plBar||!host.querySelector('#plSel')){host.innerHTML=`<label>Class and learning area<select id="plSel"></select></label><div id="plPeriod"></div><div id="plSum" class="muted"></div><div class="q-bar-btns"><button class="primary" id="plSave" type="button">⬇ Save to my folder</button><button class="secondary" id="plView" type="button">Preview, PDF or Word</button><button class="secondary" id="plShare" type="button">↗ Share</button></div><div id="plList" class="pl-list"></div>
 <details class="q-more"><summary>Need a lesson on a different topic?</summary><div class="form-grid"><label>Lesson date<input type="date" id="pcDate"></label><label class="wide">Topic or request<textarea id="pcReq" rows="2" maxlength="600" placeholder="e.g. Adding mixed fractions, with group work"></textarea></label></div><div class="actions"><span class="message" id="pcMsg"></span><button class="secondary" type="button" id="pcGo">Write this lesson</button></div></details>`;
  plBar=periodBar($p('#plPeriod'),showPlans);$p('#plSel').onchange=showPlans;$p('#plSave').onclick=()=>doPlans('save');$p('#plView').onclick=()=>doPlans('view');$p('#plShare').onclick=()=>doPlans('share');$p('#pcGo').onclick=customLesson;$p('#pcDate').value=today()}
 await classSelect($p('#plSel'),plKeep);plKeep='';showPlans()}
async function plData(){const [c,s]=$p('#plSel').value.split('|||'),pd=plBar.get(),tr=await ST.getTrack(c,s),ls=(await ST.lessons(c,s)).filter(l=>l.date>=pd.from&&l.date<=pd.to);return {c,s,pd,tr,ls}}
async function showPlans(){const {c,s,pd,ls}=await plData();
 $p('#plSum').textContent=ls.length?`${ls.length} lesson plan${ls.length>1?'s':''} · ${pd.label}`:`No lesson plans for ${pd.label}.`;
 $p('#plList').innerHTML=ls.map(l=>`<button type="button" class="q-hist" data-d="${esc(l.date)}"><b>Lesson ${l.lesson_no}${l.week_no?' · Week '+l.week_no:''}</b><small>${esc(R.longDate(l.date))}</small><span>${esc(l.content.sub_strand||l.request||'')}</span></button>`).join('');
 $p('#plList').querySelectorAll('.q-hist').forEach(b=>b.onclick=()=>{const l=ls.find(x=>x.date===b.dataset.d);R.showModal(R.lessonModel(l,P()),meta('lesson-plan',c,s,l.term,1,`Lesson plan ${l.lesson_no} ${c} ${s}`))})}
async function doPlans(how){const {c,s,pd,tr,ls}=await plData();if(!ls.length){toast('There are no lesson plans in this period.');return}
 const ms=lessonModels(ls,P(),`Lesson plans ${c} ${s} - ${pd.file}`),mt=meta('lesson-plan',c,s,tr&&tr.term,ls.length,`Lesson plans ${c} ${s} (${pd.label})`);
 if(how==='view')R.showModal(ms,mt);else if(how==='share')R.shareDoc(ms,PGF.fmt(),mt);else saveDoc(ms,mt,c+' '+s)}
async function customLesson(){const [c,s]=$p('#plSel').value.split('|||'),date=$p('#pcDate').value,req=$p('#pcReq').value.trim(),msg=$p('#pcMsg'),b=$p('#pcGo');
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
 const ls=await dayLessons(date,date),have=new Set(ls.map(l=>ST.tkey(l.class_name,l.subject))),missing=slotsFor(date,st).filter(i=>!have.has(ST.tkey(i.class_name,i.subject)));
 const seen=new Set(),miss=missing.filter(i=>{const k=ST.tkey(i.class_name,i.subject);if(seen.has(k))return false;seen.add(k);return true});
 let h=`<h3 class="t-day">${esc(R.longDate(date))}</h3>`;
 if(!ls.length&&!miss.length){const tr=await ST.allTracks();h+=tr.length?`<p class="muted">${R.isTeaching(date,st.calendar)?'No lessons are planned for this day.':'This is not a teaching day in your calendar (weekend, holiday, break or outside term).'}</p>`:'<div class="empty-card"><b>No lesson plans yet</b><p class="muted">Create your termly lesson plans first. They will then show here on their dates.</p><button class="primary" id="tGoSch" type="button">Go to Schemes of work</button></div>'}
 h+=ls.map((l,i)=>`<div class="t-row"><div><b>${esc(l.class_name)} · ${esc(l.subject)}</b><small class="muted">Lesson ${l.lesson_no}${l.week_no?' · Week '+l.week_no:''}${l.content.sub_strand?' · '+esc(l.content.sub_strand):''}</small></div><div class="q-bar-btns"><button class="primary" data-o="${i}" type="button">Open</button><button class="secondary" data-s="${i}" type="button">⬇ Save</button></div></div>`).join('');
 h+=miss.map(i=>`<div class="t-row"><div><b>${esc(i.class_name)} · ${esc(i.subject)}</b><small class="muted">No lesson plan yet. Create the termly plan for this class.</small></div><button class="secondary" data-m="1" type="button">Create plan</button></div>`).join('');
 box.innerHTML=h;const g=box.querySelector('#tGoSch');if(g)g.onclick=()=>go('st-schemes');
 box.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>go('st-schemes'));
 box.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{const l=ls[+b.dataset.o];R.showModal(R.lessonModel(l,P()),meta('lesson-plan',l.class_name,l.subject,l.term,1,`Lesson plan ${l.lesson_no} ${l.class_name} ${l.subject}`))});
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
 if(!rcBar||!host.querySelector('#rcSel')){host.innerHTML=`<label>Class and learning area<select id="rcSel"></select></label><div id="rcPeriod"></div><div class="q-bar-btns"><button class="primary" id="rcSave" type="button">⬇ Save to my folder</button><button class="secondary" id="rcView" type="button">Preview, PDF or Word</button><button class="secondary" id="rcShare" type="button">↗ Share</button></div><div id="rcTable"></div>`;
  rcBar=periodBar($r('#rcPeriod'),showRecords);$r('#rcSel').onchange=showRecords;$r('#rcSave').onclick=()=>doRec('save');$r('#rcView').onclick=()=>doRec('view');$r('#rcShare').onclick=()=>doRec('share')}
 await classSelect($r('#rcSel'));showRecords()}
async function rcData(){const [c,s]=$r('#rcSel').value.split('|||'),pd=rcBar.get(),tr=await ST.getTrack(c,s),ls=(await ST.lessons(c,s)).filter(l=>l.date>=pd.from&&l.date<=pd.to);return {c,s,pd,tr,ls}}
async function showRecords(){const {c,s,pd,ls}=await rcData();
 $r('#rcTable').innerHTML=ls.length?`<p class="muted">${ls.length} lesson${ls.length>1?'s':''} · ${esc(pd.label)}</p><div class="adm-scroll"><table class="adm-t"><tr><th>Wk</th><th>Date</th><th>Sub-strand / topic</th><th>Remark (what was taught)</th></tr>${ls.map(l=>`<tr><td>${l.week_no||''}</td><td>${esc(fd(l.date))}</td><td>${esc(l.content.sub_strand||'')}</td><td><input class="rr" data-d="${esc(l.date)}" maxlength="300" value="${esc(l.content.remark||'')}" placeholder="e.g. Taught"></td></tr>`).join('')}</table></div>`:`<p class="muted">No lessons in ${esc(pd.label)}.</p>`;
 $r('#rcTable').querySelectorAll('.rr').forEach(i=>i.onchange=async()=>{const l=await ST.getLesson(c,s,i.dataset.d);if(!l)return;l.content.remark=i.value.slice(0,300);await ST.putLesson(c,s,l);toast('Saved')})}
async function doRec(how){const {c,s,pd,tr,ls}=await rcData();if(!ls.length){toast('There are no lessons in this period.');return}
 const m=recModel(c,s,tr,ls,pd),mt=meta('record',c,s,tr&&tr.term,ls.length,`Records of work ${c} ${s} (${pd.label})`);
 if(how==='view')R.showModal(m,mt);else if(how==='share')R.shareDoc(m,PGF.fmt(),mt);else saveDoc(m,mt,c+' '+s)}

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
 go(!(P().full_name&&P().school_name)?'st-settings':tr.length?'st-today':'st-schemes')}
const _show=window.showApp;
window.showApp=function(){_show.apply(this,arguments);start()};
})();
