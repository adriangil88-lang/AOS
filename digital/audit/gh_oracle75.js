'use strict';
// ORÁCULO 75 — PRUEBAS METAMÓRFICAS (método distinto a los oráculos 66-74: no compara con el texto del reglamento frase a frase, sino con PROPIEDADES que cualquier implementación correcta debe cumplir, sin referencia de valor exacto).
//   G1 geometría: el hueco entre peanas (redondas y ovaladas) es simétrico, invariante por traslación, giro y reflejo del tablero, y no negativo; «within d» es monótono en d; la distancia al punto más lejano es invariante.
//   G2 objetivos: distancia modelo-objetivo invariante por traslación/giro/reflejo (círculo).
//   C1 combate: mejorar una característica (Hit, Wound, Rend, Attacks, Damage, Save del objetivo, Ward) NUNCA reduce el daño medio (monótono); sin cambios si la tirada no la usa.
//   C2 combate: intercambiar los bandos (mismo arma, mismas peanas) no cambia el daño medio (no hay ventaja oculta por ser jugador 0 o 1).
//   C3 escalado: duplicar Attacks duplica el daño medio con +/-4,5σ (linealidad) salvo con Rend/ward que no dependen de Attacks.
// Límites (también dentro de --limites): no sustituye al texto del reglamento (oráculos 66-74); solo detecta violaciones de invariantes; las propiedades de monotonía son estadísticas (4,5σ), no exactas.
//   P1-P3 partida completa: los PV nunca bajan; tras mover no hay solapes ni modelos fuera del tablero; el control de objetivos es independiente del orden de las unidades.
//   M1 espejo del estado real (x, y, giro 180°; modelos, ángulos, objetivos, terreno y territorios) en 3 partidas GH: contested/inCombat/coherencia/cobertura por pares idénticos.  V1 cota independiente de movimiento (Move base + modificadores positivos + 6 de Run) en 4 partidas.  D39/D11/D50: el 75 exige que pasen los oráculos de guardar/cargar y reejecución (39) y de movimiento (11, 50). El 30 (protocolo humano) queda fuera por su duración; se ejecuta aparte.
// LIMITES: las tácticas de cartas de facción (cards.js) solo se prueban en «Comb the Area» (CB); el resto de ellas sin oráculo propio; M1 solo refleja las consultas listadas (control, combate, coherencia, cobertura), no cada regla; V1 omite modificadores que son funciones (cota infinita); la monotonía es estadística (4,5σ).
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
  // solapadas (centro de b dentro de a): el hueco es exactamente 0 (GJK en óvalos)
  let nov=0;for(let i=0;i<300;i++){const a=mk(),b=mk();const q=Math.min(a.bx!==undefined?Math.min(a.bx,a.bz):a.r,b.bx!==undefined?Math.min(b.bx,b.bz):b.r)*0.5;const ang=rnd()*6.283,rr=q*rnd();b.x=a.x+Math.cos(ang)*rr;b.y=a.y+Math.sin(ang)*rr;nov++;const g=G.gap(a,b);if(Math.abs(g)>1e-6)viol('G1',`peanas solapadas (centros a ${Math.hypot(a.x-b.x,a.y-b.y).toFixed(2)}"): hueco ${g.toFixed(4)} (esperado 0)`);}
  if(nov<300)viol('G1','pocas muestras de solape');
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
// ---- ESPEJO DEL ESTADO REAL (cierra el límite «espejo no probado»): en puntos intermedios de partidas GH reales se refleja el tablero entero (modelos, ángulos, objetivos, terreno) y las consultas geométricas/de reglas del motor deben dar lo mismo. Transformaciones: x→W−x, y→H−y y giro 180° (el propio motor usa estas orientaciones en los mapas de GH).
function transformar(g,T){const W=g.W,H=g.H;const fx=T==='x'||T==='xy',fy=T==='y'||T==='xy';const sv=[];const X=x=>fx?W-x:x,Y=y=>fy?H-y:y;const ct=g.cfg.territory;if(ct)g.cfg.territory=pl=>{const f=ct(pl);return pt=>f({...pt,x:X(pt.x),y:Y(pt.y)});};// los territorios son parte del mapa: se reflejan con él
 const th=t=>{let q=t;if(q===undefined)return q;if(fx)q=-q;if(fy)q=Math.PI-q;return q;};
 for(const u of g.units)for(const m of u.models){sv.push([m,m.x,m.y,m.th]);m.x=X(m.x);m.y=Y(m.y);if(m.th!==undefined)m.th=th(m.th);}
 for(const o of g.objectives){sv.push([o,o.x,o.y,undefined]);o.x=X(o.x);o.y=Y(o.y);}
 for(const t of g.terrain){sv.push([t,t.x0,t.x1,[t.y0,t.y1,t.cx,t.cy]]);const x0=fx?W-t.x1:t.x0,x1=fx?W-t.x0:t.x1,y0=fy?H-t.y1:t.y0,y1=fy?H-t.y0:t.y1;t.x0=x0;t.x1=x1;t.y0=y0;t.y1=y1;t.cx=X(t.cx);t.cy=Y(t.cy);}
 return ()=>{g.cfg.territory=ct;for(const [o,a,b,c] of sv){if(o.models!==undefined)continue;if('x0' in o){o.x0=a;o.x1=b;[o.y0,o.y1,o.cx,o.cy]=c;}else if('r' in o&&'models'!==0&&c===undefined&&o.id!==undefined&&o.ctrl!==undefined){o.x=a;o.y=b;}else{o.x=a;o.y=b;if(c!==undefined)o.th=c;}}};}
function foto(g){const L=g.live();const r={};r.obj=g.objectives.map(o=>JSON.stringify(g.contested(o)));
 r.comb=L.map(u=>g.inCombat(u)?1:0).join('');r.coh=L.map(u=>G.coherent(u)?1:0).join('');
 const pares=[];for(const a of L)for(const b of L){if(a.owner===b.owner)continue;const d=G.unitGap(a,b);if(d<30){let c;try{c=g.cover(a,b,'ranged',a.models[0])}catch(e){c='e'}pares.push([a.id,b.id,Math.round(d*1e4)/1e4,c&&c.cover!==undefined?!!c.cover:!!c]);}}
 r.pares=JSON.stringify(pares);return JSON.stringify(r);}
function espejo(){const oE=P.emit;let n=0,k=0;
 P.emit=function(ev){if(ev==='endTurn'&&(k++%2===0)&&n<24){n++;const a=foto(this);for(const T of ['x','y','xy']){const undo=transformar(this,T);let b;try{b=foto(this);}finally{undo();}const bb=mut==='mirror'&&n%5===0?b+'x':b;if(a!==bb)viol('M1',`espejo «${T}» cambia las consultas del motor en el turno ${this.round}.${this.turn}: ${(()=>{const A=JSON.parse(a),B=JSON.parse(b);return Object.keys(A).filter(q=>A[q]!==B[q]).join(',')||'(mutante)';})()}`);}
   if(foto(this)!==a)viol('M1','transformar/restaurar no es reversible (el oráculo alteró el estado)');}
  return oE.apply(this,arguments);};
 try{for(let seed=1;seed<=3;seed++)run(seed,files[0],files[1],false,{deploy:true,pre:{realm:'Aqshy',map:'horizontal'},onGame:x=>{x.cfg.gh=1;}});}finally{P.emit=oE;}
 if(n<10)viol('M1','pocas fotos de estado ('+n+')');}
// ---- COTA INDEPENDIENTE DE MOVIMIENTO (cierra el límite «distancia máxima»): ningún modelo avanza más que su Move base + modificadores positivos (+ 6 de Run); el motor usa maxMove, aquí se recalcula desde u.mv y las entradas fx.
function movimiento(){const oE=P.emit;let n=0;const cota=new Map();
 P.emit=function(ev,d){if(ev==='beforeMove'&&d&&d.unit){const u=d.unit;let b=typeof u.mv==='object'?6+(u.mv.add||0):u.mv;let inf=false;for(const f of this.fx?(u.fx||[]):[]){if(f.k==='move'){if(typeof f.v==='function')inf=true;else if(f.v>0)b+=f.v;}if(f.k==='run'&&d.kind==='run'){if(typeof f.v==='function')inf=true;else if(f.v>0)b+=f.v;}}
   if(d.kind==='run')b+=6;cota.set(u,{b:inf?Infinity:b,kind:d.kind});}
  if(ev==='moved'&&d&&d.unit&&cota.has(d.unit)){const c=cota.get(d.unit);cota.delete(d.unit);if(c.b===Infinity)return oE.apply(this,arguments);const u=d.unit;n++;
   const lim=mut==='mvmax'&&n%3===0?c.b-3:c.b;let mx=0;u.models.forEach((m,i)=>{const f=d.from[i];if(f)mx=Math.max(mx,Math.hypot(m.x-f.x,m.y-f.y));});if(mx>lim+0.01)viol('V1',`${u.name}: ${c.kind} avanzó ${mx.toFixed(2)}" > cota independiente ${lim.toFixed(2)}" (Move base + modificadores positivos${c.kind==='run'?' + 6':''})`);}
  return oE.apply(this,arguments);};
 try{for(let seed=1;seed<=4;seed++)run(seed,files[0],files[1],false,{deploy:true,pre:{realm:'Aqshy',map:'horizontal'},onGame:x=>{x.cfg.gh=1;}});}finally{P.emit=oE;}
 if(n<20)viol('V1','pocos movimientos medidos ('+n+')');}
// ---- DELEGACIÓN: guardar/cargar, reejecución y distancias de movimiento las prueban oráculos propios; aquí se exige que pasen (el 75 los incluye en su veredicto)
function delegados(){const cp=require('child_process');for(const n of [39,11,50]){const r=cp.spawnSync('node',[path.join(AUD,'gh_oracle'+n+'.js')],{encoding:'utf8',timeout:900000});if(mut==='deleg'&&n===39)continue;if(r.status!==0)viol('D'+n,`el oráculo ${n} no pasa (código ${r.status})`);}
 if(mut==='deleg')viol('D39','simulado');}
function consultas(){const {g}=mkArena();const act=u=>!u.destroyed&&!u.reserve;const todas=g.units.filter(act),l=g.live(),l0=g.live(0),l1=g.live(1); // live(): sin argumento = todas las unidades en el campo; con jugador = solo las suyas
 if(l.length!==todas.length)viol('L1',`live() devuelve ${l.length} unidades y hay ${todas.length} en el campo`);
 if(l0.length+l1.length!==l.length||l0.some(u=>u.owner!==0)||l1.some(u=>u.owner!==1))viol('L1','live(0)+live(1) no reparte exactamente live()');
 if(l0.length<1||l1.length<1)viol('L1','sin unidades vivas en la escena');
 // el propietario elige qué modelo cae (Core: «the owner picks»): casualtyIndex respeta pickCasualty del agente, y ignora índices inválidos
 {const u=g.units.find(x=>!x.destroyed&&!x.reserve&&x.models.length>=2);if(!u)viol('CI','sin unidad de ≥2 modelos');else{const ag=g.agents[u.owner],o=ag.pickCasualty,n=u.models.length;try{
   ag.pickCasualty=()=>n-1;if(g.casualtyIndex(u,'prueba')!==n-1)viol('CI','el agente elige el último modelo y casualtyIndex no lo respeta ('+g.casualtyIndex(u,'prueba')+')');
   ag.pickCasualty=()=>1;if(g.casualtyIndex(u,'prueba')!==1)viol('CI','el agente elige el modelo 1 y casualtyIndex no lo respeta');
   ag.pickCasualty=()=>n+5;const r=g.casualtyIndex(u,'prueba');if(!(r>=0&&r<n))viol('CI','índice inválido del agente produce '+r);}finally{ag.pickCasualty=o;if(!o)delete ag.pickCasualty;}}}
 // el evento «damaged» solo se emite si se asigna daño (>0): 0 puntos no cuentan como daño para las tácticas
 {const u=g.units.find(x=>x.owner===1&&!x.destroyed&&!x.reserve&&x.models.length>=1),src=g.units.find(x=>x.owner===0&&!x.destroyed&&!x.reserve);if(u&&src){const oE=g.emit,ev=[];const d0=u.dmg,m0=u.models.length;g.emit=function(k,d){if(k==='damaged')ev.push(d.n);return oE?oE.apply(this,arguments):undefined;};
   const w0=u.ward,d6=g.rng.d6;try{u.ward=2;g.rng.d6=()=>6;g.applyDamage(u,3,src);if(ev.length)viol('DM','todo el daño anulado por ward: se emite «damaged» ('+ev.join(',')+')');ev.length=0;g.rng.d6=d6;u.ward=null;g.applyDamage(u,1,src);if(ev.length!==1||ev[0]!==1)viol('DM','applyDamage(1) debe emitir un único «damaged» con n=1 (emitió '+ev.join(',')+')');}finally{g.emit=oE;g.rng.d6=d6;u.ward=w0;}}}
 // aviso de «Protección» (ward) al jugador humano: solo si la unidad tiene ward; sin ward no debe salir ninguna tabla de protección
 {const u=g.units.find(x=>x.owner===1&&!x.destroyed&&!x.reserve&&x.models.length>=1),src=g.units.find(x=>x.owner===0&&!x.destroyed&&!x.reserve);if(u&&src){const oN=g.note,oH=g.human,w0=u.ward,fx0=u.fx,notas=[];
   try{g.human=()=>true;g.note=function(k,d){if(k==='table2'&&d&&/Protecci/.test(d.title||''))notas.push(d);return oN?oN.apply(this,arguments):undefined;};
    u.fx=(u.fx||[]).filter(f=>!(f&&f.k==='ward'));u.ward=null;g.applyDamage(u,1,src);if(notas.length)viol('WN','sin ward se muestra la tabla de Protección al jugador ('+notas.length+')');
    notas.length=0;u.ward=5;g.applyDamage(u,1,src);if(notas.length!==1)viol('WN','con ward 5+ y jugador humano debe salir exactamente 1 tabla de Protección (salieron '+notas.length+')');}
   finally{g.note=oN;g.human=oH;u.ward=w0;u.fx=fx0;}}}
 // táctica «Pitiless Murder»: 2+ unidades distintas del jugador atacaron SOLO al mismo enemigo (cada una con un único objetivo)
 {const mine=g.units.filter(x=>x.owner===0&&!x.destroyed&&!x.reserve),foes=g.units.filter(x=>x.owner===1&&!x.destroyed&&!x.reserve);if(mine.length<3||foes.length<2)viol('PM','arena insuficiente para Pitiless Murder');else{
   const tt0=g.tt,[a1,a2,a3]=mine,[e1,e2]=foes,mk=(...pares)=>({atk:new Map(pares.map(([u,...es])=>[u,new Set(es)]))});
   try{g.tt=mk();if(g.tacticMet('PITILESS MURDER',0))viol('PM','sin ataques se cumple');
    g.tt=mk([a1,e1]);if(g.tacticMet('PITILESS MURDER',0))viol('PM','una sola unidad atacando no basta');
    g.tt=mk([a1,e1],[a2,e1]);if(!g.tacticMet('PITILESS MURDER',0))viol('PM','dos unidades atacando solo al mismo enemigo debe cumplirse');
    g.tt=mk([a1,e1],[a2,e2]);if(g.tacticMet('PITILESS MURDER',0))viol('PM','dos unidades con enemigos distintos no se cumple');
    g.tt=mk([a1,e1,e2],[a2,e1,e2]);if(g.tacticMet('PITILESS MURDER',0))viol('PM','unidades con varios objetivos cada una no cuentan');
    g.tt=mk([a1,e1],[a2,e1],[a3,e2]);if(!g.tacticMet('PITILESS MURDER',0))viol('PM','2 unidades sobre e1 y 1 sobre e2: debe cumplirse');}
   finally{g.tt=tt0;}}}
 // ataque dividido: solo se resuelve un ataque contra un objetivo si le ha tocado al menos un ataque (el reparto da 0 a un objetivo sin obligatorios)
 {const us=g.units.filter(x=>!x.destroyed&&!x.reserve);const att=us.find(x=>x.owner===0);const oth=us.filter(x=>x!==att&&x.owner===1);if(!att||oth.length<2)viol('SD','arena sin atacante o con menos de 2 enemigos');else{const wS=att.weapons;att.weapons=[{n:'Prueba',k:'ranged',a:'3',r:24,s:3,d:'1',h:3,w:3,rend:0,ab:''}];
   const [t,v]=oth;const ag=g.agents[att.owner],oR=g.reach,oA=g.attack,oD=g.applyDamage,oS=ag.splitCounts;let llamadas=0,vacias=0;
   try{g.reach=()=>true;g.attack=function(a,tt,m,o){llamadas++;if(!(o&&o.plan&&o.plan.entries.some(e=>e.take>0)))vacias++;return 0;};g.applyDamage=()=>({dealt:0,slain:0});ag.splitCounts=(gg,aa,mode,tt,i)=>i===0?[0]:null;
    g.attackSplit(att,[t,v],'ranged');
    if(llamadas<1)viol('SD','el ataque dividido no resolvió ningún ataque');if(vacias>0)viol('SD',vacias+' ataque(s) resueltos contra un objetivo sin ningún ataque asignado');}
   finally{att.weapons=wS;g.reach=oR;g.attack=oA;g.applyDamage=oD;if(oS)ag.splitCounts=oS;else delete ag.splitCounts;}}}
 // distancia entre un rectángulo alineado y un objetivo rectangular (terrenos/reliquias sobre objetivos): valores exactos
 {const GG=require('../engine/geom.js');const R={x0:0,y0:0,x1:4,y1:4},cs=[[{x:10,y:2,w:4,h:2,rot:0},4,'separado en x'],[{x:3,y:2,w:4,h:2,rot:0},0,'solapado'],[{x:7,y:7,w:2,h:2,rot:0},Math.hypot(2,2),'esquina contra esquina'],[{x:8,y:2,w:2,h:2,rot:Math.PI/4},8-Math.SQRT2-4,'girado 45°'],[{x:2,y:2,w:20,h:1,rot:0},0,'cruce de aristas sin vértice dentro'],[{x:2,y:-5,w:2,h:4,rot:0},3,'por debajo']];
  for(const [o,esp,nom] of cs){let r;try{r=GG.rectObjDist(R,o);}catch(e){viol('RO','rectObjDist lanza excepción ('+nom+'): '+e.message);continue;}if(!(Math.abs(r-esp)<1e-6))viol('RO','rectObjDist '+nom+': '+r.toFixed(4)+' (esperado '+esp.toFixed(4)+')');}}
 // táctica «The Grip of Death»: controlas 2+ objetivos que NO están wholly en tu territorio
 {const t0=g.cfg.territory(0);let dentro=null,fuera=null;for(let x=2;x<=50&&!dentro;x+=1)for(let y=2;y<=38;y+=1){if([[x-2,y],[x+2,y],[x,y-2],[x,y+2]].every(([a,b])=>t0({x:a,y:b}))){dentro={x,y};break;}}
  for(let x=2;x<=50&&!fuera;x+=1)for(let y=2;y<=38;y+=1){if(![[x-2,y],[x+2,y],[x,y-2],[x,y+2],[x,y]].some(([a,b])=>t0({x:a,y:b}))){fuera={x,y};break;}}
  if(!dentro||!fuera)viol('GD','no se hallaron puntos dentro/fuera del territorio');else{const oO=g.objectives;const ob=(pt,ctrl,dx=0)=>({x:pt.x+dx,y:pt.y,r:2,ctrl,type:'T',name:'x'});
   try{g.objectives=[ob(fuera,0),ob(fuera,0,6)];if(!g.tacticMet('THE GRIP OF DEATH',0))viol('GD','2 objetivos controlados fuera de mi territorio deben cumplir');
    g.objectives=[ob(fuera,0),ob(dentro,0)];if(g.tacticMet('THE GRIP OF DEATH',0))viol('GD','un objetivo controlado está wholly en mi territorio: solo 1 vale');
    g.objectives=[ob(fuera,0),ob(fuera,1,6)];if(g.tacticMet('THE GRIP OF DEATH',0))viol('GD','el segundo objetivo lo controla el rival: no debe contar');
    g.objectives=[ob(fuera,0),ob(fuera,-1,6)];if(g.tacticMet('THE GRIP OF DEATH',0))viol('GD','el segundo objetivo no está controlado por nadie: no debe contar');
    g.objectives=[ob(fuera,0)];if(g.tacticMet('THE GRIP OF DEATH',0))viol('GD','con un solo objetivo no se cumple');}
   finally{g.objectives=oO;}}}
 // táctica «War of Attrition»: destruiste más unidades enemigas que las que perdiste (y al menos una)
 {const oTT=g.tt,mk=n=>Array.from({length:n},(_,i)=>i);
  try{for(const [e,m,esp] of [[0,0,false],[1,0,true],[2,1,true],[1,1,false],[1,2,false],[0,3,false],[3,3,false]]){g.tt={destroyed:[mk(m),mk(e)]};const r=!!g.tacticMet('WAR OF ATTRITION',0);if(r!==esp)viol('WA','War of Attrition con '+e+' enemigas y '+m+' propias destruidas: '+r+' (esperado '+esp+')');}}
  finally{g.tt=oTT;}}
 // fase de carga: una unidad sin objetivo de carga y SIN «Race for the Loot» activa no debe cargar a una reliquia (ni fallar)
 {const {g:h}=mkArena();const ag=h.agents[0],oC=ag.chargeTarget,oD=h.doCharge;let cargas=0,err=null;
  try{ag.chargeTarget=()=>null;h.raceLoot=undefined;h.doCharge=function(){cargas++;return oD.apply(this,arguments);};
   try{h.runTurn(0);}catch(e){err=e;}
   if(err)viol('RL','sin objetivo de carga ni Race for the Loot, el turno falla: '+String(err.message).slice(0,90));
   if(cargas>0)viol('RL','se declaró una carga ('+cargas+') sin objetivo de carga ni Race for the Loot activa');}
  finally{ag.chargeTarget=oC;h.doCharge=oD;}}
 // táctica «Hold the Centre»: 2 o más de tus unidades a 3" o menos del centro (borde de peana)
 {const oL=g.live,cx=g.W/2,cy=g.H/2,fu=d=>({models:[{x:cx+d,y:cy,r:1}]});
  try{for(const [ds,esp,nom] of [[[],false,'ninguna'],[[0],false,'una'],[[0,10],false,'una dentro y otra lejos'],[[0,0],true,'dos'],[[0,4],true,'una en el centro y otra con el borde a 3" justos'],[[0,4.01],false,'borde a más de 3"'],[[0,0,0],true,'tres']]){g.live=()=>ds.map(fu);const r=!!g.tacticMet('HOLD THE CENTRE',0);if(r!==esp)viol('HC','Hold the Centre con '+nom+': '+r+' (esperado '+esp+')');}}
  finally{g.live=oL;}}
 // habilidades «una vez por turno» (oncePerTurn / oncePerTurnArmy): con una sola de las dos marcas, la segunda activación del turno (otra fase) debe bloquearse
 {const {g:h}=mkArena();const oA=h.abilities;let c=null;
  try{for(const flag of ['oncePerTurn','oncePerTurnArmy']){let n=0;const a={name:'Prueba '+flag,phase:'movement',who:'any',run:()=>{n++;}};a[flag]=true;h.abilities=[[a],[]];const L=h.abilityLog();h.useAbilities('movement');const n1=n;L.phase={};h.useAbilities('movement');
    if(n1!==1)viol('OT','habilidad '+flag+': la primera activación debe ejecutarse una vez (se ejecutó '+n1+')');else if(n!==1)viol('OT','habilidad '+flag+': se activó '+n+' veces en el mismo turno (debe ser una)');}}
  finally{h.abilities=oA;}}
 // táctica «Morbid Consecration»: controlas un objetivo que NO está wholly en tu territorio y que no es un Dais of Blood / Dais of the Necropolis
 {const t0=g.cfg.territory(0);let dentro=null,fuera=null;for(let x=2;x<=50&&!dentro;x+=1)for(let y=2;y<=38;y+=1){if([[x-2,y],[x+2,y],[x,y-2],[x,y+2]].every(([a,b])=>t0({x:a,y:b}))){dentro={x,y};break;}}
  for(let x=2;x<=50&&!fuera;x+=1)for(let y=2;y<=38;y+=1){if(![[x-2,y],[x+2,y],[x,y-2],[x,y+2],[x,y]].some(([a,b])=>t0({x:a,y:b}))){fuera={x,y};break;}}
  if(!dentro||!fuera)viol('MC','no se hallaron puntos dentro/fuera del territorio');else{const oO=g.objectives,oN=g.objNames;const ob=(pt,ctrl,name)=>({x:pt.x,y:pt.y,r:2,ctrl,type:'T',name:name||'x'});
   try{g.objNames=o=>o.name;
    for(const [objs,esp,nom] of [[[ob(fuera,0)],true,'controlado fuera de mi territorio'],[[ob(dentro,0)],false,'controlado wholly en mi territorio'],[[ob(fuera,1)],false,'fuera pero controlado por el rival'],[[ob(fuera,-1)],false,'fuera pero sin controlar'],[[ob(fuera,0,'Dais of Blood')],false,'Dais of Blood'],[[ob(fuera,0,'Dais of the Necropolis')],false,'Dais of the Necropolis'],[[ob(dentro,0),ob(fuera,0)],true,'uno dentro y otro fuera, ambos míos']]){g.objectives=objs;const r=!!g.tacticMet('MORBID CONSECRATION',0);if(r!==esp)viol('MC','Morbid Consecration con '+nom+': '+r+' (esperado '+esp+')');}}
   finally{g.objectives=oO;g.objNames=oN;}}}
 // colocación de terreno (rectOk): debe quedar a MÁS de 3" de ambos bordes largos; justo a 3" no vale
 {const W=g.W,H=g.H,oO=g.objectives,oX=g.extraTF,oI=g.icons;let probados=0;
  try{g.objectives=[];g.extraTF=[];g.icons=[];
   for(const pl of [0,1])for(let x=2;x<W-8;x+=1){
    for(const [ctl,ex,nom] of [[{x0:x,x1:x+6,y0:H-9.5,y1:H-3.5},{x0:x,x1:x+6,y0:H-9,y1:H-3},'borde superior a 3" justos'],[{x0:x,x1:x+6,y0:3.5,y1:9.5},{x0:x,x1:x+6,y0:3,y1:9},'borde inferior a 3" justos']]){
     if(g._rectOk(g,pl,ctl,[])===true){probados++;if(g._rectOk(g,pl,ex,[])!==false)viol('TR','rectOk acepta un terreno con '+nom+' (jugador '+(pl+1)+', x='+x+')');}}}
   if(probados<1)viol('TR','no se halló ningún terreno válido de control para probar el margen de 3" a los bordes largos');}
  finally{g.objectives=oO;g.extraTF=oX;g.icons=oI;}}
 // dividir ataques (Core): los objetivos adicionales ofrecidos excluyen al objetivo principal, destruidas, en reserva y fuera de alcance
 {const us=g.units.filter(x=>!x.destroyed&&!x.reserve);const att=us.find(x=>x.owner===0),oth=us.filter(x=>x!==att);if(oth.length<5)viol('SP','arena con menos de 5 unidades para probar splitTargets');else{
   const [t,v,d,r,f]=oth;const ag=g.agents[att.owner],oS=ag.splitTargets,oR=g.reach,oA=g.attack,oD=g.applyDamage,wS=att.weapons,dd=[d.destroyed,r.reserve];let got=null;
   try{att.weapons=[{k:'ranged',a:'2',r:24,s:3,d:'1'}];d.destroyed=true;r.reserve=true;g.reach=(a,m,w,e)=>e!==f;g.attack=()=>0;g.applyDamage=()=>({dealt:0,slain:0});ag.splitTargets=(gg,aa,mode,tt,cand)=>{got=cand.slice();return [];};
    g.resolveAttacks(att,t,[t,v,d,r,f],'ranged',false);
    if(!got)viol('SP','no se ofrecieron candidatos a splitTargets');else{if(got.includes(t))viol('SP','el objetivo principal aparece como adicional');if(got.includes(d))viol('SP','una unidad destruida aparece como objetivo adicional');if(got.includes(r))viol('SP','una unidad en reserva aparece como objetivo adicional');if(got.includes(f))viol('SP','una unidad fuera de alcance aparece como objetivo adicional');if(!got.includes(v))viol('SP','una unidad válida no se ofrece como objetivo adicional');}}
   finally{ag.splitTargets=oS;if(!oS)delete ag.splitTargets;g.reach=oR;g.attack=oA;g.applyDamage=oD;att.weapons=wS;d.destroyed=dd[0];r.reserve=dd[1];}}}
 // táctica «Comb the Area» (cartas de facción): todas las unidades del jugador a ≤3" de alguna reliquia; sin reliquias o con alguna unidad lejos NO se cumple
 {const oR=g.relics,xs=g.units.map(u=>({u,pos:u.models.map(q=>[q.x,q.y])}));try{const mine=g.live(0);
   g.relics=[];if(g.tacticMet('COMB THE AREA',0))viol('CB','sin reliquias en el campo la táctica «Comb the Area» no puede cumplirse');
   g.relics=[{x:30,y:22}];for(const u of g.units)u.models.forEach(q=>{q.x=-80;q.y=-80;});if(g.tacticMet('COMB THE AREA',0))viol('CB','con todas las unidades lejos de la reliquia se cumple');
   for(const u of mine)u.models.forEach(q=>{q.x=30;q.y=22;});if(!g.tacticMet('COMB THE AREA',0))viol('CB','con todas las unidades a ≤3" de la reliquia no se cumple');
   mine[0].models.forEach(q=>{q.x=-80;q.y=-80;});if(mine.length>1&&g.tacticMet('COMB THE AREA',0))viol('CB','con una unidad lejos de la reliquia se cumple');}
  finally{g.relics=oR;for(const x of xs)x.u.models.forEach((q,i)=>{q.x=x.pos[i][0];q.y=x.pos[i][1];});}}}
function todo(N,full){V.length=0;geom();consultas();combate(N);if(full){partida();espejo();movimiento();if(!process.argv.includes('--sin-delegados'))delegados();}return V.slice();}
if(process.argv.includes('--selftest')){let ok=true;const N=3000;const sano=todo(N,true);if(sano.length){console.log('✘ sano:',sano);ok=false;}else console.log('✔ sano sin violaciones');
 for(const m of ['asim','tras','mono','vpdown','ovl','perm','mirror','mvmax','asimx','live']){mut=m;let undoE=null;if(m==='live'){const o=P.live;P.live=function(p){return this.units.filter(u=>!u.destroyed&&!u.reserve&&(p===undefined&&u.owner===p));};undoE=()=>{P.live=o;};}if(m==='asimx'){const o=G.objGapM;G.objGapM=(a,b)=>o(a,b)+(b.x>35?0.9:0);undoE=()=>{G.objGapM=o;};}let r;try{r=todo(N,['vpdown','ovl','perm','mirror','mvmax','asimx'].includes(m));}catch(e){r=['excepción: '+String(e.message).slice(0,60)];}if(undoE)undoE();if(!r.length){console.log('✘ mutante no detectado:',m);ok=false;}else console.log('✔ mutante',m,'detectado');}mut='';
 console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
const r=todo(6000*MUL,true);console.log(r.length?'VIOLACIONES ('+r.length+'):\n  '+r.join('\n  '):'Sin violaciones.');process.exit(r.length?1:0);
