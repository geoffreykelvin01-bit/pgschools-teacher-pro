/* Start page for people who are not signed in: what the app is, a working demo, then sign in or create an account. */
(()=>{
const $=s=>document.querySelector(s),R=window.PGR,esc=R.esc;
const VIEWS={landing:'#landingView',demo:'#demoView',auth:'#authView'};
let view=null;
let demoReady=false;
function show(v){view=v;if(v==='demo'&&!demoReady){demoReady=true;try{wireDemo($('#demoView'))}catch(e){console.error(e)}}for(const k in VIEWS){const el=$(VIEWS[k]);if(el)el.classList.toggle('hidden',k!==v)}window.scrollTo(0,0);
 if(v==='landing'||v==='demo')requestAnimationFrame(()=>R.fitThumbs(document))}
function go(v,mode){history.pushState({k:'v',v},'');show(v);if(v==='auth'&&mode&&window.setAuth)setAuth(mode)}
let info=false;
function openInfo(){if(info)return;info=true;history.pushState({k:'ov'},'');$('#appView').classList.add('hidden');const el=$('#landingView');el.classList.remove('hidden');el.classList.add('lv-info');window.scrollTo(0,0);requestAnimationFrame(()=>R.fitThumbs(el))}
function closeInfo(){if(!info)return;info=false;const el=$('#landingView');el.classList.add('hidden');el.classList.remove('lv-info');$('#appView').classList.remove('hidden');window.scrollTo(0,0)}
window.PGView={openInfo,closeInfo,infoOpen:()=>info,show,go,get:()=>view,reset:()=>{view=null}};

/* ---------- start page ---------- */
const FEATURES=[
 ['A whole term in one step','Choose a built-in scheme of work, or upload your own as Word or PDF. Every lesson plan and record of work for the term is made at once, with no typing.'],
 ["Today's lessons",'Enter your weekly timetable once. Each morning, open the day\'s lesson plans, or prepare the whole week in one tap.'],
 ['Lesson plan layouts','Detailed, CBC table, CBC narrative, Simple, and timed layouts every 5 or 10 minutes. Core competencies, values and PCIs are filled in and linked to the lesson development.'],
 ['Records of work','After teaching, add your remarks. The record is built from your lesson plans.'],
 ['Your name on every page','Your name, TSC number, school, logo and signature print on every plan and record.'],
 ['Saved on your phone','Save as PDF or Word, or share to WhatsApp. Your lesson plans stay on your phone, not on a server. Make a backup in one tap.']];
const STEPS=[
 ['Create a free account','Enter your email and a password. Then add your name, school and TSC number in Settings.'],
 ['Choose your scheme of work','Pick a built-in scheme, or upload yours as Word or PDF.'],
 ['Get your lesson plans','Every lesson plan and record of work for the term appears, ready to edit.'],
 ['Save or share','Save as PDF or Word, print, or send on WhatsApp.']];
const FAQ=[
 ['Is it free?','Yes. The account is free. Lesson plans, records of work and the layouts above are included.'],
 ['Where are my lesson plans kept?','On your own phone. The server keeps only your account, profile, timetable and a short list of file names. Use Download backup to move your work to another phone.'],
 ['Which curricula does it cover?','CBC/CBE and 8-4-4 schemes are available in the library. You can also upload your own scheme of work and the plans are built from it.'],
 ['Do I need the internet?','You need it to sign in and to load schemes. Once your plans are on the phone you can open and save them again.'],
 ['Can I use my school\'s own template?','Pick the closest layout. Your name, TSC number, school, logo and signature are added to it. Tell the developer if your school needs a different format.']];

function landing(){
 const el=document.createElement('div');el.id='landingView';el.className='lv hidden';
 el.innerHTML=`
<header class="lv-bar"><div class="lv-brand"><img src="/assets/teacher-pro-logo.png" alt=""><span>PGSchools Teacher Pro</span></div><nav><button type="button" class="lv-cta-sm lv-back-app hidden" id="lvBackApp">← Back to the app</button><button type="button" class="text-btn" data-lv="auth-login">Sign in</button><button type="button" class="lv-cta-sm" data-lv="demo">Try the demo</button><button type="button" class="theme-btn" data-theme-toggle aria-label="Switch theme">☾</button></nav></header>
<section class="lv-hero"><div class="lv-hero-txt"><h1>Lesson plans and records of work, made from your scheme of work.</h1><p>Choose your scheme and the whole term's lesson plans are ready in seconds. Save them as PDF or Word, straight from your phone. No typing, no waiting.</p><div class="lv-actions"><button type="button" class="lv-cta" data-lv="demo">Try the demo</button><button type="button" class="lv-ghost" data-lv="auth-register">Create a free account</button></div><p class="lv-note">The demo opens right here with sample data. You do not need an account.</p></div>
<div class="lv-paper"><div class="lv-seg" role="tablist"></div><div class="lv-sheet"></div><p class="lv-cap">A real lesson plan, made by the app. Tap a layout to switch.</p></div></section>
<section class="lv-sec"><h2>What you get</h2><div class="lv-feat">${FEATURES.map(f=>`<div><b>${esc(f[0])}</b><p>${esc(f[1])}</p></div>`).join('')}</div></section>
<section class="lv-sec lv-alt"><h2>How it works</h2><ol class="lv-steps">${STEPS.map(s=>`<li><b>${esc(s[0])}</b><span>${esc(s[1])}</span></li>`).join('')}</ol></section>
<section class="lv-sec"><h2>Every layout, as it prints</h2><p class="lv-lead">These are real samples. Tap one to see it full size.</p><div class="lp-grid lv-grid"></div></section>
<section class="lv-sec lv-alt"><h2>Common questions</h2><div class="lv-faq">${FAQ.map(f=>`<details><summary>${esc(f[0])}</summary><p>${esc(f[1])}</p></details>`).join('')}</div></section>
<section class="lv-final"><h2>Ready to see your own term plan?</h2><div class="lv-actions"><button type="button" class="lv-cta" data-lv="auth-register">Create a free account</button><button type="button" class="lv-ghost" data-lv="demo">Try the demo first</button></div><p class="lv-contact">Questions? Mr. Geoffrey, developer: <a href="tel:+254746747806">0746 747 806</a> · <a href="https://wa.me/254746747806" target="_blank" rel="noopener">WhatsApp</a> · <a href="mailto:geoffreykelvin01@gmail.com">geoffreykelvin01@gmail.com</a></p><p class="lv-contact"><a href="/privacy.html">Privacy</a> · <a href="/terms.html">Terms</a></p></section>`;
 return el}

function wireLanding(el){
 const seg=el.querySelector('.lv-seg'),sheet=el.querySelector('.lv-sheet');
 const HERO=['cbc','paps','detailed'];let cur='cbc';
 const paint=()=>{seg.innerHTML=HERO.map(k=>`<button type="button" role="tab" class="${k===cur?'on':''}" data-k="${k}">${esc(R.layoutInfo(k)[1])}</button>`).join('');
  sheet.innerHTML='';sheet.appendChild(R.layoutThumb(cur,430));R.fitThumbs(sheet);
  seg.querySelectorAll('button').forEach(b=>b.onclick=()=>{cur=b.dataset.k;paint()})};
 paint();
 R.fillLayoutGrid(el.querySelector('.lv-grid'),{pick:false,h:240});
}

/* ---------- demo ---------- */
const TABS=[['plan','Lesson plan'],['record','Record of work'],['today',"Today's lessons"]];
function demo(){
 const el=document.createElement('div');el.id='demoView';el.className='dm hidden';
 el.innerHTML=`<header class="lv-bar"><div class="lv-brand"><button type="button" class="text-btn" data-dm="back" aria-label="Back">← Back</button><span>Demo</span></div><nav><button type="button" class="lv-cta-sm" data-lv="auth-register">Create free account</button><button type="button" class="theme-btn" data-theme-toggle aria-label="Switch theme">☾</button></nav></header>
<main class="dm-main"><p class="dm-banner">This is a demo with sample data. Nothing you do here is saved. Create a free account to use your own scheme of work.</p>
<div class="seg dm-tabs">${TABS.map((t,i)=>`<button type="button" data-t="${t[0]}" class="${i?'':'on'}">${t[1]}</button>`).join('')}</div>
<section data-p="plan"><div class="dm-ctl"><label>Layout<select class="dm-lay">${R.LPF.map(x=>`<option value="${x[0]}">${esc(x[1])}</option>`).join('')}</select></label><div class="actions"><button type="button" class="primary" data-sv="pdf">⬇ Save sample PDF</button><button type="button" class="secondary" data-sv="docx">⬇ Save sample Word</button></div></div><p class="muted dm-desc"></p><div class="panel q-lesson dm-out"></div></section>
<section data-p="record" class="hidden"><p class="muted">Records of work are built from your lesson plans. After teaching, you add a remark for each lesson.</p><div class="panel q-lesson dm-rec" style="overflow:auto"></div><div class="actions"><button type="button" class="primary" data-sv="rec">⬇ Save sample PDF</button></div></section>
<section data-p="today" class="hidden"><p class="muted">Monday, 4 January 2027. Your timetable shows the day's lessons. Open a plan with one tap.</p><div class="dm-today"><div class="t-row"><div><b>8:00 · Grade 7 · Mathematics</b><small class="muted">Place value · Lesson 1, Week 1</small></div><button type="button" class="primary" data-open="plan">Open lesson plan</button></div><div class="t-row"><div><b>9:20 · Grade 8 · Mathematics</b><small class="muted">Sample lesson, available when you sign up</small></div><button type="button" class="secondary" disabled>Open lesson plan</button></div><div class="t-row"><div><b>11:00 · Grade 9 · Mathematics</b><small class="muted">Sample lesson, available when you sign up</small></div><button type="button" class="secondary" disabled>Open lesson plan</button></div></div><div class="note">With an account, tap <b>Prepare whole week</b> and every lesson plan for the week is made at once.</div></section>
<div class="dm-end"><b>Like what you see?</b><span>Make plans from your own scheme of work.</span><button type="button" class="lv-cta" data-lv="auth-register">Create a free account</button></div></main>`;
 return el}

function wireDemo(el){
 const sel=el.querySelector('.dm-lay'),out=el.querySelector('.dm-out'),desc=el.querySelector('.dm-desc');
 const lay=()=>R.applyInk(R.layoutModel(sel.value));
 const rec=()=>R.applyInk(R.recordModel(R.sampleRecord,'Grade 7','Mathematics',R.sampleProfile));
 const drawPlan=()=>{out.innerHTML=R.toHtml(lay());desc.textContent=R.layoutInfo(sel.value)[2]};
 const drawRec=()=>{el.querySelector('.dm-rec').innerHTML=R.toHtml(rec())};
 sel.value='cbc';sel.onchange=drawPlan;drawPlan();drawRec();
 const tab=t=>{el.querySelectorAll('.dm-tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));el.querySelectorAll('[data-p]').forEach(s=>s.classList.toggle('hidden',s.dataset.p!==t))};
 el.querySelectorAll('.dm-tabs button').forEach(b=>b.onclick=()=>tab(b.dataset.t));
 el.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>tab(b.dataset.open));
 el.querySelectorAll('[data-sv]').forEach(b=>b.onclick=()=>{const k=b.dataset.sv;if(k==='rec')R.exportDoc(rec(),'pdf');else R.exportDoc(lay(),k)});
 document.addEventListener('pg-layout',()=>{if(view==='demo'){drawPlan();drawRec()}});
 el.querySelector('[data-dm=back]').onclick=()=>history.back();
}

/* ---------- start-up splash: shown at once, so the screen is never blank while we check the sign-in ---------- */
function hideSplash(){const s=$('#bootSplash');if(s)s.remove()}
setTimeout(()=>{if($('#bootSplash')&&typeof window.showAuth==='function'){try{window.showAuth()}catch{hideSplash();const a=$('#authView');if(a)a.classList.remove('hidden')}}},7000);

/* ---------- build the views ---------- */
function build(){
 if($('#landingView'))return;
 const L=landing(),D=demo(),auth=$('#authView');
 auth.before(L);auth.before(D);auth.classList.add('hidden');
 try{wireLanding(L)}catch(e){console.error(e)}$('#lvBackApp').onclick=()=>history.back();
 const back=document.createElement('button');back.type='button';back.className='text-btn auth-back';back.textContent='← Back';back.onclick=()=>history.back();
 auth.querySelector('.auth-card').prepend(back);
 document.addEventListener('click',e=>{const b=e.target.closest('[data-lv]');if(!b)return;const v=b.dataset.lv;
  if(v==='demo')go('demo');else if(v==='auth-login')go('auth','login');else if(v==='auth-register')go('auth','register')});
 /* the theme button inside the new views */
 document.querySelectorAll('#landingView [data-theme-toggle],#demoView [data-theme-toggle]').forEach(b=>{b.textContent=window.PGTheme&&PGTheme.get()==='dark'?'☀':'☾';b.addEventListener('click',()=>PGTheme.toggle())});
}
document.addEventListener('DOMContentLoaded',build);
if(document.readyState!=='loading')build();

const _showAuth=window.showAuth;
window.showAuth=function(){_showAuth.apply(this,arguments);hideSplash();try{build()}catch(e){console.error(e);$('#authView').classList.remove('hidden');return}
 const st=history.state;const keep=st&&st.k==='v'&&VIEWS[st.v]?st.v:'landing';
 if(!(st&&st.k==='v'))history.replaceState({k:'v',v:'landing'},'');
 show(keep)};
const _showApp=window.showApp;
window.showApp=function(){hideSplash();view=null;['#landingView','#demoView'].forEach(s=>{const e=$(s);if(e)e.classList.add('hidden')});return _showApp.apply(this,arguments)};
})();
