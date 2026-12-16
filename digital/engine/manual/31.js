'use strict';
// 31 Ossiarch Bonereapers — Kavalos Vanguard. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 const near=(g0,r)=>g0?g.live(owner).filter(u=>g.visible(g0,u)&&wh(u,g0,r)):[];
 // Calculated Feint — Passive: "No mortal damage is inflicted on friendly CAVALRY units by RETREAT abilities."
 for(const u of mine().filter(x=>x.kw.includes('CAVALRY')))g.addFx(u,{k:'noRetreatMortal',flag:true,until:'battle'});
 // Kavalos Lance — Once Per Turn (Army), Your Hero Phase, Declare: "Pick a friendly unit to be the target." Effect: "For the rest of the turn, the target can pass across enemy models as if it had FLY."
 A[owner].push({name:'Kavalos Lance',phase:'hero',who:'own',trait:true,oncePerTurnArmy:true,can:()=>g.live(owner).length>0,run(ag){const l=g.live(owner);const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Kavalos Lance')[0]:l[0];g.addFx(t,{k:'flyMove',flag:true,until:'turn'});}});
 // Feigned Retreat — Once Per Battle, Your Movement Phase: "For the rest of the turn, friendly units can use CHARGE abilities even if they used a RETREAT ability in the same turn."
 if(pick()==='Feigned Retreat')A[owner].push({name:'Feigned Retreat',phase:'movement',who:'own',oncePerBattle:true,can:()=>true,run(){for(const u of mine())g.addFx(u,{k:'retreatThenCharge',flag:true,until:'turn'});}});
 // Reinforced Constructs — Once Per Battle, Any Combat Phase, Declare: "Pick a friendly unit to be the target." Effect: "The target has WARD (5+) for the rest of the turn."
 if(pick()==='Reinforced Constructs')A[owner].push({name:'Reinforced Constructs',phase:'combat',who:'any',oncePerBattle:true,can:()=>g.live(owner).length>0,run(ag){const l=g.live(owner);const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Reinforced Constructs')[0]:l[0];g.addFx(t,{k:'ward',v:5,until:'turn'});}});
 // Mighty Archaeossian — Passive: "Your general has WARD (5+)."
 if(enh()==='Mighty Archaeossian'&&gen())g.addFx(gen(),{k:'ward',v:5,until:'battle'});
 // Murderous Blade — Passive: "Your general's Commander's Blade has Crit (2 Hits)."
 if(enh()==='Murderous Blade'&&gen())g.addFx(gen(),{k:'crit2',flag:true,until:'battle',cond:(cx)=>cx.w&&/Commander's Blade/.test(cx.w.n)});
 // Imperious Commander — Your Movement Phase, Declare: "Pick a visible friendly unit wholly within 12" of your general to be the target." Effect: "Roll a dice. On a 3+, add 2" to the target's Move characteristic for the rest of the turn."
 if(enh()==='Imperious Commander')A[owner].push({name:'Imperious Commander',phase:'movement',who:'own',can:()=>!!gen()&&near(gen(),12).length>0,run(ag){const l=near(gen(),12);const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Imperious Commander')[0]:l[0];if(g.rng.d6()>=3)g.addFx(t,{k:'move',v:2,until:'turn'});}});
 // Cold Savagery — Any Combat Phase, Declare: "If your general has not charged this turn and is in combat, pick a visible friendly unit wholly within 12" of them to be the target." Effect: "Roll a dice. On a 3+, add 1 to the Rend characteristic of the target's melee weapons, including Companion weapons, for the rest of the turn."
 if(enh()==='Cold Savagery')A[owner].push({name:'Cold Savagery',phase:'combat',who:'any',can:()=>!!gen()&&gen().chargedTurn!==tk()&&g.inCombat(gen())&&near(gen(),12).length>0,run(ag){const l=near(gen(),12);const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Cold Savagery')[0]:l[0];if(g.rng.d6()>=3)g.addFx(t,{k:'rend',v:1,comp:true,until:'turn',cond:(cx)=>cx.w&&cx.w.k==='melee'});}});
 // Signal the Advance — Your Hero Phase, Declare: "Pick a visible friendly unit wholly within 12" of this unit to be the target." Effect: "Roll a dice. On a 3+, add 1 to charge rolls for the target for the rest of the turn."
 g.unitAbilities['Liege-Kavalos:Signal the Advance']={phase:'hero',run(ag,u){const l=near(u,12);if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Signal the Advance')[0]:l[0];if(g.rng.d6()>=3)g.addFx(t,{k:'charge',v:1,until:'turn'});}};
 // Bone-deep Savagery — Any Movement Phase: "This unit can move 3". If it can move into combat, it must. If it was in combat at the start of the move, it must end that move in combat."
 g.unitAbilities['Teratic Cohort:Bone-deep Savagery']={phase:'movement',who:'any',run(ag,u){const inC=g.inCombat(u);let d=ag.moveDest?ag.moveDest(g,u,3,'Bone-deep Savagery'):null;if(!d){const e=g.live(1-owner).sort((a,b)=>G.unitGap(u,a)-G.unitGap(u,b))[0];if(!e)return;d=g.centroid(e);}
  if(!inC){const e0=g.live(1-owner).sort((a,b)=>G.unitGap(u,a)-G.unitGap(u,b))[0];if(e0&&G.unitGap(u,e0)<=6)d=g.centroid(e0);} // «If it can move into combat, it must»
  const from=u.models.map(m=>({x:m.x,y:m.y,r:m.r}));const dist=g.translate(u,d,3,inC?'mustCombat':'free');if(dist>0)g.emit('moved',{unit:u,from,kind:'savagery'});}};
 // Wheel About — Any Combat Phase: "If this unit charged this turn, roll a dice. On a 3+, this unit can move a distance up to its Move characteristic. It can move through the combat ranges of enemy units but cannot end that move in combat."
 g.unitAbilities['Kavalos Deathriders:Wheel About']={phase:'combat',who:'any',run(ag,u){if(u.chargedTurn!==tk())return;if(g.rng.d6()<3)return;const mv=g.maxMove(u);let d=ag.retreatDest?ag.retreatDest(g,u):null;if(!d){const e=g.live(1-owner).sort((a,b)=>G.unitGap(u,a)-G.unitGap(u,b))[0];if(!e)return;const c=g.centroid(u),q=g.centroid(e),L=Math.hypot(c.x-q.x,c.y-q.y)||1;d={x:c.x+(c.x-q.x)/L*mv,y:c.y+(c.y-q.y)/L*mv};}
  const from=u.models.map(m=>({x:m.x,y:m.y,r:m.r}));const dist=g.translate(u,d,mv,'retreat');if(dist>0)g.emit('moved',{unit:u,from,kind:'wheel'});}};
};
