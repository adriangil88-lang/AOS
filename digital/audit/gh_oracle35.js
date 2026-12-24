'use strict';
// ORÁCULO 35 — RENDIMIENTO DE LA REEJECUCIÓN (la app rehace la partida entera en cada decisión del jugador).
// Mide, en el mismo paquete que usa la app, el tiempo de cada llamada a playHuman por paso (turno de decisión) de partidas completas con jugador aleatorio y comprueba:
//   P1 latencia por paso ≤ PRESUPUESTO_MS (3 s en Node de esta máquina; ver límites sobre el iPhone),
//   P2 crecimiento: reejecutar desde el inicio es lineal en el avance (mediana del último tercio ≈ 5× la del primero); se exige que no pase de 25× (cuadrático ≈25×) (más indica coste cuadrático oculto),
//   P3 el tiempo total de una partida de 400 pasos ≤ 15 min,
//   P4 sin pasos «cuello de botella»: ningún paso > 4× la mediana del tercio en que ocurre y > 1 s.
//   node audit/gh_oracle35.js [partidas=2] [pasos=300]     node audit/gh_oracle35.js --selftest
const O30=require('./gh_oracle30.js');const fs=require('fs');
const V=[];const viol=(r,m)=>{if(V.length<100)V.push(`${r}: ${m}`);};
const PRESUPUESTO_MS=+process.env.OR_BUDGET||3000;
const LIMITS=['Se mide en Node de esta máquina de 2 núcleos, no en un iPhone: no se ha medido el factor respecto al móvil. Un iPhone real puede comportarse distinto (JIT, memoria).',
 'Solo se miden partidas con 1-2 parejas de ejércitos; los ejércitos con muchas habilidades por turno pueden ser más lentos. N configurable.',
 'Presupuesto por toque: 3 s (Node de 2 núcleos; un iPhone 14 Pro tiene un núcleo de rendimiento similar o mejor, pero no se ha medido). La pareja más pesada (13 vs 31) llega a ~2,5 s por toque al final de la partida tras las optimizaciones exactas (antes 4-6 s); bajarlo más exige guardar puntos de control de la reejecución (no implementado).',
 'No se mide el dibujo 3D (three.js) ni el tiempo de carga del paquete; solo la reejecución del motor (playHuman).'];
const ERRS=[];const _ce=console.error;console.error=function(...a){ERRS.push(a.join(' ').slice(0,300));};
const med=a=>{const s=a.slice().sort((x,y)=>x-y);return s.length?s[Math.floor(s.length/2)]:0;};
function medir(o,idx,maxPasos,mut){const AOS=O30.cargar();if(mut)mut(AOS);const rnd=O30.rngf(o.seed*31+idx);const W=o.gh?60:30,Hh=o.gh?44:22;const answers=[];const t=[];let reint=0,ult=null;
 let t0=Date.now();let r=AOS.playHuman(o,answers);t.push(Date.now()-t0);let n=0;
 while(r.need&&n<maxPasos){const d=r.need;const tx=d.type+'|'+d.text;if(d.type==='tap'){if(tx===ult)reint++;else reint=0;ult=tx;}else{reint=0;ult=null;}if(d.type==='tap'&&reint>40)break;
  answers.push(O30.respuesta(d,rnd,W,Hh,reint,r.snap));t0=Date.now();r=AOS.playHuman(o,answers);t.push(Date.now()-t0);n++;}
 return t;}
function evalua(t,ctx,presupuesto){
 if(ERRS.length){viol('P5 ERROR TRAGADO',`${ctx}: el motor escribió un error capturado (p. ej. una petición de decisión ignorada por un try/catch): ${ERRS[0]}`);ERRS.length=0;}const n=t.length;const th=Math.floor(n/3);const A=t.slice(0,th),C=t.slice(n-th);const mA=med(A),mC=med(C),max=Math.max(...t),total=t.reduce((a,b)=>a+b,0);const idx=t.indexOf(max);
 const out={n,mA,mC,max,total,idx};
 if(max>presupuesto)viol('P1 LATENCIA',`${ctx}: paso ${idx} tardó ${max} ms (presupuesto ${presupuesto} ms)`);
 if(n>=30&&mA>0&&mC>25*Math.max(mA,20))viol('P2 CRECIMIENTO',`${ctx}: mediana del último tercio ${mC} ms > 25× la del primero ${mA} ms (lineal ≈5×, cuadrático ≈25×)`);
 if(total>15*60*1000)viol('P3 TOTAL',`${ctx}: ${Math.round(total/1000)} s en ${n} pasos`);
 for(let i=0;i<n;i++){const ter=i<th?A:i>=n-th?C:t.slice(th,n-th);const m=med(ter);if(t[i]>1000&&t[i]>4*Math.max(m,50)){viol('P4 CUELLO',`${ctx}: paso ${i} ${t[i]} ms vs mediana ${m} ms`);break;}}
 return out;}
function selftest(){const out=[];
 const base=Array.from({length:60},(_,i)=>200+i);out.push(['sano: sin violaciones',(V.length=0,evalua(base,'t',1500),V.length===0)]);
 V.length=0;evalua(base.map((x,i)=>i===30?3000:x),'t',1500);out.push(['paso lento detectado (P1/P4)',V.some(v=>/P1|P4/.test(v))]);
 V.length=0;evalua(base.map((x,i)=>i>=40?x*40:x),'t',1e9);out.push(['crecimiento detectado (P2)',V.some(v=>/P2/.test(v))]);
 V.length=0;ERRS.push('TACERR x need');evalua(base,'t',1500);out.push(['error tragado detectado (P5)',V.some(v=>/P5/.test(v))]);ERRS.length=0;
 V.length=0;evalua(Array.from({length:2000},()=>500),'t',1500);out.push(['total excesivo detectado (P3)',V.some(v=>/P3/.test(v))]);V.length=0;
 // mutante del motor: retraso artificial creciente en el bundle (se aplica en memoria sobre la API)
 const o={nnA:'06',nnB:'20',seed:40,seat:1,gh:1,levelA:'medium',levelB:'medium'};
 const t=medir(o,1,25,AOS=>{const f=AOS.playHuman;let c=0;AOS.playHuman=function(){c++;const e=Date.now()+c*c*6;while(Date.now()<e);return f.apply(this,arguments);};});
 evalua(t,'mut',1500);out.push(['mutante de motor lento detectado',V.length>0]);V.length=0;
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||2);const P=+(process.argv.filter(x=>/^\d+$/.test(x))[1]||300);const res=[];
 const pares=[['06','20',1],['13','31',0],['15','19',1],['51','03',0]];
 const SOLO=process.env.OR_SOLO;for(let i=0;i<N;i++){if(SOLO!==undefined&&+SOLO!==i)continue;const [a,b,seat]=pares[i%pares.length];const o={nnA:a,nnB:b,seed:40+i,seat,gh:1,levelA:'medium',levelB:'medium'};const t0=Date.now();const t=medir(o,i,P);const r=evalua(t,`${a} vs ${b} asiento ${seat+1}`,PRESUPUESTO_MS);res.push(r);
  console.log(`  ${a} vs ${b}: ${r.n} pasos, mediana 1er tercio ${r.mA} ms, último tercio ${r.mC} ms, máx ${r.max} ms (paso ${r.idx}), total ${(r.total/1000).toFixed(0)} s`);}
 console.log(`Oráculo 35: ${res.length} partidas medidas; presupuesto ${PRESUPUESTO_MS} ms por paso`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
