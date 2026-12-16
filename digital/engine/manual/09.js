'use strict';
// 09 Disciples of Tzeentch — Tzaangor Warflock. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 const terr=(u,p)=>u.models.every(m=>g.cfg.territory(p)(m));
 const vis=(a,b)=>a===b||g.visible(a,b);
 // Predict the Future — Your Hero Phase: "You can look at up to 3 cards from the top of your battle tactic deck without adding them to your hand. Then, in any order, return each card face down to either the top or the bottom of your battle tactic deck." (requiere g.cards.predict)
 A[owner].push({name:'Predict the Future',phase:'hero',who:'own',trait:true,can:()=>!!(g.cards&&g.cards.predict),run(ag){g.cards.predict(owner,3,ag);}});
 // Cheat Destiny — Reaction: "You used a command on a battle tactic card. Effect: Instead of discarding that card, return it face down to the bottom of your battle tactic deck." (requiere g.cards: evento 'commandUsed')
 g.on('commandUsed',(gg,{player,card})=>{if(player!==owner||!g.cards||!g.cards.toBottom)return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Cheat Destiny',{card}))return;g.cards.toBottom(owner,card);});
 // Fated Arrival — Your Movement Phase: "Your Tzaangor Enlightened unit is not set up during the deployment phase. Instead, from the second battle round onwards, it can use this ability. Effect: Set up this unit wholly within friendly territory, within 1" of a battlefield edge and more than 6" from all enemy units."
 const en=g.units.find(u=>u.owner===owner&&u.name==='Tzaangor Enlightened');if(en){en.reserve=true;en.fatedArrival=true;}
 A[owner].push({name:'Fated Arrival',phase:'movement',who:'own',trait:true,can:()=>g.round>=2&&!!en&&en.reserve&&!en.destroyed,
  run(ag){const foes=g.live(1-owner);for(let i=0;i<600;i++){const p=ag.deployPoint?ag.deployPoint(g,en,i):edgePt(i);const tmp={models:G.formation(en.n0,en.r,p.x,p.y)};if(tmp.models.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=g.W-m.r&&m.y<=g.H-m.r&&g.cfg.territory(owner)(m)&&Math.min(m.x,m.y,g.W-m.x,g.H-m.y)-m.r<=1)&&foes.every(e=>G.unitGap(tmp,e)>6)&&!g.overlapAny(en,tmp.models)){g.place(en,p.x,p.y);if(!g.units.includes(en))g.units.push(en);return;}}}});
 function edgePt(i){const s=i%4,t=(i*7919%1000)/1000;return s===0?{x:t*g.W,y:0.9}:s===1?{x:t*g.W,y:g.H-0.9}:s===2?{x:0.9,y:t*g.H}:{x:g.W-0.9,y:t*g.H};}
 // Constant Flux — Passive: "Subtract 1 from the Rend characteristic of weapons used for attacks that target friendly units while you are the underdog."
 if(pick()==='Constant Flux')for(const u of g.units.filter(x=>x.owner===owner))g.addFx(u,{k:'rend_against',v:-1,until:'battle',cond:()=>g.isUnderdog(owner)});
 // Arcane Ritualists — Passive: "Add 1 to casting rolls for your general while they are wholly within 6" of another friendly unit."
 if(pick()==='Arcane Ritualists')g.on('castBonus',(gg,{owner:o,unit,bonus})=>{if(o===owner&&unit&&unit===gen()&&g.live(owner).some(u=>u!==unit&&wh(unit,u,6)))bonus.v+=1;});
 // Predicted Strike — Once Per Battle, Enemy Movement Phase, Declare: "Pick a visible friendly unit wholly within 12" of your general and that is not in combat to be the target." Effect: "The target can move D6". It cannot move through the combat ranges of enemy units or end that move in combat."
 if(enh()==='Predicted Strike')A[owner].push({name:'Predicted Strike',phase:'movement',who:'enemy',oncePerBattle:true,can:()=>!!gen()&&ps().length>0,
  run(ag){const l=ps();const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Predicted Strike')[0]:l[0];const d=g.rng.d6();g.translate(t,ag.moveDest?ag.moveDest(g,t,d):g.centroid(t),d,'noCombat');}});
 function ps(){const x=gen();return x?g.live(owner).filter(u=>vis(x,u)&&wh(u,x,12)&&!g.inCombat(u)):[];}
 // Fold Reality — Your Hero Phase, Declare: "Pick a visible friendly unit wholly within 12" of your general to be the target, then make a casting roll of 2D6." Effect: "On a 6+, remove the target from the battlefield and set it up again wholly within 12" of your general and more than 6" from all enemy units."
 if(enh()==='Fold Reality')A[owner].push({name:'Fold Reality',phase:'hero',who:'own',can:()=>!!gen()&&fr().length>0,
  run(ag){const l=fr();const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Fold Reality')[0]:l[0];if(g.cast(owner,gen())<6)return;const x=gen(),foes=g.live(1-owner),old=t.models;for(let i=0;i<600;i++){const a=i*2.399,r=1+(i%12);const p=ag.deployPoint?ag.deployPoint(g,t,i):{x:g.centroid(x).x+Math.cos(a)*r,y:g.centroid(x).y+Math.sin(a)*r};const tmp={models:G.formation(t.n0>t.models.length?t.models.length:t.models.length,t.r,p.x,p.y)};tmp.models=G.formation(old.length,t.r,p.x,p.y);if(tmp.models.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=g.W-m.r&&m.y<=g.H-m.r)&&wh(tmp,x,12)&&foes.every(e=>G.unitGap(tmp,e)>6)&&!g.overlapAny(t,tmp.models)){t.models=tmp.models;return;}}}});
 function fr(){const x=gen();return x?g.live(owner).filter(u=>vis(x,u)&&wh(u,x,12)):[];}
 // Infernal Gateway — Your Hero Phase, Declare: "Pick a visible enemy unit within 18" of your general to be the target, then make a casting roll of 2D6." Effect: "On a 5+, roll either 3 dice or a number of dice equal to the number of battle tactic cards you have discarded this battle. For each 4+, inflict 1 mortal damage on the target."
 if(enh()==='Infernal Gateway')A[owner].push({name:'Infernal Gateway',phase:'hero',who:'own',can:()=>!!gen()&&ig().length>0,
  run(ag){const l=ig();const t=ag.pickTarget?ag.pickTarget(g,gen(),l,'Infernal Gateway'):l[0];if(g.cast(owner,gen())<5)return;const disc=g.cards&&g.cards.discarded?g.cards.discarded(owner):0;const n=ag.choose?ag.choose(g,'Infernal Gateway',[3,disc].filter((v,i,a)=>a.indexOf(v)===i),{})  :Math.max(3,disc);let k=0;for(let i=0;i<n;i++)if(g.rng.d6()>=4)k++;if(k)g.mortal(t,k,gen());}});
 function ig(){const x=gen();return x?g.live(1-owner).filter(t=>vis(x,t)&&G.unitGap(x,t)<=18):[];}
 // Mutagenic Sorcery — End of Any Turn, Declare: "Pick a visible enemy unit within 12" of your general to be the enemy target. Then, pick a friendly Tzaangors unit in combat with the enemy target to be the friendly target." Effect: "Roll a D3. On a 2+: inflict an amount of mortal damage on the enemy target equal to the roll. You can return 1 slain model to the friendly target."
 if(enh()==='Mutagenic Sorcery')g.on('endTurn',()=>{const x=gen();if(!x)return;const ag=g.agents[owner];const es=g.live(1-owner).filter(t=>vis(x,t)&&G.unitGap(x,t)<=12&&g.live(owner).some(f=>f.name==='Tzaangors'&&g.enemiesInCombat(f).includes(t)));if(!es.length)return;if(ag.decide&&!ag.decide(g,'Mutagenic Sorcery',{es}))return;const e=ag.pickTarget?ag.pickTarget(g,x,es,'Mutagenic Sorcery'):es[0];const fs=g.live(owner).filter(f=>f.name==='Tzaangors'&&g.enemiesInCombat(f).includes(e));const f=ag.pickUnits?ag.pickUnits(g,owner,fs,1,'Mutagenic Sorcery')[0]:fs[0];const r=g.rng.d3();if(r>=2){g.mortal(e,r,x);g.returnModels(f,1);}});
 // Mutative Aura — Your Hero Phase, Declare: "Pick a visible enemy unit within 18" of this unit to be the target, then make a casting roll of 2D6." Effect: "On a 7+, until the start of your next turn, each time an unmodified hit roll for a combat attack made by the target is 1, inflict 1 mortal damage on the target after the FIGHT ability has been resolved."
 g.unitAbilities['Tzaangor Shaman:Mutative Aura']={phase:'hero',run(ag,u){const l=g.live(1-owner).filter(t=>g.visible(u,t)&&G.unitGap(u,t)<=18);if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Mutative Aura'):l[0];if(g.cast(owner,u)<7)return;t._mutative={until:'nextturn',src:owner,n:0};g.addFx(t,{k:'mutativeAura',flag:true,until:'nextturn'});}};
 g.on('hitRoll',(gg,{att,roll,mode})=>{if(roll===1&&mode==='melee'&&att.fx.some(f=>f.k==='mutativeAura'))att._mutN=(att._mutN||0)+1;});
 g.on('fought',()=>{});g.on('afterFight',(gg,{unit})=>{if(unit._mutN){const n=unit._mutN;unit._mutN=0;if(unit.fx.some(f=>f.k==='mutativeAura'))g.mortal(unit,n,unit);}});
 // Deliver on Fate — Passive: "Add 1 to charge rolls for this unit while you are the underdog."
 for(const u of g.units.filter(x=>x.owner===owner&&x.name==='Tzaangor Enlightened'))g.addFx(u,{k:'charge',v:1,until:'battle',cond:()=>g.isUnderdog(owner)});
 // Destined Quarry — Your Shooting Phase, Declare: "Pick an enemy unit that had any damage points allocated to it this phase by this unit's shooting attacks to be the target." Effect: "Add 1 to hit rolls for combat attacks made by friendly units that target that enemy unit for the rest of the turn."
 g.on('damaged',(gg,{unit,src})=>{if(src&&g.phase==='shooting'&&src.owner===owner&&src.name==='Tzaangor Skyfires'){src._dmgTo=src._dmgTo||{};src._dmgTo[unit.id]=tk();}});
 g.unitAbilities['Tzaangor Skyfires:Destined Quarry']={phase:'shooting',run(ag,u){const l=g.live(1-owner).filter(t=>u._dmgTo&&u._dmgTo[t.id]===tk());if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Destined Quarry'):l[0];for(const f of g.live(owner))g.addFx(f,{k:'hit',v:1,until:'turn',cond:(cx)=>cx.tgt===t&&cx.mode==='melee'});}};
 // Eldritch Raiders — Passive: "Add 1 to wound rolls for this unit's attacks while it is wholly within enemy territory."
 for(const u of g.units.filter(x=>x.owner===owner&&x.name==='Tzaangors'))g.addFx(u,{k:'wound',v:1,until:'battle',cond:()=>terr(u,1-owner)});
};
