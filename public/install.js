/* Download the app: one tap on Android and desktop Chrome/Edge, step-by-step help on iPhone and other browsers. */
(()=>{
const $=s=>document.querySelector(s);
let deferred=null;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e});
window.addEventListener('appinstalled',()=>{deferred=null;paint();if(window.toast)toast('Teacher Pro is installed. Open it from your home screen.')});

let modal=null;
function help(){
 if(!modal){modal=document.createElement('div');modal.className='modal hidden';modal.id='installModal';
  modal.innerHTML='<div class="modal-card lp-card" style="max-width:520px"><div class="modal-head"><b>Download Teacher Pro</b><button type="button" class="icon-btn" aria-label="Close">✕</button></div><div class="ins-body"></div></div>';
  document.body.appendChild(modal);modal.querySelector('.icon-btn').onclick=()=>modal.classList.add('hidden');modal.addEventListener('click',e=>{if(e.target===modal)modal.classList.add('hidden')})}
 modal.querySelector('.ins-body').innerHTML=ios
  ?'<p>On an iPhone or iPad, open this page in <b>Safari</b>, then:</p><ol class="ins-ol"><li>Tap the <b>Share</b> button (the square with an arrow).</li><li>Scroll down and tap <b>Add to Home Screen</b>.</li><li>Tap <b>Add</b>. Teacher Pro now opens from your home screen like any other app.</li></ol>'
  :'<p>If the Install button did not appear, use your browser menu:</p><ol class="ins-ol"><li>Open the page in <b>Chrome</b> (or Edge).</li><li>Tap the menu <b>⋮</b> at the top right.</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>, then <b>Install</b>.</li></ol><p class="muted">On a computer, look for the install icon at the right end of the address bar.</p>';
 modal.classList.remove('hidden')}

async function install(){
 if(deferred){const d=deferred;deferred=null;d.prompt();try{await d.userChoice}catch{}paint();return}
 help()}

function mk(cls){const b=document.createElement('button');b.type='button';b.dataset.install='1';b.className=cls;b.textContent='⬇ Download the app';b.onclick=install;return b}
function inject(){
 if(standalone())return;
 const add=(host,cls,where)=>{if(!host||host.querySelector('[data-install]'))return;const b=mk(cls);where==='first'?host.prepend(b):host.append(b)};
 add($('#landingView .lv-hero .lv-actions'),'lv-ghost');
 add($('#landingView .lv-final .lv-actions'),'lv-ghost');
 const bottom=$('.sidebar-bottom');if(bottom&&!bottom.querySelector('[data-install]')){const b=mk('nav');b.innerHTML='⬇ <span>Download the app</span>';b.onclick=install;b.dataset.install='1';bottom.insertBefore(b,$('#logoutBtn'))}
}
function paint(){document.querySelectorAll('[data-install]').forEach(b=>{b.classList.toggle('hidden',standalone())})}
document.addEventListener('DOMContentLoaded',()=>setTimeout(inject,0));
if(document.readyState!=='loading')inject();
const _a=window.showAuth,_b=window.showApp;
window.showAuth=function(){const r=_a.apply(this,arguments);inject();return r};
window.showApp=function(){const r=_b.apply(this,arguments);inject();return r};
})();
