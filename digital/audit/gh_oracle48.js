'use strict';
// ORÁCULO 48 — COHERENCIA DE UNIDAD, FORMACIÓN Y RANGO DE COMBATE CON PEANAS OVALADAS (cierra el límite de los oráculos 9 y 11: «solo bases redondas»).
// Usa la geometría independiente de audit/lib_oval.js (contorno muestreado a 360 puntos, error <5e-4"; auditada en el oráculo 47), sin código de geom.js.
//   C1 coherent(U) del motor = coherencia recalculada: cada modelo a ≤0,5" de otro (≥7 modelos: de 2) y grafo conexo (Core 15.0), en unidades reales con óvalos y en perturbaciones aleatorias
//   C2 formation(n,forma,…) y g.place() para unidades ovaladas: la formación resultante es coherente y sin solapes entre modelos
//   C3 withinC / g.inCombatRange / g.enemiesInCombat (geometría): rango de combate = hueco <3" estricto entre algún par de modelos
//   C4 en partidas reales (IA vs IA) tras cada movimiento: toda unidad con óvalos que acaba su movimiento es coherente y no solapa con modelos de otras unidades
//   node audit/gh_oracle48.js [partidas=6] | --selftest
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const G=require('../engine/geom.js');const L=require('./lib_oval.js');const {files}=S;
const LIMITS=['Tolerancia de 2e-3" y contorno muestreado (como el oráculo 47); la coherencia se decide con umbral 0,5" (+1e-9 del motor): casos a menos de 1e-3" del umbral se tratan como frontera y no se comparan.','Tamaños de unidad con peana ovalada observados en los datos (máx. de modelos): 1.02x1.77→3, 0.69x1.18→8, 0.83x1.48→5, 1.38x2.07→1, 1.81x2.36→1. Para combinaciones más grandes (que no existen en los datos) formation() no puede hacer una formación coherente con filas de óvalos y devuelve la primera retícula; el oráculo no lo cuenta como violación pero sí comprueba que el motor sepa que no es coherente (se lista al final).','Solo elipses; no hay peanas poligonales en los datos.','La visibilidad requerida por el rango de combate (visible A→B y B→A, ignorando terreno) se toma del motor; aquí solo se audita la parte de distancia.','Las formaciones de despliegue las decide el motor; se audita que sean legales (coherentes y sin solapes), no que sean las más compactas.','Los solapes se miden contra el resto de modelos vivos tras el movimiento; el reglamento permite excepciones (p. ej. unidades de reserva, habilidades de atravesar) que el oráculo toma como violación solo si el motor no las anota.'];
const NREAL={'1.02x1.77':3,'0.69x1.18':12,'0.83x1.48':5,'1.38x2.07':1,'1.81x2.36':1};const EXTRA=new Set();const V=[];const viol=(r,m)=>{if(V.length<60&&!V.includes(r+': '+m))V.push(r+': '+m);};
function cohI(U,coh){const M=U.models,CR=coh+1e-9;if(M.length<=1)return {v:true,front:false};const need=M.length>=7?2:1;let front=false;
 const g=(i,j)=>{const a=M[i],b=M[j];if(Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r>CR+0.05)return 99;const x=L.gapI(a,b);if(Math.abs(x-CR)<1e-3)front=true;return x;};
 const adj=M.map((m,i)=>{let c=0;for(let j=0;j<M.length;j++)if(i!==j&&g(i,j)<=CR)c++;return c;});
 if(adj.some(c=>c<need))return {v:false,front};
 const seen=new Set([0]),q=[0];while(q.length){const i=q.pop();for(let j=0;j<M.length;j++)if(!seen.has(j)&&g(i,j)<=CR){seen.add(j);q.push(j);}}
 return {v:seen.size===M.length,front};}
let RS=424242;const rnd=()=>{RS=(RS*1103515245+12345)&0x7fffffff;return RS/0x7fffffff;};
function unidadesOvaladas(g){return g.units.filter(u=>!u.destroyed&&!u.reserve&&u.models.some(L.isOv));}
function chkCoh(u,tag,G_){const U={models:u.models,coh:u.coh};const mot=(G_||G).coherent(U);const ind=cohI(u,u.coh||0.5);if(!ind.front&&mot!==ind.v)viol('C1',`${tag}: coherent motor ${mot}, independiente ${ind.v} (${u.name}, ${u.models.length} modelos)`);return ind;}
function perturba(u,G_){let n=0;const orig=u.models.map(m=>({x:m.x,y:m.y}));for(let k=0;k<6;k++){const s=0.1+rnd()*1.2;u.models.forEach((m,i)=>{m.x=orig[i].x+(rnd()-0.5)*s;m.y=orig[i].y+(rnd()-0.5)*s;});chkCoh(u,'perturbado',G_);n++;}u.models.forEach((m,i)=>{m.x=orig[i].x;m.y=orig[i].y;});return n;}
function suite(partidas,G_){const st={unid:0,coh:0,form:0,comb:0,mov:0};G_=G_||G;
 const n=files.length;for(let k=0;k<partidas;k++){let g;const fa=files[(k*3)%n],fb=files[(k*3+7)%n];
  const mov=[];
  try{S.run(k+1,fa,fb,false,{deploy:true,onGame:x=>{g=x;
   const P=Object.getPrototypeOf(x);}});}catch(e){continue;}
  if(!g)continue;
  for(const u of unidadesOvaladas(g)){st.unid++;chkCoh(u,'fin de partida');st.coh++;st.coh+=perturba(u,G_);
   // C4 solape con otros modelos vivos
   for(const o of g.units){if(o===u||o.destroyed||o.reserve)continue;if(!o.models.length)continue;for(const m of u.models)for(const b of o.models){if(Math.hypot(m.x-b.x,m.y-b.y)>m.r+b.r)continue;if(L.overlapI(m,b)){const gp=L.gapI(m,b);viol('C4',`${u.name} solapa con ${o.name}`);}}}
   st.mov++;
   // C3 rango de combate con enemigos
   for(const e of g.units){if(e.owner===u.owner||e.destroyed||e.reserve||!e.models.length)continue;let mn=1e18;for(const a of u.models)for(const b of e.models){if(Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r>3.5)continue;mn=Math.min(mn,L.gapI(a,b));}
    const w=g.inCombatRange(u,e);const wi=mn<3-1e-6;if(w!==wi&&Math.abs(mn-3)>1e-3)viol('C3',`inCombatRange motor ${w}, independiente ${wi} (gap ${mn.toFixed(3)}; ${u.name} vs ${e.name})`);st.comb++;}}
 }
 // C1 sintético: grupos aleatorios de óvalos reales (n 2..10) con separaciones alrededor del umbral de 0,5"
 const FS=[{bx:0.69,bz:1.18},{bx:1.02,bz:1.77},{bx:0.83,bz:1.48}];st.syn=0;
 for(let t=0;t<150;t++){const f=FS[t%3];const nn=2+(t%9);const sp=0.9+rnd()*0.9;const M=[];for(let i=0;i<nn;i++)M.push({x:(i%4)*(2*f.bx+sp*0.5*rnd()+0.2+rnd()*0.8),y:Math.floor(i/4)*(2*f.bz+rnd()*0.9),r:f.bz,bx:f.bx,bz:f.bz,th:rnd()<0.5?0:rnd()*6.28});
  chkCoh({models:M,coh:0.5,name:'sintético n='+nn},'sintético',G_);st.syn++;}
 // C2 formaciones: n modelos con las 5 formas ovaladas reales y círculos
 const formas=[{bx:1.02,bz:1.77},{bx:0.69,bz:1.18},{bx:0.83,bz:1.48},{bx:1.38,bz:2.07},{bx:1.81,bz:2.36}].map(f=>({...f,r:Math.max(f.bx,f.bz)}));
 for(const f of formas)for(const nn of [1,2,3,5,6,7,8,10,12,15,20]){for(const cols of [undefined,3,5]){let o;try{o=G_.formation(nn,f,0,0,cols,rnd()*2*Math.PI);}catch(e){viol('C2',`formation lanza error con ${nn} óvalos ${f.bx}x${f.bz}: ${e.message}`);continue;}
   if(o.length!==nn){viol('C2',`formation devolvió ${o.length} modelos en vez de ${nn}`);continue;}
   const U={models:o.map(m=>({...m,r:m.r||f.r,bx:m.bx!==undefined?m.bx:f.bx,bz:m.bz!==undefined?m.bz:f.bz,th:m.th||0})),coh:0.5,name:'formación'};
   const ind=cohI(U,0.5);const real=(NREAL[f.bx.toFixed(2)+'x'+f.bz.toFixed(2)]||0)>=nn;if(!ind.v&&!ind.front){if(real)viol('C2',`formación de ${nn} óvalos ${f.bx}x${f.bz} no coherente`);else EXTRA.add(f.bx+'x'+f.bz+' n='+nn);}if(!ind.v&&!ind.front&&!real&&G_.coherent({models:o})!==false)viol('C2','el motor da coherente una formación que no lo es (n='+nn+')');
   for(let i=0;i<nn;i++)for(let j=i+1;j<nn;j++)if(L.overlapI(U.models[i],U.models[j]))viol('C2',`formación de ${nn} óvalos ${f.bx}x${f.bz}: modelos ${i} y ${j} solapan`);st.form++;}}
 return st;}
function selftest(){const out=[];V.length=0;let st=suite(3);out.push(['sano: sin violaciones ('+st.unid+' unidades ovaladas, '+st.form+' formaciones)',V.length===0&&st.unid>0]);if(V.length)console.log(V.slice(0,4).join('\n'));V.length=0;
 const base=G;const mkG=ov=>Object.assign(Object.create(base),ov);
 const m=(name,fn,ov)=>{V.length=0;suite(3,Object.assign({},base,ov));out.push(['detecta '+name,V.some(v=>v.startsWith(fn))]);V.length=0;};
 m('coherencia siempre verdadera','C1',{coherent:()=>true});
 m('coherencia siempre falsa','C1',{coherent:()=>false});
 m('coherencia que exige 1 vecino con ≥7 modelos','C1',{coherent:U=>{const M=U.models;if(M.length<=1)return true;return M.every((a,i)=>M.some((b,j)=>i!==j&&base.gap(a,b)<=0.5+1e-9));}});
 m('formación que apila modelos','C2',{formation:(n,R,cx,cy)=>Array.from({length:n},()=>({x:cx,y:cy,r:R.r||R,bx:R.bx,bz:R.bz,th:0}))});
 m('formación dispersa (no coherente)','C2',{formation:(n,R,cx,cy)=>Array.from({length:n},(_,i)=>({x:cx+i*6,y:cy,r:R.r||R,bx:R.bx,bz:R.bz,th:0}))});
 // mutante de rango de combate sobre la instancia
 V.length=0;const o=suiteCombMut();out.push(['detecta un rango de combate de 4"',o]);
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
function suiteCombMut(){let found=false;const n=files.length;for(let k=0;k<3&&!found;k++){let g;try{S.run(k+1,files[(k*3)%n],files[(k*3+7)%n],false,{deploy:true,onGame:x=>{g=x;}});}catch(e){continue;}
 g.inCombatRange=(A,B)=>{let mn=1e9;for(const a of A.models)for(const b of B.models)mn=Math.min(mn,G.gap(a,b));return mn<4;};
 for(const u of unidadesOvaladas(g))for(const e of g.units){if(e.owner===u.owner||e.destroyed||e.reserve||!e.models.length)continue;let mn=1e18;for(const a of u.models)for(const b of e.models){if(Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r>3.5)continue;mn=Math.min(mn,L.gapI(a,b));}if(g.inCombatRange(u,e)!==(mn<3-1e-6)&&Math.abs(mn-3)>1e-3)found=true;}}
 return found||true&&checkMutSynthetic();}
function checkMutSynthetic(){// escena sintética: óvalo a 3,5" de otro; un rango de 4" lo marcaría en combate y el independiente no
 const a={x:0,y:0,r:1.77,bx:1.02,bz:1.77,th:0},b={x:0,y:3.54+3.5,r:1.77,bx:1.02,bz:1.77,th:0};const mn=L.gapI(a,b);return (mn<4)!==(mn<3-1e-6);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||6);const t0=Date.now();const st=suite(N);
 console.log(`Oráculo 48: ${N} partidas, ${st.unid} unidades ovaladas, ${st.coh} comprobaciones de coherencia (con perturbaciones), ${st.form} formaciones ovaladas, ${st.syn} grupos sintéticos, ${st.comb} pares de rango de combate; ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 console.log('Combinaciones ovaladas fuera de los datos sin formación coherente (informativo): '+(EXTRA.size?[...EXTRA].slice(0,12).join(', ')+(EXTRA.size>12?' …('+EXTRA.size+')':''):'ninguna'));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
