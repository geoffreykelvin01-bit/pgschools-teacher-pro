/* Shared by the teacher app and the administrator portal:
   - builds a "scheme of work" document model from library rows (so it can be saved as PDF or Word)
   - builds the teacher administrative-details line (name, TSC number, roll) used on every document
   - the ink-saver setting (black and white, no coloured shading) */
(()=>{
const root=typeof window!=='undefined'?window:globalThis;
const ln=t=>String(t||'').split('\n').map(x=>x.replace(/^\s*[•\-*]\s*/,'').trim()).filter(Boolean);
const INK='pgtp-ink';
const inkOn=()=>{try{return localStorage.getItem(INK)!=='0'}catch{return true}};
const setInk=on=>{try{localStorage.setItem(INK,on?'1':'0')}catch{}};
/* "Teacher: Jane Doe | TSC No.: 123456 | No. of learners: 40" */
function teacherLine(p,learners,lang){
 p=p||{};const sw=lang==='sw',parts=[(sw?'Mwalimu: ':'Teacher: ')+(p.full_name||'-')];
 if(p.tsc_number)parts.push((sw?'Namba ya TSC: ':'TSC No.: ')+p.tsc_number);
 if(learners)parts.push((sw?'Idadi ya wanafunzi: ':'No. of learners: ')+learners);
 return parts.join(' | ');
}
/* "Grade 7 | Mathematics | Term 1 | Year: 2027" */
function classLine(c,s,term,year){return [c,s,term,year?'Year: '+year:''].filter(Boolean).join(' | ')}
function schemeModel(rows,o){
 o=o||{};const p=o.p||{},H=t=>({t,b:true,fill:'F1F5FA'}),S=root.PGS;
 const sl=r=>(S&&S.sloLines?S.sloLines(r.slo):ln(r.slo))||[];
 const body=[['Wk','Ls','Strand','Sub-strand / topic','Specific learning outcomes','Learning experiences','Key inquiry questions','Resources','Assessment','Remarks'].map(H)];
 (rows||[]).forEach(r=>body.push([{t:String(r.week||'')},{t:String(r.lesson||'')},{t:ln(r.strand).join(' ')},{t:ln(r.sub_strand).join(' ')},{t:sl(r).join('\n'),bul:1},{t:ln(r.exp).join('\n'),bul:1},{t:ln(r.kiq).join('\n'),bul:1},{t:ln(r.res).join('\n'),bul:1},{t:ln(r.ass).join('\n'),bul:1},{t:''}]));
 const blank=o.blank;
 const header=[(p.school_name||(blank?'School: ______________________________':'SCHOOL NAME')).toUpperCase(),classLine(o.c,o.s,o.term,p.academic_year||o.year)];
 header.push(blank?'Teacher: ______________________  TSC No.: ____________  No. of learners: ______':teacherLine(p,o.learners));
 return {title:'SCHEME OF WORK',landscape:true,compact:true,header,tables:[{cols:[3.5,3.5,9,12,19,20,12,10,8,6],rows:body}],file:o.file||`Scheme of work ${o.c||''} ${o.s||''}${o.term?' '+o.term:''}`.replace(/\s+/g,' ').trim(),...(o.extra||{})};
}
root.PGSD={schemeModel,teacherLine,classLine,inkOn,setInk,ln};
})();
