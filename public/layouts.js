/* Lesson plan layout previews: a real sample lesson drawn in each layout, a picker with pictures and short details,
   and the sample data used by the demo on the start page. */
(()=>{
const R=window.PGR,esc=R.esc;
const SAMPLE_P={school_name:'Sample Junior School',full_name:'Mr. Sample Teacher',tsc_number:'123456',academic_year:'2027'};
const SAMPLE_L={lesson_no:1,week_no:1,date:'2027-01-04',duration:40,class_name:'Grade 7',subject:'Mathematics',term:'Term 1',learners:16,language:'en',content:{
 strand:'Numbers',sub_strand:'Whole numbers: place value',
 slos:'Identify the place value of digits on a place value chart\nUse the place value chart to show the value of different digits\nAppreciate the place value chart in showing the value of whole numbers',
 key_inquiry_questions:'What is the place value of the digit 1 in each number?',
 resources:"Place value chart; number cards; Mentor Mathematics Learner's Book Grade 7 pp. 1-3",
 intro_teacher:'Review the previous lesson on counting\nIntroduce place value using amounts of money\nAsk the key inquiry question',
 intro_learner:'Recall what they learnt earlier\nShare what they already know about place value',
 dev_teacher:"Guide learners to read numbers on the place value chart\nDemonstrate the value of each digit using number cards\nMove around to support pairs and groups\nGive tasks from the learner's book",
 dev_learner:"Read numbers and name the place of each digit\nBuild numbers with number cards in pairs\nPlace digits on the chart in groups and state their values\nComplete the tasks in the learner's book",
 concl_teacher:'Summarise the key learning points\nGive a short class activity and a home assignment',
 concl_learner:'State what they have learnt\nAnswer the class activity questions\nWrite down the home assignment',
 extended_activity:'Revise place value and attempt the practice questions given as a home assignment.',
 assessment_methods:'Class activities; oral questions; home assignment'}};
const SAMPLE_RECORD={track:{term:'Term 1',learners:16},rows:[
 {date:'2027-01-04',week_no:1,lesson_no:1,strand:'Numbers',sub_strand:'Place value',slo:'Identify the place value of digits',resources:"Place value chart; Learner's Book pp. 1-3",remark:'Lesson taught as planned. Two learners need more practice.'},
 {date:'2027-01-06',week_no:1,lesson_no:2,strand:'Numbers',sub_strand:'Total value',slo:'Work out the total value of digits',resources:'Number cards; Learner\'s Book pp. 4-5',remark:''},
 {date:'2027-01-08',week_no:1,lesson_no:3,strand:'Numbers',sub_strand:'Reading and writing numbers',slo:'Read and write numbers in words',resources:'Number chart',remark:''},
 {date:'2027-01-11',week_no:2,lesson_no:4,strand:'Numbers',sub_strand:'Comparing numbers',slo:'Compare and order whole numbers',resources:'Number cards',remark:''}]};
const model=fmt=>R.lessonModel(SAMPLE_L,SAMPLE_P,fmt);
const info=k=>R.LPF.find(x=>x[0]===k)||R.LPF[0];
const SCALE_W=720;

/* a small picture of a layout: the real sample lesson, shrunk */
function thumb(fmt,h){
 const d=document.createElement('div');d.className='lp-thumb';d.style.height=(h||250)+'px';
 d.innerHTML='<div class="lp-in" style="width:'+SCALE_W+'px">'+R.toHtml(R.applyInk(model(fmt)))+'</div>';
 return d}
function fitThumbs(root){
 (root||document).querySelectorAll('.lp-thumb').forEach(t=>{const w=t.clientWidth,i=t.firstElementChild;if(!w||!i)return;const k=w/SCALE_W;i.style.transform='scale('+k+')'})}
window.addEventListener('resize',()=>fitThumbs());

/* a picture that is only drawn when it scrolls near the screen, so the start page stays light on low-end phones */
function lazyThumb(fmt,h){
 const d=document.createElement('div');d.className='lp-thumb';d.style.height=h+'px';
 const fill=()=>{if(d.firstChild)return;d.innerHTML='<div class="lp-in" style="width:'+SCALE_W+'px">'+R.toHtml(R.applyInk(model(fmt)))+'</div>';requestAnimationFrame(()=>fitThumbs(d.parentNode||d))};
 if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();try{fill()}catch(e){}}},{rootMargin:'250px'});io.observe(d)}else fill();
 return d}

/* picker */
let modal=null;
function ensureModal(){
 if(modal)return modal;
 modal=document.createElement('div');modal.id='layoutModal';modal.className='modal hidden';
 modal.innerHTML='<div class="modal-card lp-card"><div class="modal-head"><b>Choose a lesson plan layout</b><button type="button" class="icon-btn" aria-label="Close">✕</button></div><p class="muted">Each picture is a real sample lesson in that layout. Tap <b>Use this layout</b> to choose it. You can change it at any time.</p><div class="lp-grid"></div></div>';
 document.body.appendChild(modal);
 modal.querySelector('.icon-btn').onclick=()=>modal.classList.add('hidden');
 modal.addEventListener('click',e=>{if(e.target===modal)modal.classList.add('hidden')});
 return modal}
function fillGrid(grid,opts){
 grid.innerHTML='';const cur=R.lpFormat();
 for(const [k,n,desc] of R.LPF){
  const a=document.createElement('article');a.className='lp-opt'+(opts.pick&&k===cur?' on':'');
  a.appendChild(lazyThumb(k,opts.h||260));
  const m=document.createElement('div');m.className='lp-meta';
  m.innerHTML='<b>'+esc(n)+(opts.pick&&k===cur?' <span class="lp-inuse">In use</span>':'')+'</b><p>'+esc(desc)+'</p><div class="lp-btns">'+(opts.pick?'<button type="button" class="primary" data-pick>Use this layout</button>':'')+'<button type="button" class="secondary" data-view>View full size</button></div>';
  a.appendChild(m);grid.appendChild(a);
  m.querySelector('[data-view]').onclick=()=>R.showModal(model(k),{kind:'sample'});
  const pk=m.querySelector('[data-pick]');if(pk)pk.onclick=()=>{R.setLpFormat(k);document.dispatchEvent(new Event('pg-layout'));modal.classList.add('hidden');if(window.toast)toast(n+' layout saved')};
 }
 fitThumbs(grid)}
function openPicker(){
 const m=ensureModal();fillGrid(m.querySelector('.lp-grid'),{pick:true});m.classList.remove('hidden');fitThumbs(m);
 requestAnimationFrame(()=>fitThumbs(m))}

/* the current-layout box shown in Settings and on the Lesson plans page */
function control(host){
 if(!host)return;
 const paint=()=>{const k=R.lpFormat(),i=info(k);
  host.innerHTML='<div class="lp-now"><div class="lp-now-pic"></div><div class="lp-now-txt"><span class="muted">Your lesson plan layout</span><b>'+esc(i[1])+'</b><p>'+esc(i[2])+'</p><button type="button" class="secondary">See all layouts and change</button></div></div>';
  host.querySelector('.lp-now-pic').appendChild(thumb(k,150));fitThumbs(host);requestAnimationFrame(()=>fitThumbs(host));
  host.querySelector('button').onclick=openPicker};
 paint();document.addEventListener('pg-layout',paint)}

R.sampleLesson=SAMPLE_L;R.sampleProfile=SAMPLE_P;R.sampleRecord=SAMPLE_RECORD;
R.layoutThumb=thumb;R.fitThumbs=fitThumbs;R.layoutModel=model;R.layoutInfo=info;R.fillLayoutGrid=fillGrid;R.openLayoutPicker=openPicker;R.layoutControl=control;
})();
