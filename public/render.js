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

/* ---- lesson plan layouts. The teacher picks one; the choice is remembered on the phone. ---- */
const LPF=[
 ['detailed','Detailed','Strand, outcomes and learning experiences, then a table of teacher and learner activities for each stage.'],
 ['cbc','CBC table','Administrative details with TSC number, strand, outcomes, key inquiry question, organisation of learning, competencies, values and PCIs, then numbered lesson steps and reflection.'],
 ['paps','CBC narrative','The paragraph style many schools use. Lesson development is written as the story of the lesson, then lists the competencies, values and PCIs it develops.'],
 ['simple','Simple','One short table. Quick to read and cheap to print.'],
 ['t5','Timed, every 5 minutes','The lesson is split into rows of about 5 minutes, each with the teacher and learner activity.'],
 ['t10','Timed, every 10 minutes','The same, in steps of about 10 minutes.']
];
const FMTK='pgtp-lpfmt';
const lpFormat=()=>{try{const v=localStorage.getItem(FMTK);return LPF.some(x=>x[0]===v)?v:'detailed'}catch{return 'detailed'}};
const setLpFormat=v=>{try{localStorage.setItem(FMTK,LPF.some(x=>x[0]===v)?v:'detailed')}catch{}};
const lines=t=>String(t||'').split('\n').map(x=>x.replace(/^\s*[•\-*]\s*/,'').trim()).filter(Boolean);
/* split the lesson into timed rows: one row about every `step` minutes */
function timedRows(c,dur,step,L){
 const intro=Math.round(dur*.2),concl=Math.round(dur*.25),dev=dur-intro-concl;
 const stages=[[L.intro,intro,c.intro_teacher,c.intro_learner],[L.dev,dev,c.dev_teacher,c.dev_learner],[L.concl,concl,c.concl_teacher,c.concl_learner]];
 const rows=[];let t0=0;
 for(const [name,mins,tl,ll] of stages){
  const T=lines(tl),Lr=lines(ll),k=Math.max(T.length,Lr.length,1),slots=Math.max(1,Math.round(mins/step)),r=Math.min(slots,k),end=t0+mins;
  const bound=i=>i>=r?end:Math.min(end,t0+Math.round(slots*i/r)*step);
  for(let i=0;i<r;i++){
   const a=Math.floor(k*i/r),z=Math.floor(k*(i+1)/r),pick=arr=>arr.slice(a,z).join('\n');
   rows.push([{t:bound(i)+'–'+bound(i+1)+' min',b:true},{t:i===0?name:'',b:true},{t:pick(T),bul:1},{t:pick(Lr),bul:1}]);
  }
  t0=end;
 }
 return rows;
}

/* ---- core competencies, values, PCIs and organisation of learning.
   Used when the lesson has none: they are worked out from what the lesson says, so no box is left empty. ---- */
function cbcFill(l,c){
 const txt=[c.slos,c.learning_experiences,c.intro_teacher,c.intro_learner,c.dev_teacher,c.dev_learner,c.concl_teacher,c.concl_learner,c.extended_activity,c.resources,c.strand,c.sub_strand,l.subject].join(' ').toLowerCase();
 const has=re=>re.test(txt),uniq=a=>[...new Set(a)];
 const kd=root.PGKICD&&root.PGKICD.lookup(l,c);
 let cc=lines(c.core_competencies),val=lines(c.values),pci=lines(c.pcis||c.pci),org=String(c.organisation_of_learning||c.organization_of_learning||'').trim();
 if(!cc.length&&kd)cc=kd.cc;if(!val.length&&kd)val=kd.val;if(!pci.length&&kd)pci=kd.pci;
 if(!cc.length){
  cc=[];
  if(has(/group|pair|discuss|present|share|exchange|peer/))cc.push('Communication and collaboration');
  if(has(/solve|calculate|compar|analy|why|how|inquiry|predict|reason|question|identify|investigat/))cc.push('Critical thinking and problem solving');
  if(has(/create|design|draw|invent|model|make|build|own /))cc.push('Creativity and imagination');
  if(has(/digital|device|tablet|computer|video|internet|projector/))cc.push('Digital literacy');
  if(has(/reflect|summaris|notebook|review|revis|practi|home assignment|recall/))cc.push('Learning to learn');
  if(has(/confiden|independent|attempt|own work/))cc.push('Self-efficacy');
  if(has(/community|local|environment|nation|kenya|school compound/))cc.push('Citizenship');
  for(const d of ['Communication and collaboration','Critical thinking and problem solving','Learning to learn','Creativity and imagination'])if(cc.length<3&&!cc.includes(d))cc.push(d);
  cc=cc.slice(0,4)}
 if(!val.length){
  val=['Responsibility'];
  if(has(/group|pair|peer|share|together|exchange/))val.push('Respect','Unity');
  if(has(/accura|check|verify|mark|honest|correct/))val.push('Integrity');
  if(has(/kenya|nation|map|country|national/))val.push('Patriotism');
  if(has(/peace|conflict|resolve/))val.push('Peace');
  if(has(/love|care|kind/))val.push('Love');
  for(const d of ['Respect','Unity','Integrity'])if(val.length<3&&!val.includes(d))val.push(d);
  val=uniq(val).slice(0,4)}
 if(!pci.length){
  pci=['Life skills education'];
  if(has(/money|cost|price|budget|shilling|ksh|market|profit|saving|bill|spend/))pci.push('Financial literacy');
  if(has(/health|hygiene|nutrition|food|disease|water|exercise/))pci.push('Health education');
  if(has(/environment|compound|plant|climate|waste|tree|rain|garden|soil/))pci.push('Environmental education');
  if(has(/safety|road|fire|danger|hazard|security/))pci.push('Safety and security education');
  if(has(/community|local|election|map|kenya|nation|citizen/))pci.push('Citizenship education');
  pci.push('Learner support programmes');
  pci=uniq(pci).slice(0,4)}
 if(!org){
  const pair=has(/pair/),grp=has(/group/),out=has(/outside|outdoor|field|compound|flag|playground|garden/),ind=has(/individual|notebook|exercise|written|learner.s book|home assignment|complete the tasks/);
  const modes=[pair&&'pairs',grp&&'small groups'].filter(Boolean).join(' and ')||'pairs and small groups';
  org='Whole class for the introduction and conclusion; learners work in '+modes+' for the main activities'+(out?', with part of the lesson outdoors':'')+(ind?'; individual written work in the learner\'s book':'')+'. The teacher moves around to guide and support.'}
 const link=i=>[cc[i%cc.length]&&'Competency: '+cc[i%cc.length],val[i%val.length]&&'Value: '+val[i%val.length],pci[i%pci.length]&&'PCI: '+pci[i%pci.length]].filter(Boolean).join(' | ');
 const all=[cc.length&&'Core competencies: '+cc.join(', '),val.length&&'Values: '+val.join(', '),pci.length&&'PCIs: '+pci.join(', ')].filter(Boolean);
 return {cc,val,pci,org,link,all};
}
function lessonModel(l,p={},fmt){
 fmt=fmt||lpFormat();
 const c=l.content||{},K=cbcFill(l,c),sw=l.language==='sw',L=LAB[sw?'sw':'en'],dur=l.duration||40,intro=Math.round(dur*.2),concl=Math.round(dur*.25),dev=dur-intro-concl,r=c.reflection||{};
 const kv=(k,v,bul)=>[H(k),{t:v||'',bul}],kx=(k,v,bul)=>v?kv(k,v,bul):null;
 const PD=root.PGSD,year=p.academic_year||String(l.date||'').slice(0,4);
 const hdr=[...head(p),PD.classLine(l.class_name,l.subject,l.term,year),PD.teacherLine(p,l.learners,l.language)];
 const title=`${L.title} ${l.lesson_no}${l.week_no?' | '+L.week+' '+l.week_no:''}`;
 const file=`Lesson ${l.lesson_no} ${l.class_name} ${l.subject} ${l.date}`;
 const attained=r.attained===''||r.attained==null?'______':r.attained;
 const refl={cols:[50,50],rows:[[S(L.refl)],[{t:L.ach+(r.achieved||'Yes / No / Partially')},{t:L.attn+attained+(l.learners?' / '+l.learners:'')}],[{t:L.act+(r.action||''),span:2}],(brand(p).sign?[{t:"Teacher's signature:",sig:true},{t:"HOD's signature: ____________   Date: ________"}]:[{t:"Teacher's signature: ____________   Date: ________"},{t:"HOD's signature: ____________"}])]};
 const done=(header,tables)=>({title,header,tables,file,signInline:true,...brand(p)});
 const st=(name,mins)=>({t:name+'\n'+mins+' mins',b:true});

 if(fmt==='paps'){
  const para=(a,b)=>[...lines(a),...lines(b)].map(x=>/[.!?:]$/.test(x)?x:x+'.').join(' ');
  const top={cols:[17,33,17,33],rows:[
   [S('CBC LESSON PLAN',4)],
   [H('School'),{t:p.school_name||''},H('Date'),{t:longDate(l.date)}],
   [H('Learning area'),{t:l.subject||''},H('Time'),{t:''}],
   [H('Year'),{t:year||''},H('Grade'),{t:l.class_name||''}],
   [H('Term'),{t:l.term||''},H('Roll'),{t:'Boys: ....... Girls: .......'+(l.learners?'   (Total '+l.learners+')':'')}],
   [S("TEACHER'S DETAILS",4)],
   [H('Name'),{t:p.full_name||''},H('Gender'),{t:''}],
   [H('TSC No'),{t:p.tsc_number||''},H('Strand'),{t:c.strand||''}],
   [H('Sub-strand'),{t:c.sub_strand||'',span:3}]
  ]};
  const sec=(name,body,bul)=>[[S(name,1)],[{t:body,bul}]];
  const main={cols:[100],rows:[
   [S('Lesson learning outcomes',1)],[{t:L.sloq}],[{t:c.slos,bul:1}],
   ...sec('Key inquiry question',c.key_inquiry_questions),
   ...sec('Learning resources',c.resources),
   ...sec('Organisation of learning',K.org),
   ...sec('Introduction ('+intro+' min)',para(c.intro_teacher,c.intro_learner)),
   ...sec('Lesson development ('+dev+' min)',[para(c.dev_teacher,c.dev_learner),...K.all].filter(Boolean).join('\n')),
   ...sec('Extended activities',c.extended_activity),
   ...sec('Conclusion ('+concl+' min)',para(c.concl_teacher,c.concl_learner))
  ]};
  return done(head(p),[top,main,refl]);
 }

 if(fmt==='simple'){
  const both=(a,b)=>[...lines(a),...lines(b)].join('\n');
  const t={cols:[24,76],rows:[
   kv(L.date,longDate(l.date)),kv(L.strand+' / '+L.sub,[c.strand,c.sub_strand].filter(Boolean).join(' – ')),kv(L.dur,dur+' '+L.min),
   kv(L.slo.charAt(0)+L.slo.slice(1).toLowerCase(),c.slos,1),
   kv(L.intro+' ('+intro+' min)',both(c.intro_teacher,c.intro_learner),1),kv(L.dev+' ('+dev+' min)',[both(c.dev_teacher,c.dev_learner),...K.all].filter(Boolean).join('\n'),1),kv(L.concl+' ('+concl+' min)',both(c.concl_teacher,c.concl_learner),1),
   kv(L.resl,c.resources),kv(L.ass,c.assessment_methods),
   [H(L.refl.charAt(0)+L.refl.slice(1).toLowerCase()),{t:(r.action?L.act+r.action:'')+'\n\n'}]
  ]};
  return done(hdr,[t]);
 }

 if(fmt==='t5'||fmt==='t10'){
  const step=fmt==='t5'?5:10;
  const top={cols:[28,72],rows:[kv(L.date,longDate(l.date)),kv(L.strand,c.strand),kv(L.sub,c.sub_strand),kv(L.dur,dur+' '+L.min),kv(L.sloq,c.slos,1),kx(L.resl,c.resources),kx(L.ass,c.assessment_methods)].filter(Boolean)};
  const tm={cols:[14,14,36,36],rows:[[S(L.proc+' (about every '+step+' minutes)',4)],[H('Time'),H(L.stage),H(L.ta),H(L.la)],...timedRows(c,dur,step,L),[H('Links in the lesson'),{t:K.all.join('\n'),span:3}],[H(L.ext),{t:c.extended_activity,span:3}]]};
  return done(hdr,[top,tm,refl]);
 }

 if(fmt==='cbc'){
  const steps=[],T=lines(c.dev_teacher),Lr=lines(c.dev_learner),n=Math.max(T.length,Lr.length);
  for(let i=0;i<n;i++)steps.push([H('Step '+(i+1)),{t:[T[i]?L.teacher+': '+T[i]:'',Lr[i]?'Learners: '+Lr[i]:'',K.link(i)].filter(Boolean).join('\n'),span:3}]);
  const adm={cols:[20,30,20,30],rows:[
   [S('ADMINISTRATIVE DETAILS',4)],
   [H('School'),{t:p.school_name||''},H('Learning area'),{t:l.subject||''}],
   [H('Level / Class'),{t:l.class_name||''},H('Date'),{t:longDate(l.date)}],
   [H('Teacher'),{t:p.full_name||''},H('TSC No.'),{t:p.tsc_number||''}],
   [H('Term / Week'),{t:[l.term,l.week_no?L.week+' '+l.week_no:''].filter(Boolean).join(' / ')},H('Roll'),{t:l.learners?String(l.learners):''}],
   [H('Time'),{t:''},H(L.dur),{t:dur+' '+L.min}]
  ]};
  const body={cols:[20,80],rows:[
   kv(L.strand,c.strand),kv(L.sub,c.sub_strand),kv(L.slo.charAt(0)+L.slo.slice(1).toLowerCase(),c.slos,1),kv(L.kiq.charAt(0)+L.kiq.slice(1).toLowerCase(),c.key_inquiry_questions,1),
   kv(L.resl,c.resources),kv('Organisation of learning',K.org),kv(L.comp,K.cc.join('\n'),1),kv(L.val,K.val.join('\n'),1),kv('PCIs',K.pci.join('\n'),1),
   [S('LESSON DEVELOPMENT',2)],
   [H(L.intro+' ('+intro+' min)'),{t:[...lines(c.intro_teacher),...lines(c.intro_learner)].join('\n'),bul:1}],
   ...steps.map(x=>[x[0],x[1]]),
   [H(L.concl+' ('+concl+' min)'),{t:[...lines(c.concl_teacher),...lines(c.concl_learner)].join('\n'),bul:1}],
   kv(L.ext,c.extended_activity),kv(L.ass,c.assessment_methods)
  ].filter(Boolean)};
  /* the step rows use 4 columns in the source; flatten to 2 here */
  body.rows=body.rows.map(row=>row.length===2&&row[1].span?[row[0],{...row[1],span:undefined}]:row);
  return done(head(p),[adm,body,refl]);
 }

 /* detailed (default): the original layout */
 const t1={cols:[28,72],rows:[[S(L.info)],kv(L.date,longDate(l.date)),kv(L.strand,c.strand),kv(L.sub,c.sub_strand),kv(L.dur,dur+' '+L.min),[S(L.slo)],kv(L.sloq,c.slos,1),[S(L.exp)],kv(L.expq,c.learning_experiences,1),[S(L.kiq)],kv(L.kiqq,c.key_inquiry_questions,1),kv(L.comp,K.cc.join('\n'),1),kv(L.val,K.val.join('\n'),1),kv('PCIs',K.pci.join('\n'),1),kv('Organisation of learning',K.org),[S(L.res)],kv(L.resl,c.resources),kv(L.ass,c.assessment_methods)].filter(Boolean)};
 const t2={cols:[16,42,42],rows:[[S(L.proc,3)],[H(L.stage),H(L.ta),H(L.la)],[st(L.intro,intro),{t:c.intro_teacher,bul:1},{t:c.intro_learner,bul:1}],[st(L.dev,dev),{t:c.dev_teacher,bul:1},{t:c.dev_learner,bul:1}],[H('Links in the lesson'),{t:K.all.join('\n'),span:2}],[st(L.concl,concl),{t:c.concl_teacher,bul:1},{t:c.concl_learner,bul:1}],[H(L.ext),{t:c.extended_activity,span:2}]]};
 return done(hdr,[t1,t2,refl]);
}
function recordModel(d,cls,sub,p={}){
 const tr=d.track||{};let lastWeek=null,inWeek=0;const rows=[[ 'No.','Day','Date','Wk','Ls','Strand','Sub-strand / Topic','Specific learning outcome','Resources','Remarks'].map(H)];
 d.rows.forEach((r,i)=>{const wk=r.week_no||0;if(wk!==lastWeek){if(wk)rows.push([S('WEEK '+wk,10)]);lastWeek=wk;inWeek=0}inWeek++;const dt=parse(r.date);
  rows.push([{t:String(i+1)},{t:dt.toLocaleDateString('en-GB',{weekday:'short'})},{t:pad(dt.getDate())+'/'+pad(dt.getMonth()+1)+'/'+dt.getFullYear()},{t:wk?String(wk):''},{t:String(wk?inWeek:r.lesson_no)},{t:r.strand},{t:r.sub_strand},{t:r.slo},{t:r.resources},{t:r.remark}])});
 if(!d.rows.length)rows.push([{t:'No lessons yet.',span:10}]);
 return {title:'DAILY RECORDS OF WORK',landscape:true,compact:true,header:[...head(p),root.PGSD.classLine(cls,sub,tr.term,p.academic_year),root.PGSD.teacherLine(p,tr.learners)],tables:[{cols:[4,5,8,4,4,11,16,24,12,12],rows}],note:'Entries come from the lesson plans. Confirm in the Remarks column what was actually taught.',file:`Records of work ${cls} ${sub}`,...brand(p)};
}

// ---- ink saver: black and white, no coloured shading (the teacher can switch it off)
function inkOne(m){if(!m||m.mono)return m;return {...m,mono:true,tables:(m.tables||[]).map(t=>({...t,rows:t.rows.map(r=>r.map(c=>c&&c.fill?{...c,fill:undefined}:c))}))}}
const applyInk=m=>{if(!(root.PGSD&&root.PGSD.inkOn()))return m;return Array.isArray(m)?m.map(inkOne):inkOne(m)};
// ---- renderers
function cellHtml(c){
 const ls=String(c.t??'').split('\n').map(x=>x.replace(/^\s*[•\-*]\s*/,'').trim()).filter(Boolean);
 const inner=c.bul&&ls.length>1?'<ul>'+ls.map(x=>`<li>${esc(x)}</li>`).join('')+'</ul>':ls.map(esc).join('<br>');
 const st=c.fill?` style="background:#${c.fill}"`:'';
 return `<td${c.span>1?` colspan="${c.span}"`:''}${st}>${c.b?`<b>${inner}</b>`:inner}</td>`;
}
function toHtml(m){
 return `<div class="ql${m.compact?' ql-compact':''}${m.mono?' ql-mono':''}"><div class="ql-head">${m.logo?`<img class="ql-logo" alt="" src="${m.logo}">`:''}<b>${esc(m.header[0])}</b>${m.header.slice(1).map(h=>`<div>${esc(h)}</div>`).join('')}</div><h3>${esc(m.title)}</h3>`+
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
 m=applyInk(m);curModel=m;curMeta=meta||null;$m('#previewContent').innerHTML=Array.isArray(m)?m.map(toHtml).join(''):toHtml(m);
 const first=Array.isArray(m)?m[0]:m;$m('#modalTitle').textContent=first.title||'Preview';
 $m('#previewModal').classList.remove('hidden');
}
async function exportDoc(model,ext,meta){
 try{const r=await PGF.save(model,ext);const first=Array.isArray(model)?model[0]:model;
  toast(r.where==='folder'?'Saved in '+r.folder+': '+r.name:'Saved to your Downloads folder: '+r.name);
  if(meta&&meta.kind!=='sample')PGH.log({...meta,format:ext,file:r.name}).catch(()=>{});return r}
 catch(e){if(e&&e.name==='AbortError')return null;toast(e.message||'Could not create the file');return null}
}
async function shareDoc(model,ext,meta){
 try{const r=await PGF.share(model,ext);if(r.shared&&meta&&meta.kind!=='sample')PGH.log({...meta,format:ext,file:r.name}).catch(()=>{});if(r.downloaded)toast('Sharing is not available here, so the file was saved to Downloads.');return r}catch(e){toast(e.message||'Could not share')}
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
root.PGR={currentModel:()=>curModel,cbcFill,LPF,lpFormat,setLpFormat,applyInk,brand,loadSettings,showModal,exportDoc,shareDoc,docxXml,esc,pad,fmt,parse,longDate,lessonModel,recordModel,toHtml,isTeaching,nextTeaching,weekDays,addPage,settings:null,LAB};
})();
