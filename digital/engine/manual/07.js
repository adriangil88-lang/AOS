'use strict';
// Texto literal — All-out Slaughter (Your Hero Phase): «Declare: Pick a friendly unit wholly within 12" of this unit to be the target. You cannot pick this unit. Effect: Add 1 to the Attacks characteristic of the target's melee weapons for the rest of the turn.»
// Texto literal — Blood Rites (Start of each battle round): «At the start of each battle round, all friendly units gain the Blood Rites passive ability that corresponds to the current battle round number (units keep all Blood Rites abilities gained in previous battle rounds). Round 1: QUICKENING BLOODLUST - Add 1 to run rolls for this unit. Round 2: HEADLONG FURY - Add 1 to charge rolls for this unit. Round 3: ZEALOT'S RAGE - Add 1 to hit rolls for combat attacks made by this unit. Round 4: SLAUGHTERER'S STRENGTH - Add 1 to wound rolls for combat attacks made by this unit.»
// Texto literal — Murderous Epiphany (Once Per Battle, Your Hero Phase): «Effect: All friendly units gain the Blood Rites passive ability they would have gained at the start of the next battle round (they keep this ability for the rest of the battle, but they do not gain it for a second time at the start of the next battle round).»
// 07 Daughters of Khaine — Heartflayers Troupe. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>G.gap(m,mm)<=r));
 // Blood Rites — Start of each battle round: «At the start of each battle round, all friendly units gain the Blood Rites passive ability that corresponds to the current battle round number (units keep all Blood Rites abilities gained in previous battle rounds). Round 1: QUICKENING BLOODLUST - Add 1 to run rolls for this unit. Round 2: HEADLONG FURY - Add 1 to charge rolls for this unit. Round 3: ZEALOT'S RAGE - Add 1 to hit rolls for combat attacks made by this unit. Round 4: SLAUGHTERER'S STRENGTH - Add 1 to wound rolls for combat attacks made by this unit.»
 g.rites=g.rites||{};g.rites[owner]=g.rites[owner]||[];
 const RITE=[null,{k:'run',v:1},{k:'charge',v:1},{k:'hit',v:1},{k:'wound',v:1}];
 function grant(n){if(!RITE[n]||g.rites[owner].includes(n))return; /* sólo hay Blood Rites de las rondas 1–4: en la ronda 5 (Grand Alliance/GH) no se gana ninguno */g.rites[owner].push(n);for(const u of g.units.filter(x=>x.owner===owner))g.addFx(u,{...RITE[n],until:'battle',...((RITE[n].k==='hit'||RITE[n].k==='wound')?{cond:(cx)=>cx.mode==='melee'}:{})});}
 g.on('startRound',(gg,{round})=>grant(round));
 // Murderous Epiphany — Once Per Battle, Your Hero Phase: "All friendly units gain the Blood Rites passive ability they would have gained at the start of the next battle round (...they do not gain it for a second time at the start of the next battle round)."
 if(pick()==='Murderous Epiphany')A[owner].push({name:'Murderous Epiphany',phase:'hero',who:'own',oncePerBattle:true,can:()=>g.round<4,run(){grant(g.round+1);}});
 // Blessing of Khaine — Once Per Turn (Army), Any Combat Phase (errata nov-2026), Declare: "Pick a friendly unit wholly within 12" of your general. You cannot pick your general." Effect: "Add 1 to ward rolls for that unit this phase."
 if(pick()==='Blessing of Khaine')A[owner].push({name:'Blessing of Khaine',phase:'combat',who:'any',oncePerTurnArmy:true,can:()=>!!gen()&&c().length>0,
  run(ag){const l=c();const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Blessing of Khaine')[0]:l[0];g.addFx(t,{k:'wardRoll',v:1,until:'phase'});}});
 function c(){const x=gen();return x?g.live(owner).filter(u=>u!==x&&wh(u,x,12)):[];}
 // Bathed in Blood — Passive: "Each time a model is slain by your general, Heal (1) your general."
 if(enh()==='Bathed in Blood')g.on('modelSlain',(gg,{src})=>{const x=gen();if(x&&src===x)g.heal(x,1);});
 // Fuelled by Revenge — Passive: "Add 1 to the Rend characteristic of melee weapons used by friendly Blood Stalkers units while they are wholly within 12" of your general."
 if(enh()==='Fuelled by Revenge')for(const u of g.units.filter(x=>x.owner===owner&&x.name==='Blood Stalkers'))g.addFx(u,{k:'rend',v:1,until:'battle',cond:(cx)=>cx.w&&cx.w.k==='melee'&&gen()&&wh(u,gen(),12)});
 // Flask of Shademist — Once Per Battle, Any Combat Phase: "Until the end of the phase, subtract 1 from hit rolls for attacks that target friendly units while they are wholly within 12" of your general."
 if(enh()==='Flask of Shademist')A[owner].push({name:'Flask of Shademist',phase:'combat',who:'any',oncePerBattle:true,can:()=>!!gen(),
  run(){for(const u of g.units.filter(x=>x.owner===owner))g.addFx(u,{k:'hit_against',v:-1,until:'phase',cond:()=>gen()&&wh(u,gen(),12)});}});
 // Zealous Orator — Your Hero Phase, Declare: "Pick a friendly unit wholly within 9" of your general that is not in combat. Roll a dice for each slain model from that unit." Effect: "For each 5+, you can return 1 slain model to that unit."
 if(enh()==='Zealous Orator')A[owner].push({name:'Zealous Orator',phase:'hero',who:'own',can:()=>!!gen()&&o().length>0,
  run(ag){const l=o();const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Zealous Orator')[0]:l[0];let k=0;for(let i=0;i<t.n0-t.models.length;i++)if(g.rng.d6()>=5)k++;g.returnModels(t,k);}});
 function o(){const x=gen();return x?g.live(owner).filter(u=>wh(u,x,9)&&!g.inCombat(u)&&u.models.length<u.n0):[];}
 // All-out Slaughter (Melusai Ironscale) — Your Hero Phase, Declare: "Pick a friendly unit wholly within 12" of this unit... You cannot pick this unit." Effect: "Add 1 to the Attacks characteristic of the target's melee weapons for the rest of the turn."
 g.unitAbilities['Melusai Ironscale:All-out Slaughter']={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>t!==u&&wh(t,u,12));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'All-out Slaughter')[0]:l[0];g.addFx(t,{k:'atk',v:1,until:'turn',cond:(cx)=>cx.w&&cx.w.k==='melee'});}};
 // Turned to Crystal — End of Any Turn, Declare: "Pick an enemy unit within 1" of this unit to be the target and roll a dice." Effect: "On a 2+, inflict 1 mortal damage on the target."
 g.unitAbilities['Melusai Ironscale:Turned to Crystal']={phase:'end',who:'any',run(ag,u){const l=g.live(1-owner).filter(t=>G.unitGap(u,t)<=1);if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Turned to Crystal'):l[0];if(g.rng.d6()>=2)g.mortal(t,1,u);}};
 // Heartseekers — Passive: "Shooting attacks made by this unit score critical hits on unmodified hit rolls of 5+ if this unit did not use a MOVE ability in the same turn."
 for(const u of g.units.filter(x=>x.owner===owner&&x.name==='Blood Stalkers'))g.addFx(u,{k:'crit5',flag:true,until:'battle',cond:(cx)=>cx.mode==='ranged'&&u.movedTurn!==tk()&&u.ranTurn!==tk()});
 // Doomfire — Your Hero Phase, Declare: "Pick a visible enemy unit within 12" of this unit to be the target, then make a casting roll of 2D6." Effect: "On a 6+, inflict D3 mortal damage on the target."
 g.unitAbilities['Doomfire Warlocks:Doomfire']={phase:'hero',run(ag,u){const l=g.live(1-owner).filter(t=>g.visible(u,t)&&G.unitGap(u,t)<=12);if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Doomfire'):l[0];if(g.cast(owner,u)>=6)g.mortal(t,g.rng.d3(),u);}};
 // Frenzied Fervour — Passive: "Add 1 to the Rend characteristic of this unit's melee weapons if it charged in the same turn."
 for(const u of g.units.filter(x=>x.owner===owner&&x.name==='Witch Aelves'))g.addFx(u,{k:'rend',v:1,until:'battle',cond:(cx)=>cx.w&&cx.w.k==='melee'&&u.chargedTurn===tk()});
};
