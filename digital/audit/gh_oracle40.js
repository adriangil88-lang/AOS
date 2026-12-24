'use strict';
// ORÁCULO 40 — TEXTO VISIBLE AL JUGADOR (lo que la app muestra en popups, opciones, tablas, avisos y registro).
// Juega partidas humanas (respuestas aleatorias, mismo paquete que la app) y revisa cada cadena que llegaría a pantalla:
//   T1 ninguna cadena contiene residuos de código: undefined, NaN, Infinity, [object, null como valor, ${ ó {0}, %s
//   T2 sin textos vacíos: título/texto de decisión, opciones, filas de tabla, avisos
//   T3 opciones de una lista/selección distinguibles: dos opciones con la misma etiqueta que designan unidades distintas deben llevar un diferenciador
//   T4 sin ruido de coma flotante (más de 4 decimales visibles, p. ej. 0.30000000000000004)
//   T5 longitud razonable de cada texto (≤ 700 caracteres) y de la lista de opciones (≤ 40 opciones)
//   T6 estructura de tablas: cada fila [etiqueta, valor] con valores escalares; valores numéricos finitos
//   T7 el texto de cada decisión corresponde a su tipo (tap nombra qué colocar; move/casualty nombran la unidad; yn pregunta algo)
//   T8 el registro (log) de la partida: sin líneas vacías, sin residuos T1/T4
//   node audit/gh_oracle40.js [pasos=150]     node audit/gh_oracle40.js --selftest
const O30=require('./gh_oracle30.js');const fs=require('fs');
const V=[];const viol=(r,m)=>{if(V.length<100&&!V.some(x=>x===`${r}: ${m}`))V.push(`${r}: ${m}`);};
const LIMITS=['Solo se revisa el texto que genera el motor (need/note/log); el HTML que arma app.js alrededor (botones fijos, rótulos) no se renderiza aquí: la prueba visual está en el oráculo 34 (Chromium).',
 'No se juzga la calidad de la traducción ni si el texto está en español o inglés: los nombres de reglas, unidades y habilidades se muestran con su nombre oficial en inglés a propósito (decisión de diseño).',
 'La detección de «null» y «undefined» es léxica: un nombre legítimo que los contenga fallaría como falso positivo (no hay ninguno hoy).',
 'Solo se recorren 5 parejas de ejércitos y 150 pasos de cada una con respuestas aleatorias; textos de habilidades que solo salen en situaciones raras no se ven (cubre el oráculo 38 por texto de reglas, no por ejecución).',
 'T3 exige diferenciador solo cuando las unidades designadas son distintas; opciones idénticas sin unidad (p. ej. dos dados con el mismo valor) se consideran equivalentes.'];
const BASURA=/undefined|\bNaN\b|Infinity|\[object|\bnull\b|\$\{|\{\d\}|%s|\bobject Object/;
const FLOTA=/\d+\.\d{5,}/;
function chk(ctx,s,regla,vacioOk){if(s===undefined||s===null){viol('T1 RESIDUO',`${ctx}: valor ${s}`);return;}const t=typeof s==='string'?s:String(s);if(!vacioOk&&!t.trim())viol('T2 VACÍO',`${ctx}: cadena vacía`);if(BASURA.test(t))viol('T1 RESIDUO',`${ctx}: «${t.slice(0,80)}»`);if(FLOTA.test(t))viol('T4 FLOTANTE',`${ctx}: «${t.slice(0,80)}»`);if(t.length>700)viol('T5 LONGITUD',`${ctx}: ${t.length} caracteres`);}
function revisa(d,ctx){const k=d.type;
 if(k==='note'){const x=d.data||{};
  if(d.kind==='table2'){chk(ctx+' título',x.title);if(!Array.isArray(x.rows)||!x.rows.length)viol('T6 TABLA',`${ctx}: tabla sin filas (${x.title})`);else x.rows.forEach((r,i)=>{if(!Array.isArray(r)||r.length!==2){viol('T6 TABLA',`${ctx}: fila ${i} de «${x.title}» no es [etiqueta, valor]`);return;}chk(`${ctx} «${x.title}» fila ${i} etiqueta`,r[0]);if(typeof r[1]==='object'&&r[1]!==null)viol('T6 TABLA',`${ctx}: fila ${i} de «${x.title}» tiene un valor no escalar`);else if(typeof r[1]==='number'&&!isFinite(r[1]))viol('T6 TABLA',`${ctx}: valor no finito en «${x.title}»`);else chk(`${ctx} «${x.title}» fila ${i}`,r[1],0,true);});}
  else if(d.kind==='auto'){chk(ctx+' aviso',x.text);if(x.name!==undefined)chk(ctx+' nombre',x.name);}
  else if(d.kind==='table'){for(const f of ['att','tgt','w']){chk(`${ctx} tabla ${f}`,x[f]);}for(const f of ['models','hit','wound','save']){if(x[f]!==null&&x[f]!==undefined&&!(typeof x[f]==='number'&&isFinite(x[f])))viol('T6 TABLA',`${ctx}: ${f}=${x[f]}`);}chk(ctx+' daño',x.dmg);}
  return;}
 chk(ctx+' texto',d.text);
 if(d.text&&d.text.length<3)viol('T2 VACÍO',`${ctx}: texto demasiado corto «${d.text}»`);
 if(d.items){if(d.items.length>40)viol('T5 LONGITUD',`${ctx}: ${d.items.length} opciones`);if(!d.items.length&&k!=='units')viol('T2 VACÍO',`${ctx}: lista sin opciones`);d.items.forEach((t,i)=>chk(`${ctx} opción ${i}`,t));
  if(d.units&&d.units.length===d.items.length){const seen={};d.items.forEach((t,i)=>{const u=d.units[i];if(!u)return;const prev=seen[t];if(prev!==undefined&&d.units[prev]&&d.units[prev].id!==u.id)viol('T3 AMBIGUA',`${ctx}: dos opciones «${t}» designan unidades distintas (id ${d.units[prev].id} e id ${u.id}) sin diferenciador`);else seen[t]=i;});}}
 if(k==='tap'&&!/Coloca|Despliega|Elige|Toca|Sitúa|Pon|Mueve|Selecciona|punto|Marca/i.test(d.text||''))viol('T7 TEXTO',`${ctx}: tap sin verbo claro «${d.text}»`);
 if((k==='move'||k==='casualty')&&d.unit&&d.text&&!String(d.text).includes(d.unit.name))viol('T7 TEXTO',`${ctx}: el texto «${d.text}» no nombra la unidad «${d.unit.name}»`);
 if(k==='yn'&&(!d.text||d.text.length<4))viol('T7 TEXTO',`${ctx}: pregunta sí/no sin texto`);
 for(const f of ['unit','from']){const u=d[f];if(u&&typeof u==='object'){chk(`${ctx} ${f}.name`,u.name);if(u.c&&(!isFinite(u.c.x)||!isFinite(u.c.y)))viol('T6 TABLA',`${ctx}: ${f} con posición no finita`);}}}
function juego(AOS,o,pasos,idx){const rnd=O30.rngf(o.seed*13+idx);const W=o.gh?60:30,Hh=o.gh?44:22;const answers=[];let r=AOS.playHuman(o,answers);let n=0,reint=0,ult=null;const logs=new Set();let tipos={};
 const log=r=>{(r.log||[]).forEach(l=>{if(logs.has(l))return;logs.add(l);if(!String(l).trim())viol('T8 LOG',`línea vacía`);if(BASURA.test(l))viol('T8 LOG',`${o.nnA}v${o.nnB}: «${String(l).slice(0,90)}»`);if(FLOTA.test(l))viol('T8 LOG',`${o.nnA}v${o.nnB} (flotante): «${String(l).slice(0,90)}»`);});};
 while(r.need&&n<pasos){const d=r.need;revisa(d,`${o.nnA}v${o.nnB} paso ${n} (${d.type}${d.kind?':'+d.kind:''})`);tipos[d.type+(d.kind?':'+d.kind:'')]=1;
  if(r.snap&&r.snap.label)chk(`${o.nnA}v${o.nnB} etiqueta de fase`,r.snap.label);
  const tx=d.type+'|'+d.text;if(d.type==='tap'){if(tx===ult)reint++;else reint=0;ult=tx;}else{reint=0;ult=null;}if(d.type==='tap'&&reint>40)break;
  answers.push(O30.respuesta(d,rnd,W,Hh,reint,r.snap));r=AOS.playHuman(o,answers);if(n%10===0)log(r);n++;}
 log(r);return{n,tipos:Object.keys(tipos)};}
function selftest(){const out=[];const t=(nombre,d,esp)=>{V.length=0;revisa(d,'t');out.push([nombre,esp?V.some(v=>v.startsWith(esp)):V.length===0]);};
 t('sano: sin violaciones',{type:'yn',text:'Timed Charges',unit:{id:1,name:'X'}});
 t('aviso automático sin nombre es válido (solo texto)',{type:'note',kind:'auto',data:{text:'Efecto automático: 2 de daño mortal'}});
 t('undefined detectado (T1)',{type:'list',text:'Elige undefined',items:['a','b'],units:[null,null]},'T1');
 t('NaN en tabla detectado (T1)',{type:'note',kind:'table2',data:{title:'T',rows:[['a','NaN']]}},'T1');
 t('[object Object] detectado (T1)',{type:'list',text:'Elige',items:['[object Object]'],units:[null]},'T1');
 t('texto vacío detectado (T2)',{type:'list',text:'  ',items:['a'],units:[null]},'T2');
 t('opción vacía detectada (T2)',{type:'list',text:'Elige uno',items:['a',''],units:[null,null]},'T2');
 t('opciones ambiguas detectadas (T3)',{type:'units',text:'Elige unidad',n:1,items:['Arkanaut Company (5/5)','Arkanaut Company (5/5)'],units:[{id:8,name:'A'},{id:9,name:'A'}]},'T3');
 t('opciones con diferenciador aceptadas',{type:'units',text:'Elige unidad',n:1,items:['Arkanaut Company (5/5) · en (40, 22)','Arkanaut Company (5/5) · en (50, 26)'],units:[{id:8,name:'A'},{id:9,name:'A'}]});
 t('flotante detectado (T4)',{type:'list',text:'Distancia 0.30000000000000004',items:['a'],units:[null]},'T4');
 t('texto largo detectado (T5)',{type:'yn',text:'x'.repeat(800)},'T5');
 t('fila de tabla mal formada (T6)',{type:'note',kind:'table2',data:{title:'T',rows:[['a','b','c']]}},'T6');
 t('valor no escalar en tabla (T6)',{type:'note',kind:'table2',data:{title:'T',rows:[['a',{x:1}]]}},'T6');
 t('move sin nombrar la unidad (T7)',{type:'move',text:'Mover',unit:{id:1,name:'Skywardens'}},'T7');
 // mutante de motor: la función de distinguir se anula (se prueba en vivo en el paquete)
 V.length=0;{const A=O30.cargar();const f=A.playHuman;A.playHuman=function(o,a){const r=f.call(this,o,a);if(r.need&&r.need.items&&r.need.units){r.need={...r.need,items:r.need.items.map(s=>s.replace(/ · .*$/,'')+' undefined')};}return r;};
  juego(A,{nnA:'15',nnB:'19',seed:41,seat:0,gh:1,levelA:'medium',levelB:'medium'},40,0);}out.push(['mutante de motor detectado en vivo',V.some(v=>/T1/.test(v))]);V.length=0;
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const P=+(process.argv.find(x=>/^\d+$/.test(x))||150);const AOS=O30.cargar();const PARES=[['06','20',1,1],['15','19',0,1],['03','09',0,0],['13','31',0,1],['51','03',1,1],['08','12',0,1],['40','27',1,0]];const tipos=new Set();let total=0;
 PARES.forEach(([a,b,seat,gh],i)=>{const r=juego(AOS,{nnA:a,nnB:b,seed:41+i,seat,gh,levelA:'medium',levelB:'medium'},P,i);total+=r.n;r.tipos.forEach(t=>tipos.add(t));console.log(`  ${a} vs ${b}${gh?' GH':' SH'}: ${r.n} decisiones revisadas`);});
 console.log(`Oráculo 40: ${total} decisiones/avisos revisados; tipos vistos: ${[...tipos].join(', ')}`);console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
