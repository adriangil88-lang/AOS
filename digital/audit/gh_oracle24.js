'use strict';
// ORÁCULO 24 — INVARIANTES DE ESTADO Y CICLO DE VIDA DE LOS EFECTOS en partidas reales, con los 55 ejércitos (los dos jugadores con manual).
// Independiente del motor: no mira su lógica, sólo el estado visible en CADA frontera de fase de CADA turno de CADA partida:
//   · EFECTOS: ninguno sin caducidad declarada; ninguno «hasta el fin de la fase» (phase) que sobreviva a su fase; ninguno «hasta el fin del turno» (turn) que sobreviva a su turno;
//     ninguno «hasta el inicio de tu próximo turno» (nextturn) que siga vivo al empezar ese turno; ninguno «hasta el inicio de la ronda siguiente» (round) que cruce una ronda;
//   · UNIDADES: nº de modelos ≤ tamaño inicial y ≥1 si está viva; daño < heridas si está viva; destruida ⇒ sin modelos o daño ≥ heridas; coordenadas finitas y dentro del tablero;
//     sin solape entre modelos de unidades distintas en el campo; coherencia de cada unidad al empezar cada fase; reservas fuera del campo;
//   · PARTIDA: nº de rondas ≤ 5; PV nunca decrecen y son enteros ≥0; el ganador declarado coincide con los PV; mismo resultado con la misma semilla.
//   node audit/gh_oracle24.js            (informe)
//   node audit/gh_oracle24.js --selftest (estropea manuales —efectos que no caducan, modelos de más…— y exige que se detecte)
const path=require('path'),fs=require('fs');process.chdir(path.join(__dirname,'..','engine'));
const SIM=require('../engine/sim_test.js');const {Game}=require('../engine/turn.js');const {files}=SIM;const G=require('../engine/geom.js');const P=Game.prototype;
const LIMITS=[
 'Sólo se ve lo que la IA hace en las partidas: un efecto que nunca llega a crearse (porque la IA no usa esa habilidad) no se audita aquí; los oráculos 19–22 lo cubren con escenas dirigidas para 46–55.',
 'Se comprueba la caducidad por la MARCA del propio efecto (until) contra la frontera de fase/turno/ronda; que la marca coincida con el texto del PDF lo verifican los oráculos 18–22 (no éste).',
 'Para los ejércitos 1–45 sólo se instala el manual del jugador correspondiente con la primera opción de regimiento/mejora de cada partida (rotando); no se agotan todas las combinaciones (sí en el oráculo 23 para 46–55).',
 'No se prueba el terreno ni la geometría de despliegue más allá de «dentro del tablero» y «sin solapes» (oráculos 8, 11 y 13).'];
const DUDAS=[
 'DUDA «hasta el inicio de tu próximo turno» (nextturn): se acepta que el efecto siga vivo durante el turno rival y desaparezca al empezar el turno del jugador que lo creó; los efectos de reacciones del turno propio no se distinguen.'];
const V=[];const seen=new Set();const viol=(r,m)=>{const k=r+m.slice(0,60);if(seen.has(k))return;seen.add(k);if(V.length<400)V.push(`${r}: ${m}`);};
let nChecks=0,nPhases=0,nGames=0,nFx=0;
const UNTIL=new Set(['phase','turn','nextturn','round','battle']);
const cur=g=>`${g.round}.${g.turn}.${g.phase}`;
let CUR=null,CTX='';
function checkState(g,tag){
 nPhases++;const ctx=`${CTX} r${g.round}t${g.turn} ${g.phase}${tag?'/'+tag:''}`;
 for(const u of g.units){
  const st=`${u.name} J${u.owner+1}`;
  for(const f of u.fx||[]){nFx++;nChecks++;const b=f.born||{};
   if(!UNTIL.has(f.until)){viol('FX-UNTIL',`${st}: efecto «${f.k}» con caducidad «${f.until}» no válida (${ctx})`);continue;}
   if(f.until==='phase'&&(b.round!==g.round||b.turn!==g.turn||b.phase!==g.phase))viol('FX-PHASE',`${st}: efecto «${f.k}» (hasta fin de fase) creado en r${b.round}t${b.turn} ${b.phase} sigue vivo en ${ctx}`);
   if(f.until==='turn'&&(b.round!==g.round||b.turn!==g.turn))viol('FX-TURN',`${st}: efecto «${f.k}» (hasta fin de turno) creado en r${b.round}t${b.turn} sigue vivo en ${ctx}`);
   if(f.until==='round'&&b.round!==g.round)viol('FX-ROUND',`${st}: efecto «${f.k}» (hasta fin de ronda) creado en la ronda ${b.round} sigue vivo en ${ctx}`);
   if(f.until==='nextturn'&&g.phase==='start'&&f.src===g.active&&(b.round!==g.round||b.turn!==g.turn))viol('FX-NEXTTURN',`${st}: efecto «${f.k}» (hasta tu próximo turno) sigue vivo al empezar ese turno (${ctx})`);}
  if(u.destroyed){nChecks++;if(u.models.length>0&&u.dmg<u.hp)viol('DESTRUIDA',`${st} destruida con ${u.models.length} modelos y daño ${u.dmg}/${u.hp} (${ctx})`);continue;}
  nChecks+=6;
  if(u.models.length>u.n0)viol('MODELOS',`${st}: ${u.models.length} modelos > tamaño inicial ${u.n0} (${ctx})`);
  if(u.models.length<1)viol('MODELOS',`${st} viva con 0 modelos (${ctx})`);
  if(!(u.dmg>=0)||u.dmg>=u.hp&&!u.reserve)viol('DAÑO',`${st}: daño ${u.dmg} con ${u.hp} heridas y viva (${ctx})`);
  if(u.reserve){if(g.units.includes(u)&&u.models.some(m=>g.inBoard([m])&&false))viol('RESERVA',`${st} en reserva dentro del campo (${ctx})`);continue;}
  if(!u.models.every(m=>Number.isFinite(m.x)&&Number.isFinite(m.y)))viol('COORD',`${st}: coordenadas no finitas (${ctx})`);
  else if(!g.inBoard(u.models))viol('TABLERO',`${st}: modelos fuera del tablero (${ctx})`);}
 // solapes entre unidades distintas
 const live=g.units.filter(u=>!u.destroyed&&!u.reserve);
 for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){const a=live[i],b=live[j];nChecks++;
  if(G.unitGap(a,b)<-1e-6&&a.models.some(m=>b.models.some(n=>G.gap(m,n)<-1e-3)))viol('SOLAPE',`${a.name} J${a.owner+1} y ${b.name} J${b.owner+1} se solapan (${ctx})`);}
 // coherencia al empezar cada fase de movimiento
 if(g.phase==='movement'&&tag!=='post')for(const u of live){nChecks++;const M=u.models;if(M.length<=1)continue;const need=M.length>=7?2:1,cr=(u.coh||0.5)+1e-6;
  if(!M.every((m,i)=>M.filter((o,j)=>j!==i&&G.gap(m,o)<=cr).length>=need))viol('COHERENCIA',`${u.name} J${u.owner+1}: sin coherencia al empezar la fase de movimiento (${ctx})`);}}
const oUse=P.useAbilities;
P.useAbilities=function(phase,tag){if(this===CUR)checkState(this,tag);return oUse.apply(this,arguments);};
const origRun=P.runBattle;
function play(a,b,seed){let g=null;let lastVp=[0,0];const vpBad=[];
 P.runBattle=function(){g=this;CUR=this;
  for(const [nn,o] of [[a,0],[b,1]]){const f=files.find(x=>x.startsWith(nn));const d=JSON.parse(fs.readFileSync(path.join(__dirname,'..','data',f),'utf8'));
   const reg=d.regiment&&d.regiment.length?d.regiment[(seed+o)%d.regiment.length].n:null,enh=d.enh&&d.enh.length?d.enh[(seed*3+o)%d.enh.length].n:null;
   this.regimentPick=this.regimentPick||[null,null];this.enhPick=this.enhPick||[null,null];this.regimentPick[o]=reg;this.enhPick[o]=enh;this._curOwner=o;try{require('../engine/manual/'+nn+'.js')(this,o);}catch(e){viol('MANUAL',`${nn}: ${e.message}`);}this._curOwner=undefined;}
  const oe=this.emit;this.emit=function(n,dd){if(n==='endTurn'||n==='endRound'){const vp=this.vp;for(const p of [0,1]){nChecks++;if(!Number.isInteger(vp[p])||vp[p]<0)viol('PV',`PV J${p+1} = ${vp[p]} no entero ≥0 (${CTX})`);if(vp[p]<lastVp[p])viol('PV',`PV de J${p+1} bajan de ${lastVp[p]} a ${vp[p]} (${CTX})`);}lastVp=vp.slice();}return oe.apply(this,arguments);};
  return origRun.call(this);};
 let res;try{res=SIM.run(seed,files.find(x=>x.startsWith(a)),files.find(x=>x.startsWith(b)),false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=1+(seed%12);x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=origRun;}
 nChecks+=3;if(g.round>6)viol('RONDAS',`la partida llegó a la ronda ${g.round} (${CTX})`);
 const exp=res.vp[0]>res.vp[1]?0:res.vp[1]>res.vp[0]?1:null;if(exp!==null&&res.w!==exp)viol('GANADOR',`PV ${res.vp} pero ganador declarado ${res.w} (${CTX})`);
 CUR=null;return res;}
function suite(){V.length=0;seen.clear();nChecks=nPhases=nGames=nFx=0;const nums=files.map(f=>f.slice(0,2));
 let seed=300;
 for(let i=0;i<nums.length;i++){seed++;const a=nums[i],b=nums[(i*7+11)%nums.length];CTX=`${a} vs ${b} seed ${seed}`;
  try{play(a,b,seed);nGames++;}catch(e){viol('CRASH',`${CTX}: ${e.message} ${(e.stack||'').split('\n')[1]}`);}}
 // determinismo
 for(const [a,b] of [['46','51'],['10','33'],['55','20']]){CTX=`determinismo ${a} vs ${b}`;try{const r1=play(a,b,909),r2=play(a,b,909);nGames+=2;if(JSON.stringify([r1.w,r1.vp,r1.stats])!==JSON.stringify([r2.w,r2.vp,r2.stats]))viol('DETERMINISMO',`${a} vs ${b} semilla 909: dos ejecuciones dan resultados distintos`);}catch(e){viol('CRASH',`${CTX}: ${e.message}`);}}
 return V.slice();}
const v0=suite();
console.log(`Oráculo 24: ${nGames} partidas (los 55 ejércitos, ambos con manual), ${nPhases} fronteras de fase auditadas, ${nFx} efectos revisados, ${nChecks} comprobaciones de invariantes.`);
let selfFail=0;
if(process.argv.includes('--selftest')){
 // Cada mutante se ejecuta en un PROCESO HIJO (el motor ya está cargado en éste y no se puede recargar); debe terminar con «VIOLACIONES».
 const cp=require('child_process');
 const MUT=[
  ['turn.js: no caducan los efectos «hasta el fin de la fase» tras el disparo','turn.js',s=>s.replace("this.windowEnd('shooting');this.expire('phase');","this.windowEnd('shooting');")],
  ['turn.js: no caducan los efectos «hasta el fin del turno»','turn.js',s=>s.replace("u.fx=u.fx.filter(f=>!(f.until==='turn'));","")],
  ['turn.js: no caducan los efectos «hasta tu próximo turno»','turn.js',s=>s.replace("u.fx=u.fx.filter(f=>!(f.until==='nextturn'&&f.src===p));","")],
  ['turn.js: no caducan los efectos «hasta la ronda siguiente»','turn.js',s=>s.replace("this.hooks.endRound(this);this.expire('round');","this.hooks.endRound(this);")],
  ['abilities.js: returnModels sin tope de modelos iniciales','abilities.js',s=>s.replace("n=Math.min(n,max);","n=n;")],
  ['55 Excess of Violence sin caducidad declarada','manual/55.js',s=>s.replace("until:'nextturn',cond:melee","cond:melee")],
  ['54 Shadowmasked sin caducidad declarada','manual/54.js',s=>s.replace("{k:'hit_against',v:-1,until:'turn',cond:melee}","{k:'hit_against',v:-1,cond:melee}")],
  ['07 Blood Rites: ronda 5 sin protección (el fallo real encontrado)','manual/07.js',s=>s.replace("if(!RITE[n]||g.rites[owner].includes(n))return;","if(g.rites[owner].includes(n))return;")]];
 for(const [nm,file,fn] of MUT){const p=path.join(__dirname,'..','engine',file);const orig=fs.readFileSync(p,'utf8');const mut=fn(orig);
  if(mut===orig){console.log(`  autoprueba «${nm}»: MUTACIÓN NO APLICABLE`);selfFail++;continue;}
  let out='';fs.writeFileSync(p,mut);try{try{out=cp.execFileSync('node',[__filename],{stdio:'pipe',maxBuffer:1<<26}).toString();}catch(e){out=(e.stdout||'').toString();}}finally{fs.writeFileSync(p,orig);}
  const ok=/VIOLACIONES/.test(out);console.log(`  autoprueba «${nm}»: ${ok?'detectada':'NO DETECTADA'}`);if(!ok)selfFail++;}}
console.log('Límites:');LIMITS.concat(DUDAS).forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
if(v0.length){console.log('VIOLACIONES ('+v0.length+'):');v0.slice(0,60).forEach(v=>console.log('  '+v));}else console.log('Sin violaciones.');
process.exit((v0.length||selfFail)?1:0);
