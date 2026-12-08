(()=>{
const R=PGR,esc=R.esc,P=()=>(typeof profile==='object'&&profile)||{};
const DN=['Monday','Tuesday','Wednesday','Thursday','Friday'];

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

/* ================= legal links ================= */
const lg='<div class="legal"><a href="/privacy.html" target="_blank" rel="noopener">Privacy</a> · <a href="/terms.html" target="_blank" rel="noopener">Terms</a></div>';
document.querySelector('#logoutBtn').insertAdjacentHTML('afterend',lg);
const card=document.querySelector('.auth-card');if(card)card.insertAdjacentHTML('beforeend',lg);
})();
