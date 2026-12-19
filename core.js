(function(root){
'use strict';
const ZONE='Europe/Madrid', DAY=86400000, dateRE=/^\d{4}-\d{2}-\d{2}$/;
const cfmt=new Intl.DateTimeFormat('sv-SE',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit'});
const tfmt=new Intl.DateTimeFormat('en-GB',{timeZone:ZONE,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const cats=['Salud y cuerpo','Mente y conocimiento','Filosofía y espíritu','Trabajo y disciplina','Familia y valores'];
const icons=['✚','◈','◎','◆','♥','✧','☼','◉','⌑','▣','☾','♧'];
const colors=['#73d6ab','#edce8f','#94bdf4','#e0a8eb','#f1ac9c'];
const virtues=['Sabiduría','Justicia','Fortaleza','Templanza'];
const morn=['¿Qué quiero conseguir hoy?','¿Qué depende de mí?','¿Qué obstáculos puedo encontrar?','¿Qué virtud quiero practicar?','¿Cuáles son mis tres prioridades?'];
const night=['¿Qué he hecho bien hoy?','¿En qué he fallado?','¿Qué puedo mejorar mañana?','¿He actuado según mis valores?','¿Por qué estoy agradecido?','¿Cómo me siento emocionalmente?'];
const refs=[
 ['Marco Aurelio','Si te aflige algo externo, no te perturba la cosa misma, sino tu juicio sobre ella.','Meditaciones, VIII, 47','https://texts.stoameditation.com/read/meditations/8/47'],
 ['Séneca','Reserva un rato para ti antes de que otros compromisos decidan cómo empleas el día.','Cartas a Lucilio, 1'],
 ['Epicteto','Hay cosas que dependen de nosotros y otras que no.','Enquiridión, 1','https://www.gutenberg.org/files/45109/45109-h/45109-h.htm'],
 ['Cleantes','Encontrar tu lugar en el conjunto no exige que el conjunto gire a tu alrededor.','Himno a Zeus'],
 ['Zenón de Citio','La coherencia se construye cuando tus actos siguen el mismo criterio que tus palabras.','Diógenes Laercio, Vidas, VII, 87'],
 ['Musonio Rufo','Practica una virtud en las situaciones pequeñas para poder contar con ella en las difíciles.','Disertaciones, V y VI'],
 ['Marco Aurelio','Al terminar el día, valora el bien que hiciste aunque nadie lo haya visto.','Meditaciones, IX, 42'],
 ['Séneca','Mirar atrás con honestidad sirve para corregir el rumbo, no para pasar sentencia.','Sobre la ira, III, 36'],
 ['Epicteto','Ante una dificultad, pregunta qué cualidad puedes entrenar con ella.','Enquiridión, 10'],
 ['Musonio Rufo','Un gesto de sobriedad vale más cuando te deja tiempo y energía para lo importante.','Disertaciones, XVIII']
];
const presets=[
 ['Entrenamiento físico adaptado',0],['Rehabilitación de rodilla',0],['Caminar',0,10000,'pasos','steps'],['Alimentación consciente',0],['Hidratación suficiente',0],['Dormir entre 7 y 8 horas',0,7,'h'],['Evitar ultraprocesados',0],
 ['Leer no ficción',1,10,'páginas','pages'],['Leer por placer',1,10,'páginas','pages'],['Estudiar informática',1,30,'min','study'],['Practicar inglés',1,15,'min'],['Aprender algo nuevo',1],
 ['Meditar',2,10,'min','meditation'],['Leer filosofía estoica',2],['Practicar la gratitud',2],['Escribir en el diario personal',2],['Practicar la dicotomía del control',2],['Reflexionar antes de reaccionar',2],
 ['Realizar bien mi trabajo',3],['Cumplir mis responsabilidades',3],['Planificar el día',3],['Evitar la procrastinación',3],['Mantener el orden',3],['Controlar el tiempo en redes sociales',3],
 ['Dedicar tiempo de calidad a mi familia',4],['Compartir tiempo con alguien importante',4],['Tener un gesto de bondad',4],['Practicar la paciencia',4],['Actuar con honestidad y coherencia',4]
];
const defaultReminders=[{id:'m',name:'Planificación de la mañana',time:'07:00',day:-1,on:true},{id:'r',name:'Revisión del progreso',time:'14:00',day:-1,on:true},{id:'n',name:'Reflexión nocturna',time:'21:30',day:-1,on:true},{id:'w',name:'Balance semanal',time:'22:00',day:0,on:true}];
const today=(d=new Date())=>cfmt.format(d);
const time=(d=new Date())=>tfmt.format(d);
const ts=d=>Date.parse(d+'T00:00:00Z');
const iso=n=>new Date(n).toISOString().slice(0,10);
const shift=(d,n)=>iso(ts(d)+n*DAY);
const dow=d=>new Date(ts(d)).getUTCDay();
const monday=d=>shift(d,-((dow(d)+6)%7));
const span=(a,b)=>a>b?[]:Array.from({length:Math.min(40000,Math.floor((ts(b)-ts(a))/DAY)+1)},(_,i)=>shift(a,i));
const validDate=d=>typeof d==='string'&&dateRE.test(d)&&Number.isFinite(ts(d))&&iso(ts(d))===d;
const display=(d,opts={dateStyle:'long'})=>new Intl.DateTimeFormat('es-ES',{timeZone:'UTC',...opts}).format(new Date(ts(d)));
const clip=(x,l=0,h=1)=>Math.max(l,Math.min(h,Number(x)||0));
const safeNum=(x,h=1e9)=>clip(x,0,h);
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const pct=v=>v==null?'—':(v>=1?100:Math.min(99,Math.round(v*100)))+' %';
const num=(n,dec=1)=>new Intl.NumberFormat('es-ES',{maximumFractionDigits:dec,useGrouping:'always'}).format(n);
const pick=d=>((Math.round(ts(d)/DAY)%refs.length)+refs.length)%refs.length;
const vis=(s,id,d)=>s.habits.find(h=>h.id===id)?.versions.findLast(v=>v.from<=d&&!v._ignored);
const record=(s,d,id)=>s.log[d]?.[id]||{};
const val=(h,r)=>r.rest?null:clip((r.value||0)/h.target);
const planned=(s,d)=>s.habits.flatMap((h)=>{
 const v=h.versions.findLast(i=>i.from<=d);return v&&!v.off&&v.days.includes(dow(d))?[{...v,id:h.id}]:[];
}).sort((a,b)=>a.order-b.order);
function day(s,d){
 const all=planned(s,d),rs=all.map(h=>val(h,record(s,d,h.id))),eff=rs.filter(x=>x!=null);
 return {all,score:avg(eff),done:eff.filter(x=>x>=1).length,rest:rs.length-eff.length,pending:eff.filter(x=>x<1).length};
}
function streak(s,d=today()){
 let current=0,best=0,count=0;
 for(const date of span(s.start,d)){
   const a=day(s,date);
   if(a.score==null)continue;
   if(a.done>0){count++;best=Math.max(best,count);}
   else if(date!==d)count=0;
 }
 current=count;
 return {current,best};
}
function aggregate(s,from,to){
 const values=[], hs=new Map(), totals={pages:0,study:0,meditation:0,steps:0}, vs=[[],[],[],[]];
 let completed=0,days=0;
 for(const d of span(from,to)){
   let dd=day(s,d); if(dd.score!=null){values.push(dd.score);days++;}completed+=dd.done;
   (s.virtues[d]||[]).forEach((v,i)=>{if(v)vs[i].push(v);});
   for(const h of dd.all){const r=record(s,d,h.id), v=val(h,r);
     if(v==null)continue;
     const a=hs.get(h.id)||{id:h.id,name:h.name,n:0,total:0};a.name=h.name;a.n++;a.total+=v;hs.set(h.id,a);
     if(h.metric in totals)totals[h.metric]+=r.value||0;
   }
 }
 return{score:avg(values),completed,days,totals,virtues:vs.map(avg),habits:[...hs.values()].map(x=>({...x,score:x.total/x.n})).sort((a,b)=>b.score-a.score)};
}
function label(p){
 const n=Math.floor((p??0)*100+1e-8);
 return n>=100?'Día estoico':n>=85?'Excelencia':n>=70?'Disciplina':n>=50?'Constancia':n>=25?'En construcción':'Inicio del camino';
}
const lines=['Hoy puedes empezar por algo pequeño.','Lo importante es volver a lo que depende de ti.','Una decisión útil ya cuenta.','Vas construyendo constancia, un día cada vez.'];
function fresh(d=today()){
 return{format:'proyecto-cleantes',version:1,start:d,profile:{name:'',theme:'dark'},habits:presets.map(([name,cat,target,unit,metric],i)=>({id:'h'+i,versions:[{from:d,name,cat,target:target||1,unit:unit||'',metric:metric||'',kind:target?'number':'check',icon:icons[cat],color:colors[cat],days:[0,1,2,3,4,5,6],order:i,reminder:'',off:false}]})),log:{},virtues:{},journal:{},favorites:[],reminders:structuredClone(defaultReminders),sent:{}};
}
const text=(x,n=120)=>typeof x==='string'?x.slice(0,n):'';
const lookup=(x,a,f='')=>a.includes(x)?x:f;
const validTime=x=>typeof x==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x);
function sanitize(r, d=today()){
 if(!r||r.format!=='proyecto-cleantes'||r.version!==1||!validDate(r.start)||r.start<shift(d,-36525)||r.start>d||!Array.isArray(r.habits)||r.habits.length>500)throw Error('Esta copia no es compatible.');
 const s=fresh(r.start),ids=new Set();
 s.profile={name:text(r.profile?.name,40),theme:lookup(r.profile?.theme,['light','dark'],'dark')};
 s.habits=r.habits.map(h=>{
   if(!h||typeof h.id!=='string'||!/^[a-zA-Z0-9_-]{1,60}$/.test(h.id)||ids.has(h.id)||!Array.isArray(h.versions)||!h.versions.length||h.versions.length>20000)throw Error('Hay un hábito inválido en la copia.');
   ids.add(h.id);
   return{id:h.id,versions:h.versions.map(v=>{
     if(!v||!validDate(v.from)||v.from<r.start||v.from>d||!text(v.name).trim())throw Error('Hay un objetivo inválido en la copia.');
     const kind=lookup(v.kind,['number','check'],'check');
     return{from:v.from,name:text(v.name),cat:Math.round(clip(v.cat,0,4)),kind,unit:kind==='number'?text(v.unit,30):'',metric:kind==='number'?lookup(v.metric,['pages','study','meditation','steps']):'',target:kind==='number'?Math.max(.01,safeNum(v.target)):1,
     days:[...new Set(Array.isArray(v.days)?v.days.filter(x=>Number.isInteger(x)&&x>=0&&x<=6):[])],icon:lookup(v.icon,icons,icons[0]),
     color:lookup(v.color,colors,colors[0]),order:safeNum(v.order),reminder:validTime(v.reminder)?v.reminder:'',off:!!v.off};
   }).sort((a,b)=>a.from.localeCompare(b.from))};
 });
 const map=(m,fn)=>Object.fromEntries(Object.entries(m&&typeof m==='object'?m:{}).filter(([k])=>validDate(k)&&k>=s.start&&k<=d).map(([k,v])=>[k,fn(v)]));
 s.log=map(r.log,v=>Object.fromEntries(Object.entries(v||{}).filter(([id])=>ids.has(id)).map(([id,a])=>[id,{value:safeNum(a?.value),rest:!!a?.rest,note:text(a?.note,3000)}])));
 s.virtues=map(r.virtues,v=>virtues.map((_,i)=>Math.round(safeNum(v?.[i],5))));
 s.journal=map(r.journal,v=>({m:morn.map((_,i)=>text(v?.m?.[i],5000)),n:night.map((_,i)=>text(v?.n?.[i],5000))}));
 s.favorites=Array.isArray(r.favorites)?[...new Set(r.favorites.filter(i=>Number.isInteger(i)&&i>=0&&i<refs.length))]:[];
 s.reminders=s.reminders.map(x=>{const p=Array.isArray(r.reminders)?r.reminders.find(y=>y?.id===x.id):null;return p?{...x,time:validTime(p.time)?p.time:x.time,on:!!p.on}:x;});
 s.sent=map(r.sent,v=>Array.isArray(v)?v.filter(x=>typeof x==='string').slice(0,520):[]);
 return s;
}
const ap={ZONE,cats,icons,colors,virtues,morn,night,refs,today,time,ts,iso,shift,dow,monday,span,validDate,display,clip,safeNum,avg,pct,num,pick,vis,record,val,planned,day,streak,aggregate,label,lines,fresh,sanitize,validTime}; root.Cleantes=ap;if(typeof module==='object')module.exports=ap;
})(globalThis);
