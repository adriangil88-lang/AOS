'use strict';
// Intérprete de ops compiladas (compiled/abilities.json). Ejecuta Effect tras elegir objetivo (Declare).
const {Game}=require('./game.js');const G=require('./geom.js');const P=Game.prototype;
const KEY={hit:'hit',wound:'wound',save:'save',charge:'charge',run:'run',atk:'atk',dmg:'dmg',rend:'rend',move:'move',ctl:'ctl'};
P.legalTargets=function(user,ab){
 const d=ab.declare;if(!d)return [user];
 const pool=this.live(d.side==='enemy'?1-user.owner:user.owner);
 return pool.filter(t=>{
  if(d.exceptSelf&&t===user)return false;
  if(d.within!=null){const g=G.unitGap(user,t);if(d.wholly){if(!t.models.every(m=>user.models.some(a=>Math.max(0,G.dist(a,m)-a.r-m.r)<=d.within)))return false;}else if(g>d.within)return false;}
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
  if(op.heal){const t=tgt(op.to);if(t)t.dmg=Math.max(0,t.dmg-this.rng.expr(op.heal));continue;}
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
P.returnModels=function(u,n){if(this.fx(u,'noHeal',{}).has)return;const have=u.models.length;const max=Math.max(0,u.n0-have);n=Math.min(n,max);
 const c=this.centroid(u);for(let i=0;i<n;i++){u.models.push({x:c.x+ (i%3)*0.1,y:c.y+0.7*(1+Math.floor(i/3)),r:u.r});}
 let g=0;while(!G.coherent(u)&&g++<20){const m=u.models[u.models.length-1];m.x=c.x+(g%4)*0.7-1;m.y=c.y+1.2+Math.floor(g/4)*0.7;}};
module.exports={};
