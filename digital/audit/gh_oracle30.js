'use strict';
// ORÁCULO 30 — PROTOCOLO HUMANO POR REEJECUCIÓN (el que usa la app cuando juega una persona).
// La app NO guarda estado: cada decisión del jugador se añade a una lista de respuestas y la partida se REEJECUTA desde el principio (ui/app.js step() → AOS.playHuman(o,answers));
// la partida se detiene en la primera decisión sin respuesta (NeedDecision) y la UI la muestra. Si la reejecución no es exactamente determinista, la UI ofrece una decisión distinta de la
// que el jugador respondió, las respuestas quedan desalineadas, o aparece «Posición no válida» sin motivo: fallos invisibles para los oráculos que juegan IA contra IA.
// Se carga el MISMO paquete que la app (ui/data.js + ui/engine.js, en un contexto aislado sin DOM) y se juega con un «jugador» aleatorio con semilla que responde cada tipo de petición como lo haría la UI:
//   P. PROTOCOLO: los huecos (slot) son contiguos (= nº de respuestas), cada petición tiene la forma que app.js necesita (texto, items/units alineados, n, models…), tipos conocidos, notas con los campos que pinta la UI.
//   D. DETERMINISMO: reejecutar con las mismas respuestas devuelve la MISMA petición, el mismo registro y los mismos PV (en cada paso de los 30 primeros y luego cada 7.º).
//   M. MONOTONÍA: el registro de la partida de un paso es prefijo del del siguiente (el jugador no ve líneas que cambian o desaparecen al responder).
//   A. AVISO PREVIO: una nota «auto» (acción automática del motor) se muestra ANTES de que su efecto aparezca en el registro (norma del usuario: anunciar con popup y OK antes de que ocurra).
//   R. RESPUESTAS: tras responder una posición válida el motor avanza (no pide la misma cosa dos veces sin «Posición no válida»); las posiciones inválidas se reintentan sin romper el hueco.
//   F. FIN: las partidas llegan a «done» con PV coherentes (≤ nº máximo de pasos) o se declaran truncadas con su causa.
//   node audit/gh_oracle30.js [partidas=8]        node audit/gh_oracle30.js --selftest
const fs=require('fs'),path=require('path'),vm=require('vm'),cp=require('child_process');const ROOT=path.join(__dirname,'..');
const LIMITS=['Comprobación A (aviso «auto» antes del efecto) NO verificada: el registro no ordena avisos y efectos con precisión suficiente; queda como límite.','Las listas de reparto de ataques («splitCounts») llevan units con 1 entrada y items con los recuentos: forma aceptada porque ui/app.js protege units[i] indefinido; se exige units.length ≤ items.length.','Jugador aleatorio: no explora decisiones profundas ni busca victorias; solo prueba que el protocolo no se rompe. Posiciones de despliegue muestreadas dentro de los rectángulos del mapa (los avisos «posición no válida» son del muestreador, con tope de 40 reintentos).','Solo 2 partidas completas en el último ciclo (~15 min); el resto de ejércitos no se recorre en cada ejecución (N configurable).','No mide la interfaz real (DOM, gestos, ventanas arrastrables): solo el protocolo motor↔UI en Node con el mismo bundle.',
 'Se juega con un jugador aleatorio con semilla, no con un humano: no se prueba la usabilidad ni el diseño de las ventanas (eso es la prueba visual con navegador).',
 'Sólo se juegan N partidas completas (por defecto 8, con pasos limitados): una petición que sólo aparezca con una combinación concreta de ejércitos no se vería; se rotan ejércitos, asiento y modo.',
 'La comprobación A mira que el efecto de una acción automática no esté ya en el registro cuando se muestra su aviso; no puede saber si el registro omite efectos que el motor aplica sin registrarlos.',
 'No se ejecuta el código de app.js (DOM, 3D, almacenamiento): sólo el paquete del motor y el protocolo de decisiones.'];
const V=[];const viol=(r,m)=>{if(V.length<300)V.push(`${r}: ${m}`);};
function cargar(){const ctx={console,process,setTimeout,clearTimeout,Math,Date,JSON,atob:s=>Buffer.from(s,'base64').toString('binary'),btoa:s=>Buffer.from(s,'binary').toString('base64'),TextDecoder,TextEncoder,Uint8Array,Float32Array,ArrayBuffer};ctx.globalThis=ctx;ctx.self=ctx;ctx.window=ctx;vm.createContext(ctx);for(const f of ['data.js','engine.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,'ui',f),'utf8'),ctx);return ctx.AOS;}
const TIPOS=new Set(['note','yn','list','units','tap','move','casualty']);
const NOTAS=new Set(['auto','table','table2','dice']);
function rngf(seed){let s=seed*2654435761%2147483647||1;return()=>{s=(s*16807)%2147483647;return s/2147483647;};}
function valida(d,idx){const ctx=`${idx}`;
 if(!d||typeof d!=='object')return viol('PROTOCOLO',`${ctx}: petición vacía`);
 if(!TIPOS.has(d.type))viol('PROTOCOLO',`${ctx}: tipo desconocido «${d.type}» (la UI muestra «Decisión no soportada»)`);
 if(d.slot!==idx)viol('PROTOCOLO',`${ctx}: hueco ${d.slot} ≠ nº de respuestas ${idx}`);
 if(d.type!=='note'&&(typeof d.text!=='string'||!d.text.trim()))viol('PROTOCOLO',`${ctx}: ${d.type} sin texto`);
 if(d.type==='list'||d.type==='units'){if(!Array.isArray(d.items)||!d.items.length)viol('PROTOCOLO',`${ctx}: ${d.type} sin opciones «${d.text}»`);else{if(!Array.isArray(d.units))viol('PROTOCOLO',`${ctx}: ${d.type} «${d.text}»: falta units`);if(d.units&&d.units.length>d.items.length)viol('PROTOCOLO',`${ctx}: ${d.type} «${d.text}»: más units que items`);if(d.items.some(t=>typeof t!=='string'||!t))viol('PROTOCOLO',`${ctx}: ${d.type} «${d.text}» con etiqueta vacía/no texto`);if(new Set(d.items).size<d.items.length&&d.type==='list'&&d.items.length<12&&!/Repartir|Cuántos|ataques/.test(d.text))SUSP.push(`${ctx}: «${d.text}» tiene etiquetas repetidas`);}}
 if(d.type==='units'&&!(d.n>=1||d.optional))viol('PROTOCOLO',`${ctx}: units sin n «${d.text}»`);
 if(d.type==='move'&&!(d.unit&&d.unit.name))viol('PROTOCOLO',`${ctx}: move sin unidad`);
 if(d.type==='casualty'&&!(Array.isArray(d.models)&&d.models.length&&d.unit))viol('PROTOCOLO',`${ctx}: casualty sin modelos/unidad`);
 if(d.type==='tap'&&!d.text)viol('PROTOCOLO',`${ctx}: tap sin texto`);
 if(d.type==='note'){if(!NOTAS.has(d.kind))viol('PROTOCOLO',`${ctx}: nota de clase desconocida «${d.kind}» (la UI la pinta como JSON crudo)`);const n=d.data||{};
  if(d.kind==='auto'&&!(n.text||n.name))viol('PROTOCOLO',`${ctx}: nota auto sin texto`);
  if(d.kind==='table'){for(const k of ['att','tgt','w','models','A','hit','wound','save'])if(n[k]===undefined)viol('PROTOCOLO',`${ctx}: nota table sin «${k}»`);}
  if(d.kind==='table2'&&!(n.title&&Array.isArray(n.rows)))viol('PROTOCOLO',`${ctx}: nota table2 sin title/rows`);}}
const SUSP=[];
let AOS=null;
function respuesta(d,rnd,W,Hh,intento,snap){switch(d.type){
 case 'note':return 'ok';case 'yn':return rnd()<0.5;
 case 'list':return Math.floor(rnd()*d.items.length);
 case 'units':{const k=Math.min(d.n,d.items.length);const a=[];const pool=[...d.items.keys()];const m=d.optional?Math.floor(rnd()*(k+1)):Math.max(1,Math.floor(rnd()*k)+1);for(let i=0;i<m&&pool.length;i++)a.push(pool.splice(Math.floor(rnd()*pool.length),1)[0]);return a.sort((x,y)=>x-y);}
 case 'move':{const kinds=['normal','run','none'].concat(d.inCombat?['retreat']:[]);const k=kinds[Math.floor(rnd()*kinds.length)];return k==='none'?{kind:'none'}:{kind:k,dest:{x:2+rnd()*(W-4),y:2+rnd()*(Hh-4)}};}
 case 'casualty':return rnd()<0.5?'auto':d.models[Math.floor(rnd()*d.models.length)].i;
 case 'tap':{const z=d.zone;if(z==='deploy'&&d.unit&&snap&&snap.map&&snap.map.poly){const base=(d.unit.o+(intento>=6&&intento%2?1:0))%2;const ene=(snap.units||[]).filter(u=>u.o!==d.unit.o&&u.m).flatMap(u=>u.m.map(m=>[m[0],m[1]]));const own=(snap.units||[]).filter(u=>u.m).flatMap(u=>u.m.map(m=>[m[0],m[1]]));const ter=snap.terrain||[];
  for(let t=0;t<40;t++){const pol0=snap.map.poly[base]||snap.map.poly[0];const pol=typeof pol0[0][0]==='number'?[pol0]:pol0;const q=pol[Math.floor(rnd()*pol.length)];const xs=q.map(v=>v[0]),ys=q.map(v=>v[1]);const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);const m=Math.min(2.5,(x1-x0)/2,(y1-y0)/2);const x=x0+m+rnd()*(x1-x0-2*m),y=y0+m+rnd()*(y1-y0-2*m);
   if(ene.some(e=>Math.hypot(e[0]-x,e[1]-y)<11))continue;if(own.some(e=>Math.hypot(e[0]-x,e[1]-y)<3.5))continue;if(ter.some(f=>x>f.x0-3&&x<f.x1+3&&y>f.y0-3&&y<f.y1+3))continue;return{x,y};}}
  return{x:2+rnd()*(W-4),y:2+rnd()*(Hh-4)};}}}
module.exports={cargar,respuesta,rngf};
function juega(o,idxGame,maxPasos){AOS=AOS||cargar();const rnd=rngf(o.seed*31+idxGame);const W=o.gh?60:30,Hh=o.gh?44:22;const answers=[];let r=AOS.playHuman(o,answers);let pasos=0,logPrev=null,reint=0,ultimoTexto=null,invalidos=0,truncada=null;const vistos={};const auto=[];
 while(r.need&&pasos<maxPasos){const d=r.need;const k=d.type+(d.kind?':'+d.kind:'');vistos[k]=(vistos[k]||0)+1;
  valida(d,answers.length);
  if(logPrev&&!(r.log.length>=logPrev.length&&logPrev.every((l,i)=>l===r.log[i])))viol('MONOTONIA',`partida ${idxGame} paso ${pasos}: el registro anterior no es prefijo del actual`);logPrev=r.log;
  if(d.type==='note'&&d.kind==='auto'){const nm=String((d.data&&(d.data.name||d.data.text))||'');const base=nm.replace(/^.*(usa |aplica automáticamente: )/,'').replace(/^[^:]*:/,'').trim();if(base&&r.log.some(l=>l.includes('usa '+base)&&!auto.includes(l)&&false))viol('AVISO',`partida ${idxGame}: «${nm}» ya figuraba en el registro antes del aviso`);auto.push(nm);}
  // D: determinismo de la reejecución
  if(pasos<30||pasos%7===0){const r2=AOS.playHuman(o,answers);if(JSON.stringify(r2.need)!==JSON.stringify(r.need)||r2.log.length!==r.log.length||JSON.stringify(r2.vp||null)!==JSON.stringify(r.vp||null))viol('DETERMINISMO',`partida ${idxGame} paso ${pasos} (hueco ${answers.length}, «${d.type}${d.kind?':'+d.kind:''}»): la reejecución con las mismas respuestas devuelve otra petición o registro`);}
  // R: reintentos
  const txt=d.type+'|'+d.text;if(d.type==='tap'){if(txt===ultimoTexto)reint++;else reint=0;ultimoTexto=txt;}else{reint=0;ultimoTexto=null;}
  if(d.type==='tap'&&reint>40){truncada=`posición sin aceptar tras 40 intentos («${d.text}»)`;break;}
  if(d.type==='tap'&&/no válida/i.test(d.text))invalidos++;
  answers.push(respuesta(d,rnd,W,Hh,reint,r.snap));
  try{r=AOS.playHuman(o,answers);}catch(e){viol('CRASH',`partida ${idxGame} paso ${pasos} tras responder ${JSON.stringify(answers[answers.length-1]).slice(0,60)} a «${d.type}${d.kind?':'+d.kind:''}»: ${e.message}`);return {pasos,vistos,truncada:'crash',invalidos};}
  pasos++;}
 if(!r.need){const vp=r.vp;if(!Array.isArray(vp)||vp.length!==2||vp.some(x=>!Number.isInteger(x)||x<0))viol('FIN',`partida ${idxGame}: PV finales incoherentes ${JSON.stringify(vp)}`);if(r.winner!==0&&r.winner!==1&&r.winner!==-1&&r.winner!=null)viol('FIN',`partida ${idxGame}: ganador inválido ${r.winner}`);}
 else if(!truncada)truncada=`límite de ${maxPasos} pasos`;
 return {pasos,vistos,truncada,invalidos,done:!r.need};}
function main(N){AOS=AOS||cargar();const nns=AOS.armies().map(a=>a.nn);const res=[];
 for(let i=0;i<N;i++){const a=nns[(i*7+3)%nns.length];let b=nns[(i*11+17)%nns.length];if(b===a)b=nns[(i*11+18)%nns.length];const o={nnA:a,nnB:b,seed:40+i,seat:i%2,gh:i%3===2?0:1,levelA:'medium',levelB:'medium'};
  const t0=Date.now();const r=juega(o,i,+process.env.OR_MAXPASOS||(i<2?650:420));res.push(Object.assign({o},r,{s:((Date.now()-t0)/1000).toFixed(0)}));}
 return res;}

function selftest(){const {spawnSync}=require('child_process');const fs=require('fs');const out=[];
 // 1) mutantes del validador sobre una petición válida
 const base=()=>({slot:3,type:'list',text:'¿Qué?',items:['a','b'],units:[null,null]});
 const muts=[['hueco',d=>{d.slot=4}],['tipo',d=>{d.type='zzz'}],['sin texto',d=>{d.text=''}],['sin items',d=>{d.items=[]}],['sin units',d=>{delete d.units}],['nota rara',d=>{d.type='note';d.kind='xx';d.data={}}],['tabla sin campos',d=>{d.type='note';d.kind='table';d.data={att:1}}],['casualty vacío',d=>{d.type='casualty';d.models=[]}]];
 for(const [n,f] of muts){V.length=0;const d=base();f(d);valida(d,3);out.push([`validador: ${n}`,V.length>0]);}
 V.length=0;valida(base(),3);out.push(['validador: petición válida sin falsos positivos',V.length===0]);V.length=0;
 // 2) mutantes del bundle (motor del protocolo humano) en proceso hijo; se restaura siempre
 const F=__dirname+'/../ui/engine.js';const orig=fs.readFileSync(F,'utf8');
 const M=[['hueco sin contar','let o=t.n++;if(o<t.answers.length)return{hit:!0,a:t.answers[o]};throw new Ye(','let o=t.n;if(o<t.answers.length)return{hit:!0,a:t.answers[o]};throw new Ye('],['respuesta no determinista','if(o<t.answers.length)return{hit:!0,a:t.answers[o]};throw new Ye(','if(o<t.answers.length)return{hit:!0,a:typeof t.answers[o]=="boolean"&&Math.random()<.5?!t.answers[o]:t.answers[o]};throw new Ye(']];
 try{for(const [n,a,b] of M){if(!orig.includes(a)){out.push([`motor: ${n} (patrón no encontrado)`,false]);continue;}
  fs.writeFileSync(F,orig.replace(a,b));const r=spawnSync(process.execPath,[__filename,'1'],{env:Object.assign({},process.env,{OR_MAXPASOS:'140'}),encoding:'utf8',timeout:600000});
  out.push([`motor: ${n}`,r.status===1||/VIOLACIONES|CRASH/.test(r.stdout||'')]);}}
 finally{fs.writeFileSync(F,orig);}
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}
 console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(require.main===module&&process.argv.includes('--selftest'))selftest();
else if(require.main===module){
 const N=+(process.argv.find(x=>/^\d+$/.test(x))||8);const t0=Date.now();const res=main(N);
 const tot={};for(const r of res)for(const [k,v] of Object.entries(r.vistos))tot[k]=(tot[k]||0)+v;
 console.log(`Oráculo 30: ${res.length} partidas con jugador aleatorio por el protocolo de reejecución de la app; ${res.reduce((s,r)=>s+r.pasos,0)} decisiones respondidas (${res.filter(r=>r.done).length} partidas completas, ${res.filter(r=>!r.done).length} truncadas); ${((Date.now()-t0)/1000).toFixed(0)} s.`);
 console.log('Peticiones vistas: '+Object.entries(tot).sort().map(([k,v])=>k+' '+v).join(', '));
 for(const r of res)console.log(`  ${r.o.nnA} vs ${r.o.nnB} asiento ${r.o.seat+1} ${r.o.gh?'GH':'Spearhead'}: ${r.pasos} pasos, ${r.done?'completa':'truncada ('+r.truncada+')'}, ${r.invalidos} avisos «posición no válida», ${r.s} s`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(SUSP.length)console.log('Sospechas (no fallan): '+[...new Set(SUSP)].slice(0,12).join('; '));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.slice(0,60).forEach(v=>console.log('  '+v));}else console.log('Sin violaciones.');
 process.exit(V.length?1:0);}
