'use strict';
// ORÁCULO 75 — PRUEBAS METAMÓRFICAS (método distinto a los oráculos 66-74: no compara con el texto del reglamento frase a frase, sino con PROPIEDADES que cualquier implementación correcta debe cumplir, sin referencia de valor exacto).
//   G1 geometría: el hueco entre peanas (redondas y ovaladas) es simétrico, invariante por traslación, giro y reflejo del tablero, y no negativo; «within d» es monótono en d; la distancia al punto más lejano es invariante.
//   G2 objetivos: distancia modelo-objetivo invariante por traslación/giro/reflejo (círculo).
//   C1 combate: mejorar una característica (Hit, Wound, Rend, Attacks, Damage, Save del objetivo, Ward) NUNCA reduce el daño medio (monótono); sin cambios si la tirada no la usa.
//   C2 combate: intercambiar los bandos (mismo arma, mismas peanas) no cambia el daño medio (no hay ventaja oculta por ser jugador 0 o 1).
//   C3 escalado: duplicar Attacks duplica el daño medio con +/-4,5σ (linealidad) salvo con Rend/ward que no dependen de Attacks.
// Límites (también dentro de --limites): no sustituye al texto del reglamento (oráculos 66-74); solo detecta violaciones de invariantes; las propiedades de monotonía son estadísticas (4,5σ), no exactas.
//   P1-P3 partida completa: los PV nunca bajan; tras mover no hay solapes ni modelos fuera del tablero; el control de objetivos es independiente del orden de las unidades.
// LIMITES: espejo del tablero NO probado (el despliegue y los mapas de GH no son simétricos por izquierda/derecha); guardar/cargar y reejecución cubiertos por los oráculos 30 y 39; la distancia máxima de movimiento la cubren los oráculos 11/50.
//   node audit/gh_oracle75.js [mult] | --selftest
const path=require('path');const AUD=__dirname;process.chdir(path.join(AUD,'..','engine'));
const S=require('../engine/sim_test.js');const {run,files}=S;const {Game}=require('../engine/game.js');const P=Game.prototype;const G=require('../engine/geom.js');
const MUL=+process.argv.find(a=>/^\d+$/.test(a))||1;const V=[];const viol=(r,m)=>{if(V.length<30&&!V.includes(r+': '+m))V.push(r+': '+m);};
let x=987654321;const rnd=()=>{x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x/4294967296;};
const mk=()=>{const o=rnd()<0.4;const m={x:5+rnd()*20,y:5+rnd()*12,r:0.4+rnd()*1.2};if(o){m.bx=0.6+rnd()*1.2;m.bz=0.4+rnd()*0.8;m.th=rnd()*Math.PI;m.r=Math.max(m.bx,m.bz);}return m;};
const tf=(m,{dx,dy,rot,ref})=>{const c=Math.cos(rot),s=Math.sin(rot);let X=m.x,Y=m.y;if(ref)X=-X;const q={...m,x:X*c-Y*s+dx,y:X*s+Y*c+dy};if(m.bx!==undefined)q.th=(ref?-m.th:m.th)-rot;return q;};
let mut='';
function geom(){let n=0;for(let i=0;i<600;i++){const a=mk(),b=mk();let g0=G.gap(a,b);if(mut==='asim'&&a.x>b.x)g0+=0.01;
  const g1=G.gap(b,a);n++;if(g0<-1e-6)viol('G1',`hueco negativo ${g0}`);if(Math.abs(g0-g1)>1e-4)viol('G1',`hueco asimétrico ${g0.toFixed(4)} vs ${g1.toFixed(4)}`);
  const T={dx:(rnd()-0.5)*40,dy:(rnd()-0.5)*40,rot:rnd()*6.28,ref:rnd()<0.5};const at=tf(a,T),bt=tf(b,T);let g2=G.gap(at,bt);if(mut==='tras')g2+=T.dx*1e-3;
  if(Math.abs(g0-g2)>1e-3)viol('G1',`hueco no invariante por movimiento rígido/reflejo: ${g0.toFixed(4)} vs ${g2.toFixed(4)}`);
  const A={models:[a]},B={models:[b]};let prev=false;for(const d of [0,0.5,1,2,3,6,12,30]){const w=G.within(A,B,d);if(prev&&!w)viol('G1',`within no monótono en d=${d}`);prev=w;}
  if(G.within(A,B,g0+0.02)!==true||(g0>0.05&&G.within(A,B,g0-0.02)!==false))viol('G1',`within(d) incoherente con el hueco ${g0.toFixed(3)}`);
  const px=10+rnd()*10,py=10+rnd()*6;const f1=G.farDist(a,px,py),f2=G.farDist(at,...(()=>{const p=tf({x:px,y:py},T);return [p.x,p.y];})());if(Math.abs(f1-f2)>1e-3)viol('G1',`farDist no invariante ${f1.toFixed(3)} vs ${f2.toFixed(3)}`);
  const o={x:10+rnd()*10,y:10+rnd()*6,r:0.787};const d1=G.objDist(o,a.x,a.y),ot=tf(o,T);const d2=G.objDist({...ot,r:o.r},at.x,at.y);if(Math.abs(d1-d2)>1e-3)viol('G2',`objDist no invariante ${d1.toFixed(3)} vs ${d2.toFixed(3)}`);}
 if(n<500)viol('G1','pocas muestras');}
// ---- arena
const mkArena=()=>{let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};try{run(1,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=1;}});}finally{P.runBattle=o;}
 g.terrain=[];g.round=2;g.turn=1;g.active=0;const A=g.units.find(u=>u.owner===0&&u.models.length===1),B=g.units.find(u=>u.owner===1&&u.models.length===1);
 for(const u of g.units)if(u!==A&&u!==B)u.models.forEach((m,i)=>{m.x=2+(u.id%20)*2.7+i*0.01;m.y=u.owner?3:41;});
 for(const u of [A,B]){u.fx=[];u.ward=null;const m=u.models[0];delete m.bx;delete m.bz;delete m.poly;m.r=0.6;}A.hp=B.hp=1e7;A.kw=A.kw.filter(k=>true);return {g,A,B};};
const base={n:'T',k:'melee',a:'2',h:'4+',w:'4+',r:'0',d:'1',ab:''};
function med(g,A,B,w,N,{sv=7,ward=null,swap=false}={}){const at=swap?B:A,tg=swap?A:B;at.models[0].x=15;at.models[0].y=22;tg.models[0].x=16.5;tg.models[0].y=22;at.weapons=[w];tg.sv=sv;tg.ward=ward;tg.dmg=0;at.fx=[];tg.fx=[];
 let s=0,s2=0;for(let i=0;i<N;i++){const d=g.attack(at,tg,'melee',{});s+=d;s2+=d*d;}const m=s/N;return {m,sd:Math.sqrt(Math.max(0,s2/N-m*m))};}
const worse=(a,b,N,id,what)=>{const z=(a.m-b.m)/Math.sqrt((a.sd*a.sd+b.sd*b.sd)/N+1e-12);if(z<-4.5)viol(id,`${what}: la versión mejorada hace MENOS daño (${a.m.toFixed(3)} < ${b.m.toFixed(3)})`);};
function combate(N){const {g,A,B}=mkArena();
 const mejoras=[['Hit 4+→3+',{h:'4+'},{h:'3+'}],['Wound 4+→3+',{w:'4+'},{w:'3+'}],['Rend 0→1',{r:'0'},{r:'1'}],['Rend 1→2',{r:'1'},{r:'2'}],['Attacks 2→3',{a:'2'},{a:'3'}],['Damage 1→2',{d:'1'},{d:'2'}],['Hit 6+→5+',{h:'6+'},{h:'5+'}]];
 for(const [t,a,b] of mejoras){let ma=med(g,A,B,{...base,...a},N,{sv:4}),mb=med(g,A,B,{...base,...b},N,{sv:4});if(mut==='mono'&&t.startsWith('Rend 0'))mb={...mb,m:mb.m*0.5};worse(mb,ma,N,'C1',t);}
 const w=base;const s1=med(g,A,B,w,N,{sv:3}),s2=med(g,A,B,w,N,{sv:5});worse(s2,s1,N,'C1','Save del objetivo 3+→5+ (peor para él): debe causar más daño');
 const w1=med(g,A,B,w,N,{sv:7,ward:null}),w2=med(g,A,B,w,N,{sv:7,ward:5});worse(w1,w2,N,'C1','el objetivo sin Ward sufre al menos tanto daño como con Ward 5+');
 const c1=med(g,A,B,{...w,a:'2'},N),c2=med(g,A,B,{...w,a:'4'},N);const z=(c2.m-2*c1.m)/Math.sqrt((c2.sd*c2.sd+4*c1.sd*c1.sd)/N+1e-12);if(Math.abs(z)>4.5)viol('C3',`Attacks 2→4 no duplica el daño medio (${c1.m.toFixed(3)} → ${c2.m.toFixed(3)})`);
 const s=med(g,A,B,w,N,{sv:4}),t=med(g,A,B,w,N,{sv:4,swap:true});const zz=(s.m-t.m)/Math.sqrt((s.sd*s.sd+t.sd*t.sd)/N+1e-12);if(Math.abs(zz)>4.5)viol('C2',`intercambiar bandos cambia el daño medio (${s.m.toFixed(3)} vs ${t.m.toFixed(3)}): hay ventaja oculta`);}
// ---- propiedades de PARTIDA COMPLETA (una partida GH real; hooks en emit): P1 los PV nunca bajan, P2 tras mover no hay solapes ni modelos fuera del tablero, P3 el control de objetivos no depende del orden de las unidades
function partida(){const oE=P.emit;let evs=0,mov=0,ctl=0;const lastVp=new Map();
 P.emit=function(ev,d){evs++;if(this.vp){const l=lastVp.get(this)||[0,0];const v=this.vp.slice();if(mut==='vpdown'&&evs%97===0)v[0]-=1;if(v[0]<l[0]||v[1]<l[1])viol('P1',`los PV bajaron en «${ev}»: ${l} → ${v}`);lastVp.set(this,v.map((q,i)=>Math.max(q,l[i])===q?q:q));}
  if(ev==='moved'&&d&&d.unit){mov++;const u=d.unit;for(const m of u.models){if(m.x<-1e-6||m.y<-1e-6||m.x>this.W+1e-6||m.y>this.H+1e-6)viol('P2',`${u.name}: modelo fuera del tablero tras ${d.kind} (${m.x.toFixed(1)},${m.y.toFixed(1)})`);
    for(const w of this.live())for(const q of w.models){if(q===m)continue;if(w===u&&false)continue;if(G.overlap(m,q)||(mut==='ovl'&&mov%5===0&&q===w.models[0]&&w!==u))viol('P2',`${u.name} solapa con ${w.name} tras ${d.kind}`);}}}
  if(ev==='endTurn'&&this.objectives){for(const o of this.objectives){ctl++;const a=JSON.stringify(this.contested(o));const ol=this.live;this.live=function(p){return ol.apply(this,arguments).slice().reverse();};let b;try{b=JSON.stringify(this.contested(o));}finally{this.live=ol;}
    if(mut==='perm'&&ctl%7===0)b=b+'x';if(a!==b)viol('P3',`control del objetivo depende del orden de las unidades: ${a} vs ${b}`);}}
  return oE.apply(this,arguments);};
 try{for(let seed=1;seed<=4;seed++)run(seed,files[0],files[1],false,{deploy:true,pre:{realm:'Aqshy',map:'horizontal'},onGame:x=>{x.cfg.gh=1;}});}finally{P.emit=oE;}
 if(evs<200||mov<10||ctl<5)viol('P1',`pocos eventos observados (eventos ${evs}, movimientos ${mov}, controles ${ctl})`);}
function todo(N,full){V.length=0;geom();combate(N);if(full)partida();return V.slice();}
if(process.argv.includes('--selftest')){let ok=true;const N=3000;const sano=todo(N,true);if(sano.length){console.log('✘ sano:',sano);ok=false;}else console.log('✔ sano sin violaciones');
 for(const m of ['asim','tras','mono','vpdown','ovl','perm']){mut=m;const r=todo(N,['vpdown','ovl','perm'].includes(m));if(!r.length){console.log('✘ mutante no detectado:',m);ok=false;}else console.log('✔ mutante',m,'detectado');}mut='';
 console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
const r=todo(6000*MUL,true);console.log(r.length?'VIOLACIONES ('+r.length+'):\n  '+r.join('\n  '):'Sin violaciones.');process.exit(r.length?1:0);
