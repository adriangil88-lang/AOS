'use strict';
// ORÁCULO 49 — CONSOLIDACIÓN (PILE-IN) CON PEANAS OVALADAS (cierra el límite de los oráculos 9 y 11: «PILE-closer-skip-oval» y unidades con u.shape omitidas).
// Escenas dirigidas sobre estados reales de partida: se acerca una unidad (con óvalos, o contra un enemigo con óvalos) a un enemigo a 0,2–2,8" y se llama al g.pileIn real.
// Con la geometría independiente (audit/lib_oval.js, contorno a 360 puntos; auditada en el 47) se verifica el Core 15.3 que cita el motor:
//   P1 ningún modelo se mueve más de 3" (+ pileExtra);  P2 la unidad acaba coherente (Core 15.0, oráculo 48);  P3 ningún modelo solapa otro de cualquier unidad;
//   P4 sigue en combate (hueco <3" estricto + visibilidad del motor) con TODAS las unidades con las que estaba al empezar;
//   P5 existe una unidad objetivo de ésas respecto a la cual NINGÚN modelo acaba más lejos (hueco modelo→unidad);  P6 el modelo acaba dentro del tablero.
//   node audit/gh_oracle49.js [partidas=12] | --selftest
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const G=require('../engine/geom.js');const L=require('./lib_oval.js');const {files}=S;
const LIMITS=['Escenas dirigidas: la unidad se acerca al enemigo en una posición sintética (a 0,2–2,8") sobre el estado real de una partida; no se prueban pile-in que solo surgen de cargas reales encadenadas.','Los huecos modelo→unidad de modelos a más de 6" (circunscrito) antes y después se comparan con G.gap del motor (geometría auditada en el oráculo 47), no con el cálculo bruto, por coste.','La regla de que el pile-in «no atraviesa modelos» (modelPathOK, oráculo 11) y la prohibición de terreno inestable no se re-verifican aquí.','Solo elipses; no hay peanas poligonales en los datos. Tolerancia 2e-3".','La unidad objetivo que elige el motor no se conoce: se exige que exista alguna de las enemigas en combate al empezar que cumpla P5 (como el oráculo 9).','pileExtra (Twisted Grace) se toma de g.fx del motor.'];
const V=[];const viol=(r,m)=>{if(V.length<60&&!V.includes(r+': '+m))V.push(r+': '+m);};
let RS=777;const rnd=()=>{RS=(RS*1103515245+12345)&0x7fffffff;return RS/0x7fffffff;};
const isOvU=u=>u.models.some(L.isOv);
function cohI(U){const M=U.models,CR=(U.coh||0.5)+1e-9;if(M.length<=1)return {v:true,front:false};const need=M.length>=7?2:1;let front=false;
 const g=(i,j)=>{const a=M[i],b=M[j];if(Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r>CR+0.05)return 99;const x=L.gapI(a,b);if(Math.abs(x-CR)<1e-3)front=true;return x;};
 const adj=M.map((m,i)=>{let c=0;for(let j=0;j<M.length;j++)if(i!==j&&g(i,j)<=CR)c++;return c;});if(adj.some(c=>c<need))return {v:false,front};
 const seen=new Set([0]),q=[0];while(q.length){const i=q.pop();for(let j=0;j<M.length;j++)if(!seen.has(j)&&g(i,j)<=CR){seen.add(j);q.push(j);}}return {v:seen.size===M.length,front};}
function gM(m,e,far){let mn=1e18;for(const b of e.models){const bound=Math.hypot(m.x-b.x,m.y-b.y)-m.r-b.r;if(bound>6&&far)return null;mn=Math.min(mn,bound>12?bound:L.gapI(m,b));}return mn;}
const clone=m=>({...m});
function escena(g,u,e){// acerca u a e: traslada u hasta quedar a 0,2–2,8" (por G.gap) sin solapar a nadie
 const cu=g.centroid(u),ce=g.centroid(e);const ang=rnd()*2*Math.PI;const orig=u.models.map(clone);
 for(let d=14;d>0.5;d-=0.25){const tx=ce.x+Math.cos(ang)*d-cu.x,ty=ce.y+Math.sin(ang)*d-cu.y;u.models.forEach((m,i)=>{m.x=orig[i].x+tx;m.y=orig[i].y+ty;});
  const gp=G.unitGap(u,e);if(gp<2.8){if(gp<0.2||u.models.some(m=>g.units.some(o=>!o.destroyed&&!o.reserve&&o!==u&&o.models.some(q=>G.overlap(m,q))))||!g.inBoard(u.models)){break;}return {orig};}}
 u.models.forEach((m,i)=>{m.x=orig[i].x;m.y=orig[i].y;});return null;}
function una(g,u,e,hook,st){const sc=escena(g,u,e);if(!sc)return;const ph=g.phase;const savedE=e.models.map(clone);const b=u.models.map(clone);
 try{g.phase='combat';const was=g.enemiesInCombat(u).slice();const PX=g.fx(u,'pileExtra',{}).sum||0;const n0=u.models.length;
  if(hook)hook.pre&&hook.pre(g,u,e);
  g.pileIn(u);if(hook)hook.post&&hook.post(g,u,e,b);
  if(u.destroyed||u.models.length!==n0)return;
  const moved=u.models.some((m,i)=>Math.hypot(m.x-b[i].x,m.y-b[i].y)>1e-6);st.esc++;if(!moved)return;st.mov++;
  for(let i=0;i<b.length;i++){const d=Math.hypot(u.models[i].x-b[i].x,u.models[i].y-b[i].y);if(d>3+PX+1e-6){viol('P1',`${u.name} movió ${d.toFixed(2)}" (>${3+PX}")`);break;}}
  const c=cohI(u);if(!c.v&&!c.front)viol('P2',`${u.name} terminó el pile-in sin coherencia`);
  for(const m of u.models)for(const o of g.units){if(o.destroyed||o.reserve)continue;const list=o===u?u.models.filter(q=>q!==m):o.models;for(const q of list){if(Math.hypot(m.x-q.x,m.y-q.y)>=m.r+q.r)continue;if(L.overlapI(m,q))viol('P3',`${u.name} solapa con ${o===u?'sí misma':o.name} tras el pile-in`);}}
  if(!g.inBoard(u.models))viol('P6',`${u.name} acabó fuera del tablero`);
  if(was.length){st.comb++;let ok5=false;
   for(const e2 of was){if(e2.destroyed)continue;let mn=1e18;for(const m of u.models){const x=gM(m,e2,false);if(x!==null)mn=Math.min(mn,x);}
    if(!(mn<3-1e-6)&&Math.abs(mn-3)>1e-3)viol('P4',`${u.name} dejó de estar en combate con ${e2.name} (hueco independiente ${mn.toFixed(3)}")`);
    else if(!(g.visible(u,e2,true)&&g.visible(e2,u,true)))viol('P4',`${u.name} perdió la visibilidad con ${e2.name}`);
    if(u.models.every((m,i)=>{const f0=gM({...m,x:b[i].x,y:b[i].y,th:b[i].th},e2,true),f1=gM(m,e2,true);const A=f0===null?G.gap({...m,x:b[i].x,y:b[i].y,th:b[i].th},e2.models.reduce((a,q)=>G.gap(m,q)<G.gap(m,a)?q:a,e2.models[0])):f0,B=f1===null?Math.min(...e2.models.map(q=>G.gap(m,q))):f1;return B<=A+2e-3;}))ok5=true;}
   if(!ok5&&was.every(e2=>!e2.destroyed))viol('P5',`${u.name}: ningún objetivo (${was.map(x=>x.name).join(',')}) respecto al que todos los modelos acaben igual o más cerca`);}
 }finally{u.models.forEach((m,i)=>{Object.assign(m,sc.orig[i]);});e.models.forEach((m,i)=>Object.assign(m,savedE[i]));g.phase=ph;}}
function suite(partidas,hook){const st={esc:0,mov:0,comb:0,ov:0};const n=files.length;
 for(let k=0;k<partidas;k++){let g;try{S.run(100+k,files[(k*5)%n],files[(k*5+9)%n],false,{deploy:true,onGame:x=>{g=x;}});}catch(e){continue;}if(!g)continue;
  const live=g.units.filter(u=>!u.destroyed&&!u.reserve&&u.models.length);
  const ovs=live.filter(isOvU);
  for(const u of ovs){const foes=live.filter(e=>e.owner!==u.owner).sort(()=>rnd()-0.5).slice(0,3);for(const e of foes){st.ov++;una(g,u,e,hook,st);}}
  // enemigo ovalado contra una unidad redonda
  for(const e of ovs.slice(0,2)){const mine=live.filter(u=>u.owner!==e.owner&&!isOvU(u)).sort(()=>rnd()-0.5).slice(0,3);for(const u of mine){st.ov++;una(g,u,e,hook,st);}}}
 return st;}
function selftest(){const out=[];V.length=0;let st=suite(8);out.push(['sano: sin violaciones ('+st.esc+' escenas, '+st.mov+' con movimiento, '+st.comb+' en combate)',V.length===0&&st.mov>3]);if(V.length)console.log(V.slice(0,4).join('\n'));V.length=0;
 const m=(name,fn,post)=>{V.length=0;suite(8,{post});out.push(['detecta '+name,V.some(v=>v.startsWith(fn))]);V.length=0;};
 m('un pile-in de 5"','P1',(g,u)=>{if(u.models.length){const c=g.centroid(u);const m0=u.models[0];const a=Math.atan2(c.y-m0.y,c.x-m0.x)||1;m0.x+=Math.cos(a+1)*5;m0.y+=Math.sin(a+1)*5;}});
 m('un modelo lejos de la unidad (sin coherencia)','P2',(g,u)=>{if(u.models.length>1){u.models[0].x+=2.9;u.models[0].y+=2.9;}});
 m('un modelo encima de otro','P3',(g,u)=>{const o=g.units.find(x=>x!==u&&!x.destroyed&&!x.reserve&&x.models.length);if(o){u.models[0].x=o.models[0].x;u.models[0].y=o.models[0].y;}});
 m('una unidad que acaba lejos del enemigo','P4',(g,u,e,b)=>{const c=g.centroid(e);const d=Math.hypot(g.centroid(u).x-c.x,g.centroid(u).y-c.y)||1;for(const mm of u.models){mm.x+=(g.centroid(u).x-c.x)/d*2.9;mm.y+=(g.centroid(u).y-c.y)/d*2.9;}});
 m('un modelo que acaba más lejos del objetivo','P5',(g,u,e,b)=>{const c=g.centroid(e);const m0=u.models[0];const d=Math.hypot(m0.x-c.x,m0.y-c.y)||1;u.models[0].x+=(m0.x-c.x)/d*1.0;u.models[0].y+=(m0.y-c.y)/d*1.0;});
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||12);const t0=Date.now();const st=suite(N);
 console.log(`Oráculo 49: ${N} partidas, ${st.ov} escenas con óvalos, ${st.esc} válidas, ${st.mov} con movimiento, ${st.comb} en combate al empezar; ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
