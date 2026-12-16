'use strict';
// 08 Disciples of Tzeentch — Fluxblade Coven. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};g.destiny=g.destiny||[[],[]];
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 // Masters of Destiny — Once Per Battle, Start of First Battle Round: "Roll 9 dice and put them to one side. These are your destiny dice. ... instead of rolling the dice for 1 of the rolls from the list below, you can pick one of your destiny dice and use it as the roll. Once a destiny dice has been used, it is discarded. If you want to replace a roll that uses more than one D6, you must use the same number of destiny dice. Rolls that are replaced count as unmodified rolls and cannot be re-rolled or modified unless noted. Replaceable: Casting, Run, Charge, Hit, Wound, Save rolls (save: still modify by Rend)."
 g.on('startRound',(gg,{round})=>{if(round===1){g.destiny[owner]=[];for(let i=0;i<9;i++)g.destiny[owner].push(g.rng.d6());}});
 g.rollHooks=g.rollHooks||[];
 g.rollHooks[owner]=(kind,n)=>{const D=g.destiny[owner];if(D.length<n)return null;const ag=g.agents[owner];
  // decisión opcional: el agente decide si gasta dados (autoaprendizaje); por defecto, solo si el dado es alto
  let idx=null;if(ag.useDestiny)idx=ag.useDestiny(g,kind,n,D.slice());else{const s=D.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]).slice(0,n);if(s.every(x=>x[0]>=4))idx=s.map(x=>x[1]);}
  if(!idx||idx.length!==n)return null;const vals=idx.map(i=>D[i]);idx.sort((a,b)=>b-a).forEach(i=>D.splice(i,1));return vals.reduce((a,b)=>a+b,0);};
 g.cast=g.cast||function(o){return g.roll(o,'cast',2);};
 // Transient Forms — Passive: "Roll a dice each time a friendly Kairic Acolytes model is slain in the combat phase. On a 4+, you can return 1 slain model to a friendly Tzaangors unit within 9" of the slain model."
 if(pick()==='Transient Forms')g.on('modelSlain',(gg,{unit,model})=>{if(unit.owner!==owner||unit.name!=='Kairic Acolytes'||g.phase!=='combat')return;if(g.rng.d6()<4)return;const c=g.live(owner).filter(t=>t.name==='Tzaangors'&&t.models.length<t.n0&&(model?t.models.some(m=>Math.hypot(m.x-model.x,m.y-model.y)-m.r-model.r<=9):G.unitGap(unit,t)<=9));if(c.length)g.returnModels(g.agents[owner].pickUnits?g.agents[owner].pickUnits(g,owner,c,1,'Transient Forms')[0]:c[0],1);});
 // Eternal Conflagration — Passive: "Add 1 to the Rend characteristic of ranged weapons used by friendly Flamers of Tzeentch units."
 if(pick()==='Eternal Conflagration')for(const u of g.units.filter(x=>x.owner===owner&&x.name==='Flamers of Tzeentch'))g.addFx(u,{k:'rend',v:1,until:'battle',cond:(cx)=>cx.w&&cx.w.k==='ranged'});
 // Shield of Fate — Your Hero Phase, Declare: "Pick a visible friendly unit wholly within 18" of your general, then make a casting roll of 2D6." Effect: "On a 6+, until the start of your next turn, that unit has WARD (6+). If that unit already has a ward save, add 1 to ward rolls for that unit until the start of your next turn instead."
 if(enh()==='Shield of Fate')A[owner].push({name:'Shield of Fate',phase:'hero',who:'own',can:()=>!!gen()&&sf().length>0,
  run(ag){const l=sf();const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Shield of Fate')[0]:l[0];if(g.cast(owner)<6)return;if(g.wardOf(t))g.addFx(t,{k:'wardRoll',v:1,until:'nextturn'});else g.addFx(t,{k:'ward',v:6,until:'nextturn'});}});
 function sf(){const x=gen();return x?g.live(owner).filter(u=>(u===x||g.visible(x,u))&&wh(u,x,18)):[];}
 // Daemonheart — Once Per Battle, Any Combat Phase, Declare: "Pick an enemy unit within 1" of your general." Effect: "Inflict an amount of mortal damage on that unit equal to the number of the current battle round."
 if(enh()==='Daemonheart')A[owner].push({name:'Daemonheart',phase:'combat',who:'any',oncePerBattle:true,can:()=>!!gen()&&near(1).length>0,run(ag){const l=near(1);g.mortal(ag.pickTarget?ag.pickTarget(g,gen(),l,'Daemonheart'):l[0],g.round,gen());}});
 function near(r){const x=gen();return x?g.live(1-owner).filter(t=>G.unitGap(x,t)<=r):[];}
 // Glimpse the Future — Your Hero Phase, Declare: "If you have fewer than 6 destiny dice, make a casting roll of 2D6." Effect: "On a 7+, you can roll a dice and add it to your destiny dice."
 if(enh()==='Glimpse the Future')A[owner].push({name:'Glimpse the Future',phase:'hero',who:'own',can:()=>g.destiny[owner].length<6,run(){if(g.cast(owner)>=7)g.destiny[owner].push(g.rng.d6());}});
 // Timeslip Pendant — Once Per Battle, Any Combat Phase, Declare: "Pick an enemy unit within 9" of your general." Effect: "That unit has STRIKE-LAST this phase."
 if(enh()==='Timeslip Pendant')A[owner].push({name:'Timeslip Pendant',phase:'combat',who:'any',oncePerBattle:true,can:()=>!!gen()&&near(9).length>0,run(ag){const l=near(9);g.addFx(ag.pickTarget?ag.pickTarget(g,gen(),l,'Timeslip Pendant'):l[0],{k:'slast',flag:true,until:'phase'});}});
 // Bolt of Change — Your Hero Phase, Declare: "Pick a visible enemy unit within 18" of this unit to be the target, then make a casting roll of 2D6." Effect: "On a 6+, inflict D3 mortal damage on the target. If any models are slain by this ability, you can pick a friendly Tzaangors unit wholly within 18" of this unit and return 1 slain model to that Tzaangors unit."
 g.unitAbilities['Magister on Disc of Tzeentch:Bolt of Change']={phase:'hero',run(ag,u){const l=g.live(1-owner).filter(t=>g.visible(u,t)&&G.unitGap(u,t)<=18);if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Bolt of Change'):l[0];if(g.cast(owner)<6)return;const n=t.models.length;g.mortal(t,g.rng.d3(),u);if(t.destroyed||t.models.length<n){const c=g.live(owner).filter(x=>x.name==='Tzaangors'&&x.models.length<x.n0&&wh(x,u,18));if(c.length)g.returnModels(ag.pickUnits?ag.pickUnits(g,owner,c,1,'Bolt of Change')[0]:c[0],1);}}};
 // Gestalt Sorcery — Your Shooting Phase, Declare: "Make a casting roll of 2D6." Effect: "On a 6+, add 1 to the Rend characteristic of this unit's Sorcerous Bolts this phase."
 g.unitAbilities['Kairic Acolytes:Gestalt Sorcery']={phase:'shooting',run(ag,u){if(g.cast(owner)>=6)g.addFx(u,{k:'rend',v:1,until:'phase',cond:(cx)=>cx.w&&cx.w.n==='Sorcerous Bolts'});}};
 // Slashing Fins — Your Movement Phase, Declare: "Pick an enemy unit that any models in this unit passed across this phase to be the target, then roll a dice for each model in this unit that did so." Effect: "For each 4+, inflict 1 mortal damage on the target."
 g.on('moved',(gg,{unit,from})=>{if(unit.owner!==owner||unit.name!=='Screamers of Tzeentch')return;unit._passed={};unit.models.forEach((m,i)=>{const f=from[i];if(!f)return;for(const e of g.live(1-owner))if(e.models.some(em=>distSeg(em,f,m)<em.r+m.r&&Math.hypot(em.x-f.x,em.y-f.y)>em.r+m.r&&Math.hypot(em.x-m.x,em.y-m.y)>em.r+m.r)){unit._passed[e.id]=unit._passed[e.id]||{e,n:0,mark:new Set()};unit._passed[e.id].mark.add(i);}});for(const k in unit._passed)unit._passed[k].n=unit._passed[k].mark.size;unit._passedTurn=tk();});
 function distSeg(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy||1e-9;let t=((p.x-a.x)*dx+(p.y-a.y)*dy)/L;t=Math.max(0,Math.min(1,t));return Math.hypot(p.x-(a.x+t*dx),p.y-(a.y+t*dy));}
 g.unitAbilities['Screamers of Tzeentch:Slashing Fins']={phase:'movement',run(ag,u){if(u._passedTurn!==tk())return;const l=Object.values(u._passed).filter(x=>!x.e.destroyed);if(!l.length)return;const p=ag.pickTarget?{e:ag.pickTarget(g,u,l.map(x=>x.e),'Slashing Fins')}:l[0];const rec=l.find(x=>x.e===p.e)||l[0];let k=0;for(let i=0;i<rec.n;i++)if(g.rng.d6()>=4)k++;if(k)g.mortal(rec.e,k,u);}};
 // Long-planned Strike — Passive: "While this unit is wholly within enemy territory, its melee weapons have Crit (2 Hits)."
 for(const u of g.units.filter(x=>x.owner===owner&&x.name==='Tzaangors'))g.addFx(u,{k:'crit2',flag:true,until:'battle',cond:(cx)=>cx.w&&cx.w.k==='melee'&&u.models.every(m=>g.cfg.territory(1-owner)(m))});
 // Capricious Wyrdflame — Passive: "Add 1 to hit rolls for attacks made by this unit if the target unit has 5 or more models."
 for(const u of g.units.filter(x=>x.owner===owner&&x.name==='Flamers of Tzeentch'))g.addFx(u,{k:'hit',v:1,until:'battle',cond:(cx)=>cx.tgt&&cx.tgt.models.length>=5});
};
