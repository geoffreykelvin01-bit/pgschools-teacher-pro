/* Core competencies, values and PCIs taken from the KICD Junior School curriculum design.
   Source: KICD, Junior School Curriculum Design, Mathematics, Grade 7 (first published 2022, revised 2024), https://kicd.ac.ke
   Only Grade 7 Mathematics is built in so far. Other grades and subjects use the suggestions worked out from the lesson text. */
(()=>{
const D=[
 ['Whole Numbers',['Communication and collaboration','Critical thinking and problem solving','Creativity and imagination'],['Respect','Unity','Peace'],['Financial literacy','Self-esteem']],
 ['Factors',['Creativity and imagination','Critical thinking and problem solving'],['Unity','Respect'],['Self-awareness']],
 ['Fractions',['Creativity and imagination','Critical thinking and problem solving'],['Social justice','Responsibility'],['Citizenship','Social cohesion']],
 ['Decimals',['Critical thinking and problem solving','Digital literacy'],['Unity','Responsibility'],['Safety']],
 ['Squares and Square Roots',['Critical thinking and problem solving','Digital literacy'],['Respect','Unity'],['Environmental education']],
 ['Algebraic Expressions',['Communication and collaboration','Critical thinking and problem solving'],['Unity','Respect'],['Environmental education','Friendship formation']],
 ['Linear Equations',['Communication and collaboration','Self-efficacy','Learning to learn'],['Integrity','Responsibility'],['Self-esteem']],
 ['Linear Inequalities',['Communication and collaboration','Creativity and imagination'],['Integrity'],['Gender equality']],
 ['Pythagorean Relationship',['Critical thinking and problem solving','Creativity and imagination','Learning to learn'],['Unity','Respect'],['Peer education','Safety']],
 ['Length',['Communication and collaboration','Self-efficacy','Critical thinking and problem solving'],['Integrity','Unity'],['Social cohesion','Safety','Global citizenship']],
 ['Area',['Critical thinking and problem solving','Creativity and imagination','Self-efficacy'],['Responsibility','Integrity','Unity'],['Safety','Environmental education']],
 ['Volume and Capacity',['Critical thinking and problem solving','Creativity and imagination'],['Responsibility','Peace'],['Environmental education','Safety']],
 ['Time, Distance and Speed',['Critical thinking and problem solving','Self-efficacy'],['Patriotism','Integrity'],['Disaster risk reduction and safety']],
 ['Temperature',['Communication and collaboration','Digital literacy'],['Responsibility','Integrity'],['Self-awareness','Safety']],
 ['Money',['Critical thinking and problem solving','Communication and collaboration','Citizenship','Self-efficacy'],['Patriotism','Integrity'],['Financial literacy','Decision making']],
 ['Angles',['Communication and collaboration','Critical thinking and problem solving'],['Responsibility','Unity'],['Safety']],
 ['Geometrical Constructions',['Creativity and imagination','Digital literacy'],['Responsibility','Unity'],['Safety']],
 ['Data Handling',['Creativity and imagination','Critical thinking and problem solving'],['Responsibility','Peace'],['Decision making']]
];
const norm=s=>String(s||'').toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9, ]+/g,' ').replace(/\s+/g,' ').trim();
const rx=n=>new RegExp('(^| )'+norm(n).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'( |$)');
const ROWS=D.map(r=>({name:r[0],re:rx(r[0]),cc:r[1],val:r[2],pci:r[3]})).sort((a,b)=>b.name.length-a.name.length);
window.PGKICD={
 source:'KICD Junior School Curriculum Design, Mathematics, Grade 7 (revised 2024)',
 lookup(l,c){
  if(!/grade\s*7\b|\bg7\b|\bform\s*1\b/i.test(String(l.class_name||''))||!/math/i.test(String(l.subject||'')))return null;
  const t=norm([c.sub_strand,c.strand].join(' '));
  for(const r of ROWS)if(r.re.test(t))return {cc:r.cc.slice(),val:r.val.slice(),pci:r.pci.slice(),name:r.name};
  return null}
};
})();
