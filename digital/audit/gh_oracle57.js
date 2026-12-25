'use strict';
// ORÁCULO 57 — «UNSTABLE» (Core 1.2: «Models can move across but cannot be set up on or end any type of move on any part of this terrain feature that is more than 1" tall») CON PEANAS REDONDAS Y OVALADAS.
// Compara g.unstableHit(modelos) del motor con la regla recalculada con geometría independiente (audit/lib_oval.js, contorno a 360 puntos y rejilla propia de 0,04"):
//   U1 terreno SIN malla de alturas (mapas GH: rectángulos Obstacle/Obscuring): hay golpe si la peana toca o se solapa con el rectángulo (hueco independiente 0);
//   U2 terreno CON malla (Ruined Manor/Domicile/Shrine, Crypt): hay golpe si algún punto de la huella de la peana tiene altura > 1" (fuente de alturas = g.featH; no se contrasta la malla, ver límites).
// Tolerancia de frontera: peana reducida 0,06" ⇒ si golpea, el motor debe golpear; peana ampliada 0,06" ⇒ si no golpea, el motor no debe golpear.
//   node audit/gh_oracle57.js [partidas=8] | --selftest
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const L=require('./lib_oval.js');const {files}=S;const {Game}=require('../engine/game.js');const P=Game.prototype;const HFD=require('../engine/terrain_hf.js');
const featH0=P.featH;
const LIMITS=['La fuente de alturas es g.featH (rasterización de las mallas del mod a rejilla de 0,25"): este oráculo las contrasta con las mallas OBJ originales el oráculo 58 (celdas y puntos del motor).','Los terrenos de los mapas GH (Obstacle/Obscuring sin malla de alturas) se tratan como Unstable en todo su rectángulo; DUDA: no se ha confirmado con texto oficial que un Obstacle/Obscuring de GH tenga la habilidad Unstable ni que su altura sea >1" (el Core 1.2 solo da Unstable a quien lo declare; Spearhead: Large y Small tienen Unstable).','«Set up» y «end any type of move» se auditan solo como predicado de huella (unstableHit); que cada tipo de movimiento (normal, run, retreat, carga, pile-in, reglas de colocación) lo llame se prueba en los oráculos 50 y 54 con terreno sin altura (no con malla).','Frontera: peana ±0,06" y huella muestreada a 0,04": los casos a menos de 0,06" del borde de una pared de 1" no se contrastan.','Terrenos sintéticos colocados al azar (no los de una partida real con malla) porque los mapas GH usan rectángulos sin malla; reliquias/iconos con tallH no se prueban aquí.'];
const V=[];const viol=(r,m)=>{if(V.length<60&&!V.includes(r+': '+m))V.push(r+': '+m);};
let RS=7171;const rnd=()=>{RS=(RS*1103515245+12345)&0x7fffffff;return RS/0x7fffffff;};
function mk(seed,fa,fb,plan){let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};try{S.run(seed,fa,fb,false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=plan;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}return g;}
const SH=[{r:0.6},{r:0.79},{r:1.2},{bx:0.69,bz:1.18,r:1.18},{bx:1.02,bz:1.77,r:1.77},{bx:0.83,bz:1.48,r:1.48},{bx:1.38,bz:2.07,r:2.07},{bx:1.81,bz:2.36,r:2.36}];
const mod=(f,x,y,e)=>{const m={x,y,r:f.r+e};if(f.bx!==undefined){m.bx=f.bx+e;m.bz=f.bz+e;m.th=rnd()*6.2832;}return m;};
// distancia independiente peana–rectángulo (0 si se tocan o se solapan)
const un0=R=>R.kind==='Area Terrain'?false:(R.h===undefined?true:R.h>1);
function gapRect(m,R){const dpt=(x,y)=>Math.hypot(Math.max(R.x0-x,0,x-R.x1),Math.max(R.y0-y,0,y-R.y1));
 const c=L.contorno(m);let best=1e18;for(const p of c){const d=dpt(p[0],p[1]);if(d<best)best=d;}
 if(best===0)return 0;for(const [x,y] of [[R.x0,R.y0],[R.x1,R.y0],[R.x0,R.y1],[R.x1,R.y1],[(R.x0+R.x1)/2,(R.y0+R.y1)/2]])if(L.inside(m,x,y))return 0;
 // aristas del contorno que atraviesan el rectángulo sin vértice dentro
 for(let i=0;i<c.length;i++){const a=c[i],b=c[(i+1)%c.length];if(segInRect(a,b,R))return 0;}return best;}
function segInRect(a,b,R){let t0=0,t1=1;const dx=b[0]-a[0],dy=b[1]-a[1];for(const [p,q] of [[-dx,a[0]-R.x0],[dx,R.x1-a[0]],[-dy,a[1]-R.y0],[dy,R.y1-a[1]]]){if(p===0){if(q<0)return false;}else{const r=q/p;if(p<0){if(r>t1)return false;if(r>t0)t0=r;}else{if(r<t0)return false;if(r<t1)t1=r;}}}return t0<=t1;}
function golpeAltura(g,R,m){const [hx,hy]=L.extI(m);const i0=Math.max(R.x0,m.x-hx),i1=Math.min(R.x1,m.x+hx),j0=Math.max(R.y0,m.y-hy),j1=Math.min(R.y1,m.y+hy);for(let x=i0;x<=i1+1e-9;x+=0.04)for(let y=j0;y<=j1+1e-9;y+=0.04)if(L.inside(m,x,y)&&featH0.call(g,R,x,y)>1)return true;return false;}
function sintetico(){const keys=[['Ruined_Manor',{kind:'large',manor:'Ruined Manor 1'},0],['Ruined_Manor',{kind:'large',manor:'Ruined Manor 2'},1],['Ruined_Domicile',{kind:'large',owner:0},0],['Ruined_Domicile',{kind:'large',owner:1},1],['Ravaged_Shrine',{kind:'small',owner:0},1],['Ravaged_Shrine',{kind:'small',owner:1},0],['Crypt_of',{kind:'crypt'},0]];
 const [k,info,v]=keys[Math.floor(rnd()*keys.length)];const m=HFD[k][v];const sw=rnd()<0.5;const w=sw?m.d:m.w,d=sw?m.w:m.d;const cx=8+rnd()*44,cy=8+rnd()*28;return {x0:cx-w/2,x1:cx+w/2,y0:cy-d/2,y1:cy+d/2,x:cx,y:cy,...info};}
function suite(partidas){const st={u1:0,u2:0,fr:0,alt:0};
 for(let k=0;k<partidas;k++){const g=mk(1500+k,files[(k*3)%files.length],files[(k*3+29)%files.length],1+(k%12));if(!g)continue;
  const terr=g.terrain,ex=g.extraTF,ic=g.icons,rl=g.relics;
  try{ // U1: terrenos reales GH sin malla
   g.extraTF=[];g.icons=[];g.relics=[];for(const R of terr){g.terrain=[R];for(let i=0;i<40;i++){const f=SH[Math.floor(rnd()*SH.length)];const nx=R.x0-2.5+rnd()*(R.x1-R.x0+5),ny=R.y0-2.5+rnd()*(R.y1-R.y0+5);const mc=mod(f,nx,ny,0);const g0=gapRect(mc,R);
     if(un0(R)&&g0>1e-9&&g0<0.012){st.fr++;continue;}const un=R.kind==='Area Terrain'?false:(R.h===undefined?true:R.h>1);const exp=un&&g0<=1e-9;const real=!!g.unstableHit([mc]);st.u1++;if(real!==exp)viol('U1',`peana ${f.bx?'óvalo':'círculo'} r=${f.r} en (${nx.toFixed(2)},${ny.toFixed(2)}) frente a terreno ${R.kind}: motor ${real?'golpea':'no golpea'}, oráculo (hueco ${g0.toFixed(3)}") ${exp?'golpea':'no golpea'}`);}}
   // U2: terrenos con malla de alturas
   g.terrain=[];g.extraTF=[];g.icons=[];g.relics=[];
   for(let n=0;n<6;n++){const R=sintetico();g.terrain=[R];g._hfmReset=1;delete R.hfm;for(let i=0;i<40;i++){const f=SH[Math.floor(rnd()*SH.length)];const nx=R.x0-2+rnd()*(R.x1-R.x0+4),ny=R.y0-2+rnd()*(R.y1-R.y0+4);const th=rnd()*6.2832;const base=mod(f,nx,ny,0);base.th=th;
     const sm={...mod(f,nx,ny,-0.06),th},bg={...mod(f,nx,ny,0.06),th};if(sm.r<=0.05)continue;if(f.bx!==undefined){sm.bx=f.bx-0.06;sm.bz=f.bz-0.06;}
     const hitS=golpeAltura(g,R,sm),hitB=golpeAltura(g,R,bg);const real=!!g.unstableHit([base]);st.u2++;if(hitS)st.alt++;
     if(hitS&&!real)viol('U2',`peana ${f.bx?'óvalo':'círculo'} r=${f.r} en (${nx.toFixed(2)},${ny.toFixed(2)}) sobre ${R.kind}${R.manor?' '+R.manor:''} con altura >1" bajo la peana (incluso reducida): el motor NO golpea`);
     if(!hitB&&real)viol('U2',`peana ${f.bx?'óvalo':'círculo'} r=${f.r} en (${nx.toFixed(2)},${ny.toFixed(2)}) sobre ${R.kind}${R.manor?' '+R.manor:''} sin altura >1" ni ampliada: el motor golpea`);}}
  }finally{g.terrain=terr;g.extraTF=ex;g.icons=ic;g.relics=rl;}}
 return st;}
function selftest(){const out=[];V.length=0;let st=suite(3);out.push(['sano: sin violaciones ('+st.u1+' U1, '+st.u2+' U2, '+st.alt+' con altura)',V.length===0&&st.u1>100&&st.u2>100&&st.alt>20]);if(V.length)console.log(V.slice(0,4).join('\n'));V.length=0;
 const oh=P.unstableHit,of=P.featH;const m=(name,patch,fn)=>{V.length=0;if(fn==='f')P.featH=patch;else P.unstableHit=patch;try{suite(3);}finally{P.unstableHit=oh;P.featH=of;}out.push(['detecta '+name,V.length>0]);V.length=0;};
 m('un unstableHit siempre falso',()=>false);
 m('un unstableHit siempre verdadero',()=>true);
 m('un unstableHit que mide con el centro',function(ms){return oh.call(this,ms.map(x=>({x:x.x,y:x.y,r:0.01})));});
 m('un unstableHit que trata el óvalo como círculo',function(ms){return oh.call(this,ms.map(x=>({x:x.x,y:x.y,r:x.r})));});
 m('un umbral de altura de 2" en vez de 1"',function(R,x,y){const h=of.call(this,R,x,y);return h>2?h:0;},'f');
 m('un umbral de altura de 0" en vez de 1"',function(R,x,y){const h=of.call(this,R,x,y);return h>0?h+5:0;},'f');
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||8);const t0=Date.now();const st=suite(N);
 console.log(`Oráculo 57: ${N} partidas, ${st.u1} comparaciones sin malla (U1), ${st.u2} con malla (U2, ${st.alt} con altura bajo la peana), ${st.fr} omitidas por frontera; ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
