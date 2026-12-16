'use strict';
// 30 Orruk Warclans — Swampskulka Gang. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner),foes=()=>g.units.filter(u=>u.owner!==owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 // Kruleboyz Waaagh! — Once Per Battle, Any Combat Phase, Declare: "Pick your general to use this ability, then pick another friendly unit wholly within 12" of them to be the target." Effect: "Your general and the target have STRIKE-FIRST this phase."
 A[owner].push({name:'Kruleboyz Waaagh!',phase:'combat',who:'any',trait:true,oncePerBattle:true,can:()=>!!gen()&&kw().length>0,run(ag){const l=kw();const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Kruleboyz Waaagh!')[0]:l[0];for(const u of [gen(),t])g.addFx(u,{k:'sfirst',flag:true,until:'phase'});}});
 function kw(){const x=gen();return x?g.live(owner).filter(u=>u!==x&&wh(u,x,12)):[];}
 // Noisy Racke — Passive: "Subtract 1 from wound rolls for attacks made by enemy units in the first battle round."
 if(pick()==='Noisy Racke'){const nr=(e)=>g.addFx(e,{k:'wound',v:-1,until:'battle',cond:()=>g.round===1});for(const e of foes())nr(e);g.on('reinforced',(gg,{unit})=>{if(unit.owner!==owner)nr(unit);});}
 // Cover in Mud — Start of the First Battle Round, Declare: "Pick a friendly unit to use this ability." Effect: "In this battle, that unit is not visible to enemy models that are more than 12" away from it."
 if(pick()==='Cover in Mud')g.on('startRound',()=>{if(g.round!==1)return;const l=g.live(owner);if(!l.length)return;const ag=g.agents[owner];const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Cover in Mud')[0]:l[0];g.addFx(u,{k:'cloak',flag:true,until:'battle'});});
 // Egomaniak — Passive: "If any other friendly units are within your general's combat range, before you allocate a damage point to your general, roll a dice. On a 4+, you must allocate that damage point to one of those units instead."
 if(enh()==='Egomaniak'&&gen())g.addFx(gen(),{k:'egomaniak',flag:true,until:'battle'});
 // Mork's Eye Pebble — Once Per Battle, Enemy Movement Phase: "In the next shooting phase, friendly units have WARD (5+) while they are wholly within 12" of your general."
 if(enh()==="Mork's Eye Pebble")A[owner].push({name:"Mork's Eye Pebble",phase:'movement',who:'enemy',oncePerBattle:true,can:()=>g.active!==owner&&!!gen(),run(){for(const u of mine())g.addFx(u,{k:'ward',v:5,until:'turn',cond:()=>g.phase==='shooting'&&gen()&&!gen().destroyed&&wh(u,gen(),12)});}});
 // Kunnin' Plan — Once Per Turn, Your Hero Phase, Declare: "Pick a friendly unit wholly within 12" of your general." Effect: "If that unit uses a RETREAT ability this turn, no mortal damage is inflicted on it and it can still use SHOOT and/or CHARGE abilities later in the turn."
 if(enh()==="Kunnin' Plan")A[owner].push({name:"Kunnin' Plan",phase:'hero',who:'own',oncePerTurn:true,can:()=>!!gen()&&kw().length+1>0,run(ag){const l=g.live(owner).filter(u=>wh(u,gen(),12));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,"Kunnin' Plan")[0]:l[0];for(const k of ['noRetreatMortal','retreatThenShoot','retreatThenCharge'])g.addFx(t,{k,flag:true,until:'turn'});}});
 // Eye-Biter Ash — Once Per Battle, Any Combat Phase, Declare: "Pick an enemy unit in combat with your general and roll a dice." Effect: "On a 1-4, subtract 1 from hit rolls for attacks made by that unit for the rest of the phase. On a 5+, subtract 1 from hit rolls for attacks made by that unit for the rest of the battle."
 if(enh()==='Eye-Biter Ash')A[owner].push({name:'Eye-Biter Ash',phase:'combat',who:'any',oncePerBattle:true,can:()=>!!gen()&&g.enemiesInCombat(gen()).length>0,run(ag){const l=g.enemiesInCombat(gen());const t=ag.pickTarget?ag.pickTarget(g,gen(),l,'Eye-Biter Ash'):l[0];g.addFx(t,{k:'hit',v:-1,until:g.rng.d6()>=5?'battle':'phase'});}});
 // All Part of da Plan — Your Hero Phase, Declare: "Pick a friendly unit wholly within 9" of this unit to be the target. You cannot pick this unit." Effect: "Add 3 to the target's control score until the start of your next turn."
 g.unitAbilities['Killaboss on Great Gnashtoof:All Part of da Plan']={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>t!==u&&wh(t,u,9));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'All Part of da Plan')[0]:l[0];g.addFx(t,{k:'ctl',v:3,until:'nextturn'});}};
 // Skewered — Passive: "The Damage characteristic of this unit's Beast-skewer Bolts is 6 instead of D6 if the target is a MONSTER."
 for(const u of mine().filter(x=>x.name==='Beast-skewer Killbow'))g.addFx(u,{k:'dmgSet',set:6,until:'battle',cond:(cx)=>cx.w&&/Beast-skewer Bolts/.test(cx.w.n)&&cx.tgt.kw.includes('MONSTER')});
 // Breath of the Mire-drakes — Any Combat Phase, Declare: "Roll a dice for each enemy unit in combat with this unit." Effect: "On a 1, nothing happens. On a 2-5, inflict 1 mortal damage on that enemy unit. On a 6, inflict D3 mortal damage on that unit."
 g.unitAbilities['Murknob with Belcha-Banna:Breath of the Mire-drakes']={phase:'combat',who:'any',run(ag,u){for(const t of g.enemiesInCombat(u)){const r=g.rng.d6();if(r===6)g.mortal(t,g.rng.d3(),u);else if(r>=2)g.mortal(t,1,u);}}};
 // Scare Taktikz — Any Combat Phase: "Roll a dice. On a 3+, subtract 1 from hit rolls for attacks that target this unit this phase. This ability has no effect on attacks made by HEROES."
 g.unitAbilities['Gutrippaz:Scare Taktikz']={phase:'combat',who:'any',run(ag,u){if(g.rng.d6()>=3)g.addFx(u,{k:'hit_against',v:-1,until:'phase',cond:(cx)=>!cx.att.kw.includes('HERO')});}};
 // Pick 'Em Off — Passive: "Add 1 to hit rolls for this unit's shooting attacks if it has not used a MOVE ability this turn."
 for(const u of mine().filter(x=>x.name==='Man-skewer Boltboyz'))g.addFx(u,{k:'hit',v:1,until:'battle',cond:(cx)=>cx.mode==='ranged'&&u.movedTurn!==tk()});
};
