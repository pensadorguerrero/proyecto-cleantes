'use strict';
const C=window.Cleantes;
const q=(s,r=document)=>r.querySelector(s), main=q('#main'), dlg=q('#dlg'), modal=q('#modal');
const e=v=>String(v??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const button=(name,a='',cls='')=>'<button type="button" class="'+cls+'" '+a+'>'+name+'</button>';
const actions=(id,key)=>'data-action="'+id+'"'+(key===undefined?'':' data-key="'+e(key)+'"');
const bar=v=>'<div class="bar" aria-hidden="true"><span style="width:'+C.clip(v)*100+'%"></span></div>';
const cap=s=>s[0].toUpperCase()+s.slice(1);
const timeInput=(name,value)=>'<input type="time" name="'+e(name)+'" value="'+e(value)+'">';
const vars={today:C.today(),date:C.today(),month:C.today().slice(0,7),tab:'hoy',filter:'all',range:'week',part:'m',library:false,install:null,db:null,mode:'',s:null,saveFail:false};
const tabs=[['hoy','◉','Hoy'],['cal','▦','Calendario'],['stats','▥','Estadísticas'],['diario','▤','Diario'],['perfil','◈','Perfil']];
const tt=()=>vars.today, st=()=>vars.s;
let toastTimer, saveWork=Promise.resolve();
function toast(t){const el=q('#toast');el.hidden=false;el.textContent=t;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{el.hidden=true;},4200);}
function openDB(){return new Promise((ok,no)=>{
 let req=indexedDB.open('proyecto-cleantes',1);
 req.onupgradeneeded=()=>req.result.createObjectStore('state');
 req.onerror=()=>no(req.error);req.onblocked=()=>no(Error('Base de datos ocupada'));req.onsuccess=()=>ok(req.result);
});}
function access(write,data){return new Promise((ok,no)=>{
 const tx=vars.db.transaction('state',write?'readwrite':'readonly'), os=tx.objectStore('state');
 let req=write?os.put(data,'root'):os.get('root');
 tx.oncomplete=()=>ok(req.result);tx.onerror=()=>no(tx.error);tx.onabort=()=>no(tx.error);
});}
function flush(){
 const copy=structuredClone(st());
 saveWork=saveWork.catch(()=>{}).then(async()=>{
   try{if(vars.mode==='db')await access(true,copy);else if(vars.mode==='local')localStorage.setItem('cleantes-state',JSON.stringify(copy));else return false;
   vars.saveFail=false;return true;}catch{vars.saveFail=true;toast('No se pudo guardar. Exporta una copia desde Perfil antes de cerrar.');return false;}
 });
 return saveWork;
}
function edit(id,date,patch){const l=st().log;l[date]??={};l[date][id]={...C.record(st(),date,id),...patch};return flush();}
function rev(id,patch){
 let h=st().habits.find(x=>x.id===id);
 if(!h){h={id,versions:[]};st().habits.push(h);}
 const v={...h.versions.at(-1),...patch,from:tt()};
 if(h.versions.at(-1)?.from===tt())h.versions[h.versions.length-1]=v;else h.versions.push(v);
}
function options(arr,cur,vals=arr){return arr.map((n,i)=>'<option value="'+e(vals[i])+'" '+(String(vals[i])===String(cur)?'selected':'')+'>'+e(n)+'</option>').join('');}
function head(k,title,sub=''){return '<p class="label">'+e(k)+'</p><h1 tabindex="-1">'+e(title)+'</h1>'+(sub?'<p class="muted">'+e(sub)+'</p>':'');}
function section(title,html,attr=''){return '<section class="section" '+attr+'><h2>'+e(title)+'</h2>'+html+'</section>';}
function takeFocus(name,key){requestAnimationFrame(()=>[...main.querySelectorAll('[data-action]')].find(x=>x.dataset.action===name&&x.dataset.key===key)?.focus({preventScroll:true}));}
function quote(idx,full=false){
 const [author,line,ref,url]=C.refs[idx], fav=st().favorites.includes(idx);
 return '<article class="card quote"><p>'+(url?'«'+e(line)+'»':e(line))+'</p><div class="between wrap"><small>'+(url?'Cita · Traducción propia · ':'Reflexión inspirada en ')+e(author)+' · '+(url?'<a href="'+e(url)+'" target="_blank" rel="noopener noreferrer">'+e(ref)+'</a>':e(ref))+'</small>'+button(fav?'★ Favorita':'☆ Guardar',actions('fav',idx)+' aria-pressed="'+fav+'"')+'</div>'+'</article>';
}
function habit(h,d){
 const r=C.record(st(),d,h.id), v=C.val(h,r);const done=v>=1;
 const mark=button(r.rest?'—':done?'✓':'○',actions('check',h.id)+' aria-label="'+e((done?'Desmarcar ':'Completar ')+h.name)+'" aria-pressed="'+done+'" '+(r.rest?'disabled':''),'check');
 return '<article class="habit card"><div class="row"><span class="habiticon" style="--accent:'+h.color+'" aria-hidden="true">'+e(h.icon)+'</span><div class="labelh"><h3>'+e(h.name)+'</h3><div class="muted">'+(r.rest?'Descanso justificado':h.kind==='number'?C.num(r.value||0)+' / '+C.num(h.target)+' '+e(h.unit):done?'Completado':'Pendiente')+'</div>'+(h.kind==='number'&&!r.rest?bar(v):'')+'</div>'+mark+button('···',actions('record',h.id)+' aria-label="'+e('Registrar '+h.name)+'"','icon')+'</div></article>';
}
function habits(d){
 if(d<st().start)return '<p class="card">Todavía no hay hábitos programados para esta fecha. En Perfil puedes adelantar el inicio para registrar días anteriores.</p>';
 const groups=C.cats.map((g,i)=>[g,C.planned(st(),d).filter(h=>h.cat===i&&(vars.filter!=='open'||C.val(h,C.record(st(),d,h.id))<1&&!C.record(st(),d,h.id).rest))]);
 const rows=groups.filter(([,a])=>a.length).map(([g,a])=>'<section><h3 class="label">'+e(g)+'</h3><div class="stack">'+a.map(h=>habit(h,d)).join('')+'</div></section>').join('');
 return '<div class="stack">'+(rows||'<p class="card">No hay hábitos con este filtro.</p>')+'</div>';
}
function todayView(){
 const d=tt(),dd=C.day(st(),d),str=C.streak(st(),d),hour=parseInt(C.time()),sal=hour<12?'Buenos días':hour<20?'Buenas tardes':'Buenas noches';
 const nm=st().profile.name;
 return '<section class="hero card"><div>'+head(cap(C.display(d,{weekday:'long',day:'numeric',month:'long'})),sal+(nm?', '+nm:''))+ '<p>'+(dd.score==null?'No hay hábitos activos para evaluar.':C.label(dd.score)+' · '+C.lines[Math.min(3,Math.floor(dd.score*4))])+'</p><div class="row wrap"><span class="chip">'+dd.done+' hechos</span><span class="chip">'+dd.pending+' pendientes</span><span class="chip">Racha: '+str.current+' días</span></div></div><div class="ring" style="--ring:conic-gradient(var(--green) '+(dd.score||0)*100+'%,var(--edge) 0)"><div><strong>'+C.pct(dd.score)+'</strong><small>puntuación</small></div></div></section>'+
 section('Reflexión del día',quote(C.pick(d)))+
 '<div class="section between wrap"><h2>Hábitos de hoy</h2><div class="row wrap">'+button(vars.filter==='all'?'Ver pendientes':'Ver todos',actions('filter'))+button('Nuevo hábito',actions('habit-new'),'primary')+'</div></div>'+habits(d)+
 section('Cuatro virtudes',virtueForm(d));
}
function virtueForm(d){
 const vs=st().virtues[d]||[];
 return '<div class="card grid">'+C.virtues.map((a,i)=>'<label>'+a+'<select data-change="virtue" data-key="'+i+'" data-date="'+d+'">'+options(['Sin evaluar','1 · Poco','2','3 · A medias','4','5 · Mucho'],vs[i]||0,[0,1,2,3,4,5])+'</select></label>').join('')+'</div>';
}
const activeDate=()=>vars.tab==='hoy'?tt():vars.date;
function calendar(){
 let first=vars.month+'-01', nd=C.shift(first,32).slice(0,7)+'-01', last=C.shift(nd,-1), off=(C.dow(first)+6)%7;
 let cells=Array.from({length:off},()=>'<span aria-hidden="true"></span>').join('');
 cells+=C.span(first,last).map(d=>{
   const sc=d<=tt()&&d>=st().start?C.day(st(),d).score:null;const l=sc==null?0:Math.min(4,Math.max(1,Math.ceil(sc*4)));
   return button(Number(d.slice(-2))+(sc==null?'':'<small>'+C.pct(sc)+'</small>'),actions('pick-date',d)+' aria-label="'+e(C.display(d)+(sc==null?'':', '+C.pct(sc)))+'" aria-pressed="'+(d===vars.date)+'" '+(d>tt()?'disabled':''),'heat'+l);
 }).join('');
 const dd=C.day(st(),vars.date);
 return head('Tu trayectoria','Calendario','Selecciona un día para consultar o ajustar el registro.')+
 '<section class="card section"><div class="between"><div>'+button('‹',actions('month',-1)+' aria-label="Mes anterior"','icon')+'</div><h2>'+cap(C.display(first,{month:'long',year:'numeric'}))+'</h2><div>'+button('›',actions('month',1)+' aria-label="Mes siguiente" '+(vars.month>=tt().slice(0,7)?'disabled':''),'icon')+'</div></div><div class="cal">'+['L','M','X','J','V','S','D'].map(x=>'<small>'+x+'</small>').join('')+cells+'</div><p class="muted section">El color indica el cumplimiento. Sin porcentaje: sin hábitos activos, descanso completo o fecha futura.</p></section>'+
 '<div class="section between wrap"><h2>'+cap(C.display(vars.date))+'</h2><div class="row wrap"><span class="chip">'+C.pct(dd.score)+'</span>'+button('Ir al diario',actions('day-journal'))+'</div></div>'+habits(vars.date)+(vars.date>=st().start?section('Virtudes de ese día',virtueForm(vars.date)):'');
}
function radar(values){
 const cx=110,cy=93,k=55;
 const coords=(r)=>[[cx,cy-k*r[0]],[cx+k*r[1],cy],[cx,cy+k*r[2]],[cx-k*r[3],cy]].map(p=>p.join(',')).join(' ');
 return '<svg class="radar" viewBox="0 0 220 181" role="img" aria-label="'+e(C.virtues.map((v,i)=>v+': '+(values[i]==null?'sin datos':C.num(values[i])+'/5')).join(', '))+'">'+[.2,.4,.6,.8,1].map(n=>'<polygon points="'+coords([n,n,n,n])+'"/>').join('')+'<line x1="55" y1="93" x2="165" y2="93"/><line x1="110" y1="38" x2="110" y2="148"/><polygon class="plot" points="'+coords(values.map(x=>(x||0)/5))+'"/><text x="110" y="25" text-anchor="middle">Sabiduría</text><text x="170" y="97">Justicia</text><text x="110" y="167" text-anchor="middle">Fortaleza</text><text x="0" y="88">Templanza</text></svg>';
}
function rangeData(){
 const d=tt(), f=vars.range==='year'?C.shift(d,-364):vars.range==='month'?C.shift(d,-29):C.monday(d);
 return{from:f<st().start?st().start:f,to:d,rawFrom:f};
}
function weekly(){
 const d=tt(),m=C.monday(d),start=C.dow(d)===0?m:C.shift(m,-7),end=C.shift(start,6);
 const a=C.aggregate(st(),start,end),old=C.aggregate(st(),C.shift(start,-7),C.shift(start,-1));
 const delta=a.score!=null&&old.score!=null?Math.round((a.score-old.score)*100):null;
 const good=a.habits.filter(h=>h.score>=.7).slice(0,3),less=a.habits.filter(h=>h.score<.7).slice(-3).reverse();
 const goals=less.map(x=>'Dedica un momento concreto a '+x.name.toLowerCase()+'.');
 for(const g of ['Elige una acción pequeña que puedas repetir.','Protege un momento de descanso.','Haz una pausa para revisar qué depende de ti.'])if(goals.length<3)goals.push(g);
 return '<article class="card"><p class="label">'+C.display(start)+' – '+C.display(end)+'</p><p><strong>'+C.pct(a.score)+'</strong> · '+a.completed+' hábitos completados · '+(delta==null?'Sin semanas comparables':(delta>0?'+':'')+delta+' puntos frente a la semana anterior')+'</p>'+
 '<p><strong>Logros:</strong> '+(good.length?good.map(x=>e(x.name)).join(', '):'Todavía no hay hábitos destacados en este balance.')+'</p>'+
 '<p><strong>Por cuidar:</strong> '+(less.length?less.map(x=>e(x.name)).join(', '):'Ningún hábito destacado como pendiente.')+'</p>'+
 '<p><strong>Virtudes:</strong> '+C.virtues.map((x,i)=>x+' '+(a.virtues[i]==null?'—':C.num(a.virtues[i])+'/5')).join(' · ')+'</p>'+
 '<p><strong>Recomendación:</strong> '+(less.length?'Pon el foco en un solo hábito antes de sumar más.':'Mantén lo que te funciona y ajusta lo que no encaja.')+'</p><strong>Tres objetivos para la próxima semana</strong><ol class="list">'+goals.map(x=>'<li>'+e(x)+'</li>').join('')+'</ol></article>';
}
function achievements(all,str){
 const t=all.totals;
 return [
 ['Primer paso',all.completed,1],['Discípulo',str.best,7],['Perseverante',str.best,14],['Estoico',str.best,30],['Centurión',str.best,100],['Maestro de la disciplina',str.best,365],['Lector',t.pages,100],['Sabio',t.pages,1000],['Caminante',t.steps,100000],['Mente serena',t.meditation,100]
 ];
}
function printStats(a){
 return '<section class="print-only"><h1>Proyecto Cleantes · Estadísticas</h1><p>'+C.display(a.from)+' – '+C.display(a.to)+'</p><p>Cumplimiento: '+C.pct(a.data.score)+' · '+a.data.completed+' hábitos completados.</p><ul>'+a.data.habits.map(x=>'<li>'+e(x.name)+': '+C.pct(x.score)+'</li>').join('')+'</ul><p>Páginas: '+C.num(a.data.totals.pages)+' · Horas de estudio: '+C.num(a.data.totals.study/60)+' · Minutos de meditación: '+C.num(a.data.totals.meditation)+' · Pasos: '+C.num(a.data.totals.steps)+'</p></section>';
}
function stats(){
 const {from,to,rawFrom}=rangeData(), a=C.aggregate(st(),from,to),all=C.aggregate(st(),st().start,to), sr=C.streak(st(),to);
 const slots=vars.range==='year'?14:vars.range==='month'?6:7, step=vars.range==='year'?28:vars.range==='month'?5:1;
 const plot=Array.from({length:slots},(_,i)=>{
 const f=C.shift(rawFrom,i*step),l=C.shift(f,step-1), until=l>to?to:l;
 const n=f<=to?C.aggregate(st(),f<st().start?st().start:f,until).score:null;
 return '<div title="'+e(C.display(f)+' · '+C.pct(n))+'"><i style="height:'+(n||0)*105+'px"></i><small>'+(vars.range==='week'?['L','M','X','J','V','S','D'][i]:Number(f.slice(8)))+'</small><small class="sr"> '+C.pct(n)+'</small></div>';
 }).join('');
 const best=a.habits.slice(0,3),care=a.habits.filter(x=>x.score<.7).slice(-3).reverse();
 const xp=all.completed*10, level=1+Math.floor(xp/100);
 const t=a.totals,nums=[['Cumplimiento',C.pct(a.score)],['Racha actual',sr.current+' días'],['Mejor racha',sr.best+' días'],['Completados',a.completed],['Páginas leídas',C.num(t.pages)],['Horas de estudio',C.num(t.study/60,2)],['Minutos de meditación',C.num(t.meditation)],['Pasos',C.num(t.steps)]];
 return head('Tu trayectoria','Estadísticas','La racha suma los días con al menos un hábito completado. Los días sin hábitos activos o de descanso completo no la rompen.')+
 '<div class="tool section">'+['week','month','year'].map((x,i)=>button(['Semana','30 días','Año'][i],actions('range',x)+' aria-pressed="'+(x===vars.range)+'"',x===vars.range?'primary':'')).join('')+'</div>'+
 '<div class="section grid">'+nums.map(([k,v])=>'<div class="card"><span class="muted">'+k+'</span><div class="metric">'+v+'</div></div>').join('')+'</div>'+
 section('Evolución','<div class="card"><div class="chart">'+plot+'</div><p class="muted section">'+(step===1?'Un día por barra.':'Media por bloques de '+step+' días.')+'</p></div>')+
 section('Virtudes','<div class="grid"><div class="card">'+radar(a.virtues)+'</div><div class="card">'+C.virtues.map((v,i)=>'<p>'+v+': <strong>'+(a.virtues[i]==null?'Sin datos':C.num(a.virtues[i])+'/5')+'</strong></p>').join('')+'</div></div>')+
 section('Cumplimiento por hábito','<div class="card stack"><p><strong>Más constantes:</strong> '+(best.length?best.map(x=>e(x.name)).join(', '):'Sin datos')+'</p><p><strong>Por cuidar:</strong> '+(care.length?care.map(x=>e(x.name)).join(', '):'Ninguno destacado')+'</p>'+a.habits.map(x=>'<div><div class="between"><span>'+e(x.name)+'</span>'+button(C.pct(x.score),actions('history',x.id)+' aria-label="'+e('Ver historial de '+x.name)+'"')+'</div>'+bar(x.score)+'</div>').join('')+'</div>')+
 section('Balance semanal',weekly())+
 section('Logros y experiencia','<div class="card"><h3>Nivel '+level+' · '+xp+' XP</h3>'+bar((xp%100)/100)+'<p class="muted">10 XP por hábito completado. Descansar no resta.</p><div class="row wrap">'+achievements(all,sr).map(([name,value,target])=>'<span class="chip">'+(value>=target?'✓ ':'')+name+' · '+C.num(Math.min(value,target))+'/'+C.num(target)+'</span>').join('')+'</div></div>')+
 section('Exportar','<div class="tool">'+button('Descargar CSV',actions('csv'))+button('Guardar como PDF',actions('pdf'))+'</div>')+
 printStats({from,to,data:a});
}
function diary(){
 const date=vars.date,d=st().journal[date]||{},ps=vars.part==='m'?C.morn:C.night;
 return head('Tu espacio personal','Diario estoico','Las entradas se guardan automáticamente en este dispositivo.')+
 '<div class="row wrap section"><label class="mini">Fecha<input type="date" data-change="date-diary" value="'+date+'" min="'+st().start+'" max="'+tt()+'"></label><div class="tool">'+button('Mañana',actions('part','m')+' aria-pressed="'+(vars.part==='m')+'"',vars.part==='m'?'primary':'')+button('Noche',actions('part','n')+' aria-pressed="'+(vars.part==='n')+'"',vars.part==='n'?'primary':'')+'</div></div>'+
 '<section class="card stack section">'+(date<st().start?'<p>Selecciona una fecha desde el inicio de tu cuaderno.</p>':ps.map((x,i)=>'<label>'+e(x)+'<textarea maxlength="5000" data-journal="'+i+'">'+e(d[vars.part]?.[i]||'')+'</textarea></label>').join(''))+'</section>'+
 section('Entradas anteriores','<div class="card stack"><label>Buscar por fecha (AAAA-MM-DD) o por palabras<input type="search" id="diary-search" placeholder="Ej. gratitud"></label><div id="diary-results"></div></div>');
}
function diaryResults(){
 const el=q('#diary-search');if(!el)return;
 const norm=t=>t.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const find=norm(el.value.trim()),arr=Object.entries(st().journal).filter(([d,v])=>{
 const lines=[...(v.m||[]),...(v.n||[])].filter(x=>x.trim());return lines.length&&norm([d,C.display(d),...lines].join(' ')).includes(find);
 }).sort(([a],[b])=>b.localeCompare(a));
 q('#diary-results').innerHTML=arr.length?'<div class="stack">'+arr.slice(0,60).map(([d,v])=>'<div class="between wrap"><span>'+e(C.display(d))+'</span>'+button('Abrir',actions('read-diary',d))+'</div>').join('')+'</div>' : '<p class="muted">No hay entradas con esa búsqueda.</p>';
}
function profile(){
 const all=st().habits.filter(x=>!x.versions.at(-1).off).sort((a,b)=>a.versions.at(-1).order-b.versions.at(-1).order);
 const active=vars.mode==='db'?'IndexedDB':vars.mode==='local'?'almacenamiento local alternativo':'solo memoria (se perderá al cerrar)';
 return head('A tu manera','Perfil','Personaliza el cuaderno y conserva una copia de tus registros.')+
 section('Preferencias','<form data-form="profile" class="card stack"><label>Nombre para el saludo<input name="name" maxlength="40" value="'+e(st().profile.name)+'" placeholder="Tu nombre"></label><label>Aspecto<select name="theme">'+options(['Oscuro','Claro'],st().profile.theme,['dark','light'])+'</select></label><label>Fecha de inicio <span class="muted">Puedes adelantarla para registrar días anteriores.</span><input type="date" name="start" min="1900-01-01" max="'+st().start+'" value="'+st().start+'" required></label><div><button class="primary">Guardar preferencias</button></div></form>')+
 section('Gestionar hábitos','<div class="card stack"><div class="between wrap"><small>Los cambios de objetivo se aplican desde hoy.</small>'+button('Nuevo hábito',actions('habit-new'),'primary')+'</div>'+all.map((h,i)=>{
 const v=h.versions.at(-1);
 return '<div class="between wrap"><div><strong>'+e(v.name)+'</strong><div class="muted">'+C.cats[v.cat]+'</div></div><div class="tool">'+button('↑',actions('sort-up',h.id)+' aria-label="'+e('Subir '+v.name)+'" '+(i===0?'disabled':''),'icon')+button('↓',actions('sort-down',h.id)+' aria-label="'+e('Bajar '+v.name)+'" '+(i===all.length-1?'disabled':''),'icon')+button('Editar',actions('habit-edit',h.id))+'</div></div>';
 }).join('')+'</div>')+
 section('Biblioteca estoica','<div class="card"><p>Las citas se identifican como traducciones propias y enlazan a una edición consultable. Las reflexiones inspiradas son textos nuevos.</p>'+button(vars.library?'Ver todas':'Solo favoritas',actions('library')+' aria-pressed="'+vars.library+'"')+'</div><div class="stack section">'+C.refs.map((_,i)=>!vars.library||st().favorites.includes(i)?quote(i,true):'').join('')+(vars.library&&!st().favorites.length?'<p class="muted">No has guardado ninguna favorita.</p>':'')+'</div>')+
 section('Recordatorios','<form data-form="reminders" class="card stack">'+st().reminders.map(x=>'<div class="between wrap"><label class="inline"><input name="'+x.id+'-on" type="checkbox" '+(x.on?'checked':'')+'> '+e(x.name)+'</label><label class="mini">Hora '+(x.day===0?'del domingo':' diaria')+timeInput(x.id+'-time',x.time)+'</label></div>').join('')+'<p class="muted">Hora de España peninsular. Los avisos de la app requieren que esté abierta y que el navegador permita notificaciones. Para recibirlos con la app cerrada, importa el archivo en tu calendario y comprueba sus avisos. Exportar de nuevo no borra los eventos antiguos.</p><div class="tool"><button class="primary">Guardar horarios</button>'+button('Activar avisos del dispositivo',actions('permit'))+button('Exportar horarios guardados (.ics)',actions('ics'))+'</div></form>')+
 section('Datos e instalación','<div class="card stack"><p>Modo de guardado: <strong>'+active+'</strong>. Los hábitos, las notas y el diario no se envían a ningún servidor. Si borras los datos del navegador o cambias de dispositivo, necesitarás la copia JSON.</p><div class="tool">'+button('Exportar copia JSON',actions('backup'))+button('Importar copia JSON',actions('import'))+button('Instalar app',actions('install'))+'</div><input id="import-file" type="file" accept=".json,application/json" hidden></div>');
}
function render(){
 document.documentElement.dataset.theme=st().profile.theme;
 main.innerHTML=({hoy:todayView,cal:calendar,stats,diario:diary,perfil:profile})[vars.tab]();
 main.setAttribute('aria-busy','false');
 q('#nav').innerHTML=tabs.map(([id,icon,label])=>button('<span aria-hidden="true">'+icon+'</span>'+label,actions('tab',id)+(vars.tab===id?' aria-current="page"':''))).join('');
 if(vars.tab==='diario')diaryResults();
}
function go(tab){vars.tab=tab;if(tab==='hoy')vars.filter='all';render();scrollTo(0,0);q('h1',main)?.focus({preventScroll:true});}
function dialog(title,content){
 modal.innerHTML='<div class="between"><h2 id="modal-title">'+e(title)+'</h2>'+button('×',actions('close')+' aria-label="Cerrar"','icon')+'</div>'+content;
 dlg.setAttribute('aria-labelledby','modal-title');if(!dlg.open)dlg.showModal();
}
function editHabit(id){
 const h=id?st().habits.find(x=>x.id===id)?.versions.at(-1):null;
 if(id&&!h)return;
 const days=h?.days||[0,1,2,3,4,5,6];
 dialog(h?'Editar hábito':'Nuevo hábito','<form data-form="habit" data-key="'+e(id||'')+'" class="stack"><label>Nombre<input name="name" maxlength="120" value="'+e(h?.name||'')+'" required></label>'+
 '<div class="grid"><label>Categoría<select name="cat">'+options(C.cats,h?.cat||0,[0,1,2,3,4])+'</select></label><label>Tipo<select name="kind" data-change="kind">'+options(['Sí / no','Cuantificable'],h?.kind||'check',['check','number'])+'</select></label></div>'+
 '<div id="quantity" '+(h?.kind==='number'?'':'hidden')+'><div class="grid"><label>Objetivo<input type="number" step="any" name="target" min=".01" max="1000000000" value="'+(h?.target||1)+'"></label><label>Unidad<input name="unit" maxlength="30" value="'+e(h?.unit||'')+'" placeholder="min, páginas…"></label><label>Sumar a estadísticas<select name="metric">'+options(['No agrupar','Páginas','Estudio (minutos)','Meditación (minutos)','Pasos'],h?.metric||'',['','pages','study','meditation','steps'])+'</select></label></div></div>'+
 '<div class="grid"><label>Icono<select name="icon">'+options(C.icons,h?.icon||C.icons[0])+'</select></label><label>Color<select name="color">'+options(['Esmeralda','Dorado','Azul','Violeta','Coral'],h?.color||C.colors[0],C.colors)+'</select></label></div>'+
 '<fieldset><legend>Días programados</legend><div class="row wrap">'+[1,2,3,4,5,6,0].map((x,i)=>'<label class="inline daycheck"><input type="checkbox" name="day" value="'+x+'" '+(days.includes(x)?'checked':'')+'> '+['L','M','X','J','V','S','D'][i]+'</label>').join('')+'</div></fieldset>'+
 '<label>Recordatorio opcional'+timeInput('reminder',h?.reminder||'')+'</label><div class="tool"><button class="primary">Guardar hábito</button>'+(id?button('Historial',actions('history',id))+button('Eliminar',actions('archive',id),'danger'):'')+'</div></form>');
}
function recordDialog(id){
 const d=activeDate(),h=C.planned(st(),d).find(x=>x.id===id);if(!h)return;
 const r=C.record(st(),d,id);
 dialog(h.name,'<form data-form="record" data-key="'+e(id)+'" data-date="'+d+'" class="stack"><p class="muted">'+C.display(d)+'</p>'+
 (h.kind==='number'?'<label>Cantidad ('+e(h.unit||'unidades')+')<input name="value" type="number" inputmode="decimal" min="0" max="1000000000" step="any" value="'+(r.value||0)+'"></label><p class="muted">Objetivo: '+C.num(h.target)+' '+e(h.unit)+'</p>':'<label class="inline"><input name="done" type="checkbox" '+(r.value?'checked':'')+'> Completado</label>')+
 '<label class="inline"><input name="rest" type="checkbox" '+(r.rest?'checked':'')+'> Descanso justificado</label><label>Observaciones<textarea maxlength="3000" name="note">'+e(r.note||'')+'</textarea></label><div class="tool"><button class="primary">Guardar registro</button>'+button('Historial',actions('history',id))+'</div></form>');
}
function history(id){
 const h=st().habits.find(x=>x.id===id);if(!h)return;
 const from=C.shift(tt(),-29), dates=C.span(from<st().start?st().start:from,tt()).reverse();
 const rows=dates.flatMap(d=>{
 const v=C.planned(st(),d).find(x=>x.id===id);if(!v)return [];
 const r=C.record(st(),d,id);
 return ['<div><div class="between wrap"><strong>'+e(C.display(d))+'</strong><span class="chip">'+(r.rest?'Descanso':v.kind==='number'?C.num(r.value||0)+' / '+C.num(v.target)+' '+e(v.unit):r.value?'Completado':'Pendiente')+'</span></div>'+(r.note?'<p class="entry">'+e(r.note)+'</p>':'')+button('Ir al día',actions('history-day',d))+'</div>'];
 });
 dialog('Historial · '+h.versions.at(-1).name,'<p class="muted">Últimos 30 días. Para fechas anteriores, abre el calendario.</p><div class="stack">'+(rows.join('')||'<p>Sin días programados en este periodo.</p>')+'</div>');
}
function download(name,data,type){
 const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function csv(){
 const {from,to}=rangeData();
 const esc=(x)=>{let v=String(x??'');if(/^[=+\-@\t\r\n]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';};
 const rows=[['Fecha','Hábito','Categoría','Cantidad','Objetivo','Unidad','Descanso','Cumplimiento (%)','Observaciones']];
 for(const d of C.span(from,to))for(const h of C.planned(st(),d)){
 const r=C.record(st(),d,h.id), v=C.val(h,r);rows.push([d,h.name,C.cats[h.cat],r.value||0,h.target,h.unit,r.rest?'Sí':'No',v==null?'':Math.round(v*100),r.note||'']);
 }
 download('cleantes-estadisticas-'+to+'.csv','\ufeff'+rows.map(a=>a.map(esc).join(';')).join('\r\n'),'text/csv;charset=utf-8');
}
function ics(){
 const s=st(),d=tt(), clock=C.time(), dayNames=['SU','MO','TU','WE','TH','FR','SA'];
 const schedule=s.reminders.filter(x=>x.on).map(x=>({...x,days:x.day<0?[0,1,2,3,4,5,6]:[x.day]}));
 for(const h of s.habits){const v=h.versions.at(-1);if(!v.off&&v.reminder&&v.days.length)schedule.push({id:h.id,name:v.name,time:v.reminder,days:v.days});}
 if(!schedule.length){toast('No hay recordatorios activados.');return;}
 const esc=x=>String(x).replaceAll('\\','\\\\').replaceAll('\n','\\n').replaceAll('\r','').replaceAll(',','\\,').replaceAll(';','\\;');
 const blob=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Proyecto Cleantes//Recordatorios//ES','CALSCALE:GREGORIAN','BEGIN:VTIMEZONE','TZID:Europe/Madrid','BEGIN:DAYLIGHT','DTSTART:19700329T020000','RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU','TZOFFSETFROM:+0100','TZOFFSETTO:+0200','TZNAME:CEST','END:DAYLIGHT','BEGIN:STANDARD','DTSTART:19701025T030000','RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU','TZOFFSETFROM:+0200','TZOFFSETTO:+0100','TZNAME:CET','END:STANDARD','END:VTIMEZONE'];
 for(const ev of schedule){
 const start=C.span(d,C.shift(d,7)).find(k=>ev.days.includes(C.dow(k))&&(k>d||ev.time>=clock));
 blob.push('BEGIN:VEVENT','UID:cleantes-'+ev.id+'@cleantes.local','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d{3}/g,''),'DTSTART;TZID=Europe/Madrid:'+start.replaceAll('-','')+'T'+ev.time.replace(':','')+'00','DURATION:PT5M','RRULE:FREQ=WEEKLY;BYDAY='+ev.days.map(i=>dayNames[i]).join(','),'SUMMARY:'+esc(ev.name),'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0M','DESCRIPTION:'+esc(ev.name),'END:VALARM','END:VEVENT');
 }
 blob.push('END:VCALENDAR');const bytes=new TextEncoder();
 const folded=blob.map(line=>{let out='',len=0;for(const c of line){const n=bytes.encode(c).length;if(len+n>75){out+='\r\n ';len=1;}out+=c;len+=n;}return out;}).join('\r\n')+'\r\n';
 download('cleantes-recordatorios.ics',folded,'text/calendar;charset=utf-8');
}
async function systemNote(title,body){
 if(!('Notification' in window)||Notification.permission!=='granted')return false;
 try{
  const reg=await navigator.serviceWorker?.getRegistration();
  if(reg?.active)await reg.showNotification(title,{body,icon:'./icon-192.png'});
  else new Notification(title,{body,icon:'./icon-192.png'});
  return true;
 }catch{return false;}
}
function tick(){
 if(!st())return;
 const d=C.today(),clock=C.time();
 if(d!==tt()){
 const old=tt();vars.today=d;if(vars.date===old)vars.date=d;if(vars.month===old.slice(0,7))vars.month=d.slice(0,7);
 if(vars.tab==='hoy'&&!dlg.open)render();
 }
 const s=st(), records=s.reminders.filter(x=>x.on&&(x.day===-1||x.day===C.dow(d))).map(x=>({...x,key:'r'+x.id}));
 for(const h of C.planned(s,d))if(h.reminder&&!C.record(s,d,h.id).rest&&C.val(h,C.record(s,d,h.id))<1)records.push({time:h.reminder,name:h.name,key:'h'+h.id});
 const due=records.filter(x=>x.time===clock&&!(s.sent[d]||[]).includes(x.key));
 if(due.length){
 s.sent[d]??=[];s.sent[d].push(...due.map(x=>x.key));flush();
 const title=due.map(x=>x.name).join(' · ');
 toast('Recordatorio: '+title);void systemNote('Proyecto Cleantes',title);
 }
}
function selectDay(d){if(C.validDate(d)&&d<=tt()){vars.date=d;vars.month=d.slice(0,7);return true;}return false;}
function install(){
 if(vars.install){const i=vars.install;vars.install=null;void i.prompt();return;}
 dialog('Instalar Proyecto Cleantes','<div class="stack"><p><strong>Android:</strong> en Chrome, abre el menú y toca «Instalar aplicación» o «Añadir a pantalla de inicio».</p><p><strong>iPhone:</strong> en Safari, toca Compartir, luego «Añadir a pantalla de inicio» y confirma.</p><p><strong>Ordenador:</strong> busca el icono de instalación en la barra del navegador, si aparece.</p><p class="muted">Necesitas abrir la app alojada por HTTPS al menos una vez para usarla después sin conexión.</p></div>');
}
function sort(id,direction){
 const all=st().habits.filter(x=>!x.versions.at(-1).off).sort((a,b)=>a.versions.at(-1).order-b.versions.at(-1).order);
 const n=all.findIndex(h=>h.id===id),t=all[n+direction];if(n<0||!t)return;
 [all[n],all[n+direction]]=[all[n+direction],all[n]];
 all.forEach((h,i)=>{if(h.versions.at(-1).order!==i)rev(h.id,{order:i});});flush();render();
}
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('button');
 if(!b||!st())return;
 if(b.id==='theme'){st().profile.theme=st().profile.theme==='dark'?'light':'dark';flush();render();return;}
 const {action:a,key:k}=b.dataset;if(!a)return;
 switch(a){
 case 'tab':go(k);break;
 case 'filter':vars.filter=vars.filter==='all'?'open':'all';render();takeFocus(a,k);break;
 case 'check':{
  const d=activeDate(),h=C.planned(st(),d).find(x=>x.id===k),r=C.record(st(),d,k);
  if(h&&!r.rest){edit(k,d,{value:C.val(h,r)>=1?0:h.target});render();takeFocus(a,k);}break;
 }
 case 'record':recordDialog(k);break;
 case 'habit-new':editHabit();break;
 case 'habit-edit':editHabit(k);break;
 case 'archive':
  dialog('Eliminar hábito','<p>Dejará de aparecer a partir de hoy. Conservaremos el historial de los días anteriores.</p><div class="tool">'+button('Eliminar desde hoy',actions('do-archive',k),'danger')+button('Cancelar',actions('habit-edit',k))+'</div>');break;
 case 'do-archive':rev(k,{off:true});flush();dlg.close();render();toast('Hábito eliminado desde hoy.');break;
 case 'sort-up':case 'sort-down':sort(k,a==='sort-up'?-1:1);takeFocus(a,k);break;
 case 'history':history(k);break;
 case 'history-day':if(selectDay(k)){dlg.close();go('cal');}break;
 case 'pick-date':if(selectDay(k)){render();takeFocus(a,k);}break;
 case 'month':{
  const month=vars.month+'-01';
  vars.month=C.shift(month,k==='1'?32:-1).slice(0,7);render();takeFocus(a,k);break;
 }
 case 'day-journal':go('diario');break;
 case 'part':vars.part=k;render();takeFocus(a,k);break;
 case 'read-diary':if(selectDay(k)){const j=st().journal[k];vars.part=j?.m?.some(Boolean)?'m':'n';go('diario');}break;
 case 'range':vars.range=k;render();takeFocus(a,k);break;
 case 'fav':{const i=Number(k),s=st();s.favorites=s.favorites.includes(i)?s.favorites.filter(x=>x!==i):[...s.favorites,i];flush();render();takeFocus(a,k);break;}
 case 'library':vars.library=!vars.library;render();takeFocus(a,k);break;
 case 'permit':
  if(!('Notification' in window)||!window.isSecureContext){toast('Este navegador no ofrece avisos aquí. Usa el archivo de calendario.');break;}
  try{const p=await Notification.requestPermission();
  if(p==='granted'){const ok=await systemNote('Proyecto Cleantes','Avisos del dispositivo activados.');toast(ok?'Avisos activados.':'Permiso concedido, pero este navegador no pudo mostrar el aviso de prueba.');}
  else toast('Avisos sin permiso. Puedes usar el archivo de calendario.');}catch{toast('El navegador no permitió activar los avisos.');}break;
 case 'ics':ics();break;
 case 'csv':csv();break;
 case 'pdf':window.print();break;
 case 'backup':download('cleantes-copia-'+tt()+'.json',JSON.stringify(st(),null,2),'application/json');break;
 case 'import':q('#import-file')?.click();break;
 case 'install':install();break;
 case 'close':dlg.close();break;
 }
});
document.addEventListener('input',ev=>{
 const el=ev.target;
 if(!st())return;
 if(el.id==='diary-search'){diaryResults();return;}
 const i=el.dataset.journal;if(i===undefined)return;
 const d=vars.date, part=vars.part,j=st().journal[d]??={m:[],n:[]};
 j[part][Number(i)]=el.value;flush();
});
document.addEventListener('change',async ev=>{
 const el=ev.target;const a=el.dataset.change;if(!st())return;
 if(a==='date-diary'){if(selectDay(el.value))render();return;}
 if(a==='kind'){q('#quantity').hidden=el.value!=='number';return;}
 if(a==='virtue'){
 const d=el.dataset.date,x=st().virtues[d]??=[0,0,0,0];x[Number(el.dataset.key)]=Number(el.value);flush();return;}
 if(el.id==='import-file'){
 const file=el.files[0];if(!file)return;el.value='';
 try{if(file.size>15e6)throw Error('La copia supera los 15 MB.');const data=C.sanitize(JSON.parse(await file.text()));
 dialog('Restaurar copia','<p>Esta copia sustituirá los hábitos, diarios y ajustes actuales de este dispositivo. Exporta una copia de lo que tienes antes de sustituirlo si quieres conservarlo.</p><form data-form="restore"><div class="tool"><button class="primary">Sustituir por la copia</button>'+button('Cancelar',actions('close'))+'</div></form>');
 vars.restore=data;
 }catch(ex){toast('No se pudo importar: '+(ex instanceof SyntaxError?'JSON inválido.':ex.message));}
 }
});
document.addEventListener('submit',async ev=>{
 const form=ev.target,a=form.dataset.form;if(!a)return;ev.preventDefault();
 const f=new FormData(form), s=st();
 if(a==='restore'){
 vars.s=vars.restore;vars.restore=null;dlg.close();go('hoy');if(await flush())toast('Copia restaurada.');return;
 }
 if(a==='record'){
 const id=form.dataset.key,d=form.dataset.date,h=C.planned(s,d).find(x=>x.id===id);if(!h)return;
 const value=h.kind==='number'?C.safeNum(f.get('value')):f.has('done')?1:0;
 const saving=edit(id,d,{value,rest:f.has('rest'),note:String(f.get('note')||'').trim()});dlg.close();render();
 if(await saving)toast('Registro guardado.');return;
 }
 if(a==='habit'){
 const id=form.dataset.key||('u'+(crypto.randomUUID?.()||Date.now().toString(36))),p=s.habits.find(h=>h.id===id)?.versions.at(-1),kind=f.get('kind'),ds=f.getAll('day').map(Number);
 const name=String(f.get('name')||'').trim();
 if(!name||!ds.length){toast('Indica un nombre y al menos un día.');return;}
 if(!p&&s.habits.length>=500){toast('Has alcanzado el límite de 500 hábitos.');return;}
 const max=Math.max(-1,...s.habits.map(h=>h.versions.at(-1).order));
 rev(id,{name,cat:Number(f.get('cat')),order:p?.order??max+1,kind,target:kind==='number'?Math.max(.01,C.safeNum(f.get('target'))):1,
 unit:kind==='number'?String(f.get('unit')||'').trim():'',metric:kind==='number'?String(f.get('metric')||''):'',icon:f.get('icon'),color:f.get('color'),days:ds,reminder:f.get('reminder')||'',off:false});
 dlg.close();render();if(await flush())toast('Hábito guardado.');return;
 }
 if(a==='profile'){
 s.profile={name:String(f.get('name')||'').trim(),theme:f.get('theme')};
 const d=f.get('start');
 if(C.validDate(d)&&d<s.start&&d>=C.shift(tt(),-36525)){
  for(const h of s.habits)if(h.versions[0].from===s.start)h.versions[0].from=d;
  s.start=d;
 }
 }
 if(a==='reminders')s.reminders=s.reminders.map(x=>({...x,on:f.has(x.id+'-on'),time:C.validTime(f.get(x.id+'-time'))?f.get(x.id+'-time'):x.time}));
 render();if(await flush())toast('Preferencias guardadas.');
});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();vars.install=e;});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();});
window.addEventListener('pageshow',tick);
async function start(){
 let data;
 try{vars.db=await openDB();data=await access(false);vars.mode='db';}
 catch{try{data=JSON.parse(localStorage.getItem('cleantes-state'));vars.mode='local';}catch{vars.mode='memory';}}
 try{vars.s=data?C.sanitize(data):C.fresh();}catch{vars.s=C.fresh();toast('No se pudo leer el registro guardado. Puedes restaurar una copia JSON.');}
 if(!data)flush();render();if(vars.mode==='memory')toast('Este navegador no permite guardar. Exporta una copia antes de cerrar.');
 if(window.isSecureContext&&'serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
 tick();setInterval(tick,15000);
}
void start();
