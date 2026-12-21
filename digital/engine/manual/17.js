'use strict';
// Texto literal — Royal Imperative (Once Per Battle (Army), Any Combat Phase): «You can only use this ability in the third battle round. Effect: Pick 1 of the following effects to apply for the rest of the battle round: • Into Them!: Friendly units have STRIKE-FIRST. • Strike Sure: Friendly units' melee weapons have Crit (Mortal).»
// 17 Idoneth Deepkin — Akhelian Tide Guard. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 // Royal Imperative — Once Per Battle (Army), Any Combat Phase: "You can only use this ability in the third battle round. Effect: Pick 1 of the following effects to apply for the rest of the battle round: Into Them!: Friendly units have STRIKE-FIRST. Strike Sure: Friendly units' melee weapons have Crit (Mortal)."
 A[owner].push({name:'Royal Imperative',phase:'combat',who:'any',oncePerBattle:true,trait:true,can:()=>g.round===3,run(ag){const o=['Into Them!','Strike Sure'];const c=ag.choose?ag.choose(g,'Royal Imperative',o,{}):o[0];
  for(const u of mine()){if(c===o[0])g.addFx(u,{k:'sfirst',flag:true,until:'round'});else g.addFx(u,{k:'critMortal',flag:true,until:'round',cond:(cx)=>cx.w&&cx.w.k==='melee'});}}});
 g.on('endRound',()=>{for(const u of g.units)u.fx=u.fx.filter(f=>f.until!=='round');});
 // The Spear of Asphoren — Once Per Turn (Army), Any Charge Phase, Declare: "Pick a friendly unit that is not in combat to use this ability." Effect: "Add 1 to charge rolls for that unit for the rest of the turn."
 if(pick()==='The Spear of Asphoren')A[owner].push({name:'The Spear of Asphoren',phase:'charge',who:'any',oncePerTurn:true,can:()=>g.live(owner).some(u=>!g.inCombat(u)),run(ag){const l=g.live(owner).filter(u=>!g.inCombat(u));g.addFx(ag.pickUnits?ag.pickUnits(g,owner,l,1,'The Spear of Asphoren')[0]:l[0],{k:'charge',v:1,until:'turn'});}});
 // The Shield of Ulchiss — Once Per Turn (Army), Your Movement Phase, Declare: "Pick a friendly unit in combat to use this ability." Effect: "For the rest of the turn, each time that unit uses a RETREAT ability, no mortal damage is inflicted on it."
 if(pick()==='The Shield of Ulchiss')A[owner].push({name:'The Shield of Ulchiss',phase:'movement',who:'own',oncePerTurn:true,can:()=>g.live(owner).some(u=>g.inCombat(u)),run(ag){const l=g.live(owner).filter(u=>g.inCombat(u));g.addFx(ag.pickUnits?ag.pickUnits(g,owner,l,1,'The Shield of Ulchiss')[0]:l[0],{k:'noRetreatMortal',flag:true,until:'turn'});}});
 // Dutiful Souls — Once Per Battle, Your Hero Phase, Declare: "Pick a friendly unit wholly within 12" of your general to be the target." Effect: "You can return 1 slain model to the target unit. If the target is an INFANTRY unit, you can return D3 slain models to it instead."
 if(enh()==='Dutiful Souls')A[owner].push({name:'Dutiful Souls',phase:'hero',who:'own',oncePerBattle:true,can:()=>!!gen()&&ds().length>0,run(ag){const l=ds();const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Dutiful Souls')[0]:l[0];g.returnModels(t,t.kw.includes('INFANTRY')?g.rng.d3():1);}});
 function ds(){const x=gen();return x?g.live(owner).filter(u=>wh(u,x,12)&&u.models.length<u.n0):[];}
 // Shimmering Amulet — Passive: "Your general has WARD (5+)."
 if(enh()==='Shimmering Amulet'&&gen())g.addFx(gen(),{k:'ward',v:5,until:'battle'});
 // Voltaic Charge — Passive: "Your general's Akhelian Royal Weapons have Charge (+1 Damage)."
 if(enh()==='Voltaic Charge'&&gen())for(const w of gen().weapons)if(/Akhelian Royal Weapons/i.test(w.n)&&!g.hasAb(w,'Charge (+1 Damage)'))w.ab=(w.ab&&w.ab!=='-'?w.ab+', ':'')+'Charge (+1 Damage)';
 // Soul Stealer — End of Any Turn: "If your general is in combat, Heal (D3) your general."
 if(enh()==='Soul Stealer')g.on('endTurn',()=>{const x=gen();if(x&&g.inCombat(x))g.heal(x,g.rng.d3());});
 // Raiders' Resolve — Your Hero Phase, Declare: "Pick another friendly unit wholly within this unit's combat range to be the target." Effect: "Roll a dice. On a 3+, add 1 to save rolls for the target until the start of your next turn."
 g.unitAbilities["Akhelian King:Raiders' Resolve"]={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>t!==u&&wh(t,u,3));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,"Raiders' Resolve")[0]:l[0];if(g.rng.d6()>=3)g.addFx(t,{k:'save',v:1,until:'nextturn'});}};
 // Wave Rider — Any Charge Phase, Declare: "If this unit charged this phase, pick an enemy unit within 1" of it to be the target." Effect: "Roll a D3. On a 2+, inflict an amount of mortal damage on the target equal to the roll."
 g.unitAbilities['Akhelian King:Wave Rider']={phase:'charge',who:'any',run(ag,u){if(u.chargedTurn!==tk())return;const l=g.live(1-owner).filter(t=>G.unitGap(u,t)<=1);if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Wave Rider'):l[0];const r=g.rng.d3();if(r>=2)g.mortal(t,r,u);}};
 // Biovoltaic Blast — Once Per Battle, Any Charge Phase, Declare: "If this unit charged this phase, pick an enemy unit within 1" of it to be the target." Effect: "Roll a number of dice equal to the number of models in this unit. Add 1 to each roll if there are more models in the target unit than this unit. For each 3+, inflict 1 mortal damage on the target."
 g.unitAbilities['Akhelian Morrsarr Guard:Biovoltaic Blast']={phase:'charge',who:'any',oncePerBattle:true,run(ag,u){if(u.chargedTurn!==tk())return;const l=g.live(1-owner).filter(t=>G.unitGap(u,t)<=1);if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Biovoltaic Blast'):l[0];const b=t.models.length>u.models.length?1:0;let k=0;for(let i=0;i<u.models.length;i++)if(g.rng.d6()+b>=3)k++;if(k)g.mortal(t,k,u);}};
 // Biovoltaic Barrier — Once Per Battle, Any Combat Phase, Declare: "Pick an enemy unit in combat with this unit to be the target." Effect: "Roll a dice. On a 3+, subtract 1 from the Attacks characteristic of the target's weapons for the rest of the turn."
 g.unitAbilities['Akhelian Ishlaen Guard:Biovoltaic Barrier']={phase:'combat',who:'any',oncePerBattle:true,run(ag,u){const l=g.enemiesInCombat(u);if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Biovoltaic Barrier'):l[0];if(g.rng.d6()>=3)g.addFx(t,{k:'atk',v:-1,until:'turn'});}};
 // Strike on the Move — Passive: "This unit can use SHOOT abilities even if it used a RUN or RETREAT ability in the same turn."
 for(const u of mine().filter(x=>x.name==='Namarti Reavers')){g.addFx(u,{k:'runThenShoot',flag:true,until:'battle'});g.addFx(u,{k:'retreatThenShoot',flag:true,until:'battle'});}
};
