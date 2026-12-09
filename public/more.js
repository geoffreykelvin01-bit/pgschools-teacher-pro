(()=>{
const R=PGR,esc=R.esc,ST=PGStore,L=PGL,P=()=>(typeof profile==='object'&&profile)||{};
const DN=['Monday','Tuesday','Wednesday','Thursday','Friday'];
const key=(c,s,d)=>c.toLowerCase()+'|'+s.toLowerCase()+'|'+d;

/* ================= TODAY ================= */
const td=R.addPage('today','Today','📅 <span>Today</span>',`
<div class="page-heading"><p class="eyebrow">TODAY</p><h1>Today's lessons</h1><p>Your timetable for the day. Tap a lesson to get its plan, or prepare the whole week at once.</p></div>
<div class="panel form-panel"><div class="t-bar"><button class="secondary" id="tPrev" type="button">◀</button><input id="tDate" type="date"><button class="secondary" id="tNext" type="button">▶</button><button class="secondary" id="tToday" type="button">Today</button><span style="flex:1"></span><button class="primary" id="tWeek" type="button">✦ Prepare whole week</button></div>
<p class="message" id="tMsg"></p><div id="tList"></div></div>`,()=>loadToday(),'quick');
const $t=s=>td.querySelector(s);
let stopFlag=false,weekBusy=false;
function slots(date,st){const dow=R.parse(date).getDay();const day=(st.timetable||[]).find(x=>x.day===dow);const seen=new Set();return ((day&&day.items)||[]).filter(i=>{const k=(i.class_name+i.subject).toLowerCase();if(seen.has(k))return false;seen.add(k);return true})}
async function loadToday(){
 const st=await R.loadSettings(true);if(!$t('#tDate').value)$t('#tDate').value=R.fmt(new Date());
 const date=$t('#tDate').value,box=$t('#tList');
 if(!(st.timetable||[]).some(x=>x.items&&x.items.length)){box.innerHTML='<p class="muted">Set up your weekly timetable first under <b>Term &amp; timetable</b>.</p><button class="primary" type="button" id="tGoSet">Open Term &amp; timetable</button>';box.querySelector('#tGoSet').onclick=()=>go('settings');return}
 if(!R.isTeaching(date,st.calendar)){box.innerHTML=`<p class="muted"><b>${esc(R.longDate(date))}</b> is not a teaching day in your calendar (weekend, holiday, break or outside term).</p>`;return}
 const items=slots(date,st),ls=await ST.lessonsBetween(date,date),map={};ls.forEach(l=>map[key(l.class_name,l.subject,l.date)]=l);
 box.innerHTML=`<h3 class="t-day">${esc(R.longDate(date))}</h3>`+(items.length?items.map((i,n)=>{const l=map[key(i.class_name,i.subject,date)];return `<div class="t-row"><div><b>${esc(i.class_name)} · ${esc(i.subject)}</b><small class="muted">${l?'Lesson '+l.lesson_no+(l.content.sub_strand?' · '+esc(l.content.sub_strand):''):'Not prepared yet'}</small></div><button class="${l?'secondary':'primary'}" data-n="${n}" type="button">${l?'Open':'✦ Prepare'}</button></div>`}).join(''):'<p class="muted">No lessons on your timetable for this day.</p>');
 box.querySelectorAll('button[data-n]').forEach(b=>b.onclick=async()=>{const i=items[+b.dataset.n],l=map[key(i.class_name,i.subject,date)];
  if(l)return PGQ.openLesson(i.class_name,i.subject,date);
  b.disabled=true;b.textContent='Preparing…';try{let x=await L.ensure(i.class_name,i.subject,date);if(!x)await L.ai(i.class_name,i.subject,date,'',null);await PGQ.openLesson(i.class_name,i.subject,date)}catch(e){toast(e.message);b.disabled=false;b.textContent='✦ Prepare'}});
}
$t('#tDate').onchange=loadToday;
$t('#tPrev').onclick=()=>{const d=R.parse($t('#tDate').value);d.setDate(d.getDate()-1);$t('#tDate').value=R.fmt(d);loadToday()};
$t('#tNext').onclick=()=>{const d=R.parse($t('#tDate').value);d.setDate(d.getDate()+1);$t('#tDate').value=R.fmt(d);loadToday()};
$t('#tToday').onclick=()=>{$t('#tDate').value=R.fmt(new Date());loadToday()};
$t('#tWeek').onclick=async()=>{
 if(weekBusy){stopFlag=true;$t('#tMsg').textContent='Stopping after the current lesson…';return}
 const st=await R.loadSettings(),days=R.weekDays($t('#tDate').value),msg=$t('#tMsg'),have=new Set((await ST.lessonsBetween(days[0],days[4])).map(l=>key(l.class_name,l.subject,l.date)));
 const todo=[];let aiCount=0;
 for(const d of days){if(!R.isTeaching(d,st.calendar))continue;for(const i of slots(d,st)){if(have.has(key(i.class_name,i.subject,d)))continue;const tr=await ST.getTrack(i.class_name,i.subject);const rule=!!(tr&&tr.rows&&tr.rows.length);if(!rule)aiCount++;todo.push({...i,date:d,rule})}}
 if(!todo.length){msg.textContent='Every lesson this week already has a plan.';return}
 if(!confirm(`Prepare ${todo.length} lesson plan${todo.length>1?'s':''} for this week?`+(aiCount?` ${aiCount} of them have no scheme, so they use the AI (a daily limit applies).`:' They come straight from your schemes, with no AI.')))return;
 weekBusy=true;stopFlag=false;const btn=$t('#tWeek');btn.textContent='■ Stop';let done=0,failed='';
 for(const it of todo){if(stopFlag||failed)break;try{if(it.rule)await L.ensure(it.class_name,it.subject,it.date);else await L.ai(it.class_name,it.subject,it.date,'',null);done++;msg.textContent=`Prepared ${done} of ${todo.length}…`;loadToday()}catch(e){failed=e.message}}
 weekBusy=false;btn.textContent='✦ Prepare whole week';msg.textContent=failed?`Stopped after ${done} of ${todo.length}: ${failed}`:`Done: ${done} of ${todo.length} lesson plans ready.`;loadToday();
};

/* ================= TERM & TIMETABLE ================= */
const ss=R.addPage('settings','Term & timetable','🗓 <span>Term &amp; timetable</span>',`
<div class="page-heading"><p class="eyebrow">SET UP ONCE</p><h1>Term &amp; timetable</h1><p>Your term dates and weekly timetable. They drive week numbers, "Next lesson" dates and the Today page.</p></div>
<form id="sForm" class="panel form-panel"><h3>Term calendar</h3><div class="form-grid">
<label>Term opens<input type="date" id="sStart"></label><label>Term closes<input type="date" id="sEnd"></label>
<label>Mid-term break starts<input type="date" id="sBs"></label><label>Mid-term break ends<input type="date" id="sBe"></label>
<label class="wide">Public holidays and school closures <small class="muted">One per line, date first: 2027-04-02 Good Friday</small><textarea id="sHol" rows="3" placeholder="2027-04-02 Good Friday"></textarea></label></div>
<h3>Weekly timetable</h3><p class="muted">One lesson per line as <b>Class | Subject</b>, in teaching order. A class and subject appears once per day.</p><div class="form-grid" id="sTT"></div>
<h3>Curriculum updates</h3><label class="wide">Notes added to every AI lesson plan <small class="muted">For example new KICD guidance or school format changes</small><textarea id="sNotes" rows="3" maxlength="1500" placeholder="e.g. Use the rationalised learning designs"></textarea></label>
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
 try{await api('/settings',{method:'PUT',body:JSON.stringify({calendar:{term_start:$s('#sStart').value,term_end:$s('#sEnd').value,break_start:$s('#sBs').value,break_end:$s('#sBe').value,holidays_text:$s('#sHol').value},timetable,curriculum_notes:$s('#sNotes').value})});
  R.settings=await api('/settings');$s('#sMsg').textContent='Saved.';toast('Saved')}catch(err){$s('#sMsg').textContent=err.message}};

/* ================= RECORDS OF WORK ================= */
const rc=R.addPage('records','Records of work','📋 <span>Records of work</span>',`
<div class="page-heading"><p class="eyebrow">RECORDS OF WORK</p><h1>Records of work</h1><p>Every lesson plan feeds the record of work automatically. After teaching, type a remark beside the lesson. Then save the record as PDF or Word.</p></div>
<div class="panel form-panel"><label>Class and subject<select id="rSel"></select></label><div id="rBody"></div></div>`,()=>loadRecords(),'quick');
const $r=s=>rc.querySelector(s);
async function loadRecords(){
 const tr=await ST.allTracks(),sel=$r('#rSel'),prev=sel.value;
 sel.innerHTML=tr.length?tr.map(t=>`<option value="${esc(t.class_name)}|||${esc(t.subject)}">${esc(t.class_name)} · ${esc(t.subject)}</option>`).join(''):'';
 if(prev&&[...sel.options].some(o=>o.value===prev))sel.value=prev;
 if(!tr.length){$r('#rBody').innerHTML='<p class="muted">No lessons yet. Create lesson plans first under <b>Term plan</b> or <b>Lesson plans</b>.</p>';return}
 showRecords();
}
async function showRecords(){
 const [c,s]=$r('#rSel').value.split('|||'),ls=await ST.lessons(c,s);
 $r('#rBody').innerHTML=`<div class="q-bar-btns" style="margin:12px 0"><button class="primary" id="rView" type="button">Preview, save or share</button></div><div class="adm-scroll"><table class="adm-t"><tr><th>Wk</th><th>Date</th><th>Sub-strand / topic</th><th>Remark (what was taught)</th></tr>${ls.map(l=>`<tr><td>${l.week_no||''}</td><td>${esc(l.date.split('-').reverse().join('/'))}</td><td>${esc(l.content.sub_strand||'')}</td><td><input class="rr" data-d="${esc(l.date)}" maxlength="300" value="${esc(l.content.remark||'')}" placeholder="e.g. Taught"></td></tr>`).join('')}</table></div>`;
 $r('#rView').onclick=()=>L.openRecord(c,s);
 $r('#rBody').querySelectorAll('.rr').forEach(i=>i.onchange=async()=>{const l=await ST.getLesson(c,s,i.dataset.d);if(!l)return;l.content.remark=i.value.slice(0,300);await ST.putLesson(c,s,l);toast('Saved')});
}
$r('#rSel').onchange=showRecords;
})();
