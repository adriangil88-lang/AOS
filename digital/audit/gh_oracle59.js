'use strict';
// ORÁCULO 59 — OBSCURING DEL GENERAL'S HANDBOOK 2026-27 (tarjeta de terreno del GH, pág. 51; imagen original mesa_poro/reglas_GH2026-27/originales/1100x768_x_6e7e0efc.png):
//   «Obscuring: While every model in a non-Monster unit that does not have the Fly keyword is within 1" of this terrain feature, the following apply: • That unit is only visible to enemy units that are within its combat range. • The Range characteristic of that unit's ranged weapons is halved (rounding down to the nearest inch).»
// FALLO REAL DEL MOTOR (encontrado al contrastar con la imagen del GH): en modo GH el motor aplicaba el Obscuring de Spearhead/Core (línea de visión que cruza el terreno) en vez de este. Implementado: g.ghObscured/ghHidden/wRange (visible, modelSees, shootTargets, alcance) y _terrBlocks desactivado en GH. Core 27.0: halved se aplica ANTES de sumar modificadores.
// Escenas sobre despliegues GH reales con un terreno rectangular obscuring/no obscuring (peanas redondas y ovaladas, MONSTER/FLY aleatorios), con la regla recalculada con geometría independiente (lib_oval):
//   V1 ghHidden(A,B) == (B obscurecida ∧ A fuera del combat range de B) y visible/modelSees ⇒ false cuando está oculta; V2 B oculta ⇒ B ∉ shootTargets(A); V3 wRange = floor(rng/2)+mods si obscurecida, rng+mods si no; V4 alcance de shootTargets ≤ wRange; V5 en Spearhead (cfg.gh=0) nada de esto aplica; V6 _terrBlocks=false en GH.
//   node audit/gh_oracle59.js [partidas=10] | --selftest
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const G=require('../engine/geom.js');const L=require('./lib_oval.js');const {files}=S;const {Game}=require('../engine/game.js');const P=Game.prototype;
const LIMITS=['La imagen de la tarjeta de terreno se transcribió a mano; la tarjeta es de la edición GH 2026-27 del mod: no hay PDF oficial en el repositorio que la confirme (solo la foto). Qué piezas del mapa GH tienen la habilidad Obscuring (las fichas «Obscuring» de las fotos de los planes) viene de gh_terrain.js y NO está contrastado con las fotos.','Tamaño de las fichas/terrenos Obscuring de GH (2,0"×escala) sin verificar (límite heredado de gh_terrain.js); «within 1"» se mide entre la peana y el rectángulo del terreno.','«Within its combat range» = a menos de 3" (el motor usa <3"−1e-6; frontera ±0,02" omitida). Los modificadores de alcance (fx «range») no se auditan aquí: se leen del motor y solo se comprueba el orden (primero mitad, luego suma, Core 27.0).','La visibilidad del resto de causas (mallas 3D, modelos) se audita en el oráculo 13; aquí solo la implicación «oculta ⇒ no visible/no objetivo».','Alcance de las armas: solo armas «ranged» con característica Range numérica; las habilidades con alcance propio (hechizos, etc.) no están afectadas por esta regla (la regla habla de las armas a distancia).'];
const V=[];const viol=(r,m)=>{if(V.length<60&&!V.includes(r+': '+m))V.push(r+': '+m);};
let RS=9191;const rnd=()=>{RS=(RS*1103515245+12345)&0x7fffffff;return RS/0x7fffffff;};
function mk(seed,fa,fb,plan){let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};try{S.run(seed,fa,fb,false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=plan;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}return g;}
const clone=m=>({...m});
function segInRect(a,b,R){let t0=0,t1=1;const dx=b[0]-a[0],dy=b[1]-a[1];for(const [p,q] of [[-dx,a[0]-R.x0],[dx,R.x1-a[0]],[-dy,a[1]-R.y0],[dy,R.y1-a[1]]]){if(p===0){if(q<0)return false;}else{const r=q/p;if(p<0){if(r>t1)return false;if(r>t0)t0=r;}else{if(r<t0)return false;if(r<t1)t1=r;}}}return t0<=t1;}
function gapRect(m,R){const dpt=(x,y)=>Math.hypot(Math.max(R.x0-x,0,x-R.x1),Math.max(R.y0-y,0,y-R.y1));const c=L.contorno(m);let best=1e18;for(const p of c){const d=dpt(p[0],p[1]);if(d<best)best=d;}if(best===0)return 0;for(const [x,y] of [[R.x0,R.y0],[R.x1,R.y0],[R.x0,R.y1],[R.x1,R.y1],[(R.x0+R.x1)/2,(R.y0+R.y1)/2]])if(L.inside(m,x,y))return 0;for(let i=0;i<c.length;i++)if(segInRect(c[i],c[(i+1)%c.length],R))return 0;return best;}
const unitGapI=(A,B)=>{let b=1e18;for(const a of A.models)for(const c of B.models){const d=Math.hypot(a.x-c.x,a.y-c.y)-a.r-c.r;if(d>b+4)continue;const gp=L.gapI(a,c);if(gp<b)b=gp;}return b;};
// obscurecida (independiente) → true/false/null (frontera)
function obscuraI(U,T){if(!T.obscuring)return false;if(U.kw.includes('MONSTER')||U.kw.includes('FLY'))return false;let all=true;for(const m of U.models){const d=gapRect(m,T);if(Math.abs(d-1)<0.02)return null;if(d>1)all=false;}return all;}
function una(g,A,B,st){const sA=A.models.map(clone),sB=B.models.map(clone),terr=g.terrain,kwA=A.kw,kwB=B.kw,gh0=g.cfg.gh;
 try{const pk=(u,k)=>{const r=rnd();return r<0.12?[...k.filter(x=>x!=='FLY'&&x!=='MONSTER'),'MONSTER']:r<0.24?[...k.filter(x=>x!=='FLY'&&x!=='MONSTER'),'FLY']:k.filter(x=>x!=='FLY'&&x!=='MONSTER');};
  A.kw=pk(A,kwA);B.kw=pk(B,kwB);const w=1+rnd()*(rnd()<0.3?9:4),h=1+rnd()*(rnd()<0.3?9:4);const cx=10+rnd()*40,cy=8+rnd()*28;const T={x0:cx-w/2,x1:cx+w/2,y0:cy-h/2,y1:cy+h/2,cx,cy,kind:'Obscuring',obscuring:rnd()<0.8};g.terrain=[T];
  const place=(U,tx,ty)=>{const c=g.centroid(U);U.models.forEach(m=>{m.x+=tx-c.x;m.y+=ty-c.y;});};
  place(B,cx+(rnd()-0.5)*(w+1.2),cy+(rnd()-0.5)*(h+1.2));const cb=g.centroid(B);const ang=rnd()*6.2832,d=(rnd()<0.4?1+rnd()*5:3+rnd()*11);place(A,cb.x+Math.cos(ang)*d,cb.y+Math.sin(ang)*d);
  for(const U of [A,B])for(const m of U.models){m.x=Math.max(0.5,Math.min(59.5,m.x));m.y=Math.max(0.5,Math.min(43.5,m.y));}
  g._losSig=null;g._losC=null;g._msSig=null;
  for(const [X,Y] of [[A,B],[B,A]]){ // X observa a Y
   const oY=obscuraI(Y,T);if(oY===null){st.fr++;continue;}
   const ug=unitGapI(X,Y);if(Math.abs(ug-3)<0.02){st.fr++;continue;}if(ug<=0.002){st.fr++;continue;} // solapes/contacto: indefinido
   const inCR=ug<3;const hid=oY&&!inCR;st.cmp++;if(hid)st.hid++;if(oY)st.obs++;
   g.cfg.gh=gh0;const gh=!!g.ghHidden(X,Y,false);if(gh!==hid)viol('V1',`ghHidden=${gh} y el oráculo ${hid} (obscurecida=${oY}, hueco ${ug.toFixed(2)}", ${Y.kw.includes('MONSTER')?'MONSTER ':''}${Y.kw.includes('FLY')?'FLY':''})`);
   g._losSig=null;g._losC=null;if(hid){if(g.visible(X,Y,false))viol('V1','visible() ve una unidad obscurecida fuera de su combat range');X.models.forEach((m,i)=>{if(g.modelSees(X,i,Y,false))viol('V1','modelSees ve una unidad obscurecida fuera de su combat range');});
    if(X.owner!==undefined&&Y.owner!==X.owner&&g.shootTargets(X).includes(Y))viol('V2','shootTargets incluye una unidad obscurecida fuera de su combat range');}
   // alcance de Y (si es obscurecida, mitad)
   for(const wp of Y.weapons.filter(w=>w.k==='ranged')){const base=parseInt(wp.rng)||0;const mods=g.fx(Y,'range',{w:wp}).sum;const exp=(oY?Math.floor(base/2):base)+mods;const real=g.wRange(Y,wp);st.rg++;if(real!==exp)viol('V3',`alcance ${wp.rng} ${oY?'obscurecida':'normal'}: motor ${real}" y oráculo ${exp}"`);}
   {const fx0=P.fx;g.fx=function(u,k,c){const r=fx0.call(this,u,k,c);return (k==='range'&&u===Y)?{...r,sum:r.sum+3}:r;};try{for(const rr of [7,12,13]){const wp={k:'ranged',rng:rr+'"'};const exp=(oY?Math.floor(rr/2):rr)+3+fx0.call(g,Y,'range',{w:wp}).sum;const real=g.wRange(Y,wp);st.rg++;if(real!==exp)viol('V3',`alcance ${rr}" con +3 ${oY?'obscurecida':'normal'}: motor ${real}" y oráculo ${exp}" (Core 27.0: primero dividir, luego sumar)`);}}finally{delete g.fx;}}
   if(Y.owner!==X.owner&&Y.weapons.some(w=>w.k==='ranged')===false)continue;
   // V4: alcance efectivo de shootTargets(Y) hacia X
   if(X.owner!==Y.owner&&g.shootTargets(Y).includes(X)){const oYY=oY;const mx=Math.max(...Y.weapons.filter(w=>w.k==='ranged').map(w=>(oYY?Math.floor((parseInt(w.rng)||0)/2):(parseInt(w.rng)||0))+g.fx(Y,'range',{w}).sum));if(ug>mx+0.02)viol('V4',`shootTargets permite disparar a ${ug.toFixed(2)}" con alcance máximo ${mx}"`);st.sh++;}
   // V5: Spearhead (cfg.gh=0)
   g.cfg.gh=0;g._losSig=null;g._losC=null;if(g.ghHidden(X,Y,false))viol('V5','ghHidden en modo Spearhead');for(const wp of Y.weapons.filter(w=>w.k==='ranged')){if(g.wRange(Y,wp)!==(parseInt(wp.rng)||0)+g.fx(Y,'range',{w:wp}).sum)viol('V5','alcance alterado en modo Spearhead');}g.cfg.gh=gh0;g._losSig=null;g._losC=null;
   const a0=X.models[0],b0=Y.models[0];if(g._terrBlocks(X,a0,b0,false,Y))viol('V6','_terrBlocks bloquea en modo GH');
  }
 }finally{g.cfg.gh=gh0;A.models.forEach((m,i)=>Object.assign(m,sA[i]));B.models.forEach((m,i)=>Object.assign(m,sB[i]));g.terrain=terr;A.kw=kwA;B.kw=kwB;g._losSig=null;g._losC=null;g._msSig=null;}}
function suite(partidas){const st={cmp:0,hid:0,obs:0,rg:0,sh:0,fr:0};const n=files.length;
 for(let k=0;k<partidas;k++){const g=mk(1700+k,files[(k*3)%n],files[(k*3+29)%n],1+(k%12));if(!g)continue;const live=g.live().filter(u=>u.models.length&&!u.reserve);
  for(let r=0;r<130;r++){const A=live[Math.floor(rnd()*live.length)],B=live[Math.floor(rnd()*live.length)];if(A===B||A.owner===B.owner)continue;una(g,A,B,st);}}
 return st;}
function selftest(){const out=[];V.length=0;let st=suite(4);out.push(['sano: sin violaciones ('+st.cmp+' pares, '+st.hid+' ocultos, '+st.obs+' obscurecidos, '+st.rg+' alcances, '+st.sh+' disparos)',V.length===0&&st.hid>30&&st.rg>100&&st.sh>5]);if(V.length)console.log(V.slice(0,4).join('\n'));V.length=0;
 const m=(name,k,patch)=>{V.length=0;const o=P[k];P[k]=patch;try{suite(4);}finally{P[k]=o;}out.push(['detecta '+name,V.length>0]);V.length=0;};
 const oo=P.ghObscured;
 m('una obscuridad que nunca se da','ghObscured',()=>false);
 m('una obscuridad que se da siempre en terreno obscuring','ghObscured',function(u){return !!this.cfg.gh&&(this.terrain||[]).some(T=>T.obscuring);});
 m('una obscuridad que ignora FLY','ghObscured',function(u){if(!this.cfg.gh||!u.models.length||u.kw.includes('MONSTER'))return false;return this.terrain.some(T=>T.obscuring&&u.models.every(x=>G.rectGapM(x,T)<=1+1e-9));});
 m('una obscuridad que ignora MONSTER','ghObscured',function(u){if(!this.cfg.gh||!u.models.length||u.kw.includes('FLY'))return false;return this.terrain.some(T=>T.obscuring&&u.models.every(x=>G.rectGapM(x,T)<=1+1e-9));});
 m('una obscuridad con 2" en vez de 1"','ghObscured',function(u){if(!this.cfg.gh||!u.models.length||u.kw.includes('MONSTER')||u.kw.includes('FLY'))return false;return this.terrain.some(T=>T.obscuring&&u.models.every(x=>G.rectGapM(x,T)<=2));});
 m('una obscuridad que basta con un modelo','ghObscured',function(u){if(!this.cfg.gh||!u.models.length||u.kw.includes('MONSTER')||u.kw.includes('FLY'))return false;return this.terrain.some(T=>T.obscuring&&u.models.some(x=>G.rectGapM(x,T)<=1+1e-9));});
 m('una ocultación que ve dentro del combat range','ghHidden',function(A,B,ig){return !!this.cfg.gh&&A.owner!==B.owner&&this.ghObscured(B);});
 m('una ocultación inexistente','ghHidden',()=>false);
 m('un alcance que no se divide','wRange',function(u,w){return (parseInt(w.rng)||0)+this.fx(u,'range',{w}).sum;});
 m('un alcance que suma antes de dividir','wRange',function(u,w){const t=(parseInt(w.rng)||0)+this.fx(u,'range',{w}).sum;return this.ghObscured(u)?Math.floor(t/2):t;});
 m('un alcance que redondea hacia arriba','wRange',function(u,w){let b=parseInt(w.rng)||0;if(this.ghObscured(u))b=Math.ceil(b/2);return b+this.fx(u,'range',{w}).sum;});
 m('un terreno que sigue bloqueando por línea en GH','_terrBlocks',function(A,a,b,ig,B){if(ig)return false;const w=G.closestPts(a,b);return this.terrain.some(T=>T.obscuring&&G.segHitsRect(w[0],w[1],T));});
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||10);const t0=Date.now();const st=suite(N);
 console.log(`Oráculo 59: ${N} partidas, ${st.cmp} pares observador–objetivo, ${st.obs} con objetivo obscurecido, ${st.hid} ocultos, ${st.rg} alcances comparados, ${st.sh} disparos autorizados comprobados, ${st.fr} omitidos por frontera; ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
