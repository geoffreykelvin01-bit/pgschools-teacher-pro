/* Reads a photo of a timetable on the phone (no upload). The reading tool loads only when it is first needed. */
(()=>{
const loadScript=src=>new Promise((res,rej)=>{if(window.Tesseract)return res();const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('Could not load the picture reader. Check your internet connection and try again.'));document.head.appendChild(s)});
async function prep(file){const url=URL.createObjectURL(file);
 const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error('That picture could not be opened. Use a JPG or PNG photo.'));i.src=url});URL.revokeObjectURL(url);
 const k=Math.min(3,2600/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
 const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
 const im=x.getImageData(0,0,c.width,c.height),d=im.data,hist=new Uint32Array(256);
 for(let i=0;i<d.length;i+=4){const g=Math.round(.299*d[i]+.587*d[i+1]+.114*d[i+2]);d[i]=d[i+1]=d[i+2]=g;hist[g]++}
 const tot=c.width*c.height;let lo=0,hi=255,acc=0;for(let g=0;g<256;g++){acc+=hist[g];if(acc>tot*.02){lo=g;break}}acc=0;for(let g=255;g>=0;g--){acc+=hist[g];if(acc>tot*.25){hi=g;break}}
 const span=Math.max(40,hi-lo);for(let i=0;i<d.length;i+=4){const v=Math.max(0,Math.min(255,Math.round((d[i]-lo)*255/span)));d[i]=d[i+1]=d[i+2]=v}
 const W=c.width,Hh=c.height,thr=128,dark=new Uint8Array(W*Hh);for(let i=0;i<W*Hh;i++)dark[i]=d[i*4]<thr?1:0;
 const runH=Math.max(40,Math.round(W*.035)),runV=Math.max(40,Math.round(Hh*.035));
 for(let y=0;y<Hh;y++){let s=-1;for(let xx=0;xx<=W;xx++){const on=xx<W&&dark[y*W+xx];if(on&&s<0)s=xx;if(!on&&s>=0){if(xx-s>=runH)for(let k=s;k<xx;k++)dark[y*W+k]=2;s=-1}}}
 for(let xx=0;xx<W;xx++){let s=-1;for(let y=0;y<=Hh;y++){const on=y<Hh&&dark[y*W+xx];if(on&&s<0)s=y;if(!on&&s>=0){if(y-s>=runV)for(let k=s;k<y;k++)dark[k*W+xx]=2;s=-1}}}
 for(let i=0;i<W*Hh;i++){const v=dark[i]===1?0:255;d[i*4]=d[i*4+1]=d[i*4+2]=v;d[i*4+3]=255}
 x.putImageData(im,0,0);return c}
const linesOf=data=>{if(data.lines&&data.lines.length)return data.lines;const o=[];(data.blocks||[]).forEach(b=>(b.paragraphs||[]).forEach(p=>(p.lines||[]).forEach(l=>o.push(l))));return o};
async function read(file,onProgress,psm){
 await loadScript('/vendor/ocr/tesseract.min.js');const c=await prep(file);
 const w=await Tesseract.createWorker('eng',1,{workerPath:'/vendor/ocr/worker.min.js',corePath:'/vendor/ocr',langPath:'/vendor/ocr/lang',logger:m=>{if(m.status==='recognizing text'&&onProgress)onProgress(m.progress)}});
 try{await w.setParameters({tessedit_pageseg_mode:String(psm||'12'),preserve_interword_spaces:'1'});const {data}=await w.recognize(c),H=c.height,items=[];
  linesOf(data).forEach(l=>{const yc=H-(l.bbox.y0+l.bbox.y1)/2;(l.words||[]).forEach(wd=>{const s=String(wd.text||'').trim();if(!s||wd.confidence<25)return;items.push({s,x:wd.bbox.x0,y:yc,w:wd.bbox.x1-wd.bbox.x0,fs:9})})});
  return [{h:H,items}]}finally{await w.terminate()}}
window.PGOCR={read};
})();
