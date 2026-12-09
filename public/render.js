(()=>{
const root=typeof window!=='undefined'?window:globalThis;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const fmt=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>new Date(s+'T12:00:00');
const longDate=s=>parse(s).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const LAB={
 en:{info:'LESSON INFORMATION',date:'Date',strand:'Strand',sub:'Sub-strand',dur:'Duration',min:'minutes',slo:'SPECIFIC LEARNING OUTCOMES',sloq:'By the end of the lesson, the learner should be able to:',exp:'LEARNING EXPERIENCES',expq:'Learners are guided to:',kiq:'KEY INQUIRY QUESTIONS',kiqq:'Questions to guide inquiry:',comp:'Core competencies',val:'Values',res:'RESOURCES AND ASSESSMENT',resl:'Learning resources',ass:'Assessment methods',proc:'LESSON ACTIVITIES / PROCEDURE',stage:'Stage',ta:'Teacher activity',la:'Learner activity',intro:'Introduction',dev:'Development',concl:'Conclusion',ext:'Extended activity',refl:"TEACHER'S REFLECTION",title:'LESSON PLAN',week:'Week',teacher:'Teacher',learners:'No. of learners',ach:'Were all SLOs achieved? ',attn:'No. of learners who attained the SLOs: ',act:'Action for the next lesson: '},
 sw:{info:'TAARIFA YA SOMO',date:'Tarehe',strand:'Mada',sub:'Mada ndogo',dur:'Muda',min:'dakika',slo:'MATOKEO MAHUSUSI YA KUJIFUNZA',sloq:'Mwishoni mwa somo, mwanafunzi aweze:',exp:'SHUGHULI ZA KUJIFUNZA',expq:'Wanafunzi waongozwe:',kiq:'MASWALI DADISI',kiqq:'Maswali ya kuongoza uchunguzi:',comp:'Umilisi msingi',val:'Maadili',res:'RASILIMALI NA TATHMINI',resl:'Rasilimali za kujifunzia',ass:'Mbinu za tathmini',proc:'SHUGHULI ZA SOMO',stage:'Hatua',ta:'Shughuli ya mwalimu',la:'Shughuli ya mwanafunzi',intro:'Utangulizi',dev:'Ukuzaji wa somo',concl:'Hitimisho',ext:'Shughuli za ziada',refl:'TAFAKARI YA MWALIMU',title:'MPANGO WA SOMO',week:'Wiki',teacher:'Mwalimu',learners:'Idadi ya wanafunzi',ach:'Matokeo yote yamefikiwa? ',attn:'Idadi ya wanafunzi waliofikia matokeo: ',act:'Hatua kwa somo lijalo: '}
};
const S=(t,span=2)=>({t,b:true,fill:'E3EDF8',span});
const H=t=>({t,b:true,fill:'F1F5FA'});
const head=(p)=>[(p.school_name||'SCHOOL NAME').toUpperCase()];
const brand=p=>{const b=root.PGBrand&&root.PGBrand.forDoc?root.PGBrand.forDoc():{};return {...b,signName:(p&&p.full_name)||''}};

function lessonModel(l,p={}){
 const c=l.content||{},L=LAB[l.language==='sw'?'sw':'en'],dur=l.duration||40,intro=Math.round(dur*.2),concl=Math.round(dur*.25),dev=dur-intro-concl,r=c.reflection||{};
 const kv=(k,v,bul)=>[H(k),{t:v||'',bul}],kx=(k,v,bul)=>v?kv(k,v,bul):null;
 const t1={cols:[28,72],rows:[[S(L.info)],kv(L.date,longDate(l.date)),kv(L.strand,c.strand),kv(L.sub,c.sub_strand),kv(L.dur,dur+' '+L.min),[S(L.slo)],kv(L.sloq,c.slos,1),[S(L.exp)],kv(L.expq,c.learning_experiences,1),[S(L.kiq)],kv(L.kiqq,c.key_inquiry_questions,1),kx(L.comp,c.core_competencies,1),kx(L.val,c.values,1),[S(L.res)],kv(L.resl,c.resources),kv(L.ass,c.assessment_methods)].filter(Boolean)};
 const st=(name,mins)=>({t:name+'\n'+mins+' mins',b:true});
 const t2={cols:[16,42,42],rows:[[S(L.proc,3)],[H(L.stage),H(L.ta),H(L.la)],[st(L.intro,intro),{t:c.intro_teacher,bul:1},{t:c.intro_learner,bul:1}],[st(L.dev,dev),{t:c.dev_teacher,bul:1},{t:c.dev_learner,bul:1}],[st(L.concl,concl),{t:c.concl_teacher,bul:1},{t:c.concl_learner,bul:1}],[H(L.ext),{t:c.extended_activity,span:2}]]};
 const attained=r.attained===''||r.attained==null?'______':r.attained;
 const t3={cols:[50,50],rows:[[S(L.refl)],[{t:L.ach+(r.achieved||'Yes / No / Partially')},{t:L.attn+attained+(l.learners?' / '+l.learners:'')}],[{t:L.act+(r.action||''),span:2}],(brand(p).sign?[{t:"Teacher's signature:",sig:true},{t:"HOD's signature: ____________   Date: ________"}]:[{t:"Teacher's signature: ____________   Date: ________"},{t:"HOD's signature: ____________"}])]};
 return {title:`${L.title} ${l.lesson_no}${l.week_no?' | '+L.week+' '+l.week_no:''}`,header:[...head(p),`${l.class_name} | ${l.subject}${l.term?' | '+l.term:''}`,`${L.teacher}: ${p.full_name||'-'}${l.learners?' | '+L.learners+': '+l.learners:''}`],tables:[t1,t2,t3],file:`Lesson ${l.lesson_no} ${l.class_name} ${l.subject} ${l.date}`,signInline:true,...brand(p)};
}
function recordModel(d,cls,sub,p={}){
 const tr=d.track||{};let lastWeek=null,inWeek=0;const rows=[[ 'No.','Day','Date','Wk','Ls','Strand','Sub-strand / Topic','Specific learning outcome','Resources','Remarks'].map(H)];
 d.rows.forEach((r,i)=>{const wk=r.week_no||0;if(wk!==lastWeek){if(wk)rows.push([S('WEEK '+wk,10)]);lastWeek=wk;inWeek=0}inWeek++;const dt=parse(r.date);
  rows.push([{t:String(i+1)},{t:dt.toLocaleDateString('en-GB',{weekday:'short'})},{t:pad(dt.getDate())+'/'+pad(dt.getMonth()+1)+'/'+dt.getFullYear()},{t:wk?String(wk):''},{t:String(wk?inWeek:r.lesson_no)},{t:r.strand},{t:r.sub_strand},{t:r.slo},{t:r.resources},{t:r.remark}])});
 if(!d.rows.length)rows.push([{t:'No lessons yet.',span:10}]);
 return {title:'DAILY RECORDS OF WORK',landscape:true,compact:true,header:[...head(p),`${cls} | ${sub}${tr.term?' | '+tr.term:''}`,`Teacher: ${p.full_name||'-'}${tr.learners?' | No. of learners: '+tr.learners:''}`],tables:[{cols:[4,5,8,4,4,11,16,24,12,12],rows}],note:'Entries come from the lesson plans. Confirm in the Remarks column what was actually taught.',file:`Records of work ${cls} ${sub}`,...brand(p)};
}
// ---- renderers
function cellHtml(c){
 const ls=String(c.t??'').split('\n').map(x=>x.replace(/^\s*[•\-*]\s*/,'').trim()).filter(Boolean);
 const inner=c.bul&&ls.length>1?'<ul>'+ls.map(x=>`<li>${esc(x)}</li>`).join('')+'</ul>':ls.map(esc).join('<br>');
 const st=c.fill?` style="background:#${c.fill}"`:'';
 return `<td${c.span>1?` colspan="${c.span}"`:''}${st}>${c.b?`<b>${inner}</b>`:inner}</td>`;
}
function toHtml(m){
 return `<div class="ql${m.compact?' ql-compact':''}"><div class="ql-head">${m.logo?`<img class="ql-logo" alt="" src="${m.logo}">`:''}<b>${esc(m.header[0])}</b>${m.header.slice(1).map(h=>`<div>${esc(h)}</div>`).join('')}</div><h3>${esc(m.title)}</h3>`+
 m.tables.map(t=>{const sum=t.cols.reduce((a,b)=>a+b,0);return `<table class="ql-t"><colgroup>${t.cols.map(c=>`<col style="width:${(c/sum*100).toFixed(1)}%">`).join('')}</colgroup>${t.rows.map(r=>'<tr>'+r.map(cellHtml).join('')+'</tr>').join('')}</table>`}).join('')+
 (m.sign?`<div class="ql-sign"><img alt="" src="${m.sign}"><div>Teacher's signature${m.signName?': '+esc(m.signName):''} &nbsp;&nbsp; Date: ____________</div></div>`:'')+(m.note?`<p class="muted">${esc(m.note)}</p>`:'')+'</div>';
}
// ---- calendar helpers
function isTeaching(s,cal){cal=cal||{};const w=parse(s).getDay();if(w===0||w===6)return false;if(cal.term_start&&s<cal.term_start)return false;if(cal.term_end&&s>cal.term_end)return false;if(cal.break_start&&cal.break_end&&s>=cal.break_start&&s<=cal.break_end)return false;if((cal.holidays||[]).includes(s))return false;return true}
function nextTeaching(s,cal){const d=parse(s);for(let i=0;i<200;i++){d.setDate(d.getDate()+1);const x=fmt(d);if(cal&&cal.term_end&&x>cal.term_end)return null;if(isTeaching(x,cal))return x}return null}
function weekDays(s){const d=parse(s),w=d.getDay()||7;d.setDate(d.getDate()-(w-1));const out=[];for(let i=0;i<5;i++){out.push(fmt(d));d.setDate(d.getDate()+1)}return out}
// ---- page registry

// ---- settings cache, modal with Word button, docx scheme reader
async function loadSettings(force){if(!PGR.settings||force){try{PGR.settings=await api('/settings')}catch{PGR.settings={calendar:{},timetable:[],curriculum_notes:''}}}return PGR.settings}
let curModel=null,curMeta=null;
const $m=s=>document.querySelector(s);
/* Preview a document. meta (optional) is logged to the small history list when the file is saved. */
function showModal(m,meta){
 curModel=m;curMeta=meta||null;$m('#previewContent').innerHTML=Array.isArray(m)?m.map(toHtml).join(''):toHtml(m);
 const first=Array.isArray(m)?m[0]:m;$m('#modalTitle').textContent=first.title||'Preview';
 $m('#previewModal').classList.remove('hidden');
}
async function exportDoc(model,ext,meta){
 try{const r=await PGF.save(model,ext);const first=Array.isArray(model)?model[0]:model;
  toast(r.where==='folder'?'Saved in '+r.folder+': '+r.name:'Saved to your Downloads folder: '+r.name);
  if(meta)PGH.log({...meta,format:ext,file:r.name}).catch(()=>{});return r}
 catch(e){if(e&&e.name==='AbortError')return null;toast(e.message||'Could not create the file');return null}
}
async function shareDoc(model,ext,meta){
 try{const r=await PGF.share(model,ext);if(r.shared&&meta)PGH.log({...meta,format:ext,file:r.name}).catch(()=>{});if(r.downloaded)toast('Sharing is not available here, so the file was saved to Downloads.');return r}catch(e){toast(e.message||'Could not share')}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-doc]');if(!b||!curModel)return;const a=b.dataset.doc;
 if(a==='pdf'||a==='docx')exportDoc(curModel,a,curMeta);else if(a==='share')shareDoc(curModel,PGF.fmt(),curMeta);
});
async function inflate(u8){const ds=new DecompressionStream('deflate-raw');const w=ds.writable.getWriter();w.write(u8);w.close();return new Uint8Array(await new Response(ds.readable).arrayBuffer())}
async function docxXml(file){
 const buf=file instanceof Uint8Array?file:new Uint8Array(await file.arrayBuffer()),dv=new DataView(buf.buffer,buf.byteOffset,buf.byteLength);
 let e=buf.length-22;while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error('This is not a Word (.docx) or PDF file. In Word, choose Save As and pick Word Document (.docx).');
 const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true),found=null;
 for(let i=0;i<n;i++){const method=dv.getUint16(p+10,true),csize=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),el=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),off=dv.getUint32(p+42,true);const name=new TextDecoder().decode(buf.subarray(p+46,p+46+nl));if(name==='word/document.xml'){found={method,csize,off}}p+=46+nl+el+cl}
 if(!found)throw new Error('Could not read this document.');
 const lnl=dv.getUint16(found.off+26,true),lel=dv.getUint16(found.off+28,true),start=found.off+30+lnl+lel,raw=buf.subarray(start,start+found.csize);
 return new TextDecoder().decode(found.method===0?raw:await inflate(raw));
}
const pages={};let wrapped=false;
function addPage(key,title,navLabel,html,onShow,beforeKey){
 const nav=document.createElement('button');nav.className='nav';nav.dataset.page=key;nav.innerHTML=navLabel;
 const sec=document.createElement('section');sec.id='page-'+key;sec.className='page hidden';sec.innerHTML=html;
 const ORDER=['today','quick','term','records','settings'],me=ORDER.indexOf(key);let ref=document.querySelector('.nav[data-page="create"]');for(const k of ORDER.slice(me+1)){const n=document.querySelector('.nav[data-page="'+k+'"]');if(n){ref=n;break}}ref.before(nav);
 document.querySelector('#page-home').before(sec);
 pages[key]={title,sec,onShow};
 nav.onclick=()=>root.go(key);
 if(!wrapped){wrapped=true;const _go=root.go;root.go=function(page){const pg=pages[page];if(!pg)return _go(page);document.querySelectorAll('.page').forEach(x=>x.classList.add('hidden'));pg.sec.classList.remove('hidden');document.querySelectorAll('.nav[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page));document.querySelector('#pageTitle').textContent=pg.title;document.querySelector('.sidebar').classList.remove('open');window.scrollTo(0,0);pg.onShow&&pg.onShow()}}
 return sec;
}
root.PGR={brand,loadSettings,showModal,exportDoc,shareDoc,docxXml,esc,pad,fmt,parse,longDate,lessonModel,recordModel,toHtml,isTeaching,nextTeaching,weekDays,addPage,settings:null,LAB};
})();
