'use strict';
// 03 Blades of Khorne — Bloodbound Gore Pilgrims. Cada bloque cita el texto exacto (auditoría).
// Registro: install(g,owner) registra hooks; activas: g.abilities[owner] = [{name,timing,can,run}]
module.exports=function install(g,owner){
 g.tithe=g.tithe||[0,0];const A=g.abilities=g.abilities||[[],[]];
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
  run(ag){g.tithe[owner]-=1;const picks=ag.pickUnits(g,owner,g.live(owner),g.rng.d3(),'Murderlust');for(const u of picks){const d=g.rng.d6();const dest=ag.moveDest?ag.moveDest(g,u,d):g.centroid(u);g.translate(u,dest,d,'noCombat');}}});
 // Slaughterpriest — Blood Boil / Blood Sacrifice; Skullcrushers — Brass Stampede; Blood Warriors — No Respite; Bloodreavers — Frenzied Devotion: ver unit handlers
 g.unitAbilities=g.unitAbilities||{};
 g.unitAbilities['Slaughterpriest:Blood Boil']={phase:'hero',run(ag,u){const ts=g.live(1-owner).filter(t=>g.visible(u,t)&&require('../geom.js').unitGap(u,t)<=16);if(!ts.length)return;const t=ag.pickTarget(g,u,ts,'Blood Boil');if(g.rng.d6()>=4)g.mortal(t,g.rng.d3(),u);}};
 g.unitAbilities['Slaughterpriest:Blood Sacrifice']={phase:'hero',run(ag,u){const ts=g.live(owner).filter(t=>t!==u&&require('../geom.js').unitGap(u,t)<=3);if(!ts.length)return;const t=ag.pickTarget(g,u,ts,'Blood Sacrifice');if(g.rng.d6()>=2){g.mortal(t,g.rng.d3(),u);g.tithe[owner]++;}}};
 g.unitAbilities['Mighty Skullcrushers:Brass Stampede']={phase:'charge',run(ag,u){if(u.chargedTurn!==g.round*10+g.turn)return;const ts=g.live(1-owner).filter(t=>require('../geom.js').unitGap(u,t)<=1);if(!ts.length)return;const t=ag.pickTarget(g,u,ts,'Brass Stampede');if(g.rng.d6()>=2)g.mortal(t,1,u);}};
 // No Respite — pasiva: "Each time a model in this unit is slain, you can pick an enemy unit in combat with this unit and roll a dice. On a 4+, inflict 1 mortal damage on that enemy unit."
 g.on('modelSlain',(gg,{unit,src})=>{if(unit.owner!==owner||unit.name!=='Blood Warriors')return;const ts=g.enemiesInCombat(unit);if(!ts.length)return;const t=g.agents[owner].pickTarget?g.agents[owner].pickTarget(g,unit,ts,'No Respite'):ts[0];if(g.rng.d6()>=4)g.mortal(t,1,unit);});
 // Frenzied Devotion — End of Any Turn: "If this unit is within 8" of your general, you can return D3 slain models to this unit."
 g.on('endTurn',()=>{const gen=g.live(owner).find(u=>u.general);if(!gen)return;for(const u of g.live(owner))if(u.name==='Bloodreavers'&&require('../geom.js').unitGap(u,gen)<=8)g.returnModels(u,g.rng.d3());});
};
