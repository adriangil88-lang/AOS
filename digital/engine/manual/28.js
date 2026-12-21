'use strict';
// 28 Ogor Mawtribes — Tyrant's Bellow. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner),foes=()=>g.units.filter(u=>u.owner!==owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 // On the Mawpath — Setup / Your Movement Phase: "Your Ironblaster, Mournfang Pack and 1 unit of Ogor Gluttons are not set up during the deployment phase. Instead, from the third battle round onwards, they can use the following ability: BELLOWING ARRIVAL - Your Movement Phase. Effect: Set up this unit anywhere on the battlefield, within 1" of a battlefield edge and more than 6" from all enemy units."
 const res=[mine().find(u=>u.name==='Ironblaster'),mine().find(u=>u.name==='Mournfang Pack'),mine().find(u=>u.name==='Ogor Gluttons')].filter(Boolean);for(const u of res)u.reserve=true;
 A[owner].push({name:'Bellowing Arrival',phase:'movement',who:'own',trait:true,can:()=>g.round>=3&&res.some(u=>u.reserve&&!u.destroyed),run(ag){for(const u of res.filter(x=>x.reserve&&!x.destroyed)){const f=g.live(1-owner);
  for(let i=0;i<2000;i++){let p=ag.deployPoint?ag.deployPoint(g,u,i):null;if(!p){const e=Math.floor(g.rng.next()*4),t=g.rng.next();const o=u.r+g.rng.next()*4;p=e===0?{x:o,y:t*g.H}:e===1?{x:g.W-o,y:t*g.H}:e===2?{x:t*g.W,y:o}:{x:t*g.W,y:g.H-o};}
   const ms=G.formation(u.n0,u.r,p.x,p.y),tmp={models:ms};
   if(ms.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=g.W-m.r&&m.y<=g.H-m.r)&&ms.some(m=>Math.min(m.x,m.y,g.W-m.x,g.H-m.y)-m.r<=1)&&f.every(e=>G.unitGap(tmp,e)>6)&&!g.overlapAny(u,ms)){g.place(u,p.x,p.y);u.reserve=false;if(!g.units.includes(u))g.units.push(u);break;}}}}});
 // Pulverising Girth — Once Per Phase, Any Charge Phase, Declare: "Pick any number of friendly units that charged this phase." Effect: "For each of those units, pick an enemy unit in combat with it and roll a dice. On 4+, inflict 1 mortal damage on that enemy unit."
 if(pick()==='Pulverising Girth')A[owner].push({name:'Pulverising Girth',phase:'charge',who:'any',oncePerPhase:true,can:()=>pg().length>0,run(ag){let l=pg();if(ag.pickUnits)l=ag.pickUnits(g,owner,l,l.length,'Pulverising Girth');for(const u of l){const e=g.enemiesInCombat(u);if(!e.length)continue;const t=ag.pickTarget?ag.pickTarget(g,u,e,'Pulverising Girth'):e[0];if(g.rng.d6()>=4)g.mortal(t,1,u);}}});
 function pg(){return g.live(owner).filter(u=>u.chargedTurn===tk()&&g.enemiesInCombat(u).length>0);}
 // Bred for Toughness — Passive: "Add 1 to the Health characteristic of your Ironblaster and your Mournfang Pack unit."
 if(pick()==='Bred for Toughness')for(const u of mine().filter(x=>x.name==='Ironblaster'||x.name==='Mournfang Pack'))u.hp+=1;
 // Longstrider — Passive: "Your general has a Move characteristic of 8" instead of 6"."
 if(enh()==='Longstrider'&&gen())gen().mv=8;
 // Flask of Stonehorn Blood — Once Per Battle, Reaction: Opponent declared an ATTACK ability and targeted your general. Effect: "Your general has WARD (3+) this phase."
 if(enh()==='Flask of Stonehorn Blood'){let used=false;g.on('attackDeclared',(gg,{att,tgt})=>{if(used||tgt!==gen()||att.owner===owner)return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Flask of Stonehorn Blood',{att}))return;used=true;g.addFx(tgt,{k:'ward',v:3,until:'phase'});});}
 // Booming Roar — Any Combat Phase: "Roll a dice. On a 4+, subtract 1 from hit rolls for attacks made by enemy units this phase while they are within 9" of your general."
 if(enh()==='Booming Roar')A[owner].push({name:'Booming Roar',phase:'combat',who:'any',can:()=>!!gen(),run(){if(g.rng.d6()>=4)for(const e of foes())g.addFx(e,{k:'hit',v:-1,until:'phase',cond:()=>gen()&&!gen().destroyed&&G.unitGap(e,gen())<=9});}});
 // Blubbergrub — Once Per Battle, Any Movement Phase, Declare: "Pick either your Ironblaster or your Mournfang Pack unit if it is within your general's combat range." Effect: "Heal (D6) that unit."
 if(enh()==='Blubbergrub')A[owner].push({name:'Blubbergrub',phase:'movement',who:'any',oncePerBattle:true,can:()=>bg().length>0,run(ag){const l=bg();const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Blubbergrub')[0]:l[0];if(!g.fx(t,'noHeal',{}).has)g.heal(t,g.rng.d6());}});
 function bg(){const x=gen();return x?g.live(owner).filter(u=>(u.name==='Ironblaster'||u.name==='Mournfang Pack')&&G.within(x,u,3)):[];}
 // Bully of the First Degree — Your Hero Phase, Declare: "Pick a friendly unit wholly within 12" of this unit to be the target. You cannot pick this unit." Effect: "Add 3 to the control score of the target until the start of your next turn."
 g.unitAbilities['Tyrant:Bully of the First Degree']={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>t!==u&&wh(t,u,12));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Bully of the First Degree')[0]:l[0];g.addFx(t,{k:'ctl',v:3,until:'nextturn'});}};
 // Rhinox Charge — Passive: "The Damage characteristic of this unit's Rhinox's Sharp Horns is 3 if it charged in the same turn."
 for(const u of mine().filter(x=>x.name==='Ironblaster'))g.addFx(u,{k:'dmgSet',set:3,comp:true,until:'battle',cond:(cx)=>cx.w&&/Rhinox/.test(cx.w.n)&&u.chargedTurn===tk()});
 // Firing from the Belly — Passive: "Add 1 to hit rolls for this unit's shooting attacks if it has not used a MOVE ability this turn."
 for(const u of mine().filter(x=>x.name==='Leadbelchers'))g.addFx(u,{k:'hit',v:1,until:'battle',cond:(cx)=>cx.mode==='ranged'&&u.movedTurn!==tk()});
 // Driven by Hunger — Passive: "Add 1 to charge rolls for this unit."
 for(const u of mine().filter(x=>x.name==='Ogor Gluttons'))g.addFx(u,{k:'charge',v:1,until:'battle'});
 // Linebreakers — Passive: "Subtract 1 from wound rolls for shooting attacks that target this unit."
 for(const u of mine().filter(x=>x.name==='Mournfang Pack'))g.addFx(u,{k:'wound_against',v:-1,until:'battle',cond:(cx)=>cx.mode==='ranged'});
};
