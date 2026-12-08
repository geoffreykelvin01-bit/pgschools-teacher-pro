(()=>{
const R=PGR,esc=R.esc,P=()=>(typeof profile==='object'&&profile)||{};
const DN=['Monday','Tuesday','Wednesday','Thursday','Friday'];

/* ================= TODAY ================= */
const td=R.addPage('today','Today','📅 <span>Today</span>',`
<div class="page-heading"><p class="eyebrow">TODAY</p><h1>Today's lessons</h1><p>Your timetable for the day. Tap a lesson to generate its plan, or prepare the whole week at once.</p></div>
<div class="panel form-panel"><div class="t-bar"><button class="secondary" id="tPrev" type="button">◀</button><input id="tDate" type="date"><button class="secondary" id="tNext" type="button">▶</button><button class="secondary" id="tToday" type="button">Today</button><span style="flex:1"></span><button class="primary" id="tWeek" type="button">✦ Generate whole week</button></div>
<p class="message" id="tMsg"></p><div id="tList"></div></div>`,()=>loadToday(),'quick');
const $t=s=>td.querySelector(s);
let stopFlag=false,weekBusy=false;
const key=(c,s,d)=>c.toLowerCase()+'|'+s.toLowerCase()+'|'+d;
async function dayLessons(from,to){try{return (await api('/quick/day?from='+from+'&to='+to)).lessons||[]}catch{return[]}}
function slots(date,st){const dow=R.parse(date).getDay();const day=(st.timetable||[]).find(x=>x.day===dow);const seen=new Set();return ((day&&day.items)||[]).filter(i=>{const k=(i.class_name+i.subject).toLowerCase();if(seen.has(k))return false;seen.add(k);return true})}
async function loadToday(){
 const st=await R.loadSettings(true);if(!$t('#tDate').value)$t('#tDate').value=R.fmt(new Date());
 const date=$t('#tDate').value,box=$t('#tList');
 if(!(st.timetable||[]).some(x=>x.items&&x.items.length)){box.innerHTML='<p class="muted">Set up your weekly timetable first under <b>Term &amp; timetable</b>.</p><button class="primary" type="button" id="tGoSet">Open Term &amp; timetable</button>';box.querySelector('#tGoSet').onclick=()=>go('settings');return}
 if(!R.isTeaching(date,st.calendar)){box.innerHTML=`<p class="muted"><b>${esc(R.longDate(date))}</b> is not a teaching day in your calendar (weekend, holiday, break or outside term).</p>`;return}
 const items=slots(date,st),ls=await dayLessons(date,date),map={};ls.forEach(l=>map[key(l.class_name,l.subject,l.date)]=l);
 box.innerHTML=`<h3 class="t-day">${esc(R.longDate(date))}</h3>`+(items.length?items.map((i,n)=>{const l=map[key(i.class_name,i.subject,date)];return `<div class="t-row"><div><b>${esc(i.class_name)} · ${esc(i.subject)}</b><small class="muted">${l?'Lesson '+l.lesson_no+(l.sub_strand?' · '+esc(l.sub_strand):''):'Not generated yet'}</small></div><button class="${l?'secondary':'primary'}" data-n="${n}" type="button">${l?'Open':'✦ Generate'}</button></div>`}).join(''):'<p class="muted">No lessons on your timetable for this day.</p>');
 box.querySelectorAll('button[data-n]').forEach(b=>b.onclick=async()=>{const i=items[+b.dataset.n],l=map[key(i.class_name,i.subject,date)];
  if(l)return PGQ.openById(l.id);
  b.disabled=true;b.textContent='Preparing…';try{let id=await PGT.ensureLesson(i.class_name,i.subject,date);if(!id){const r=await api('/quick/generate',{method:'POST',body:JSON.stringify({class_name:i.class_name,subject:i.subject,date,request:'',settings:{}})});id=r.lesson.id}await PGQ.openById(id)}catch(e){toast(e.message);b.disabled=false;b.textContent='✦ Generate'}});
}
$t('#tDate').onchange=loadToday;
$t('#tPrev').onclick=()=>{const d=R.parse($t('#tDate').value);d.setDate(d.getDate()-1);$t('#tDate').value=R.fmt(d);loadToday()};
$t('#tNext').onclick=()=>{const d=R.parse($t('#tDate').value);d.setDate(d.getDate()+1);$t('#tDate').value=R.fmt(d);loadToday()};
$t('#tToday').onclick=()=>{$t('#tDate').value=R.fmt(new Date());loadToday()};
$t('#tWeek').onclick=async()=>{
 if(weekBusy){stopFlag=true;$t('#tMsg').textContent='Stopping after the current lessons…';return}
 const st=await R.loadSettings(),days=R.weekDays($t('#tDate').value),msg=$t('#tMsg');
 const existing=await dayLessons(days[0],days[4]),have=new Set(existing.map(l=>key(l.class_name,l.subject,l.date)));
 const groups={};let total=0;
 for(const d of days){if(!R.isTeaching(d,st.calendar))continue;for(const i of slots(d,st)){if(have.has(key(i.class_name,i.subject,d)))continue;const k=(i.class_name+'|'+i.subject).toLowerCase();(groups[k]=groups[k]||[]).push({...i,date:d});total++}}
 if(!total){msg.textContent='Every lesson this week already has a plan.';return}
 if(!confirm(`Generate ${total} lesson plan${total>1?'s':''} for this week? Each one is a separate request to Google's AI, and a free Google key may only allow about 20 a day. This can take several minutes.`))return;
 weekBusy=true;stopFlag=false;const btn=$t('#tWeek');btn.textContent='■ Stop';let done=0,failed='';
 const run=async list=>{for(const it of list){if(stopFlag||failed)return;try{if(!(await PGT.ensureLesson(it.class_name,it.subject,it.date)))await api('/quick/generate',{method:'POST',body:JSON.stringify({class_name:it.class_name,subject:it.subject,date:it.date,request:'',settings:{}})});done++;msg.textContent=`Generated ${done} of ${total}…`;loadToday()}catch(e){failed=e.message;return}}};
 const queue=Object.values(groups);const workers=Array.from({length:Math.min(2,queue.length)},async()=>{while(queue.length&&!stopFlag&&!failed)await run(queue.shift())});
 await Promise.all(workers);weekBusy=false;btn.textContent='✦ Generate whole week';
 msg.textContent=failed?`Stopped after ${done} of ${total}: ${failed}`:`Done: ${done} of ${total} lesson plans ready.`;loadToday();
};

/* ================= TERM & TIMETABLE ================= */
const ss=R.addPage('settings','Term & timetable','🗓 <span>Term &amp; timetable</span>',`
<div class="page-heading"><p class="eyebrow">SET UP ONCE</p><h1>Term &amp; timetable</h1><p>Your term dates and weekly timetable. They drive week numbers, "Next lesson" dates and the Today page.</p></div>
<form id="sForm" class="panel form-panel"><h3>Term calendar</h3><div class="form-grid">
<label>Term opens<input type="date" id="sStart"></label><label>Term closes<input type="date" id="sEnd"></label>
<label>Mid-term break starts<input type="date" id="sBs"></label><label>Mid-term break ends<input type="date" id="sBe"></label>
<label class="wide">Public holidays and school closures <small class="muted">One per line, date first: 2026-04-03 Good Friday</small><textarea id="sHol" rows="3" placeholder="2026-04-03 Good Friday"></textarea></label></div>
<h3>Weekly timetable</h3><p class="muted">One lesson per line as <b>Class | Subject</b>, in teaching order. A class and subject appears once per day.</p><div class="form-grid" id="sTT"></div>
<h3>Curriculum updates</h3><label class="wide">Notes added to every lesson plan <small class="muted">For example new KICD guidance, rationalised learning areas, school format changes</small><textarea id="sNotes" rows="3" maxlength="1500" placeholder="e.g. Use the 2026 rationalised designs; assessment per KNEC guidance"></textarea></label>
<div class="actions"><span class="message" id="sMsg"></span><button class="primary" type="submit">Save</button></div></form>`,()=>loadSettingsPage());
const $s=s=>ss.querySelector(s);
$s('#sTT').innerHTML=DN.map((d,i)=>`<label>${d}<textarea id="sD${i+1}" rows="4" placeholder="Grade 7 | Mathematics&#10;Grade 8 | Mathematics"></textarea></label>`).join('');
async function loadSettingsPage(){
 const st=await R.loadSettings(true),c=st.calendar||{};
 $s('#sStart').value=c.term_start||'';$s('#sEnd').value=c.term_end||'';$s('#sBs').value=c.break_start||'';$s('#sBe').value=c.break_end||'';$s('#sHol').value=c.holidays_text||'';$s('#sNotes').value=st.curriculum_notes||'';
 for(let d=1;d<=5;d++){const day=(st.timetable||[]).find(x=>x.day===d);$s('#sD'+d).value=((day&&day.items)||[]).map(i=>i.class_name+' | '+i.subject).join('\n')}
}
$s('#sForm').onsubmit=async e=>{e.preventDefault();
 const timetable=[1,2,3,4,5].map(d=>({day:d,items:$s('#sD'+d).value.split('\n').map(l=>l.split(/\s*[|,]\s*/)).filter(a=>a.length>=2&&a[0].trim()&&a[1].trim()).map(a=>({class_name:a[0].trim(),subject:a.slice(1).join(', ').trim()}))}));
 try{const r=await api('/settings',{method:'PUT',body:JSON.stringify({calendar:{term_start:$s('#sStart').value,term_end:$s('#sEnd').value,break_start:$s('#sBs').value,break_end:$s('#sBe').value,holidays_text:$s('#sHol').value},timetable,curriculum_notes:$s('#sNotes').value})});
  R.settings=await api('/settings');$s('#sMsg').textContent='Saved.';toast('Saved')}catch(err){$s('#sMsg').textContent=err.message}};

/* ================= ASSESSMENTS ================= */
const as=R.addPage('assess','Assessments','📊 <span>Assessments</span>',`
<div class="page-heading"><p class="eyebrow">ASSESSMENTS</p><h1>Marks and performance levels</h1><p>Paste your learners and marks. The app works out percentages, CBC performance levels (EE1 to BE2), the class mean and level counts.</p></div>
<div class="q-layout"><div><form id="aForm" class="panel form-panel"><div class="form-grid">
<label>Class<input id="aClass" placeholder="e.g. Grade 8" required></label><label>Subject<input id="aSubject" placeholder="e.g. Mathematics" required></label>
<label>Title<input id="aTitle" placeholder="e.g. CAT 1 Term 1" required></label><label>Date<input id="aDate" type="date"></label>
<label>Marked out of<input id="aOut" type="number" min="1" max="1000" value="100"></label>
<label>Scale<select id="aScale"><option value="eight">8 levels (EE1 to BE2), Grades 7 to 9</option><option value="four">4 levels (EE, ME, AE, BE)</option></select></label>
<label class="wide">Learners and marks <small class="muted">One per line: Name, mark. You can paste two columns straight from Excel. Leave the mark empty for absent.</small><textarea id="aMarks" rows="9" placeholder="Amina Wanjiru, 45&#10;Brian Otieno, 38"></textarea></label></div>
<div class="actions"><span class="message" id="aMsg"></span><button class="secondary" type="button" id="aCalc">Calculate</button><button class="primary" type="submit">Save</button></div></form>
<div id="aOutBox"></div></div>
<aside class="panel q-history"><h3>Saved assessments</h3><button type="button" class="secondary q-recbtn" id="aNew">+ New assessment</button><div id="aList"></div></aside></div>`,()=>loadAssess(),'settings');
const $a=s=>as.querySelector(s);let aid=null,aModel=null;
function parseMarks(text){return text.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{let name,mark;const parts=l.split(/[\t,;]+/).map(x=>x.trim());if(parts.length>=2){name=parts.slice(0,-1).join(' ');mark=parts.at(-1)}else{const m=l.match(/^(.+?)\s+(\d+(?:\.\d+)?)$/);if(m){name=m[1];mark=m[2]}else{name=l;mark=''}}const n=mark===''?null:Number(mark);return {name,mark:Number.isFinite(n)?n:null}})}
const formData=()=>({class_name:$a('#aClass').value.trim(),subject:$a('#aSubject').value.trim(),title:$a('#aTitle').value.trim(),date:$a('#aDate').value,out_of:Math.max(1,parseInt($a('#aOut').value)||100),scale:$a('#aScale').value,marks:parseMarks($a('#aMarks').value)});
function calc(){const d=formData();if(!d.marks.length){$a('#aMsg').textContent='Add at least one learner.';return null}const over=d.marks.filter(m=>m.mark!==null&&m.mark>d.out_of);if(over.length)$a('#aMsg').textContent=`${over.length} mark(s) are higher than ${d.out_of}. Check them.`;else $a('#aMsg').textContent='';
 aModel=R.assessModel(d,P());const box=$a('#aOutBox');box.innerHTML=`<div class="q-bar panel"><b>${d.marks.length} learners · mean ${aModel.stats.mean.toFixed(1)}%</b><div class="q-bar-btns"><button class="secondary" id="aWord" type="button">⬇ Word</button><button class="secondary" id="aPrint" type="button">🖨 PDF / Print</button>${aid?'<button class="secondary" id="aDel" type="button">Delete</button>':''}</div></div><div class="panel q-lesson">${R.toHtml(aModel)}</div>`;
 box.querySelector('#aWord').onclick=async()=>R.download(await R.toDocx(aModel),aModel.file);box.querySelector('#aPrint').onclick=()=>R.showModal(aModel,true);
 const del=box.querySelector('#aDel');if(del)del.onclick=async()=>{if(!confirm('Delete this assessment?'))return;await api('/assessments/'+aid,{method:'DELETE'});newForm();loadAssess()};return d}
async function loadAssess(){try{const l=(await api('/assessments')).assessments||[];$a('#aList').innerHTML=l.length?l.map(a=>`<button type="button" class="q-hist" data-id="${esc(a.id)}"><b>${esc(a.title)}</b><small>${esc(a.class_name)} · ${esc(a.subject)}</small><span>${a.count} learners${a.date?' · '+esc(a.date):''}</span></button>`).join(''):'<p class="muted">Nothing saved yet.</p>';$a('#aList').querySelectorAll('.q-hist').forEach(b=>b.onclick=()=>openA(b.dataset.id))}catch{}}
async function openA(id){try{const a=(await api('/assessments/'+id)).assessment;aid=a.id;$a('#aClass').value=a.class_name;$a('#aSubject').value=a.subject;$a('#aTitle').value=a.title;$a('#aDate').value=a.date||'';$a('#aOut').value=a.out_of;$a('#aScale').value=a.scale;$a('#aMarks').value=a.marks.map(m=>m.name+', '+(m.mark===null?'':m.mark)).join('\n');calc()}catch(e){toast(e.message)}}
function newForm(){aid=null;$a('#aForm').reset();$a('#aOutBox').innerHTML='';aModel=null;$a('#aMsg').textContent=''}
$a('#aCalc').onclick=calc;$a('#aNew').onclick=newForm;
$a('#aForm').onsubmit=async e=>{e.preventDefault();const d=calc();if(!d)return;try{if(aid)await api('/assessments/'+aid,{method:'PUT',body:JSON.stringify(d)});else{const r=await api('/assessments',{method:'POST',body:JSON.stringify(d)});aid=r.id}calc();loadAssess();$a('#aMsg').textContent='Saved.'}catch(err){$a('#aMsg').textContent=err.message}};

/* ================= legal links ================= */
const lg='<div class="legal"><a href="/privacy.html" target="_blank" rel="noopener">Privacy</a> · <a href="/terms.html" target="_blank" rel="noopener">Terms</a></div>';
document.querySelector('#logoutBtn').insertAdjacentHTML('afterend',lg);
const card=document.querySelector('.auth-card');if(card)card.insertAdjacentHTML('beforeend',lg);
})();
