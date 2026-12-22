'use strict';const G=require('../geom.js');
// Texto literal — Blood Boil (Your Hero Phase): «Declare: Pick a visible enemy unit within 16" of this unit to be the target, then make a chanting roll of D6. Effect: On a 4+, inflict D3 mortal damage on the target.»
// Texto literal — Blood Sacrifice (Your Hero Phase): «Declare: Pick a friendly unit within this unit's combat range to be the target. Effect: Roll a dice. On a 2+, inflict D3 mortal damage on the target and you gain 1 blood tithe point.»
// Texto literal — Brass Stampede (Your Charge Phase): «Declare: If this unit charged this phase, pick an enemy unit within 1" of it to be the target, then roll a dice. Effect: On a 2+, inflict 1 mortal damage on the target.»
// 03 Blades of Khorne — Bloodbound Gore Pilgrims. Cada bloque cita el texto exacto (auditoría).
// Registro: install(g,owner) registra hooks; activas: g.abilities[owner] = [{name,timing,can,run}]
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 g.tithe=g.tithe||[0,0];const A=g.abilities=g.abilities||[[],[]];
 const enh=()=>g.enhPick&&g.enhPick[owner],gen=()=>g.live(owner).find(u=>u.general);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>G.gap(m,mm)<=r));
 const near16=()=>{const x=gen();return x?g.live(owner).filter(u=>(u===x||g.visible(x,u))&&wh(u,x,16)):[];};
 // Resanguination — Your Hero Phase, Declare: "Pick a visible friendly unit wholly within 16" of your general, then make a chanting roll of D6." Effect: "On a 3+, Heal (D3) that unit."
 if(enh()==='Resanguination')A[owner].push({name:'Resanguination',phase:'hero',who:'own',can:()=>!!gen()&&near16().length>0,run(ag){const l=near16();const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Resanguination')[0]:l[0];if(g.chant(owner,gen())>=3)g.heal(t,g.rng.d3());}});
 // The Crimson Plate — Passive: "Your general has WARD (5+)."
 if(enh()==='The Crimson Plate'){const x=gen();if(x)g.addFx(x,{k:'ward',v:5,until:'battle'});}
 // Headhunter — Any Combat Phase, Declare: "Pick an enemy HERO in combat with your general." Effect: "Your general has STRIKE-FIRST this phase, but all attacks made by them this phase must target that enemy HERO."
 if(enh()==='Headhunter')A[owner].push({name:'Headhunter',phase:'combat',who:'any',oncePerPhase:true,can:()=>!!gen()&&g.enemiesInCombat(gen()).some(e=>e.kw.includes('HERO')),
  run(ag){const x=gen();const l=g.enemiesInCombat(x).filter(e=>e.kw.includes('HERO'));if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,x,l,'Headhunter'):l[0];g.addFx(x,{k:'sfirst',flag:true,until:'phase'});x._forceTarget=t;x._forceTurn=g.round*10+g.turn;}});
 // Unholy Flames — Your Hero Phase, Declare: "Pick a visible friendly unit wholly within 16" of your general, then make a chanting roll of D6." Effect: "On a 4+, add 1 to the Rend characteristic of that unit's melee weapons until the start of your next turn."
 if(enh()==='Unholy Flames')A[owner].push({name:'Unholy Flames',phase:'hero',who:'own',can:()=>!!gen()&&near16().length>0,run(ag){const l=near16();const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Unholy Flames')[0]:l[0];if(g.chant(owner,gen())>=4)g.addFx(t,{k:'rend',v:1,until:'nextturn',cond:(c)=>c.w&&c.w.k==='melee'});}});
 // The Blood Tithe — Passive: "Each time a unit is destroyed during the battle, you receive 1 blood tithe point."
 g.on('destroyed',()=>{g.tithe[owner]++;});
 // Favoured of Khorne — Once Per Turn, Start of Your Turn: "Roll a dice. On a 2+, you receive 1 blood tithe point."
 g.on('startTurn',(gg,{player})=>{if(player===owner&&g.regimentPick&&g.regimentPick[owner]==='Favoured of Khorne'&&g.rng.d6()>=2)g.tithe[owner]++;});
 // Blood-woken Runes — Passive: "Friendly units have WARD (5+) if they have used a FIGHT ability in the same phase."
 g.on('fought',(gg,{unit})=>{if(unit.owner===owner&&g.regimentPick&&g.regimentPick[owner]==='Blood-woken Runes')g.addFx(unit,{k:'ward',v:5,until:'phase'});});
 // Heads Must Roll — Once Per Turn, Any Hero Phase: "Declare: Spend 3 blood tithe points and pick up to 3 friendly units. Effect: Add 1 to the Rend characteristic of those units' melee weapons until the start of your next turn."
 A[owner].push({name:'Heads Must Roll',phase:'hero',who:'any',oncePerTurn:true,can:()=>g.tithe[owner]>=3,
  run(ag){const picks=ag.pickUnits(g,owner,g.live(owner),3,'Heads Must Roll');g.tithe[owner]-=3;for(const u of picks)g.addFx(u,{k:'rend',v:1,until:'nextturn',cond:(c)=>c.w&&c.w.k==='melee'});}});
 // Murderlust — Once Per Turn, Any Hero Phase: "Declare: Spend 1 blood tithe points and pick up to D3 friendly units. Effect: Each of those units can move D6" (roll for each)."
 A[owner].push({name:'Murderlust',phase:'hero',who:'any',oncePerTurn:true,can:()=>g.tithe[owner]>=1,
  run(ag){g.tithe[owner]-=1;const picks=ag.pickUnits(g,owner,g.live(owner),g.rng.d3(),'Murderlust');for(const u of picks){const d=g.rng.d6();const dest=ag.moveDest?ag.moveDest(g,u,d):g.centroid(u);g.translate(u,dest,d,'x');}}});
 // Slaughterpriest — Blood Boil / Blood Sacrifice; Skullcrushers — Brass Stampede; Blood Warriors — No Respite; Bloodreavers — Frenzied Devotion: ver unit handlers
 g.unitAbilities=g.unitAbilities||{};
 g.unitAbilities['Slaughterpriest:Blood Boil']={phase:'hero',run(ag,u){const ts=g.live(1-owner).filter(t=>g.visible(u,t)&&require('../geom.js').unitGap(u,t)<=16);if(!ts.length)return;const t=ag.pickTarget(g,u,ts,'Blood Boil');if(g.chant(owner,u)>=4)g.mortal(t,g.rng.d3(),u);}};
 g.unitAbilities['Slaughterpriest:Blood Sacrifice']={phase:'hero',run(ag,u){const ts=g.live(owner).filter(t=>t!==u&&require('../geom.js').unitGap(u,t)<=3);if(!ts.length)return;const t=ag.pickTarget(g,u,ts,'Blood Sacrifice');if(g.rng.d6()>=2){g.mortal(t,g.rng.d3(),u);g.tithe[owner]++;}}};
 g.unitAbilities['Mighty Skullcrushers:Brass Stampede']={phase:'charge',run(ag,u){if(u.chargedTurn!==g.round*10+g.turn)return;const ts=g.live(1-owner).filter(t=>require('../geom.js').unitGap(u,t)<=1);if(!ts.length)return;const t=ag.pickTarget(g,u,ts,'Brass Stampede');if(g.rng.d6()>=2)g.mortal(t,1,u);}};
 // No Respite — pasiva: "Each time a model in this unit is slain, you can pick an enemy unit in combat with this unit and roll a dice. On a 4+, inflict 1 mortal damage on that enemy unit."
 g.on('modelSlain',(gg,{unit,src})=>{if(unit.owner!==owner||unit.name!=='Blood Warriors')return;const ts=g.enemiesInCombat(unit);if(!ts.length)return;const t=g.agents[owner].pickTarget?g.agents[owner].pickTarget(g,unit,ts,'No Respite'):ts[0];if(g.rng.d6()>=4)g.mortal(t,1,unit);});
 // Frenzied Devotion — End of Any Turn: "If this unit is within 8" of your general, you can return D3 slain models to this unit."
 g.on('endTurn',()=>{const gen=g.live(owner).find(u=>u.general);if(!gen)return;for(const u of g.live(owner))if(u.name==='Bloodreavers'&&require('../geom.js').unitGap(u,gen)<=8&&u.n0>u.models.length&&(!g.agents[owner].decide||g.agents[owner].decide(g,'Frenzied Devotion: devolver D3 modelos caídos',{unit:u,owner})))g.returnModels(u,g.rng.d3());});
};
