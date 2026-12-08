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
async function docxRows(u8){const z=readZip(u8),en=z.entries.find(x=>x.name==='word/document.xml');if(!en)throw new Error('not a Word file');return PGS.parseXml(new TextDecoder().decode(await extract(z,en)))}

// ---------- guessing grade / learning area / term / edition ----------
const SUBJ=[[/physics|phy\b/,'Physics'],[/chemistry|chem\b/,'Chemistry'],[/biology|bio\b/,'Biology'],[/history|hist\b|\bhgc\b/,'History and Government'],[/geograph|geo\b/,'Geography'],[/business|\bbst\b/,'Business Studies'],[/computer|\bcs\b|ict/,'Computer Studies'],[/creative|crt|crea/,'Creative Arts and Sports'],[/agri|agr/,'Agriculture and Nutrition'],[/\bire\b|islamic/,'IRE'],[/\bcre\b|c-r-e|-cre-|christian/,'CRE'],[/english|eng/,'English'],[/kisw|kis/,'Kiswahili'],[/math/,'Mathematics'],[/pre-?tech|pretech|\bpre\b|-pre-/,'Pre-Technical Studies'],[/sci/,'Integrated Science'],[/sst|social/,'Social Studies'],[/french/,'French']];
const PUB=[[/klb/,'Klb'],[/top[- ]scholar/,'Top Scholar'],[/spotlight/,'Spotlight'],[/mentor/,'Mentor'],[/oxford/,'Oxford'],[/smart[- ]minds/,'Smart Minds'],[/moran/,'Moran'],[/msomiplus/,'Msomiplus'],[/skills/,'Skills'],[/master/,'Master'],[/akili[- ]pevu/,'Akili Pevu'],[/active/,'Active'],[/tusome/,'Tusome']];
function guess(path,meta){
 const n=path.split('/').pop().toLowerCase(),all=path.toLowerCase();
 let curriculum='CBC',cls='';
 const fm=n.match(/\bform\W*([1-4])\b|\bf([1-4])\b/),sm=n.match(/\b(?:std|standard|class)\W*([1-8])\b/);
 if(/8\W?4\W?4/.test(all)||fm||sm){curriculum='8-4-4';if(fm)cls='Form '+(fm[1]||fm[2]);else if(sm)cls='Standard '+sm[1]}
 else if(/igcse|cambridge|british|\bib\b|edexcel/.test(all)){curriculum='Other';const ym=n.match(/\byear\W*(\d{1,2})\b/);if(ym)cls='Year '+ym[1]}
 if(!cls&&meta&&meta.grade){const mg=String(meta.grade).trim(),m1=mg.match(/^(?:form|f)\W*([1-4])$/i),m2=mg.match(/^(?:standard|std|class)\W*([1-8])$/i);if(m1){curriculum='8-4-4';cls='Form '+m1[1]}else if(m2&&/8\W?4\W?4|std|standard/i.test(all+mg)){curriculum='8-4-4';cls='Standard '+m2[1]}}
 let g=n.match(/gr-?\s*(\d{1,2})|grade\W*(\d{1,2})|\bg(\d{1,2})\b/);g=g?(g[1]||g[2]||g[3]):'';
 if(!g&&/\bpp\s*([12])\b/.test(n))g='PP'+RegExp.$1;
 if(!g&&meta&&meta.grade){const m=String(meta.grade).match(/\d+/);if(m)g=m[0]}
 const grade=cls||(/^PP/.test(g)?g:(g?'Grade '+g:''));
 let subject=(SUBJ.find(([r])=>r.test(n))||[])[1]||'';if(!subject&&meta&&meta.subject)subject=(SUBJ.find(([r])=>r.test(String(meta.subject).toLowerCase()))||[])[1]||'';
 let t=n.match(/term\W*(\d)|\bt(\d)\b|\bt(\d)-/)||all.match(/term\W*(\d)/);t=t?(t[1]||t[2]||t[3]):'';if(!t&&meta&&meta.term){const m=String(meta.term).match(/\d/);if(m)t=m[0]}
 const pubs=PUB.filter(([r])=>r.test(n)).map(x=>x[1]);
 return {curriculum,grade:gradeFits(curriculum,grade)?grade:'',subject,term:/^[123]$/.test(t)?'Term '+t:'',pubs};
}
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
 libIdx=base.concat(extra);renderList();
 $('#subjList')?.remove();const dl=document.createElement('datalist');dl.id='subjList';dl.innerHTML=[...new Set(libIdx.map(e=>e.subject))].sort().map(s=>`<option value="${esc(s)}">`).join('');document.body.appendChild(dl);
}
const nameKey=(c,g,s,t,l)=>[c,g,s,t,l].map(x=>String(x).trim().toLowerCase()).join('|');

// PDF text extraction and conservative row parsing. All detected metadata remains editable for verification.
async function pdfRows(file){
 const text=await PGPDF.text(file);if(!text||text.length<80)throw new Error('No selectable text found (scanned PDF: run OCR first)');
 const lines=text.split(/\n/).map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean);
 const meta={};const all=lines.slice(0,35).join(' ');
 const gm=all.match(/\b(Form\s*[1-4]|Standard\s*[1-8]|Std\s*[1-8]|Grade\s*(?:[1-9]|1[0-2])|PP[12])\b/i);if(gm)meta.grade=gm[1];
 const tm=all.match(/\bTerm\s*[123]\b/i);if(tm)meta.term=tm[0];
 const sm=all.match(/\b(Mathematics|English|Kiswahili|Biology|Chemistry|Physics|Geography|History(?: and Government)?|Agriculture|Business Studies|Computer Studies|Integrated Science|Social Studies)\b/i);if(sm)meta.subject=sm[1];
 const rows=[];let week=1,lesson=0;
 for(const line of lines){const w=line.match(/\bWeek\s*(\d+)\b/i);if(w)week=+w[1];const l=line.match(/\bLesson\s*(\d+)\b/i);if(l)lesson=+l[1];
  if(/^(week|lesson|strand|sub.?strand|topic|sub.?topic|learning outcome|objective|resources|assessment|page\s+\d)/i.test(line))continue;
  const bits=line.split(/\t+|\s\|\s/).map(x=>x.trim()).filter(Boolean);
  if(bits.length>=2&&line.length>35){const joined=bits.join(' | ');rows.push({week,lesson:++lesson,strand:bits.length>3?bits[0]:'',sub_strand:bits.length>3?bits[1]:bits[0],slo:bits.length>3?bits.slice(2,4).join('; '):bits.slice(1,3).join('; '),kiq:'',exp:bits.slice(2).join('; '),res:'',ass:''})}
 }
 if(rows.length<3){const chunks=lines.filter(x=>x.length>45&&!/^(page|copyright|www\.)/i.test(x));chunks.forEach((x,i)=>rows.push({week:Math.floor(i/5)+1,lesson:i%5+1,strand:'',sub_strand:x.slice(0,180),slo:x,kiq:'',exp:x,res:'',ass:''}));}
 if(!rows.length)throw new Error('Could not identify scheme rows in this PDF');return {rows,meta,text};
}
// ---------- reading uploads ----------
async function handleFiles(files){
 items=[];skipped=[];$('#reviewCard').classList.add('hidden');$('#readMsg').textContent='Reading…';
 const jobs=[],bulk=$('#bulkCur').value;
 async function addDocx(path,u8){
  try{const {rows,meta}=await docxRows(u8);const gs=guess(path,meta);if(bulk!=='auto'){gs.curriculum=bulk;if(!gradeFits(bulk,gs.grade))gs.grade=''}jobs.push({path,rows,...gs})}catch(e){skipped.push([path,'could not be read as a Word scheme'])}
 }
 async function walk(path,u8,depth){
  const low=path.toLowerCase();
  if(low.endsWith('.docx'))return addDocx(path,u8);
  if(low.endsWith('.pdf')){try{const f=new File([u8],path.split('/').pop(),{type:'application/pdf'}),p=await pdfRows(f),gs=guess(path,{...p.meta,header:p.text.slice(0,5000)});if(bulk!=='auto'){gs.curriculum=bulk;if(!gradeFits(bulk,gs.grade))gs.grade=''}jobs.push({path,rows:p.rows,...gs,note:'PDF text extraction is approximate. Verify every row and metadata before adding.'})}catch(e){skipped.push([path,e.message||'PDF could not be read'])}return}
  if(low.endsWith('.zip')&&depth<2){let z;try{z=readZip(u8)}catch{skipped.push([path,'not a valid zip']);return}
   for(const en of z.entries){const nm=en.name;if(nm.endsWith('/')||/(^|\/)(__MACOSX|\.)/.test(nm)||/(^|\/)~\$/.test(nm))continue;
    const l=nm.toLowerCase();
    if(l.endsWith('.docx')||l.endsWith('.pdf')||l.endsWith('.zip')){try{await walk(nm,await extract(z,en),depth+1)}catch{skipped.push([nm,'could not be opened'])}}
    else skipped.push([nm,'unsupported file type'])}
   return}
  skipped.push([path,'not a .zip or .docx file']);
 }
 try{for(const f of files){$('#readMsg').textContent='Reading '+f.name+'…';await walk(f.name,new Uint8Array(await f.arrayBuffer()),0)}}catch(e){$('#readMsg').textContent=e.message;return}
 // drop copies with identical lessons
 const seen=new Map();
 for(const j of jobs){const h=await hash(JSON.stringify(j.rows));if(seen.has(h)){skipped.push([j.path,'same lessons as '+seen.get(h).split('/').pop()]);continue}seen.set(h,j.path);items.push(j)}
 // labels: edition from publisher + year; avoid clashes with the library and with each other
 const used=new Map();for(const e of libIdx){const k=nameKey(curOf(e),e.grade,e.subject,e.term,e.label);used.set(k,1)}
 for(const it of items){
  const yr=(it.path.match(/20\d\d/)||[''])[0]||'';const base=[it.pubs.join(', '),yr].filter(Boolean).join(' · ');
  let label=base,k=nameKey(it.curriculum,it.grade,it.subject,it.term,label),v=1;
  while(used.has(k)&&it.grade&&it.subject&&it.term){v++;label=(base?base+' · ':'')+'v'+v;k=nameKey(it.curriculum,it.grade,it.subject,it.term,label)}
  used.set(k,1);it.label=label;it.id=++uid;
  it.include=it.rows.length>=3&&!!it.grade&&!!it.subject&&!!it.term;
  it.note=it.rows.length<3?`Only ${it.rows.length} entries were read: check the file`:(!it.grade||!it.subject||!it.term?'Fill in the missing details':(it.note||''));
 }
 $('#readMsg').textContent=items.length?'':'No Word schemes were found in what you chose.';
 renderReview();
}

function renderReview(){
 const card=$('#reviewCard');if(!items.length&&!skipped.length){card.classList.add('hidden');return}
 card.classList.remove('hidden');
 const sel=items.filter(i=>i.include).length;$('#selectAll').checked=items.length>0&&sel===items.length;
 $('#reviewSum').textContent=`${items.length} scheme${items.length===1?'':'s'} read · ${sel} ticked to add. Fix any curriculum, class, learning area, term or edition that was guessed wrongly.`;
 $('#reviewT').innerHTML=`<tr><th></th><th>File</th><th>Curriculum</th><th>Class / grade</th><th>Learning area</th><th>Term</th><th>Edition</th><th>Lessons</th></tr>`+items.map(i=>`<tr data-id="${i.id}"><td><input type="checkbox" class="inc" ${i.include?'checked':''} aria-label="Add this scheme"></td><td class="fn" title="${esc(i.path)}">${esc(i.path.split('/').pop())}${i.note?`<small class="warn">${esc(i.note)}</small>`:''}</td><td>${currCell(i.curriculum,'c')}</td><td>${gradeCell(i.curriculum,i.grade,'g')}</td><td><input class="s" list="subjList" value="${esc(i.subject)}" maxlength="80"></td><td><select class="t"><option value="">–</option>${['Term 1','Term 2','Term 3'].map(t=>`<option${t===i.term?' selected':''}>${t}</option>`).join('')}</select></td><td><input class="l" value="${esc(i.label)}" maxlength="60" placeholder="e.g. Klb · 2025"></td><td class="n">${i.rows.length}</td></tr>`).join('');
 const sk=$('#skipBox');if(skipped.length){sk.classList.remove('hidden');sk.innerHTML=`<b>${skipped.length} file${skipped.length===1?'':'s'} left out</b><ul>${skipped.slice(0,40).map(([n,w])=>`<li>${esc(n.split('/').pop())} <small>${esc(w)}</small></li>`).join('')}${skipped.length>40?`<li>…and ${skipped.length-40} more</li>`:''}</ul>`}else sk.classList.add('hidden');
}
$('#reviewT').addEventListener('input',e=>{const tr=e.target.closest('tr[data-id]');if(!tr)return;const it=items.find(x=>x.id==tr.dataset.id);if(!it)return;
 if(e.target.classList.contains('c')){it.curriculum=e.target.value;if(!gradeFits(it.curriculum,it.grade))it.grade='';it.include=it.include&&!!it.grade;renderReview();return}
 if(e.target.classList.contains('g'))it.grade=e.target.value;if(e.target.classList.contains('s'))it.subject=e.target.value;if(e.target.classList.contains('t'))it.term=e.target.value;if(e.target.classList.contains('l'))it.label=e.target.value;
 if(e.target.classList.contains('inc'))it.include=e.target.checked;
 if(it.grade&&it.subject&&it.term&&it.note==='Fill in the missing details'){it.note='';tr.querySelector('.warn')?.remove()}
 const sel=items.filter(i=>i.include).length;$('#reviewSum').textContent=`${items.length} scheme${items.length===1?'':'s'} read · ${sel} ticked to add. Fix any curriculum, class, learning area, term or edition that was guessed wrongly.`});
$('#selectAll').onchange=e=>{items.forEach(i=>i.include=e.target.checked);renderReview()};
$('#clearBtn').onclick=()=>{items=[];skipped=[];$('#fileIn').value='';$('#readMsg').textContent='';$('#addMsg').textContent='';renderReview()};
$('#addBtn').onclick=async()=>{
 const pick=items.filter(i=>i.include);if(!pick.length){$('#addMsg').textContent='Tick at least one scheme.';return}
 const bad=pick.find(i=>!i.grade||!i.subject.trim()||!i.term);if(bad){$('#addMsg').textContent='Choose a class/grade, learning area and term for '+bad.path.split('/').pop()+'.';return}
 $('#addBtn').disabled=true;let done=0,rej=0;
 try{
  let chunk=[],size=0;const flush=async()=>{if(!chunk.length)return;const r=await api('/admin/library',{method:'POST',body:JSON.stringify({entries:chunk})});done+=r.added.length;rej+=r.rejected.length;chunk=[];size=0;$('#addMsg').textContent=`Added ${done} of ${pick.length}…`};
  for(const i of pick){const e={name:i.path.split('/').pop(),curriculum:i.curriculum,grade:i.grade,subject:i.subject.trim(),term:i.term,label:i.label.trim(),rows:i.rows};const sz=JSON.stringify(e).length;if(chunk.length>=30||(size+sz>3e6&&chunk.length))await flush();chunk.push(e);size+=sz}
  await flush();
  $('#addMsg').textContent=`Added ${done} scheme${done===1?'':'s'}${rej?` · ${rej} could not be added`:''}.`;toast(`${done} scheme${done===1?'':'s'} added to the library`);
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
  g.classList.add('hidden');$('#adminApp').classList.remove('hidden');await loadAll();
 }catch(e){msg.textContent=e.message}
})();
})();
