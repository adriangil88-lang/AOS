'use strict';
// Intérprete de ops compiladas (compiled/abilities.json). Ejecuta Effect tras elegir objetivo (Declare).
const {Game}=require('./game.js');const G=require('./geom.js');const P=Game.prototype;
const KEY={hit:'hit',wound:'wound',save:'save',charge:'charge',run:'run',atk:'atk',dmg:'dmg',rend:'rend',move:'move',ctl:'ctl'};
P.legalTargets=function(user,ab){
 const d=ab.declare;if(!d)return [user];
 const pool=this.live(d.side==='enemy'?1-user.owner:user.owner);
 return pool.filter(t=>{
  if(d.exceptSelf&&t===user)return false;
  if(d.within!=null){const g=G.unitGap(user,t);if(d.wholly){if(!t.models.every(m=>user.models.some(a=>G.gap(a,m)<=d.within)))return false;}else if(g>d.within)return false;}
  if(d.vis&&!this.visible(user,t))return false;
  if(d.inCombat&&!this.inCombat(t))return false;if(d.notInCombat&&this.inCombat(t))return false;
  return true;});};
// ejecuta ops. ctx: {user, target, roll}
P.runOps=function(ops,ctx){
 for(const op of ops){
  if(op.roll){ctx.roll=this.rng.expr(op.roll);continue;}
  if(op.cast){ctx.roll=this.rng.nd6(2);continue;}
  if(op.ifroll){const r=ctx.roll,c=op.ifroll;const okk=(c.ge===undefined||r>=c.ge)&&(c.le===undefined||r<=c.le)&&(c.eq===undefined||r===c.eq);if(okk)this.runOps(op.then,ctx);continue;}
  const tgt=(w)=>w==='general'?this.live(ctx.user.owner).find(u=>u.general):w==='self'?ctx.user:ctx.target;
  if(op.foreach){const n=ctx.target?ctx.target.models.length:0;let hits=0;for(let i=0;i<n;i++)if(this.rng.d6()>=op.foreach.ge)hits++;
   if(op.mortal){const d=hits*(this.rng.expr(op.mortal));this.mortal(tgt(op.to),d,ctx.user);}else if(op.ret){this.returnModels(tgt('target'),hits*(+op.ret||1));}continue;}
  if(op.mortal){const d=op.mortal==='roll'?ctx.roll:this.rng.expr(op.mortal);const t=tgt(op.to);if(t&&!t.destroyed)this.mortal(t,d,ctx.user);continue;}
  if(op.heal){const t=tgt(op.to);if(t)this.heal(t,this.rng.expr(op.heal));continue;}
  if(op.ward){const t=tgt(op.to);if(t)this.addFx(t,{k:'ward',v:op.ward,until:op.until||'turn'});continue;}
  if(op.flag){const t=tgt(op.to);if(t)this.addFx(t,{k:op.flag==='strikefirst'?'sfirst':'slast',flag:true,until:op.until||'turn'});continue;}
  if(op.fx){const t=op.on==='self'?ctx.user:op.on==='target'?ctx.target:(op.ctx&&/this unit/i.test(op.ctx)?ctx.user:ctx.target||ctx.user);
   const v=op.fx.v==='roll'?ctx.roll:op.fx.v;if(t)this.addFx(t,{k:KEY[op.fx.k]||op.fx.k,v,until:op.until||'turn'});continue;}
  if(op.ret){const t=tgt('target')||ctx.user;this.returnModels(t,this.rng.expr(op.ret));continue;}
  if(op.useAbility){ctx.pending=ctx.pending||[];ctx.pending.push(op);continue;}
  if(op.teleport){const t=tgt(op.who);if(t&&op.away!=null)this.pendingTeleport=(this.pendingTeleport||[]).concat([{u:t,away:op.away}]);continue;}
  if(op.note)continue;
  if(op.todo){ctx.unresolved=(ctx.unresolved||[]).concat([op.todo]);this.unresolved=(this.unresolved||0)+1;}
 }};
P.returnModels=function(u,n){if(this.fx(u,'noHeal',{}).has)return;const have=u.models.length;const max=Math.max(0,u.n0-have);n=Math.min(n,max);if(n>0)this._ann(`${u.name} (J${u.owner+1}) recupera ${n} modelo(s)`);
 // Core 22.0: los modelos se colocan de uno en uno (15.1) a coherency range (½") de modelos de la unidad que NO hayan sido devueltos/añadidos en esta fase; con 7+ modelos (contando el nuevo),
 // a ≤½" de al menos 2 de ellos. Solo pueden quedar en combate con una unidad enemiga si su unidad ya estaba en combate con ella. Sin solapar modelos ni salirse del tablero (no hay otra restricción de distancia a enemigos).
 const G2=require('./geom.js');const pk=this.round+'.'+this.turn+'.'+this.phase;const CR=(u.coh||0.5)+1e-9;
 const combatFoes=new Set(this.enemiesInCombat(u));
 const proto=u.models[0]||null;const mk=(x,y,th)=>proto&&proto.bx!==undefined?{x,y,r:u.r,bx:proto.bx,bz:proto.bz,th}:{x,y,r:u.r};
 const okPos=c=>{if(!this.inBoard([c]))return false;if(this.unstableHit&&this.unstableHit([c]))return false;for(const o of this.units){if(o.destroyed||o.reserve)continue;for(const b of o.models)if(G2.gap(c,b)<0.001)return false;}
  for(const o of this.units){if(o.owner===u.owner||o.destroyed||o.reserve||combatFoes.has(o))continue;for(const f of o.models)if(G2.gap(c,f)<=3)return false;}return true;};
 for(let k=0;k<n;k++){let placed=false,fb=null;const orig=u.models.filter(m=>m._addP!==pk);
  for(const gap of [0.05,0.2,0.35,0.5]){if(placed)break;
   for(const b of orig){if(placed)break;for(let a=0;a<24&&!placed;a++){const ang=a*Math.PI/12,ux=Math.cos(ang),uy=Math.sin(ang),th=b.th||0;
    // distancia de centros para que la separación borde a borde con b sea gap (círculos: fórmula; óvalos: bisección sobre la distancia exacta)
    let d=b.r+u.r+gap*0.999;if(G2.isOval(b)||G2.isOval(mk(0,0,th))){let lo=0,hi=b.r+u.r+gap;for(let it=0;it<40;it++){const mid=(lo+hi)/2;if(G2.gap(mk(b.x+ux*mid,b.y+uy*mid,th),b)<gap*0.999)lo=mid;else hi=mid;}d=hi;}
    const c=mk(b.x+ux*d,b.y+uy*d,th);
    if(!okPos(c))continue;
    const near=orig.filter(o=>G2.gap(c,o)<=CR).length;if(near<(u.models.length+1>=7?2:1))continue;
    const cand=u.models.concat([c]);if(!G2.coherent({models:cand,coh:u.coh})){fb=fb||c;continue;}u.models.push({...c,_addP:pk});placed=true;}}}
  // Core 22.0 solo exige coherency range de 1 modelo no devuelto (≥2 si la unidad tiene 7+ con el nuevo); NO exige que toda la unidad quede coherente (p. ej. 6 modelos en fila: el 7.º tiene 2 vecinos
  // pero los extremos de la fila siguen con 1). Se prefiere una posición que deje la unidad coherente (barrido), después la búsqueda de «anidamiento», y si no hay ninguna se coloca en la primera legal.
  if(!placed&&!u._noNest){const cands=[];for(let i=0;i<orig.length;i++)for(let j=i+1;j<orig.length;j++){const A=orig[i],B=orig[j];const dx=B.x-A.x,dy=B.y-A.y,dd=Math.hypot(dx,dy);if(dd<1e-9||dd>2*(A.r+u.r+CR)+1e-6)continue;
    for(const gap of [0.05,0.2,0.35,0.5]){const ra=A.r+u.r+gap*0.999,rb=B.r+u.r+gap*0.999;const aa=(ra*ra-rb*rb+dd*dd)/(2*dd),h2=ra*ra-aa*aa;if(h2<0)continue;const h=Math.sqrt(h2);const mx=A.x+aa*dx/dd,my=A.y+aa*dy/dd;cands.push([mx+h*dy/dd,my-h*dx/dd],[mx-h*dy/dd,my+h*dx/dd]);}}
   const need=u.models.length+1>=7?2:1;
   for(const [cx,cy] of cands){const c=mk(cx,cy,(proto&&proto.th)||0);if(!okPos(c))continue;if(orig.filter(o=>G2.gap(c,o)<=CR).length<need)continue;if(!G2.coherent({models:u.models.concat([c]),coh:u.coh})){fb=fb||c;continue;}u.models.push({...c,_addP:pk});placed=true;break;}}
  if(!placed&&fb){u.models.push({...fb,_addP:pk});placed=true;}
  if(!placed)break;}};
P.heal=function(u,n){if(!u||this.fx(u,'noHeal',{}).has)return 0;if(u.dmg>0&&n>0)this._ann(`${u.name} (J${u.owner+1}) se cura ${n}`);const b=u.dmg;u.dmg=Math.max(0,u.dmg-n);return b-u.dmg;};
module.exports={};
