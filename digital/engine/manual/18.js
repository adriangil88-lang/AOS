'use strict';
// Texto literal — Tides of Death (Passive (por ronda)): «In each battle round, all friendly units have the Tides of Death passive ability that corresponds to the current battle round number. Round 1 LOW TIDE: Subtract 1 from hit rolls for shooting attacks that target this unit. Round 2 FLOOD TIDE: This unit can use a RUN ability and still use SHOOT and/or CHARGE abilities later in the turn. Round 3 HIGH TIDE: This unit has STRIKE-FIRST. Round 4 EBB TIDE: This unit can use a RETREAT ability and still use SHOOT and/or CHARGE abilities later in the turn.»
// 18 Idoneth Deepkin — Soulraid Hunt. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 g.on('fought',(gg,{unit})=>{unit._fightT=tk();});g.on('modelSlain',(gg,{unit})=>{unit._slainT=tk();});
 // Tides of Death — Passive: "In each battle round, all friendly units have the Tides of Death passive ability that corresponds to the current battle round number. R1 LOW TIDE: Subtract 1 from hit rolls for shooting attacks that target this unit. R2 FLOOD TIDE: This unit can use a RUN ability and still use SHOOT and/or CHARGE abilities later in the turn. R3 HIGH TIDE: This unit has STRIKE-FIRST. R4 EBB TIDE: This unit can use a RETREAT ability and still use SHOOT and/or CHARGE abilities later in the turn."
 for(const u of mine()){g.addFx(u,{k:'hit_against',v:-1,until:'battle',cond:(cx)=>g.round===1&&cx.mode==='ranged'});
  for(const k of ['runThenShoot','runThenCharge'])g.addFx(u,{k,flag:true,until:'battle',cond:()=>g.round===2});
  g.addFx(u,{k:'sfirst',flag:true,until:'battle',cond:()=>g.round===3});
  for(const k of ['retreatThenShoot','retreatThenCharge'])g.addFx(u,{k,flag:true,until:'battle',cond:()=>g.round===4});}
 // Way of the Cresting Wave — Passive: "Add 1 to the Rend characteristic of melee weapons used by friendly Namarti Thralls units that charged in the same turn."
 if(pick()==='Way of the Cresting Wave')for(const u of mine().filter(x=>x.name==='Namarti Thralls'))g.addFx(u,{k:'rend',v:1,until:'battle',cond:(cx)=>cx.w&&cx.w.k==='melee'&&u.chargedTurn===tk()});
 // Ethersea Predators — Once Per Turn (Army), End of Any Turn: "Pick a friendly CAVALRY unit that used a FIGHT ability this turn. Heal (D3) that unit."
 if(pick()==='Ethersea Predators')g.on('endTurn',()=>{const l=g.live(owner).filter(u=>u.kw.includes('CAVALRY')&&u._fightT===tk()&&u.dmg>0);if(!l.length)return;const ag=g.agents[owner];const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Ethersea Predators')[0]:l[0];g.heal(u,g.rng.d3());});
 // Arch-Ritualist — Passive: "Add 1 to rolls for your general's 'Ritual of the Creeping Mist' ability."  (aplicado en la habilidad)
 const bonus=()=>enh()==='Arch-Ritualist'?1:0;
 // Steelshell Armour — Passive: "Ignore all modifiers to save rolls for your general (positive and negative)."
 if(enh()==='Steelshell Armour'&&gen())g.addFx(gen(),{k:'ignoreSaveMods',flag:true,until:'battle'});
 // Mind Flare — Once Per Battle, Any Combat Phase, Declare: "Pick an enemy unit in combat with your general." Effect: "Until the end of the phase, attacks made by that unit only score hits on unmodified hit rolls of 6."
 if(enh()==='Mind Flare')A[owner].push({name:'Mind Flare',phase:'combat',who:'any',oncePerBattle:true,can:()=>!!gen()&&g.enemiesInCombat(gen()).length>0,run(ag){const l=g.enemiesInCombat(gen());g.addFx(ag.pickTarget?ag.pickTarget(g,gen(),l,'Mind Flare'):l[0],{k:'hitOnly6',flag:true,until:'phase'});}});
 // Delicious Morsels — Your Hero Phase: "Heal (1) each friendly CAVALRY unit within your general's combat range."
 if(enh()==='Delicious Morsels')A[owner].push({name:'Delicious Morsels',phase:'hero',who:'own',can:()=>!!gen(),run(){for(const u of g.live(owner).filter(c=>c.kw.includes('CAVALRY')&&G.unitGap(gen(),c)<=3))g.heal(u,1);}});
 // Ritual of the Creeping Mist — Your Hero Phase, Declare: "Pick a visible friendly unit wholly within 12" of this unit to be the target, then roll a dice." Effect: "On a 3+, until the start of your next turn, subtract 1 from wound rolls for attacks that target that unit."
 g.unitAbilities['Isharann Soulscryer:Ritual of the Creeping Mist']={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>(t===u||g.visible(u,t))&&wh(t,u,12));const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Ritual of the Creeping Mist')[0]:l[0];const b=u.general?bonus():0;if(g.rng.d6()+b>=3)g.addFx(t,{k:'wound_against',v:-1,until:'nextturn'});}};
 // Biovoltaic Blast — Once Per Battle, Any Charge Phase, Declare: "If this unit charged this phase, pick an enemy unit within 1" of it to be the target, then roll a number of dice equal to the number of models in this unit." Effect: "For each 4-5, inflict 1 mortal damage on the target. For each 6+, inflict D3 mortal damage on the target. Add 1 to each roll if there are more models in the target unit than this unit."
 g.unitAbilities['Akhelian Morrsarr Guard:Biovoltaic Blast']={phase:'charge',who:'any',oncePerBattle:true,run(ag,u){if(u.chargedTurn!==tk())return;const l=g.live(1-owner).filter(t=>G.unitGap(u,t)<=1);if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Biovoltaic Blast'):l[0];const b=t.models.length>u.models.length?1:0;let k=0;for(let i=0;i<u.models.length;i++){const r=g.rng.d6()+b;if(r>=6)k+=g.rng.d3();else if(r>=4)k++;}if(k)g.mortal(t,k,u);}};
 // Bloodthirsty Predators — Passive: "Add 1 to the Attacks characteristic of this unit's Allopex's Ferocious Bite if it is within 6" of any damaged enemy units or if it is within 6" of any enemy units that have had any models slain in the same turn."
 for(const u of mine().filter(x=>x.name==='Akhelian Allopex'))g.addFx(u,{k:'atk',v:1,comp:true,until:'battle',cond:(cx)=>cx.w&&/Ferocious Bite/i.test(cx.w.n)&&g.live(1-owner).some(e=>G.unitGap(u,e)<=6&&(e.dmg>0||e._slainT===tk()))});
 // Sweeping Blows — Passive: "Add 1 to the Damage characteristic of this unit's Lanmari for attacks that target an enemy MONSTER."
 for(const u of mine().filter(x=>x.name==='Namarti Thralls'))g.addFx(u,{k:'dmg',v:1,until:'battle',cond:(cx)=>cx.w&&/Lanmari/i.test(cx.w.n)&&cx.tgt&&cx.tgt.kw.includes('MONSTER')});
};
