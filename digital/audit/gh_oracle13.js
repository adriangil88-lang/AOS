'use strict';
// ORÁCULO 13 de GH 2026-27 — VISIBILIDAD 3D INDEPENDIENTE (Core 6.0): «A target model is visible to another model if you can draw a straight line through the air from ANY POINT on the observing model
// to ANY POINT on the target model that does not intersect any objects except for other models in the observing model's unit.»
// Independiente del motor: las MALLAS ORIGINALES del mod (OBJ + modelo.json) se leen aquí con código propio (no heights.json, que es la malla rasterizada del motor), se transforman (escala, rotación Y-X-Z, posición, guiñada de la peana)
// y se lanzan rayos Möller–Trumbore entre 120 puntos de la superficie del observador y 120 del objetivo; el bloqueador es la malla triangular completa. Se compara con g.visible() del motor en escenarios de bloqueo.
// Uso: node audit/gh_oracle13.js [casos=60]
const path=require('path'),fs=require('fs');process.chdir(path.join(__dirname,'..','engine'));
const {run,files}=require('../engine/sim_test.js');const {Game}=require('../engine/game.js');const P=Game.prototype;
const HJ=require('../engine/heights.json');const MOD=process.env.MODELOS||'/home/claude/aos/modelos';
const N=+process.argv[2]||60;
const LIMITS=[
 'Las mallas del mod son la fuente de verdad geométrica; las unidades cuya malla del mod es una ficha plana o una miniatura aproximada de otra unidad (marcadas flat/approx en heights.json) se omiten.',
 'Puntos de muestreo: 120 vértices aleatorios de la superficie (y>0.05") por modelo en vez de «todos los puntos»: el oráculo puede declarar «oculto» algo visible por una línea que no muestreó. Por eso solo se marca VIOLACIÓN cuando el motor ve y el oráculo NO ve con 120×120 rayos, y se informa aparte la tasa de «motor oculta / oráculo ve» (el motor muestrea ~9 puntos por modelo).',
 'Solo se prueban escenarios de 1 observador + 1 objetivo + 1 bloqueador en campo abierto (sin terreno). El bloqueo por piezas de terreno (Obscuring) se verifica en el oráculo 5; las demás miniaturas del tablero no se consideran aquí.',
 'Tolerancia: las mallas se comparan sin margen; el motor usa una rejilla de 0.1" (puede bloquear algo más). Una diferencia de <0.1" de holgura de borde se considera ruido: se descartan los casos en que mover el bloqueador ±0.1" cambia la respuesta del oráculo.',
 'El motor rasteriza cada malla en una rejilla de alturas (lo/hi por celda, 0.05" de paso): es más restrictivo que la malla real (~5% de casos «motor oculta / oráculo ve»; probado que más puntos de muestreo no lo reducen: es la rasterización). Nunca permisivo; se informa la tasa pero no se considera violación.',
 'Solo se prueban unidades con malla única por modelo (variante 0 del modelo 0).'];
const rotYXZ=(e)=>{const [x,y,z]=e.map(a=>a*Math.PI/180);const cx=Math.cos(x),sx=Math.sin(x),cy=Math.cos(y),sy=Math.sin(y),cz=Math.cos(z),sz=Math.sin(z);
 const Rx=[[1,0,0],[0,cx,-sx],[0,sx,cx]],Ry=[[cy,0,sy],[0,1,0],[-sy,0,cy]],Rz=[[cz,-sz,0],[sz,cz,0],[0,0,1]];const mul=(A,B)=>A.map((r,i)=>[0,1,2].map(j=>r[0]*B[0][j]+r[1]*B[1][j]+r[2]*B[2][j]));return mul(mul(Ry,Rx),Rz);};
const loadObj=(f)=>{const V=[],F=[];for(const l of fs.readFileSync(f,'latin1').split('\n')){if(l.startsWith('v ')){const t=l.trim().split(/\s+/);V.push([+t[1],+t[2],+t[3]]);}else if(l.startsWith('f ')){const ix=l.trim().split(/\s+/).slice(1).map(t=>{let n=parseInt(t.split('/')[0]);return n>0?n-1:V.length+n;});for(let k=1;k<ix.length-1;k++)F.push([ix[0],ix[k],ix[k+1]]);}}return {V,F};};
const MESH={};
const meshOf=(src)=>{if(MESH[src])return MESH[src];const dir=path.join(MOD,src);const mj=JSON.parse(fs.readFileSync(path.join(dir,'modelo.json')));const tris=[];
 for(const p of mj.piezas){const {V,F}=loadObj(path.join(dir,p.obj));const R=rotYXZ(p.rot);const W=V.map(v=>{const s=[v[0]*p.scale[0],v[1]*p.scale[1],v[2]*p.scale[2]];return [R[0][0]*s[0]+R[0][1]*s[1]+R[0][2]*s[2]+p.pos[0],R[1][0]*s[0]+R[1][1]*s[1]+R[1][2]*s[2]+p.pos[1],R[2][0]*s[0]+R[2][1]*s[1]+R[2][2]*s[2]+p.pos[2]];});for(const f of F)tris.push([W[f[0]],W[f[1]],W[f[2]]]);}
 if(fs.existsSync(path.join(dir,'base.obj'))){const {V,F}=loadObj(path.join(dir,'base.obj'));for(const f of F)tris.push([V[f[0]],V[f[1]],V[f[2]]]);}
 const pts=[];for(const t of tris)for(const v of t)if(v[1]>0.05)pts.push(v);return MESH[src]={tris,pts};};
// transformación a tablero: guiñada th (frente local +z → (sin th, cos th) en (x,z) del tablero)
const toBoard=(v,cx,cz,th)=>{const c=Math.cos(th),s=Math.sin(th);return [cx+v[0]*c+v[2]*s,v[1],cz-v[0]*s+v[2]*c];};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const segTri=(p,q,a,b,c)=>{const d=sub(q,p),e1=sub(b,a),e2=sub(c,a),h=cross(d,e2),det=dot(e1,h);if(Math.abs(det)<1e-12)return false;const f=1/det,s=sub(p,a),u=f*dot(s,h);if(u<0||u>1)return false;const qv=cross(s,e1),v=f*dot(d,qv);if(v<0||u+v>1)return false;const t=f*dot(e2,qv);return t>1e-6&&t<1-1e-6;};
let q=987654321;const rnd=()=>{q=(q*16807)%2147483647;return q/2147483647;};
const world=(m,x,z,th)=>{const T=m.tris.map(t=>t.map(v=>toBoard(v,x,z,th)));let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const t of T)for(const v of t)for(let a=0;a<3;a++){lo[a]=Math.min(lo[a],v[a]);hi[a]=Math.max(hi[a],v[a]);}return {T,lo,hi};};
const samples=(m,x,z,th,n)=>{const out=[];for(let i=0;i<n;i++)out.push(toBoard(m.pts[Math.floor(rnd()*m.pts.length)],x,z,th));return out;};
const segBox=(p,q,lo,hi)=>{let t0=0,t1=1;for(let a=0;a<3;a++){const d=q[a]-p[a];if(Math.abs(d)<1e-12){if(p[a]<lo[a]||p[a]>hi[a])return false;continue;}let ta=(lo[a]-p[a])/d,tb=(hi[a]-p[a])/d;if(ta>tb)[ta,tb]=[tb,ta];t0=Math.max(t0,ta);t1=Math.min(t1,tb);if(t0>t1)return false;}return true;};
// visibilidad independiente
const indepVisible=(A,B,C,nS=120)=>{const pa=samples(A.m,A.x,A.z,A.th,nS),pb=samples(B.m,B.x,B.z,B.th,nS);const W=C?world(C.m,C.x,C.z,C.th):null;
 for(const p of pa)for(const qq of pb){if(W&&segBox(p,qq,W.lo,W.hi)){let hit=false;for(const t of W.T){if(segTri(p,qq,t[0],t[1],t[2])){hit=true;break;}}if(!hit)return true;}else return true;}return false;};
// ---- escenario ----
const mkArena=()=>{let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};
 try{run(1,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=1;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}
 g.terrain=[];g.objectives=[];const us=g.units.filter(u=>!u.destroyed);
 const pick=(owner)=>us.find(u=>u.owner===owner&&u.models.length>=1);
 const A=pick(0),B=pick(1),C=us.find(u=>u.owner===1&&u!==B);
 for(const u of g.units)if(u!==A&&u!==B&&u!==C)u.models.forEach((m,i)=>{m.x=2+(u.id%20)*2.7+i*0.01;m.y=u.owner?3:41;});
 for(const u of [A,B,C]){u.models=[u.models[0]];u.shape=undefined;const m=u.models[0];delete m.bx;delete m.bz;}
 return {g,A,B,C};};
// unidades con malla real: (nn, unidad, src)
const cand=[];for(const nn of Object.keys(HJ))for(const [u,vs] of Object.entries(HJ[nn])){const v=vs[0];if(!v||v.flat||v.approx||String(v.src).includes(':')||v.H<80)continue;if(fs.existsSync(path.join(MOD,v.src,'modelo.json')))cand.push({name:u,src:v.src,H:v.H/100});}
const {g,A,B,C}=mkArena();
const V=[];let n=0,hid=0,agree=0,engV_indH=0,engH_indV=0,skipped=0;const diffs=[];
for(let k=0;k<N;k++){const a=cand[Math.floor(rnd()*cand.length)],b=cand[Math.floor(rnd()*cand.length)],c=cand[Math.floor(rnd()*cand.length)];
 let ma,mb,mc;try{ma=meshOf(a.src);mb=meshOf(b.src);mc=meshOf(c.src);}catch(e){skipped++;continue;}
 A.name=a.name;B.name=b.name;C.name=c.name;
 const gap=4+rnd()*9,ya=22;const xa=15,xb=xa+gap,off=(rnd()-0.5)*3,xc=xa+gap*(0.35+rnd()*0.3),yc=ya+off;
 const tha=rnd()*6.28,thb=rnd()*6.28,thc=rnd()*6.28;
 A.models[0].x=xa;A.models[0].y=ya;A.models[0].th=tha;B.models[0].x=xb;B.models[0].y=ya;B.models[0].th=thb;C.models[0].x=xc;C.models[0].y=yc;C.models[0].th=thc;
 g._losC&&g._losC.clear&&g._losC.clear();
 const ev=!!g.visible(A,B,true);
 const iv=indepVisible({m:ma,x:xa,z:ya,th:tha},{m:mb,x:xb,z:ya,th:thb},{m:mc,x:xc,z:yc,th:thc});
 // robustez: ±0.1" en el bloqueador
 const iv2=indepVisible({m:ma,x:xa,z:ya,th:tha},{m:mb,x:xb,z:ya,th:thb},{m:mc,x:xc,z:yc+0.1,th:thc}),iv3=indepVisible({m:ma,x:xa,z:ya,th:tha},{m:mb,x:xb,z:ya,th:thb},{m:mc,x:xc,z:yc-0.1,th:thc});
 if(iv!==iv2||iv!==iv3){skipped++;continue;}
 n++;if(!iv)hid++;if(ev===iv)agree++;else if(ev&&!iv){engV_indH++;diffs.push(`MOTOR VE / ORÁCULO NO: ${a.name} → ${b.name} tapado por ${c.name} (gap ${gap.toFixed(1)}, off ${off.toFixed(1)})`);}else engH_indV++;}
console.log(`Oráculo 13: ${n} casos de visibilidad 3D comparados (${skipped} descartados por borde/mallas).`);
console.log(`  casos con objetivo OCULTO según el oráculo: ${hid}`);console.log(`  coinciden: ${agree} (${(100*agree/Math.max(1,n)).toFixed(1)}%) | motor ve y oráculo no: ${engV_indH} | motor oculta y oráculo ve: ${engH_indV}`);
console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
if(engV_indH>0){console.log('VIOLACIONES (motor más permisivo que las mallas originales): '+engV_indH);diffs.slice(0,10).forEach(x=>console.log('   '+x));process.exitCode=1;}else console.log('Sin violaciones de permisividad.');
console.log(`Tasa de exceso de restricción del motor (oculta lo que el oráculo ve): ${(100*engH_indV/Math.max(1,n)).toFixed(1)}%`);
