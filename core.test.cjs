const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('./core.js');
const d='2026-12-19';
test('29 hábitos en 5 categorías, días válidos',()=>{
 const s=C.fresh(d);assert.equal(C.planned(s,d).length,29);assert.equal(new Set(C.planned(s,d).map(h=>h.cat)).size,5);assert.equal(C.planned(s,C.shift(d,-1)).length,0);
});
test('progreso parcial y descanso sin penalización',()=>{
 const s=C.fresh(d);s.log[d]={h0:{value:1},h1:{rest:true},h2:{value:6500}};
 const a=C.day(s,d);assert.equal(a.score,1.65/28);assert.equal(a.done,1);assert.equal(a.rest,1);assert.equal(a.pending,27);
 assert.equal(C.aggregate(s,d,d).totals.steps,6500);assert.equal(C.pct(.99999),'99 %');assert.equal(C.label(1),'Día estoico');
});
test('revisiones de objetivo no cambian días previos',()=>{
 const s=C.fresh(d),h=s.habits[2],d2=C.shift(d,1);
 h.versions.push({...h.versions[0],from:d2,target:8000});assert.equal(C.planned(s,d).find(x=>x.id==='h2').target,10000);assert.equal(C.planned(s,d2).find(x=>x.id==='h2').target,8000);
});
test('día de descanso completo mantiene la racha',()=>{
 const s=C.fresh(d);s.log[d]={h0:{value:1}};
 const d2=C.shift(d,1),d3=C.shift(d,2);s.log[d2]=Object.fromEntries(s.habits.map(h=>[h.id,{rest:true}]));s.log[d3]={h1:{value:1}};
 assert.deepEqual(C.streak(s,d3),{current:2,best:2});assert.equal(C.day(s,d2).score,null);
});
test('hora española cambia el día a medianoche peninsular',()=>{
 assert.equal(C.today(new Date('2026-12-19T23:30:00Z')),'2026-12-20');
 assert.equal(C.time(new Date('2026-07-12T20:00:00Z')),'22:00');assert.equal(C.validDate('2026-02-31'),false);
});
test('copia JSON válida conserva diario y observaciones; rechaza formato extraño',()=>{
 const s=C.fresh(d);s.journal[d]={m:['Plan de prueba'],n:[]};s.log[d]={h0:{value:1,note:'Observación'}};
 const a=C.sanitize(JSON.parse(JSON.stringify(s)),d);assert.equal(a.journal[d].m[0],'Plan de prueba');assert.equal(a.log[d].h0.note,'Observación');
 assert.throws(()=>C.sanitize({version:1},d));
});
test('media de virtudes no penaliza casillas sin evaluación',()=>{
 const s=C.fresh(d);s.virtues[d]=[4,0,2,5];
 assert.deepEqual(C.aggregate(s,d,d).virtues,[4,null,2,5]);
});
