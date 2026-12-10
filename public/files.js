/* Saving finished documents to the phone as PDF or Word files, and sharing them (e.g. on WhatsApp).
   A web app cannot write silently to any folder on a phone. Order of preference:
   1) a folder the teacher picked once (desktop Chrome / Edge, some Android versions)
   2) the phone's normal download (goes to the Downloads folder; the file name tells you what it is)
   3) Share sheet (WhatsApp, Drive, Files) when the teacher taps Share. */
(()=>{
const root=window,safe=s=>String(s||'').replace(/[\\/:*?"<>|\r\n]+/g,'-').replace(/\s+/g,' ').trim().slice(0,110)||'document';
const PREF='pgtp-format';
const fmt=()=>{try{return localStorage.getItem(PREF)==='docx'?'docx':'pdf'}catch{return'pdf'}};
const setFmt=f=>{try{localStorage.setItem(PREF,f==='docx'?'docx':'pdf')}catch{}};
const canFolder=()=>typeof window.showDirectoryPicker==='function'&&window.isSecureContext;
async function folder(ask){
 if(!canFolder())return null;
 let h=await PGStore.kvGet('folder');
 if(h){try{let p=await h.queryPermission({mode:'readwrite'});if(p!=='granted'&&ask)p=await h.requestPermission({mode:'readwrite'});if(p==='granted')return h}catch{}}
 return null;
}
async function chooseFolder(){
 if(!canFolder())throw new Error('Your browser cannot save into a chosen folder. Files go to your Downloads folder instead; you can move them from there.');
 const h=await showDirectoryPicker({id:'pgtp',mode:'readwrite'});await PGStore.kvSet('folder',h);return h;
}
async function folderName(){try{const h=await PGStore.kvGet('folder');return h?h.name:''}catch{return''}}
async function clearFolder(){await PGStore.kvDel('folder')}
const mime=e=>e==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
async function make(model,ext){if(window.PGR&&PGR.applyInk)model=PGR.applyInk(model);return ext==='docx'?PGDOCX.build(model):PGPDF.build(model)}
function fileName(model,ext){const m=Array.isArray(model)?model[0]:model;return safe(m.file||m.title||'document')+'.'+ext}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2500)}
/* Save a document. Returns {name, where:'folder'|'downloads', blob} */
async function save(model,ext,sub){
 ext=ext||fmt();const blob=await make(model,ext),name=fileName(model,ext);
 const dir=await folder(true);
 if(dir){try{let d=dir;if(sub)d=await dir.getDirectoryHandle(safe(sub),{create:true});const fh=await d.getFileHandle(name,{create:true}),w=await fh.createWritable();await w.write(blob);await w.close();return {name,blob,where:'folder',folder:dir.name+(sub?'/'+safe(sub):'')}}catch(e){console.warn('folder save failed',e)}}
 download(blob,name);return {name,blob,where:'downloads'};
}
async function share(model,ext){
 ext=ext||fmt();const blob=await make(model,ext),name=fileName(model,ext),f=new File([blob],name,{type:mime(ext)});
 if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:name});return {shared:true,name}}catch(e){if(e&&e.name==='AbortError')return {shared:false,name}}}
 download(blob,name);return {shared:false,name,downloaded:true};
}
root.PGF={fmt,setFmt,canFolder,folder,chooseFolder,folderName,clearFolder,save,share,safe,download};
})();
