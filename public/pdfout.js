/* Builds a real PDF file (no server, no print dialog) from the same "model" used for the on-screen plan and the Word file. */
(()=>{
const root=typeof window!=='undefined'?window:globalThis;
function lines(c){const ls=String(c.t??'').split('\n').map(x=>x.trim()).filter(Boolean);return c.bul&&ls.length>1?ls.map(x=>'• '+x.replace(/^[•\-*]\s*/,'')).join('\n'):ls.join('\n')}
function build(input){
 const {jsPDF}=root.jspdf,models=Array.isArray(input)?input:[input],first=models[0];
 const doc=new jsPDF({orientation:first.landscape?'landscape':'portrait',unit:'mm',format:'a4',compress:true});
 let fam='times';
 const allText=JSON.stringify(models.map(m=>[m.header,m.title,m.note,m.signName,(m.tables||[]).map(t=>t.rows.map(r=>r.map(c=>c&&c.t)))]));
 const needSym=/[^\u0000-\u00FF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026\u20AC\u2122]/.test(allText.replace(/\\u[0-9a-f]{4}/gi,''));
 if(needSym&&root.PGFONT){try{doc.addFileToVFS('dv.ttf',PGFONT.regular);doc.addFont('dv.ttf','DV','normal');doc.addFileToVFS('dvb.ttf',PGFONT.bold);doc.addFont('dvb.ttf','DV','bold');fam='DV'}catch(e){}}
 const M=12,navy=[11,42,91];
 models.forEach((m,mi)=>{
  if(mi>0)doc.addPage('a4',m.landscape?'landscape':'portrait');
  const W=doc.internal.pageSize.getWidth(),usable=W-2*M,orient=m.landscape?'landscape':'portrait';let y=M+4;
  const lh=16,lw=m.logo?Math.min(40,lh*(m.logoAR||1)):0,hw=m.logo?usable-2*(lw+4):usable;
  if(m.logo){try{doc.addImage(m.logo,'PNG',M,M,lw,lh)}catch(e){}}
  (m.header||[]).forEach((h,i)=>{doc.setFont(fam,i===0?'bold':'normal');doc.setFontSize(i===0?14:9.5);doc.setTextColor(...(m.mono?[0,0,0]:(i===0?navy:[40,50,70])));doc.text(String(h),W/2,y,{align:'center',maxWidth:hw});y+=i===0?6.5:4.6});
  y+=1.5;if(m.logo)y=Math.max(y,M+lh+3);doc.setFont(fam,'bold');doc.setFontSize(12.5);doc.setTextColor(0,0,0);doc.text(String(m.title||''),W/2,y,{align:'center',maxWidth:usable});y+=4;
  for(const tb of m.tables||[]){
   const sum=tb.cols.reduce((a,b)=>a+b,0),cs={};tb.cols.forEach((c,i)=>cs[i]={cellWidth:usable*c/sum});
   const body=tb.rows.map(r=>r.map(c=>({content:lines(c)+(c.sig&&m.sign?'\n\n':''),_sig:!!c.sig,colSpan:c.span||1,styles:{...(c.b?{fontStyle:'bold'}:{}),...(c.fill?{fillColor:c.fill.match(/../g).map(x=>parseInt(x,16))}:{})}})));
   doc.autoTable({startY:y,body,columnStyles:cs,tableWidth:usable,margin:{left:M,right:M,top:M,bottom:14},theme:'grid',
    styles:{font:fam,fontSize:m.compact?7.2:8.6,cellPadding:1.5,lineColor:m.mono?[70,70,70]:[143,155,176],lineWidth:.2,textColor:[20,25,40],valign:'top',overflow:'linebreak'},
    didDrawCell:d=>{if(m.sign&&d.section==='body'&&d.cell.raw&&d.cell.raw._sig){const h=Math.min(10,d.cell.height-6),w=Math.min(36,h*(m.signAR||3));try{doc.addImage(m.sign,'PNG',d.cell.x+2,d.cell.y+d.cell.height-h-1.2,w,h)}catch(e){}}},
    rowPageBreak:'avoid'});
   y=doc.lastAutoTable.finalY+4;
  }
  if(m.sign&&!m.signInline){const PH=doc.internal.pageSize.getHeight();let sh=14;const room=PH-14-y-12;
   if(room<8){doc.addPage('a4',orient);y=M+4}else sh=Math.min(14,room);const sw=Math.min(48,sh*(m.signAR||3));
   try{doc.addImage(m.sign,'PNG',M,y,sw,sh)}catch(e){}
   y+=sh+1;doc.setDrawColor(120,130,150);doc.setLineWidth(.2);doc.line(M,y,M+62,y);
   doc.setFont(fam,'normal');doc.setFontSize(8.5);doc.setTextColor(40,50,70);
   doc.text("Teacher's signature"+(m.signName?': '+m.signName:''),M,y+4);doc.text('Date: ____________',M+80,y+4);y+=9}
  if(m.note){doc.setFont(fam,'normal');doc.setFontSize(8);doc.setTextColor(91,107,130);doc.text(doc.splitTextToSize(m.note,usable),M,y+2)}
 });
 const n=doc.getNumberOfPages();
 for(let i=1;i<=n;i++){doc.setPage(i);const W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight();doc.setFont(fam,'normal');doc.setFontSize(7.5);doc.setTextColor(120,130,150);doc.text('Page '+i+' of '+n,W-M,H-6,{align:'right'})}
 return doc.output('blob');
}
root.PGPDF={build};
})();
