'use strict';
// ORÁCULO 60 — TIPOS DE TERRENO DEL GH Y SUS HABILIDADES (Core 1.4 + tarjeta de terreno del GH pág. 51): cada pieza del mapa GH es Obstacle (Cover, Unstable), Obscuring Terrain (Cover, Obscuring, Unstable), Area Terrain (solo Cover) o Place of Power (Cover, Place of Power, Unstable); Unstable solo afecta a la parte de más de 1" de alto.
// FALLOS REALES DEL MOTOR (corregidos): (1) los Places of Power no daban Cover (noCover:true) aunque el Core 1.4.4 les da Cover; (2) el Area Terrain y las piezas de ≤1" (fichas Obscuring planas) se trataban como Unstable aunque el Core 1.4.3 solo les da Cover / Unstable es solo de más de 1" de alto.
//   T1 inventario: las piezas de los 12 planes solo son de los 4 tipos; ninguna es Impassable (ningún tipo del Core la trae: no hay terreno Impassable que auditar);
//   T2 g.unstableHit([modelo sobre la pieza]) == (tipo con Unstable ∧ altura >1");
//   T3 g.cover (modelo único redondo/ovalado sobre/tras la pieza) contra la regla recalculada con lib_oval: todos los tipos dan Cover (wholly on / behind / FLY / carga).
//   node audit/gh_oracle60.js [planes=12] | --selftest
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const G=require('../engine/geom.js');const L=require('./lib_oval.js');const {files}=S;const {Game}=require('../engine/game.js');const P=Game.prototype;
const LIMITS=['Los tipos de terreno de cada pieza (Obstacle/Obscuring/Area/Place of Power) vienen de la etiqueta del mod en gh_terrain2.json; el Core dice que «los jugadores acuerdan el tipo antes de la batalla»: no hay fuente oficial que asigne tipo a cada pieza (la asignación del mod se acepta).','La altura de cada pieza (h del mod, en pulgadas) se toma como uniforme sobre toda la huella: una pieza de más de 1" cuenta entera como Unstable aunque tenga zonas bajas (la malla real de los terrenos GH no se ha rasterizado; sí la de los de Spearhead, oráculo 58).','Impassable existe como habilidad en la tarjeta pero ningún tipo del Core la trae: queda sin implementar (no hay pieza que la use); si una regla de batalla la diera, faltaría.','Solo modelos únicos en las escenas de Cover (las peanas múltiples se audita en el oráculo 55 con terreno rectangular genérico).','Huellas rectangulares alineadas a ejes (caja envolvente del terreno girado, límite heredado de gh_terrain.js).'];
const V=[];const viol=(r,m)=>{if(V.length<60&&!V.includes(r+': '+m))V.push(r+': '+m);};
let RS=5555;const rnd=()=>{RS=(RS*1103515245+12345)&0x7fffffff;return RS/0x7fffffff;};
const isOvU=u=>u.models.some(L.isOv);const clone=m=>({...m});
function mk(seed,fa,fb,plan){let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};try{S.run(seed,fa,fb,false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=plan;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}return g;}
// recorte de Liang-Barsky independiente
function segRect(a,b,R){let t0=0,t1=1;const dx=b[0]-a[0],dy=b[1]-a[1];for(const [p,q] of [[-dx,a[0]-R.x0],[dx,R.x1-a[0]],[-dy,a[1]-R.y0],[dy,R.y1-a[1]]]){if(p===0){if(q<0)return false;}else{const r=q/p;if(p<0){if(r>t1)return false;if(r>t0)t0=r;}else{if(r<t0)return false;if(r<t1)t1=r;}}}return t0<=t1;}
const grow=(R,e)=>({x0:R.x0-e,y0:R.y0-e,x1:R.x1+e,y1:R.y1+e});
function cercanos(A,B){// pares de puntos más cercanos entre contornos (muestreo + afinado)
 if(!L.isOv(A)&&!L.isOv(B)){const d=Math.hypot(B.x-A.x,B.y-A.y)||1e-9;return [[A.x+(B.x-A.x)/d*A.r,A.y+(B.y-A.y)/d*A.r],[B.x-(B.x-A.x)/d*B.r,B.y-(B.y-A.y)/d*B.r]];}
 const ca=L.contorno(A),cb=L.contorno(B);let best=1e18,pa=null,pb=null;for(const p of ca)for(const q of cb){const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d<best){best=d;pa=p;pb=q;}}return [pa,pb];}
function esperado(g,att,tgt,am,TF){if(tgt.kw.includes('FLY')||tgt.chargedTurn===g.round*10+g.turn)return {v:false};
 for(const T of TF){if(T.noCover)continue;let on=true;for(const m of tgt.models){const [hx,hy]=L.extI(m);if(!(m.x-hx>=T.x0-2e-3&&m.x+hx<=T.x1+2e-3&&m.y-hy>=T.y0-2e-3&&m.y+hy<=T.y1+2e-3))on=false;}
  if(on)return {v:true};}
 let b=null,bg=1e18;for(const t of tgt.models){const d=Math.hypot(am.x-t.x,am.y-t.y)-am.r-t.r;if(d<bg){bg=d;b=t;}}
 // modelo objetivo más cercano por hueco real (independiente)
 let bi=null,bgi=1e18;for(const t of tgt.models){const gp=L.gapI(am,t);if(gp<bgi-1e-6){bgi=gp;bi=t;}}
 if(!bi)return {v:false};const [p,q]=cercanos(am,bi);const act=TF.filter(T=>!T.noCover);const hit=act.some(T=>segRect(p,q,T)),hitG=act.some(T=>segRect(p,q,grow(T,0.02))),hitS=act.some(T=>segRect(p,q,grow(T,-0.02)));if(hitG!==hitS)return {front:true};return {v:hit};}
function esperado(g,att,tgt,am,TF){if(tgt.kw.includes('FLY')||tgt.chargedTurn===g.round*10+g.turn)return {v:false};
 for(const T of TF){if(T.noCover)continue;let on=true;for(const m of tgt.models){const [hx,hy]=L.extI(m);if(!(m.x-hx>=T.x0-2e-3&&m.x+hx<=T.x1+2e-3&&m.y-hy>=T.y0-2e-3&&m.y+hy<=T.y1+2e-3))on=false;}
  if(on)return {v:true};}
 let b=null,bg=1e18;for(const t of tgt.models){const d=Math.hypot(am.x-t.x,am.y-t.y)-am.r-t.r;if(d<bg){bg=d;b=t;}}
 // modelo objetivo más cercano por hueco real (independiente)
 let bi=null,bgi=1e18;for(const t of tgt.models){const gp=L.gapI(am,t);if(gp<bgi-1e-6){bgi=gp;bi=t;}}
 if(!bi)return {v:false};const [p,q]=cercanos(am,bi);const act=TF.filter(T=>!T.noCover);const hit=act.some(T=>segRect(p,q,T)),hitG=act.some(T=>segRect(p,q,grow(T,0.02))),hitS=act.some(T=>segRect(p,q,grow(T,-0.02)));if(hitG!==hitS)return {front:true};return {v:hit};}

const TIPOS={'Obstacle':{cover:1,unst:1},'Obscuring':{cover:1,obs:1,unst:1},'Area Terrain':{cover:1},'Place of Power':{cover:1,pop:1,unst:1}};
const SH=[{r:0.6},{r:0.79},{bx:0.69,bz:1.18,r:1.18},{bx:1.02,bz:1.77,r:1.77},{bx:1.38,bz:2.07,r:2.07}];
const mod=(f,x,y,e)=>{const m={x,y,r:f.r+e};if(f.bx!==undefined){m.bx=f.bx+e;m.bz=f.bz+e;m.th=rnd()*6.2832;}return m;};
function gapRect(m,R){const dpt=(x,y)=>Math.hypot(Math.max(R.x0-x,0,x-R.x1),Math.max(R.y0-y,0,y-R.y1));const c=L.contorno(m);let best=1e18;for(const p of c){const d=dpt(p[0],p[1]);if(d<best)best=d;}if(best===0)return 0;for(const [x,y] of [[R.x0,R.y0],[R.x1,R.y0],[R.x0,R.y1],[R.x1,R.y1],[(R.x0+R.x1)/2,(R.y0+R.y1)/2]])if(L.inside(m,x,y))return 0;for(let i=0;i<c.length;i++)if(segRect(c[i],c[(i+1)%c.length],{x0:R.x0,x1:R.x1,y0:R.y0,y1:R.y1}))return 0;return best;}
function t3(g,T,st){const live=g.live().filter(u=>u.models.length&&!u.reserve);const A=live.find(u=>u.owner===0),B=live.find(u=>u.owner===1);if(!A||!B)return;const sA=A.models,sB=B.models,terr=g.terrain,kwB=B.kw,ct=B.chargedTurn;
 try{A.models=[{...sA[0]}];B.models=[{...sB[0]}];g.terrain=[T];for(let i=0;i<14;i++){const f=SH[Math.floor(rnd()*SH.length)],f2=SH[Math.floor(rnd()*SH.length)];B.kw=rnd()<0.15?[...kwB.filter(k=>k!=='FLY'),'FLY']:kwB.filter(k=>k!=='FLY');B.chargedTurn=rnd()<0.15?g.round*10+g.turn:-9;
   const tx=T.x0-1+rnd()*(T.x1-T.x0+2),ty=T.y0-1+rnd()*(T.y1-T.y0+2);const ang=rnd()*6.2832,d=2.5+rnd()*8;const ax=tx+Math.cos(ang)*d,ay=ty+Math.sin(ang)*d;
   A.models=[mod(f,ax,ay,0)];B.models=[mod(f2,tx,ty,0)];if(L.gapI(A.models[0],B.models[0])<=0.01)continue;
   const ex=esperado(g,A,B,A.models[0],[T]);if(ex.front){st.fr++;continue;}const got=!!g.cover(A,B,'melee',A.models[0]);st.t3++;if(got!==ex.v)viol('T3',`${T.kind} (${T.x0.toFixed(1)},${T.y0.toFixed(1)}): cover motor=${got} oráculo=${ex.v} (FLY=${B.kw.includes('FLY')}, carga=${B.chargedTurn!==-9})`);}
 }finally{A.models=sA;B.models=sB;g.terrain=terr;B.kw=kwB;B.chargedTurn=ct;}}
function t2(g,T,st){const terr=g.terrain;try{g.terrain=[T];const tp=T.kind==='Obscuring'?TIPOS.Obscuring:TIPOS[T.kind];const exp=!!(tp&&tp.unst&&T.h>1);for(let i=0;i<12;i++){const f=SH[Math.floor(rnd()*SH.length)];const m=mod(f,T.x0+rnd()*(T.x1-T.x0),T.y0+rnd()*(T.y1-T.y0),0);if(gapRect(m,T)>1e-9)continue;const got=!!g.unstableHit([m]);st.t2++;if(got!==exp)viol('T2',`${T.kind} h=${T.h}: unstableHit=${got}, esperado ${exp}`);}}finally{g.terrain=terr;}}
function suite(planes){const st={t1:0,t2:0,t3:0,fr:0};const n=files.length;const cont={};
 for(let pl=1;pl<=planes;pl++){const g=mk(1900+pl,files[(pl*3)%n],files[(pl*3+29)%n],pl);if(!g)continue;
  for(const T of g.terrain){st.t1++;cont[T.kind]=(cont[T.kind]||0)+1;if(!TIPOS[T.kind])viol('T1',`plan ${pl}: tipo desconocido ${T.kind}`);if(T.impassable)viol('T1','pieza Impassable no soportada');t2(g,T,st);t3(g,T,st);}}
 st.cont=cont;return st;}
function selftest(){const out=[];V.length=0;let st=suite(4);out.push(['sano: sin violaciones ('+st.t1+' piezas, '+st.t2+' T2, '+st.t3+' T3)',V.length===0&&st.t2>150&&st.t3>300]);if(V.length)console.log(V.slice(0,4).join('\n'));V.length=0;
 const m=(name,k,patch)=>{V.length=0;const o=P[k];P[k]=patch;try{suite(4);}finally{P[k]=o;}out.push(['detecta '+name,V.length>0]);V.length=0;};
 m('un Unstable en todo terreno (incluido Area Terrain y piezas bajas)','terrUnstable',()=>true);
 m('un Unstable que ignora la altura','terrUnstable',function(T){return T.kind!=='Area Terrain';});
 m('un Unstable que nunca se da','terrUnstable',()=>false);
 m('un Unstable que excluye el Place of Power','terrUnstable',function(T){return T.kind!=='Area Terrain'&&T.kind!=='Place of Power'&&T.h>1;});
 const oc=P.cover;m('una cobertura sin Place of Power','cover',function(att,tgt,mode,am){const t=this.terrain;this.terrain=t.filter(T=>T.kind!=='Place of Power');try{return oc.call(this,att,tgt,mode,am);}finally{this.terrain=t;}});
 m('una cobertura sin Area Terrain','cover',function(att,tgt,mode,am){const t=this.terrain;this.terrain=t.filter(T=>T.kind!=='Area Terrain');try{return oc.call(this,att,tgt,mode,am);}finally{this.terrain=t;}});
 m('una cobertura siempre falsa','cover',()=>false);
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||12);const t0=Date.now();const st=suite(N);
 console.log(`Oráculo 60: ${N} planes, ${st.t1} piezas (${JSON.stringify(st.cont)}), ${st.t2} comprobaciones Unstable, ${st.t3} de Cover, ${st.fr} omitidas por frontera; ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
