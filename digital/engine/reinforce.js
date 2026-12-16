'use strict';
// CALL FOR REINFORCEMENTS (Spearhead 7.0 / Core 24.2): "Once Per Turn, Your Movement Phase. Elegir unidad amiga REINFORCEMENTS destruida; colocar una unidad de reemplazo idéntica wholly en territorio propio, wholly a ≤6" del borde del campo y no en combate. Cada una solo puede reemplazarse una vez; los reemplazos no se reemplazan."
const {Game,makeUnit}=require('./game.js');const G=require('./geom.js');const P=Game.prototype;
const edgeD=m=>Math.min(m.x,m.y,30-m.x,22-m.y)-m.r;
P.reinfCandidates=function(p){return this.units.filter(u=>u.owner===p&&u.destroyed&&u.reinf&&!u.replaced&&!u.replacement);};
P.reinfSpot=function(p,u,n,ag){
 const alt=this.reinfAlt&&this.reinfAlt[p];const f=this.live(1-p);
 for(let i=0;i<4000;i++){
  const pt=ag.deployPoint?ag.deployPoint(this,u,i):{x:this.rng.next()*this.W,y:this.rng.next()*this.H};
  const ms=G.formation(n,u.r,pt.x,pt.y),t={models:ms};
  if(!ms.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=this.W-m.r&&m.y<=this.H-m.r))continue;
  if(f.some(e=>G.unitGap(t,e)<=3))continue; // no en combate (combat range 3")
  if(this.overlapAny(u,ms)||this.unstableHit(ms))continue;
  if(alt){const c=alt.from();if(!c||!ms.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=alt.r)))continue;}
  else{if(!ms.every(m=>this.cfg.territory(p)({x:m.x,y:m.y})))continue;if(!ms.every(m=>edgeD(m)<=6))continue;}
  return ms;}
 return null;};
P.initReinforce=function(){
 this.abilities=this.abilities||[[],[]];
 for(const p of [0,1])this.abilities[p].push({name:'Call for Reinforcements',phase:'movement',who:'own',oncePerTurn:true,can:()=>this.reinfCandidates(p).length>0,run:(ag)=>{
  const l=this.reinfCandidates(p);const old=ag.pickUnits?ag.pickUnits(this,p,l,1,'Call for Reinforcements')[0]:l[0];
  let n=old.n0;if(old.flags&&old.flags.talesOfHorror)n=Math.ceil(n/2);
  const ms=this.reinfSpot(p,old,n,ag);if(!ms)return;
  const nu=makeUnit(old.def,p,{replacement:true});nu.general=false;nu.n0=old.n0;nu.models=ms;this.units.push(nu);old.replaced=true;nu.isReplacement=true;
  this.say(`  J${p+1} pide refuerzos: ${old.name} (${n} modelos)`);this.emit('reinforced',{player:p,old,unit:nu});}});
};
