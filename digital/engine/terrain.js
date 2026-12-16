'use strict';
// Terreno: pre-batalla (Spearhead p55, paso 5), Cover y objetivos con nombre.
// "Large Terrain Feature: Cover, Obscuring, Unstable. Small Terrain Feature: Cover, Unstable."
// Cover: "Subtract 1 from hit rolls for attacks that target a unit that is behind or wholly on this terrain feature, unless that unit charged or has the Fly keyword."
// Tamaños de las piezas (VERIFICAR contra el mod/terreno real): grande 6"x4", pequeño 3"x3".
const {Game}=require('./game.js');const G=require('./geom.js');const P=Game.prototype;
const SIZE={large:{w:6,h:2},small:{w:3,h:1.5}}; // medidas de los modelos del mod (Ruined Domicile ≈6,0×2,0", Ravaged Shrine ≈3,2×1,5"); se puede colocar girado 90°
// Nombre de objetivo: el centro del campo es Dracothion (libro Spearhead p54). Los demás nombres no están en el texto del libro: VERIFICAR con la imagen del tablero del mod.
P.objNames=function(o){return Math.abs(o.x-15)<0.5&&Math.abs(o.y-11)<0.5?'Dracothion':(o.name||null);};
P.cover=function(att,tgt,mode,am){
 // Cover: objetivo wholly sobre el terreno, o "behind" (FAQ abril 2026, Fire and Jade: si es imposible trazar una línea recta desde el punto más cercano de la peana del modelo atacante
 // al punto más cercano de un modelo de la unidad objetivo sin pasar por encima de un terreno). Se evalúa por modelo atacante (am) y contra su modelo objetivo más cercano.
 const TF=[...(this.terrain||[]),...(this.extraTF||[]),...(this.icons||[])];if(!TF.length)return false;
 if(tgt.kw.includes('FLY')||tgt.chargedTurn===this.round*10+this.turn)return false;
 for(const T of TF){
  const on=tgt.models.every(m=>m.x>=T.x0-m.r&&m.x<=T.x1+m.r&&m.y>=T.y0-m.r&&m.y<=T.y1+m.r);
  if(on)return true;}
 const A=am?[am]:att.models;
 for(const a of A){let b=null,bg=1e9;for(const t of tgt.models){const d=Math.hypot(a.x-t.x,a.y-t.y)-a.r-t.r;if(d<bg){bg=d;b=t;}}
  if(b&&TF.some(T=>G.segHitsRect(a,b,T)))return true;}
 return false;};
function rectOk(g,p,R,others){
 if(R.y0<=3||R.y1>=g.H-3)return false; // >3" de ambos bordes largos
 if(R.x0<0||R.x1>g.W)return false;
 const cs=[{x:R.x0,y:R.y0},{x:R.x1,y:R.y0},{x:R.x0,y:R.y1},{x:R.x1,y:R.y1}];
 if(!cs.every(q=>g.cfg.territory(p)(q)))return false; // wholly en territorio propio
 const dt=g.cfg.distTo(1-p);if(!cs.every(q=>dt(q)>3))return false; // >3" del territorio enemigo (el mínimo de una distancia a un semiplano está en una esquina)
 for(const o of g.objectives){const dx=Math.max(R.x0-o.x,0,o.x-R.x1),dy=Math.max(R.y0-o.y,0,o.y-R.y1);if(Math.hypot(dx,dy)<=(o.r||2))return false;} // no sobre objetivos
 for(const T of [...others,...(g.extraTF||[]),...(g.icons||[])]){const dx=Math.max(R.x0-T.x1,0,T.x0-R.x1),dy=Math.max(R.y0-T.y1,0,T.y0-R.y1);if(Math.hypot(dx,dy)<=6)return false;} // >6" de otros terrenos
 return true;}
// defender coloca 1 grande y 1 pequeño, luego el atacante igual. ag.terrainPoint(g,p,kind,i) opcional (autoaprendizaje).
P._rectOk=rectOk;
P.setupTerrain=function(defender){
 for(let tr=0;tr<800;tr++){this._tfree=tr>=10;this._setupTerrain(defender);if(this.terrain.length===4)return;}
};
P._setupTerrain=function(defender){
 this.terrain=[];if((this.cfg.twist)==='Ossia')this.setupCrypt(); // Sand and Bone (errata abril 2026): Crypt of Blood en el centro antes de colocar el terreno
 for(const p of [defender,1-defender])for(const kind of ['large','small']){
  const ag=this.agents[p];let ok=false;
  for(let i=0;i<4000&&!ok;i++){const c=(ag.terrainPoint&&i<1500&&!this._tfree)?ag.terrainPoint(this,p,kind,i):{x:this.rng.next()*this.W,y:this.rng.next()*this.H};const s0=SIZE[kind];
   for(const s of [s0,{w:s0.h,h:s0.w}]){const R={x0:c.x-s.w/2,x1:c.x+s.w/2,y0:c.y-s.h/2,y1:c.y+s.h/2,large:kind==='large',obscuring:kind==='large',owner:p,kind};
   if(rectOk(this,p,R,this.terrain)){this.terrain.push(R);ok=true;break;}}}
 }
};
// Despliegue (Spearhead p55): el atacante coloca todas sus unidades primero, luego el defensor; cada unidad wholly en territorio propio y a más de 6" del territorio enemigo.
P.deployUnits=function(armyA,armyB,attacker){
 const order=[[attacker,attacker===0?armyA:armyB],[1-attacker,attacker===0?armyB:armyA]];
 for(const [p,arm] of order){const ag=this.agents[p];const dt=this.cfg.distTo(1-p);
  const legal=(u,ms)=>{if(!ms.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=this.W-m.r&&m.y<=this.H-m.r))return false;
   if(!ms.every(m=>this.cfg.territory(p)({x:m.x,y:m.y})))return false;
   if(!ms.every(m=>dt(m)-m.r>6))return false;
   if(this.terrain.some(T=>ms.some(m=>m.x>=T.x0-m.r&&m.x<=T.x1+m.r&&m.y>=T.y0-m.r&&m.y<=T.y1+m.r)&&T.large))return false;
   if(this.unstableHit(ms))return false;
   return !this.overlapAny(u,ms);};
  const shapes=u=>[0,Math.ceil(Math.sqrt(u.n0)*1.8),Math.ceil(u.n0/2),u.n0,Math.ceil(u.n0/3),Math.ceil(u.n0/4)].filter((v,i,a)=>a.indexOf(v)===i);
  const tryUnit=(u)=>{let ok=false,last=null;
   for(let i=0;i<3000&&!ok;i++){const pt=ag.deployPoint?ag.deployPoint(this,u,i):{x:this.rng.next()*this.W,y:this.rng.next()*this.H};last=pt;
    for(const cols of shapes(u)){const ms=G.formation(u.n0,u.r,pt.x,pt.y,cols);
     if(legal(u,ms)){this.place(u,pt.x,pt.y,cols);this.units.push(u);ok=true;break;}}}
   if(!ok){ // búsqueda sistemática en cuadrícula, del punto preferido hacia fuera
    const pts=[];for(let x=1;x<=29;x+=0.5)for(let y=1;y<=21;y+=0.5)pts.push([x,y]);const c0=last||{x:15,y:11};pts.sort((a,b)=>Math.hypot(a[0]-c0.x,a[1]-c0.y)-Math.hypot(b[0]-c0.x,b[1]-c0.y));
    for(const q of pts){for(const cols of shapes(u)){const ms=G.formation(u.n0,u.r,q[0],q[1],cols);if(legal(u,ms)){this.place(u,q[0],q[1],cols);this.units.push(u);ok=true;break;}}if(ok)break;}}
   return ok;};
  // Si alguna unidad no cabe, se recoloca el ejército entero empezando por las unidades de mayor huella (como al colocar de verdad sobre la mesa).
  let pending=[];
  for(let attempt=0;attempt<4;attempt++){
   const list=attempt===0?arm.units.slice():arm.units.slice().sort((a,b)=>b.n0*b.r*b.r-a.n0*a.r*a.r+(attempt>1?(this.rng.next()-0.5)*b.n0*b.r*b.r*0.5:0));
   for(const u of arm.units){const k=this.units.indexOf(u);if(k>=0)this.units.splice(k,1);}
   pending=list.filter(u=>!tryUnit(u));if(!pending.length)break;}
  for(const u of pending){let ok=false;
   if(!ok){ // sin hueco legal: se coloca dentro del territorio propio ignorando la regla de 6"
    for(let i=0;i<4000&&!ok;i++){const pt={x:1+this.rng.next()*28,y:1+this.rng.next()*20};const cols=shapes(u)[i%shapes(u).length];const ms=G.formation(u.n0,u.r,pt.x,pt.y,cols);if(ms.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=this.W-m.r&&m.y<=this.H-m.r&&this.cfg.territory(p)({x:m.x,y:m.y}))&&!this.unstableHit(ms)&&!this.overlapAny(u,ms)){this.place(u,pt.x,pt.y,cols);this.units.push(u);ok=true;this.say('  (despliegue relajado: sin hueco legal a >6" para '+u.name+')');if(process.env.DEBUGDEP){console.log(arm.units.map(q=>q.name+':'+(q.models.length?q.models[0].x.toFixed(0)+','+q.models[0].y.toFixed(0):'-')+'/'+q.n0+'x'+q.r).join(' | '));let c1=0,c2=0;for(let x=1;x<=29;x+=0.5)for(let y=1;y<=21;y+=0.5)for(const cols of shapes(u)){const ms=G.formation(u.n0,u.r,x,y,cols);const b=ms.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=this.W-m.r&&m.y<=this.H-m.r)&&ms.every(m=>this.cfg.territory(p)({x:m.x,y:m.y}))&&ms.every(m=>dt(m)-m.r>6);if(b){c1++;if(!this.overlapAny(u,ms))c2++;}}console.log('legal sin solape',c1,'con solape',c2);}if(process.env.DEBUGDEP)console.log('RELAX',u.name,u.n0,u.r,'armyArea',arm.units.reduce((a,q)=>a+Math.PI*q.r*q.r*q.n0,0).toFixed(0),'units',arm.units.length,this.cfg.mapName,'terr',this.terrain.map(t=>t.x0.toFixed(0)+','+t.y0.toFixed(0)).join(' '));}}
    if(!ok){let q=null;for(let k=0;k<400&&!q;k++){const c={x:2+this.rng.next()*26,y:2+this.rng.next()*18};if(this.cfg.territory(p)(c))q=c;}q=q||{x:15,y:p===this.cfg.attacker?4:18};this.place(u,q.x,q.y);this.units.push(u);this.say('  (despliegue forzado: sin hueco legal para '+u.name+')');if(process.env.DEBUGDEP)console.log('FORZADO',u.name,u.n0,u.r);}}
  }}
};

