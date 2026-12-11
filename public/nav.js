/* Back button: step back through screens in the order they were opened, close pop-ups first,
   and only leave the app from the first screen. */
(()=>{
const baseGo=window.go;let cur='home',ready=false,popping=false,loggedIn=false,ignore=0,byBack=false;
const pageNow=()=>{const p=document.querySelector('.page:not(.hidden)');return p?p.id.replace(/^page-/,''):'home'};

window.go=function(p){
 const r=baseGo.apply(this,arguments);
 if(ready&&!popping&&p!==cur)history.pushState({k:'page',p},'');
 cur=p;return r};

const _showApp=window.showApp;
window.showApp=function(){
 const r=_showApp.apply(this,arguments);loggedIn=true;ready=true;cur=pageNow();
 history.replaceState({k:'page',p:cur},'');return r};
const _showAuth=window.showAuth;
window.showAuth=function(){loggedIn=false;ready=false;return _showAuth.apply(this,arguments)};

/* pop-ups: each one that opens adds a history step, so Back closes it instead of leaving the screen */
const open=new Set();
new MutationObserver(list=>{for(const m of list){const el=m.target;if(!(el.classList&&el.classList.contains('modal')))continue;
 const vis=!el.classList.contains('hidden');
 if(vis&&!open.has(el)){open.add(el);history.pushState({k:'ov'},'')}
 else if(!vis&&open.has(el)){open.delete(el);if(!byBack){ignore++;history.back()}}}}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class']});

window.addEventListener('popstate',e=>{
 if(ignore>0){ignore--;return}
 if(window.PGView&&PGView.infoOpen()){PGView.closeInfo();return}
 if(open.size){const el=[...open].pop();byBack=true;el.classList.add('hidden');open.delete(el);byBack=false;return}
 const s=e.state||{};
 if(!loggedIn){
  if(s.k==='v'&&window.PGView){PGView.show(s.v);return}
  history.replaceState({k:'v',v:'landing'},'');if(window.PGView)PGView.show('landing');return}
 if(s.k==='page'){if(s.p!==cur){popping=true;try{baseGo(s.p)}finally{popping=false}cur=s.p}return}
 /* signed in and the history now points at the sign-in screens: keep going back, which leaves the app */
 ignore++;history.back()});
})();
