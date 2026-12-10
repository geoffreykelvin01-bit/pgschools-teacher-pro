/* History (tiny list kept online), "My phone & backup" page, and "Contact developer" page. */
(()=>{
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KINDS={'lesson-plan':'Lesson plans',record:'Record of work',scheme:'Scheme of work',document:'Document'};
let list=[];
const PGH={
 async log(e){const r=await api('/history',{method:'POST',body:JSON.stringify(e)});await PGH.load();return r},
 async load(){try{list=(await api('/history')).history||[]}catch{list=[]}$('#docCount').textContent=list.length;return list},
 async render(){
  await PGH.load();
  const row=h=>`<div class="doc-row"><div class="doc-symbol">${h.kind==='record'?'📋':h.kind==='document'?'▤':'✎'}</div><div class="doc-meta"><b>${esc(h.title)}</b><small>${esc(KINDS[h.kind]||h.kind)} · ${esc([h.class_name,h.subject].filter(Boolean).join(' · ')||'—')}${h.count>1?' · '+h.count+' lessons':''} · ${esc((h.format||'').toUpperCase())} · ${new Date(h.created_at.replace(' ','T')+'Z').toLocaleDateString()}<br>File: ${esc(h.file||'—')}</small></div><div class="doc-actions"><button data-hd="${esc(h.id)}">Remove</button></div></div>`;
  $('#recentDocs').innerHTML=list.length?list.slice(0,4).map(row).join(''):'Nothing saved yet.';
  $('#allDocs').innerHTML=list.length?list.map(row).join(''):'Nothing saved yet. Files you save appear here.';
  document.querySelectorAll('[data-hd]').forEach(b=>b.onclick=async()=>{try{await api('/history/'+b.dataset.hd,{method:'DELETE'});PGH.render()}catch(e){toast(e.message)}});
 }
};
window.PGH=PGH;
/* ---- My phone ---- */
const fmtKB=b=>b>1048576?(b/1048576).toFixed(1)+' MB':Math.max(1,Math.round(b/1024))+' KB';
async function refresh(){
 $('#devFmt').value=PGF.fmt();
 const fn=await PGF.folderName();
 $('#devFolderMsg').textContent=PGF.canFolder()?(fn?`Files are saved in the folder “${fn}”.`:'No folder chosen yet. Until you choose one, files go to your Downloads folder.'):'On this phone the browser saves files to your Downloads folder. Use the Share button to send a file to WhatsApp, Google Drive or Files.';
 $('#devPick').classList.toggle('hidden',!PGF.canFolder());$('#devUnpick').classList.toggle('hidden',!fn);
 const u=await PGStore.usage();$('#devUsage').textContent=`${u.classes} class${u.classes===1?'':'es'} · ${u.lessons} lesson plans · about ${fmtKB(u.bytes)} on this phone.`;
}
$('#devFmt').onchange=e=>{PGF.setFmt(e.target.value);toast('Saved')};
$('#devPick').onclick=async()=>{try{await PGF.chooseFolder();refresh();toast('Folder chosen')}catch(e){if(e.name!=='AbortError')$('#devMsg').textContent=e.message}};
$('#devUnpick').onclick=async()=>{await PGF.clearFolder();refresh()};
$('#devBackup').onclick=async()=>{const o=await PGStore.exportAll(),blob=new Blob([JSON.stringify(o)],{type:'application/json'});PGF.download(blob,'TeacherPro-backup-'+new Date().toISOString().slice(0,10)+'.json');PGStore.kvSet('lastBackup',Date.now());$('#devMsg').textContent='Backup downloaded. Keep it somewhere safe, for example in Google Drive.'};
$('#devRestore').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const n=await PGStore.importAll(JSON.parse(await f.text()));$('#devMsg').textContent=`Restored ${n} lesson plans.`;refresh();if(window.loadAll)loadAll()}catch(err){$('#devMsg').textContent=err.message}e.target.value=''};
$('#devWipe').onclick=async()=>{if(!confirm('Remove all lesson plans, class settings and remarks from this phone? Make a backup first. This cannot be undone.'))return;await PGStore.wipe();$('#devMsg').textContent='Cleared.';refresh()};
window.PGDev={refresh};
/* ---- Contact developer ---- */
$('#aboutVer').textContent='PGSchools Teacher Pro 1.9.0';
$('#aboutSend').onclick=()=>{const m=$('#aboutMsg').value.trim();if(m.length<5){toast('Type your message first');return}location.href='mailto:geoffreykelvin01@gmail.com?subject='+encodeURIComponent('PGSchools Teacher Pro feedback')+'&body='+encodeURIComponent(m+'\n\n---\nApp 1.9.0 · '+navigator.userAgent)};
})();
