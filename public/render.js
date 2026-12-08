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

function lessonModel(l,p={}){
 const c=l.content||{},L=LAB[l.language==='sw'?'sw':'en'],dur=l.duration||40,intro=Math.round(dur*.2),concl=Math.round(dur*.25),dev=dur-intro-concl,r=c.reflection||{};
 const kv=(k,v,bul)=>[H(k),{t:v||'',bul}],kx=(k,v,bul)=>v?kv(k,v,bul):null;
 const t1={cols:[28,72],rows:[[S(L.info)],kv(L.date,longDate(l.date)),kv(L.strand,c.strand),kv(L.sub,c.sub_strand),kv(L.dur,dur+' '+L.min),[S(L.slo)],kv(L.sloq,c.slos,1),[S(L.exp)],kv(L.expq,c.learning_experiences,1),[S(L.kiq)],kv(L.kiqq,c.key_inquiry_questions,1),kx(L.comp,c.core_competencies,1),kx(L.val,c.values,1),[S(L.res)],kv(L.resl,c.resources),kv(L.ass,c.assessment_methods)].filter(Boolean)};
 const st=(name,mins)=>({t:name+'\n'+mins+' mins',b:true});
 const t2={cols:[16,42,42],rows:[[S(L.proc,3)],[H(L.stage),H(L.ta),H(L.la)],[st(L.intro,intro),{t:c.intro_teacher,bul:1},{t:c.intro_learner,bul:1}],[st(L.dev,dev),{t:c.dev_teacher,bul:1},{t:c.dev_learner,bul:1}],[st(L.concl,concl),{t:c.concl_teacher,bul:1},{t:c.concl_learner,bul:1}],[H(L.ext),{t:c.extended_activity,span:2}]]};
 const attained=r.attained===''||r.attained==null?'______':r.attained;
 const t3={cols:[50,50],rows:[[S(L.refl)],[{t:L.ach+(r.achieved||'Yes / No / Partially')},{t:L.attn+attained+(l.learners?' / '+l.learners:'')}],[{t:L.act+(r.action||''),span:2}],[{t:"Teacher's signature: ____________   Date: ________"},{t:"HOD's signature: ____________"}]]};
 return {title:`${L.title} ${l.lesson_no}${l.week_no?' | '+L.week+' '+l.week_no:''}`,header:[...head(p),`${l.class_name} | ${l.subject}${l.term?' | '+l.term:''}`,`${L.teacher}: ${p.full_name||'-'}${l.learners?' | '+L.learners+': '+l.learners:''}`],tables:[t1,t2,t3],file:`Lesson ${l.lesson_no} ${l.class_name} ${l.subject} ${l.date}`};
}
function recordModel(d,cls,sub,p={}){
 const tr=d.track||{};let lastWeek=null,inWeek=0;const rows=[[ 'No.','Day','Date','Wk','Ls','Strand','Sub-strand / Topic','Specific learning outcome','Resources','Remarks'].map(H)];
 d.rows.forEach((r,i)=>{const wk=r.week_no||0;if(wk!==lastWeek){if(wk)rows.push([S('WEEK '+wk,10)]);lastWeek=wk;inWeek=0}inWeek++;const dt=parse(r.date);
  rows.push([{t:String(i+1)},{t:dt.toLocaleDateString('en-GB',{weekday:'short'})},{t:pad(dt.getDate())+'/'+pad(dt.getMonth()+1)+'/'+dt.getFullYear()},{t:wk?String(wk):''},{t:String(wk?inWeek:r.lesson_no)},{t:r.strand},{t:r.sub_strand},{t:r.slo},{t:r.resources},{t:r.remark}])});
 if(!d.rows.length)rows.push([{t:'No lessons yet.',span:10}]);
 return {title:'DAILY RECORDS OF WORK',landscape:true,compact:true,header:[...head(p),`${cls} | ${sub}${tr.term?' | '+tr.term:''}`,`Teacher: ${p.full_name||'-'}${tr.learners?' | No. of learners: '+tr.learners:''}`],tables:[{cols:[4,5,8,4,4,11,16,24,12,12],rows}],note:'Entries come from the lesson plans. Confirm in the Remarks column what was actually taught.',file:`Records of work ${cls} ${sub}`};
}
function extraModel(l,kind,ex,p={}){
 const names={worksheet:'LEARNER WORKSHEET',quiz:'QUICK QUIZ',notes:'LEARNER NOTES'};const c=l.content||{};
 const rows=[[S(ex.title||names[kind],1)]];if(ex.instructions)rows.push([{t:ex.instructions,b:true}]);rows.push([{t:ex.content}]);
 const tables=[{cols:[100],rows}];
 if(ex.marking_scheme)tables.push({cols:[100],rows:[[{t:'MARKING SCHEME',b:true,fill:'E3EDF8'}],[{t:ex.marking_scheme}]]});
 return {title:names[kind],header:[...head(p),`${l.class_name} | ${l.subject} | ${c.sub_strand||''}`,'Name: ______________________    Date: __________'],tables,file:`${names[kind]} ${l.class_name} ${l.subject} ${l.date}`};
}
// ---- grading
const EIGHT=[['EE1',90,8],['EE2',75,7],['ME1',58,6],['ME2',41,5],['AE1',31,4],['AE2',21,3],['BE1',11,2],['BE2',1,1]];
const FOUR=[['EE',75,4],['ME',41,3],['AE',21,2],['BE',1,1]];
const bands=sc=>sc==='four'?FOUR:EIGHT;
function level(pct,sc){if(pct==null||isNaN(pct))return ['',0];const x=Math.round(pct);for(const b of bands(sc))if(x>=b[1])return [b[0],b[2]];return [bands(sc).at(-1)[0],0]}
function assessModel(a,p={}){
 const sc=a.scale,rows=[['No.','Learner','Mark','%','Level','Points'].map(H)];let sum=0,n=0,hi=null,lo=null;const dist={};bands(sc).forEach(b=>dist[b[0]]=0);
 a.marks.forEach((m,i)=>{const has=m.mark!==null&&m.mark!==undefined;const pct=has?m.mark/a.out_of*100:null,[lv,pt]=level(pct,sc);if(has){sum+=pct;n++;hi=hi===null?pct:Math.max(hi,pct);lo=lo===null?pct:Math.min(lo,pct);dist[lv]=(dist[lv]||0)+1}
  rows.push([{t:String(i+1)},{t:m.name},{t:has?m.mark+' / '+a.out_of:'Absent'},{t:has?pct.toFixed(1):''},{t:lv,b:true},{t:has?String(pt):''}])});
 const stat=[[S('SUMMARY',2)],[H('Learners assessed'),{t:String(n)}],[H('Mean score'),{t:n?(sum/n).toFixed(1)+'%':''}],[H('Highest / lowest'),{t:n?hi.toFixed(1)+'% / '+lo.toFixed(1)+'%':''}],...bands(sc).map(b=>[H(b[0]+' ('+b[1]+'%+)'),{t:String(dist[b[0]]||0)}])];
 return {title:'ASSESSMENT RECORD: '+(a.title||'').toUpperCase(),header:[...head(p),`${a.class_name} | ${a.subject}${a.date?' | '+longDate(a.date):''}`,`Teacher: ${p.full_name||'-'}  |  Marked out of ${a.out_of}`],tables:[{cols:[6,40,16,12,14,12],rows},{cols:[50,50],rows:stat}],note:'Performance levels follow the KNEC KJSEA bands. Confirm against your school assessment policy.',file:`Assessment ${a.class_name} ${a.subject} ${a.title}`,stats:{n,mean:n?sum/n:0,dist}};
}
// ---- renderers
function cellHtml(c){
 const ls=String(c.t??'').split('\n').map(x=>x.replace(/^\s*[•\-*]\s*/,'').trim()).filter(Boolean);
 const inner=c.bul&&ls.length>1?'<ul>'+ls.map(x=>`<li>${esc(x)}</li>`).join('')+'</ul>':ls.map(esc).join('<br>');
 const st=c.fill?` style="background:#${c.fill}"`:'';
 return `<td${c.span>1?` colspan="${c.span}"`:''}${st}>${c.b?`<b>${inner}</b>`:inner}</td>`;
}
function toHtml(m){
 return `<div class="ql${m.compact?' ql-compact':''}"><div class="ql-head"><b>${esc(m.header[0])}</b>${m.header.slice(1).map(h=>`<div>${esc(h)}</div>`).join('')}</div><h3>${esc(m.title)}</h3>`+
 m.tables.map(t=>{const sum=t.cols.reduce((a,b)=>a+b,0);return `<table class="ql-t"><colgroup>${t.cols.map(c=>`<col style="width:${(c/sum*100).toFixed(1)}%">`).join('')}</colgroup>${t.rows.map(r=>'<tr>'+r.map(cellHtml).join('')+'</tr>').join('')}</table>`}).join('')+
 (m.note?`<p class="muted">${esc(m.note)}</p>`:'')+'</div>';
}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name.replace(/[\\/:*?"<>|]+/g,'-')+'.docx';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
const toDocx=m=>PGDOCX.build(m);
// ---- calendar helpers
function isTeaching(s,cal){cal=cal||{};const w=parse(s).getDay();if(w===0||w===6)return false;if(cal.term_start&&s<cal.term_start)return false;if(cal.term_end&&s>cal.term_end)return false;if(cal.break_start&&cal.break_end&&s>=cal.break_start&&s<=cal.break_end)return false;if((cal.holidays||[]).includes(s))return false;return true}
function nextTeaching(s,cal){const d=parse(s);for(let i=0;i<200;i++){d.setDate(d.getDate()+1);const x=fmt(d);if(cal&&cal.term_end&&x>cal.term_end)return null;if(isTeaching(x,cal))return x}return null}
function weekDays(s){const d=parse(s),w=d.getDay()||7;d.setDate(d.getDate()-(w-1));const out=[];for(let i=0;i<5;i++){out.push(fmt(d));d.setDate(d.getDate()+1)}return out}
// ---- page registry

// ---- settings cache, modal with Word button, docx scheme reader
async function loadSettings(force){if(!PGR.settings||force){try{PGR.settings=await api('/settings')}catch{PGR.settings={calendar:{},timetable:[],curriculum_notes:''}}}return PGR.settings}
let curModel=null;
function showModal(m,autoPrint){
 curModel=m;document.querySelector('#previewContent').innerHTML=Array.isArray(m)?m.map(toHtml).join(''):toHtml(m);
 const act=document.querySelector('#previewModal .modal-actions');
 let b=document.querySelector('#wordBtn');if(!b){b=document.createElement('button');b.id='wordBtn';b.className='secondary';b.textContent='⬇ Download Word';act.prepend(b)}
 b.onclick=async()=>{try{download(await toDocx(curModel),(Array.isArray(curModel)?curModel[0].bundle:curModel.file)||'document')}catch(e){toast('Could not create the Word file')}};
 document.querySelector('#previewModal').classList.remove('hidden');
 if(autoPrint)setTimeout(()=>window.print(),300);
}
async function inflate(u8){const ds=new DecompressionStream('deflate-raw');const w=ds.writable.getWriter();w.write(u8);w.close();return new Uint8Array(await new Response(ds.readable).arrayBuffer())}
async function docxXml(file){
 const buf=file instanceof Uint8Array?file:new Uint8Array(await file.arrayBuffer()),dv=new DataView(buf.buffer,buf.byteOffset,buf.byteLength);
 let e=buf.length-22;while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error('This is not a .docx file. In Word, choose Save As and pick Word Document (.docx).');
 const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true),found=null;
 for(let i=0;i<n;i++){const method=dv.getUint16(p+10,true),csize=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),el=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),off=dv.getUint32(p+42,true);const name=new TextDecoder().decode(buf.subarray(p+46,p+46+nl));if(name==='word/document.xml'){found={method,csize,off}}p+=46+nl+el+cl}
 if(!found)throw new Error('Could not read this document.');
 const lnl=dv.getUint16(found.off+26,true),lel=dv.getUint16(found.off+28,true),start=found.off+30+lnl+lel,raw=buf.subarray(start,start+found.csize);
 return new TextDecoder().decode(found.method===0?raw:await inflate(raw));
}
async function docxToText(file){
 const xml=await docxXml(file);
 const doc=new DOMParser().parseFromString(xml,'application/xml'),W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
 const ptext=el=>[...el.getElementsByTagNameNS(W,'p')].map(q=>[...q.getElementsByTagNameNS(W,'t')].map(t=>t.textContent).join('')).map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean).join('; ');
 const out=[];let last='';
 for(const node of doc.getElementsByTagNameNS(W,'body')[0].children){
  if(node.localName==='p'){const t=ptext(node);if(t)out.push(t)}
  else if(node.localName==='tbl'){let skip=0;for(const tr of node.getElementsByTagNameNS(W,'tr')){const cells=[...tr.children].filter(c=>c.localName==='tc').map(ptext);if(!cells.some(Boolean))continue;const row=cells.join(' | ');if(/\bTSC\b/i.test(row)){skip=1;continue}if(skip){skip=0;continue}if(row!==last){out.push(row);last=row}}}
 }
 return out.join('\n');
}
const pages={};let wrapped=false;
function addPage(key,title,navLabel,html,onShow,beforeKey){
 const nav=document.createElement('button');nav.className='nav';nav.dataset.page=key;nav.innerHTML=navLabel;
 const sec=document.createElement('section');sec.id='page-'+key;sec.className='page hidden';sec.innerHTML=html;
 const ref=beforeKey?document.querySelector('.nav[data-page="'+beforeKey+'"]'):document.querySelector('.nav[data-page="home"]');ref.before(nav);
 document.querySelector('#page-home').before(sec);
 pages[key]={title,sec,onShow};
 nav.onclick=()=>root.go(key);
 if(!wrapped){wrapped=true;const _go=root.go;root.go=function(page){const pg=pages[page];if(!pg)return _go(page);document.querySelectorAll('.page').forEach(x=>x.classList.add('hidden'));pg.sec.classList.remove('hidden');document.querySelectorAll('.nav[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page));document.querySelector('#pageTitle').textContent=pg.title;document.querySelector('.sidebar').classList.remove('open');window.scrollTo(0,0);pg.onShow&&pg.onShow()}}
 return sec;
}
root.PGR={toHtmlAll:ms=>ms.map(toHtml).join(''),loadSettings,showModal,docxToText,docxXml,esc,pad,fmt,parse,longDate,lessonModel,recordModel,extraModel,assessModel,level,bands,toHtml,toDocx,download,isTeaching,nextTeaching,weekDays,addPage,settings:null,LAB};
})();
