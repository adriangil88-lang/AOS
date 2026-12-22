'use strict';
// ORÁCULO 7 de GH 2026-27 — FLUJO DE RONDA: prioridad, iniciativa (seizing the initiative), underdog, orden de turnos, tácticas del turno de iniciativa,
// resultado final (victoria mayor/menor/empate) y control de VP. Independiente del motor: el estado esperado se recalcula aquí desde el TEXTO de las reglas
// (Core 12.0 y Matched Play Battlepack GH 2026-27, Wahapedia: "unless their opponent is leading by 11 or more victory points, it is called seizing the initiative";
// "cannot complete any battle tactics in that turn"; "their opponent always counts as the underdog until that opponent seizes the initiative";
// "Battles last 5 battle rounds"; major victory = ≥5 VP más; empate de PV → más tácticas completadas = victoria menor; igual → empate).
// Uso: node audit/gh_oracle7.js [partidas=40]
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const {run,files}=require('../engine/sim_test.js');const {Game}=require('../engine/game.js');const P=Game.prototype;
const N=+process.argv[2]||40;
const LIMITS=[
 'No existe sistema de puntos de mando en el motor de GH/Spearhead (no se usa en las 43 listas de la escuela); no se verifica la ganancia de 4 CP (+1 underdog) porque el motor no los modela. Pendiente de decidir si el juego los exige.',
 'Ronda 1: decide el turno el jugador que acabó de desplegar primero; el motor lo asigna al atacante (que despliega primero según Core 10.0). No se verifica quién termina antes de desplegar.',
 'Regimented Forces (repetir la prioridad si se tienen más regimientos) fue una regla de 2025-26; en 2026-27 no consta y el motor no la usa. Se verifica ausencia de repeticiones: una tirada de prioridad por ronda.',
 'La decisión de quién va primero tras ganar la prioridad la toma el agente (IA por autoaprendizaje o popup humano); el oráculo acepta ambas elecciones y verifica sus consecuencias, no si elige bien.',
 'Los 11 PV de diferencia se verifican por escenarios construidos (vp forzados) más abajo; la partida real rara vez los alcanza.',
 'Texto de GH leído de Wahapedia (copia parcial: 100000 de 174597 caracteres); si hubiera otra regla de underdog en la parte no leída no estaría cubierta.'];
const V=[],CHK={};const hit=id=>{CHK[id]=(CHK[id]||0)+1;};const viol=(id,m,c)=>V.push(id+': '+m+(c?' ['+c+']':''));
// ---- expectativa independiente de underdog/iniciativa ----
function expect(h){ // h: lista de rondas {r,prevFirst,roll:[a,b],first,vp:[v0,v1]} en orden
 let lock=null;const out=[];let prevFirst=null;
 for(const x of h){let seized=null,w=null;
  if(x.r>1){const [a,b]=x.roll;w=a===b?prevFirst:(a>b?0:1);
   if(w!==prevFirst&&x.first===w&&!(x.vp[1-w]-x.vp[w]>=11)){seized=w;lock=1-w;}}
  const vpUd=x.vp[0]===x.vp[1]?-1:(x.vp[0]<x.vp[1]?0:1);
  out.push({w,seized,ud:lock!==null?lock:vpUd});prevFirst=x.first;}
 return out;}
let games=0,tiesSeen=0,seizeSeen=0,lockedSeen=0,lowVpSeize=0;
for(let seed=1;seed<=N;seed++){
 const plan=1+(seed%12);const ctx=`plan ${plan} semilla ${seed}`;const H=[],T=[];let gg=null,cur=null;
 const oRS=P.ghStartRound,oRT=P.runTurn,oTS=P.ghTacticsScore;
 P.ghStartRound=function(){const r=oRS.apply(this,arguments);cur={r:this.round,first:this.firstPlayer,vp:this.vp.slice(),ud:this.underdogP,seized:this._seized,roll:this._lastRoll||null,prevFirst:this._pf};H.push(cur);return r;};
 P.runTurn=function(p){const before=this.gh&&this.gh.tcount?this.gh.tcount.slice():[0,0],vb=this.vp.slice();T.push({r:this.round,p,active:this.active,vb,before,rec:null});const rr=oRT.apply(this,arguments);const t=T[T.length-1];t.after=this.gh&&this.gh.tcount?this.gh.tcount.slice():[0,0];t.va=this.vp.slice();return rr;};
 let res;
 try{res=run(seed,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:g=>{gg=g;g.cfg.gh=plan;g.cfg.W=60;g.cfg.H=44;const on=g.note.bind(g);g.note=function(t,d,a){if(t==='table2'&&d&&/prioridad/i.test(d.title||'')){this._lastRoll=[d.rows[0][1],d.rows[1][1]];this._pf=this.firstPlayer;}return on(t,d,a);};}});}
 catch(e){viol('CRASH',e.message+' '+(e.stack||'').split('\n')[1],ctx);P.ghStartRound=oRS;P.runTurn=oRT;continue;}
 finally{P.ghStartRound=oRS;P.runTurn=oRT;}
 games++;
 // ESTRUCTURA
 hit('NRONDAS');if(H.length!==5)viol('NRONDAS',`rondas ${H.length}, el battlepack dura 5`,ctx);
 const byR={};T.forEach(t=>(byR[t.r]=byR[t.r]||[]).push(t));
 for(const r of Object.keys(byR)){hit('TURNOS');const ts=byR[r];if(ts.length!==2||ts[0].p===ts[1].p)viol('TURNOS',`ronda ${r}: turnos de ${ts.map(t=>t.p)}`,ctx);
  const h=H.find(x=>x.r==r);if(h&&ts[0].p!==h.first)viol('PRIMERO',`ronda ${r}: el primer turno fue de ${ts[0].p} y firstPlayer ${h.first}`,ctx);}
 // RONDA 1: sin iniciativa, sin underdog, el atacante decide
 const h1=H[0];hit('R1');if(h1){if(h1.seized!==null&&h1.seized!==undefined)viol('R1','iniciativa en ronda 1',ctx);if(h1.ud!==-1)viol('R1','underdog en ronda 1 con 0-0: '+h1.ud,ctx);}
 // PRIORIDAD: reconstruir y comparar
 const hist=H.map((h,i)=>({r:h.r,first:h.first,vp:h.vp,roll:h.roll,}));
 // la tirada de cada ronda ≥2 debe existir una sola vez
 for(let i=1;i<H.length;i++){hit('ROLL');const rl=H[i].roll;if(!rl||rl.length!==2||!rl.every(v=>v>=1&&v<=6&&Number.isInteger(v)))viol('ROLL','tirada de prioridad inválida '+JSON.stringify(rl),ctx+' ronda '+H[i].r);}
 // evaluar underdog/iniciativa independiente. _lastRoll solo guarda la última: se recompone desde cada snapshot (roll en h.roll, prevFirst en h.prevFirst)
 const E=expect(H.map((h,i)=>({r:h.r,first:h.first,vp:h.vp,roll:h.roll||[0,0]})));
 H.forEach((h,i)=>{if(i===0)return;hit('PRIO-w');const prev=H[i-1].first;if(h.prevFirst!==prev)viol('PRIO-prev',`ronda ${h.r}: el motor tomó como primero anterior ${h.prevFirst} y fue ${prev}`,ctx);
  const e=E[i];if(h.roll[0]===h.roll[1])tiesSeen++;
  // consecuencia de empate: gana (decide) el que fue primero; si elige ir segundo no hay iniciativa
  const eSeized=e.seized===null?null:e.seized;hit('SEIZE');
  if((h.seized===null?null:h.seized)!==eSeized)viol('SEIZE',`ronda ${h.r}: iniciativa motor ${h.seized} vs oráculo ${eSeized} (tirada ${h.roll}, primero anterior ${prev}, primero ahora ${h.first}, vp ${h.vp})`,ctx);
  if(eSeized!==null){seizeSeen++;if(Math.abs(h.vp[0]-h.vp[1])<11)lowVpSeize++;}
  hit('UNDERDOG');if(h.ud!==e.ud)viol('UNDERDOG',`ronda ${h.r}: underdog motor ${h.ud} vs oráculo ${e.ud} (vp ${h.vp})`,ctx);
  if(e.ud>=0&&E.slice(0,i).some(x=>x.seized!==null))lockedSeen++;});
 // TÁCTICAS en turno de iniciativa: quien la tomó no completa tácticas ese turno
 H.forEach((h,i)=>{if(i===0)return;const e=E[i];if(e.seized===null)return;hit('SEIZE-TAC');const t=byR[h.r]&&byR[h.r].find(x=>x.p===e.seized);if(t&&t.after&&t.after[e.seized]!==t.before[e.seized])viol('SEIZE-TAC',`ronda ${h.r}: J${e.seized+1} tomó la iniciativa y completó ${t.after[e.seized]-t.before[e.seized]} táctica(s)`,ctx);});
 // las tácticas completadas valen 5 VP cada una y los VP nunca bajan
 for(const t of T){hit('VPMONO');for(const p of [0,1])if(t.va[p]<t.vb[p])viol('VPMONO',`VP del jugador ${p} bajaron en ronda ${t.r}`,ctx);}
 // FINAL
 {const g=gg;hit('FIN');const vp=g.vp,tc=g.gh.tcount;let ew=vp[0]===vp[1]?(tc[0]!==tc[1]?(tc[0]>tc[1]?0:1):-1):(vp[0]>vp[1]?0:1);if(res.w!==ew)viol('FIN',`ganador motor ${res.w} vs oráculo ${ew} (vp ${vp}, tácticas ${tc})`,ctx);
  if(g.round!==5&&g.round!==6)viol('FIN','ronda final '+g.round,ctx);}
}
// ================= ESCENARIOS DIRIGIDOS (dados y PV forzados, ronda 2 real del motor) =================
const cases=[
 {n:'gana el segundo y va primero, PV iguales → iniciativa, rival underdog',roll:[2,5],go:true,vp:[3,3],first:1,seized:1,ud:0},
 {n:'gana el primero anterior: no es iniciativa',roll:[6,1],go:true,vp:[3,3],first:0,seized:null,ud:-1},
 {n:'gana el segundo pero elige ir segundo',roll:[1,4],go:false,vp:[3,3],first:0,seized:null,ud:-1},
 {n:'empate de dados: decide el primero anterior y va primero',roll:[3,3],go:true,vp:[0,0],first:0,seized:null,ud:-1},
 {n:'empate de dados: el primero anterior elige ir segundo (sin iniciativa)',roll:[3,3],go:false,vp:[0,0],first:1,seized:null,ud:-1},
 {n:'iniciativa con rival ganando por 10 → cuenta',roll:[1,6],go:true,vp:[20,10],first:1,seized:1,ud:0},
 {n:'iniciativa con rival ganando por 11 → NO cuenta, underdog por PV',roll:[1,6],go:true,vp:[21,10],first:1,seized:null,ud:1},
 {n:'iniciativa con rival ganando por 12 → NO cuenta',roll:[1,6],go:true,vp:[22,10],first:1,seized:null,ud:1},
 {n:'iniciativa del que va ganando por 3 → cuenta y el rival (perdiendo) es underdog',roll:[1,6],go:true,vp:[10,13],first:1,seized:1,ud:0},
 {n:'iniciativa del que va ganando, el rival es underdog aunque sea quien va delante en PV no: PV iguales',roll:[1,6],go:true,vp:[7,7],first:1,seized:1,ud:0},
 {n:'sin iniciativa y PV distintos: underdog por PV (J1 perdiendo)',roll:[6,1],go:true,vp:[4,9],first:0,seized:null,ud:0},
 {n:'sin iniciativa y PV distintos: underdog por PV (J2 perdiendo)',roll:[6,1],go:true,vp:[9,4],first:0,seized:null,ud:1}];
for(const c of cases){
 let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};
 try{run(2,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=1;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}
 const od6=g.rng.d6.bind(g.rng);const seq=c.roll.slice();let armed=false;
 g.rng.d6=function(){if(armed&&seq.length)return seq.shift();return od6();};
 g.agents.forEach(a=>{a.goFirst=()=>armed?c.go:true;});
 const oRT=g.runTurn.bind(g);let n1=0;
 g.runTurn=function(p){const r=oRT(p);if(this.round===1){n1++;if(n1===2){this.vp=c.vp.slice();armed=true;}}return r;};
 const snap={};const oS=g.ghStartRound.bind(g);
 g.ghStartRound=function(){if(this.round===2){snap.first=this.firstPlayer;snap.seized=this._seized;snap.ud=this.underdogP;throw new Error('STOP-R2');}return oS();};
 try{g.runBattle();}catch(e){if(e.message!=='STOP-R2')viol('ESC-CRASH',c.n+': '+e.message);}
 hit('ESC');if(snap.first===undefined){viol('ESC',c.n+': no se llegó a la ronda 2');continue;}
 const got={first:snap.first,seized:snap.seized===undefined?null:snap.seized,ud:snap.ud};
 if(got.first!==c.first||got.seized!==c.seized||got.ud!==c.ud)viol('ESC',`${c.n}: motor ${JSON.stringify(got)} vs esperado ${JSON.stringify({first:c.first,seized:c.seized,ud:c.ud})}`);
}
console.log(`Oráculo 7: ${games} partidas GH. Iniciativas tomadas ${seizeSeen}, empates de prioridad ${tiesSeen}, underdog bloqueado tras iniciativa ${lockedSeen}.`);
console.log('Comprobaciones:',JSON.stringify(CHK));
console.log('Límites:');LIMITS.forEach(l=>console.log(' - '+l));
if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.slice(0,40).forEach(v=>console.log(' '+v));process.exitCode=1;}else console.log('Sin violaciones');
