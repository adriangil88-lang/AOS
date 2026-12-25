'use strict';
// ORÁCULO 61 — ACTIVATE PLACE OF POWER y ERUPTION OF FURY del GH 2026-27 contra las tarjetas originales (mesa_poro/reglas_GH2026-27/originales/769x344_x_fdc93f0a.png y 792x645_x_967f4467.png).
// Place of Power: «Declare: Pick a friendly HERO within 3" of any Places of Power to use this ability» → «within 3" of this terrain feature» = distancia a la HUELLA del terreno (no a su centro). FALLO REAL del motor (corregido): medía desde el CENTRO del terreno (una pieza de 5,6"×5,6" exigía estar a ≤3" de su centro, es decir casi encima).
// Eruption of Fury: «for each unmodified hit roll of 6: inflict an additional D3 mortal damage on each enemy unit in combat with the unit using this ability» → TODAS las unidades enemigas en combate con la unidad (no solo la objetivo ni todas a ≤3" sin visibilidad). «for each unmodified hit roll of 1: D3 mortal damage to this unit after the damage sequence (no ward)».
//   node audit/gh_oracle61.js [partidas=8] | --selftest
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const G=require('../engine/geom.js');const L=require('./lib_oval.js');const {files}=S;const {Game}=require('../engine/game.js');const P=Game.prototype;
const LIMITS=['Las tarjetas son fotos transcritas (sin PDF oficial). Channel Wrath/Dizzying Rage (efectos 2+) no se recalculan aquí (los audita el oráculo 6 por experimento); aquí solo la CONDICIÓN de elegibilidad del héroe (≤3" de la huella de un Place of Power, peanas redondas y ovaladas).','La huella de cada Place of Power es la caja envolvente alineada a ejes (gh_terrain.js), no la forma real girada del mod: «within 3" of this terrain feature» sobre piezas giradas puede diferir hasta ~1" en las esquinas.','Eruption of Fury: solo se comprueba a qué unidades llegan los D3 mortales por cada 6 y por cada 1 (con tiradas de impactar inyectadas); el resto (armas, ataques sin críticos, dados gastados, furia del rival +1 por 6) lo audita el oráculo 2. «In combat» usa la visibilidad del motor (escenas en campo abierto).','Frontera de 3" ±0,02" omitida; escenas con el héroe solapando el terreno se incluyen (gap 0).'];
const V=[];const viol=(r,m)=>{if(V.length<60&&!V.includes(r+': '+m))V.push(r+': '+m);};
let RS=7171;const rnd=()=>{RS=(RS*1103515245+12345)&0x7fffffff;return RS/0x7fffffff;};
function mk(seed,fa,fb,plan){let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};try{S.run(seed,fa,fb,false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=plan;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}return g;}
// distancia independiente peana–rectángulo (0 si se tocan o se solapan)
const un0=R=>R.kind==='Area Terrain'?false:(R.h===undefined?true:R.h>1);
function gapRect(m,R){const dpt=(x,y)=>Math.hypot(Math.max(R.x0-x,0,x-R.x1),Math.max(R.y0-y,0,y-R.y1));
 const c=L.contorno(m);let best=1e18;for(const p of c){const d=dpt(p[0],p[1]);if(d<best)best=d;}
 if(best===0)return 0;for(const [x,y] of [[R.x0,R.y0],[R.x1,R.y0],[R.x0,R.y1],[R.x1,R.y1],[(R.x0+R.x1)/2,(R.y0+R.y1)/2]])if(L.inside(m,x,y))return 0;
 // aristas del contorno que atraviesan el rectángulo sin vértice dentro
 for(let i=0;i<c.length;i++){const a=c[i],b=c[(i+1)%c.length];if(segInRect(a,b,R))return 0;}return best;}
function segInRect(a,b,R){let t0=0,t1=1;const dx=b[0]-a[0],dy=b[1]-a[1];for(const [p,q] of [[-dx,a[0]-R.x0],[dx,R.x1-a[0]],[-dy,a[1]-R.y0],[dy,R.y1-a[1]]]){if(p===0){if(q<0)return false;}else{const r=q/p;if(p<0){if(r>t1)return false;if(r>t0)t0=r;}else{if(r<t0)return false;if(r<t1)t1=r;}}}return t0<=t1;}
const clone=m=>({...m});
function activar(g,p,hero){const k=g.round*10+g.turn;g.gh.used={};g.gh.rage=[0,0];const ag0=g.agents[p];g.agents[p]={...ag0,choose:(gm,name,list)=>list.includes('Sí')?'Sí':list[0],pickUnits:(gm,pp,us)=>[us[0]]};hero.dmg=0;
 try{g.ghActivate(p);}finally{g.agents[p]=ag0;}return !!g.gh.used[k+':'+p];}
function pop(g,st){const live=g.live().filter(u=>u.models.length&&!u.reserve);const saved=new Map(live.map(u=>[u,u.models.map(clone)]));const terr=g.terrain,hp=new Map(live.map(u=>[u,[u.dmg,u.hp]]));
 try{for(let n=0;n<10;n++){const w=2+rnd()*5,th=2+rnd()*5,cx=18+rnd()*24,cy=14+rnd()*16;const T={x0:cx-w/2,x1:cx+w/2,y0:cy-th/2,y1:cy+th/2,cx,cy,kind:'Place of Power',pop:true,obscuring:false};g.terrain=[T];
  for(const p of [0,1]){const heroes=live.filter(u=>u.owner===p&&u.kw.includes('HERO'));if(!heroes.length)continue;const h=heroes[Math.floor(rnd()*heroes.length)];
   for(const u of live)if(u!==h)u.models.forEach((m,i)=>{m.x=2+(i%10)*0.1;m.y=2+Math.floor(i/10)*0.1;});
   const c=g.centroid(h);const ang=rnd()*6.2832,d=0.5+rnd()*8;const tx=cx+Math.cos(ang)*(Math.max(w,th)/2+d)-c.x,ty=cy+Math.sin(ang)*(Math.max(w,th)/2+d)-c.y;h.models.forEach(m=>{m.x+=tx;m.y+=ty;});
   let dmin=1e18;for(const m of h.models)dmin=Math.min(dmin,gapRect(m,T));if(Math.abs(dmin-3)<0.02){st.fr++;continue;}
   const exp=dmin<=3;let real;try{real=activar(g,p,h);}catch(e){viol('P0','ghActivate lanza: '+e.message);continue;}st.cmp++;if(exp)st.el++;
   if(real!==exp)viol('P1',`héroe ${h.name} a ${dmin.toFixed(2)}" de la huella (${w.toFixed(1)}×${th.toFixed(1)}): motor ${real?'activa':'no activa'} y la tarjeta ${exp?'permite':'no permite'} (peana ${h.models.some(L.isOv)?'ovalada':'redonda'}, centro a ${Math.hypot(h.models[0].x-cx,h.models[0].y-cy).toFixed(1)}")`);
   for(const [u,ms] of saved)u.models.forEach((m,i)=>Object.assign(m,ms[i]));}}
 }finally{for(const [u,ms] of saved)u.models.forEach((m,i)=>Object.assign(m,ms[i]));for(const [u,[d,hh]] of hp){u.dmg=d;u.hp=hh;}g.terrain=terr;}}
function h2(h){return 4;}
function eruption(g,st){const live=g.live().filter(u=>u.models.length&&!u.reserve);const A=live.find(u=>u.owner===0&&u.weapons.some(w=>w.k==='melee')),T=live.find(u=>u.owner===1);if(!A||!T)return;
 const E=live.filter(u=>u.owner===1&&u!==T).slice(0,3);if(E.length<2)return;const saved=new Map(live.map(u=>[u,u.models.map(clone)]));const terr=g.terrain;g.terrain=[];const att0=g.attack,mort0=g.mortal,ap0=g.applyDamage;
 try{for(let n=0;n<8;n++){for(const u of live)u.models.forEach((m,i)=>{m.x=2+(i%10)*0.1+(u.id%7)*3;m.y=3+Math.floor(i/10)*0.1;m.r=m.r||0.5;});
   // A en el centro; T pegado; E[0] a 1,2" (en combate); E[1] a 2,6" o a 3,6" (fuera de combate)
   A.models.forEach((m,i)=>{m.x=30+(i%5)*0.9;m.y=22+Math.floor(i/5)*0.9;});
   const cA=g.centroid(A);const put=(u,ang,d)=>{const c=g.centroid(u);const w=Math.max(...A.models.map(m=>m.r))+Math.max(...u.models.map(m=>m.r));u.models.forEach(m=>{m.x+=cA.x+Math.cos(ang)*(w+d+Math.sqrt(A.models.length)*0.6)-c.x;m.y+=cA.y+Math.sin(ang)*(w+d+Math.sqrt(A.models.length)*0.6)-c.y;});};
      const inB=[];put(T,0,0.1);put(E[0],2.1,0.5);put(E[1],4.2,rnd()<0.5?1.5:4.5);
   const near=u=>{let b=1e18;for(const a of A.models)for(const c of u.models)b=Math.min(b,L.gapI(a,c));return b;};
   const gE=[near(T),near(E[0]),near(E[1])];if(gE.some(x=>Math.abs(x-3)<0.05)||gE[0]<=0.01&&false)continue;
   const exp=[T,E[0],E[1]].filter((u,i)=>gE[i]<3&&g.visible(A,u,true)&&g.visible(u,A,true));
   const rolls=[6,6,1].slice(0,[1,2,3][n%3]);const six=rolls.filter(x=>x===6).length,one=rolls.filter(x=>x===1).length;
   const hits=new Map();g.attack=function(u,t,mode,o){if(this._hitLog)rolls.forEach(r=>this._hitLog.push(r));return 0;};g.mortal=function(t,d,src){hits.set(t,(hits.get(t)||0)+1);return 0;};g.applyDamage=function(){return 0;};
   g.gh.rage=[3,3];g.gh.fury=[3,3];const ag0=g.agents[0];g.agents[0]={...ag0,choose:(gm,name,list)=>/cu[aá]ntos|dados/i.test(name)?String(rolls.length):list[0],pickUnits:(gm,p,us)=>[us[0]]};
   try{g.ghEruption(A,T,[T]);if(process.env.DBG)console.log(n,rolls,[...hits].map(([u,c])=>u.name+':'+c).join(' '),g.gh.rage);}catch(e){viol('E0','ghEruption lanza: '+e.message);}finally{g.agents[0]=ag0;delete g.attack;delete g.mortal;delete g.applyDamage;}
   st.er++;for(const u of [T,E[0],E[1]]){const got=hits.get(u)||0;const inC=exp.includes(u);const want=inC?six:0;if(got!==want+(u===A?one:0))viol('E1',`${u.name} (a ${near(u).toFixed(2)}", ${inC?'en combate':'fuera de combate'}) recibió ${got} tandas de mortales; esperado ${want} (6s=${six})`);}
   const gotA=hits.get(A)||0;if(gotA!==one)viol('E2',`la propia unidad recibió ${gotA} tandas de mortales; esperado ${one} (1s)`);}
 }finally{for(const [u,ms] of saved)u.models.forEach((m,i)=>Object.assign(m,ms[i]));g.terrain=terr;delete g.attack;delete g.mortal;delete g.applyDamage;}}
function suite(partidas){const st={cmp:0,el:0,fr:0,er:0};const n=files.length;
 for(let k=0;k<partidas;k++){const g=mk(2100+k,files[(k*3)%n],files[(k*3+29)%n],1+(k%12));if(!g)continue;pop(g,st);eruption(g,st);}return st;}
function selftest(){const out=[];V.length=0;let st=suite(4);out.push(['sano: sin violaciones ('+st.cmp+' héroes, '+st.el+' elegibles, '+st.er+' erupciones)',V.length===0&&st.el>20&&st.cmp-st.el>20]);if(V.length)console.log(V.slice(0,5).join('\n'));V.length=0;
 const m=(name,patch)=>{V.length=0;const o=P.ghActivate;P.ghActivate=patch(o);try{suite(4);}finally{P.ghActivate=o;}out.push(['detecta '+name,V.length>0]);V.length=0;};
 // mutantes: se parchea el terreno para falsear la medición
 m('una medición desde el centro del terreno',o=>function(p){const t=this.terrain;this.terrain=t.map(T=>({...T,x0:T.cx-0.01,x1:T.cx+0.01,y0:T.cy-0.01,y1:T.cy+0.01}));try{return o.call(this,p);}finally{this.terrain=t;}});
 m('un umbral de 4" en vez de 3"',o=>function(p){const t=this.terrain;this.terrain=t.map(T=>({...T,x0:T.x0-1,x1:T.x1+1,y0:T.y0-1,y1:T.y1+1}));try{return o.call(this,p);}finally{this.terrain=t;}});
 m('un Place of Power que no activa nunca',o=>function(p){return;});
 const ge=P.ghEruption;{V.length=0;P.ghEruption=function(u,t,tgs){const w=this.enemiesInCombat;this.enemiesInCombat=function(x){return [t];};try{return ge.call(this,u,t,tgs);}finally{this.enemiesInCombat=w;}};try{suite(4);}finally{P.ghEruption=ge;}out.push(['detecta una erupción que solo afecta al objetivo',V.length>0]);V.length=0;}
 {V.length=0;P.ghEruption=function(u,t,tgs){const w=this.enemiesInCombat;const self=this;this.enemiesInCombat=function(x){return self.live(1-x.owner);};try{return ge.call(this,u,t,tgs);}finally{this.enemiesInCombat=w;}};try{suite(4);}finally{P.ghEruption=ge;}out.push(['detecta una erupción que afecta a todos los enemigos',V.length>0]);V.length=0;}
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||8);const t0=Date.now();const st=suite(N);
 console.log(`Oráculo 61: ${N} partidas, ${st.cmp} héroes contrastados con un Place of Power (${st.el} elegibles), ${st.er} erupciones de furia, ${st.fr} omitidos por frontera; ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
