'use strict';
// Texto literal — Savagery Upon Savagery (Once Per Battle, Any Combat Phase): «Declare: Pick a friendly unit in combat with an enemy unit that has any melee weapons with a higher Attacks characteristic than any of the friendly unit's melee weapons to be the target. Effect: For the rest of the turn, add 1 to the Attacks characteristic of the target's melee weapons. If the target is a HERO, add D3 to the Attacks characteristic of its melee weapons instead.»
// 04 Blades of Khorne — Fangs of the Blood God. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.quarry=g.quarry||[null,null];
 const key=()=>`${g.round}.${g.turn}.${g.phase}`,tkey=()=>`${g.round}.${g.turn}`;
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general);
 g.on('damaged',(gg,{unit,src})=>{unit._dmgPh=key();});
 // «any damage points were allocated to any enemy units by your general's combat attacks» → solo ataques de combate (afterFight del general con daño causado)
 g.on('afterFight',(gg,{unit,dealt})=>{if(unit.owner===owner&&unit.general&&dealt>0)g._genDmg=tkey();});
 // The Quarry (tarjeta oficial v7.1.0) — Start of Battle Round, Effect: "If no enemy units are the quarry, pick an enemy unit to be the quarry (you can pick an enemy unit in reserve)."
 g.on('startRound',()=>{const q=g.quarry[owner];if(q&&!q.destroyed)return;const hs=g.units.filter(u=>u.owner!==owner&&!u.destroyed);if(!hs.length){g.quarry[owner]=null;return;}g.quarry[owner]=g.agents[owner].pickTarget?g.agents[owner].pickTarget(g,gen()||hs[0],hs,'The Quarry'):hs[0];});
 // Blood-Drenched — Once Per Turn, End of Any Turn, Declare: "Pick a friendly unit that slew any enemy models using a FIGHT ability this turn to be the target." Effect: "For the rest of the battle, the target's melee weapons have Crit (Mortal)."
 g.on('modelSlain',(gg,{src})=>{if(src&&src.owner===owner&&g.phase==='combat')src._slewTurn=tkey();});
 g.on('endTurn',()=>{if(g._bdTurn===tkey())return;const c=g.live(owner).filter(u=>u._slewTurn===tkey()&&!u.bloodDrenched);if(!c.length)return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Blood-Drenched',{c}))return;const u=ag.pickUnits?ag.pickUnits(g,owner,c,1,'Blood-Drenched')[0]:c[0];g._bdTurn=tkey();u.bloodDrenched=true;for(const w of u.weapons)if(w.k==='melee'&&!g.hasAb(w,'Crit (Mortal)'))w.ab=(w.ab&&w.ab!=='-'?w.ab+', ':'')+'Crit (Mortal)';});
 // The Scent of Blood — Passive: "Add 1 to hit rolls for combat attacks that target an enemy unit that had any damage points allocated to it this phase."
 if(pick()==='The Scent of Blood')for(const u of g.units.filter(x=>x.owner===owner))g.addFx(u,{k:'hit',v:1,until:'battle',cond:(c)=>c.mode==='melee'&&c.tgt&&c.tgt._dmgPh===key()});
 // Savagery Upon Savagery (tarjeta oficial v7.1.0) — Once Per Battle, Any Combat Phase, Declare: "Pick a friendly unit in combat to be the target." Effect: "For the rest of the turn, add 1 to the Attacks characteristic of the target's melee weapons. If the target is a HERO, add D3 ... instead."
 if(pick()==='Savagery Upon Savagery')A[owner].push({name:'Savagery Upon Savagery',phase:'combat',who:'any',oncePerBattle:true,
  can:()=>g.live(owner).some(u=>g.enemiesInCombat(u).length),
  run(ag){const c=g.live(owner).filter(u=>g.enemiesInCombat(u).length);const u=ag.pickUnits?ag.pickUnits(g,owner,c,1,'Savagery Upon Savagery')[0]:c[0];const v=u.kw.includes('HERO')?g.rng.d3():1;g.addFx(u,{k:'atk',v,until:'turn',cond:(c2)=>c2.w&&c2.w.k==='melee'});}});
 // Sustained by Gore (tarjeta oficial v7.1.0) — End of Any Turn: "If any enemy models were slain by your general's combat attacks this turn, Heal (D3) your general."
 if(enh()==='Sustained by Gore'){g.on('modelSlain',(gg,{src})=>{if(src&&src.owner===owner&&src.general&&g.phase==='combat')g._genSlew=tkey();});g.on('endTurn',()=>{const x=gen();if(x&&g._genSlew===tkey())g.heal(x,g.rng.d3());});}
 // Evasive Hunter — Passive: "Subtract 1 from hit rolls and wound rolls for shooting attacks that target your general."
 if(enh()==='Evasive Hunter'){const x=gen();if(x){g.addFx(x,{k:'hit_against',v:-1,until:'battle',cond:(c)=>c.mode==='ranged'});g.addFx(x,{k:'wound_against',v:-1,until:'battle',cond:(c)=>c.mode==='ranged'});}}
 // Killing Pounce — Once Per Battle, Any Charge Phase: "For the rest of the turn, when making charge rolls for your general, you can roll an additional dice, to a maximum of 3, but if you do, they must finish that charge in combat with the quarry."
 if(enh()==='Killing Pounce')A[owner].push({name:'Killing Pounce',phase:'charge',who:'any',oncePerBattle:true,can:()=>!!gen()&&!!g.quarry[owner],
  run(){const x=gen();g.addFx(x,{k:'chargeDice',v:1,until:'turn',cond:(c)=>c.target===g.quarry[owner]});}});
 // Furious Bites — End of Any Turn: "If your general is in combat with the quarry, inflict D3 mortal damage on the quarry."
 if(enh()==='Furious Bites')g.on('endTurn',()=>{const x=gen(),q=g.quarry[owner];if(x&&q&&!q.destroyed&&g.enemiesInCombat(x).includes(q))g.mortal(q,g.rng.d3(),x);});
 g.unitAbilities=g.unitAbilities||{};
 // Stalk the Prey (Karanak) — Any Hero Phase: "This unit can move D6". It cannot end that move in combat unless it was in combat at the start of that move and, if there is an enemy quarry on the battlefield, it must end that move closer to the quarry."
 g.unitAbilities['Karanak:Stalk the Prey']={phase:'hero',who:'any',run(ag,u){const d=g.rng.d6();const q=g.quarry[owner];const was=g.inCombat(u);let dest=ag.moveDest?ag.moveDest(g,u,d):g.centroid(u);if(q&&!q.destroyed&&!q.reserve){const c=g.centroid(u),qc=g.centroid(q),L=Math.hypot(qc.x-c.x,qc.y-c.y)||1,s=Math.min(d,L);dest={x:c.x+(qc.x-c.x)/L*s,y:c.y+(qc.y-c.y)/L*s};}g.translate(u,dest,d,was?'retreatless':'noCombatEnd');}};
 // Unflagging Hunters (Flesh Hounds) — Passive: "Add 1 to charge rolls for this unit."
 for(const u of g.units.filter(x=>x.owner===owner&&x.name==='Flesh Hounds'))g.addFx(u,{k:'charge',v:1,until:'battle'});
 // Pack Hunters (Claws of Karanak) — Passive, Declare: "Pick an enemy unit in combat with both this unit and a friendly Flesh Hounds unit to be the target." Effect: "For the rest of the turn, this unit's combat attacks that target that enemy unit score critical hits on unmodified hit rolls of 5+."
 g.on('startFight',(gg,{unit})=>{if(unit.owner!==owner||unit.name!=='Claws of Karanak')return;const fh=g.live(owner).filter(x=>x.name==='Flesh Hounds');const c=g.enemiesInCombat(unit).filter(e=>fh.some(h=>g.enemiesInCombat(h).includes(e)));if(!c.length)return;const t=g.agents[owner].pickTarget?g.agents[owner].pickTarget(g,unit,c,'Pack Hunters'):c[0];g.addFx(unit,{k:'crit5',flag:true,until:'turn',cond:(cx)=>cx.tgt===t});});
};
