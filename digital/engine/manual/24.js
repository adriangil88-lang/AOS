'use strict';
// 24 Maggotkin of Nurgle — Bubonic Cell. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};g.cycle=g.cycle||[0,0];
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner),foes=()=>g.units.filter(u=>u.owner!==owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 const near=(u,T,r)=>u.models.some(m=>{const dx=Math.max(T.x0-m.x,0,m.x-T.x1),dy=Math.max(T.y0-m.y,0,m.y-T.y1);return Math.hypot(dx,dy)-m.r<=r;});
 const cyc=(n)=>g.cycle[owner]===n;
 // Cycle of Corruption — Start of battle round: "If it is the first battle round, roll a dice to determine which CYCLE ability can be used this battle round (1-4; if you roll a 5 or 6, roll again). If it is not the first battle round, the next CYCLE ability in the sequence (1→2→3→4→1) is used this battle round instead of any previous CYCLE abilities."
 g.on('startRound',()=>{if(g.round===1||!g.cycle[owner]){let d;do{d=g.roll?g.roll(owner,'cycle',1):g.rng.d6();}while(d>=5);g.cycle[owner]=d;}else g.cycle[owner]=g.cycle[owner]%4+1;g.say&&g.say(`Cycle of Corruption: ${['','Numberless Pests','Plague of Misery','Burgeoning Filth','Nauseous Revulsion'][g.cycle[owner]]}`);});
 // 1. Numberless Pests — Passive: "Subtract 1 from hit rolls for attacks that target friendly units."
 for(const u of mine())g.addFx(u,{k:'hit_against',v:-1,until:'battle',cond:()=>cyc(1)});
 const cyc4=(e)=>{
  // 2. Plague of Misery — Passive: "While enemy units are within 6" of any friendly units, they cannot use abilities that heal or return slain models to a unit."
  g.addFx(e,{k:'noHeal',flag:true,until:'battle',cond:()=>cyc(2)&&mine().some(f=>!f.destroyed&&G.unitGap(e,f)<=6)});
  // 3. Burgeoning Filth — Passive: "Subtract 3 from the control scores of enemy units while they are in combat with any friendly units."
  g.addFx(e,{k:'ctl',v:()=>cyc(3)&&g.enemiesInCombat(e).some(f=>f.owner===owner)?-3:0,until:'battle'});
  // 4. Nauseous Revulsion — Passive: "Subtract 1 from charge rolls for enemy units."
  g.addFx(e,{k:'charge',v:-1,until:'battle',cond:()=>cyc(4)});};
 for(const e of foes())cyc4(e);g.on('reinforced',(gg,{unit})=>{if(unit.owner!==owner)cyc4(unit);});
 // Corruption of the Land — Once Per Turn (Army), End of Your Turn, Declare: "Pick a terrain feature, then roll a dice for each enemy unit within 3" of that terrain feature." Effect: "On a 4+, inflict D3 mortal damage on that enemy unit."
 if(pick()==='Corruption of the Land')g.on('endTurn',(gg,{player})=>{if(player!==owner||!g.terrain.length)return;const ag=g.agents[owner];
  const opts=g.terrain.map((T,i)=>({T,i,n:foes().filter(e=>!e.destroyed&&near(e,T,3)).length})).filter(o=>o.n>0);if(!opts.length)return;
  const o=ag.choose?ag.choose(g,'Corruption of the Land',opts,{}):opts.sort((a,b)=>b.n-a.n)[0];if(!o||(ag.decide&&!ag.decide(g,'Corruption of the Land',{o})))return;
  for(const e of foes().filter(e=>!e.destroyed&&near(e,o.T,3)))if(g.rng.d6()>=4)g.mortal(e,g.rng.d3(),null);});
 // Putrefied Ground — Once Per Battle, Enemy Hero Phase: "For the rest of the turn: • Subtract 1 from the Move characteristic of enemy units. • Subtract 1 from run rolls for enemy units."
 if(pick()==='Putrefied Ground')A[owner].push({name:'Putrefied Ground',phase:'hero',who:'enemy',oncePerBattle:true,can:()=>g.active!==owner,run(){for(const e of foes()){g.addFx(e,{k:'move',v:-1,until:'turn'});g.addFx(e,{k:'run',v:-1,until:'turn'});}}});
 // Unnatural Vitality — Passive: "Your general has WARD (4+)."
 if(enh()==='Unnatural Vitality'&&gen())g.addFx(gen(),{k:'ward',v:4,until:'battle'});
 // Subcutaneous Suppuration — Passive: "Subtract 1 from wound rolls for attacks that target your general."
 if(enh()==='Subcutaneous Suppuration'&&gen())g.addFx(gen(),{k:'wound_against',v:-1,until:'battle'});
 // Gaseous Emanation — Once Per Battle, Any Combat Phase, Declare: "Pick an enemy unit within your general's combat range to be the target." Effect: "The target has STRIKE-LAST for the rest of the turn."
 if(enh()==='Gaseous Emanation')A[owner].push({name:'Gaseous Emanation',phase:'combat',who:'any',oncePerBattle:true,can:()=>!!gen()&&g.enemiesInCombat(gen()).length>0,run(ag){const l=g.enemiesInCombat(gen());const t=ag.pickTarget?ag.pickTarget(g,gen(),l,'Gaseous Emanation'):l[0];g.addFx(t,{k:'slast',flag:true,until:'turn'});}});
 // Overripe Death's Heads — Your Shooting Phase, Declare: "If your general is not in combat, pick a visible enemy unit within 7" of them to be the target." Effect: "Roll a dice. On a 4+, inflict 1 mortal damage on the target."
 if(enh()==='Overripe Death\'s Heads')A[owner].push({name:"Overripe Death's Heads",phase:'shooting',who:'own',can:()=>!!gen()&&!g.inCombat(gen())&&odh().length>0,run(ag){const l=odh();const t=ag.pickTarget?ag.pickTarget(g,gen(),l,"Overripe Death's Heads"):l[0];if(g.rng.d6()>=4)g.mortal(t,1,gen());}});
 function odh(){const x=gen();return x?g.live(1-owner).filter(t=>g.visible(x,t)&&G.unitGap(x,t)<=7):[];}
 // Fleshy Abundance — Your Hero Phase, Declare: "Pick a friendly unit wholly within 12" of this unit to be the target, then make a casting roll of 2D6." Effect: "On a 6+, subtract 1 from wound rolls for attacks that target that friendly unit until the start of your next turn."
 g.unitAbilities['Rotbringer Sorcerer:Fleshy Abundance']={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>wh(t,u,12));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Fleshy Abundance')[0]:l[0];if(g.cast(owner,u)>=6)g.addFx(t,{k:'wound_against',v:-1,until:'nextturn'});}};
 // Endless Swarm — End of Any Turn, Declare: "Heal (D3) this unit."
 g.unitAbilities['Nurglings:Endless Swarm']={phase:'end',who:'any',run(ag,u){if(g.fx(u,'noHeal',{}).has)return;g.heal(u,g.rng.d3());}};
 // Attention Seekers — Any Charge Phase, Declare: "If this unit charged this phase, pick an enemy unit in combat with it to be the target." Effect: "Roll a D3. On a 2+, inflict an amount of mortal damage on the target equal to the roll."
 g.unitAbilities['Beast of Nurgle:Attention Seekers']={phase:'charge',who:'any',run(ag,u){if(u.chargedTurn!==tk())return;const l=g.enemiesInCombat(u);if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Attention Seekers'):l[0];const r=g.rng.d3();if(r>=2)g.mortal(t,r,u);}};
 // Bilewood Stilts — Passive: "No mortal damage is inflicted on this unit when it uses RETREAT abilities."
 for(const u of mine().filter(x=>x.name==='Rotmire Creed'))g.addFx(u,{k:'noRetreatMortal',flag:true,until:'battle'});
};
