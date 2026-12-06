(()=>{
const el=(h)=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
let tracks=[],current=null,busy=false;
const pad=n=>String(n).padStart(2,'0');
const fmt=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>fmt(new Date());
function nextWeekday(s){const d=new Date(s+'T12:00:00');do{d.setDate(d.getDate()+1)}while(d.getDay()===0||d.getDay()===6);return fmt(d)}
function longDate(s){return new Date(s+'T12:00:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}
const bullets=t=>{const l=String(t||'').split('\n').map(x=>x.replace(/^\s*[•\-*]\s*/,'').trim()).filter(Boolean);return l.length>1?'<ul>'+l.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':esc(l[0]||'')};
const P=()=>(typeof profile==='object'&&profile)||{};

const nav=el('<button class="nav" data-page="quick">✦ <span>Quick lesson</span></button>');
document.querySelector('.nav[data-page="home"]').before(nav);
const sec=el(`<section id="page-quick" class="page hidden">
<div class="page-heading"><p class="eyebrow">QUICK LESSON</p><h1>Lesson plan in seconds</h1><p>Say what you need and pick the date. Your progress is remembered for each class and subject, so tomorrow just press <b>Next lesson</b>.</p></div>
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
<label>Term opening date <small class="muted">(for week numbers)</small><input id="qTermStart" type="date"></label>
<span></span>
<label class="wide">Scheme of work: paste it once <small class="muted">The app follows it lesson by lesson.</small><textarea id="qScheme" rows="6" maxlength="20000" placeholder="Paste the rows of your scheme of work here (week, strand, sub-strand, outcomes, resources)"></textarea></label>
<label class="wide">Notes <small class="muted">Textbook, format preferences</small><textarea id="qNotes" rows="2" maxlength="1000" placeholder="e.g. Use Smart Minds Grade 7 pages; include Task numbers"></textarea></label>
</div></details>
<div class="actions"><span class="message" id="qMsg"></span><button class="primary" id="qGo" type="submit">✦ Generate lesson plan</button></div>
</form>
<div id="qResult"></div></div>
<aside class="panel q-history"><h3>Lessons for this class</h3><button type="button" class="secondary q-recbtn" id="qRecSide">📋 Record of work</button><div id="qHistory"><p class="muted">Enter a class and subject.</p></div></aside>
</div></section>`);
document.querySelector('#page-home').before(sec);
const $q=s=>sec.querySelector(s);

const _go=go;
go=function(page){
 if(page!=='quick')return _go(page);
 $$('.page').forEach(p=>p.classList.add('hidden'));sec.classList.remove('hidden');
 $$('.nav[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page==='quick'));
 $('#pageTitle').textContent='Quick lesson';$('.sidebar').classList.remove('open');init();
};
nav.onclick=()=>go('quick');
const _show=showApp;
showApp=function(){_show();go('quick')};

let inited=false;
async function init(){
 if(!$q('#qDate').value)$q('#qDate').value=today();
 await loadTracks(!inited);inited=true;
}
async function loadTracks(prefill){
 try{tracks=(await api('/quick/tracks')).tracks||[]}catch{tracks=[]}
 const uniq=k=>[...new Set(tracks.map(t=>t[k]))];
 $q('#qClasses').innerHTML=uniq('class_name').map(v=>`<option value="${esc(v)}">`).join('');
 $q('#qSubjects').innerHTML=uniq('subject').map(v=>`<option value="${esc(v)}">`).join('');
 if(prefill&&tracks[0]){$q('#qClass').value=tracks[0].class_name;$q('#qSubject').value=tracks[0].subject;applyTrack();loadHistory(true)}
}
function findTrack(){const c=$q('#qClass').value.trim().toLowerCase(),s=$q('#qSubject').value.trim().toLowerCase();return tracks.find(t=>t.class_name.toLowerCase()===c&&t.subject.toLowerCase()===s)}
function applyTrack(){const t=findTrack();if(!t)return;$q('#qLearners').value=t.learners||'';$q('#qDuration').value=t.duration||40;$q('#qTerm').value=t.term||'';$q('#qTermStart').value=t.term_start||'';$q('#qScheme').value=t.scheme_text||'';$q('#qNotes').value=t.notes||''}
async function loadHistory(openLatest){
 const c=$q('#qClass').value.trim(),s=$q('#qSubject').value.trim(),box=$q('#qHistory');
 if(!c||!s){box.innerHTML='<p class="muted">Enter a class and subject.</p>';return}
 try{
  const d=await api('/quick/lessons?class_name='+encodeURIComponent(c)+'&subject='+encodeURIComponent(s));
  const rows=d.lessons||[];
  box.innerHTML=rows.length?rows.map(l=>`<button type="button" class="q-hist" data-id="${esc(l.id)}"><b>Lesson ${l.lesson_no}</b><small>${esc(longDate(l.date))}</small><span>${esc(l.sub_strand||l.request||'')}</span></button>`).join(''):'<p class="muted">No lessons yet for this class.</p>';
  box.querySelectorAll('.q-hist').forEach(b=>b.onclick=()=>openLesson(b.dataset.id));
  if(openLatest&&rows[0]&&!current)openLesson(rows[0].id);
 }catch{box.innerHTML='<p class="muted">Could not load history.</p>'}
}
async function openLesson(id){try{const d=await api('/quick/lessons/'+id);current=d.lesson;showLesson();sec.querySelector('#qResult').scrollIntoView({behavior:'smooth',block:'start'})}catch(e){toast(e.message)}}
['change','blur'].forEach(ev=>{$q('#qClass').addEventListener(ev,()=>{applyTrack();loadHistory()});$q('#qSubject').addEventListener(ev,()=>{applyTrack();loadHistory()})});

function lessonHtml(l){
 const c=l.content||{},p=P(),dur=l.duration||40,intro=Math.round(dur*0.2),concl=Math.round(dur*0.25),dev=dur-intro-concl;
 const row=(a,b)=>`<tr><th>${a}</th><td>${b}</td></tr>`;
 return `<div class="ql">
<div class="ql-head"><b>${esc((p.school_name||'').toUpperCase()||'SCHOOL NAME')}</b><div>${esc(l.class_name)} | ${esc(l.subject)}${l.term?' | '+esc(l.term):''}</div><div class="muted">Teacher: ${esc(p.full_name||'-')}${l.learners?' | No. of learners: '+l.learners:''}</div></div>
<h3>LESSON PLAN ${l.lesson_no}${l.week_no?' | Week '+l.week_no:''}</h3>
<table class="ql-t"><tr><th colspan="2" class="sect">LESSON INFORMATION</th></tr>
${row('Date',esc(longDate(l.date)))}${row('Strand',esc(c.strand))}${row('Sub-strand',esc(c.sub_strand))}${row('Duration',dur+' minutes')}
<tr><th colspan="2" class="sect">SPECIFIC LEARNING OUTCOMES</th></tr>${row('By the end of the lesson, the learner should be able to:',bullets(c.slos))}
<tr><th colspan="2" class="sect">LEARNING EXPERIENCES</th></tr>${row('Learners are guided to:',bullets(c.learning_experiences))}
<tr><th colspan="2" class="sect">KEY INQUIRY QUESTIONS</th></tr>${row('Questions to guide inquiry:',bullets(c.key_inquiry_questions))}
${row('Core competencies',bullets(c.core_competencies))}${row('Values',bullets(c.values))}
<tr><th colspan="2" class="sect">RESOURCES AND ASSESSMENT</th></tr>${row('Learning resources',esc(c.resources))}${row('Assessment methods',esc(c.assessment_methods))}</table>
<table class="ql-t"><tr><th colspan="4" class="sect">LESSON ACTIVITIES / PROCEDURE</th></tr>
<tr class="sub"><th>Stage</th><th>Teacher activity</th><th>Learner activity</th></tr>
<tr><td><b>Introduction</b><br>${intro} mins</td><td>${bullets(c.intro_teacher)}</td><td>${bullets(c.intro_learner)}</td></tr>
<tr><td><b>Development</b><br>${dev} mins</td><td>${bullets(c.dev_teacher)}</td><td>${bullets(c.dev_learner)}</td></tr>
<tr><td><b>Conclusion</b><br>${concl} mins</td><td>${bullets(c.concl_teacher)}</td><td>${bullets(c.concl_learner)}</td></tr>
<tr><th>Extended activity</th><td colspan="2">${esc(c.extended_activity)}</td></tr></table>
<table class="ql-t"><tr><th colspan="2" class="sect">TEACHER'S REFLECTION</th></tr>
<tr><td>Were all SLOs achieved? Yes / No / Partially</td><td>No. of learners who attained SLOs: ______${l.learners?' / '+l.learners:''}</td></tr>
<tr><td colspan="2">Action for the next lesson:<br><br></td></tr>
<tr><td>Teacher's signature: ____________ Date: ________</td><td>HOD's signature: ____________</td></tr></table></div>`;
}
function showLesson(){
 const l=current,box=$q('#qResult');if(!l)return;
 box.innerHTML=`<div class="q-bar panel"><div><b>Lesson ${l.lesson_no} · ${esc(longDate(l.date))}</b><small class="muted">${esc(l.class_name)} · ${esc(l.subject)}</small></div><div class="q-bar-btns"><button class="secondary" id="qRegen" type="button">↻ Regenerate</button><button class="secondary" id="qRec" type="button">📋 Record of work</button><button class="secondary" id="qPrint" type="button">🖨 Print / PDF</button><button class="primary" id="qNext" type="button">Next lesson ▶</button></div></div><div class="panel q-remark"><label>Remark for the record of work <small class="muted">Fill in after teaching, for example: Taught, objectives attained</small><input id="qRemark" maxlength="300" value="${esc((l.content||{}).remark||'')}" placeholder="e.g. Taught. All learners attained the outcomes."></label></div><div class="panel q-lesson">${lessonHtml(l)}</div>`;
 box.querySelector('#qNext').onclick=()=>{$q('#qRequest').value='';$q('#qClass').value=l.class_name;$q('#qSubject').value=l.subject;$q('#qDate').value=nextWeekday(l.date);generate()};
 box.querySelector('#qRegen').onclick=()=>{$q('#qDate').value=l.date;$q('#qClass').value=l.class_name;$q('#qSubject').value=l.subject;generate()};
 box.querySelector('#qRemark').onchange=async e=>{try{await api('/quick/lessons/'+l.id,{method:'PUT',body:JSON.stringify({remark:e.target.value})});l.content.remark=e.target.value;toast('Remark saved')}catch(err){toast(err.message)}};
 box.querySelector('#qRec').onclick=()=>openRecord(l.class_name,l.subject);
 box.querySelector('#qPrint').onclick=()=>{$('#previewContent').innerHTML=lessonHtml(l);$('#previewModal').classList.remove('hidden');setTimeout(()=>window.print(),300)};
}
function recordHtml(d,cls,sub){
 const p=P(),tr=d.track||{};let rows='',lastWeek=null,inWeek=0;
 d.rows.forEach((r,i)=>{
  const wk=r.week_no||0;if(wk!==lastWeek){if(wk)rows+=`<tr class="wk"><td colspan="10">WEEK ${wk}</td></tr>`;lastWeek=wk;inWeek=0}inWeek++;
  const dt=new Date(r.date+'T12:00:00');
  rows+=`<tr><td>${i+1}</td><td>${dt.toLocaleDateString('en-GB',{weekday:'short'})}</td><td>${pad(dt.getDate())}/${pad(dt.getMonth()+1)}/${dt.getFullYear()}</td><td>${wk||''}</td><td>${wk?inWeek:r.lesson_no}</td><td>${esc(r.strand)}</td><td>${esc(r.sub_strand)}</td><td>${esc(r.slo)}</td><td>${esc(r.resources)}</td><td>${esc(r.remark)}</td></tr>`});
 return `<div class="ql"><div class="ql-head"><b>${esc((p.school_name||'').toUpperCase()||'SCHOOL NAME')}</b><div>${esc(cls)} | ${esc(sub)}${tr.term?' | '+esc(tr.term):''}</div><div class="muted">Teacher: ${esc(p.full_name||'-')}${tr.learners?' | No. of learners: '+tr.learners:''}</div></div><h3>DAILY RECORDS OF WORK</h3>
<table class="ql-t ql-rec"><tr><th>No.</th><th>Day</th><th>Date</th><th>Wk</th><th>Ls</th><th>Strand</th><th>Sub-strand / Topic</th><th>Specific learning outcome</th><th>Resources</th><th>Remarks</th></tr>${rows||'<tr><td colspan="10">No lessons yet.</td></tr>'}</table>
<p class="muted">Entries come from the lesson plans you generated. Confirm in the Remarks column what was actually taught.</p></div>`}
async function openRecord(cls,sub){
 try{const d=await api('/quick/record?class_name='+encodeURIComponent(cls)+'&subject='+encodeURIComponent(sub));
  $('#previewContent').innerHTML=recordHtml(d,cls,sub);$('#previewModal').classList.remove('hidden')}catch(e){toast(e.message)}
}
async function generate(){
 if(busy)return;
 const class_name=$q('#qClass').value.trim(),subject=$q('#qSubject').value.trim(),date=$q('#qDate').value,request=$q('#qRequest').value.trim();
 const msg=$q('#qMsg'),go1=$q('#qGo');
 if(!class_name||!subject||!date){msg.textContent='Enter the class, subject and date.';return}
 busy=true;go1.disabled=true;go1.textContent='Preparing lesson…';msg.textContent='Usually 10 to 25 seconds.';
 const t0=Date.now();
 try{
  const r=await api('/quick/generate',{method:'POST',body:JSON.stringify({class_name,subject,date,request,settings:{learners:$q('#qLearners').value,duration:$q('#qDuration').value,term:$q('#qTerm').value,term_start:$q('#qTermStart').value,scheme_text:$q('#qScheme').value,notes:$q('#qNotes').value}})});
  current=r.lesson;showLesson();
  const secs=Math.round((Date.now()-t0)/1000);
  msg.textContent=`Ready in ${secs}s.`+(r.remainingToday===null?'':` ${r.remainingToday} generations left today.`);
  await loadTracks(false);loadHistory();
  sec.querySelector('#qResult').scrollIntoView({behavior:'smooth',block:'start'});
 }catch(e){msg.textContent=e.message}
 finally{busy=false;go1.disabled=false;go1.textContent='✦ Generate lesson plan'}
}
$q('#qRecSide').onclick=()=>{const c=$q('#qClass').value.trim(),s=$q('#qSubject').value.trim();if(!c||!s){toast('Enter a class and subject first');return}openRecord(c,s)};
$q('#qForm').onsubmit=e=>{e.preventDefault();generate()};
})();
