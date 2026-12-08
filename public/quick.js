(()=>{
const R=PGR,esc=R.esc;
let tracks=[],current=null,busy=false,inited=false;
const today=()=>R.fmt(new Date());
const P=()=>(typeof profile==='object'&&profile)||{};
const sec=R.addPage('quick','Quick lesson','✦ <span>Quick lesson</span>',`
<div class="page-heading"><p class="eyebrow">QUICK LESSON</p><h1>Lesson plan in seconds</h1><p>Say what you need and pick the date. Progress is remembered for each class and subject, so tomorrow just press <b>Next lesson</b>.</p></div>
<div class="q-layout"><div>
<form id="qForm" class="panel form-panel">
<div class="form-grid">
<label>Class<input id="qClass" list="qClasses" placeholder="e.g. Grade 7" autocomplete="off" required></label>
<label>Subject / learning area<input id="qSubject" list="qSubjects" placeholder="e.g. Mathematics" autocomplete="off" required></label>
<label>Lesson date<input id="qDate" type="date" required></label>
<label>Lesson length (minutes)<input id="qDuration" type="number" min="15" max="180" value="40"></label>
<label class="wide">What do you need? <small class="muted">Leave blank to continue with the next lesson in your scheme.</small><textarea id="qRequest" rows="3" placeholder="e.g. Lesson on adding mixed fractions, include group work"></textarea></label>
</div>
<datalist id="qClasses"></datalist><datalist id="qSubjects"></datalist>
<details class="q-more"><summary>Class settings (saved for this class and subject)</summary>
<div class="form-grid">
<label>No. of learners<input id="qLearners" type="number" min="0" max="300"></label>
<label>Term<select id="qTerm"><option value="">-</option><option>Term 1</option><option>Term 2</option><option>Term 3</option></select></label>
<label>Term opening date <small class="muted">(for week numbers; or set it once under Term &amp; timetable)</small><input id="qTermStart" type="date"></label>
<label>Language of the plan<select id="qLang"><option value="">Automatic</option><option value="en">English</option><option value="sw">Kiswahili</option></select></label>
<label class="wide">Scheme of work <small class="muted">Upload a Word file (.docx) or paste the rows. The app follows it lesson by lesson.</small><input id="qSchemeFile" type="file" accept=".docx"><textarea id="qScheme" rows="6" maxlength="60000" placeholder="Paste the rows of your scheme of work here (week, strand, sub-strand, outcomes, resources)"></textarea></label>
<label class="wide">Notes <small class="muted">Textbook, format preferences</small><textarea id="qNotes" rows="2" maxlength="1000" placeholder="e.g. Use Smart Minds Grade 7 pages; include Task numbers"></textarea></label>
</div></details>
<label class="q-ai"><input type="checkbox" id="qUseAI"> Use AI for this lesson <small class="muted">(only when you typed a topic, or have no scheme loaded)</small></label>
<div class="actions"><span class="message" id="qMsg"></span><button class="primary" id="qGo" type="submit">✦ Generate lesson plan</button></div>
</form>
<div id="qResult"></div></div>
<aside class="panel q-history"><h3>Lessons for this class</h3><button type="button" class="secondary q-recbtn" id="qRecSide">📋 Record of work</button><button type="button" class="secondary q-recbtn" id="qShare">🔗 Share with HOD</button><div id="qHistory"><p class="muted">Enter a class and subject.</p></div></aside>
</div>`,()=>init());
const $q=s=>sec.querySelector(s);

const _show=showApp;
showApp=function(){_show();go('quick')};

async function init(){
 if(!$q('#qDate').value)$q('#qDate').value=today();
 R.loadSettings();
 await loadTracks(!inited);inited=true;
}
async function loadTracks(prefill){
 try{tracks=(await api('/quick/tracks')).tracks||[]}catch{tracks=[]}
 const uniq=k=>[...new Set(tracks.map(t=>t[k]))];
 $q('#qClasses').innerHTML=uniq('class_name').map(v=>`<option value="${esc(v)}">`).join('');
 $q('#qSubjects').innerHTML=uniq('subject').map(v=>`<option value="${esc(v)}">`).join('');
 if(prefill&&tracks[0]&&!$q('#qClass').value){$q('#qClass').value=tracks[0].class_name;$q('#qSubject').value=tracks[0].subject;applyTrack();loadHistory(true)}
}
function findTrack(){const c=$q('#qClass').value.trim().toLowerCase(),s=$q('#qSubject').value.trim().toLowerCase();return tracks.find(t=>t.class_name.toLowerCase()===c&&t.subject.toLowerCase()===s)}
function applyTrack(){const t=findTrack();if(!t)return;$q('#qLearners').value=t.learners||'';$q('#qDuration').value=t.duration||40;$q('#qTerm').value=t.term||'';$q('#qTermStart').value=t.term_start||'';$q('#qScheme').value=t.scheme_text||'';$q('#qNotes').value=t.notes||'';$q('#qLang').value=t.language||''}
async function loadHistory(openLatest,openDate){
 const c=$q('#qClass').value.trim(),s=$q('#qSubject').value.trim(),box=$q('#qHistory');
 if(!c||!s){box.innerHTML='<p class="muted">Enter a class and subject.</p>';return}
 try{
  const d=await api('/quick/lessons?class_name='+encodeURIComponent(c)+'&subject='+encodeURIComponent(s));
  const rows=d.lessons||[];
  box.innerHTML=rows.length?rows.map(l=>`<button type="button" class="q-hist" data-id="${esc(l.id)}"><b>Lesson ${l.lesson_no}</b><small>${esc(R.longDate(l.date))}</small><span>${esc(l.sub_strand||l.request||'')}</span></button>`).join(''):'<p class="muted">No lessons yet for this class.</p>';
  box.querySelectorAll('.q-hist').forEach(b=>b.onclick=()=>openLesson(b.dataset.id));
  if(openDate){const hit=rows.find(r=>r.date===openDate);if(hit)openLesson(hit.id)}
  else if(openLatest&&rows[0]&&!current)openLesson(rows[0].id);
 }catch{box.innerHTML='<p class="muted">Could not load history.</p>'}
}
async function openLesson(id){try{const d=await api('/quick/lessons/'+id);current=d.lesson;showLesson();sec.querySelector('#qResult').scrollIntoView({behavior:'smooth',block:'start'})}catch(e){toast(e.message)}}
['change','blur'].forEach(ev=>{$q('#qClass').addEventListener(ev,()=>{applyTrack();loadHistory()});$q('#qSubject').addEventListener(ev,()=>{applyTrack();loadHistory()})});
$q('#qSchemeFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{$q('#qMsg').textContent='Reading the file…';const t=await R.docxToText(f);if(t.length<50)throw new Error('No table or text was found in this file.');$q('#qScheme').value=t.slice(0,60000);$q('#qMsg').textContent='Scheme loaded ('+t.length+' characters). It is saved when you generate.'}catch(err){$q('#qMsg').textContent=err.message}};

const model=l=>R.lessonModel(l,P());
function showLesson(){
 const l=current,box=$q('#qResult');if(!l)return;const c=l.content||{},rf=c.reflection||{},ex=c.extras||{};
 box.innerHTML=`<div class="q-bar panel"><div><b>Lesson ${l.lesson_no} · ${esc(R.longDate(l.date))}</b><small class="muted">${esc(l.class_name)} · ${esc(l.subject)}</small></div><div class="q-bar-btns"><button class="secondary" id="qRegen" type="button">↻ Regenerate</button><button class="secondary" id="qWord" type="button">⬇ Word</button><button class="secondary" id="qPrint" type="button">🖨 PDF / Print</button><button class="primary" id="qNext" type="button">Next lesson ▶</button></div></div>
<div class="panel q-extra"><b>Make from this lesson</b><div class="q-bar-btns"><button class="secondary" data-x="worksheet" type="button">${ex.worksheet?'📄 View':'📝 Make'} worksheet</button><button class="secondary" data-x="quiz" type="button">${ex.quiz?'📄 View':'❓ Make'} quick quiz</button><button class="secondary" data-x="notes" type="button">${ex.notes?'📄 View':'📖 Make'} learner notes</button></div></div>
<div class="panel q-remark"><b>After teaching</b><div class="form-grid"><label>Remark for the record of work<input id="qRemark" maxlength="300" value="${esc(c.remark||'')}" placeholder="e.g. Taught. All learners attained the outcomes."></label>
<label>Outcomes achieved?<select id="qAch"><option value=""></option>${['Yes','Partially','No'].map(v=>`<option${rf.achieved===v?' selected':''}>${v}</option>`).join('')}</select></label>
<label>Learners who attained the outcomes<input id="qAtt" type="number" min="0" value="${esc(rf.attained??'')}"></label>
<label>Action for the next lesson<input id="qAct" maxlength="300" value="${esc(rf.action||'')}" placeholder="e.g. Revise place value first"></label></div><small class="muted">The next lesson plan takes these into account.</small></div>
<div class="panel q-lesson">${R.toHtml(model(l))}</div>`;
 box.querySelector('#qNext').onclick=()=>{
  const n=R.nextTeaching(l.date,(R.settings||{}).calendar);if(!n){toast('That is the end of the term in your calendar.');return}
  $q('#qRequest').value='';$q('#qClass').value=l.class_name;$q('#qSubject').value=l.subject;$q('#qDate').value=n;generate()};
 box.querySelector('#qRegen').onclick=()=>{$q('#qDate').value=l.date;$q('#qClass').value=l.class_name;$q('#qSubject').value=l.subject;generate()};
 box.querySelector('#qPrint').onclick=()=>R.showModal(model(l),true);
 box.querySelector('#qWord').onclick=async()=>{try{R.download(await R.toDocx(model(l)),model(l).file)}catch{toast('Could not create the Word file')}};
 const saveRef=async()=>{const body={remark:box.querySelector('#qRemark').value,reflection:{achieved:box.querySelector('#qAch').value,attained:box.querySelector('#qAtt').value,action:box.querySelector('#qAct').value}};try{await api('/quick/lessons/'+l.id,{method:'PUT',body:JSON.stringify(body)});l.content.remark=body.remark;l.content.reflection=body.reflection;toast('Saved')}catch(err){toast(err.message)}};
 ['#qRemark','#qAch','#qAtt','#qAct'].forEach(s=>box.querySelector(s).onchange=saveRef);
 box.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>extra(b.dataset.x,b));
}
async function extra(kind,btn){
 const l=current,c=l.content;c.extras=c.extras||{};
 if(!c.extras[kind]){const old=btn.textContent;btn.disabled=true;btn.textContent='Preparing…';try{const r=await api('/quick/extras',{method:'POST',body:JSON.stringify({lesson_id:l.id,kind})});c.extras[kind]=r.extra}catch(e){toast(e.message);btn.disabled=false;btn.textContent=old;return}}
 R.showModal(R.extraModel(l,kind,c.extras[kind],P()));showLesson();
}
async function rulesFor(class_name,subject,date){const id=await PGT.ensureLesson(class_name,subject,date);if(!id)return false;const d=await api('/quick/lessons/'+id);current=d.lesson;showLesson();return true}
async function generate(){
 if(busy)return;
 const class_name=$q('#qClass').value.trim(),subject=$q('#qSubject').value.trim(),date=$q('#qDate').value,request=$q('#qRequest').value.trim();
 const msg=$q('#qMsg'),go1=$q('#qGo');
 if(!class_name||!subject||!date){msg.textContent='Enter the class, subject and date.';return}
 busy=true;go1.disabled=true;go1.textContent='Preparing lesson…';msg.textContent='Usually 10 to 25 seconds.';
 const t0=Date.now();
 try{
  const trk=findTrack();
  if(trk&&trk.has_rows&&!request&&!$q('#qUseAI').checked){await rulesFor(class_name,subject,date);msg.textContent=`Ready in ${Math.round((Date.now()-t0)/1000)}s (from your scheme, no AI used).`;await loadTracks(false);loadHistory();sec.querySelector('#qResult').scrollIntoView({behavior:'smooth',block:'start'});return}
  const r=await api('/quick/generate',{method:'POST',body:JSON.stringify({class_name,subject,date,request,settings:{learners:$q('#qLearners').value,duration:$q('#qDuration').value,term:$q('#qTerm').value,term_start:$q('#qTermStart').value,scheme_text:$q('#qScheme').value,notes:$q('#qNotes').value,language:$q('#qLang').value}})});
  current=r.lesson;showLesson();
  msg.textContent=`Ready in ${Math.round((Date.now()-t0)/1000)}s.`+(r.remainingToday===null?'':` ${r.remainingToday} generations left today.`);
  await loadTracks(false);loadHistory();
  sec.querySelector('#qResult').scrollIntoView({behavior:'smooth',block:'start'});
 }catch(e){msg.textContent=e.message}
 finally{busy=false;go1.disabled=false;go1.textContent='✦ Generate lesson plan'}
}
$q('#qForm').onsubmit=e=>{e.preventDefault();generate()};
$q('#qRecSide').onclick=()=>{const c=$q('#qClass').value.trim(),s=$q('#qSubject').value.trim();if(!c||!s){toast('Enter a class and subject first');return}PGQ.openRecord(c,s)};
$q('#qShare').onclick=async()=>{const c=$q('#qClass').value.trim(),s=$q('#qSubject').value.trim();if(!c||!s){toast('Enter a class and subject first');return}
 try{const r=await api('/shares',{method:'POST',body:JSON.stringify({class_name:c,subject:s})});const link=location.origin+r.path;try{await navigator.clipboard.writeText(link);toast('Link copied. Anyone with it can view (not edit) this class.')}catch{prompt('Copy this read-only link:',link)}}catch(e){toast(e.message)}};
async function openRecord(cls,sub){try{const d=await api('/quick/record?class_name='+encodeURIComponent(cls)+'&subject='+encodeURIComponent(sub));R.showModal(R.recordModel(d,cls,sub,P()))}catch(e){toast(e.message)}}
window.PGQ={openRecord,async openById(id){go('quick');await openLesson(id)},async prefill(cls,sub,date){go('quick');await loadTracks(false);$q('#qClass').value=cls;$q('#qSubject').value=sub;if(date)$q('#qDate').value=date;applyTrack();current=null;await loadHistory(false,date)}};
// clear cached private data on sign out
document.querySelector('#logoutBtn').addEventListener('click',()=>{if(window.caches)caches.delete('pg-teacher-pro-api')});
})();
