'use strict';
// 34 Seraphon — Starscale Warhost. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 const touching=(u,o)=>u.models.some(m=>require('../geom.js').objDist(o,m.x,m.y)-m.r<=0); // geometría real del objetivo (círculo o rectángulo)
 const terr=()=>g.cfg&&g.cfg.territory?g.cfg.territory(owner):null;
 // Beast of the Dark Jungles — Any Combat Phase, Declare: "Pick your general to use this ability if they are in combat." Effect: "Pick one of the following: • Gargantuan Jaws: Pick an enemy unit in combat with your general and roll a dice. If the roll exceeds that unit's Health characteristic, 1 model in that unit is slain. • Roar: Pick an enemy unit in combat with your general. Subtract D6 from that unit's control score this turn."
 A[owner].push({name:'Beast of the Dark Jungles',phase:'combat',who:'any',trait:true,can:()=>!!gen()&&g.inCombat(gen()),run(ag){const l=g.enemiesInCombat(gen());if(!l.length)return;const o=['Gargantuan Jaws','Roar'];const c=ag.choose?ag.choose(g,'Beast of the Dark Jungles',o,{}):o[0];const t=ag.pickTarget?ag.pickTarget(g,gen(),l,c):l[0];
  if(c===o[0]){if(g.rng.d6()>t.hp)g.slayModel(t,gen());}else g.addFx(t,{k:'ctl',v:-g.rng.d6(),until:'turn'});}});
 // Predatory Fighters — Once Per Phase, End of Any Turn, Declare: "Roll a dice for each enemy unit in combat with any friendly unit." Effect: "On a 3+, inflict 1 mortal damage on the unit being rolled for."
 if(pick()==='Predatory Fighters')g.on('endTurn',()=>{const l=g.live(1-owner).filter(e=>g.enemiesInCombat(e).some(f=>f.owner===owner));if(!l.length)return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Predatory Fighters',{l}))return;for(const e of l)if(!e.destroyed&&g.rng.d6()>=3)g.mortal(e,1,null);});
 // Temple-City Guardians — Passive: "Friendly units have WARD (6+) while they are wholly within friendly territory."
 if(pick()==='Temple-City Guardians')for(const u of mine())g.addFx(u,{k:'ward',v:6,until:'battle',cond:()=>{const t=terr();return t&&u.models.every(m=>t(m));}});
 // Sotek's Gaze — End of Any Turn: "Roll a dice. Add the roll to your general's control score this turn."
 if(enh()==="Sotek's Gaze")g.on('endTurn',()=>{if(gen())g.addFx(gen(),{k:'ctl',v:g.rng.d6(),until:'turn'});});
 // Ancient Strategist — Once Per Battle, Enemy Movement Phase, Declare: "Pick a friendly unit wholly within 12" of your general. You cannot pick your general." Effect: "That unit can use the 'Normal Move' ability as if it were your movement phase."
 if(enh()==='Ancient Strategist')A[owner].push({name:'Ancient Strategist',phase:'movement',who:'enemy',oncePerBattle:true,can:()=>g.active!==owner&&!!gen()&&as().length>0,run(ag){const l=as();const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Ancient Strategist')[0]:l[0];let d=ag.moveDest?ag.moveDest(g,u,g.maxMove(u),'Ancient Strategist'):null;if(!d){const c=g.centroid(u);const ob=g.objectives.filter(o=>o.ctrl!==owner).sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y))[0];d=ob?{x:ob.x,y:ob.y}:c;}g.doMove(u,'normal',d);}});
 function as(){const x=gen();return x?g.live(owner).filter(u=>u!==x&&!g.inCombat(u)&&wh(u,x,12)):[];}
 // Blade of Realities — Passive: "Add 1 to the Rend characteristic of your general's Relic Celestite Weapon."
 if(enh()==='Blade of Realities'&&gen())g.addFx(gen(),{k:'rend',v:1,until:'battle',cond:(cx)=>cx.w&&/Relic Celestite Weapon/.test(cx.w.n)});
 // Gift of Febrile Frenzy — Passive: "The Attacks characteristic of your general's Sunbolt Gauntlet is 6 instead of D6."
 if(enh()==='Gift of Febrile Frenzy'&&gen())g.addFx(gen(),{k:'atk',set:6,until:'battle',cond:(cx)=>cx.w&&/Sunbolt Gauntlet/.test(cx.w.n)});
 // Ancient Warlord — Your Hero Phase, Declare: "Pick a friendly unit wholly within 12" of this unit to be the target. You cannot pick this unit." Effect: "Until the start of your next turn, add 1 to charge rolls for the target."
 g.unitAbilities['Saurus Oldblood on Carnosaur:Ancient Warlord']={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>t!==u&&wh(t,u,12));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Ancient Warlord')[0]:l[0];g.addFx(t,{k:'charge',v:1,until:'nextturn'});}};
 // Battle Damaged — Passive: "While this unit has 10 or more damage points, the Attacks characteristic of its Carnosaur's Massive Jaws is 1."
 for(const u of mine().filter(x=>x.name==='Saurus Oldblood on Carnosaur'))g.addFx(u,{k:'atk',set:1,comp:true,until:'battle',cond:(cx)=>cx.w&&/Massive Jaws/.test(cx.w.n)&&u.dmg>=10});
 // Ordered Cohorts — Passive: "Add 1 to save rolls for this unit while it is contesting an objective you control."
 for(const u of mine().filter(x=>x.name==='Saurus Warriors'))g.addFx(u,{k:'save',v:1,until:'battle',cond:()=>g.objectives.some(o=>o.ctrl===owner&&touching(u,o))});
 // Brutal Blows — Passive: "This unit's melee weapons have Crit (2 Hits) if the target unit has 5 or more models."
 for(const u of mine().filter(x=>x.name==='Kroxigor'))g.addFx(u,{k:'crit2',flag:true,until:'battle',cond:(cx)=>cx.w&&cx.w.k==='melee'&&cx.tgt.models.length>=5});
};
