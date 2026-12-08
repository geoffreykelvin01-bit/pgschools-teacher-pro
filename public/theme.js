/* Light / dark theme. Loaded in <head> so the right theme is set before the page paints. */
(function(){
 var KEY='pgtp-theme',root=document.documentElement,mq=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)');
 function stored(){try{return localStorage.getItem(KEY)}catch(e){return null}}
 function current(){var s=stored();return s==='dark'||s==='light'?s:(mq&&mq.matches?'dark':'light')}
 function apply(t){
  root.setAttribute('data-theme',t);
  var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',t==='dark'?'#09111f':'#082d68');
  document.querySelectorAll('[data-theme-toggle]').forEach(function(b){b.textContent=t==='dark'?'☀':'☾';b.setAttribute('aria-label',t==='dark'?'Switch to light mode':'Switch to dark mode');b.title=t==='dark'?'Switch to light mode':'Switch to dark mode'});
 }
 apply(current());
 window.PGTheme={get:current,set:function(t){try{localStorage.setItem(KEY,t)}catch(e){}apply(t)},toggle:function(){this.set(current()==='dark'?'light':'dark')}};
 document.addEventListener('DOMContentLoaded',function(){
  apply(current());
  document.querySelectorAll('[data-theme-toggle]').forEach(function(b){b.addEventListener('click',function(){PGTheme.toggle()})});
 });
 if(mq){var f=function(){if(!stored())apply(current())};mq.addEventListener?mq.addEventListener('change',f):mq.addListener&&mq.addListener(f)}
})();
