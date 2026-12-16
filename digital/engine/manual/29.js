'use strict';
// 29 Orruk Warclans — Ironjawz Bigmob. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner),foes=()=>g.units.filter(u=>u.owner!==owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 let ruckusUsed=false;
 // Mighty Destroyers — Once Per Turn (Army), Any Hero Phase, Declare: "Pick a friendly unit that was not set up this turn to be the target." Effect: "The target can move up to 3". It can move into combat. If it was in combat at the start of the move, it must end that move in combat."
 // A Proper Ruckus — Once Per Battle, Reaction: You declared the 'Mighty Destroyers' ability. Effect: "All friendly units on the battlefield that were not set up this turn are the targets of that ability instead."
 const md=(ag,u)=>{if(u.destroyed)return;const inC=g.inCombat(u);const c=g.centroid(u);let d=ag.moveDest?ag.moveDest(g,u,3,'Mighty Destroyers'):null;if(!d){const e=g.live(1-owner).sort((a,b)=>G.unitGap(u,a)-G.unitGap(u,b))[0];if(!e)return;const q=g.centroid(e);d=q;}
  const from=u.models.map(m=>({x:m.x,y:m.y,r:m.r}));const dist=g.translate(u,d,3,inC?'mustCombat':'free');if(dist>0)g.emit('moved',{unit:u,from,kind:'mighty'});};
 A[owner].push({name:'Mighty Destroyers',phase:'hero',who:'any',trait:true,oncePerTurnArmy:true,can:()=>g.live(owner).some(u=>u.placedTurn!==tk()),run(ag){let l=g.live(owner).filter(u=>u.placedTurn!==tk());
  if(pick()==='A Proper Ruckus'&&!ruckusUsed&&(!ag.decide||ag.decide(g,'A Proper Ruckus',{l}))){ruckusUsed=true;const order=ag.moveOrder?l:l;for(const u of order)md(ag,u);return;}
  const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Mighty Destroyers')[0]:l[0];md(ag,u);}});
 // 'Ere We Go! — Setup / Your Movement Phase: "Your Brutes are not set up during the deployment phase. Instead, from the third battle round onwards, they can use the following ability: 'ERE WE GO! - Your Movement Phase. Effect: Set up this unit anywhere on the battlefield more than 6" from all enemy units."
 const br=mine().filter(u=>u.name==='Brutes');for(const u of br)u.reserve=true;
 A[owner].push({name:"'Ere We Go!",phase:'movement',who:'own',trait:true,can:()=>g.round>=3&&br.some(u=>u.reserve&&!u.destroyed),run(ag){for(const u of br.filter(x=>x.reserve&&!x.destroyed)){const f=g.live(1-owner);for(let i=0;i<900;i++){const p=ag.deployPoint?ag.deployPoint(g,u,i):{x:1+(i*37)%28,y:1+((i*53)%20)};const ms=G.formation(u.n0,u.r,p.x,p.y),tmp={models:ms};if(ms.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=g.W-m.r&&m.y<=g.H-m.r)&&f.every(e=>G.unitGap(tmp,e)>6)&&!g.overlapAny(u,ms)){g.place(u,p.x,p.y);u.reserve=false;if(!g.units.includes(u))g.units.push(u);break;}}}}});
 // Natural Disaster — Passive: "If you make an unmodified charge roll of 8+ for a friendly unit, add 1 to the Attacks characteristic of that unit's melee weapons for the rest of the turn."
 if(pick()==='Natural Disaster')g.on('chargeRoll',(gg,{unit,raw})=>{if(unit.owner===owner&&raw>=8)g.addFx(unit,{k:'atk',v:1,until:'turn',cond:(cx)=>cx.w&&cx.w.k==='melee'});});
 // Amberbone Whetstone — Passive: "The Rend characteristic of your general's melee weapons is 2."
 if(enh()==='Amberbone Whetstone'&&gen())g.addFx(gen(),{k:'rendSet',set:2,until:'battle',cond:(cx)=>cx.w&&cx.w.k==='melee'});
 // Trophy Skulls — Passive: "Your general's Control characteristic is 5."
 if(enh()==='Trophy Skulls'&&gen())gen().ctl=5;
 // Armour of Gork — Passive: "Your general has WARD (6+)."
 if(enh()==='Armour of Gork'&&gen())g.addFx(gen(),{k:'ward',v:6,until:'battle'});
 // Mega Bossy — Passive: "If this unit charged this turn, for the rest of the turn, add 1 to charge rolls for friendly units while they are wholly within 12" of this unit."
 if(enh()==='Mega Bossy')for(const u of mine())g.addFx(u,{k:'charge',v:1,until:'battle',cond:()=>gen()&&!gen().destroyed&&gen().chargedTurn===tk()&&wh(u,gen(),12)});
 // Get Stuck In, Ladz! — Your Hero Phase, Declare: "Pick a friendly unit wholly within 12" of this unit to be the target." Effect: "Roll a dice. On a 2+, add 1 to the Attacks characteristic of the target's melee weapons until the start of your next turn."
 g.unitAbilities['Megaboss:Get Stuck In, Ladz!']={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>wh(t,u,12));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Get Stuck In, Ladz!')[0]:l[0];if(g.rng.d6()>=2)g.addFx(t,{k:'atk',v:1,until:'nextturn',cond:(cx)=>cx.w&&cx.w.k==='melee'});}};
 // Shield Bash — Any Combat Phase, Declare: "Pick an enemy unit within 1" of this unit to be the target." Effect: "Make a shield bash roll of D6 for each model in this unit that is within 3" of the target. For each 6, inflict 1 mortal damage on the target."
 g.unitAbilities['Ardboyz:Shield Bash']={phase:'combat',who:'any',run(ag,u){const l=g.live(1-owner).filter(t=>G.unitGap(u,t)<=1);if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Shield Bash'):l[0];let k=0;for(const m of u.models)if(t.models.some(tm=>Math.max(0,Math.hypot(m.x-tm.x,m.y-tm.y)-m.r-tm.r)<=3)&&g.rng.d6()===6)k++;if(k)g.mortal(t,k,u);}};
 // Unleashed Rage — Passive: "This unit has STRIKE-FIRST if it charged in the same turn."
 for(const u of mine().filter(x=>x.name==='Brute Ragerz'))g.addFx(u,{k:'sfirst',flag:true,until:'battle',cond:()=>u.chargedTurn===tk()});
 // You Messin'? — Passive: "Enemy units with a Health characteristic of 1 or 2 cannot contest objectives while they are in combat with this unit."
 const ym=(e)=>{for(const b of mine().filter(x=>x.name==='Brutes'))g.addFx(e,{k:'noContest',flag:true,until:'battle',cond:()=>e.hp<=2&&!b.destroyed&&g.enemiesInCombat(b).includes(e)});};for(const e of foes())ym(e);g.on('reinforced',(gg,{unit})=>{if(unit.owner!==owner)ym(unit);});
};
