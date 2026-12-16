'use strict';
// 19 Kharadron Overlords — Grundstok Trailblazers. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 const gunhaulers=()=>g.live(owner).filter(u=>u.name==='Grundstok Gunhauler');
 // Gunhauler Escort — Passive: "Subtract 1 from hit rolls for attacks that target friendly KHARADRON OVERLORDS INFANTRY units while they are wholly within 6" of a friendly Grundstok Gunhauler."
 for(const u of mine().filter(x=>x.kw.includes('INFANTRY')))g.addFx(u,{k:'hit_against',v:-1,until:'battle',cond:()=>gunhaulers().some(h=>wh(u,h,6))});
 // Rapid Relocation — Once Per Battle (Army), Your Movement Phase, Declare: "Pick a friendly unit with FLY to be the target." Effect: "Remove the target from the battlefield and set it up again anywhere on the battlefield more than 6" from all enemy units. The target cannot use CHARGE abilities this turn."
 if(pick()==='Rapid Relocation')A[owner].push({name:'Rapid Relocation',phase:'movement',who:'own',oncePerBattle:true,can:()=>g.live(owner).some(u=>u.kw.includes('FLY')),
  run(ag){const l=g.live(owner).filter(u=>u.kw.includes('FLY'));const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Rapid Relocation')[0]:l[0];const foes=g.live(1-owner);for(let i=0;i<900;i++){const p=ag.deployPoint?ag.deployPoint(g,u,i):{x:1+(i*37)%28,y:1+((i*53)%20)};const tmp={models:G.formation(u.models.length,u.r,p.x,p.y)};if(tmp.models.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=g.W-m.r&&m.y<=g.H-m.r)&&foes.every(e=>G.unitGap(tmp,e)>6)&&!g.overlapAny(u,tmp.models)){u.models=tmp.models;g.addFx(u,{k:'noCharge',flag:true,until:'turn'});return;}}}});
 // Propeller Downdraught — Passive: "Subtract 1 from charge rolls for enemy units while they are within 9" of a friendly Grundstok Gunhauler."
 if(pick()==='Propeller Downdraught'){const pd=(e)=>g.addFx(e,{k:'charge',v:-1,until:'battle',cond:()=>gunhaulers().some(h=>G.unitGap(e,h)<=9)});for(const e of g.units.filter(x=>x.owner!==owner))pd(e);g.on('reinforced',(gg,{unit})=>{if(unit.owner!==owner)pd(unit);});}
 // Emergency Fuel Injection Pods — Once Per Battle (Army), Any Combat Phase: "Your general has STRIKE-FIRST for the rest of the turn."
 if(enh()==='Emergency Fuel Injection Pods')A[owner].push({name:'Emergency Fuel Injection Pods',phase:'combat',who:'any',oncePerBattle:true,can:()=>!!gen(),run(){g.addFx(gen(),{k:'sfirst',flag:true,until:'turn'});}});
 // Prospector and Pioneer — Passive: "Add 2 to your general's control score."
 if(enh()==='Prospector and Pioneer'&&gen())g.addFx(gen(),{k:'ctl',v:2,until:'battle'});
 // Celestium-burst Bomblets — Any Combat Phase, Declare: "Pick an enemy unit in combat with your general to be the target." Effect: "Roll a dice. On a 3+, ward rolls cannot be made for the target for the rest of the turn."
 if(enh()==='Celestium-burst Bomblets')A[owner].push({name:'Celestium-burst Bomblets',phase:'combat',who:'any',can:()=>!!gen()&&g.enemiesInCombat(gen()).length>0,run(ag){const l=g.enemiesInCombat(gen());const t=ag.pickTarget?ag.pickTarget(g,gen(),l,'Celestium-burst Bomblets'):l[0];if(g.rng.d6()>=3)g.addFx(t,{k:'noWard',flag:true,until:'turn'});}});
 // Extraction Fail-safes — Passive: "Subtract 1 from the number of damage points inflicted on this unit when it uses a RETREAT ability."
 if(enh()==='Extraction Fail-safes'&&gen())g.addFx(gen(),{k:'retreatMortalMod',v:-1,until:'battle'});
 // Endrinmaster Extraordinaire — Your Hero Phase, Declare: "Pick a friendly unit with the FLY keyword that is wholly within 12" of this unit to be the target." Effect: "Roll a D3. On a 2+, Heal (X) the target where X is equal to the roll."
 g.unitAbilities['Endrinmaster with Dirigible Suit:Endrinmaster Extraordinaire']={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>t.kw.includes('FLY')&&wh(t,u,12));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Endrinmaster Extraordinaire')[0]:l[0];const r=g.rng.d3();if(r>=2)g.heal(t,r);}};
 // Bewilderblast Rounds — Once Per Battle (Army), Any Shooting Phase, Declare: "Pick an enemy unit that had any damage points allocated to it this phase by this unit's shooting attacks to be the target." Effect: "Subtract D6 from the target's control score for the rest of the turn."
 g.on('damaged',(gg,{unit,src})=>{if(src&&src.owner===owner&&src.name==='Grundstok Thunderers'&&g.phase==='shooting'){(unit._bw=unit._bw||{})[src.id]=tk();}});
 g.unitAbilities['Grundstok Thunderers:Bewilderblast Rounds']={phase:'shooting',who:'any',oncePerBattleArmy:true,run(ag,u){const l=g.live(1-owner).filter(t=>t._bw&&t._bw[u.id]===tk());if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Bewilderblast Rounds'):l[0];g.addFx(t,{k:'ctl',v:-g.rng.d6(),until:'turn'});}};
 // Gunhauler Overwatch — Any Combat Phase, Declare: "Pick an enemy unit that charged this turn and is in combat with this unit to be the target." Effect: "Roll a D3. On a 2+, inflict an amount of mortal damage on the target equal to the roll."
 g.unitAbilities['Grundstok Gunhauler:Gunhauler Overwatch']={phase:'combat',who:'any',run(ag,u){const l=g.enemiesInCombat(u).filter(t=>t.chargedTurn===tk());if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Gunhauler Overwatch'):l[0];const r=g.rng.d3();if(r>=2)g.mortal(t,r,u);}};
 // Cloudweaving Skyfarers — Enemy Movement Phase: "Roll a dice. On a 3+, this unit can use the 'Normal Move' ability as if it were your movement phase."
 g.unitAbilities['Endrinriggers:Cloudweaving Skyfarers']={phase:'movement',who:'enemy',run(ag,u){if(g.rng.d6()<3)return;const a=ag.moveOrder?ag.moveOrder(g,u):null;const d=(a&&a.dest)||(a&&a.x!==undefined?a:null)||g.centroid(u);g.doMove(u,'normal',d);}};
};
