(()=>{
const root=typeof window!=='undefined'?window:globalThis;
const X=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'');
const T=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=T[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0};
const enc=new TextEncoder();
function zip(files){
 const parts=[],central=[];let off=0;
 for(const [name,str] of files){
  const nb=enc.encode(name),data=enc.encode(str),crc=crc32(data);
  const lh=new DataView(new ArrayBuffer(30));lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(8,0,true);lh.setUint16(10,0,true);lh.setUint16(12,0x21,true);lh.setUint32(14,crc,true);lh.setUint32(18,data.length,true);lh.setUint32(22,data.length,true);lh.setUint16(26,nb.length,true);lh.setUint16(28,0,true);
  parts.push(new Uint8Array(lh.buffer),nb,data);
  const ch=new DataView(new ArrayBuffer(46));ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint16(10,0,true);ch.setUint16(12,0,true);ch.setUint16(14,0x21,true);ch.setUint32(16,crc,true);ch.setUint32(20,data.length,true);ch.setUint32(24,data.length,true);ch.setUint16(28,nb.length,true);ch.setUint32(42,off,true);
  central.push(new Uint8Array(ch.buffer),nb);off+=30+nb.length+data.length;
 }
 const csize=central.reduce((a,b)=>a+b.length,0);
 const end=new DataView(new ArrayBuffer(22));end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,csize,true);end.setUint32(16,off,true);
 return new Blob([...parts,...central,new Uint8Array(end.buffer)],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}
const para=(text,o={})=>`<w:p><w:pPr>${o.center?'<w:jc w:val="center"/>':''}<w:spacing w:before="${o.before||0}" w:after="${o.after??40}"/></w:pPr>${text===''?'':`<w:r><w:rPr>${o.b?'<w:b/>':''}${o.color?`<w:color w:val="${o.color}"/>`:''}<w:sz w:val="${o.sz||20}"/></w:rPr><w:t xml:space="preserve">${X(text)}</w:t></w:r>`}</w:p>`;
function cellXml(c,w,sz){
 const lines=String(c.t??'').split('\n').map(x=>x.trim()).filter((x,i,a)=>x||a.length===1);
 const body=(lines.length?lines:['']).map(l=>para(c.bul&&lines.length>1?'• '+l.replace(/^[•\-*]\s*/,''):l,{b:c.b,sz})).join('');
 return `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${c.span>1?`<w:gridSpan w:val="${c.span}"/>`:''}${c.fill?`<w:shd w:val="clear" w:color="auto" w:fill="${c.fill}"/>`:''}</w:tcPr>${body}</w:tc>`;
}
function bodyOf(model){
 const total=model.landscape?15000:10100,sz=model.compact?16:19;
 let b='';
 for(const h of model.header||[])b+=para(h,{center:true,b:h===model.header[0],sz:h===model.header[0]?28:21,color:h===model.header[0]?'0B2A5B':''});
 b+=para(model.title||'',{center:true,b:true,sz:26,before:120,after:120});
 for(const tb of model.tables||[]){
  const cols=tb.cols,sum=cols.reduce((a,x)=>a+x,0),w=cols.map(x=>Math.round(total*x/sum));
  const border=['top','left','bottom','right','insideH','insideV'].map(s=>`<w:${s} w:val="single" w:sz="4" w:space="0" w:color="8F9BB0"/>`).join('');
  let rows='';
  for(const row of tb.rows){let ci=0;rows+='<w:tr><w:trPr><w:cantSplit/></w:trPr>'+row.map(c=>{const sp=c.span||1;const cw=w.slice(ci,ci+sp).reduce((a,x)=>a+x,0);ci+=sp;return cellXml(c,cw,sz)}).join('')+'</w:tr>'}
  b+=`<w:tbl><w:tblPr><w:tblW w:w="${total}" w:type="dxa"/><w:tblBorders>${border}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${w.map(x=>`<w:gridCol w:w="${x}"/>`).join('')}</w:tblGrid>${rows}</w:tbl>${para('',{after:80})}`;
 }
 if(model.note)b+=para(model.note,{sz:17,color:'5B6B82'});
 return b;
}
function build(input){
 const models=Array.isArray(input)?input:[input],model=models[0];
 const b=models.map(bodyOf).join('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
 const pg=model.landscape?'<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>':'<w:pgSz w:w="11906" w:h="16838"/>';
 const doc=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${b}<w:sectPr>${pg}<w:pgMar w:top="900" w:right="900" w:bottom="900" w:left="900" w:header="400" w:footer="400" w:gutter="0"/></w:sectPr></w:body></w:document>`;
 return zip([
  ['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
  ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
  ['word/document.xml',doc]
 ]);
}
root.PGDOCX={build,zip};
})();
