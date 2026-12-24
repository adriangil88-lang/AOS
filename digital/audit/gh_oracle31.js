'use strict';
// ORÁCULO 31 — DADOS VISIBLES (norma del usuario: «todo lo que requiera tirada de dados debe verse rodar»).
// Instrumenta RNG.d6/d3 (de ahí cuelgan expr/nd6/roll) y Game.note durante partidas con un asiento «humano» (humanSeats + agente human:true que usa la IA para decidir y registra los avisos que la app mostraría).
// Cada tirada se atribuye a su línea de código (traza). Una tirada está CUBIERTA si (a) se hace con Game._rec activo (tabla de combate/dados registrados) o (b) tras ella se emite un aviso 'dice'/'table2'/'table'
// antes de acabar la ventana (ronda.turno.fase) en la que se hizo. Las tiradas sin cubrir al cerrar la ventana son «dado oculto».
// Violación: un sitio de código cuyas tiradas en partida humana NUNCA quedan cubiertas (0 de n).  Se listan también los sitios parcialmente cubiertos.
//   node audit/gh_oracle31.js [partidas=12]     node audit/gh_oracle31.js --selftest
const fs=require('fs'),path=require('path');const ROOT=path.join(__dirname,'..');
const S=require(ROOT+'/engine/sim_test.js'),T=require(ROOT+'/engine/turn.js'),AI=require(ROOT+'/engine/ai.js'),{RNG}=require(ROOT+'/engine/rng.js');
const V=[];const viol=(r,m)=>{if(V.length<300)V.push(`${r}: ${m}`);};
const LIMITS=['Un aviso de dados posterior y antes de la siguiente tirada de otro sitio da por cubiertas las anteriores aunque el aviso no las muestre; varias tiradas seguidas del mismo sitio se cubren con un solo aviso.',
 'El agente «humano» usa la IA para decidir (no hay persona): se audita lo que el motor AVISA, no lo que la UI pinta con esos avisos (eso lo cubre el oráculo 30 en el protocolo, no la animación 3D real).',
 'Solo se recorren las partidas jugadas (N configurable): un sitio de código no alcanzado en ellas no se evalúa.'];
const HASTA=(f)=>f;
let CUR=null;const sites=new Map();let pend=[],winKey='',notesTipo={};
function site(){const st=new Error().stack.split('\n').slice(3);for(const l of st){if(/_wrapDice|\bd[36](raw)?\b.*game\.js|game\.js.*\bd[36]\b/.test(l))continue;const m=l.match(/(engine[\\/][^:)]*):(\d+)/);if(m&&!/rng\.js/.test(m[1]))return m[1].replace(/\\/g,'/')+':'+m[2];}return '?';}
function reg(s,ok){let e=sites.get(s);if(!e){e={n:0,cub:0,oc:0};sites.set(s,e);}e.n++;if(ok)e.cub++;else e.oc++;}
function flush(){for(const s of pend)reg(s,false);pend=[];}
function instalar(opts){opts=opts||{};
 const d6=RNG.prototype.d6,d3=RNG.prototype.d3;const note=T.Game.prototype.note;
 RNG.prototype.d6=function(){const v=d6.call(this);if(CUR&&CUR.on){const s=site();if(pend.length&&pend.some(x=>x!==s)){flush();}if(CUR.g._rec)reg(s,true);else pend.push(s);}return v;};
 RNG.prototype.d3=function(){const v=d3.call(this);return v;}; // d3 llama a d6
 T.Game.prototype.note=function(kind,data,inv){if(CUR&&CUR.on&&!opts.sinAvisos&&(kind==='dice'||kind==='table2'||kind==='table')){for(const x of pend)reg(x,true);pend=[];}notesTipo[kind]=(notesTipo[kind]||0)+1;return note.apply(this,arguments);};
 return()=>{RNG.prototype.d6=d6;RNG.prototype.d3=d3;T.Game.prototype.note=note;};}
function juega(o,opts){const fa=S.files.find(f=>f.startsWith(o.nnA)),fb=S.files.find(f=>f.startsWith(o.nnB));const lv=['medium','medium'];let s=o.seed*7919%2147483646+1;
 const brains=lv.map((l,k)=>{const b=AI.loadBrain(l,true);let q=s+k*97;b.rng=()=>{q=(q*16807)%2147483647;return q/2147483647;};return b;});
 const ais=[AI.makeAgent(brains[0],null,0),AI.makeAgent(brains[1],null,1)];const seat=o.seat;
 const hum=Object.create(ais[seat]);hum.human=true;hum.notify=()=>{};const ag=[ais[0],ais[1]];ag[seat]=hum;
 const orig=T.Game.prototype.runBattle;const D=JSON.parse(fs.readFileSync(ROOT+'/data/'+fa));const D2=JSON.parse(fs.readFileSync(ROOT+'/data/'+fb));
 T.Game.prototype.runBattle=function(){const g=this;g.regimentPick=g.regimentPick||[D.regiment[0].n,D2.regiment[0].n];g.enhPick=g.enhPick||[D.enh[0].n,D2.enh[0].n];
  g._curOwner=0;require(ROOT+'/engine/manual/'+o.nnA+'.js')(g,0);g._curOwner=1;require(ROOT+'/engine/manual/'+o.nnB+'.js')(g,1);g._curOwner=undefined;
  const ph=g.useAbilities;g.useAbilities=function(){const k=g.round+'.'+g.turn+'.'+g.phase;if(k!==winKey){flush();winKey=k;}return ph.apply(this,arguments);};
  g.on('endTurn',()=>{flush();});return orig.call(this);};
 try{CUR={on:false,g:null};const r=S.run(o.seed,fa,fb,false,{agents:ag,deploy:true,onGame:g=>{CUR.g=g;CUR.on=true;g.cfg.gh=1;g.cfg.W=60;g.cfg.H=44;g.humanSeats=[seat];}});flush();return r;}
 finally{T.Game.prototype.runBattle=orig;if(CUR)CUR.on=false;}}
function correr(N,opts){sites.clear();pend=[];winKey='';notesTipo={};const nns=S.files.map(f=>f.slice(0,2));const undo=instalar(opts);let ok=0,err=0;
 try{for(let i=0;i<N;i++){const a=nns[(i*7+3)%nns.length];let b=nns[(i*11+17)%nns.length];if(b===a)b=nns[(i*11+18)%nns.length];
  if(process.env.PAR&&process.env.PAR!==a+','+b)continue;
  try{juega({nnA:a,nnB:b,seed:60+i,seat:i%2},opts);ok++;}catch(e){err++;viol('CRASH',`${a} vs ${b}: ${String(e.stack||e).split('\n').slice(0,+process.env.STK||3).join(' | ')}`);}}}
 finally{undo();}
 return{ok,err};}
function informe(){const ocultos=[],parc=[];let tot=0,cub=0;for(const [s,e] of sites){tot+=e.n;cub+=e.cub;if(e.cub===0)ocultos.push([s,e]);else if(e.oc)parc.push([s,e]);}
 return{ocultos,parc,tot,cub};}
function selftest(){const out=[];
 // M1: sin avisos de dados -> las tiradas fuera de _rec deben quedar ocultas
 correr(3,{sinAvisos:true});let r=informe();out.push(['sin avisos: detecta dados ocultos',r.ocultos.length>0]);
 // M2: tirada oculta inyectada en maxMove
 const dv=T.Game.prototype.maxMove;T.Game.prototype.maxMove=function(){this.rng.d6raw();return dv.apply(this,arguments);};
 try{correr(3,{sinAvisos:false});r=informe();out.push(['tirada oculta inyectada: se atribuye a un sitio sin cubrir',[...sites].some(([s,e])=>e.oc>0)]);}finally{T.Game.prototype.maxMove=dv;}
 // base sana: el informe no debe estar vacío de tiradas
 correr(3,{});r=informe();out.push(['control: hay tiradas medidas',r.tot>0]);
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||12);const t0=Date.now();const c=correr(N);const r=informe();
 console.log(`Oráculo 31: ${c.ok} partidas (${c.err} con fallo); ${r.tot} tiradas de d6 medidas en ${sites.size} sitios de código; ${r.cub} cubiertas (${(100*r.cub/Math.max(1,r.tot)).toFixed(1)} %); avisos: ${JSON.stringify(notesTipo)}; ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('Sitios con TODAS las tiradas sin cubrir:');for(const [s,e] of r.ocultos.sort((a,b)=>b[1].n-a[1].n))console.log(`  ${s}  ${e.n} tiradas`);
 console.log('Sitios parcialmente cubiertos (sospecha):');for(const [s,e] of r.parc.sort((a,b)=>b[1].oc-a[1].oc).slice(0,15))console.log(`  ${s}  ${e.cub}/${e.n}`);
 for(const [s,e] of r.ocultos)viol('DADO OCULTO',`${s}: ${e.n} tiradas sin aviso de dados/tabla`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.slice(0,80).forEach(v=>console.log('  '+v));}else console.log('Sin violaciones.');process.exit(V.length?1:0);}
