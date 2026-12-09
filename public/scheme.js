(()=>{
const root=typeof window!=='undefined'?window:globalThis;
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const norm=s=>String(s||'').toUpperCase().replace(/[^A-Z]/g,'');
function fieldOf(h){const n=norm(h);if(!n)return '';
 if(/OUTCOME|MATOKEO|OBJECTIVE|MALENGO/.test(n))return 'slo';
 if(/INQ|DADISI|DADASI|MASWALI|QUESTION/.test(n))return 'kiq';
 if(/EXPERIENCE|SHUGHULI|ACTIVIT/.test(n))return 'exp';
 if(/RESOURCE|VIFAA|NYENZO|REFERENCE|MARUDIO|TEACHINGAID|LEARNINGAID|^TLAIDS?$|TLMATERIAL|TLRESOURCE|TLMATERIALS/.test(n))return 'res';
 if(/ASSESS|TATHMINI|EVALUATION|TATHMINI/.test(n))return 'ass';
 if(/REFL|MAONI|REMARK|MAELEZO/.test(n))return 'refl';
 if(/SUBSTRAND|SSTRAND|MADANDOGO|SUBSTR|SUBTOPIC|SUBMADA/.test(n))return 'sub';
 if(/STRAND|THEME|MADA|TOPIC|MADA/.test(n))return 'strand';
 if(/^(WEEK|WK|WEK|WIKI)$/.test(n))return 'week';
 if(/^(LESSON|LSN|LS|FUNZO|KIPINDI)$/.test(n))return 'lesson';
 return '';
}
const cellText=tc=>{const ps=[...tc.getElementsByTagNameNS(W,'p')].map(p=>{let t='';for(const n of p.getElementsByTagNameNS(W,'*')){if(n.localName==='t')t+=n.textContent;else if(n.localName==='tab')t+=' ';else if(n.localName==='br')t+='\n'}return t.replace(/[ \t\u00a0]+/g,' ').split('\n').map(x=>x.trim()).filter(Boolean).join('\n')}).filter(Boolean);return ps.join('\n')};
function grid(tr){
 const cells=[];let col=0;const trPr=[...tr.children].find(c=>c.localName==='trPr');
 if(trPr){const gb=[...trPr.children].find(c=>c.localName==='gridBefore');if(gb)col+=parseInt(gb.getAttributeNS(W,'val')||gb.getAttribute('w:val')||'0')||0}
 for(const tc of [...tr.children].filter(c=>c.localName==='tc')){
  const pr=[...tc.children].find(c=>c.localName==='tcPr');let span=1,vm=null;
  if(pr)for(const x of pr.children){if(x.localName==='gridSpan')span=parseInt(x.getAttributeNS(W,'val')||x.getAttribute('w:val')||'1')||1;if(x.localName==='vMerge')vm=x.getAttributeNS(W,'val')||x.getAttribute('w:val')||'continue'}
  cells.push({col,span,vm,text:cellText(tc)});col+=span;
 }
 return cells;
}
const num=t=>{const m=String(t||'').match(/\d+/);return m?parseInt(m[0]):0};
function parseXml(xml,relaxed){
 const doc=new DOMParser().parseFromString(xml,'application/xml');
 const body=doc.getElementsByTagNameNS(W,'body')[0];if(!body)return {rows:[],meta:{},head:''};
 const flat=[];const walk=n=>{for(const c of n.children){if(c.localName==='sdt'){const sc=[...c.children].find(x=>x.localName==='sdtContent');if(sc)walk(sc)}else flat.push(c)}};walk(body);
 const tables=flat.filter(c=>c.localName==='tbl');
 const meta={};let colField=null,width=0;const rows=[];let carry={week:0,strand:'',sub:''};
 let head='';{const ptx=p=>{let t='';for(const n of p.getElementsByTagNameNS(W,'*')){if(n.localName==='t')t+=n.textContent;else if(n.localName==='tab')t+=' '}return t.replace(/\s+/g,' ').trim()};
  for(const node of flat){if(head.length>1800)break;
   if(node.localName==='p'){const t=ptx(node);if(t)head+=t+'\n'}
   else if(node.localName==='tbl'){const trs0=[...node.children].filter(c=>c.localName==='tr');let isS=false;
    for(let i=0;i<Math.min(trs0.length,4)&&!isS;i++){const fs=new Set(grid(trs0[i]).map(c=>fieldOf(c.text)).filter(Boolean));if(fs.size>=4&&(fs.has('slo')||fs.has('sub')||fs.has('exp')))isS=true}
    if(isS)break;for(const tr of trs0.slice(0,6)){const t=grid(tr).map(c=>c.text.replace(/\s+/g,' ')).filter(Boolean).join(' | ');if(t)head+=t+'\n'}}}}
 const widthOf=g=>g.length?g[g.length-1].col+g[g.length-1].span:0;
 for(const tbl of tables){
  const trs=[...tbl.children].filter(c=>c.localName==='tr');if(!trs.length)continue;
  const first=grid(trs[0]);
  if(first.some(c=>/^(LEARNINGAREA|SUBJECT)$/.test(norm(c.text)))&&trs[1]){const vals=grid(trs[1]);first.forEach((h,i)=>{const k=norm(h.text),v=vals[i]&&vals[i].text;if(k==='GRADEPP'||k==='GRADE'||k==='CLASS'||k==='FORM'||k==='STANDARD'||k==='STD')meta.grade=(k==='FORM'&&/^\d$/.test(v||''))?'Form '+v:((k==='STANDARD'||k==='STD')&&/^\d$/.test(v||''))?'Standard '+v:v;if(k==='LEARNINGAREA'||k==='SUBJECT')meta.subject=v;if(k==='TERM')meta.term=v;if(k==='YEAR')meta.year=v})}
  let hi=-2;
  for(let i=0;i<Math.min(trs.length,relaxed?8:4);i++){const cs=grid(trs[i]);const fs=cs.map(c=>fieldOf(c.text));const distinct=new Set(fs.filter(Boolean));if(distinct.size>=(relaxed?3:4)&&(distinct.has('slo')||distinct.has('sub')||distinct.has('exp')||(relaxed&&(distinct.has('strand')||distinct.has('kiq'))))){hi=i;colField={};width=widthOf(cs);cs.forEach((c,k)=>{const f=fs[k];if(f)for(let j=0;j<c.span;j++)colField[c.col+j]=f});break}
   if(relaxed&&trs[i+1]){ // a header split over two rows: join the labels that sit in the same columns
    const c2=grid(trs[i+1]),m={};[...cs,...c2].forEach(c=>{const f=fieldOf(c.text);if(f)for(let j=0;j<c.span;j++)m[c.col+j]=m[c.col+j]||f});
    const d2=new Set(Object.values(m));if(d2.size>=3&&(d2.has('slo')||d2.has('sub')||d2.has('exp')||d2.has('strand'))&&!(distinct.size>=3)){hi=i+1;colField=m;width=widthOf(cs);break}}}
  if(hi===-2){if(colField&&widthOf(first)===width)hi=-1;else continue}
  for(let i=hi+1;i<trs.length;i++){
   const cs=grid(trs[i]);if(!cs.some(c=>c.text))continue;
   const rec={};let hdrHits=0;
   for(const c of cs){const f=colField[c.col];if(!f)continue;if(fieldOf(c.text)===f&&c.text.length<30)hdrHits++;if(c.vm==='continue')continue;if(!rec[f])rec[f]=c.text}
   if(hdrHits>=3)continue;
   const slo=rec.slo||'',exp=rec.exp||'';
   if(!slo&&!exp&&!(relaxed&&(rec.sub||rec.strand)&&(rec.week||rec.lesson||rec.kiq)))continue;
   const wk=num(rec.week);if(wk)carry.week=wk;
   if(rec.strand)carry.strand=rec.strand.split('\n').join(' ');
   if(rec.sub)carry.sub=rec.sub.split('\n').map(x=>x.replace(/^\(|\)$/g,'').trim()).filter(Boolean).join(' – ');
   let ls=num(rec.lesson);if(!ls){ls=(rows.length&&rows.at(-1).week===carry.week)?rows.at(-1).lesson+1:1}
   rows.push({week:carry.week||(rows.length?rows.at(-1).week:1),lesson:ls,strand:carry.strand,sub_strand:carry.sub,slo,kiq:rec.kiq||'',exp,res:rec.res||'',ass:rec.ass||''});
  }
 }
 return {rows,meta,head};
}
async function parseDocx(file){return parseXml(await PGR.docxXml(file))}

// ---------- rules engine ----------
const SW=/kiswahili|kiswahili|lugha ya ishara/i;
const lines=t=>String(t||'').split('\n').map(x=>x.replace(/^\s*(?:[•●▪◦\-*–]|\(?\d+[.)]|\(?[a-z][.)])\s+/i,'').trim()).filter(Boolean);
const PREFIX=/^by the end of (the|this) (lesson|sub[\s-]?strand|topic|week)s?,?\s*(the )?(learner|learners|pupil|pupils)\s*(should|will|shall|is|are)?\s*(be able to|able to)?\s*:?\s*/i;
const SWPREFIX=/^mwishoni mwa (somo|kipindi)[^:]*:?\s*/i;
function sloLines(t){const out=[];for(const l of lines(t)){const x=l.replace(PREFIX,'').replace(SWPREFIX,'').trim();if(x&&x.length>2)out.push(x)}return out}
const bl=a=>a.map(x=>'• '+x).join('\n');
const uniq=a=>[...new Set(a)];
const short=(s,n=150)=>s.length>n?s.slice(0,n-1).replace(/\s+\S*$/,'')+'…':s;
function lessonFromRow(r,ctx={}){
 const sw=ctx.language==='sw'||(!ctx.language&&SW.test(ctx.subject||''));
 const slos=sloLines(r.slo),exp=lines(r.exp).filter(x=>!(/:\s*$/.test(x)&&x.length<110)),kiq=lines(r.kiq),res=uniq(lines(r.res)),ass=uniq(lines(r.ass).join('; ').split(/;\s*/).map(x=>x.trim()).filter(Boolean));
 const sub=(r.sub_strand||'').replace(/\s*\n\s*/,' ').trim()||(r.strand||'');
 const book=/book|kitabu|textbook/i.test(res.join(' '));
 const T=sw?{
  it:[ 'Kupitia somo lililopita.',`Kutambulisha mada ya ${sub} kwa mfano wa maisha halisi.`,kiq[0]?`Kuuliza swali dadisi: ${kiq[0]}`:'Kuuliza swali dadisi.'],
  il:['Kujibu maswali na kushiriki maarifa ya awali.','Kuhusisha mada na maisha ya kila siku.'],
  dt:[`Kuwaongoza wanafunzi katika somo la ${sub}.`],dl:['Kushiriki katika shughuli za kujifunza kwa jozi/vikundi.','Kutumia vifaa vya kujifunzia.',book?'Kukamilisha kazi katika kitabu cha mwanafunzi.':'Kukamilisha kazi walizopewa.'],
  fac:'Kuwezesha shughuli za kujifunza zilizoorodheshwa hapo juu.',par:'Kushiriki katika shughuli za kujifunza zilizoorodheshwa hapo juu.',sup:'Kutumia vifaa vya kufundishia na kuzunguka kusaidia vikundi.',
  ct:['Kufupisha mambo muhimu ya somo.',`Kutathmini kwa ufupi${ass[0]?' ('+ass[0]+')':''}.`,'Kutoa kazi ya nyumbani.'],cl:['Kujibu maswali ya tathmini.','Kuandika kazi ya nyumbani.','Kuuliza maswali ya ufafanuzi.'],ext:`Kurudia mada ya ${sub} na kufanya mazoezi kama kazi ya nyumbani.`
 }:{
  it:['Review the previous lesson.',`Introduce ${sub} using a real-life scenario.`,kiq[0]?`Ask the key inquiry question: ${kiq[0]}`:'Ask the key inquiry question(s).'],
  il:['Respond to questions and share prior knowledge.','Connect the topic to real-life experience.'],
  dt:[`Guide learners through the lesson on ${sub}.`],dl:['Take part in the learning activities in pairs or groups.','Use the learning resources.',book?"Complete the tasks in the learner's book.":'Complete the tasks given.'],
  fac:'Facilitate the learning experiences listed above.',par:'Take part in the learning experiences listed above.',sup:'Use the learning resources and move around to support groups.',
  ct:['Summarise the key learning points.',`Administer a brief assessment${ass[0]?' ('+ass[0]+')':''}.`,'Give a home assignment.'],cl:['Answer assessment questions.','Write the home assignment.','Ask clarifying questions.'],ext:`Revise ${sub} and attempt the practice questions given as a home assignment.`
 };
 return {
  strand:r.strand||'',sub_strand:sub,
  slos:bl(slos.length?slos:[sub]),
  learning_experiences:bl(exp.slice(0,6)),
  key_inquiry_questions:bl(kiq.slice(0,3)),
  core_competencies:'',values:'',
  resources:res.join('; '),assessment_methods:ass.join('; '),
  intro_teacher:bl(T.it),intro_learner:bl(T.il),
  dev_teacher:bl([...T.dt,T.fac,T.sup]),
  dev_learner:bl([T.par,...T.dl]),
  concl_teacher:bl(T.ct),concl_learner:bl(T.cl),extended_activity:T.ext
 };
}
// ---------- dates ----------
const pad=n=>String(n).padStart(2,'0');
const fmt=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>new Date(s+'T12:00:00');
function mondayOf(s){const d=parse(s),w=d.getDay()||7;d.setDate(d.getDate()-(w-1));return d}
function assignDates(rows,o){
 const cal=o.calendar||{},start=o.term_start||cal.term_start;if(!start)throw new Error('Set the term opening date first (Term & timetable, or Class settings).');
 const tt=new Set(o.weekdays||[]);const valid=d=>PGR.isTeaching(fmt(d),{...cal,term_end:''})&&(!tt.size||tt.has(d.getDay()));
 const out=[];let last=null;const m0=mondayOf(start);
 for(const r of rows){
  const d=new Date(m0);d.setDate(d.getDate()+((r.week||1)-1)*7);
  let k=Math.max(1,r.lesson||1),guard=0;
  // k-th valid day counting from the Monday of that week
  const c=new Date(d);let found=0;while(guard++<400){if(valid(c)&&++found===k)break;c.setDate(c.getDate()+1)}
  let cand=c;
  if(last&&fmt(cand)<=fmt(last)){cand=new Date(last);do{cand.setDate(cand.getDate()+1)}while(!valid(cand))}
  out.push({...r,date:fmt(cand),after_term:!!(cal.term_end&&fmt(cand)>cal.term_end)});last=cand;
 }
 return out;
}
function buildTerm(rows,ctx){
 const dated=assignDates(rows,ctx);
 return dated.map((r,i)=>({date:r.date,lesson_no:i+1,week_no:r.week,after_term:r.after_term,content:lessonFromRow(r,ctx)}));
}
const rowsToText=rows=>rows.map(r=>`Week ${r.week} Lesson ${r.lesson} | ${r.strand} | ${r.sub_strand} | ${lines(r.slo).join('; ')} | ${lines(r.res).join('; ')}`.replace(/\s+/g,' ')).join('\n');
root.PGS={parseXml,parseDocx,lessonFromRow,assignDates,buildTerm,rowsToText,fieldOf,sloLines};
})();
