'use strict';
// 21 Lumineth Realm-lords — Glittering Phalanx. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};g.facet=g.facet||[null,null];
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 const mv=(u)=>typeof u.mv==='number'?u.mv:(u.mv&&u.mv.add!==undefined?u.mv.add+3:0);
 // Facets of War — Once Per Battle Round, Start of Battle Round: "You must use this ability at the start of the battle round. Pick 1 FACET OF WAR ability. That FACET OF WAR ability can be used this battle round but the other two cannot." (Shining Company / Power of Hysh / Lightning Reactions)
 const FACETS=['Shining Company','Power of Hysh','Lightning Reactions'];
 g.on('startRound',(gg,{round})=>{const ag=g.agents[owner];g.facet[owner]=ag.choose?ag.choose(g,'Facets of War',FACETS,{round}):FACETS[round%3];g.say(`  J${owner+1} Faceta de guerra: ${g.facet[owner]}`);});
 const is=(f)=>g.facet[owner]===f;
 // Shining Company — Passive: "Subtract 1 from hit rolls for attacks that target friendly units."
 for(const u of mine())g.addFx(u,{k:'hit_against',v:-1,until:'battle',cond:()=>is('Shining Company')});
 // Power of Hysh — Once Per Turn (Army), Your Hero Phase, Declare: "Pick a friendly unit." Effect: "Roll a dice. On a 2+, until the start of your next turn, attacks made by that unit score critical hits on unmodified hit rolls of 5+."
 A[owner].push({name:'Power of Hysh',phase:'hero',who:'own',oncePerTurn:true,trait:true,can:()=>is('Power of Hysh')&&g.live(owner).length>0,run(ag){const l=g.live(owner);const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Power of Hysh')[0]:l[0];if(g.rng.d6()>=2)g.addFx(u,{k:'crit5',flag:true,until:'nextturn'});}});
 // Lightning Reactions — Passive: "When players are alternating picking units to use a FIGHT ability, when it is your turn to pick a unit, you can pick 2 units instead of 1. Resolve the second FIGHT ability immediately after the first."
 g.fightDouble=g.fightDouble||[null,null];g.fightDouble[owner]=()=>is('Lightning Reactions');
 // Arcane Prowess — Passive: "Add 1 to casting rolls for your general."
 if(pick()==='Arcane Prowess')g.on('castBonus',(gg,{owner:o,unit,bonus})=>{if(o===owner&&unit&&unit===gen())bonus.v+=1;});
 // Heightened Reflexes — Passive: "Add 1 to save rolls for friendly units that use a FIGHT ability immediately after another friendly unit because of the 'Lightning Reactions' ability, until the end of the phase."
 if(pick()==='Heightened Reflexes')g.on('lightning',(gg,{unit})=>{if(unit.owner===owner)g.addFx(unit,{k:'save',v:1,until:'phase'});});
 // Overwhelming Heat — Your Hero Phase, Declare: "Pick a visible enemy unit within 24" of your general, then make a casting roll of 2D6." Effect: "On a 7+, halve the Move characteristic of that unit until the start of your next turn and roll a dice. If the roll equals or exceeds that unit's Save characteristic, inflict D3 mortal damage on it."
 if(enh()==='Overwhelming Heat')A[owner].push({name:'Overwhelming Heat',phase:'hero',who:'own',can:()=>!!gen()&&oh().length>0,run(ag){const l=oh();const t=ag.pickTarget?ag.pickTarget(g,gen(),l,'Overwhelming Heat'):l[0];if(g.cast(owner,gen())<7)return;g.addFx(t,{k:'move',v:()=>-Math.floor(mv(t)/2),until:'nextturn'});if(g.rng.d6()>=t.sv)g.mortal(t,g.rng.d3(),gen());}});
 function oh(){const x=gen();return x?g.live(1-owner).filter(t=>g.visible(x,t)&&G.unitGap(x,t)<=24):[];}
 // Protection of Hysh — Your Hero Phase, Declare: "Pick a visible friendly unit wholly within 12" of your general to be the target, then make a casting roll of 2D6." Effect: "On a 7+, the target has WARD (5+) until the start of your next turn."
 if(enh()==='Protection of Hysh')A[owner].push({name:'Protection of Hysh',phase:'hero',who:'own',can:()=>!!gen(),run(ag){const x=gen();const l=g.live(owner).filter(u=>(u===x||g.visible(x,u))&&wh(u,x,12));const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Protection of Hysh')[0]:l[0];if(g.cast(owner,x)>=7)g.addFx(t,{k:'ward',v:5,until:'nextturn'});}});
 // Waystone — Your Movement Phase: "Remove your general from the battlefield and set them up again anywhere on the battlefield more than 6" from all enemy units."
 if(enh()==='Waystone')A[owner].push({name:'Waystone',phase:'movement',who:'own',can:()=>!!gen(),run(ag){const x=gen(),foes=g.live(1-owner);for(let i=0;i<900;i++){const p=ag.deployPoint?ag.deployPoint(g,x,i):{x:1+(i*37)%28,y:1+((i*53)%20)};const tmp={models:G.formation(x.models.length,x.r,p.x,p.y)};if(tmp.models.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=g.W-m.r&&m.y<=g.H-m.r)&&foes.every(e=>G.unitGap(tmp,e)>6)&&!g.overlapAny(x,tmp.models)){x.models=tmp.models;return;}}}});
 // Speed of Hysh — Your Hero Phase, Declare: "Pick a visible friendly unit wholly within 18" of your general, then make a casting roll of 2D6." Effect: "On a 5+, double the Move characteristic of that unit until the start of your next turn."
 if(enh()==='Speed of Hysh')A[owner].push({name:'Speed of Hysh',phase:'hero',who:'own',can:()=>!!gen(),run(ag){const x=gen();const l=g.live(owner).filter(u=>(u===x||g.visible(x,u))&&wh(u,x,18));const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Speed of Hysh')[0]:l[0];if(g.cast(owner,x)>=5)g.addFx(t,{k:'move',v:()=>mv(t),until:'nextturn'});}});
 // Darkness of the Soul — Your Hero Phase, Declare: "Pick an enemy unit within 12" of this unit to be the target, then roll a dice." Effect: "On a 3+, subtract D6 from the control score of the target unit this turn."
 g.unitAbilities['Scinari Cathallar:Darkness of the Soul']={phase:'hero',run(ag,u){const l=g.live(1-owner).filter(t=>G.unitGap(u,t)<=12);if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Darkness of the Soul'):l[0];if(g.rng.d6()>=3)g.addFx(t,{k:'ctl',v:-g.rng.d6(),until:'turn'});}};
 // Swordmasters — Passive: "Each time this unit uses a FIGHT ability, you must pick either the Perfect Strike or Flurry of Blows weapon characteristics for all the attacks it makes with its Sunmetal Greatblade. In addition: Do not use the attack sequence for an attack made with Perfect Strike. Instead, roll a dice. On a 2+, inflict 1 mortal damage on the target unit."  (la elección la hace el agente: chooseProfile)
 for(const u of mine().filter(x=>x.name==='Vanari Bladelords'))for(const w of u.weapons)if(/Perfect Strike/.test(w.n))w.noSequence={roll:2,mortal:1};
 // Guardians — Passive: "While your general is wholly within this unit's combat range, both this unit and your general have WARD (5+)."
 for(const u of mine().filter(x=>x.name==='Vanari Bladelords'))for(const t of [u,gen()].filter(Boolean))g.addFx(t,{k:'ward',v:5,until:'battle',cond:()=>gen()&&!u.destroyed&&wh(gen(),u,3)});
 // Lofted Shots — Your Shooting Phase: "Until the end of the phase, add 6" to the Range characteristic of this unit's Auralan Bows but subtract 1 from hit rolls for this unit's shooting attacks."
 g.unitAbilities['Vanari Auralan Sentinels:Lofted Shots']={phase:'shooting',run(ag,u){g.addFx(u,{k:'range',v:6,until:'phase',cond:(cx)=>cx.w&&/Auralan Bow/i.test(cx.w.n)});g.addFx(u,{k:'hit',v:-1,until:'phase',cond:(cx)=>cx.mode==='ranged'});}};
 // Moonfire Flask — Once Per Battle, Any Combat Phase, Declare: "Pick an enemy unit in combat with this unit and that charged this turn to be the target, then roll a dice." Effect: "On a 2+, inflict D3 mortal damage on the target."
 g.unitAbilities['Vanari Auralan Wardens:Moonfire Flask']={phase:'combat',who:'any',oncePerBattle:true,run(ag,u){const l=g.enemiesInCombat(u).filter(t=>t.chargedTurn===tk());if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Moonfire Flask'):l[0];if(g.rng.d6()>=2)g.mortal(t,g.rng.d3(),u);}};
};
