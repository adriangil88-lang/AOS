'use strict';
// ORÁCULO 56 — TERRENO «OBSCURING» (bloqueo de visibilidad por terreno) CON PEANAS OVALADAS (cierra el límite del oráculo 5: «la visibilidad por terreno no tiene un segundo cálculo independiente» para peanas ovaladas, tras corregir G.closestPts en el 55).
// FAQ abril 2026 (Terrain): la línea va del punto más cercano de la peana del atacante al punto más cercano de la peana del objetivo; si corta un terreno Obscuring, ese par de modelos no se ve (salvo FLY o ignorar terreno).
// Escenas dirigidas sobre despliegues reales (≥1 unidad con óvalos): g._terrBlocks(A,a,b) contra la regla recalculada con geometría independiente (lib_oval, contorno a 360 puntos, recorte de segmento propio); además g.modelSees y g.visible deben dar «no visible» si TODOS los pares están bloqueados.
//   node audit/gh_oracle56.js [partidas=10] | --selftest
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const G=require('../engine/geom.js');const L=require('./lib_oval.js');const {files}=S;const {Game}=require('../engine/game.js');const P=Game.prototype;
const LIMITS=['Terreno como caja 2D sin altura: el bloqueo por terreno Obscuring se compara solo como segmento 2D contra el rectángulo (no se contrasta el volumen 3D de las mallas; eso lo cubre el oráculo 13 sin terreno).','Solo terreno rectangular (los terrenos reales del mapa GH son rectángulos); no se prueban formas poligonales.','Peanas solapadas descartadas (el punto más cercano no está definido; en partida no pueden darse) y escenas con el segmento a ±0,02" del borde se omiten por tolerancia.','De «visible» solo se exige la implicación «todos los pares bloqueados ⇒ no visible»; el recíproco depende de las mallas 3D y de otros modelos (oráculo 13).','Regla (Spearhead Reference / Core 1.3): «A unit cannot be targeted by shooting attacks if it is behind or wholly on this terrain feature, unless IT has the Fly keyword» = FLY del OBJETIVO (corregido en el motor; antes miraba el atacante). El caso FLY (no bloquea) y «ignorar terreno» se prueban; DUDA: el Core 1.3 añade «enemy units that are not within its combat range» (los que están en combat range sí pueden disparar), pero la Spearhead Reference (2 págs.) no lo dice; el motor sigue la Spearhead (sin excepción). La errata de abril 2026 (TERRAIN) solo define «behind» y no toca esto. Pregunta para una persona: ¿en Spearhead un atacante dentro del combat range del objetivo tras Obscuring puede dispararle?'];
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
function esperado(A,B,a,b,TF){if(B.kw.includes('FLY'))return {v:false};if(L.overlapI({...a,r:a.r-2e-3,bx:a.bx!==undefined?a.bx-2e-3:undefined,bz:a.bz!==undefined?a.bz-2e-3:undefined},b))return {skip:true};const [p,q]=cercanos(a,b);const ob=TF.filter(T=>T.obscuring);const hit=ob.some(T=>segRect(p,q,T)),hg=ob.some(T=>segRect(p,q,grow(T,0.02))),hs=ob.some(T=>segRect(p,q,grow(T,-0.02)));if(hg!==hs)return {front:true};return {v:hit};}
function una(g,A,B,st){const sA=A.models.map(clone),sB=B.models.map(clone),terr=g.terrain,kw=B.kw,kwA=A.kw;
 try{B.kw=rnd()<0.15?[...kw.filter(k=>k!=='FLY'),'FLY']:kw.filter(k=>k!=='FLY');A.kw=rnd()<0.15?[...kwA.filter(k=>k!=='FLY'),'FLY']:kwA.filter(k=>k!=='FLY');const ca=g.centroid(A),cb=g.centroid(B);const ang=rnd()*2*Math.PI,d=3+rnd()*11;const tx=ca.x+Math.cos(ang)*d-cb.x,ty=ca.y+Math.sin(ang)*d-cb.y;B.models.forEach(m=>{m.x+=tx;m.y+=ty;});
  const cb2=g.centroid(B);const TF=[];const nT=1+(rnd()<0.4?1:0);for(let i=0;i<nT;i++){const t=0.2+rnd()*0.6;const cx=ca.x+(cb2.x-ca.x)*t+(rnd()-0.5)*3,cy=ca.y+(cb2.y-ca.y)*t+(rnd()-0.5)*3;const w=0.6+rnd()*(rnd()<0.3?8:3),h=0.6+rnd()*(rnd()<0.3?8:3);TF.push({x0:cx-w/2,x1:cx+w/2,y0:cy-h/2,y1:cy+h/2,cx,cy,kind:'Obstacle',obscuring:rnd()<0.75});}
  g.terrain=TF;g._losSig=null;g._losC=null;const blockedBy={};let todos=true,algo=false;
  A.models.forEach((a,ai)=>{let all=true,any=false,front=false;B.models.forEach((b,j)=>{const ex=esperado(A,B,a,b,TF);if(ex.skip){all=false;return;}if(ex.front){st.front++;front=true;all=false;return;}const real=!!g._terrBlocks(A,a,b,false,B);st.cmp++;if(real!==ex.v)viol('T1',`${A.name||A.id} modelo ${ai}→${B.name||B.id} modelo ${j}: motor ${real?'bloquea':'no bloquea'} y el oráculo ${ex.v?'bloquea':'no bloquea'} (peanas ${a.bx?'óvalo':'círculo'}–${b.bx?'óvalo':'círculo'}, FLY objetivo=${B.kw.includes('FLY')}, atacante=${A.kw.includes('FLY')})`);if(g._terrBlocks(A,a,b,true,B)){viol('T2','ignorar terreno sigue bloqueando');}if(!ex.v)all=false;});
   if(all&&!front){st.all++;g._losSig=null;g._losC=null;if(g.modelSees(A,ai,B,false))viol('T3',`modelSees ve a ${B.name||B.id} aunque todos los pares estén bloqueados por terreno Obscuring`);}else todos=false;});
  if(todos&&A.models.length){st.allU++;g._losSig=null;g._losC=null;if(g.visible(A,B,false))viol('T4','visible() ve a la unidad con todos los pares bloqueados por terreno Obscuring');}
 }finally{A.models.forEach((m,i)=>Object.assign(m,sA[i]));B.models.forEach((m,i)=>Object.assign(m,sB[i]));g.terrain=terr;B.kw=kw;A.kw=kwA;g._losSig=null;g._losC=null;}}
function suite(partidas){const st={cmp:0,front:0,all:0,allU:0};const n=files.length;
 for(let k=0;k<partidas;k++){const g=mk(1300+k,files[(k*3)%n],files[(k*3+29)%n],1+(k%12));if(!g)continue;const live=g.live().filter(u=>u.models.length);const ovs=live.filter(isOvU);
  for(const o of ovs){const foes=live.filter(e=>e.owner!==o.owner).sort(()=>rnd()-0.5).slice(0,3);for(const e of foes){for(let r=0;r<4;r++){una(g,o,e,st);una(g,e,o,st);}}}}
 return st;}
function selftest(){const out=[];V.length=0;let st=suite(5);out.push(['sano: sin violaciones ('+st.cmp+' comparaciones, '+st.all+' modelos totalmente bloqueados)',V.length===0&&st.cmp>200&&st.all>0]);if(V.length)console.log(V.slice(0,4).join('\n'));V.length=0;
 const ob=P._terrBlocks;const m=(name,patch)=>{V.length=0;P._terrBlocks=patch;try{suite(5);}finally{P._terrBlocks=ob;}out.push(['detecta '+name,V.length>0]);V.length=0;};
 m('un bloqueo siempre falso',()=>false);
 m('un bloqueo siempre verdadero',()=>true);
 m('un bloqueo que ignora FLY del objetivo',function(A,a,b,ig,B){return ob.call(this,A,a,b,ig,undefined);});
 m('un bloqueo que exime por FLY del ATACANTE (error corregido)',function(A,a,b,ig,B){if(A.kw.includes('FLY'))return false;return ob.call(this,A,a,b,ig,undefined);});
 m('un bloqueo que mide entre centros',function(A,a,b,ig,B){if(ig||B.kw.includes('FLY'))return false;for(const T of this.terrain){if(T.obscuring&&G.segHitsRect([a.x,a.y],[b.x,b.y],T))return true;}return false;});
 m('un bloqueo que trata todo el terreno como Obscuring',function(A,a,b,ig,B){if(ig||B.kw.includes('FLY'))return false;const w=G.closestPts(a,b);for(const T of this.terrain){if(G.segHitsRect(w[0],w[1],T))return true;}return false;});
 m('un bloqueo que ignora la orden de ignorar terreno',function(A,a,b,ig,B){return ob.call(this,A,a,b,false,B);});
 const oc=G.closestPts;{V.length=0;G.closestPts=(a,b)=>{const d=Math.hypot(b.x-a.x,b.y-a.y)||1e-9;return [{x:a.x,y:a.y},{x:b.x,y:b.y}];};try{suite(5);}finally{G.closestPts=oc;}out.push(['detecta closestPts con los centros',V.length>0]);V.length=0;}
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||10);const t0=Date.now();const st=suite(N);
 console.log(`Oráculo 56: ${N} partidas, ${st.cmp} comparaciones de bloqueo por Obscuring, ${st.all} modelos totalmente bloqueados (T3), ${st.allU} unidades totalmente bloqueadas (T4), ${st.front} omitidas por frontera; ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
