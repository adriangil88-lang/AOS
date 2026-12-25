'use strict';
// Terreno: pre-batalla (Spearhead p55, paso 5), Cover y objetivos con nombre.
// "Large Terrain Feature: Cover, Obscuring, Unstable. Small Terrain Feature: Cover, Unstable."
// Cover: "Subtract 1 from hit rolls for attacks that target a unit that is behind or wholly on this terrain feature, unless that unit charged or has the Fly keyword."
// Tamaños de las piezas (VERIFICAR contra el mod/terreno real): grande 6"x4", pequeño 3"x3".
const {Game}=require('./game.js');const G=require('./geom.js');const P=Game.prototype;
const SIZEV={large:[{w:5.991,h:1.978},{w:6.188,h:1.938}],small:[{w:3.196,h:1.477},{w:2.965,h:1.183}]};const SIZE={large:{w:6,h:2},small:{w:3,h:1.5}}; // medidas de los modelos del mod (Ruined Domicile ≈6,0×2,0", Ravaged Shrine ≈3,2×1,5"); se puede colocar girado 90°
// Nombre de objetivo: el centro del campo es Dracothion (libro Spearhead p54). Los demás nombres no están en el texto del libro: VERIFICAR con la imagen del tablero del mod.
P.objNames=function(o){return Math.abs(o.x-15)<0.5&&Math.abs(o.y-11)<0.5?'Dracothion':(o.name||null);};
P.cover=function(att,tgt,mode,am){
 // Cover: objetivo wholly sobre el terreno, o "behind" (FAQ abril 2026, Fire and Jade: si es imposible trazar una línea recta desde el punto más cercano de la peana del modelo atacante
 // al punto más cercano de un modelo de la unidad objetivo sin pasar por encima de un terreno). Se evalúa por modelo atacante (am) y contra su modelo objetivo más cercano.
 const TF=[...(this.terrain||[]).filter(T=>!T.noCover),...(this.extraTF||[]),...(this.icons||[])];if(!TF.length)return false;
 if(tgt.kw.includes('FLY')||tgt.chargedTurn===this.round*10+this.turn)return false;
 if(this.isCoA&&this.isCoA()&&tgt.models.length&&this.objectives.some(o=>this.fortified(o)&&tgt.models.every(m=>G.objGapM(o,m)<=0)))return true; // fortified objective: la unidad está en Cover
 for(const T of TF){
  const on=tgt.models.every(m=>m.x-G.ext(m)[0]>=T.x0-1e-9&&m.x+G.ext(m)[0]<=T.x1+1e-9&&m.y-G.ext(m)[1]>=T.y0-1e-9&&m.y+G.ext(m)[1]<=T.y1+1e-9); // «wholly on»: toda la peana de todos los modelos sobre el elemento
  if(on)return true;}
 const A=am?[am]:att.models;
 for(const a of A){let b=null,bg=1e9;for(const t of tgt.models){const d=G.gap(a,t);if(d<bg){bg=d;b=t;}}
  if(b){const w=G.closestPts(a,b);if(TF.some(T=>G.segHitsRect(w[0],w[1],T)))return true;}}
 return false;};
function rectOk(g,p,R,others){
 if(R.y0<=3||R.y1>=g.H-3)return false; // >3" de ambos bordes largos
 if(R.x0<0||R.x1>g.W)return false;
 const cs=[{x:R.x0,y:R.y0},{x:R.x1,y:R.y0},{x:R.x0,y:R.y1},{x:R.x1,y:R.y1}];
 if(!cs.every(q=>g.cfg.territory(p)(q)))return false; // wholly en territorio propio
 const dt=g.cfg.distTo(1-p);if(!cs.every(q=>dt(q)>3))return false; // >3" del territorio enemigo (el mínimo de una distancia a un semiplano está en una esquina)
 for(const o of g.objectives){if(require('./geom.js').rectObjDist(R,o)<=0)return false;} // no sobre objetivos
 for(const T of [...others,...(g.extraTF||[]),...(g.icons||[])]){const dx=Math.max(R.x0-T.x1,0,T.x0-R.x1),dy=Math.max(R.y0-T.y1,0,T.y0-R.y1);if(Math.hypot(dx,dy)<=6)return false;} // >6" de otros terrenos
 return true;}
// defender coloca 1 grande y 1 pequeño, luego el atacante igual. ag.terrainPoint(g,p,kind,i) opcional (autoaprendizaje).
P._rectOk=rectOk;
P.setupTerrain=function(defender){
 if(this.cfg.gh){this.ghSetupTerrain();return;}
 if(this.isCoA&&this.isCoA()){this._setupTerrainCoA(defender);this.setupStartRelics();return;}
 for(let tr=0;tr<800;tr++){this._tfree=tr>=10;this._setupTerrain(defender);if(this.terrain.length===4)return;}
};
// City of Ash (Spearhead: City of Ash, 4.0 y battleplan paso 5): «In every City of Ash Spearhead battle, the armies fight around 2 large terrain features. Before the armies are deployed, each player will set up
// 1 large terrain feature wholly within their territory and on a corner of a rectangular objective.» El defensor primero. Los terrenos grandes (Ruined Manor) tienen Cover y Unstable (sin Obscuring).
// Huellas medidas de las mallas del mod: Ruined Manor 1 = 6,16×4,35", Ruined Manor 2 = 5,51×4,89" (se pueden girar 90°). «On a corner» se interpreta como: una esquina del objetivo rectangular queda dentro de la huella del terreno (que así solapa el objetivo y lo fortifica).
const MANOR=[{n:'Ruined Manor 1',w:6.16,h:4.35},{n:'Ruined Manor 2',w:5.51,h:4.89}];
P._setupTerrainCoA=function(defender){
 const rects=this.objectives.filter(o=>o.w);let chosen=null;
 for(let tr=0;tr<50;tr++){this.terrain=[];let ok=true;
  for(const [k,p] of [defender,1-defender].entries()){
   const ag=this.agents[p];let man;
   if(k===0){const pick=ag&&ag.choose?ag.choose(this,'Defensor: elige tu terreno grande',MANOR.map(m=>m.n),{}):MANOR[0].n;man=MANOR.find(m=>m.n===pick)||MANOR[0];chosen=man;}
   else man=MANOR.find(m=>m!==chosen);
   const cands=[];
   for(const o of rects)for(const K of G.objCorners(o))for(const [w,h] of [[man.w,man.h],[man.h,man.w]])for(const u of [0.2,0.4,0.6,0.8])for(const v of [0.2,0.4,0.6,0.8]){
    const R={x0:K.x-u*w,x1:K.x+(1-u)*w,y0:K.y-v*h,y1:K.y+(1-v)*h,large:true,obscuring:false,owner:p,kind:'large',manor:man.n};
    if(R.x0<0||R.x1>this.W||R.y0<0||R.y1>this.H)continue;
    const cs=[{x:R.x0,y:R.y0},{x:R.x1,y:R.y0},{x:R.x0,y:R.y1},{x:R.x1,y:R.y1}];
    if(!cs.every(q=>this.cfg.territory(p)(q)))continue;
    if(this.terrain.some(T=>Math.hypot(Math.max(R.x0-T.x1,0,T.x0-R.x1),Math.max(R.y0-T.y1,0,T.y0-R.y1))<=0))continue;
    cands.push(R);}
   if(!cands.length){ok=false;break;}
   let pickR=cands[Math.floor(this.rng.next()*cands.length)];
   if(ag&&ag.terrainPoint){const c=ag.terrainPoint(this,p,'large',0);if(c){let bd=1e9;for(const R of cands){const d=Math.hypot((R.x0+R.x1)/2-c.x,(R.y0+R.y1)/2-c.y);if(d<bd){bd=d;pickR=R;}}}}
   this.terrain.push(pickR);}
  if(ok&&this.terrain.length===2)return;}
 // sin hueco legal (no debería ocurrir): sin terreno
 this.terrain=this.terrain||[];};
// Fortified objectives (City of Ash): «Objectives with terrain features on them are fortified objectives. While every model in a unit is contesting a fortified objective, that unit is in Cover.»
P.fortified=function(o){if(!this.isCoA||!this.isCoA())return false;return [...(this.terrain||[]),...(this.extraTF||[]),...(this.icons||[])].some(T=>G.rectObjDist(T,o)<=0);};
P._setupTerrain=function(defender){
 this.terrain=[];if((this.cfg.twist)==='Ossia')this.setupCrypt(); // Sand and Bone (errata abril 2026): Crypt of Blood en el centro antes de colocar el terreno
 for(const p of [defender,1-defender])for(const kind of ['large','small']){
  const ag=this.agents[p];let ok=false;
  for(let i=0;i<4000&&!ok;i++){const c=(ag.terrainPoint&&i<1500&&!this._tfree)?ag.terrainPoint(this,p,kind,i):{x:this.rng.next()*this.W,y:this.rng.next()*this.H};const s0=SIZEV[kind][p===1?1:0]; // medidas exactas de la malla de cada jugador (mod: juego de terreno A/B)
   for(const s of [s0,{w:s0.h,h:s0.w}]){const R={x0:c.x-s.w/2,x1:c.x+s.w/2,y0:c.y-s.h/2,y1:c.y+s.h/2,large:kind==='large',obscuring:kind==='large',owner:p,kind};
   if(rectOk(this,p,R,this.terrain)){this.terrain.push(R);ok=true;break;}}}
 }
};
// Despliegue (Spearhead p55): el atacante coloca todas sus unidades primero, luego el defensor; cada unidad wholly en territorio propio y a más de 6" del territorio enemigo.
P.deployUnits=function(armyA,armyB,attacker){
 const order=[[attacker,attacker===0?armyA:armyB],[1-attacker,attacker===0?armyB:armyA]];
 const mk=([p,arm])=>{const ag=this.agents[p];const dt=this.cfg.distTo(1-p);
  const legal=(u,ms)=>{if(!ms.every(m=>this.inBoard([m])))return false;
   if(!ms.every(m=>this.cfg.territory(p)({x:m.x,y:m.y})))return false;
   if(this.cfg.gh&&this.cfg.distOut){const dO=this.cfg.distOut(p);if(!ms.every(m=>{const e=G.ext(m);return dO(m)>=Math.max(e[0],e[1])-1e-9;}))return false;} // Core 10.1: wholly within friendly territory (toda la peana, no solo el centro)
   if(!ms.every(m=>dt(m)-m.r>(this.cfg.gh?9:6)))return false;
   if(this.terrain.some(T=>ms.some(m=>m.x>=T.x0-G.ext(m)[0]&&m.x<=T.x1+G.ext(m)[0]&&m.y>=T.y0-G.ext(m)[1]&&m.y<=T.y1+G.ext(m)[1])&&T.large))return false;
   if(this.unstableHit(ms))return false;
   return !this.overlapAny(u,ms);};
  const shapes=u=>[0,Math.ceil(Math.sqrt(u.n0)*1.8),Math.ceil(u.n0/2),u.n0,Math.ceil(u.n0/3),Math.ceil(u.n0/4)].filter((v,i,a)=>a.indexOf(v)===i);
  const tryUnit=(u)=>{let ok=false,last=null;
   for(let i=0;i<3000&&!ok;i++){const pt=ag.deployPoint?ag.deployPoint(this,u,i):{x:this.rng.next()*this.W,y:this.rng.next()*this.H};last=pt;if(this.cfg.gh&&!this.cfg.territory(p)(pt))continue; // GH: el centro de la formación debe estar en territorio propio (descarte barato)
    for(const cols of shapes(u)){const ms=G.formation(u.n0,u.shape||u.r,pt.x,pt.y,cols);
     if(legal(u,ms)){this.place(u,pt.x,pt.y,cols);this.units.push(u);ok=true;break;}}}
   if(!ok){ // búsqueda sistemática en cuadrícula, del punto preferido hacia fuera
    const pts=[];for(let x=1;x<=this.W-1;x+=0.5)for(let y=1;y<=this.H-1;y+=0.5)pts.push([x,y]);const c0=last||{x:this.W/2,y:this.H/2};pts.sort((a,b)=>Math.hypot(a[0]-c0.x,a[1]-c0.y)-Math.hypot(b[0]-c0.x,b[1]-c0.y));
    for(const q of pts){if(this.cfg.gh&&!this.cfg.territory(p)({x:q[0],y:q[1]}))continue;for(const cols of shapes(u)){const ms=G.formation(u.n0,u.shape||u.r,q[0],q[1],cols);if(legal(u,ms)){this.place(u,q[0],q[1],cols);this.units.push(u);ok=true;break;}}if(ok)break;}}
   return ok;};
  // Si alguna unidad no cabe, se recoloca el ejército entero empezando por las unidades de mayor huella (como al colocar de verdad sobre la mesa).
  let pending=[];
  // Unidades que «no se despliegan» (rasgos que las dejan fuera del despliegue, p. ej. On the Mawpath, Squigalanche): se colocan al final porque el manual las retira después; así no ocupan hueco a las demás
  // Empaquetado sistemático (intentos 4-7): rellena la franja legal desde el fondo del territorio hacia delante (celdas ordenadas por distancia al territorio enemigo, de mayor a menor), unidades grandes primero.
  const tryPack=(u,att)=>{const pts=[];for(let x=1;x<=this.W-1;x+=0.5)for(let y=1;y<=this.H-1;y+=0.5)if(this.cfg.territory(p)({x,y}))pts.push([x,y,dt({x,y})+(att>=6?(this.rng.next()-0.5)*3:0),(att%2?-1:1)*x]);
   pts.sort((a,b)=>b[2]-a[2]||a[3]-b[3]);for(const q of pts){for(const cols of shapes(u)){const ms=G.formation(u.n0,u.shape||u.r,q[0],q[1],cols);if(legal(u,ms)){this.place(u,q[0],q[1],cols);this.units.push(u);return true;}}}return false;};
  const NOSETUP=/^(Tzaangor Enlightened|Squig Hoppers|Pusgoyle Blightlord|Plaguebearers|Bladegheist Revenants|Dreadscythe Harridans|Ironguts|Ironblaster|Mournfang Pack|Ogor Gluttons|Brutes|Morghast Archai|Mortek Guard|Chaos Knights|Hunters of Huanchi|Spawn of Chotec|Vargheists|Yndrasta.*|Annihilators)$/;
  const byLate=(a,b)=>(NOSETUP.test(a.name)?1:0)-(NOSETUP.test(b.name)?1:0);
  const base=arm.units.slice().sort(byLate);
  const full=()=>{
  for(let attempt=0;attempt<8;attempt++){
   const list=attempt===0?base.slice():base.slice().sort((a,b)=>b.n0*b.r*b.r-a.n0*a.r*a.r+(attempt>1?(this.rng.next()-0.5)*b.n0*b.r*b.r*0.5:0));
   for(const u of arm.units){const k=this.units.indexOf(u);if(k>=0)this.units.splice(k,1);}
   pending=list.filter(u=>attempt<4?!tryUnit(u):!tryPack(u,attempt));if(!pending.length)break;}
  for(const u of pending){let ok=false;
   if(!ok){ // sin hueco legal: se coloca dentro del territorio propio ignorando la regla de 6"
    for(let i=0;i<4000&&!ok;i++){const pt={x:1+this.rng.next()*(this.W-2),y:1+this.rng.next()*(this.H-2)};const cols=shapes(u)[i%shapes(u).length];const ms=G.formation(u.n0,u.shape||u.r,pt.x,pt.y,cols);if(ms.every(m=>this.inBoard([m])&&this.cfg.territory(p)({x:m.x,y:m.y})&&(!this.cfg.gh||!this.cfg.distOut||this.cfg.distOut(p)(m)>=Math.max(...G.ext(m))-1e-9))&&!this.unstableHit(ms)&&!this.overlapAny(u,ms)){this.place(u,pt.x,pt.y,cols);this.units.push(u);ok=true;this.say('  (despliegue relajado: sin hueco legal a >6" para '+u.name+')');if(process.env.DEBUGDEP){console.log(arm.units.map(q=>q.name+':'+(q.models.length?q.models[0].x.toFixed(0)+','+q.models[0].y.toFixed(0):'-')+'/'+q.n0+'x'+q.r).join(' | '));let c1=0,c2=0;for(let x=1;x<=29;x+=0.5)for(let y=1;y<=21;y+=0.5)for(const cols of shapes(u)){const ms=G.formation(u.n0,u.shape||u.r,x,y,cols);const b=ms.every(m=>this.inBoard([m]))&&ms.every(m=>this.cfg.territory(p)({x:m.x,y:m.y}))&&ms.every(m=>dt(m)-m.r>(this.cfg.gh?9:6));if(b){c1++;if(!this.overlapAny(u,ms))c2++;}}console.log('legal sin solape',c1,'con solape',c2);}if(process.env.DEBUGDEP)console.log('RELAX',u.name,u.n0,u.r,'armyArea',arm.units.reduce((a,q)=>a+Math.PI*q.r*q.r*q.n0,0).toFixed(0),'units',arm.units.length,this.cfg.mapName,'terr',this.terrain.map(t=>t.x0.toFixed(0)+','+t.y0.toFixed(0)).join(' '));}}
    if(!ok){let q=null;for(let k=0;k<400&&!q;k++){const c={x:2+this.rng.next()*(this.W-4),y:2+this.rng.next()*(this.H-4)};if(this.cfg.territory(p)(c))q=c;}q=q||{x:this.W/2,y:p===this.cfg.attacker?4:this.H-4};this.place(u,q.x,q.y);this.units.push(u);this.say('  (despliegue forzado: sin hueco legal para '+u.name+')');if(process.env.DEBUGDEP)console.log('FORZADO',u.name,u.n0,u.r);}}
  }
  };return {p,base,tryUnit,full,failed:false};};
 const S=order.map(mk);
 if(this.cfg.gh){ // GH 2026-27: «El atacante empieza el despliegue (Core 10.0)»: los jugadores se alternan unidad a unidad (Deploy abilities); cuando uno se queda sin unidades, el otro sigue. El jugador elige qué unidad despliega.
  const rem=S.map(s=>s.base.slice());const late=u=>/^(Tzaangor Enlightened|Squig Hoppers|Pusgoyle Blightlord|Plaguebearers|Bladegheist Revenants|Dreadscythe Harridans|Ironguts|Ironblaster|Mournfang Pack|Ogor Gluttons|Brutes|Morghast Archai|Mortek Guard|Chaos Knights|Hunters of Huanchi|Spawn of Chotec|Vargheists|Yndrasta.*|Annihilators)$/.test(u.name);
  this._depOrder=[];
  while(rem.some(r=>r.length)){for(const s of S){const r=rem[S.indexOf(s)];if(!r.length)continue;
   const pool=r.some(u=>!late(u))?r.filter(u=>!late(u)):r;let u=pool[0];
   if(pool.length>1){const ag=this.agents[s.p];const labels=pool.map(x=>x.name+' #'+x.id);const c=ag.choose?ag.choose(this,'Despliegue: elige la unidad que despliegas ahora',labels,{player:s.p}):labels[0];u=pool[Math.max(0,labels.indexOf(c))];}
   r.splice(r.indexOf(u),1);this._depOrder.push([s.p,u.id]);if(!s.tryUnit(u))s.failed=true;}}
  for(const s of S)if(s.failed)s.full();
 }else S.forEach(s=>s.full());
};

