'use strict';
// Texto literal — Scions of the Storm (Setup): «Yndrasta and your Annihilators unit are not set up during the deployment phase. Instead, from the third battle round onwards, they can use the following ability: LIGHTNING-STRIKE ARRIVAL (Your Movement Phase, CORE) - Effect: Set up this unit anywhere on the battlefield more than 6" from all enemy units.»
// 44 Stormcast Eternals — Yndrasta's Wrath. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 const touching=(u,o)=>u.models.some(m=>require('../geom.js').objDist(o,m.x,m.y)-m.r<=0); // geometría real del objetivo (círculo o rectángulo)
 const inB=ms=>ms.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=g.W-m.r&&m.y<=g.H-m.r);
 // Scions of the Storm — Setup: "Yndrasta and your Annihilators unit are not set up during the deployment phase. Instead, from the third battle round onwards, they can use the following ability:"
 g.on('startRound',()=>{if(g.round!==1)return;for(const u of mine())if(/^Yndrasta/.test(u.name)||u.name==='Annihilators'){u.reserve=true;u.arrival=true;}});
 // LIGHTNING-STRIKE ARRIVAL (Your Movement Phase, CORE) — Effect: "Set up this unit anywhere on the battlefield more than 6" from all enemy units."
 A[owner].push({name:'Lightning-Strike Arrival',phase:'movement',who:'own',trait:true,can:()=>g.round>=3&&mine().some(u=>u.arrival&&u.reserve&&!u.destroyed),run(ag){const l=mine().filter(u=>u.arrival&&u.reserve&&!u.destroyed);const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Lightning-Strike Arrival')[0]:l[0];const f=g.live(1-owner);
  for(let i=0;i<3000;i++){const p=ag.deployPoint?ag.deployPoint(g,u,i):{x:g.rng.next()*g.W,y:g.rng.next()*g.H};const ms=G.formation(u.n0,u.r,p.x,p.y),t={models:ms};if(inB(ms)&&f.every(e=>G.unitGap(t,e)>6)&&!g.overlapAny(u,ms)){g.place(u,p.x,p.y);u.arrival=false;if(!g.units.includes(u))g.units.push(u);return;}}}});
 // Drive Them Back — End of Any Turn, Declare: "Pick any number of friendly units that are both contesting an objective and in combat." Effect: "Each of those units can make a pile-in move. For each unit that did so, pick an enemy unit within 1" of it and roll a dice. On a 4+ inflict 1 mortal damage on that enemy unit."
 if(pick()==='Drive Them Back')g.on('endTurn',()=>{const l=g.live(owner).filter(u=>g.inCombat(u)&&g.objectives.some(o=>touching(u,o)));if(!l.length)return;const ag=g.agents[owner];for(const u of l){if(u.destroyed||ag.decide&&!ag.decide(g,'Drive Them Back',{u}))continue;g.pileIn(u);const es=g.live(1-owner).filter(e=>G.unitGap(u,e)<=1);if(!es.length)continue;const e=ag.pickTarget?ag.pickTarget(g,u,es,'Drive Them Back'):es[0];if(g.rng.d6()>=4)g.mortal(e,1,u);}});
 // Defend to the Last — Passive: "Friendly units have WARD (6+) while they are contesting an objective you control."
 if(pick()==='Defend to the Last')for(const u of mine())g.addFx(u,{k:'ward',v:6,until:'battle',cond:()=>g.objectives.some(o=>o.ctrl===owner&&touching(u,o))});
 // The Prime Huntress — Passive: "The Damage characteristic of Thengavar is 2D6 for attacks that target a MONSTER."
 if(enh()==='The Prime Huntress'&&gen())g.addFx(gen(),{k:'dmgSet',set:'2D6',until:'battle',cond:(cx)=>cx.w&&/Thengavar/.test(cx.w.n)&&cx.tgt&&cx.tgt.kw.includes('MONSTER')});
 // Strike with the Tempest's Rage — Your Movement Phase, Effect: "Your general has STRIKE-FIRST if they charged in the same turn."
 if(enh()==="Strike with the Tempest's Rage"&&gen()){const x=gen();g.addFx(x,{k:'sfirst',flag:true,until:'battle',cond:()=>x.chargedTurn===tk()});}
 // Dazzling Radiance — Once Per Battle, Your Movement Phase, Declare: "Pick your general to use this ability if they were set up this phase." Effect: "You can return 1 slain model to each friendly unit wholly within 12" of your general."
 if(enh()==='Dazzling Radiance')A[owner].push({name:'Dazzling Radiance',phase:'movement',who:'own',oncePerBattle:true,can:()=>!!gen()&&gen().placedTurn===tk(),run(ag){const x=gen();for(const u of g.live(owner))if(wh(u,x,12)&&u.models.length<u.n0)g.returnModels(u,1);}});
 // Hawk of the Celestial Skies — Once Per Battle, Any Combat Phase, Effect: "Until the end of the phase, add 1 to hit rolls for attacks made by friendly units while they are wholly within 12" of your general."
 if(enh()==='Hawk of the Celestial Skies')A[owner].push({name:'Hawk of the Celestial Skies',phase:'combat',who:'any',oncePerBattle:true,can:()=>!!gen(),run(ag){for(const u of mine())g.addFx(u,{k:'hit',v:1,until:'phase',cond:()=>gen()&&wh(u,gen(),12)});}});
 // Champion of Sigmar — Once Per Battle, Any Combat Phase, Effect: "This unit has WARD (5+) this phase."
 g.unitAbilities['Yndrasta, The Celestial Spear:Champion of Sigmar']={phase:'combat',who:'any',oncePerBattle:true,run(ag,u){g.addFx(u,{k:'ward',v:5,until:'phase'});}};
 // Lightning Strikes — Passive: "Add 1 to the Damage characteristic of this unit's Celestial Greatsword for attacks that target an enemy unit that has 5 or more models."
 for(const u of mine())if(u.name==='Vanquishers')g.addFx(u,{k:'dmg',v:1,until:'battle',cond:(cx)=>cx.w&&/Celestial Greatsword/.test(cx.w.n)&&cx.tgt&&cx.tgt.models.length>=5});
 // Banner of the Reforged — Your Hero Phase, Declare: "Pick a friendly unit wholly within 12" of this unit to be the target." Effect: "Heal (D3) the target. In addition, add 3 to that unit's control score until the start of your next turn."
 g.unitAbilities['Knight-Vexillor:Banner of the Reforged']={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>wh(t,u,12));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Banner of the Reforged')[0]:l[0];if(!g.fx(t,'noHeal',{}).has)g.heal(t,g.rng.d3());g.addFx(t,{k:'ctl',v:3,until:'nextturn'});}};
 // Force of a Falling Star — Any Charge Phase, Declare: "If this unit charged this phase and the unmodified charge roll was 8+, pick an enemy unit within 1" of it to be the target." Effect: "The target has STRIKE-LAST this turn."
 const raws={};g.on('chargeRoll',(gg,{unit,raw})=>{if(unit.owner===owner)raws[unit.id||unit.name]={raw,t:tk()};});
 g.unitAbilities['Annihilators:Force of a Falling Star']={phase:'charge',who:'any',run(ag,u){const r=raws[u.id||u.name];if(!r||r.t!==tk()||r.raw<8||u.chargedTurn!==tk())return;const es=g.live(1-owner).filter(e=>G.unitGap(u,e)<=1);if(!es.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,es,'Force of a Falling Star'):es[0];g.addFx(t,{k:'slast',flag:true,until:'turn'});}};
 // Azyr Unleashed — Any Charge Phase, Declare: "If this unit charged this phase, pick an enemy unit within 1" of it to be the target and roll a dice." Effect: "On a 2+, inflict D3 mortal damage on the target."
 g.unitAbilities['Stormstrike Chariot:Azyr Unleashed']={phase:'charge',who:'any',run(ag,u){if(u.chargedTurn!==tk())return;const es=g.live(1-owner).filter(e=>G.unitGap(u,e)<=1);if(!es.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,es,'Azyr Unleashed'):es[0];if(g.rng.d6()>=2)g.mortal(t,g.rng.d3(),u);}};
};
