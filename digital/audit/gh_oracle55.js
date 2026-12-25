'use strict';
// ORÁCULO 55 — COBERTURA (COVER) CON PEANAS OVALADAS (cierra el límite del oráculo 4: «Cover: solo bases redondas»).
// Escenas dirigidas sobre despliegues reales: un atacante y un objetivo (al menos uno con óvalos) se colocan a 3–14" y se coloca un elemento de terreno rectangular entre ellos (o rodeando al objetivo). Se compara g.cover(att,tgt,'melee',modelo) real con la
// regla (terreno.js / FAQ abril 2026) recalculada con la geometría independiente (audit/lib_oval.js, contorno a 360 puntos; auditada en el 47):
//   V1 «wholly on»: la peana de TODOS los modelos del objetivo (extensión real del óvalo girado) dentro del rectángulo del terreno;
//   V2 «behind»: el segmento recto entre los puntos MÁS CERCANOS de la peana del modelo atacante y de la del modelo objetivo más cercano corta un terreno (algoritmo propio de recorte de segmento);
//   V3 sin cobertura si el objetivo es FLY o cargó este turno, y con terreno marcado noCover.
//   node audit/gh_oracle55.js [partidas=10] | --selftest
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const G=require('../engine/geom.js');const L=require('./lib_oval.js');const {files}=S;const {Game}=require('../engine/game.js');const P=Game.prototype;
const LIMITS=['Terreno como caja 2D sin altura (el volumen real del modelo 3D no se contrasta); «behind» con la segunda interpretación de la FAQ de abril 2026 (línea recta entre puntos más cercanos de las peanas), no con línea de visión 3D (límite heredado del oráculo 4).','Los puntos más cercanos de dos óvalos se obtienen del muestreo del contorno (360 puntos, error <5e-4"); si el segmento queda a menos de 0,02" del borde del terreno la escena se descarta como frontera.','Solo terreno rectangular alineado a los ejes (las 12 cartografías); no se prueban terrenos girados ni iconos (extraTF/icons) con ovalados.','Cobertura de objetivos fortificados (isCoA) no se prueba aquí (solo CoA).','Peanas solapadas entre atacante y objetivo (imposibles en partida) se descartan: el «punto más cercano» no está definido; las peanas que se TOCAN sí se prueban (el motor devuelve el punto de contacto).','Solo elipses; no hay peanas poligonales en los datos. Wholly-on con tolerancia 2e-3".'];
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
function una(g,att,tgt,hook,st){const sA=att.models.map(clone),sT=tgt.models.map(clone),tk=tgt.chargedTurn,kw=tgt.kw,terr=g.terrain;
 try{tgt.kw=rnd()<0.2?[...kw.filter(k=>k!=='FLY'),'FLY']:kw.filter(k=>k!=='FLY');tgt.chargedTurn=rnd()<0.2?g.round*10+g.turn:-9;const ca=g.centroid(att),ct=g.centroid(tgt);const ang=rnd()*2*Math.PI,d=3+rnd()*11;const tx=ca.x+Math.cos(ang)*d-ct.x,ty=ca.y+Math.sin(ang)*d-ct.y;tgt.models.forEach(m=>{m.x+=tx;m.y+=ty;});
  const mx=(ca.x+ct.x+tx)/2,my=(ca.y+ct.y+ty)/2;const cx=rnd()<0.25?ct.x+tx:mx+(rnd()-0.5)*4,cy=rnd()<0.25?ct.y+ty:my+(rnd()-0.5)*4;const w=2+rnd()*(rnd()<0.25?12:6),h=2+rnd()*(rnd()<0.25?12:6);
  const T={x0:cx-w/2,x1:cx+w/2,y0:cy-h/2,y1:cy+h/2,cx,cy,kind:'Obstacle'};if(rnd()<0.1)T.noCover=true;g.terrain=[T];
  for(const am of att.models){if(tgt.models.some(t=>Math.hypot(am.x-t.x,am.y-t.y)<am.r+t.r&&L.overlapI({...am,r:am.r-2e-3,bx:am.bx!==undefined?am.bx-2e-3:undefined,bz:am.bz!==undefined?am.bz-2e-3:undefined},t))){st.skip++;continue;}const ex=esperado(g,att,tgt,am,[T]);if(ex.front){st.skip++;continue;}const got=!!g.cover(att,tgt,'melee',am);st.cmp++;if(hook&&hook(g,att,tgt,am,T,got,viol))continue;if(got!==ex.v)viol(am.bx!==undefined||tgt.models.some(L.isOv)?'V2':'V2',`cobertura motor ${got}, independiente ${ex.v} (${att.name}→${tgt.name}; terreno ${T.x0.toFixed(1)}-${T.x1.toFixed(1)}×${T.y0.toFixed(1)}-${T.y1.toFixed(1)}; ${L.isOv(am)?'atacante oval':''} ${tgt.models.some(L.isOv)?'objetivo oval':''})`);}
 }finally{att.models.forEach((m,i)=>Object.assign(m,sA[i]));tgt.models.forEach((m,i)=>Object.assign(m,sT[i]));tgt.chargedTurn=tk;tgt.kw=kw;g.terrain=terr;}}
function puntos(st,cp){const F=[{r:0.6},{r:0.79},{bx:0.69,bz:1.18,r:1.18},{bx:1.02,bz:1.77,r:1.77},{bx:0.83,bz:1.48,r:1.48},{bx:1.38,bz:2.07,r:2.07},{bx:1.81,bz:2.36,r:2.36}];
 for(let i=0;i<150;i++){const f1=F[Math.floor(rnd()*F.length)],f2=F[Math.floor(rnd()*F.length)];if(f1.bx===undefined&&f2.bx===undefined)continue;const a={...f1,x:0,y:0,th:f1.bx!==undefined?rnd()*6.28:undefined},d=f1.r+f2.r+0.3+rnd()*6,an=rnd()*6.28;const b={...f2,x:d*Math.cos(an),y:d*Math.sin(an),th:f2.bx!==undefined?rnd()*6.28:undefined};
  const [p,q]=cp(a,b);const gi=L.gapI(a,b);st.cp=(st.cp||0)+1;const dd=Math.hypot(p.x-q.x,p.y-q.y);if(Math.abs(dd-gi)>3e-3)viol('V0',`closestPts devuelve un par a ${dd.toFixed(3)}" pero el hueco real es ${gi.toFixed(3)}" (${f1.bx?'óvalo':'círculo'}–${f2.bx?'óvalo':'círculo'})`);
  const eA=L.ptGapI(a,p.x,p.y),eB=L.ptGapI(b,q.x,q.y);if(eA>3e-3&&!L.inside(a,p.x,p.y)&&Math.abs(L.ptGapI(a,p.x,p.y))>3e-3)viol('V0','el punto A no está sobre la peana');}}
function suite(partidas,hook){const st={cmp:0,skip:0};puntos(st,G.closestPts);const n=files.length;
 for(let k=0;k<partidas;k++){const g=mk(1100+k,files[(k*3)%n],files[(k*3+29)%n],1+(k%12));if(!g)continue;const live=g.live().filter(u=>u.models.length);const ovs=live.filter(isOvU);
  for(const o of ovs){const foes=live.filter(e=>e.owner!==o.owner).sort(()=>rnd()-0.5).slice(0,3);for(const e of foes){for(let r=0;r<3;r++){una(g,o,e,hook,st);una(g,e,o,hook,st);}}}}
 return st;}
function selftest(){const out=[];V.length=0;let st=suite(6);out.push(['sano: sin violaciones ('+st.cmp+' comparaciones)',V.length===0&&st.cmp>60]);if(V.length)console.log(V.slice(0,4).join('\n'));V.length=0;
 const ocp=G.closestPts;{V.length=0;G.closestPts=(a,b)=>[{x:a.x,y:a.y},{x:b.x,y:b.y}];try{puntos({},G.closestPts);}finally{G.closestPts=ocp;}out.push(['detecta closestPts que devuelve los centros',V.some(v=>v.startsWith('V0'))]);V.length=0;}
 {V.length=0;G.closestPts=(a,b)=>{const p=ocp(a,b);return [p[1],p[0]];};try{puntos({},G.closestPts);}finally{G.closestPts=ocp;}out.push(['detecta closestPts con los puntos cruzados',V.some(v=>v.startsWith('V0'))]);V.length=0;}
 const oc=P.cover;const m=(name,patch)=>{V.length=0;P.cover=patch;try{suite(6);}finally{P.cover=oc;}out.push(['detecta '+name,V.some(v=>v.startsWith('V'))]);V.length=0;};
 m('una cobertura siempre falsa',()=>false);
 m('una cobertura siempre verdadera',()=>true);
 m('una cobertura que mide con el centro (no el óvalo)',function(att,tgt,mode,am){const sv=tgt.models.map(clone);tgt.models.forEach(x=>{delete x.bx;delete x.bz;x.r=0.01;});const sa={...am};const had=am.bx;try{am.r=0.01;delete am.bx;delete am.bz;return oc.call(this,att,tgt,mode,am);}finally{tgt.models.forEach((x,i)=>Object.assign(x,sv[i]));if(had!==undefined){am.bx=sa.bx;am.bz=sa.bz;}am.r=sa.r;}});
 m('una cobertura que ignora FLY y carga',function(att,tgt,mode,am){const k=tgt.kw,c=tgt.chargedTurn;tgt.kw=k.filter(x=>x!=='FLY');tgt.chargedTurn=-9;try{return oc.call(this,att,tgt,mode,am);}finally{tgt.kw=k;tgt.chargedTurn=c;}});
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||10);const t0=Date.now();const st=suite(N);
 console.log(`Oráculo 55: ${N} partidas, ${st.cmp} comparaciones de cobertura, ${st.cp} pares de puntos más cercanos, ${st.skip} descartadas por frontera; ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
