'use strict';
// Texto literal — Harness Daemonic Power (Once Per Turn (Army), Your Hero Phase): «Effect: You must use this ability at the start of each of your hero phases. Remove all daemonic power points from each friendly unit. Then, gain a number DPP equal to the current battle round number. Then, allocate your DPP to friendly units. Each unit can have a maximum of 3 DPP. Then, all unallocated DPP are lost. Designer's Note: Your units have abilities that become more powerful depending on how many daemonic power points they have. DPP stands for Daemonic Power Points.»
// Texto literal — Daemonic Resilience (Passive): «Effect: Apply the effect below that corresponds with the number of DPP this unit has: • 1 DPP Effect: This unit has WARD (6+). • 2 DPP Effect: This unit has WARD (5+). • 3 DPP Effect: This unit has WARD (5+) and you ignore the first damage point allocated to this unit in each phase.»
// 16 Helsmiths of Hashut — Helforge Host. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const raw=(u)=>u.tokens.dpp||0;
 // Black-hearted Conqueror (tarjeta oficial, mod v7.1.0): «While this unit has any daemonic power points, friendly units with 0 DPP count as having 1 DPP while wholly within 6" of and visible to this unit. For each DPP this unit has, add 3" to the range.»
 const boosted=(u)=>mine().some(d=>d.name==='War Despot'&&!d.destroyed&&!d.reserve&&d!==u&&raw(d)>0&&wh(u,d,6+3*raw(d))&&g.visible(d,u));
 const dpp=(u)=>raw(u)||(boosted(u)?1:0);
 // Harness Daemonic Power — Once Per Turn (Army), Your Hero Phase: "You must use this ability at the start of each of your hero phases. Remove all daemonic power points from each friendly unit. Then, gain a number DPP equal to the current battle round number. Then, allocate your DPP to friendly units. Each unit can have a maximum of 3 DPP. Then, all unallocated DPP are lost."
 A[owner].push({name:'Harness Daemonic Power',phase:'hero',who:'own',trait:true,mandatory:true,first:true,can:()=>true,run(ag){for(const u of mine())u.tokens.dpp=0;let n=g.round+1;const l=g.live(owner);
  while(n>0){const c=l.filter(u=>raw(u)<3);if(!c.length)break;const u=ag.choose?ag.choose(g,'Allocate DPP',c.concat([null]),{left:n}):c[0];if(!u)break;u.tokens.dpp=raw(u)+1;n--;}}});
 // Grinding Advance — Once Per Battle, Deployment Phase, Declare: "Pick up to 2 friendly Infernal Cohort units to be the targets." Effect: "Each target can immediately move up to 3" but cannot use CHARGE abilities in the first battle round."
 if(pick()==='Grinding Advance')g.on('startRound',(gg,{round})=>{if(round!==1)return;const ag=g.agents[owner];const l=g.live(owner).filter(u=>u.name.startsWith('Infernal Cohort'));const ps=ag.pickUnits?ag.pickUnits(g,owner,l,2,'Grinding Advance'):l.slice(0,2);for(const u of ps){const dest=ag.moveDest?ag.moveDest(g,u,3):g.centroid(u);g.translate(u,dest,3,'x');u._noChargeR1=true; /* «no puede usar Charge en la primera ronda»: lo aplica el efecto de batalla con cond ronda 1 (línea siguiente) */}});
 if(pick()==='Grinding Advance')for(const u of mine())g.addFx(u,{k:'noCharge',flag:true,until:'battle',cond:()=>g.round===1&&u._noChargeR1});
 // Suppressive Bombardment — Once Per Turn, Your Shooting Phase, Declare: "Pick an enemy INFANTRY unit that had any damage points allocated to it this turn as a result of shooting attacks made by a friendly Tormentor Bombard to be the target." Effect: "Until the start of your next turn, subtract 1 from the number of dice rolled when making charge rolls for the target, to a minimum of 1."
 g.on('damaged',(gg,{unit,src})=>{if(src&&src.owner===owner&&src.name==='Tormentor Bombard'&&g.phase==='shooting'){unit._bombT=tk();}});
 if(pick()==='Suppressive Bombardment')A[owner].push({name:'Suppressive Bombardment',phase:'shooting',who:'own',oncePerTurn:true,can:()=>sb().length>0,run(ag){const l=sb();const t=ag.pickTarget?ag.pickTarget(g,null,l,'Suppressive Bombardment'):l[0];g.addFx(t,{k:'chargeDice',v:-1,until:'nextturn'});}});
 function sb(){return g.live(1-owner).filter(t=>t.kw.includes('INFANTRY')&&t._bombT===tk());}
 // Scroll of Petrification — Once Per Battle, Any Hero Phase: "For the rest of the turn, your general has WARD (2+) but cannot use abilities or be picked to be the target of friendly abilities."
 if(enh()==='Scroll of Petrification')A[owner].push({name:'Scroll of Petrification',phase:'hero',who:'any',oncePerBattle:true,can:()=>!!gen(),run(){const x=gen();g.addFx(x,{k:'ward',v:2,until:'turn'});g.addFx(x,{k:'noAbilities',flag:true,until:'turn'});}});
 // Chalice of Darkness — Once Per Battle, Your Shooting Phase, Declare: "Pick a visible enemy unit within 12" of your general to be the target." Effect: "Inflict D3 mortal damage on the target."
 if(enh()==='Chalice of Darkness')A[owner].push({name:'Chalice of Darkness',phase:'shooting',who:'own',oncePerBattle:true,can:()=>!!gen()&&cd().length>0,run(ag){const l=cd();g.mortal(ag.pickTarget?ag.pickTarget(g,gen(),l,'Chalice of Darkness'):l[0],g.rng.d3(),gen());}});
 function cd(){const x=gen();return x?g.live(1-owner).filter(t=>g.visible(x,t)&&G.unitGap(x,t)<=12):[];}
 // Talisman of Obsidian — Passive: "Ignore the first damage point allocated to your general in each phase."
 if(enh()==='Talisman of Obsidian'&&gen())g.addFx(gen(),{k:'ignoreFirst',flag:true,until:'battle'});
 // Amulet of Burning Hate — Once Per Battle, Any Combat Phase: "For the rest of the turn, your general's attacks score critical hits on unmodified hit rolls of 5+."
 if(enh()==='Amulet of Burning Hate')A[owner].push({name:'Amulet of Burning Hate',phase:'combat',who:'any',oncePerBattle:true,can:()=>!!gen(),run(){g.addFx(gen(),{k:'crit5',flag:true,until:'turn'});}});
 // Black-hearted Conqueror — implementado dentro de dpp() (texto de la tarjeta oficial): las unidades amigas con 0 DPP cuentan como 1 DPP.
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>G.gap(m,mm)<=r));
 // Daemonic Strength — Passive: "For each DPP this unit has: Add 1" to its Move characteristic. Add 1 to the Attacks characteristic of its weapons."
 for(const u of mine().filter(x=>x.name.startsWith('Dominator Engine'))){g.addFx(u,{k:'move',v:()=>dpp(u),until:'battle'});g.addFx(u,{k:'atk',v:()=>dpp(u),until:'battle'});}
 // Calculated Trajectory — Passive: "Add 1 to hit rolls for this unit's shooting attacks that target an enemy unit with 5 or more models that is more than 12" from this unit."
 for(const u of mine().filter(x=>x.name==='Tormentor Bombard'))g.addFx(u,{k:'hit',v:1,until:'battle',cond:(cx)=>cx.mode==='ranged'&&cx.tgt&&cx.tgt.models.length>=5&&G.unitGap(u,cx.tgt)>12});
 // Ruinous Bombardment — Once Per Turn (Army), Your Shooting Phase, Declare: "If this unit used a SHOOT ability this turn and all of its attacks targeted the same enemy unit, that enemy unit is the target. Then, you can pick a number of enemy units within 6" of the target equal to the number of DPP this unit has to be additional targets." Effect: "Roll a dice for each target. On a 3+, subtract 3 from the target's control score for the rest of the turn."
 g.on('shot',(gg,{unit,target})=>{if(unit.owner!==owner)return;if(unit._shotT!==tk()){unit._shotT=tk();unit._shotSet=new Set();}unit._shotSet.add(target);});
 g.unitAbilities['Tormentor Bombard:Ruinous Bombardment']={phase:'shooting',oncePerTurnArmy:true,run(ag,u){const hit=g.units.filter(e=>e.owner!==owner&&u._tgtLog&&u._tgtLog['ranged:'+e.id]===tk());if(hit.length!==1)return;const t=hit[0];if(t.destroyed)return;const extra=g.live(1-owner).filter(e=>e!==t&&G.unitGap(t,e)<=6);const n=Math.min(dpp(u),extra.length);const add=n?(ag.pickUnits?ag.pickUnits(g,owner,extra,n,'Ruinous Bombardment'):extra.slice(0,n)):[];for(const x of [t].concat(add))if(g.rng.d6()>=3)g.addFx(x,{k:'ctl',v:-3,until:'turn'});}};
 // Strike the Gongs — Once Per Battle, Any Hero Phase: "This unit's Gong Carrier (if any) is a token. You can remove its Gong Carrier from the battlefield and return D3 slain models to this unit."
 for(const u of mine().filter(x=>x.name.startsWith('Infernal Cohort')))u.tokens.gong=1;
 g.unitAbilities['Infernal Cohort with Hashutite Spears:Strike the Gongs']={phase:'hero',who:'any',oncePerBattle:true,can:(u)=>!!u.tokens.gong,run(ag,u){if(!u.tokens.gong)return;u.tokens.gong=0;g.returnModels(u,g.rng.d3());}};
 // Daemonic Resilience — Passive: «1 DPP Effect: This unit has WARD (6+). • 2 DPP Effect: This unit has WARD (5+). • 3 DPP Effect: This unit has WARD (5+) and you ignore the first damage point allocated to this unit in each phase.»
 for(const u of mine().filter(x=>x.name.startsWith('Infernal Cohort'))){g.addFx(u,{k:'ward',v:6,until:'battle',cond:()=>dpp(u)===1});g.addFx(u,{k:'ward',v:5,until:'battle',cond:()=>dpp(u)>=2});g.addFx(u,{k:'ignoreFirst',flag:true,until:'battle',cond:()=>dpp(u)>=3});}
};
