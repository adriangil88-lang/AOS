'use strict';
// Terreno: pre-batalla (Spearhead p55, paso 5), Cover y objetivos con nombre.
// "Large Terrain Feature: Cover, Obscuring, Unstable. Small Terrain Feature: Cover, Unstable."
// Cover: "Subtract 1 from hit rolls for attacks that target a unit that is behind or wholly on this terrain feature, unless that unit charged or has the Fly keyword."
// Tamaños de las piezas (VERIFICAR contra el mod/terreno real): grande 6"x4", pequeño 3"x3".
const {Game}=require('./game.js');const G=require('./geom.js');const P=Game.prototype;
const SIZE={large:{w:6,h:4},small:{w:3,h:3}};
// Nombre de objetivo: el centro del campo es Dracothion (libro Spearhead p54). Los demás nombres no están en el texto del libro: VERIFICAR con la imagen del tablero del mod.
P.objNames=function(o){return Math.abs(o.x-15)<0.5&&Math.abs(o.y-11)<0.5?'Dracothion':(o.name||null);};
P.cover=function(att,tgt,mode){
 if(!this.terrain||!this.terrain.length)return false;
 if(tgt.kw.includes('FLY')||tgt.chargedTurn===this.round*10+this.turn)return false;
 for(const T of this.terrain){
  const on=tgt.models.every(m=>m.x>=T.x0-m.r&&m.x<=T.x1+m.r&&m.y>=T.y0-m.r&&m.y<=T.y1+m.r);
  if(on)return true;
  for(const a of att.models)for(const b of tgt.models){if(G.segHitsRect(a,b,T)&&!(b.x>=T.x0&&b.x<=T.x1&&b.y>=T.y0&&b.y<=T.y1&&false))return true;}
 }
 return false;};
function rectOk(g,p,R,others){
 const ex=3;const pts=[];for(let i=0;i<=4;i++)for(let j=0;j<=4;j++)pts.push({x:R.x0-ex+(R.x1-R.x0+2*ex)*i/4,y:R.y0-ex+(R.y1-R.y0+2*ex)*j/4});
 if(!pts.every(q=>q.y<0||q.y>g.H||q.x<0||q.x>g.W||g.cfg.territory(p)(q)))return false; // >3" del territorio enemigo
 if(R.y0<=3||R.y1>=g.H-3)return false; // >3" de ambos bordes largos
 if(R.x0<0||R.x1>g.W)return false;
 if(!(R.x0>=0&&R.x1<=g.W&&[{x:R.x0,y:R.y0},{x:R.x1,y:R.y0},{x:R.x0,y:R.y1},{x:R.x1,y:R.y1}].every(q=>g.cfg.territory(p)(q))))return false; // wholly en territorio propio
 for(const o of g.objectives){const dx=Math.max(R.x0-o.x,0,o.x-R.x1),dy=Math.max(R.y0-o.y,0,o.y-R.y1);if(Math.hypot(dx,dy)<=2)return false;} // no sobre objetivos
 for(const T of others){const dx=Math.max(R.x0-T.x1,0,T.x0-R.x1),dy=Math.max(R.y0-T.y1,0,T.y0-R.y1);if(Math.hypot(dx,dy)<=6)return false;} // >6" de otros terrenos
 return true;}
// defender coloca 1 grande y 1 pequeño, luego el atacante igual. ag.terrainPoint(g,p,kind,i) opcional (autoaprendizaje).
P.setupTerrain=function(defender){
 for(let tr=0;tr<60;tr++){this._tfree=tr>=10;this._setupTerrain(defender);if(this.terrain.length===4)return;}
};
P._setupTerrain=function(defender){
 this.terrain=[];
 for(const p of [defender,1-defender])for(const kind of ['large','small']){
  const ag=this.agents[p];let ok=false;
  for(let i=0;i<4000&&!ok;i++){const c=(ag.terrainPoint&&i<1500&&!this._tfree)?ag.terrainPoint(this,p,kind,i):{x:this.rng.next()*this.W,y:this.rng.next()*this.H};const s=SIZE[kind];
   const R={x0:c.x-s.w/2,x1:c.x+s.w/2,y0:c.y-s.h/2,y1:c.y+s.h/2,large:kind==='large',obscuring:kind==='large',owner:p,kind};
   if(rectOk(this,p,R,this.terrain)){this.terrain.push(R);ok=true;}}
 }
};
// Despliegue (Spearhead p55): el atacante coloca todas sus unidades primero, luego el defensor; cada unidad wholly en territorio propio y a más de 6" del territorio enemigo.
P.deployUnits=function(armyA,armyB,attacker){
 const order=[[attacker,attacker===0?armyA:armyB],[1-attacker,attacker===0?armyB:armyA]];
 for(const [p,arm] of order){const ag=this.agents[p];
  for(const u of arm.units){let ok=false;
   for(let i=0;i<6000&&!ok;i++){const pt=ag.deployPoint?ag.deployPoint(this,u,i):{x:this.rng.next()*this.W,y:this.rng.next()*this.H};
    for(const cols of [0,Math.ceil(Math.sqrt(u.n0)*1.8),Math.ceil(u.n0/2),u.n0]){const ms=G.formation(u.n0,u.r,pt.x,pt.y,cols);
    if(!ms.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=this.W-m.r&&m.y<=this.H-m.r))continue;
    if(!ms.every(m=>this.cfg.territory(p)({x:m.x,y:m.y})))continue;
    if(!ms.every(m=>{for(let k=0;k<8;k++){const a=k*Math.PI/4,d=6+m.r;if(this.cfg.territory(1-p)({x:m.x+Math.cos(a)*d,y:m.y+Math.sin(a)*d}))return false;}return true;}))continue;
    if(this.terrain.some(T=>ms.some(m=>m.x>=T.x0-m.r&&m.x<=T.x1+m.r&&m.y>=T.y0-m.r&&m.y<=T.y1+m.r)&&T.large))continue;
    if(this.overlapAny(u,ms))continue;
    this.place(u,pt.x,pt.y,cols);this.units.push(u);ok=true;break;}}
   for(let i=0;i<4000&&!ok;i++){const pt={x:1+this.rng.next()*28,y:p===0?1+this.rng.next()*9.5:11.5+this.rng.next()*9.5};const cols=i%3===0?0:i%3===1?Math.ceil(Math.sqrt(u.n0)*1.8):u.n0;const ms=G.formation(u.n0,u.r,pt.x,pt.y,cols);if(ms.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=this.W-m.r&&m.y<=this.H-m.r&&this.cfg.territory(p)({x:m.x,y:m.y}))&&!this.overlapAny(u,ms)){this.place(u,pt.x,pt.y,cols);this.units.push(u);ok=true;this.say('  (despliegue relajado sin la regla de 6 pulgadas para '+u.name+')');}}
   if(!ok){this.place(u,p===0?5+Math.random()*20:5+Math.random()*20,p===0?4:18);this.units.push(u);this.say('  (despliegue forzado: sin hueco legal para '+u.name+')');}
  }}
};
