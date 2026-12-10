(()=>{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('show'),3200)};
async function api(path,opt={}){const r=await fetch('/api'+path,{credentials:'same-origin',...opt,headers:{'content-type':'application/json',...(opt.headers||{})}});let d=null;try{d=await r.json()}catch{}if(!r.ok)throw new Error((d&&d.error)||'Something went wrong ('+r.status+').');return d}

// ---------- zip reading ----------
async function inflate(u8){const ds=new DecompressionStream('deflate-raw');const w=ds.writable.getWriter();w.write(u8);w.close();return new Uint8Array(await new Response(ds.readable).arrayBuffer())}
function readZip(buf){
 const dv=new DataView(buf.buffer,buf.byteOffset,buf.byteLength);let e=buf.length-22;
 while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error('not a zip');
 const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const out=[];
 for(let i=0;i<n;i++){
  if(dv.getUint32(p,true)!==0x02014b50)break;
  const flag=dv.getUint16(p+8,true),method=dv.getUint16(p+10,true),csize=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),el=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),off=dv.getUint32(p+42,true);
  const name=new TextDecoder(flag&0x800?'utf-8':'utf-8').decode(buf.subarray(p+46,p+46+nl));
  out.push({name,method,csize,off});p+=46+nl+el+cl;
 }
 return {buf,dv,entries:out};
}
async function extract(z,en){
 const lnl=z.dv.getUint16(en.off+26,true),lel=z.dv.getUint16(en.off+28,true),st=en.off+30+lnl+lel,raw=z.buf.subarray(st,st+en.csize);
 if(en.method===0)return raw;if(en.method===8)return inflate(raw);throw new Error('unsupported compression');
}
const WNS='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
async function docxRows(u8){
 const z=readZip(u8),en=z.entries.find(x=>x.name==='word/document.xml');if(!en)throw new Error('not a Word file');
 const xml=new TextDecoder().decode(await extract(z,en));let r=PGS.parseXml(xml);
 if(r.rows.length<12){const r2=PGS.parseXml(xml,true);if(r2.rows.length>r.rows.length)r=r2} // second, more forgiving pass for unusual tables
 // class / subject / term are often only in the page header or footer, which the main text does not include
 let hd='';for(const h of z.entries.filter(x=>/^word\/(header|footer)\d*\.xml$/.test(x.name))){try{const d=new DOMParser().parseFromString(new TextDecoder().decode(await extract(z,h)),'application/xml');hd+=[...d.getElementsByTagNameNS(WNS,'p')].map(p=>[...p.getElementsByTagNameNS(WNS,'t')].map(t=>t.textContent).join('')).join('\n')+'\n'}catch{}}
 if(hd.trim())r.head=hd.replace(/[ \t]+/g,' ').trim()+'\n'+r.head;
 return r;
}
const isPdf=u8=>u8[0]===0x25&&u8[1]===0x50&&u8[2]===0x44&&u8[3]===0x46;

// ---------- guessing curriculum / class / learning area / term: the top of the document first, the file name second ----------
function guess(path,meta,head){const d=PGSIO.detect(path,head,meta);return {curriculum:d.curriculum,grade:gradeFits(d.curriculum,d.grade)?d.grade:'',subject:d.subject,term:d.term,src:d.src||{},pubs:PGSIO.pubs(path)}}
const hash=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-1',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');

// ---------- state ----------
let items=[],skipped=[],libIdx=[],extra=[],uid=0;
const CURR={
 'CBC':{label:'CBC / CBE',grades:['PP1','PP2',...Array.from({length:12},(_,i)=>'Grade '+(i+1))]},
 '8-4-4':{label:'8-4-4',grades:[...Array.from({length:8},(_,i)=>'Standard '+(i+1)),...Array.from({length:4},(_,i)=>'Form '+(i+1))]},
 'Other':{label:'Other (IGCSE, IB, private...)',grades:null}
};
const curOf=e=>CURR[e&&e.curriculum]?e.curriculum:'CBC';
const gradeCell=(cur,val,cls)=>CURR[cur].grades?`<select class="${cls}"><option value="">–</option>${CURR[cur].grades.map(g=>`<option${g===val?' selected':''}>${g}</option>`).join('')}</select>`:`<input class="${cls}" value="${esc(val)}" maxlength="30" placeholder="e.g. Year 10">`;
const currCell=(cur,cls)=>`<select class="${cls}">${Object.keys(CURR).map(k=>`<option value="${k}"${k===cur?' selected':''}>${esc(CURR[k].label)}</option>`).join('')}</select>`;
const gradeFits=(cur,g)=>!g||!CURR[cur].grades||CURR[cur].grades.includes(g);
const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,'');
async function loadAll(){
 let base=[];try{const r=await fetch('/library/index.json');base=r.ok?await r.json():[]}catch{}
 try{extra=await api('/library/extra')}catch{extra=[]}
 libIdx=base.concat(extra);renderList();dFill();
 $('#subjList')?.remove();const dl=document.createElement('datalist');dl.id='subjList';dl.innerHTML=[...new Set(libIdx.map(e=>e.subject))].sort().map(s=>`<option value="${esc(s)}">`).join('');document.body.appendChild(dl);
}
const nameKey=(c,g,s,t,l)=>[c,g,s,t,l].map(x=>String(x).trim().toLowerCase()).join('|');

// ---------- reading uploads ----------
async function handleFiles(files){
 items=[];skipped=[];$('#reviewCard').classList.add('hidden');$('#readMsg').textContent='Reading…';
 const jobs=[],bulk=$('#bulkCur').value;
 async function addDocx(path,u8){
  try{const {rows,meta,head}=isPdf(u8)?await PGSIO.parsePdf(u8):await docxRows(u8);const gs=guess(path,meta,head);if(bulk!=='auto'){gs.curriculum=bulk;if(!gradeFits(bulk,gs.grade))gs.grade=''}jobs.push({path,rows,head,kind:isPdf(u8)?'PDF':'Word',...gs})}catch(e){skipped.push([path,e&&/no readable text/i.test(e.message)?e.message:'could not be read as a scheme of work'])}
 }
 async function walk(path,u8,depth){
  const low=path.toLowerCase();
  if(low.endsWith('.docx')||low.endsWith('.pdf'))return addDocx(path,u8);
  if(low.endsWith('.zip')&&depth<2){let z;try{z=readZip(u8)}catch{skipped.push([path,'not a valid zip']);return}
   for(const en of z.entries){const nm=en.name;if(nm.endsWith('/')||/(^|\/)(__MACOSX|\.)/.test(nm)||/(^|\/)~\$/.test(nm))continue;
    const l=nm.toLowerCase();
    if(l.endsWith('.docx')||l.endsWith('.pdf')||l.endsWith('.zip')){const full=path+'/'+nm;try{await walk(full,await extract(z,en),depth+1)}catch{skipped.push([full,'could not be opened'])}}
    else skipped.push([path+'/'+nm,'not a Word or PDF scheme'])}
   return}
  skipped.push([path,'not a .zip, .docx or .pdf file']);
 }
 try{for(const f of files){$('#readMsg').textContent='Reading '+f.name+'…';await walk(f.name,new Uint8Array(await f.arrayBuffer()),0)}}catch(e){$('#readMsg').textContent=e.message;return}
 // drop copies with identical lessons
 const seen=new Map();
 for(const j of jobs){const h=await hash(JSON.stringify(j.rows));if(seen.has(h)){skipped.push([j.path,'same lessons as '+seen.get(h).split('/').pop()]);continue}seen.set(h,j.path);items.push(j)}
 PGSIO.propagate(items,gradeFits);
 assignLabels();
 for(const it of items){it.id=++uid;it.include=it.rows.length>=12&&!!it.grade&&!!it.subject&&!!it.term;it.note=noteOf(it)}
 $('#readMsg').textContent=items.length?'':'No Word schemes were found in what you chose.';
 renderReview();
 if(items.length&&$('#autoAI')&&$('#autoAI').checked)await runAI(true);
}
const noteOf=i=>i.rows.length<12?(i.rows.length?`Only ${i.rows.length} lessons were read: check the file before adding`:'No lessons could be read from this file: open it and check its table'):(!i.grade||!i.subject||!i.term?'Fill in the missing details':'');

// edition = publisher + year, read from the path and the top of the document; the year defaults to the current one. Clashes get v2, v3...
function assignLabels(){
 const used=new Map();for(const e of libIdx){used.set(nameKey(curOf(e),e.grade,e.subject,e.term,e.label),1)}
 for(const it of items){
  if(it.labelEdited)continue;
  const ctx=it.path+' '+String(it.head||'').slice(0,600),yr=(ctx.match(/\b(20\d\d)\b/)||[''])[1]||String(new Date().getFullYear());
  const base=[PGSIO.pubs(ctx).join(', '),yr].filter(Boolean).join(' · ');
  let label=base,k=nameKey(it.curriculum,it.grade,it.subject,it.term,label),v=1;
  while(used.has(k)&&it.grade&&it.subject&&it.term){v++;label=base+' · v'+v;k=nameKey(it.curriculum,it.grade,it.subject,it.term,label)}
  used.set(k,1);it.label=label;
 }
}

const srcNote=i=>{const p=[];if(i.src&&i.src.grade)p.push('class: '+i.src.grade);if(i.src&&i.src.subject)p.push('subject: '+i.src.subject);if(i.src&&i.src.term)p.push('term: '+i.src.term);return p.length?' · read from '+[...new Set(p.map(x=>x.split(': ')[1]))].join(' / ')+' ('+p.map(x=>x.split(': ')[0]).join(', ')+')':''};
const ready=i=>i.rows.length>=12&&!!i.grade&&!!i.subject&&!!i.term;
function setSel(fn){items.forEach(i=>i.include=fn(i));renderReview()}
function renderReview(){
 const card=$('#reviewCard');if(!items.length&&!skipped.length){card.classList.add('hidden');return}
 card.classList.remove('hidden');
 const sel=items.filter(i=>i.include).length;
 $('#reviewSum').textContent=`${items.length} scheme${items.length===1?'':'s'} read · ${sel} ticked to add. Fix any curriculum, class, learning area, term or edition that was guessed wrongly.`;
 $('#reviewT').innerHTML=`<tr><th><input type="checkbox" id="incAll" aria-label="Select all" ${items.length&&items.every(i=>i.include)?'checked':''}></th><th>File</th><th>Curriculum</th><th>Class / grade</th><th>Learning area</th><th>Term</th><th>Edition</th><th>Lessons</th></tr>`+items.map(i=>`<tr data-id="${i.id}"><td><input type="checkbox" class="inc" ${i.include?'checked':''} aria-label="Add this scheme"></td><td class="fn" title="${esc(i.path)}">${esc(i.path.split('/').pop())}${i.note?`<small class="warn">${esc(i.note)}</small>`:''}<small class="muted">${i.kind}${srcNote(i)}</small></td><td>${currCell(i.curriculum,'c')}</td><td>${gradeCell(i.curriculum,i.grade,'g')}</td><td><input class="s" list="subjList" value="${esc(i.subject)}" maxlength="80"></td><td><select class="t"><option value="">–</option>${['Term 1','Term 2','Term 3'].map(t=>`<option${t===i.term?' selected':''}>${t}</option>`).join('')}</select></td><td><input class="l" value="${esc(i.label)}" maxlength="60" placeholder="e.g. Klb · 2025"></td><td class="n">${i.rows.length}</td></tr>`).join('');
 const sk=$('#skipBox');if(skipped.length){sk.classList.remove('hidden');sk.innerHTML=`<b>${skipped.length} file${skipped.length===1?'':'s'} left out</b><ul>${skipped.slice(0,40).map(([n,w])=>`<li>${esc(n.split('/').pop())} <small>${esc(w)}</small></li>`).join('')}${skipped.length>40?`<li>…and ${skipped.length-40} more</li>`:''}</ul>`}else sk.classList.add('hidden');
}
$('#reviewT').addEventListener('input',e=>{const tr=e.target.closest('tr[data-id]');if(!tr)return;const it=items.find(x=>x.id==tr.dataset.id);if(!it)return;
 if(e.target.classList.contains('c')){it.curriculum=e.target.value;if(!gradeFits(it.curriculum,it.grade))it.grade='';it.include=it.include&&!!it.grade;renderReview();return}
 if(e.target.classList.contains('g'))it.grade=e.target.value;if(e.target.classList.contains('s'))it.subject=e.target.value;if(e.target.classList.contains('t'))it.term=e.target.value;if(e.target.classList.contains('l')){it.label=e.target.value;it.labelEdited=true}
 if(e.target.classList.contains('inc'))it.include=e.target.checked;
 if(it.grade&&it.subject&&it.term&&it.note==='Fill in the missing details'){it.note='';tr.querySelector('.warn')?.remove()}
 const sel=items.filter(i=>i.include).length;$('#reviewSum').textContent=`${items.length} scheme${items.length===1?'':'s'} read · ${sel} ticked to add. Fix any curriculum, class, learning area, term or edition that was guessed wrongly.`});
$('#reviewT').addEventListener('change',e=>{if(e.target.id==='incAll')setSel(()=>e.target.checked)});
$('#selAll').onclick=()=>setSel(()=>true);$('#selNone').onclick=()=>setSel(()=>false);$('#selReady').onclick=()=>setSel(ready);
async function runAI(auto){
 const todo=items.filter(i=>!i.grade||!i.subject||!i.term);
 if(!todo.length){if(!auto)$('#addMsg').textContent='Every scheme already has its details.';return}
 $('#aiBtn').disabled=true;let n=0,done=0;
 try{
  for(let k=0;k<todo.length;k+=15){
   const part=todo.slice(k,k+15);$('#addMsg').textContent=`Filling the blanks with AI… ${Math.min(k+part.length,todo.length)} of ${todo.length}`;
   let d;try{d=await api('/admin/identify',{method:'POST',body:JSON.stringify({items:part.map(i=>({path:i.path,head:(i.head||'').slice(0,700)}))})})}catch(e){$('#addMsg').textContent=(auto?'The details that could be read from the files are filled in. ':'')+'AI could not help: '+e.message;break}
   (d.results||[]).forEach(r=>{const i=part[(r.n||0)-1];if(!i)return;let ch=false;
    if(!i.grade&&r.grade){const cur=CURR[r.curriculum]?r.curriculum:i.curriculum;if(gradeFits(cur,r.grade)){i.curriculum=cur;i.grade=r.grade;(i.src=i.src||{}).grade='AI';ch=true}}
    if(!i.subject&&r.subject){i.subject=r.subject;(i.src=i.src||{}).subject='AI';ch=true}
    if(!i.term&&r.term){i.term=r.term;(i.src=i.src||{}).term='AI';ch=true}
    if(ch){n++;i.note=noteOf(i);if(!i.include&&ready(i))i.include=true}});
   done+=part.length;
  }
 }finally{$('#aiBtn').disabled=false}
 assignLabels();renderReview();
 if(n)$('#addMsg').textContent=`The AI filled in details for ${n} scheme${n===1?'':'s'}. Please glance over them.`;
}
$('#aiBtn').onclick=()=>runAI(false);
$('#clearBtn').onclick=()=>{items=[];skipped=[];$('#fileIn').value='';$('#readMsg').textContent='';$('#addMsg').textContent='';renderReview()};
$('#addBtn').onclick=async()=>{
 const pick=items.filter(i=>i.include);if(!pick.length){$('#addMsg').textContent='Tick at least one scheme.';return}
 const bad=pick.find(i=>!i.grade||!i.subject.trim()||!i.term);if(bad){$('#addMsg').textContent='Choose a class/grade, learning area and term for '+bad.path.split('/').pop()+'.';return}
 $('#addBtn').disabled=true;let done=0,rej=0;
 try{
  let chunk=[],size=0;const flush=async()=>{if(!chunk.length)return;const r=await api('/admin/library',{method:'POST',body:JSON.stringify({entries:chunk})});done+=r.added.length;rej+=r.rejected.length;chunk=[];size=0;$('#addMsg').textContent=`Added ${done} of ${pick.length}…`};
  for(const i of pick){const e={name:i.path.split('/').pop(),curriculum:i.curriculum,grade:i.grade,subject:i.subject.trim(),term:i.term,label:i.label.trim(),rows:i.rows};const sz=JSON.stringify(e).length;if(chunk.length>=20||(size+sz>3e6&&chunk.length))await flush();chunk.push(e);size+=sz}
  await flush();
  $('#addMsg').textContent=`Added ${done} scheme${done===1?'':'s'}${rej?` · ${rej} could not be added`:''}.`;loadStats();toast(`${done} scheme${done===1?'':'s'} added to the library`);
  items=items.filter(i=>!i.include);renderReview();$('#fileIn').value='';await loadAll();
 }catch(e){$('#addMsg').textContent=e.message}
 $('#addBtn').disabled=false;
};

// ---------- added schemes ----------
function renderList(){
 $('#listSum').textContent=extra.length?`${extra.length} scheme${extra.length===1?'':'s'} added by you. Teachers can already pick them in Term plan → Built-in library.`:'Nothing added yet. Schemes you add will be listed here.';
 const gOrder=g=>g.startsWith('PP')?-1:(+g.replace(/\D/g,'')||99),cOrder=e=>Object.keys(CURR).indexOf(curOf(e)),fOrder=g=>/^Form/.test(g)?1:0;
 const rows=[...extra].sort((a,b)=>cOrder(a)-cOrder(b)||fOrder(a.grade)-fOrder(b.grade)||gOrder(a.grade)-gOrder(b.grade)||a.subject.localeCompare(b.subject)||a.term.localeCompare(b.term));
 $('#listT').innerHTML=rows.length?`<tr><th>Curriculum</th><th>Class / grade</th><th>Learning area</th><th>Term</th><th>Edition</th><th>Lessons</th><th>Added</th><th></th></tr>`+rows.map(e=>`<tr data-id="${esc(e.id)}"><td>${esc(CURR[curOf(e)].label)}</td><td>${esc(e.grade)}</td><td>${esc(e.subject)}</td><td>${esc(e.term)}</td><td>${esc(e.label||'Standard')}</td><td>${e.n}</td><td>${esc(e.added||'')}</td><td class="act"><button type="button" class="secondary ed">Edit</button> <button type="button" class="secondary del">Delete</button></td></tr>`).join(''):'';
}
$('#listT').addEventListener('click',async e=>{
 const tr=e.target.closest('tr[data-id]');if(!tr)return;const id=tr.dataset.id,en=extra.find(x=>x.id===id);if(!en)return;
 if(e.target.classList.contains('del')){
  if(!e.target.dataset.sure){e.target.dataset.sure=1;e.target.textContent='Really delete?';setTimeout(()=>{if(e.target.isConnected){delete e.target.dataset.sure;e.target.textContent='Delete'}},4000);return}
  try{await api('/admin/library/'+encodeURIComponent(id),{method:'DELETE'});toast('Scheme removed');await loadAll()}catch(err){toast(err.message)}return}
 if(e.target.classList.contains('ed')){
  tr.innerHTML=`<td>${currCell(curOf(en),'c')}</td><td>${gradeCell(curOf(en),en.grade,'g')}</td><td><input class="s" list="subjList" value="${esc(en.subject)}"></td><td><select class="t">${['Term 1','Term 2','Term 3'].map(t=>`<option${t===en.term?' selected':''}>${t}</option>`).join('')}</select></td><td><input class="l" value="${esc(en.label)}"></td><td>${en.n}</td><td></td><td class="act"><button type="button" class="primary sv">Save</button> <button type="button" class="secondary cx">Cancel</button></td>`;return}
 if(e.target.classList.contains('cx'))return renderList();
 if(e.target.classList.contains('sv')){
  try{await api('/admin/library/'+encodeURIComponent(id),{method:'PATCH',body:JSON.stringify({curriculum:tr.querySelector('.c').value,grade:tr.querySelector('.g').value,subject:tr.querySelector('.s').value,term:tr.querySelector('.t').value,label:tr.querySelector('.l').value})});toast('Saved');await loadAll()}catch(err){toast(err.message)}}
});
$('#listT').addEventListener('change',e=>{if(!e.target.classList.contains('c'))return;const tr=e.target.closest('tr[data-id]');if(!tr||tr.querySelector('.sv')==null)return;const g=tr.querySelector('.g'),td=g.parentElement;td.innerHTML=gradeCell(e.target.value,'','g')});
$('#reloadBtn').onclick=()=>loadAll();

// ---------- export merged library ----------
$('#exBtn').onclick=async()=>{
 const b=$('#exBtn');b.disabled=true;$('#exMsg').textContent='Gathering the library…';
 try{
  const base=await (await fetch('/library/index.json')).json();const files={};
  for(const f of [...new Set(base.map(e=>e.f))]){$('#exMsg').textContent='Loading '+f+'…';const r=await fetch('/library/'+f+'.json');if(!r.ok)throw new Error('Could not load '+f+'.json');files[f]=await r.json()}
  const idx=base.slice();let next=Math.max(...base.map(e=>+e.id.slice(1)||0))+1;
  for(const e of extra){const rows=await api('/library/extra/'+encodeURIComponent(e.id));const f=(curOf(e)==='CBC'?'':slug(curOf(e))+'-')+slug(e.grade);const id='l'+String(next++).padStart(3,'0');(files[f]=files[f]||{})[id]=rows;idx.push({id,...(curOf(e)==='CBC'?{}:{curriculum:curOf(e)}),grade:e.grade,subject:e.subject,term:e.term,label:e.label||'',n:e.n,f})}
  const out=[['library/index.json',JSON.stringify(idx)],...Object.entries(files).map(([f,d])=>['library/'+f+'.json',JSON.stringify(d)]),['INSTALL.txt','Replace the contents of public/library/ in your project with the files in the library folder, then run: npm run deploy\nAfterwards, delete the schemes you added in the Administrator portal so they do not appear twice.\n']];
  const blob=PGDOCX.zip(out),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([blob],{type:'application/zip'}));a.download='teacher-pro-library-'+new Date().toISOString().slice(0,10)+'.zip';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  $('#exMsg').textContent=`Downloaded ${idx.length} schemes (${extra.length} added by you).`;
 }catch(e){$('#exMsg').textContent=e.message}
 b.disabled=false;
};


// ---------- start page and sign-up counts ----------
async function loadFunnel(){
 try{const d=await api('/admin/funnel?days='+encodeURIComponent($('#fnDays').value)),e=d.events||{};
  const rows=[['Opened the start page',e.landing_view||0,''],['Opened the demo',e.demo_open||0,'of start-page visits'],['Saved a demo file',e.demo_save||0,'of demo opens'],['Tapped Create account',e.signup_click||0,'of start-page visits'],['Accounts created',d.accounts||0,'in this period'],['Made a first lesson plan',e.first_plan||0,'new phones'],['Saved a first PDF or Word file',e.first_save||0,'new phones'],['Tapped Download the app',e.install_click||0,''],['Tapped Share with a colleague',e.share_click||0,'']];
  const pct=(n,of)=>of?Math.round(100*n/of)+'%':'';
  const base={1:e.landing_view,2:e.demo_open,3:e.landing_view};
  $('#fnT').innerHTML='<tr><th>Step</th><th>Count</th><th></th></tr>'+rows.map((r,i)=>`<tr><td>${esc(r[0])}</td><td>${r[1]}</td><td>${base[i]?esc(pct(r[1],base[i])+' '+r[2]):esc(r[2])}</td></tr>`).join('');
  $('#fnMsg').textContent=''}
 catch(err){$('#fnT').innerHTML='';$('#fnMsg').textContent=err.message}}
$('#fnDays').onchange=loadFunnel;
// ---------- teachers: numbers and password reset ----------
async function loadStats(){loadFunnel();try{const d=await api('/admin/stats');$('#stats').textContent=`${d.users} teacher account${d.users===1?'':'s'} (${d.newThisWeek} new this week) · ${d.history} saved-file records · ${d.library} schemes added by you`}catch(e){$('#stats').textContent=e.message}}
let lastUsers=[];
async function searchUsers(){try{$('#userT').innerHTML='<tr><td>Loading…</td></tr>';const d=await api('/admin/users?q='+encodeURIComponent($('#uq').value.trim()));lastUsers=d.users||[];
 $('#uCount').textContent=lastUsers.length?`Showing ${lastUsers.length} teacher${lastUsers.length===1?'':'s'}.`:'';
 $('#userT').innerHTML=lastUsers.length?'<tr><th>Name</th><th>Email</th><th>TSC No.</th><th>School</th><th>Joined</th><th></th></tr>'+lastUsers.map(u=>`<tr data-e="${esc(u.email)}"><td>${esc(u.name||'—')}</td><td>${esc(u.email)}</td><td class="tsc">${esc(u.tsc||'—')}</td><td>${esc(u.school||'—')}</td><td>${esc((u.created_at||'').slice(0,10))}</td><td class="act"><button type="button" class="secondary rp">Reset password</button></td></tr>`).join(''):'<tr><td>No teachers found.</td></tr>'}catch(e){lastUsers=[];$('#uCount').textContent='';$('#userT').innerHTML='<tr><td>'+esc(e.message)+'</td></tr>'}}
const saveBlob=(blob,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
$('#uCsv').onclick=()=>{if(!lastUsers.length){toast('There are no teachers to download.');return}
 const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"',rows=[['Name','Email','TSC number','School','Joined'],...lastUsers.map(u=>[u.name,u.email,u.tsc,u.school,(u.created_at||'').slice(0,10)])];
 saveBlob(new Blob(['\ufeff'+rows.map(r=>r.map(q).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),'teachers-'+new Date().toISOString().slice(0,10)+'.csv')};
$('#uCopy').onclick=async()=>{if(!lastUsers.length){toast('There are no emails to copy.');return}const t=lastUsers.map(u=>u.email).join(', ');try{await navigator.clipboard.writeText(t);toast(lastUsers.length+' emails copied')}catch{$('#resetOut').textContent=t}};
$('#uSearch').onclick=searchUsers;$('#uq').addEventListener('keydown',e=>{if(e.key==='Enter')searchUsers()});
$('#userT').addEventListener('click',async e=>{if(!e.target.classList.contains('rp'))return;const tr=e.target.closest('tr[data-e]'),em=tr.dataset.e;
 if(!e.target.dataset.sure){e.target.dataset.sure=1;e.target.textContent='Really reset?';setTimeout(()=>{if(e.target.isConnected){delete e.target.dataset.sure;e.target.textContent='Reset password'}},4000);return}
 try{const d=await api('/admin/reset-password',{method:'POST',body:JSON.stringify({email:em})});$('#resetOut').innerHTML=`New temporary password for <b>${esc(d.email)}</b>: <code style="font-size:16px">${esc(d.temporary_password)}</code><br><small class="muted">Give it to the teacher privately (for example by WhatsApp). It is shown only once. They are signed out everywhere and can change it in their profile later.</small>`}catch(err){toast(err.message)}});
// ---------- download schemes of work (PDF or Word) ----------
const dSel=id=>$('#'+id);
const dUniq=a=>[...new Set(a)];
const dG=g=>g.startsWith('PP')?-1:(/^Form/.test(g)?100:0)+(+g.replace(/\D/g,'')||50);
const dIn=()=>(libIdx||[]).filter(e=>curOf(e)===dSel('dCur').value);
function dFill(){const cur=dSel('dCur').value;const have=Object.keys(CURR).filter(c=>(libIdx||[]).some(e=>curOf(e)===c));
 dSel('dCur').innerHTML=(have.length?have:['CBC']).map(c=>`<option value="${c}">${esc(CURR[c].label)}</option>`).join('');if(cur&&have.includes(cur))dSel('dCur').value=cur;dGrade()}
function dGrade(){const g=dSel('dGrade').value;dSel('dGrade').innerHTML=dUniq(dIn().map(e=>e.grade)).sort((a,b)=>dG(a)-dG(b)).map(x=>`<option>${esc(x)}</option>`).join('');if(g&&[...dSel('dGrade').options].some(o=>o.value===g))dSel('dGrade').value=g;dSubj()}
function dSubj(){const s=dSel('dSub').value,g=dSel('dGrade').value;dSel('dSub').innerHTML=dUniq(dIn().filter(e=>e.grade===g).map(e=>e.subject)).sort().map(x=>`<option>${esc(x)}</option>`).join('');if(s&&[...dSel('dSub').options].some(o=>o.value===s))dSel('dSub').value=s;dTerm()}
function dTerm(){const g=dSel('dGrade').value,s=dSel('dSub').value;dSel('dTerm').innerHTML=dUniq(dIn().filter(e=>e.grade===g&&e.subject===s).map(e=>e.term)).sort().map(x=>`<option>${esc(x)}</option>`).join('');dVer()}
function dVer(){const g=dSel('dGrade').value,s=dSel('dSub').value,t=dSel('dTerm').value;dSel('dVer').innerHTML=dIn().filter(e=>e.grade===g&&e.subject===s&&e.term===t).map(e=>`<option value="${esc(e.id)}">${esc((/^\d{4}$/.test(e.label)?'Edition '+e.label:e.label)||'Standard')} (${e.n} lessons)</option>`).join('')}
dSel('dCur').onchange=dGrade;dSel('dGrade').onchange=dSubj;dSel('dSub').onchange=dTerm;dSel('dTerm').onchange=dVer;
const dCache={};
async function dRows(e){if(e.x){return await api('/library/extra/'+encodeURIComponent(e.id))}
 if(!dCache[e.f]){const r=await fetch('/library/'+e.f+'.json');if(!r.ok)throw new Error('Could not load this scheme.');dCache[e.f]=await r.json()}return dCache[e.f][e.id]}
const dInk=m=>({...m,mono:true,tables:m.tables.map(t=>({...t,rows:t.rows.map(r=>r.map(c=>c&&c.fill?{...c,fill:undefined}:c))}))});
async function dGo(kind){const id=dSel('dVer').value,msg=$('#dMsg');if(!id){msg.textContent='There is no scheme for that choice.';return}
 const e=libIdx.find(x=>x.id===id);msg.textContent='Preparing the file…';
 try{const rows=await dRows(e),m=dInk(PGSD.schemeModel(rows,{c:e.grade,s:e.subject,term:e.term,p:{},blank:true,file:`Scheme of work ${e.grade} ${e.subject} ${e.term}`.replace(/[\\/:*?"<>|]+/g,'-')}));
  if(kind==='pdf')saveBlob(PGPDF.build(m),m.file+'.pdf');else saveBlob(PGDOCX.build(m),m.file+'.docx');msg.textContent='Downloaded '+m.file+'.'+kind}
 catch(err){msg.textContent=err.message}}
$('#dPdf').onclick=()=>dGo('pdf');$('#dDocx').onclick=()=>dGo('docx');
// ---------- drop zone + start ----------
const drop=$('#drop');
['dragenter','dragover'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add('over')}));
['dragleave','drop'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove('over')}));
drop.addEventListener('drop',e=>{if(e.dataTransfer.files.length)handleFiles([...e.dataTransfer.files])});
$('#fileIn').addEventListener('change',e=>{if(e.target.files.length)handleFiles([...e.target.files])});
(async()=>{
 const g=$('#gate'),msg=$('#gateMsg');
 try{
  const me=await api('/auth/me');if(!me.user){g.innerHTML='<h2>Please sign in first</h2><p class="muted">Sign in to the app with your administrator account, then come back to this page.</p><a class="primary" href="/" style="display:inline-block;text-decoration:none">Go to sign in</a>';return}
  const a=await api('/admin/me');
  if(!a.admin){g.innerHTML=`<h2>This account is not an administrator</h2><p class="muted">You are signed in as <b>${esc(a.email)}</b>. To allow it, put this email in <code>ADMIN_EMAILS</code> in <code>wrangler.toml</code> and deploy again.</p><a class="secondary" href="/" style="display:inline-block;text-decoration:none">Back to the app</a>`;return}
  g.classList.add('hidden');$('#adminApp').classList.remove('hidden');await loadAll();loadStats();searchUsers();
 }catch(e){msg.textContent=e.message}
})();
document.addEventListener('click',async e=>{if(e.target.id!=='vapidBtn')return;const m=document.querySelector('#vapidMsg'),o=document.querySelector('#vapidOut');m.textContent='Making keys…';try{const k=await api('/admin/vapid');o.value='VAPID_PUBLIC (text):\n'+k.public+'\n\nVAPID_PRIVATE (secret):\n'+k.private;o.classList.remove('hidden');m.textContent='Copy both values now. They are not stored anywhere.'}catch(err){m.textContent=err.message}});
})();
