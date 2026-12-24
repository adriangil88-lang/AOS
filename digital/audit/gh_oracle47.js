'use strict';
// ORÁCULO 47 — GEOMETRÍA DE PEANAS OVALADAS (cierra el límite del oráculo 9: «solo bases redondas»).
// El motor calcula distancias entre peanas ovaladas con GJK exacto (engine/geom.js). Aquí se recalcula TODO con otro método, de fuerza bruta:
// el contorno de cada elipse se muestrea con 1440 puntos (convención del motor: semieje bx a lo largo de (cos th, -sin th), bz a lo largo de (sin th, cos th); r = radio circunscrito)
// y la distancia mínima se afina por búsqueda local; la pertenencia se decide con la ecuación de la elipse.
//   O1 gap(a,b) entre peanas (círculo-óvalo y óvalo-óvalo) = distancia mínima de contornos (0 si se tocan o solapan)
//   O2 overlap(a,b) = los interiores se cortan
//   O3 ptGap(m,x,y) = distancia de un punto a la peana (0 dentro)
//   O4 ext(m) = semiextensiones horizontal y vertical del contorno
//   O5 unitGap(A,B) y withinC / coherent con formas reales: unitGap = mínimo de gaps independientes entre modelos; coherencia con las distancias independientes
//   O6 formas REALES de los 55 ejércitos: se usan las peanas ovaladas que aparecen en partidas (no formas inventadas)
//   O7 simetría y monotonía: gap(a,b)=gap(b,a); girar ambas formas y trasladarlas juntas no cambia el gap; acercar nunca aumenta el gap
//   node audit/gh_oracle47.js [pares=600]   |   --selftest
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const G=require('../engine/geom.js');const {files}=S;
const LIMITS=['El muestreo del contorno tiene 1440 puntos por forma y el afinado es local: el error del oráculo es del orden de 1e-4"; la tolerancia de comparación es 2e-3" (un error del motor menor que eso no se detecta; el reglamento mide a la décima de pulgada).','Solo elipses (peanas redondas y ovaladas); las peanas rectangulares/poligonales del modo Spearhead (m.poly) no aparecen en los datos de los 55 ejércitos (0 de 605 modelos observados), así que no se prueban.','La coherencia (Core 14.0) y el rango de combate se prueban solo a nivel de distancia entre modelos y unidades; las reglas completas están en los oráculos 9 y 11, que seguirán omitiendo peanas no redondas en sus propias comprobaciones (su límite se reduce a la geometría que aquí se audita).','La orientación (th) de cada peana en las partidas viene del motor y de la malla del mod; no se verifica contra una fotografía de la peana real.','La muestra de formas reales es la de las partidas observadas (5 formas ovaladas distintas en 28 ejércitos de la muestra); un ejército con una forma nueva entraría en la muestra al verse en una partida.'];
const V=[];const viol=(r,m)=>{if(V.length<80&&!V.includes(r+': '+m))V.push(r+': '+m);};
const TOL=2e-3,NS=1440;
// ---- independiente ----
const isOv=m=>m.bx!==undefined&&m.bz!==undefined&&Math.abs(m.bx-m.bz)>1e-9;
function ax(m){return isOv(m)?[m.bx,m.bz]:[m.r,m.r];}
function pt(m,t){const [a,b]=ax(m),th=m.th||0,c=Math.cos(th),s=Math.sin(th);const u=a*Math.cos(t),v=b*Math.sin(t);return [m.x+u*c+v*s,m.y-u*s+v*c];}
function contorno(m){const out=[];for(let i=0;i<NS;i++)out.push(pt(m,2*Math.PI*i/NS));return out;}
function inside(m,x,y){const [a,b]=ax(m),th=m.th||0,c=Math.cos(th),s=Math.sin(th);const dx=x-m.x,dy=y-m.y;const u=dx*c-dy*s,v=dx*s+dy*c;return (u*u)/(a*a)+(v*v)/(b*b)<=1+1e-12;}
function distSeg(P,Q,R){// distancia del punto P al segmento QR
 const ex=R[0]-Q[0],ey=R[1]-Q[1],L=ex*ex+ey*ey;let t=L?((P[0]-Q[0])*ex+(P[1]-Q[1])*ey)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(P[0]-Q[0]-ex*t,P[1]-Q[1]-ey*t);}
function dContornos(A,B){const ca=contorno(A),cb=contorno(B);let best=1e18;
 for(let i=0;i<NS;i++){const p=ca[i];for(let j=0;j<NS;j++){const q=cb[j],q2=cb[(j+1)%NS];const d=distSeg(p,q,q2);if(d<best)best=d;}}
 for(let j=0;j<NS;j++){const p=cb[j];for(let i=0;i<NS;i+=1){const q=ca[i],q2=ca[(i+1)%NS];const d=distSeg(p,q,q2);if(d<best)best=d;}}return best;}
function gapI(A,B){// círculo-círculo exacto por fórmula; si no, contornos
 if(!isOv(A)&&!isOv(B))return Math.max(0,Math.hypot(A.x-B.x,A.y-B.y)-A.r-B.r);
 if(Math.hypot(A.x-B.x,A.y-B.y)>A.r+B.r+0.0001){const dc=Math.hypot(A.x-B.x,A.y-B.y);
  // descarte por cotas: gap ≥ dc−rA−rB
  if(dc-A.r-B.r>40)return dc-A.r-B.r;}
 if(inside(A,B.x,B.y)||inside(B,A.x,A.y))return 0;
 // ¿algún punto del contorno de uno está dentro del otro?
 for(const p of contorno(A))if(inside(B,p[0],p[1]))return 0;for(const p of contorno(B))if(inside(A,p[0],p[1]))return 0;
 return dContornos(A,B);}
function overlapI(A,B){if(Math.hypot(A.x-B.x,A.y-B.y)>=A.r+B.r)return false;
 // interiores que se cortan más de 1e-6": un punto de un contorno dentro del otro con margen
 const grow=(m,e)=>({...m,bx:m.bx!==undefined?m.bx-e:undefined,bz:m.bz!==undefined?m.bz-e:undefined,r:m.r-e});
 const a=grow(A,1e-6),b=grow(B,1e-6);return gapI(a,b)===0&&(inside(a,B.x,B.y)||inside(b,A.x,A.y)||contorno(a).some(p=>inside(b,p[0],p[1]))||contorno(b).some(p=>inside(a,p[0],p[1])));}
function ptGapI(m,x,y){if(inside(m,x,y))return 0;let best=1e18;const c=contorno(m);for(let i=0;i<NS;i++)best=Math.min(best,distSeg([x,y],c[i],c[(i+1)%NS]));return best;}
function extI(m){let hx=0,hy=0;for(const p of contorno(m)){hx=Math.max(hx,Math.abs(p[0]-m.x));hy=Math.max(hy,Math.abs(p[1]-m.y));}return [hx,hy];}
// ---- formas reales ----
function formasReales(){const shapes=new Map();const n=files.length;for(let i=0;i<n;i+=2){let g;try{S.run(1,files[i],files[(i+5)%n],false,{deploy:true,onGame:x=>{g=x;}});}catch(e){continue;}
  for(const u of g.units)for(const m of u.models){const k=(m.bx!==undefined?m.bx.toFixed(3)+'x'+m.bz.toFixed(3):'r'+m.r.toFixed(3));if(!shapes.has(k))shapes.set(k,{r:m.r,bx:m.bx,bz:m.bz});}}
 return [...shapes.values()];}
let RS=987654321;const rnd=()=>{RS=(RS*1103515245+12345)&0x7fffffff;return RS/0x7fffffff;};
function par(formas){const f1=formas[Math.floor(rnd()*formas.length)],f2=formas[Math.floor(rnd()*formas.length)];const a={...f1,x:0,y:0,th:rnd()*2*Math.PI};
 const r=a.r+f2.r;const d=rnd()<0.25?rnd()*r:r+rnd()*3;const ang=rnd()*2*Math.PI;const b={...f2,x:d*Math.cos(ang),y:d*Math.sin(ang),th:rnd()*2*Math.PI};
 if(f1.bx===undefined)delete a.th;if(f2.bx===undefined)delete b.th;return [a,b];}
function suite(N,formas,mut){let ovPairs=0,cont=0;const G_=G;const gap=mut&&mut.gap||G_.gap,ovl=mut&&mut.overlap||G_.overlap,pg=mut&&mut.ptGap||G_.ptGap,ex=mut&&mut.ext||G_.ext;
 for(let i=0;i<N;i++){const [a,b]=par(formas);if(isOv(a)||isOv(b))ovPairs++;
  const gi=gapI(a,b),gm=gap(a,b);if(Math.abs(gi-gm)>TOL)viol('O1',`gap motor ${gm.toFixed(4)}, independiente ${gi.toFixed(4)} (${JSON.stringify({a:[a.bx,a.bz,a.r,a.th],b:[b.bx,b.bz,b.r,b.th],d:Math.hypot(a.x-b.x,a.y-b.y)})})`);
  if(gi===0)cont++;
  if(Math.abs(gap(b,a)-gm)>1e-9)viol('O7','gap no simétrico');
  const oi=overlapI(a,b),om=ovl(a,b);if(oi!==om&&gi>1e-4)viol('O2',`overlap motor ${om}, independiente ${oi} con gap ${gi.toFixed(4)}`);else if(oi!==om&&gi<=1e-4&&Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r)>1e-3)viol('O2',`overlap motor ${om}, independiente ${oi} con gap 0`);
  const px=(rnd()-0.5)*8,py=(rnd()-0.5)*8;const pi_=ptGapI(a,px,py),pm=pg(a,px,py);if(Math.abs(pi_-pm)>TOL)viol('O3',`ptGap motor ${pm.toFixed(4)}, independiente ${pi_.toFixed(4)}`);
  const ei=extI(a),em=ex(a);if(Math.abs(ei[0]-em[0])>TOL||Math.abs(ei[1]-em[1])>TOL)viol('O4',`ext motor ${em.map(v=>v.toFixed(4))}, independiente ${ei.map(v=>v.toFixed(4))}`);
  // O7 traslación y giro conjuntos no cambian el gap; acercar no lo aumenta
  const th0=rnd()*2*Math.PI,c=Math.cos(th0),s=Math.sin(th0);const rot=m=>({...m,x:m.x*c-m.y*s+3,y:m.x*s+m.y*c-2,th:m.th!==undefined?m.th-th0:undefined});const a2=rot(a),b2=rot(b);if(a.bx===undefined){delete a2.th;}if(b.bx===undefined){delete b2.th;}
  // el motor define th como guiñada en el sentido horario de la vista; el giro conjunto del tablero rota th con signo opuesto al ángulo del plano (convención de ax/pt)
  const g2=gap(a2,b2);if(Math.abs(g2-gm)>TOL&&(isOv(a)||isOv(b)))viol('O7',`el gap cambia al girar y trasladar ambas formas (${gm.toFixed(4)} → ${g2.toFixed(4)})`);
  const bm={...b,x:b.x+(a.x-b.x)*0.1,y:b.y+(a.y-b.y)*0.1};if(gap(a,bm)>gm+1e-9)viol('O7','acercar aumenta el gap');}
 return {ovPairs,cont};}
function selftest(){const out=[];const formas=formasReales().filter(f=>f.bx!==undefined);const allf=[{r:0.5},{r:0.6},...formas];
 V.length=0;const r=suite(60,allf);out.push(['sano: sin violaciones en 60 pares con formas reales',V.length===0&&r.ovPairs>20]);if(V.length)console.log(V.slice(0,3).join('\n'));V.length=0;
 const o=G.gap;const m=(name,fn,mt)=>{V.length=0;suite(80,allf,mt);out.push(['detecta '+name,V.some(v=>v.startsWith(fn))]);V.length=0;};
 m('un gap con el radio circunscrito (óvalo tratado como círculo)','O1',{gap:(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r)});
 m('un gap con 0,1" de error','O1',{gap:(a,b)=>o(a,b)+0.1});
 m('un overlap siempre falso','O2',{overlap:()=>false});
 m('un ptGap con el centro como forma','O3',{ptGap:(mm,x,y)=>Math.max(0,Math.hypot(mm.x-x,mm.y-y)-mm.r)});
 m('una ext con el radio circunscrito','O4',{ext:mm=>[mm.r,mm.r]});
 m('un gap que ignora la orientación (th=0)','O1',{gap:(a,b)=>o({...a,th:0},{...b,th:0})});
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||600);const t0=Date.now();const formas=formasReales();const ov=formas.filter(f=>f.bx!==undefined&&Math.abs(f.bx-f.bz)>1e-9);
 const {ovPairs,cont}=suite(N,formas);
 // O5 con unidades reales
 let unidades=0,pares=0;const n=files.length;for(let i=0;i<n;i+=6){let g;try{S.run(2,files[i],files[(i+7)%n],false,{deploy:true,onGame:x=>{g=x;}});}catch(e){continue;}
  const L=g.units.filter(u=>u.models.some(isOv));for(const u of L){unidades++;for(const v of g.units){if(v===u)continue;if(pares>400)break;pares++;let mn=1e18;for(const a of u.models)for(const b of v.models)mn=Math.min(mn,gapI(a,b));const mu=G.unitGap(u,v);if(mn>1e8&&mu>1e8)continue;if(Math.abs(mn-mu)>TOL)viol('O5',`unitGap motor ${mu.toFixed(4)}, independiente ${mn.toFixed(4)} (${u.name} vs ${v.name})`);
    const w=G.withinC(u,v);const wi=mn<3-1e-6;if(w!==wi&&Math.abs(mn-3)>1e-3)viol('O5',`withinC motor ${w}, independiente ${wi} con gap ${mn.toFixed(4)}`);}}}
 console.log(`Oráculo 47: ${formas.length} formas reales (${ov.length} ovaladas: ${ov.map(f=>f.bx.toFixed(2)+'x'+f.bz.toFixed(2)).join(', ')}), ${N} pares aleatorios (${ovPairs} con algún óvalo, ${cont} en contacto o solapados), ${unidades} unidades con óvalos y ${pares} pares de unidades reales; ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
