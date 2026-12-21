'use strict';
// Texto literal — The Unquiet Dead (Setup): «One of your Deathrattle Skeletons units is not set up during the deployment phase. Instead, from the third battle round onwards, it can use the following ability: THE RISING DEAD (Once Per Battle (Army), Your Movement Phase) - Effect: Set up this unit anywhere on the battlefield wholly within 3" of a battlefield edge and more than 6" from all enemy units.»
// 42 Soulblight Gravelords — Deathrattle Wight King. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 for(const u of mine())if(!u.kw.includes('DEATHRATTLE'))u.kw=u.kw.concat('DEATHRATTLE'); // palabra clave de facción (todas las unidades de esta banda son DEATHRATTLE)
 const inB=ms=>ms.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=g.W-m.r&&m.y<=g.H-m.r);
 // Aura of Antiquity — Once Per Turn (Army), Any Combat Phase, Declare: "Pick an enemy unit in combat with any friendly units to be the target." Effect: "Roll a dice. On a 3+, subtract 1 from the Rend characteristic of the target's melee weapons until the start of your next turn."
 let aaKey='';A[owner].push({name:'Aura of Antiquity',phase:'combat',who:'any',trait:true,can:()=>aaKey!==tk()&&g.live(owner).some(u=>g.enemiesInCombat(u).length),run(ag){aaKey=tk();const es=[...new Set(g.live(owner).flatMap(u=>g.enemiesInCombat(u)))];const t=ag.pickTarget?ag.pickTarget(g,gen()||g.live(owner)[0],es,'Aura of Antiquity'):es[0];if(g.rng.d6()>=3)g.addFx(t,{k:'rend',v:-1,until:'nextturn',cond:(c)=>c.w&&c.w.k==='melee'});}});
 // The Unquiet Dead — Setup: "One of your Deathrattle Skeletons units is not set up during the deployment phase. Instead, from the third battle round onwards, it can use the following ability:"
 g.on('startRound',()=>{if(g.round!==1)return;const l=mine().filter(u=>u.name==='Deathrattle Skeletons');if(!l.length)return;const ag=g.agents[owner];const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'The Unquiet Dead')[0]:l[l.length-1];u.reserve=true;u.rising=true;});
 // THE RISING DEAD — Once Per Battle (Army), Your Movement Phase, Effect: "Set up this unit anywhere on the battlefield wholly within 3" of a battlefield edge and more than 6" from all enemy units."
 A[owner].push({name:'The Rising Dead',phase:'movement',who:'own',trait:true,oncePerBattleArmy:true,can:()=>g.round>=3&&mine().some(u=>u.rising&&u.reserve&&!u.destroyed),run(ag){const u=mine().find(x=>x.rising&&x.reserve&&!x.destroyed);const f=g.live(1-owner);
  for(let i=0;i<3000;i++){let p=ag.deployPoint?ag.deployPoint(g,u,i):null;if(!p){const e=Math.floor(g.rng.next()*4),q=g.rng.next();const o=u.r+g.rng.next()*2.8;p=e===0?{x:o,y:q*g.H}:e===1?{x:g.W-o,y:q*g.H}:e===2?{x:q*g.W,y:o}:{x:q*g.W,y:g.H-o};} // un pelotón de 10 no cabe en la franja de 3" con la formación por defecto (3 filas): se prueban formaciones más planas
   for(const cols of [undefined,u.n0,1,2,3]){const ms=G.formation(u.n0,u.r,p.x,p.y,cols),t={models:ms};
    if(inB(ms)&&ms.every(m=>Math.min(m.x,m.y,g.W-m.x,g.H-m.y)+m.r<=3)&&f.every(e=>G.unitGap(t,e)>6)&&!g.overlapAny(u,ms)){g.place(u,p.x,p.y,cols);u.rising=false;if(!g.units.includes(u))g.units.push(u);return;}}}}});
 // Overwhelming Hordes — Passive: "Add 1 to wound rolls for combat attacks made by friendly non-HERO units that target a unit that has fewer models than the attacking unit."
 if(pick()==='Overwhelming Hordes')for(const u of mine())if(!u.kw.includes('HERO'))g.addFx(u,{k:'wound',v:1,until:'battle',cond:(cx)=>cx.w&&cx.w.k==='melee'&&cx.tgt&&cx.tgt.models.length<u.models.length});
 // Deathmarch — Once Per Turn (Army), Your Hero Phase, Declare: "Pick a friendly non-HERO unit that is not in combat." Effect: "For the rest of the turn, add 1" to the target's Move characteristic and add 3 to its control score."
 let dmKey='';if(pick()==='Deathmarch')A[owner].push({name:'Deathmarch',phase:'hero',who:'own',can:()=>dmKey!==tk()&&g.live(owner).some(u=>!u.kw.includes('HERO')&&!g.inCombat(u)),run(ag){dmKey=tk();const l=g.live(owner).filter(u=>!u.kw.includes('HERO')&&!g.inCombat(u));const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Deathmarch')[0]:l[0];g.addFx(t,{k:'move',v:1,until:'turn'});g.addFx(t,{k:'ctl',v:3,until:'turn'});}});
 // Shyishan Blade — Passive: "The Rend characteristic of your general's Baleful Tomb Blade is 2."
 if(enh()==='Shyishan Blade'&&gen())g.addFx(gen(),{k:'rendSet',set:2,until:'battle',cond:(cx)=>cx.w&&/Baleful Tomb Blade/.test(cx.w.n)});
 // Stolen Animus — Passive: "Each time your general scores a critical hit, Heal (2) your general after the ATTACK ability has been resolved."
 if(enh()==='Stolen Animus'){let f=false;g.on('crit',(gg,{att})=>{if(gen()&&att===gen())f=true;});const done=(gg,e)=>{const u=e&&e.unit;if(!f||!u||u!==gen())return;f=false;if(!g.fx(u,'noHeal',{}).has)g.heal(u,2);};g.on('afterFight',done);g.on('afterShoot',done);g.on('shot',done);}
 // Propelled by Hate — Your Charge Phase, Declare: "Pick another friendly unit wholly within 12" of your general to be the target." Effect: "You can re-roll charge rolls for the target for the rest of the turn."
 if(enh()==='Propelled by Hate')A[owner].push({name:'Propelled by Hate',phase:'charge',who:'own',can:()=>!!gen()&&g.live(owner).some(u=>u!==gen()&&wh(u,gen(),12)),run(ag){const l=g.live(owner).filter(u=>u!==gen()&&wh(u,gen(),12));const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Propelled by Hate')[0]:l[0];g.addFx(t,{k:'rerollCharge',flag:true,until:'turn'});}});
 // Soul-drain Pendant — Once Per Battle, Any Combat Phase, Declare: "Pick an enemy unit in combat with your general to be the target." Effect: "Roll a dice. On a 2+, the target has STRIKE-LAST for the rest of the turn."
 if(enh()==='Soul-drain Pendant')A[owner].push({name:'Soul-drain Pendant',phase:'combat',who:'any',oncePerBattle:true,can:()=>!!gen()&&g.enemiesInCombat(gen()).length>0,run(ag){const es=g.enemiesInCombat(gen());const t=ag.pickTarget?ag.pickTarget(g,gen(),es,'Soul-drain Pendant'):es[0];if(g.rng.d6()>=2)g.addFx(t,{k:'slast',flag:true,until:'turn'});}});
 // King of Shambling Bones — Your Hero Phase, Declare: "Pick a friendly DEATHRATTLE unit wholly within 12" of this unit to be the target." Effect: "Roll a dice. On a 2+, add 1 to hit rolls for combat attacks made by the target for the rest of the turn."
 g.unitAbilities['Wight King:King of Shambling Bones']={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>t.kw.includes('DEATHRATTLE')&&wh(t,u,12));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'King of Shambling Bones')[0]:l[0];if(g.rng.d6()>=2)g.addFx(t,{k:'hit',v:1,until:'turn',cond:(cx)=>cx.w&&cx.w.k==='melee'});}};
 // Guardians of the King — Passive: "While your general is within this unit's combat range, both this unit and your general have WARD (5+)."
 for(const u of mine())if(u.name==='Barrow Guard'){const on=()=>{const x=gen();return x&&x!==u&&!u.destroyed&&g.inCombatRange(u,x);};g.addFx(u,{k:'ward',v:5,until:'battle',cond:on});g.addFx(gen()||u,{k:'ward',v:5,until:'battle',cond:()=>on()});}
 // Cursed to Rise Once More — End of Any Turn, Effect: "You can return 1 slain model to this unit."
 // Skeleton Legion — End of Any Turn, Effect: "You can return D3 slain models to this unit."
 g.on('endTurn',()=>{for(const u of g.live(owner)){const n=u.name==='Barrow Knights'?1:u.name==='Deathrattle Skeletons'?g.rng.d3():0;if(n&&u.models.length<u.n0)g.returnModels(u,n);}});
};
