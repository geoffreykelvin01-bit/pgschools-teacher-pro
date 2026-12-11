/* Version 2.2: anonymous counts, share with a colleague, backup nudge, backup to Google Drive, and editing a plan before saving. */
(()=>{
const $=s=>document.querySelector(s);

/* ---------- anonymous counts (event name only, nothing about the person) ---------- */
const Track={send(name,once){try{if(once){const k='pgtp-t-'+name;if(localStorage.getItem(k))return;localStorage.setItem(k,'1')}
 fetch('/api/track',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name}),keepalive:true,credentials:'omit'}).catch(()=>{})}catch{}}};
window.PGTrack=Track;
try{if(!sessionStorage.getItem('pgtp-lv')){sessionStorage.setItem('pgtp-lv','1');Track.send('landing_view')}}catch{}
document.addEventListener('click',e=>{const b=e.target.closest('[data-lv]');if(!b)return;const v=b.dataset.lv;
 if(v==='demo')Track.send('demo_open');else if(v==='auth-register')Track.send('signup_click');
 if(e.target.closest('[data-install]'))Track.send('install_click')});
document.addEventListener('click',e=>{if(e.target.closest('[data-install]'))Track.send('install_click');if(e.target.closest('#demoView [data-sv]'))Track.send('demo_save')},true);

/* ---------- share with a colleague ---------- */
const SHARE_TEXT='PGSchools Teacher Pro makes lesson plans and records of work from your scheme of work, and saves them as PDF or Word on your phone. Try the demo here, no account needed:';
async function share(){
 Track.send('share_click');const url=location.origin+'/';
 try{if(navigator.share){await navigator.share({title:'PGSchools Teacher Pro',text:SHARE_TEXT,url});return}}catch(e){if(e&&e.name==='AbortError')return}
 window.open('https://wa.me/?text='+encodeURIComponent(SHARE_TEXT+' '+url),'_blank','noopener')}
function mkShare(cls,label){const b=document.createElement('button');b.type='button';b.dataset.share='1';b.className=cls;b.innerHTML=label||'↗ Share with a colleague';b.onclick=share;return b}
function injectShare(){
 const lf=$('#landingView .lv-final .lv-actions');if(lf&&!lf.querySelector('[data-share]'))lf.append(mkShare('lv-ghost'));
 const sb=$('.sidebar-bottom');if(sb&&!sb.querySelector('[data-share]')){const b=mkShare('nav','↗ <span>Share with a colleague</span>');sb.insertBefore(b,$('#logoutBtn'))}
 if(sb&&!sb.querySelector('[data-how]')){const b=document.createElement('button');b.type='button';b.dataset.how='1';b.className='nav';b.innerHTML='? <span>How it works</span>';b.onclick=()=>window.PGView&&PGView.openInfo();sb.insertBefore(b,sb.firstChild)}
 const ab=$('#page-about .q-bar-btns');if(ab&&!ab.querySelector('[data-share]'))ab.append(mkShare('secondary'))}

/* ---------- first plan made on this phone ---------- */
async function firstPlan(){try{const u=await PGStore.usage();if(u.lessons>0)Track.send('first_plan',true)}catch{}}
const _log=window.PGH&&PGH.log;if(_log){PGH.log=function(){Track.send('first_save',true);return _log.apply(this,arguments)}}

/* ---------- backup: nudge, share the file, Google Drive ---------- */
const DAY=864e5,fmtDate=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
async function nudge(){
 try{const u=await PGStore.usage();let host=$('#backupNudge');
  if(!host){host=document.createElement('div');host.id='backupNudge';host.className='note hidden';const st=$('#page-home .stats');st&&st.before(host)}
  const last=await PGStore.kvGet('lastBackup');
  const need=u.lessons>0&&(!last||Date.now()-last>14*DAY);
  host.classList.toggle('hidden',!need);
  if(need){host.innerHTML=(last?'Your last backup was on '+fmtDate(last)+'. ':'You have not made a backup yet. ')+'If this phone is lost, your lesson plans and remarks go with it. <button type="button" class="text-btn" id="nudgeGo">Back up now</button>';$('#nudgeGo').onclick=()=>go('device')}}catch{}}

async function backupBlob(){const o=await PGStore.exportAll();return new Blob([JSON.stringify(o)],{type:'application/json'})}
const msg=t=>{const m=$('#drvMsg');if(m)m.textContent=t};

let clientId=null,tokenClient=null,accessToken=null,tokenExp=0;
async function cfg(){if(clientId!==null)return clientId;try{const r=await fetch('/api/config');clientId=(await r.json()).googleClientId||''}catch{clientId=''}return clientId}
function loadGis(){return new Promise((res,rej)=>{if(window.google&&google.accounts&&google.accounts.oauth2)return res();const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=res;s.onerror=()=>rej(new Error('Could not reach Google. Check your internet and try again.'));document.head.appendChild(s)})}
async function token(){
 if(accessToken&&Date.now()<tokenExp)return accessToken;
 const id=await cfg();if(!id)throw new Error('Google Drive backup has not been switched on by the administrator yet. Use Download backup or Share backup file for now.');
 await loadGis();
 return new Promise((res,rej)=>{tokenClient=google.accounts.oauth2.initTokenClient({client_id:id,scope:'https://www.googleapis.com/auth/drive.appdata',callback:r=>{if(r.error)return rej(new Error('Google sign-in was cancelled or refused.'));accessToken=r.access_token;tokenExp=Date.now()+(Number(r.expires_in||3000)-60)*1000;res(accessToken)},error_callback:()=>rej(new Error('Google sign-in was cancelled.'))});tokenClient.requestAccessToken()})}
const NAME='TeacherPro-backup.json';
async function findFile(t){const r=await fetch('https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&fields=files(id,modifiedTime)&q='+encodeURIComponent("name='"+NAME+"'"),{headers:{authorization:'Bearer '+t}});if(!r.ok)throw new Error('Google Drive refused the request ('+r.status+').');return (await r.json()).files||[]}
async function driveBackup(){
 const t=await token(),blob=await backupBlob(),f=(await findFile(t))[0];
 if(f){const r=await fetch('https://www.googleapis.com/upload/drive/v3/files/'+f.id+'?uploadType=media',{method:'PATCH',headers:{authorization:'Bearer '+t,'content-type':'application/json'},body:blob});if(!r.ok)throw new Error('Could not save the backup to Google Drive.')}
 else{const meta={name:NAME,parents:['appDataFolder']},fd=new FormData();fd.append('metadata',new Blob([JSON.stringify(meta)],{type:'application/json'}));fd.append('file',blob);
  const r=await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',{method:'POST',headers:{authorization:'Bearer '+t},body:fd});if(!r.ok)throw new Error('Could not save the backup to Google Drive.')}
 await PGStore.kvSet('lastBackup',Date.now());nudge();paintDrive()}
async function driveRestore(){
 const t=await token(),f=(await findFile(t))[0];if(!f)throw new Error('No backup was found in this Google account.');
 const r=await fetch('https://www.googleapis.com/drive/v3/files/'+f.id+'?alt=media',{headers:{authorization:'Bearer '+t}});if(!r.ok)throw new Error('Could not read the backup from Google Drive.');
 const n=await PGStore.importAll(await r.json());if(window.PGDev)PGDev.refresh();if(window.loadAll)loadAll();return n}
async function shareFile(){
 const blob=await backupBlob(),file=new File([blob],'TeacherPro-backup-'+new Date().toISOString().slice(0,10)+'.json',{type:'application/json'});
 if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:'Teacher Pro backup'});await PGStore.kvSet('lastBackup',Date.now());nudge();return true}catch(e){if(e&&e.name==='AbortError')return true}}
 PGF.download(blob,file.name);await PGStore.kvSet('lastBackup',Date.now());nudge();return false}
async function paintDrive(){const last=await PGStore.kvGet('lastBackup'),el=$('#drvLast');if(el)el.textContent=last?'Last backup: '+fmtDate(last)+'.':'No backup made on this phone yet.'}
function devPanel(){
 const pg=$('#page-device');if(!pg||$('#drvPanel'))return;
 const p=document.createElement('div');p.id='drvPanel';p.className='panel form-panel';p.style.marginTop='14px';
 p.innerHTML='<h3>Keep a copy safe</h3><p class="muted">Lesson plans live only on this phone. A copy in Google Drive means a lost or broken phone does not cost you your records of work.</p><p class="muted" id="drvLast"></p><div class="actions" style="justify-content:flex-start"><button class="primary" type="button" id="drvUp">☁ Back up to Google Drive</button><button class="secondary" type="button" id="drvDown">Restore from Google Drive</button><button class="secondary" type="button" id="drvShare">↗ Share backup file</button></div><p class="message" id="drvMsg"></p>';
 pg.append(p);
 const run=(id,fn,busy,done)=>{const b=$(id);b.onclick=async()=>{b.disabled=true;msg(busy);try{const r=await fn();msg(typeof done==='function'?done(r):done)}catch(e){msg(e.message)}b.disabled=false}};
 run('#drvUp',driveBackup,'Opening Google…','Backup saved to your Google Drive.');
 const dn=$('#drvDown');dn.onclick=async()=>{if(!confirm('Restore the backup from Google Drive? Plans with the same name on this phone are replaced.'))return;dn.disabled=true;msg('Opening Google…');try{const n=await driveRestore();msg('Restored '+n+' lesson plans.')}catch(e){msg(e.message)}dn.disabled=false};
 run('#drvShare',shareFile,'Preparing the file…',r=>r?'Backup shared.':'Sharing is not available here, so the backup was saved to Downloads.');
 paintDrive()}
document.addEventListener('DOMContentLoaded',devPanel);if(document.readyState!=='loading')devPanel();

/* ---------- edit a plan before saving ---------- */
let editing=false,dirty=false;
const modal=()=>$('#previewModal'),box=()=>$('#previewContent');
function setEditing(on){
 editing=on;const bx=box();bx.classList.toggle('pv-editing',on);
 bx.querySelectorAll('.ql-t td,.ql h3,.ql-head b,.ql-head div').forEach(e=>{if(on)e.setAttribute('contenteditable','true');else e.removeAttribute('contenteditable')});
 const btn=$('#editToggle');if(btn)btn.textContent=on?'✔ Done editing':'✎ Edit text';
 const h=$('#editHint');if(h)h.classList.toggle('hidden',!on)}
function cellText(td){
 const c=td.cloneNode(true);c.querySelectorAll('br').forEach(b=>b.replaceWith('\n'));c.querySelectorAll('li').forEach(l=>l.append('\n'));
 return c.textContent.replace(/\u00a0/g,' ').replace(/\n{3,}/g,'\n\n').replace(/\n+$/,'').trim()}
function syncEdits(model){
 if(!dirty)return;const models=Array.isArray(model)?model:[model],blocks=[...box().querySelectorAll('.ql')];
 models.forEach((m,i)=>{const q=blocks[i];if(!q)return;
  const tbls=[...q.querySelectorAll('.ql-t')];
  (m.tables||[]).forEach((t,ti)=>{const trs=tbls[ti]?[...tbls[ti].querySelectorAll('tr')]:[];
   t.rows.forEach((r,ri)=>{const tds=trs[ri]?[...trs[ri].querySelectorAll('td')]:[];
    r.forEach((c,ci)=>{if(c&&tds[ci]&&!c.sig){const tx=cellText(tds[ci]);if(tx!==String(c.t??'').replace(/^\s*[•\-*]\s*/gm,'').trim())c.t=tx}})})});
  const h=q.querySelector('h3');if(h)m.title=h.textContent.trim()||m.title;
  const hb=q.querySelector('.ql-head b'),hd=[...q.querySelectorAll('.ql-head div')];
  if(m.header){if(hb)m.header[0]=hb.textContent.trim();hd.forEach((d,k)=>{if(m.header[k+1]!==undefined)m.header[k+1]=d.textContent.trim()})}});
 dirty=false}
function wireModal(){
 const m=modal();if(!m||$('#editToggle'))return;
 const act=m.querySelector('.modal-actions');
 const btn=document.createElement('button');btn.type='button';btn.id='editToggle';btn.className='secondary';btn.textContent='✎ Edit text';
 act.prepend(btn);
 const hint=document.createElement('p');hint.id='editHint';hint.className='note hidden';hint.textContent='Tap any text to change it. Your changes go into the PDF or Word file you save. They do not change the saved plan on your phone.';
 m.querySelector('.modal-head').after(hint);
 btn.onclick=()=>setEditing(!editing);
 box().addEventListener('input',()=>{dirty=true});
 new MutationObserver(()=>{if(m.classList.contains('hidden')){editing=false;dirty=false;const bx=box();bx.classList.remove('pv-editing');btn.textContent='✎ Edit text';hint.classList.add('hidden')}else{editing=false;dirty=false;btn.textContent='✎ Edit text';hint.classList.add('hidden')}}).observe(m,{attributes:true,attributeFilter:['class']});
 /* export and share read the edited text: capture phase runs before the app's own handler */
 document.addEventListener('click',e=>{const b=e.target.closest('#previewModal [data-doc]');if(!b)return;const cur=window.PGR&&PGR.currentModel&&PGR.currentModel();if(cur)syncEdits(cur)},true)}
document.addEventListener('DOMContentLoaded',wireModal);if(document.readyState!=='loading')wireModal();

/* ---------- hook into sign-in / sign-out ---------- */
const _app=window.showApp;
window.showApp=function(){const r=_app.apply(this,arguments);injectShare();setTimeout(()=>{nudge();firstPlan()},1500);return r};
const _auth=window.showAuth;
window.showAuth=function(){const r=_auth.apply(this,arguments);injectShare();return r};
document.addEventListener('DOMContentLoaded',()=>setTimeout(injectShare,50));
document.addEventListener('pg-layout',()=>{});
})();
