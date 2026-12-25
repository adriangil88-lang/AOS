'use strict';
// ORÁCULO 50 — MOVIMIENTO, RETIRADA Y CARGA CON PEANAS OVALADAS (cierra el límite del oráculo 11: «el resto usa distancias circulares: solo bases redondas»).
// Escenas dirigidas sobre estados reales: una unidad con óvalos (o un enemigo con óvalos) se coloca a distancia de un enemigo y se llama al doMove/doCharge reales.
// Con la geometría independiente (audit/lib_oval.js, contorno a 360 puntos; auditada en el 47) se verifica en la posición final:
//   M1 distancia por modelo ≤ movimiento máximo (g.maxMove, +6 máx. de Run, +13 en carga);  M2 dentro del tablero (extensión real de cada peana);  M3 ningún solape con ningún modelo;
//   M4 normal/run: no acaba en combate (hueco <3" estricto con visibilidad mutua);  M5 la unidad acaba coherente;  M6 retirada: acaba a ≥3" de todo enemigo;  M7 carga: si se mueve, acaba a ≤½" de algún enemigo.
//   node audit/gh_oracle50.js [partidas=10] | --selftest
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const G=require('../engine/geom.js');const L=require('./lib_oval.js');const {files}=S;
const LIMITS=['Escenas dirigidas: la unidad se coloca en una posición sintética sobre el estado real de una partida; el destino lo elige el oráculo al azar (hacia/lejos del enemigo), no la IA.','El trayecto (no atravesar modelos, camino en rectas, coste vertical) sigue en el oráculo 11 con círculos; aquí solo se audita la posición FINAL y la distancia en línea recta de cada modelo.','La distancia de carga se acota con 13" (12" + 1 por rodeo); no se reconstruye la tirada 2D6 porque la carga real usa dados del motor.','Movimiento volador (FLY) y habilidades que cambian el máximo se toman de g.maxMove del motor; los casos con fx especiales no se fuerzan.','La visibilidad requerida para el combate (A→B y B→A, ignorando terreno) se toma del motor; solo se audita la parte de distancia.','Solo elipses; no hay peanas poligonales en los datos. Tolerancia 2e-3".','El daño mortal de la retirada se deshace al restaurar la escena; no se audita aquí (oráculo 11/2).'];
const V=[];const viol=(r,m)=>{if(V.length<60&&!V.includes(r+': '+m))V.push(r+': '+m);};
let RS=2025;const rnd=()=>{RS=(RS*1103515245+12345)&0x7fffffff;return RS/0x7fffffff;};
const isOvU=u=>u.models.some(L.isOv);const clone=m=>({...m});
function cohI(U){const M=U.models,CR=(U.coh||0.5)+1e-9;if(M.length<=1)return {v:true,front:false};const need=M.length>=7?2:1;let front=false;
 const g=(i,j)=>{const a=M[i],b=M[j];if(Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r>CR+0.05)return 99;const x=L.gapI(a,b);if(Math.abs(x-CR)<1e-3)front=true;return x;};
 const adj=M.map((m,i)=>{let c=0;for(let j=0;j<M.length;j++)if(i!==j&&g(i,j)<=CR)c++;return c;});if(adj.some(c=>c<need))return {v:false,front};
 const seen=new Set([0]),q=[0];while(q.length){const i=q.pop();for(let j=0;j<M.length;j++)if(!seen.has(j)&&g(i,j)<=CR){seen.add(j);q.push(j);}}return {v:seen.size===M.length,front};}
function uGap(A,B,lim){let mn=1e18;for(const a of A.models)for(const b of B.models){const bound=Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r;if(bound>(lim||3.5))continue;mn=Math.min(mn,L.gapI(a,b));}return mn;}
const SAVE=['movedTurn','chargedTurn','ranTurn','noChargeT','noShootT','noChargeBy','_mvT','_paths','dmg','destroyed','reserve'];
function snap(u){const o={models:u.models.map(clone)};for(const k of SAVE)o[k]=u[k];return o;}
function rest(u,o){u.models.length=0;o.models.forEach(m=>u.models.push(m));for(const k of SAVE)u[k]=o[k];}
function colocar(g,u,e,lo,hi){const cu=g.centroid(u),ce=g.centroid(e),orig=u.models.map(clone);
 for(let t=0;t<14;t++){const ang=rnd()*2*Math.PI;let ok=null;for(let d=18;d>0.5;d-=0.25){const tx=ce.x+Math.cos(ang)*d-cu.x,ty=ce.y+Math.sin(ang)*d-cu.y;u.models.forEach((m,i)=>{m.x=orig[i].x+tx;m.y=orig[i].y+ty;});
   const gp=G.unitGap(u,e);if(gp<hi){if(gp<lo||!g.inBoard(u.models)||u.models.some(m=>g.units.some(o=>!o.destroyed&&!o.reserve&&o!==u&&o.models.some(q=>G.overlap(m,q)))))break;ok=true;break;}}
  if(ok)return orig;}
 u.models.forEach((m,i)=>{m.x=orig[i].x;m.y=orig[i].y;});return null;}
function final(g,u,e,kind,b,maxM,st){const after=u.models;if(!after.some((a,i)=>Math.hypot(a.x-b[i].x,a.y-b[i].y)>1e-6))return;st.mov++;
 const lim=maxM+(kind==='charge'?13:0)+1e-6;
 for(let i=0;i<after.length;i++){const d=Math.hypot(after[i].x-b[i].x,after[i].y-b[i].y);if(d>lim){viol('M1',`${u.name} (${kind}) movió ${d.toFixed(2)}" > ${lim.toFixed(2)}"`);break;}}
 for(const m of after){const [hx,hy]=L.extI(m);if(m.x-hx<-2e-3||m.y-hy<-2e-3||m.x+hx>g.W+2e-3||m.y+hy>g.H+2e-3){viol('M2',`${u.name} (${kind}) acabó fuera del tablero (${m.x.toFixed(2)},${m.y.toFixed(2)})`);break;}}
 for(const m of after)for(const o of g.units){if(o.destroyed||o.reserve)continue;const list=o===u?after.filter(q=>q!==m):o.models;for(const q of list){if(Math.hypot(m.x-q.x,m.y-q.y)>=m.r+q.r)continue;if(L.overlapI(m,q))viol('M3',`${u.name} (${kind}) solapa con ${o===u?'sí misma':o.name}`);}}
 const c=cohI(u);if(!c.v&&!c.front)viol('M5',`${u.name} (${kind}) acabó sin coherencia`);
 const foes=g.live(1-u.owner).filter(x=>x.models.length);
 if(kind==='normal'||kind==='run'){for(const f of foes){const gp=uGap(u,f);if(gp<3-1e-6&&Math.abs(gp-3)>1e-3&&g.visible(u,f,true)&&g.visible(f,u,true))viol('M4',`${u.name} (${kind}) acabó en combate con ${f.name} (hueco ${gp.toFixed(3)}")`);}}
 if(kind==='retreat'){for(const f of foes){const gp=uGap(u,f);if(gp<3-1e-6&&Math.abs(gp-3)>1e-3)viol('M6',`${u.name} se retiró y acabó a ${gp.toFixed(3)}" de ${f.name}`);}}
 if(kind==='charge'){let mn=1e18;for(const f of foes)mn=Math.min(mn,uGap(u,f,1.2));if(!(mn<=0.5+1e-3))viol('M7',`${u.name} cargó y acabó a ${mn>1e17?'>1.2':mn.toFixed(3)}" del enemigo más cercano (>½")`);}}
function escena(g,u,e,kind,hook,st){const lo=kind==='retreat'?0.3:(kind==='charge'?4:3.2),hi=kind==='retreat'?2.4:(kind==='charge'?9:12);const sUn=snap(u),sE=snap(e);const orig=colocar(g,u,e,lo,hi);if(!orig)return;
 const ph=g.phase,act=g.active,tur=g.turn;try{st.esc++;const b=u.models.map(clone);const ce=g.centroid(e),cu=g.centroid(u);
  g.phase=kind==='charge'?'charge':'movement';g.active=u.owner;
  if(kind==='charge'){if(!g.canCharge||true){g.doCharge(u,e);}}
  else{const away=kind==='retreat';const k=away?-1:1;const dx=(ce.x-cu.x),dy=(ce.y-cu.y),d=Math.hypot(dx,dy)||1;const jit=(rnd()-0.5)*0.8;const dest={x:cu.x+k*(dx/d*14+jit*dy/d*14),y:cu.y+k*(dy/d*14-jit*dx/d*14)};
   const inC=g.inCombat(u);if(away&&!inC)return;if(!away&&inC)return;g.doMove(u,kind==='retreat'?'retreat':(rnd()<0.3?'run':'normal'),dest);}
  const mk=kind==='retreat'?'retreat':(u.ranTurn===(g.round*10+g.turn)?'run':kind);
  if(hook&&!u.destroyed&&u.models.length===b.length&&e.models.length)hook(g,u,e,b);
  if(!u.destroyed&&u.models.length===b.length)final(g,u,e,mk,b,g.maxMove(u)+(mk==='run'?6:0),st);
 }finally{rest(u,sUn);rest(e,sE);g.phase=ph;g.active=act;g.turn=tur;}}
function suite(partidas,hook){const st={esc:0,mov:0};const n=files.length;
 for(let k=0;k<partidas;k++){let g;try{S.run(300+k,files[(k*4)%n],files[(k*4+11)%n],false,{deploy:true,onGame:x=>{g=x;}});}catch(e){continue;}if(!g)continue;
  const live=g.units.filter(u=>!u.destroyed&&!u.reserve&&u.models.length);const ovs=live.filter(isOvU);
  for(const u of ovs){const foes=live.filter(e=>e.owner!==u.owner).sort(()=>rnd()-0.5).slice(0,2);for(const e of foes)for(const kind of ['normal','retreat','charge'])escena(g,u,e,kind,hook,st);}
  for(const e of ovs.slice(0,2)){const mine=live.filter(u=>u.owner!==e.owner&&!isOvU(u)).sort(()=>rnd()-0.5).slice(0,2);for(const u of mine)for(const kind of ['normal','retreat','charge'])escena(g,u,e,kind,hook,st);}}
 return st;}
function selftest(){const out=[];V.length=0;let st=suite(8);out.push(['sano: sin violaciones ('+st.esc+' escenas, '+st.mov+' con movimiento)',V.length===0&&st.mov>3]);if(V.length)console.log(V.slice(0,4).join('\n'));V.length=0;
 const m=(name,fn,hook)=>{V.length=0;suite(8,hook);out.push(['detecta '+name,V.some(v=>v.startsWith(fn))]);V.length=0;};
 m('un movimiento de 40"','M1',(g,u)=>{for(const mm of u.models)mm.x+=40;});
 m('una unidad fuera del tablero','M2',(g,u)=>{for(const mm of u.models)mm.x=g.W+5;});
 m('un modelo encima de otro','M3',(g,u,e)=>{u.models[0].x=e.models[0].x;u.models[0].y=e.models[0].y;});
 m('un modelo separado de la unidad','M5',(g,u,e,b)=>{if(u.models.length>1){u.models[0].x+=3;u.models[0].y+=3;}});
 m('acabar pegado al enemigo tras mover','M4',(g,u,e,b)=>{const ce=g.centroid(e),cu=g.centroid(u);const d=Math.hypot(ce.x-cu.x,ce.y-cu.y)||1;for(const mm of u.models){mm.x+=(ce.x-cu.x)/d*Math.max(0,d-4);mm.y+=(ce.y-cu.y)/d*Math.max(0,d-4);}});
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||10);const t0=Date.now();const st=suite(N);
 console.log(`Oráculo 50: ${N} partidas, ${st.esc} escenas, ${st.mov} con movimiento; ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
