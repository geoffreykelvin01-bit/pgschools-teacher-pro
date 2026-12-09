(()=>{
const R=PGR,esc=R.esc,ST=PGStore,L=PGL;
let tracks=[],current=null,busy=false,inited=false,pendingRows=null,pendingLabel='';
const today=()=>R.fmt(new Date());
const P=()=>(typeof profile==='object'&&profile)||{};
const sec=R.addPage('quick','Lesson plans','✦ <span>Lesson plans</span>',`
<div class="page-heading"><p class="eyebrow">LESSON PLANS</p><h1>Lesson plan in seconds</h1><p>Pick the class and date. If the class has a scheme of work the plan is made instantly, with no AI. Tomorrow just press <b>Next lesson</b>. Finished plans are saved to your phone as PDF or Word.</p></div>
<div class="q-layout"><div>
<form id="qForm" class="panel form-panel">
<div class="form-grid">
<label>Class<input id="qClass" list="qClasses" placeholder="e.g. Grade 7, Form 3" autocomplete="off" required></label>
<label>Subject / learning area<input id="qSubject" list="qSubjects" placeholder="e.g. Mathematics" autocomplete="off" required></label>
<label>Lesson date<input id="qDate" type="date" required></label>
<label>Lesson length (minutes)<input id="qDuration" type="number" min="15" max="180" value="40"></label>
<label class="wide">Special request <small class="muted">Leave blank to continue with the next lesson in your scheme.</small><textarea id="qRequest" rows="3" placeholder="e.g. Lesson on adding mixed fractions, include group work (uses AI)"></textarea></label>
</div>
<datalist id="qClasses"></datalist><datalist id="qSubjects"></datalist>
<details class="q-more"><summary>Class settings and scheme of work (kept on this phone)</summary>
<div class="form-grid">
<label>No. of learners<input id="qLearners" type="number" min="0" max="300"></label>
<label>Term<select id="qTerm"><option value="">-</option><option>Term 1</option><option>Term 2</option><option>Term 3</option></select></label>
<label>Term opening date <small class="muted">(or set it once under Term &amp; timetable)</small><input id="qTermStart" type="date"></label>
<label>Language of the plan<select id="qLang"><option value="">Automatic</option><option value="en">English</option><option value="sw">Kiswahili</option></select></label>
<label class="wide">Scheme of work <small class="muted">Upload a Word (.docx) or PDF file. The app follows it lesson by lesson.</small><input id="qSchemeFile" type="file" accept=".docx,.pdf,application/pdf"></label>
<label class="wide">Notes <small class="muted">Textbook, format preferences</small><textarea id="qNotes" rows="2" maxlength="1000" placeholder="e.g. Use Smart Minds Grade 7 pages"></textarea></label>
</div></details>
<label class="q-ai"><input type="checkbox" id="qUseAI"> Use AI for this lesson <small class="muted">(only needed when you typed a request, or have no scheme loaded)</small></label>
<div class="actions"><span class="message" id="qMsg"></span><button class="primary" id="qGo" type="submit">✦ Generate lesson plan</button></div>
</form>
<div id="qResult"></div></div>
<aside class="panel q-history"><h3>Lessons for this class</h3><button type="button" class="secondary q-recbtn" id="qRecSide">📋 Record of work</button><button type="button" class="secondary q-recbtn" id="qAllPlans">⬇ Save all plans for this class</button><div id="qHistory"><p class="muted">Enter a class and subject.</p></div></aside>
</div>`,()=>init());
const $q=s=>sec.querySelector(s);
const _show=showApp;showApp=function(){_show();go('today')};
async function init(){if(!$q('#qDate').value)$q('#qDate').value=today();R.loadSettings();await loadTracks(!inited);inited=true}
async function loadTracks(prefill){
 tracks=await ST.allTracks();const uniq=k=>[...new Set(tracks.map(t=>t[k]))];
 $q('#qClasses').innerHTML=uniq('class_name').map(v=>`<option value="${esc(v)}">`).join('');$q('#qSubjects').innerHTML=uniq('subject').map(v=>`<option value="${esc(v)}">`).join('');
 if(prefill&&tracks[0]&&!$q('#qClass').value){$q('#qClass').value=tracks[0].class_name;$q('#qSubject').value=tracks[0].subject;applyTrack();loadHistory(true)}
}
const findTrack=()=>{const k=ST.tkey($q('#qClass').value,$q('#qSubject').value);return tracks.find(t=>ST.tkey(t.class_name,t.subject)===k)};
function applyTrack(){pendingRows=null;const t=findTrack();if(!t)return;$q('#qLearners').value=t.learners||'';$q('#qDuration').value=t.duration||40;$q('#qTerm').value=t.term||'';$q('#qTermStart').value=t.term_start||'';$q('#qNotes').value=t.notes||'';$q('#qLang').value=t.language||''}
async function loadHistory(openLatest,openDate){
 const c=$q('#qClass').value.trim(),s=$q('#qSubject').value.trim(),box=$q('#qHistory');
 if(!c||!s){box.innerHTML='<p class="muted">Enter a class and subject.</p>';return}
 const rows=(await ST.lessons(c,s)).slice().reverse();
 box.innerHTML=rows.length?rows.map(l=>`<button type="button" class="q-hist" data-d="${esc(l.date)}"><b>Lesson ${l.lesson_no}</b><small>${esc(R.longDate(l.date))}</small><span>${esc(l.content.sub_strand||l.request||'')}</span></button>`).join(''):'<p class="muted">No lessons yet for this class.</p>';
 box.querySelectorAll('.q-hist').forEach(b=>b.onclick=()=>openLesson(b.dataset.d));
 if(openDate){if(rows.find(r=>r.date===openDate))openLesson(openDate)}else if(openLatest&&rows[0]&&!current)openLesson(rows[0].date);
}
async function openLesson(date){const l=await ST.getLesson($q('#qClass').value.trim(),$q('#qSubject').value.trim(),date);if(!l)return;current=l;showLesson();sec.querySelector('#qResult').scrollIntoView({behavior:'smooth',block:'start'})}
['change','blur'].forEach(ev=>{$q('#qClass').addEventListener(ev,()=>{applyTrack();loadHistory()});$q('#qSubject').addEventListener(ev,()=>{applyTrack();loadHistory()})});
$q('#qSchemeFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;
 try{$q('#qMsg').textContent='Reading the file…';const r=await PGSIO.readFile(f);if(r.rows.length<3)throw new Error('No lesson table was found in this file. Check the Week, Lesson, Strand, Sub-strand and Outcomes columns.');
  pendingRows=r.rows;pendingLabel='Uploaded: '+f.name;const d=PGSIO.detect(f.name,r.head,r.meta);
  if(!$q('#qClass').value&&d.grade)$q('#qClass').value=d.grade;if(!$q('#qSubject').value&&d.subject)$q('#qSubject').value=d.subject;if(!$q('#qTerm').value&&d.term)$q('#qTerm').value=d.term;
  $q('#qMsg').textContent=`${r.rows.length} lessons read from ${r.kind==='pdf'?'the PDF':'the Word file'}. It is saved on this phone when you generate.`}catch(err){pendingRows=null;$q('#qMsg').textContent=err.message}};
const model=l=>R.lessonModel(l,P());
const metaOf=l=>L.meta('lesson-plan',l,1,`Lesson plan ${l.lesson_no} ${l.class_name} ${l.subject}`);
function showLesson(){
 const l=current,box=$q('#qResult');if(!l)return;const c=l.content||{},rf=c.reflection||{};
 box.innerHTML=`<div class="q-bar panel"><div><b>Lesson ${l.lesson_no} · ${esc(R.longDate(l.date))}</b><small class="muted">${esc(l.class_name)} · ${esc(l.subject)}${l.src==='ai'?' · AI':''}</small></div><div class="q-bar-btns"><button class="secondary" id="qRegen" type="button">↻ Regenerate</button><button class="primary" id="qPdf" type="button">⬇ PDF</button><button class="secondary" id="qWord" type="button">⬇ Word</button><button class="secondary" id="qShare" type="button">↗ Share</button><button class="primary" id="qNext" type="button">Next lesson ▶</button></div></div>
<div class="panel q-remark"><b>After teaching</b><div class="form-grid"><label>Remark for the record of work<input id="qRemark" maxlength="300" value="${esc(c.remark||'')}" placeholder="e.g. Taught. All learners attained the outcomes."></label>
<label>Outcomes achieved?<select id="qAch"><option value=""></option>${['Yes','Partially','No'].map(v=>`<option${rf.achieved===v?' selected':''}>${v}</option>`).join('')}</select></label>
<label>Learners who attained the outcomes (number)<input id="qAtt" type="number" min="0" value="${esc(rf.attained??'')}"></label>
<label>Action for the next lesson<input id="qAct" maxlength="300" value="${esc(rf.action||'')}" placeholder="e.g. Revise place value first"></label></div><small class="muted">The next AI lesson takes these into account. Only counts are kept, never learner names.</small></div>
<div class="panel q-lesson">${R.toHtml(model(l))}</div>`;
 box.querySelector('#qNext').onclick=()=>{const n=R.nextTeaching(l.date,(R.settings||{}).calendar);if(!n){toast('That is the end of the term in your calendar.');return}$q('#qRequest').value='';$q('#qClass').value=l.class_name;$q('#qSubject').value=l.subject;$q('#qDate').value=n;generate()};
 box.querySelector('#qRegen').onclick=()=>{$q('#qDate').value=l.date;$q('#qClass').value=l.class_name;$q('#qSubject').value=l.subject;generate()};
 box.querySelector('#qPdf').onclick=()=>R.exportDoc(model(l),'pdf',metaOf(l));
 box.querySelector('#qWord').onclick=()=>R.exportDoc(model(l),'docx',metaOf(l));
 box.querySelector('#qShare').onclick=()=>R.shareDoc(model(l),PGF.fmt(),metaOf(l));
 const saveRef=async()=>{l.content.remark=box.querySelector('#qRemark').value.slice(0,300);l.content.reflection={achieved:box.querySelector('#qAch').value,attained:box.querySelector('#qAtt').value,action:box.querySelector('#qAct').value.slice(0,300)};await ST.putLesson(l.class_name,l.subject,l);toast('Saved');box.querySelector('.q-lesson').innerHTML=R.toHtml(model(l))};
 ['#qRemark','#qAch','#qAtt','#qAct'].forEach(s=>box.querySelector(s).onchange=saveRef);
}
async function settingsPatch(){
 const p={learners:Math.min(300,Math.max(0,parseInt($q('#qLearners').value)||0)),duration:Math.min(180,Math.max(15,parseInt($q('#qDuration').value)||40)),term:$q('#qTerm').value,term_start:$q('#qTermStart').value,notes:$q('#qNotes').value.slice(0,1000),language:$q('#qLang').value};
 if(pendingRows){p.rows=pendingRows;p.label=pendingLabel;p.scheme_text=PGS.rowsToText(pendingRows).slice(0,60000)}return p;
}
async function generate(){
 if(busy)return;const c=$q('#qClass').value.trim(),s=$q('#qSubject').value.trim(),date=$q('#qDate').value,request=$q('#qRequest').value.trim(),msg=$q('#qMsg'),btn=$q('#qGo');
 if(!c||!s||!date){msg.textContent='Enter the class, subject and date.';return}
 busy=true;btn.disabled=true;btn.textContent='Preparing lesson…';const t0=Date.now();
 try{
  const tr=await L.trackFor(c,s,await settingsPatch());pendingRows=null;
  if(tr.rows.length&&!request&&!$q('#qUseAI').checked){const l=await L.ensure(c,s,date);current=l;showLesson();msg.textContent=`Ready in ${Math.round((Date.now()-t0)/1000)}s (from your scheme, no AI used).`}
  else{msg.textContent='Asking the AI. Usually 10 to 25 seconds.';const r=await L.ai(c,s,date,request,null);current=r.lesson;showLesson();msg.textContent=`Ready in ${Math.round((Date.now()-t0)/1000)}s.`+(r.remainingToday===null?'':` ${r.remainingToday} AI generations left today.`)}
  await loadTracks(false);loadHistory();sec.querySelector('#qResult').scrollIntoView({behavior:'smooth',block:'start'});
 }catch(e){msg.textContent=e.message}finally{busy=false;btn.disabled=false;btn.textContent='✦ Generate lesson plan'}
}
$q('#qForm').onsubmit=e=>{e.preventDefault();generate()};
$q('#qRecSide').onclick=()=>{const c=$q('#qClass').value.trim(),s=$q('#qSubject').value.trim();if(!c||!s){toast('Enter a class and subject first');return}L.openRecord(c,s)};
$q('#qAllPlans').onclick=async()=>{const c=$q('#qClass').value.trim(),s=$q('#qSubject').value.trim();if(!c||!s){toast('Enter a class and subject first');return}const ms=await L.planModels(c,s);if(!ms.length){toast('No lessons yet for this class');return}R.showModal(ms,L.meta('lesson-plan',{class_name:c,subject:s,term:ms[0].term},ms.length,`All lesson plans ${c} ${s}`))};
window.PGQ={async openLesson(c,s,date){go('quick');await loadTracks(false);$q('#qClass').value=c;$q('#qSubject').value=s;applyTrack();await loadHistory(false);await openLesson(date)},async prefill(c,s,date){go('quick');await loadTracks(false);$q('#qClass').value=c;$q('#qSubject').value=s;if(date)$q('#qDate').value=date;applyTrack();current=null;await loadHistory(false,date)}};
})();
