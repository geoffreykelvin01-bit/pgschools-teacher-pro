/* Lesson-plan engine on the device: builds plans from a scheme (no AI), or asks the server's AI for a custom lesson, and keeps them in the phone's storage. */
(()=>{
const R=PGR,S=PGS,ST=PGStore,key=ST.tkey;
const P=()=>(typeof profile==='object'&&profile)||{};
const today=()=>R.fmt(new Date());
function weekdaysFor(c,s,st){const set=new Set();for(const d of (st.timetable||[]))if((d.items||[]).some(i=>key(i.class_name,i.subject)===key(c,s)))set.add(d.day);return [...set]}
const langOf=tr=>tr.language||(/kiswahili/i.test(tr.subject)?'sw':'en');
const ctxFor=(tr,st,over={})=>({subject:tr.subject,language:tr.language||'',calendar:st.calendar||{},term_start:over.term_start||tr.term_start||(st.calendar||{}).term_start||'',weekdays:weekdaysFor(tr.class_name,tr.subject,st)});
const blank=(c,s)=>({class_name:c,subject:s,term:'',term_start:'',learners:0,duration:40,language:'',notes:'',scheme_text:'',rows:[],label:''});
async function trackFor(c,s,patch){const t=(await ST.getTrack(c,s))||blank(c,s);if(patch)Object.assign(t,patch);await ST.putTrack(t);return t}
function mk(tr,it,old,src){
 const content={...it.content};if(old&&old.content){if(old.content.remark)content.remark=old.content.remark;if(old.content.reflection)content.reflection=old.content.reflection}
 return {date:it.date,lesson_no:it.lesson_no,week_no:it.week_no,class_name:tr.class_name,subject:tr.subject,term:tr.term||'',duration:tr.duration||40,learners:tr.learners||0,language:langOf(tr),src:src||'scheme',content};
}
/* one dated plan straight from the scheme. Returns the lesson, or null when the class has no scheme yet */
async function ensure(c,s,date){
 const tr=await ST.getTrack(c,s);if(!tr||!tr.rows||!tr.rows.length)return null;
 const old=await ST.getLesson(c,s,date);if(old&&old.src==='ai')return old;
 const st=await R.loadSettings(),it=S.buildTerm(tr.rows,ctxFor(tr,st)).find(x=>x.date===date);
 if(!it)throw new Error('No lesson from your scheme falls on this date (weekend, holiday, or past the end of the scheme).');
 const l=mk(tr,it,old);await ST.putLesson(c,s,l);return l;
}
async function createAll(tr,termStart){
 const st=await R.loadSettings(),items=S.buildTerm(tr.rows,ctxFor(tr,st,{term_start:termStart}));
 const old={};(await ST.lessons(tr.class_name,tr.subject)).forEach(l=>old[l.date]=l);
 const list=items.map(it=>mk(tr,it,old[it.date]));await ST.putMany(tr.class_name,tr.subject,list);return list;
}
function schemeWindow(text,recent,no,max=12000){
 if(text.length<=max)return text;const k=String(recent&&recent[0]&&recent[0].sub_strand||'').trim().toLowerCase();let at=-1;
 if(k.length>3){const i=text.toLowerCase().indexOf(k);if(i>=0)at=Math.max(0,i-1500)}
 if(at<0)at=Math.max(0,Math.min(text.length-max,Math.floor(text.length*Math.min(.95,(no-1)/60))-1500));
 return (at>0?'[earlier rows omitted]\n':'')+text.slice(at,at+max);
}
/* a custom lesson written by the AI (the only thing that uses the server's AI quota) */
async function ai(c,s,date,request,patch){
 const tr=await trackFor(c,s,patch),st=await R.loadSettings(),all=await ST.lessons(c,s),old=all.find(l=>l.date===date);
 const no=old?old.lesson_no:(all.reduce((m,l)=>Math.max(m,l.lesson_no||0),0)+1);
 const prev=all.filter(l=>l.date<date).slice(-3).reverse().map(l=>({lesson:l.lesson_no,date:l.date,asked:l.request||'(continued scheme)',strand:l.content.strand||'',sub_strand:l.content.sub_strand||'',outcomes:String(l.content.slos||'').slice(0,300),remark:l.content.remark||'',reflection:l.content.reflection||null}));
 const ts=tr.term_start||(st.calendar||{}).term_start||'';let week=0;if(ts){const d=Math.floor((Date.parse(date+'T00:00:00Z')-Date.parse(ts+'T00:00:00Z'))/864e5);if(d>=0)week=Math.floor(d/7)+1}
 const text=tr.scheme_text||(tr.rows&&tr.rows.length?S.rowsToText(tr.rows):'');
 const r=await api('/ai/lesson',{method:'POST',body:JSON.stringify({class_name:c,subject:s,date,request,lesson_no:no,week_no:week,settings:{duration:tr.duration,learners:tr.learners,term:tr.term,language:langOf(tr),notes:tr.notes},recent:prev,scheme_text:text?schemeWindow(text,prev,no):''})});
 const content={...r.content};if(old&&old.content){if(old.content.remark)content.remark=old.content.remark;if(old.content.reflection)content.reflection=old.content.reflection}
 const l={date,lesson_no:no,week_no:week,class_name:c,subject:s,term:tr.term||'',duration:tr.duration||40,learners:tr.learners||0,language:langOf(tr),src:'ai',request,content};
 await ST.putLesson(c,s,l);return {lesson:l,remainingToday:r.remainingToday};
}
const recordRows=ls=>ls.map(l=>({lesson_no:l.lesson_no,date:l.date,week_no:l.week_no,strand:l.content.strand||'',sub_strand:l.content.sub_strand||'',slo:String(l.content.slos||'').split('\n')[0].replace(/^\s*[•\-*]\s*/,''),resources:l.content.resources||'',remark:l.content.remark||''}));
async function recordModel(c,s){const tr=(await ST.getTrack(c,s))||{},ls=await ST.lessons(c,s);return R.recordModel({track:{term:tr.term,learners:tr.learners},rows:recordRows(ls)},c,s,P())}
const meta=(kind,tr,count,title)=>({kind,title,class_name:tr.class_name||'',subject:tr.subject||'',term:tr.term||'',count:count||1});
async function openRecord(c,s){const m=await recordModel(c,s),tr=(await ST.getTrack(c,s))||{class_name:c,subject:s};R.showModal(m,meta('record',tr,(await ST.lessons(c,s)).length,'Record of work '+c+' '+s))}
async function planModels(c,s){const ls=await ST.lessons(c,s);const ms=ls.map(l=>R.lessonModel(l,P()));if(ms.length)ms[0].file=`Lesson plans ${c} ${s}`;return ms}
window.PGL={ensure,createAll,ai,trackFor,blank,ctxFor,recordModel,recordRows,openRecord,planModels,meta,langOf,today};
})();
