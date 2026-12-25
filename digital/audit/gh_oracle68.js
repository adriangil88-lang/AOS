'use strict';
// ORÁCULO 68 — CORE 27.0 ORDEN DE MODIFICADORES y 29.0/30.0 REGLAS CONTRADICTORIAS / ORDEN DE EFECTOS (pruebas dirigidas, valores esperados escritos desde el texto del PDF).
//  27.0: 1.º fijar, 2.º multiplicar/dividir, 3.º sumar/restar; ninguna característica baja de 1 (Rend de 0); los aleatorios se generan ANTES de modificar.
//  30.0: los efectos pasivos del jugador activo se aplican más recientemente que los del rival y estos que los neutrales; entre fijados contradictorios gana el más reciente.
//   node audit/gh_oracle68.js | --selftest
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const {files}=S;const {Game}=require('../engine/game.js');const P=Game.prototype;
const LIMITS=['Solo se prueba el Daño (dmgVal) y el cálculo de fijados contradictorios (fx); el orden fijar→sumar de Ataques y Rend lo recorre el oráculo 10 en partidas, y no hay en los datos efectos que multipliquen/dividan una característica (se declara: si aparecieran, habría que implementarlos).',
 'El «mínimo 1» del Daño se prueba; el de Ataques con fijado lo cubre el código (Math.max) pero no una prueba directa porque exige montar un ataque completo.',
 'Los neutrales (habilidades de terreno sin dueño) se prueban solo con efectos sin propietario (own indefinido), no con cada terreno concreto.'];
const V=[];const viol=(r,m)=>{if(V.length<40&&!V.includes(r+': '+m))V.push(r+': '+m);};let mutant='';
function mk(seed,fa,fb){let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};try{S.run(seed,fa,fb,false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=0;}});}finally{P.runBattle=o;}return g;}
function run(){const g=mk(8801,files[0],files[5]);const u=g.live().find(x=>x.owner===0&&x.weapons&&x.weapons.length);const t=g.live().find(x=>x.owner===1);
 const w={n:'Prueba',k:'melee',a:'1',h:'4+',w:'4+',r:'0',d:'2',ab:''};
 const clear=()=>{u.fx=u.fx.filter(f=>!/^(dmg|dmgSet)$/.test(f.k));u.chargedTurn=null;};
 const dv=(rngVal)=>{const e=g.rng.expr;g.rng.expr=()=>rngVal;try{return g.dmgVal(u,t,w,'melee',{});}finally{g.rng.expr=e;}};
 // fijar y luego sumar: set 3, +1 → 4 (no 3, no 5)
 clear();u.fx.push({k:'dmgSet',set:3,until:'battle'},{k:'dmg',v:1,until:'battle'});let r=dv(2);if(r!==4)viol('M1',`fijar 3 y sumar 1 dio ${r}, esperado 4`);
 // restar no baja de 1
 clear();u.fx.push({k:'dmg',v:-5,until:'battle'});r=dv(2);if(r!==1)viol('M2',`Daño 2 −5 dio ${r}, esperado 1`);
 // aleatorio se genera antes y luego se modifica: expr→4, +1 → 5
 clear();u.fx.push({k:'dmg',v:1,until:'battle'});r=dv(4);if(r!==5)viol('M3',`Daño aleatorio 4 +1 dio ${r}, esperado 5`);
 // fijar a 3 y Charge (+1 Damage) con carga: 4 (el +1 se suma DESPUÉS de fijar)
 clear();w.ab='Charge (+1 Damage)';u.chargedTurn=g.round*10+g.turn;u.fx.push({k:'dmgSet',set:3,until:'battle'});r=dv(2);if(r!==4)viol('M4',`fijar 3 + Charge(+1) dio ${r}, esperado 4`);
 u.chargedTurn=null;r=dv(2);if(r!==3)viol('M5',`fijar 3 sin cargar dio ${r}, esperado 3`);w.ab='';
 // 30.0: fijados contradictorios: gana el del jugador activo > rival > neutral; entre iguales el último
 clear();g.active=0;u.fx=u.fx.filter(f=>f.k!=='tstSet');
 const ask=(arr)=>{u.fx=u.fx.filter(f=>f.k!=='tstSet');for(const [own,v] of arr)u.fx.push({k:'tstSet',set:v,own,until:'battle'});return g.fx(u,'tstSet',{}).set;};
 g.active=0;let s=ask([[0,'A'],[1,'R']]);if(s!=='A')viol('O1',`activo vs rival: ganó ${s}, esperado A (activo)`);
 s=ask([[1,'R'],[0,'A']]);if(s!=='A')viol('O2',`orden inverso: ganó ${s}, esperado A`);
 s=ask([[1,'R'],[undefined,'N']]);if(s!=='R')viol('O3',`rival vs neutral: ganó ${s}, esperado R`);
 s=ask([[undefined,'N'],[0,'A'],[1,'R']]);if(s!=='A')viol('O4',`neutral+activo+rival: ganó ${s}, esperado A`);
 g.active=1;s=ask([[0,'A'],[1,'R']]);if(s!=='R')viol('O5',`con jugador 1 activo ganó ${s}, esperado R`);
 s=ask([[0,'X'],[0,'Y']]);if(s!=='Y')viol('O6',`mismo nivel: ganó ${s}, esperado el más reciente (Y)`);
 clear();u.fx=u.fx.filter(f=>f.k!=='tstSet');}
if(process.argv.includes('--selftest')){
 const eng={m1:()=>{const d=P.dmgVal;P.dmgVal=function(a,t,w,m,c){return Math.max(1,this.rng.expr(w.d)+this.fx(a,'dmg',{...c,w}).sum);};return()=>{P.dmgVal=d;};},
  m2:()=>{const d=P.dmgVal;P.dmgVal=function(a,t,w,m,c){const r=d.call(this,a,t,w,m,c);return r-1<1?0:r;};return()=>{P.dmgVal=d;};},
  m3:()=>{const f=P.fx;P.fx=function(u,k,c){const r=f.call(this,u,k,c);if(r.set!==null&&r.set!==undefined&&typeof r.set==='string'&&r.set.length===1)r.set=u.fx.filter(x=>x.k===k&&x.set!==undefined)[0].set;return r;};return()=>{P.fx=f;};}};
 let ok=true;for(const [n,f] of Object.entries(eng)){V.length=0;const undo=f();try{run();}catch(e){viol('X',e.message);}undo();const d=V.length>0;console.log((d?'✔ ':'✘ ')+'mutante '+n+(d?' detectado: '+V[0].slice(0,80):' NO detectado'));if(!d)ok=false;}
 V.length=0;run();console.log((V.length===0?'✔ ':'✘ ')+'motor sano');if(V.length)ok=false;console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
run();console.log('Oráculo 68: Core 27.0 / 29.0 / 30.0');console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(x=>console.log('  '+x));process.exit(1);}console.log('Sin violaciones.');
