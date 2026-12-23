'use strict';
// 55 Hedonites of Slaanesh — Epicurean Revellers (PDF oficial Warhammer Community). Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};g.fightReactions=g.fightReactions||[];
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>G.gap(m,mm)<=r));
 const vis=(a,b)=>g.visible(a,b);
 const melee=cx=>!cx.w||cx.w.k==='melee';
 // Thricefold Court — Passive: "Each model in this unit is treated as an individual unit when determining the effect of the 'Favour Most Fickle' battle trait."
 // Favour Most Fickle — Passive: "The following effects apply based on the number of friendly units on the battlefield. These effects are not cumulative: • 5 or more units: Add 2 to the Control characteristic of friendly units. • 4 units: Add 1 to hit rolls and wound rolls for friendly units' combat attacks, including attacks made with Companion weapons. • 3 units: Add 1 to run rolls and charge rolls for friendly units. • 2 units: Friendly units have Ward (5+). • 1 unit: Add 2 to the Attacks characteristic of friendly units' melee weapons, including Companion weapons."
 const count=()=>g.live(owner).reduce((n,u)=>n+(u.name==='Thricefold Discord'?u.models.length:1),0);
 for(const u of mine()){
  g.addFx(u,{k:'ctl',v:2,until:'battle',cond:()=>count()>=5});
  g.addFx(u,{k:'hit',v:1,comp:true,until:'battle',cond:cx=>melee(cx)&&count()===4});g.addFx(u,{k:'wound',v:1,comp:true,until:'battle',cond:cx=>melee(cx)&&count()===4});
  g.addFx(u,{k:'run',v:1,until:'battle',cond:()=>count()===3});g.addFx(u,{k:'charge',v:1,until:'battle',cond:()=>count()===3});
  g.addFx(u,{k:'ward',v:5,until:'battle',cond:()=>count()===2});
  g.addFx(u,{k:'atk',v:2,comp:true,until:'battle',cond:cx=>melee(cx)&&count()===1});}
 // Daemonic Onslaught — Once Per Battle, Deployment Phase, Declare: "Pick a friendly Seekers or Fiends unit wholly within 12" of your general to be the target." Effect: "The target can use the 'Normal Move' ability as if it were your movement phase."
 if(pick()==='Daemonic Onslaught')g.on('startRound',(gg,{round})=>{if(round!==1||!gen())return;const l=g.live(owner).filter(u=>(u.name==='Seekers'||u.name==='Fiends')&&wh(u,gen(),12));if(!l.length)return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Daemonic Onslaught',{l}))return;const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Daemonic Onslaught')[0]:l[0];const a=ag.moveOrder?ag.moveOrder(g,u):{kind:'normal',dest:g.centroid(u)};g.doMove(u,'normal',a.dest);});
 // Bringers of Degradation — Passive: "When players are alternating picking units to use a Fight ability, when it is your turn to pick a unit, you can pick 2 friendly Daemonettes units instead of 1 unit. Resolve the second Fight ability immediately after the first."
 if(pick()==='Bringers of Degradation')g.fightReactions.push((u,pickP)=>{if(u.owner!==owner||pickP!==owner||u.name!=='Daemonettes')return null;const l=g.live(owner).filter(x=>x!==u&&x.name==='Daemonettes'&&g.canFight(x));if(!l.length)return null;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Bringers of Degradation',{l}))return null;return ag.pickUnits?ag.pickUnits(g,owner,l,1,'Bringers of Degradation')[0]:l[0];});
 // High Courtiers — Passive: "While your general is wholly within the combat range of a friendly Daemonettes unit, both units have Ward (5+)."
 if(enh()==='High Courtiers'){const near=()=>{const x=gen();return x?g.live(owner).filter(u=>u.name==='Daemonettes'&&wh(x,u,3)):[];};
  for(const u of mine()){if(u.general)g.addFx(u,{k:'ward',v:5,until:'battle',cond:()=>near().length>0});if(u.name==='Daemonettes')g.addFx(u,{k:'ward',v:5,until:'battle',cond:()=>near().includes(u)});}}
 // Irresistible Soul-Musk — Once Per Battle, Your Movement Phase, Declare: "Pick a visible friendly Seekers or Fiends unit wholly within 12" of your general to be the target." Effect: "Remove the target from the battlefield and set it up again on the battlefield more than 6" from all enemy units."
 if(enh()==='Irresistible Soul-Musk')A[owner].push({name:'Irresistible Soul-Musk',phase:'movement',who:'own',oncePerBattle:true,can:()=>!!gen()&&ism().length>0,run(ag){const l=ism();const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Irresistible Soul-Musk')[0]:l[0];const foes=g.live(1-owner);
  for(let i=0;i<2000;i++){const p=ag.deployPoint?ag.deployPoint(g,u,i):{x:1+g.rng.next()*(g.W-2),y:1+g.rng.next()*(g.H-2)};const ms=G.formation(u.models.length,u.shape||u.r,p.x,p.y);const tmp={models:ms};if(ms.every(m=>g.inBoard([m]))&&foes.every(e=>G.unitGap(tmp,e)>6)&&!g.overlapAny(u,ms)){u.models.forEach((m,k)=>{if(ms[k]){m.x=ms[k].x;m.y=ms[k].y;}});u.placedTurn=tk();return;}}}});
 function ism(){const x=gen();return x?g.live(owner).filter(u=>(u.name==='Seekers'||u.name==='Fiends')&&vis(x,u)&&wh(u,x,12)):[];}
 // Twisted Grace — Passive: "When your general makes a pile-in move, if they charged in the same turn, add D6" to the distance they can move."
 if(enh()==='Twisted Grace'&&gen())g.addFx(gen(),{k:'pileExtra',v:()=>gen().chargedTurn===tk()?g.rng.d6():0,until:'battle'});
 // Excess of Violence — Once Per Battle, Any Combat Phase, Declare: "Pick a visible friendly unit wholly within 12" of your general to be the target." Effect: "The target's melee weapons, including Companion weapons, have Crit (2 Hits) until the start of your next turn."
 if(enh()==='Excess of Violence')A[owner].push({name:'Excess of Violence',phase:'combat',who:'any',oncePerBattle:true,can:()=>!!gen()&&ev().length>0,run(ag){const l=ev();const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Excess of Violence')[0]:l[0];g.addFx(t,{k:'crit2',flag:true,comp:true,until:'nextturn',cond:melee});}});
 function ev(){const x=gen();return x?g.live(owner).filter(u=>vis(x,u)&&wh(u,x,12)):[];}
 // Dispensers of Favour — Your Hero Phase, Declare: "Pick up to X different friendly units wholly within 12" of this unit to be the targets, where X is the number of models in this unit. Then, make a casting roll of 2D6." Effect: "On a 6+, apply the relevant effect to each target: • Daemonettes: The target's weapons have Anti-charge (+1 Rend) until the start of your next turn. • Seekers: Add 2" to the target's Move characteristic until the start of your next turn. • Fiends: Add 1 to hit rolls for the target's combat attacks until the start of your next turn."
 g.unitAbilities['Thricefold Discord:Dispensers of Favour']={phase:'hero',can:u=>g.live(owner).some(t=>t!==u&&wh(t,u,12)),run(ag,u){const l=g.live(owner).filter(t=>t!==u&&wh(t,u,12));const ts=ag.pickUnits?ag.pickUnits(g,owner,l,Math.min(u.models.length,l.length),'Dispensers of Favour'):l.slice(0,u.models.length);if(g.cast(owner,u)<6)return;
  for(const t of ts.slice(0,u.models.length)){if(t.name==='Daemonettes')g.addFx(t,{k:'rend',v:1,until:'nextturn',cond:cx=>!!cx.tgt&&cx.tgt.chargedTurn===tk()});else if(t.name==='Seekers')g.addFx(t,{k:'move',v:2,until:'nextturn'});else if(t.name==='Fiends')g.addFx(t,{k:'hit',v:1,until:'nextturn',cond:melee});}}};
 // Soporific Musk — Any Charge Phase, Declare: "If this unit is not in combat, pick a visible enemy unit within 9" of it to be the target. If this unit is in combat, pick an enemy unit in combat with it to be the target." Effect: "Roll a dice. On a 4+, the target has Strike-last for the rest of the turn."
 g.unitAbilities['Fiends:Soporific Musk']={phase:'charge',who:'any',can:u=>g.inCombat(u)?g.enemiesInCombat(u).length>0:g.live(1-owner).some(e=>vis(u,e)&&G.unitGap(u,e)<=9),run(ag,u){const l=g.inCombat(u)?g.enemiesInCombat(u):g.live(1-owner).filter(e=>vis(u,e)&&G.unitGap(u,e)<=9);const t=ag.pickTarget?ag.pickTarget(g,u,l,'Soporific Musk'):l[0];if(g.rng.d6()>=4)g.addFx(t,{k:'slast',flag:true,until:'turn'});}};
 // Lithe and Swift — Passive: "Add 1 to the Attacks characteristic of this unit's Piercing Claws if it charged in the same turn."
 for(const u of mine().filter(x=>x.name==='Daemonettes'))g.addFx(u,{k:'atk',v:1,until:'battle',cond:cx=>!!cx.w&&cx.w.n==='Piercing Claws'&&u.chargedTurn===tk()});
 // Quicksilver Speed — Passive: "When making run rolls for this unit, if you roll a 1-3, you can use a value of 4 instead."
 for(const u of mine().filter(x=>x.name==='Seekers'))g.addFx(u,{k:'runFloor',flag:true,until:'battle'});
};
