(()=>{
const R=PGR,S=PGS,ST=PGStore,L=PGL,esc=R.esc,P=()=>(typeof profile==='object'&&profile)||{};
let libIdx=null,loaded=null;
async function loadIndex(){if(!libIdx){let base=[],extra=[];try{const r=await fetch('/library/index.json');base=r.ok?await r.json():[]}catch{}try{const r=await fetch('/api/library/extra');extra=r.ok?await r.json():[]}catch{}libIdx=base.concat(Array.isArray(extra)?extra:[])}return libIdx}
const gradeCache={};
async function libRows(id){const e=(libIdx||[]).find(x=>x.id===id);if(!e)throw new Error('Scheme not found.');if(e.x){if(!gradeCache[id]){const r=await fetch('/api/library/extra/'+encodeURIComponent(id));if(!r.ok)throw new Error('Could not load this scheme.');gradeCache[id]=await r.json()}return gradeCache[id]}if(!gradeCache[e.f]){const r=await fetch('/library/'+e.f+'.json');if(!r.ok)throw new Error('Could not load this scheme.');gradeCache[e.f]=await r.json()}return gradeCache[e.f][id]}
/* ---------- page ---------- */
const sec=R.addPage('term','Term plan','📚 <span>Term plan</span>',`
<div class="page-heading"><p class="eyebrow">NO AI NEEDED</p><h1>Scheme of work to lesson plans</h1><p>Pick a built-in scheme or upload your own (Word or PDF). The app turns every scheme row into a lesson plan and a record of work, instantly, with no AI limits. Everything is kept on your phone.</p></div>
<div class="panel form-panel tp-steps">
<h3>1. Class</h3><div class="form-grid">
<label>Class<input id="tClass" list="tClasses" placeholder="e.g. Grade 7, Grade 10 or Form 3" autocomplete="off"></label>
<label>Learning area<input id="tSubject" list="tSubjects" placeholder="e.g. Mathematics" autocomplete="off"></label>
<label>Term opens<input id="tStart" type="date"></label>
<label>No. of learners<input id="tLearners" type="number" min="0" max="300"></label>
<label>Lesson length (minutes)<input id="tDur" type="number" min="15" max="180" value="40"></label>
<label>Term<select id="tTerm"><option value="">-</option><option>Term 1</option><option>Term 2</option><option>Term 3</option></select></label></div>
<datalist id="tClasses"></datalist><datalist id="tSubjects"></datalist>
<h3>2. Scheme of work</h3>
<div class="tp-tabs"><button type="button" class="secondary on" id="tabLib">Built-in library</button><button type="button" class="secondary" id="tabUp">Upload my scheme (Word or PDF)</button></div>
<div id="paneLib"><div class="form-grid"><label>Curriculum<select id="lCurr"></select></label><label>Class / grade<select id="lGrade"></select></label><label>Learning area<select id="lSubject"></select></label><label>Term<select id="lTerm"></select></label><label>Version<select id="lVer"></select></label></div><button type="button" class="secondary" id="lUse">Use this scheme</button></div>
<div id="paneUp" class="hidden"><label>Your scheme of work<input id="uFile" type="file" accept=".docx,.pdf,application/pdf"></label><small class="muted">Word (.docx) or PDF tables with Week, Lesson, Strand, Sub-strand, Outcomes, Experiences, Resources and Assessment columns. The class, learning area and term are read from the top of the file. For an old .doc file, open it in Word and Save As .docx. Scanned PDFs (photos) cannot be read.</small></div>
<p class="message" id="tMsg2"></p><div id="tPrev" class="tp-prev"></div>
<h3>3. Create</h3><p class="muted" id="tPlan">Choose a scheme first.</p>
<div class="actions"><span class="message" id="tMsg3"></span><button class="primary" type="button" id="tGo" disabled>✦ Create all lesson plans and records of work</button></div>
<div id="tDone"></div></div>`,()=>init(),'quick');
const $=s=>sec.querySelector(s);

async function init(){
 const st=await R.loadSettings();if(!$('#tStart').value)$('#tStart').value=(st.calendar||{}).term_start||'';
 try{const tr=await ST.allTracks();const u=k=>[...new Set(tr.map(t=>t[k]))];$('#tClasses').innerHTML=u('class_name').map(v=>`<option value="${esc(v)}">`).join('');$('#tSubjects').innerHTML=u('subject').map(v=>`<option value="${esc(v)}">`).join('')}catch{}
 const idx=await loadIndex();if(!$('#lCurr').options.length){fillCurr(idx)}
}
const uniq=a=>[...new Set(a)];
const CUR_NAMES={'CBC':'CBC / CBE','8-4-4':'8-4-4','Other':'Other'};
const curOf=e=>CUR_NAMES[e.curriculum]?e.curriculum:'CBC';
const gOrder=g=>g.startsWith('PP')?-1:(/^Form/.test(g)?100:0)+(+g.replace(/\D/g,'')||50);
const inCur=()=>(libIdx||[]).filter(e=>curOf(e)===$('#lCurr').value);
function fillCurr(idx){const have=['CBC','8-4-4','Other'].filter(c=>idx.some(e=>curOf(e)===c));$('#lCurr').innerHTML=(have.length?have:['CBC']).map(c=>`<option value="${c}">${CUR_NAMES[c]}</option>`).join('');fillGrade()}
function fillGrade(){const idx=inCur();$('#lGrade').innerHTML=uniq(idx.map(e=>e.grade)).sort((a,b)=>gOrder(a)-gOrder(b)).map(g=>`<option>${esc(g)}</option>`).join('');fillSubject()}
function fillSubject(){const idx=inCur(),g=$('#lGrade').value;$('#lSubject').innerHTML=uniq(idx.filter(e=>e.grade===g).map(e=>e.subject)).sort().map(v=>`<option>${esc(v)}</option>`).join('');fillTerm()}
function fillTerm(){const idx=inCur(),g=$('#lGrade').value,s=$('#lSubject').value;$('#lTerm').innerHTML=uniq(idx.filter(e=>e.grade===g&&e.subject===s).map(e=>e.term)).sort().map(v=>`<option>${v}</option>`).join('');fillVer()}
function fillVer(){const idx=inCur(),g=$('#lGrade').value,s=$('#lSubject').value,t=$('#lTerm').value;$('#lVer').innerHTML=idx.filter(e=>e.grade===g&&e.subject===s&&e.term===t).map(e=>`<option value="${e.id}">${esc((/^\d{4}$/.test(e.label)?'Edition '+e.label:e.label)||'Standard')} (${e.n} lessons)</option>`).join('')}
$('#lCurr').onchange=fillGrade;
$('#lGrade').onchange=fillSubject;$('#lSubject').onchange=fillTerm;$('#lTerm').onchange=fillVer;
$('#tabLib').onclick=()=>{$('#paneLib').classList.remove('hidden');$('#paneUp').classList.add('hidden');$('#tabLib').classList.add('on');$('#tabUp').classList.remove('on')};
$('#tabUp').onclick=()=>{$('#paneUp').classList.remove('hidden');$('#paneLib').classList.add('hidden');$('#tabUp').classList.add('on');$('#tabLib').classList.remove('on')};

function showLoaded(label){
 const rows=loaded.rows,wk=rows.map(r=>r.week),first=rows[0];
 $('#tMsg2').textContent=`${rows.length} lessons found, weeks ${Math.min(...wk)} to ${Math.max(...wk)}. ${label}`;
 $('#tPrev').innerHTML=`<table class="ql-t"><tr><td><b>Wk</b></td><td><b>Ls</b></td><td><b>Strand</b></td><td><b>Sub-strand</b></td><td><b>Outcome</b></td></tr>`+rows.slice(0,6).map(r=>`<tr><td>${r.week}</td><td>${r.lesson}</td><td>${esc(r.strand)}</td><td>${esc(r.sub_strand)}</td><td>${esc(S.sloLines(r.slo)[0]||'')}</td></tr>`).join('')+(rows.length>6?`<tr><td colspan="5" class="muted">… and ${rows.length-6} more lessons</td></tr>`:'')+'</table>';
 $('#tGo').disabled=false;updatePlan();
}
$('#lUse').onclick=async()=>{const id=$('#lVer').value;if(!id){$('#tMsg2').textContent='No scheme in the library for that choice.';return}
 $('#tMsg2').textContent='Loading…';try{const rows=await libRows(id),e=libIdx.find(x=>x.id===id);loaded={rows,label:`${e.grade} ${e.subject} ${e.term}${e.label?' ('+e.label+')':''} (library)`};
  if(!$('#tClass').value)$('#tClass').value=e.grade.replace('PP','PP ').replace('PP  ','PP ');if(!$('#tSubject').value)$('#tSubject').value=e.subject;if(!$('#tTerm').value)$('#tTerm').value=e.term;showLoaded('From the built-in library.')}catch(err){$('#tMsg2').textContent=err.message}};
$('#uFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;$('#tMsg2').textContent='Reading your scheme…';
 try{const r=await PGSIO.readFile(f);if(r.rows.length<3)throw new Error('I could not find a lesson table in this file. Check that it has Week, Lesson, Strand, Sub-strand and Outcomes columns.');
  loaded={rows:r.rows,label:'Your uploaded scheme: '+f.name};const d=PGSIO.detect(f.name,r.head,r.meta);
  if(d.grade)$('#tClass').value=d.grade;if(d.subject)$('#tSubject').value=d.subject;if(d.term)$('#tTerm').value=d.term;
  showLoaded('Read from '+(r.kind==='pdf'?'the PDF':'the Word file')+(d.grade||d.subject||d.term?'. Class, learning area and term were filled in from the file: please check them.':'. Check the first lessons below.'))}catch(err){loaded=null;$('#tGo').disabled=true;$('#tPrev').innerHTML='';$('#tMsg2').textContent=err.message}};
const cur=()=>({c:$('#tClass').value.trim(),s:$('#tSubject').value.trim()});
async function datedPlan(){const {c,s}=cur(),st=await R.loadSettings(),tr={...L.blank(c,s),language:''};return S.buildTerm(loaded.rows,L.ctxFor(tr,st,{term_start:$('#tStart').value}))}
async function updatePlan(){const {c,s}=cur();if(!loaded)return;if(!c||!s||!$('#tStart').value){$('#tPlan').textContent='Enter the class, learning area and term opening date to see the dates.';return}
 try{const items=await datedPlan(),f=items[0],l=items.at(-1),late=items.filter(i=>i.after_term).length;$('#tPlan').textContent=`${items.length} lesson plans from ${R.longDate(f.date)} to ${R.longDate(l.date)}.`+(late?` ${late} fall after your term closing date.`:'')+' Weekends, holidays and your mid-term break are skipped.'}catch(e){$('#tPlan').textContent=e.message}}
['tClass','tSubject','tStart'].forEach(id=>$('#'+id).addEventListener('change',updatePlan));

$('#tGo').onclick=async()=>{
 const {c,s}=cur(),btn=$('#tGo'),msg=$('#tMsg3');if(!c||!s){msg.textContent='Enter the class and learning area.';return}if(!$('#tStart').value){msg.textContent='Enter the term opening date.';return}
 if(!confirm('Create the lesson plans for the whole term? Existing plans on the same dates are replaced. Remarks you already wrote are kept.'))return;
 btn.disabled=true;msg.textContent='Working…';
 try{
  const tr=await L.trackFor(c,s,{rows:loaded.rows,label:loaded.label,scheme_text:S.rowsToText(loaded.rows).slice(0,60000),term:$('#tTerm').value,term_start:$('#tStart').value,learners:Math.min(300,Math.max(0,parseInt($('#tLearners').value)||0)),duration:Math.min(180,Math.max(15,parseInt($('#tDur').value)||40))});
  const out=await L.createAll(tr,$('#tStart').value);msg.textContent='';
  const meta=n=>L.meta(n,tr,out.length,(n==='record'?'Record of work ':'All lesson plans ')+c+' '+s);
  $('#tDone').innerHTML=`<div class="panel q-bar"><div><b>✔ ${out.length} lesson plans and records of work are ready</b><small class="muted">${esc(c)} · ${esc(s)} · ${esc(R.longDate(out[0].date))} to ${esc(R.longDate(out.at(-1).date))}. Stored on this phone.</small></div><div class="q-bar-btns"><button class="primary" id="dPlans" type="button">Lesson plans: preview, PDF, Word, share</button><button class="secondary" id="dRec" type="button">📋 Records of work</button><button class="secondary" id="dOpen" type="button">Open in Lesson plans</button></div></div>`;
  $('#dRec').onclick=()=>L.openRecord(c,s);
  $('#dPlans').onclick=async()=>{const ms=await L.planModels(c,s);R.showModal(ms,meta('lesson-plan'))};
  $('#dOpen').onclick=()=>PGQ.prefill(c,s,out[0].date);
 }catch(e){msg.textContent=e.message}finally{btn.disabled=false}
};
})();
