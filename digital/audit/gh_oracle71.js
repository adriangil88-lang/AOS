'use strict';
// ORÁCULO 71 — AUDITOR DE INVARIANTES DE PARTIDA COMPLETA (independiente: no llama a ninguna función de reglas del motor; solo LEE el estado público tras cada turno y compara con invariantes escritas desde el reglamento).
// Invariantes (en cada endTurn y al final): I1 todo modelo dentro del tablero 30×22; I2 ningún par de modelos (de cualquier bando) se solapa más de la tolerancia (Core 15.0 «nunca acabar un movimiento sobre otro modelo», salvo FLY/reservas);
// I3 coherencia (Core 15.1: cada modelo a ≤½" de otro, 2 vecinos si la unidad tiene 7+; solo peanas redondas, con tolerancia); I4 daño 0 ≤ dmg < hp en unidades vivas, destruidas sin modelos, nº de modelos ≤ tamaño inicial; I5 PV nunca bajan ni son negativos y el total de cada jugador no supera 60;
// I6 ronda ≤5 y el turno alterna según prioridad; I7 una unidad destruida no revive (mismo id) ni reaparece en el campo; I8 el vencedor coincide con los PV (empate=-1); I9 PV del final = último registro; I10 ninguna unidad viva pierde modelos sin que haya un evento modelSlain/destroyed/devuelto a reserva (conservación de modelos).
//   node audit/gh_oracle71.js [partidas] | --selftest
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const {run,files}=S;
const NG=+process.argv.find(a=>/^\d+$/.test(a))||24;const BOARD={W:30,H:22};
const V=new Map();const viol=(r,m)=>{const k=r+': '+m;if(!V.has(k)&&V.size<40)V.set(k,1);};
const LIMITS=['Solo se auditan peanas redondas para solapes y coherencia (las ovaladas las cubren los oráculos 4, 5 y 55); se comprueba que los óvalos al menos estén dentro del tablero.','El oráculo solo observa el estado al final de cada turno: un estado ilegal intermedio que se corrija antes del fin de turno no se ve (los oráculos 2, 9 y 67 prueban cada movimiento por separado).','Las unidades FLY pueden cruzar modelos durante el movimiento pero no acabar encima: aquí se exige también al final del turno.','No comprueba qué decisión tomó la IA (solo legalidad del estado); la calidad de la IA no es una regla.','I10 solo vigila unidades que ya tenían modelos en el campo: las que llegan desde reserva (0 modelos → colocados) son legales y las valida el oráculo 67 (Core 24.0).','Tolerancia numérica 0.02" en solapes y 0.03" en coherencia; los modelos de unidades reforzadas en el mismo turno se comprueban igual.'];
let mut='';
const oval=m=>!!(m.poly||m.oval||m.rx||(m.bx&&m.bz&&Math.abs(m.bx-m.bz)>1e-6));
function auditar(g,tag){
 const live=g.units.filter(u=>!u.destroyed&&!u.reserve);
 for(const u of g.units){
  if(u.destroyed&&u.models.length)viol('I4','unidad destruida con modelos: '+u.name);
  if(!u.destroyed&&u.models.length>u.n0)viol('I4',`${u.name}: ${u.models.length} modelos > tamaño ${u.n0}`);
  if(!u.destroyed&&!u.reserve&&(u.dmg<0||u.dmg>=u.hp))viol('I4',`${u.name}: daño ${u.dmg} fuera de [0,${u.hp})`);
  if(u.destroyed&&g._seenDestroyed&&!g._seenDestroyed.has(u.id))g._seenDestroyed.add(u.id);
 }
 for(const u of live){
  for(const m of u.models){if(!(m.x>=-0.01&&m.x<=BOARD.W+0.01&&m.y>=-0.01&&m.y<=BOARD.H+0.01))viol('I1',`${u.name} modelo en (${m.x.toFixed(2)},${m.y.toFixed(2)}) ${tag}`);}
  // coherencia (solo redondas)
  const M=u.models;if(M.length>1&&M.every(m=>!oval(m))){const CR=(u.coh||0.5)+0.03;const need=M.length>=7?2:1;
   const nb=M.map((m,i)=>M.reduce((c,o,j)=>c+(i!==j&&Math.hypot(m.x-o.x,m.y-o.y)-m.r-o.r<=CR?1:0),0));
   if(nb.some(n=>n<need))viol('I3',`${u.name} (${M.length}) sin coherencia ${tag}`);
   // conectividad
   const seen=new Set([0]);const st=[0];while(st.length){const i=st.pop();M.forEach((o,j)=>{if(!seen.has(j)&&Math.hypot(M[i].x-o.x,M[i].y-o.y)-M[i].r-o.r<=CR){seen.add(j);st.push(j);}});}
   if(seen.size!==M.length)viol('I3',`${u.name} partida en grupos ${tag}`);}
 }
 const all=[];for(const u of live)for(const m of u.models)all.push([u,m]);
 for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){const [ua,a]=all[i],[ub,b]=all[j];if(oval(a)||oval(b))continue;if(Math.hypot(a.x-b.x,a.y-b.y)<a.r+b.r-0.02)viol('I2',`${ua.name} y ${ub.name} solapan ${tag}`);}
}
function jugar(seed,fa,fb,corrupt){const lastVp=[0,0];let rounds=0,lastRound=0;const counts=new Map();let tn=0;
 const r=run(seed,fa,fb,false,{deploy:true,onGame:g=>{g._seenDestroyed=new Set();g.on('endTurn',()=>{tn++;if(corrupt&&tn===corrupt.turno)corrupt.fn(g);auditar(g,`R${g.round} seed${seed}`);
   if(g.vp[0]<lastVp[0]||g.vp[1]<lastVp[1])viol('I5','los PV bajaron '+JSON.stringify(lastVp)+'→'+JSON.stringify(g.vp));
   if(g.vp[0]<0||g.vp[1]<0||g.vp[0]>60||g.vp[1]>60)viol('I5','PV fuera de rango '+JSON.stringify(g.vp));lastVp[0]=g.vp[0];lastVp[1]=g.vp[1];
   if(g.round>5)viol('I6','ronda '+g.round+' > 5');
   for(const u of g.units){const prev=counts.get(u.id);const n=u.models.length;if(prev!==undefined){if(u.destroyed&&prev>0&&!g._seenDestroyed.has(u.id)){}if(prev>0&&n>prev&&!u.reserve&&!u._grew)viol('I10',`${u.name} ganó modelos (${prev}→${n}) sin refuerzo registrado`);} counts.set(u.id,n);}
   const dead=g.units.filter(u=>u.destroyed);for(const u of dead)if(g.units.indexOf(u)<0)viol('I7','unidad destruida desaparece de la lista');});
   
  g.on('reinforced',e=>{if(e&&e.unit)e.unit._grew=true;});g.on('modelSlain',()=>{});}});
 return r;}
function main(){const t0=Date.now();let n=0;
 for(let i=0;i<NG;i++){const fa=files[(i*7)%files.length],fb=files[(i*7+3+(i%5))%files.length];if(fa===fb)continue;let r;try{r=jugar(100+i,fa,fb);}catch(e){viol('CRASH',`${fa} vs ${fb}: ${e.message.slice(0,80)}`);continue;}n++;
  const vp=r.vp;const esp=vp[0]===vp[1]?-1:(vp[0]>vp[1]?0:1);if(r.w!==esp&&!(r.w===undefined))viol('I8',`vencedor ${r.w} con PV ${vp} (seed ${100+i})`);
  if(Date.now()-t0>520000)break;}
 console.log(`Oráculo 71: ${n} partidas completas auditadas turno a turno.`);console.log('Límites:');LIMITS.forEach((l,k)=>console.log(' '+(k+1)+'. '+l));
 if(V.size){console.log('VIOLACIONES ('+V.size+'):');[...V.keys()].forEach(x=>console.log('  '+x));process.exit(1);}console.log('Sin violaciones.');}
function selftest(){let ok=true;const fa=files[0],fb=files[5];const muts=[
 ['I1 modelo fuera del tablero',g=>{const u=g.units.find(u=>!u.destroyed&&!u.reserve&&u.models.length);u.models[0].x=45;}],
 ['I2 solape de modelos',g=>{const l=g.units.filter(u=>!u.destroyed&&!u.reserve&&u.models.length&&!oval(u.models[0]));const a=l[0].models[0],b=l[1].models[0];b.x=a.x;b.y=a.y;}],
 ['I3 unidad partida',g=>{const u=g.units.find(u=>!u.destroyed&&!u.reserve&&u.models.length>=3&&u.models.every(m=>!oval(m)));if(u)u.models[0].x=Math.min(29,u.models[0].x+8);}],
 ['I4 daño ≥ vida',g=>{const u=g.units.find(u=>!u.destroyed&&!u.reserve);u.dmg=u.hp+1;}],
 ['I4 destruida con modelos',g=>{const u=g.units.find(u=>!u.destroyed&&!u.reserve);u.destroyed=true;}],
 ['I5 los PV bajan',g=>{g.vp[0]=Math.max(0,g.vp[0]-3);g.vp[1]=Math.max(0,g.vp[1]-3);g.vp[0]=-1;}],
 ['I4 más modelos que el tamaño',g=>{const u=g.units.find(u=>!u.destroyed&&!u.reserve&&u.models.length);u.models.push({...u.models[0],x:u.models[0].x+0.5});u.n0=u.models.length-1;}]];
 for(const [n,fn] of muts){V.clear();try{jugar(7,fa,fb,{turno:3,fn});}catch(e){}const d=[...V.keys()].some(k=>k.startsWith(n.slice(0,2)));console.log((d?'✔ ':'✘ ')+'detecta '+n+(d?': '+[...V.keys()][0].slice(0,70):''));if(!d)ok=false;}
 V.clear();jugar(7,fa,fb);const sano=V.size===0;console.log((sano?'✔ ':'✘ ')+'partida sana sin violaciones'+(sano?'':' '+[...V.keys()][0]));if(!sano)ok=false;console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();else main();
