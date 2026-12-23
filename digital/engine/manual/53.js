'use strict';
// 53 Ogor Mawtribes — Mawseeker Mob (PDF oficial Warhammer Community). Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};g.cauldron=g.cauldron||[false,false];
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>G.gap(m,mm)<=r));
 const vis=(a,b)=>g.visible(a,b);
 const melee=cx=>!cx.w||cx.w.k==='melee';
 const full=()=>!!g.cauldron[owner];
 // Wot? No Meat!? — Passive: "Your general's Butcher's Cauldron starts the battle empty."
 g.cauldron[owner]=false;
 // From Out the Caverns / Frenzied Hunters — Setup: "Your Gorger Mawpack is not set up during the deployment phase. Instead, from the second battle round onwards, they can use the following ability: FRENZIED HUNTERS (Once Per Battle, Start of Battle Round) - Effect: Set up this unit within 1" of a battlefield edge and more than 6" from all enemy units."
 const gm=mine().find(u=>u.name==='Gorger Mawpack');if(gm)gm.reserve=true;
 const edgePt=(u,i)=>{const s=i%4,t=(i*7919%1000)/1000,off=(((i>>2)*13)%10+1)/10;const ms=G.formation(u.n0,u.shape||u.r,0,0);const mnx=Math.min(...ms.map(m=>m.x-m.r)),mxx=Math.max(...ms.map(m=>m.x+m.r)),mny=Math.min(...ms.map(m=>m.y-m.r)),mxy=Math.max(...ms.map(m=>m.y+m.r));
  return s===0?{x:t*g.W,y:off-mny}:s===1?{x:t*g.W,y:g.H-off-mxy}:s===2?{x:off-mnx,y:t*g.H}:{x:g.W-off-mxx,y:t*g.H};};
 g.on('startRound',(gg,{round})=>{if(!gm||!gm.reserve||gm.destroyed||round<2)return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Frenzied Hunters',{gm}))return;const foes=g.live(1-owner);
  for(let i=0;i<3000;i++){const p=ag.deployPoint?ag.deployPoint(g,gm,i):edgePt(gm,i);const ms=G.formation(gm.n0,gm.shape||gm.r,p.x,p.y);const tmp={models:ms};
   if(ms.every(m=>g.inBoard([m]))&&ms.some(m=>Math.min(m.x-G.ext(m)[0],m.y-G.ext(m)[1],g.W-m.x-G.ext(m)[0],g.H-m.y-G.ext(m)[1])<=1+1e-9)&&foes.every(e=>G.unitGap(tmp,e)>6)&&!g.overlapAny(gm,ms)){g.place(gm,p.x,p.y);gm.reserve=false;if(!g.units.includes(gm))g.units.push(gm);return;}}});
 // Chuck 'Em in the Pot — End of Any Turn, Declare: "You must use this ability if an enemy unit was destroyed this turn." Effect: "Your general's Butcher's Cauldron becomes full."
 let kill=-1;g.on('destroyed',(gg,{unit})=>{if(unit.owner!==owner)kill=tk();});
 A[owner].push({name:"Chuck 'Em in the Pot",phase:'end',who:'any',trait:true,can:()=>kill===tk()&&!!gen(),run(){g.cauldron[owner]=true;}});
 // Well-Stocked Larder — Start of First Battle Round, Effect: "Your general's Butcher's Cauldron becomes full."
 if(enh()==='Well-Stocked Larder')g.on('startRound',(gg,{round})=>{if(round===1&&gen())g.cauldron[owner]=true;});
 // Dish Testers — Any Combat Phase, Declare: "If your general's Butcher's Cauldron is full, pick a visible friendly unit wholly within 12" of them to be the target." Effect: "Add 1 to hit rolls for the target's combat attacks for the rest of the turn. Then, your general's Butcher's Cauldron becomes empty."
 if(pick()==='Dish Testers')A[owner].push({name:'Dish Testers',phase:'combat',who:'any',can:()=>!!gen()&&full()&&dt().length>0,run(ag){const l=dt();const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Dish Testers')[0]:l[0];g.addFx(t,{k:'hit',v:1,until:'turn',cond:melee});g.cauldron[owner]=false;}});
 function dt(){const x=gen();return x?g.live(owner).filter(u=>vis(x,u)&&wh(u,x,12)):[];}
 // Eager Procurers — Passive: "While your general's Butcher's Cauldron is empty, add 2" to the Move characteristic of friendly units while they are wholly within 12" of your general."
 if(pick()==='Eager Procurers')for(const u of mine())g.addFx(u,{k:'move',v:2,until:'battle',cond:()=>{const x=gen();return !!x&&!full()&&wh(u,x,12);}});
 // Generous Portions — End of Any Turn, Effect: "If your general's Butcher's Cauldron is full, Heal (1) each visible friendly unit wholly within 9" of your general."
 if(enh()==='Generous Portions')A[owner].push({name:'Generous Portions',phase:'end',who:'any',can:()=>!!gen()&&full(),run(){const x=gen();for(const u of g.live(owner))if(vis(x,u)&&wh(u,x,9)&&!g.fx(u,'noHeal',{}).has)g.heal(u,1);}});
 // Disgusting Eater — Once Per Battle, Reaction: "Opponent declared a Charge ability for a visible enemy unit within 12" of this unit." Effect: "Subtract D3 from the charge roll. If your general's Butcher's Cauldron is full, you can subtract 3 from the charge roll instead, but if you do so, their Butcher's Cauldron becomes empty after that Charge ability has been resolved."
 if(enh()==='Disgusting Eater'){let used=false;g.on('beforeMove',(gg,ev)=>{const u=ev.unit,x=gen();if(ev.kind!=='charge'||u.owner===owner||used||!x||!vis(x,u)||G.unitGap(x,u)>12)return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Disgusting Eater',{u}))return;used=true;let n=g.rng.d3();if(full()&&(!ag.decide||ag.decide(g,'Disgusting Eater: restar 3 (vaciar el caldero)',{u}))){n=3;g.cauldron[owner]=false;}g.addFx(u,{k:'charge',v:-n,until:'turn'});});}
 // Hunger Pangs — Once Per Battle, Enemy Movement Phase, Effect: "Each friendly unit that is not in combat can move up to D3". Friendly units that are not in combat and are wholly within 9" of your general while their Butcher's Cauldron is empty can move up to D6" instead. They cannot end those moves in combat."
 if(enh()==='Hunger Pangs')A[owner].push({name:'Hunger Pangs',phase:'movement',who:'enemy',oncePerBattle:true,can:()=>g.live(owner).some(u=>!g.inCombat(u)),run(ag){const x=gen();const cand=g.live(owner).filter(t=>!g.inCombat(t));const bigSet=new Set(cand.filter(t=>!!x&&!full()&&wh(t,x,9)));for(const u of cand){const big=bigSet.has(u);const d=big?g.rng.d6():g.rng.d3();const dest=ag.moveDest?ag.moveDest(g,u,d):g.centroid(u);g.translate(u,dest,d,'noCombatEnd');}}});
 // Rust-Maw — Your Hero Phase, Declare: "Pick a visible enemy unit within 12" of this unit to be the target. Then, make a casting roll of 2D6." Effect: "On a 6+, until the start of your next turn, subtract 1 from the Rend characteristic of the target's melee weapons."
 // Butcher's Cauldron — Reaction: "You declared the 'Rust-maw' ability." Effect: "If this unit's Butcher's Cauldron is full, roll a D3. On a 1, this unit's Butcher's Cauldron becomes empty. On a 2+, you can add 2 to the casting roll."
 // Conduits of Gut Magic — Any Hero Phase, Effect: "The next time the 'Rust-maw' ability is used by your general, measure the range and visibility of that ability from this unit instead of your general."
 let conduit=null,bonus2=false;
 g.on('castBonus',(gg,{owner:o,unit,bonus})=>{if(o===owner&&bonus2&&unit===gen())bonus.v+=2;});
 g.unitAbilities['Gutseers:Conduits of Gut Magic']={phase:'hero',who:'any',can:u=>!!gen()&&!conduit,run(ag,u){conduit=u;}};
 g.unitAbilities['Butcher:Rust-Maw']={phase:'hero',can:u=>{const src=(conduit&&!conduit.destroyed&&!conduit.reserve)?conduit:u;return g.live(1-owner).some(e=>vis(src,e)&&G.unitGap(src,e)<=12);},run(ag,u){const src=(conduit&&!conduit.destroyed&&!conduit.reserve)?conduit:u;conduit=null;const l=g.live(1-owner).filter(e=>vis(src,e)&&G.unitGap(src,e)<=12);if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Rust-Maw'):l[0];
  bonus2=false;if(full()){const r=g.rng.d3();if(r===1)g.cauldron[owner]=false;else bonus2=true;}
  const r=g.cast(owner,u);bonus2=false;if(r>=6)g.addFx(t,{k:'rend',v:-1,until:'nextturn',cond:cx=>!cx.w||cx.w.k==='melee'});}};
 // A Taste For the Arcane — Passive: "This unit's melee weapons have Crit (2 Hits) while it is in combat with an enemy Wizard or Priest."
 for(const u of mine().filter(x=>x.name==='Cleavers'))g.addFx(u,{k:'crit2',flag:true,until:'battle',cond:cx=>(!cx.w||cx.w.k==='melee')&&g.enemiesInCombat(u).some(e=>e.kw.includes('WIZARD')||e.kw.includes('PRIEST'))});
 // Bestial Hunger — Passive: "In your charge phase, if this unit is not in combat and there are any enemy units within 12" of it, this unit must use the 'Charge' ability, and if the charge roll would allow it to end the move within ½" of a visible enemy unit, it must do so."
 for(const u of mine().filter(x=>x.name==='Gorger Mawpack'))g.addFx(u,{k:'mustCharge',flag:true,until:'battle',cond:()=>g.active===owner&&!g.inCombat(u)&&g.live(1-owner).some(e=>G.unitGap(u,e)<=12)});
};
