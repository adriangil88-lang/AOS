'use strict';
// 52 Ogor Mawtribes — Warglutt Marauders (PDF oficial Warhammer Community). Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>G.gap(m,mm)<=r));
 const vis=(a,b)=>g.visible(a,b);
 const melee=cx=>!cx.w||cx.w.k==='melee';
 // Nomadic Warriors / More Ogors, My Lord! — Setup: "Your unit of Gluttons with 3 models and 1 of your Maulbeast Cavalry units are not set up during the deployment phase. Instead, from the third battle round onwards, they can use the following ability: MORE OGORS, MY LORD! (Your Movement Phase) - Effect: Set up this unit anywhere on the battlefield so that every model is within 1" of a battlefield edge and more than 6" from all enemy units."
 const nom=[mine().find(u=>u.name==='Gluttons'&&u.n0===3),mine().find(u=>u.name==='Maulbeast Cavalry')].filter(Boolean);
 for(const u of nom)u.reserve=true;
 const edgePt=(u,i)=>{const s=i%4,t=(i*7919%1000)/1000,off=(((i>>2)*13)%10+1)/10;const ms=G.formation(u.n0,u.shape||u.r,0,0);const mnx=Math.min(...ms.map(m=>m.x-m.r)),mxx=Math.max(...ms.map(m=>m.x+m.r)),mny=Math.min(...ms.map(m=>m.y-m.r)),mxy=Math.max(...ms.map(m=>m.y+m.r));
  return s===0?{x:t*g.W,y:off-mny}:s===1?{x:t*g.W,y:g.H-off-mxy}:s===2?{x:off-mnx,y:t*g.H}:{x:g.W-off-mxx,y:t*g.H};};
 const nearEdge=m=>Math.min(m.x-G.ext(m)[0],m.y-G.ext(m)[1],g.W-m.x-G.ext(m)[0],g.H-m.y-G.ext(m)[1])<=1+1e-9;
 for(const u of nom)A[owner].push({name:'More Ogors, My Lord!',phase:'movement',who:'own',trait:true,unitKey:u.id,can:()=>u.reserve&&!u.destroyed&&g.round>=3,run(ag){const foes=g.live(1-owner);for(let i=0;i<3000;i++){const p=ag.deployPoint?ag.deployPoint(g,u,i):edgePt(u,i);const ms=G.formation(u.n0,u.shape||u.r,p.x,p.y);const tmp={models:ms};
  if(ms.every(m=>g.inBoard([m])&&nearEdge(m))&&foes.every(e=>G.unitGap(tmp,e)>6)&&!g.overlapAny(u,ms)){g.place(u,p.x,p.y);u.reserve=false;if(!g.units.includes(u))g.units.push(u);return;}}}});
 // Scoff Down Fresh Flesh — End of Any Turn, Declare: "If an enemy unit was destroyed this turn, pick a friendly unit that used a Fight ability this turn to use this ability." Effect: "Pick 1 of the following effects to apply to that friendly unit for the rest of the battle: • Raw and Bloody Flesh: Add 1 to hit rolls for that unit's combat attacks if it charged in the same turn. • Exotic Giblets: Subtract 1 from ward rolls for damage points inflicted by that unit's combat attacks. • Steaming Brains: Add 3 to that unit's control score."
 let kill=-1;g.on('destroyed',(gg,{unit})=>{if(unit.owner!==owner)kill=tk();});g.on('fought',(gg,{unit})=>{if(unit.owner===owner)unit._fT=tk();});
 A[owner].push({name:'Scoff Down Fresh Flesh',phase:'end',who:'any',trait:false,can:()=>kill===tk()&&g.live(owner).some(u=>u._fT===tk()),run(ag){const l=g.live(owner).filter(u=>u._fT===tk());const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Scoff Down Fresh Flesh')[0]:l[0];const o=['Raw and Bloody Flesh','Exotic Giblets','Steaming Brains'];const c=ag.choose?ag.choose(g,'Scoff Down Fresh Flesh',o,{u}):o[0];
  if(c===o[0])g.addFx(u,{k:'hit',v:1,until:'battle',cond:cx=>melee(cx)&&u.chargedTurn===tk()});else if(c===o[1])g.addFx(u,{k:'wardRollBy',v:-1,until:'battle',cond:cx=>!!cx.combat});else g.addFx(u,{k:'ctl',v:3,until:'battle'});}});
 // Brutish Barging — Once Per Battle, End of Your Turn, Declare: "Pick a friendly unit that charged this turn to be the target." Effect: "The target can move up to 2D6". It can move through the combat ranges of enemy units that it was in combat with at the start of that move but cannot end that move in combat."
 if(pick()==='Brutish Barging')A[owner].push({name:'Brutish Barging',phase:'end',who:'own',oncePerBattle:true,can:()=>g.live(owner).some(u=>u.chargedTurn===tk()),run(ag){const l=g.live(owner).filter(u=>u.chargedTurn===tk());const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Brutish Barging')[0]:l[0];const d=g.rng.d6()+g.rng.d6();const dest=ag.moveDest?ag.moveDest(g,u,d):g.centroid(u);g.translate(u,dest,d,'noCombatEnd');}});
 // Blinding Dust Clouds — Passive: "Subtract 1 from hit rolls for attacks that target friendly units that were setup in the same turn."
 if(pick()==='Blinding Dust Clouds')for(const u of mine())g.addFx(u,{k:'hit_against',v:-1,until:'battle',cond:()=>u.placedTurn===tk()});
 // Lungburster — Passive: "When making run rolls for friendly units wholly within 9" of your general, if you roll a 1-3, you can use a value of 4 instead."
 if(enh()==='Lungburster')for(const u of mine())g.addFx(u,{k:'runFloor',flag:true,until:'battle',cond:()=>{const x=gen();return !!x&&wh(u,x,9);}});
 // Deathcheater — Passive: "Your general has Ward (6+) while they are more than 3" from all other friendly units."
 if(enh()==='Deathcheater'&&gen()){const x=gen();g.addFx(x,{k:'ward',v:6,until:'battle',cond:()=>g.live(owner).every(o=>o===x||G.unitGap(x,o)>3)});}
 // Gristlegobbler — Once Per Battle, End of Any Turn, Declare: "Pick each enemy unit in combat with your general to be the targets." Effect: "Inflict D3 mortal damage on each target. Then, Heal (3) your general."
 if(enh()==='Gristlegobbler')A[owner].push({name:'Gristlegobbler',phase:'end',who:'any',oncePerBattle:true,can:()=>!!gen()&&g.enemiesInCombat(gen()).length>0,run(){const x=gen();for(const t of g.enemiesInCombat(x))g.mortal(t,g.rng.d3(),x);if(!x.destroyed&&!g.fx(x,'noHeal',{}).has)g.heal(x,3);}});
 // Wallwrecker — Passive: "Your general can pass across terrain features as if they had Fly."
 if(enh()==='Wallwrecker'&&gen())g.addFx(gen(),{k:'flyMove',flag:true,until:'battle'});
 // Roaring Warlord — Your Hero Phase, Declare: "Pick a visible friendly unit within 12" of this unit to be the target." Effect: "Roll a dice. On a 3+, for the rest of the turn, add 1 to charge rolls for the target."
 g.unitAbilities['Tyrant:Roaring Warlord']={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>vis(u,t)&&G.unitGap(u,t)<=12);if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Roaring Warlord')[0]:l[0];if(g.rng.d6()>=3)g.addFx(t,{k:'charge',v:1,until:'turn'});}};
 // Wall of Meat — Passive: "Add 1 to save rolls for this unit if it has not charged in the same turn."
 for(const u of mine().filter(x=>x.name==='Gluttons'))g.addFx(u,{k:'save',v:1,until:'battle',cond:()=>u.chargedTurn!==tk()});
 // Stomping Marauders — Passive: "Add 2 to the this unit's control score if it charged in the same turn."
 for(const u of mine().filter(x=>x.name==='Ironguts'))g.addFx(u,{k:'ctl',v:2,until:'battle',cond:()=>u.chargedTurn===tk()});
 // Shock and Gore — Your Combat Phase, Declare: "If this unit charged this turn, pick an enemy unit in combat with it to be the target." Effect: "Roll a dice. On a 3+, for the rest of the turn, subtract 1 from wound rolls for the target's attacks."
 g.unitAbilities['Maulbeast Cavalry:Shock and Gore']={phase:'combat',who:'own',can:u=>u.chargedTurn===tk()&&g.enemiesInCombat(u).length>0,run(ag,u){const l=g.enemiesInCombat(u);const t=ag.pickTarget?ag.pickTarget(g,u,l,'Shock and Gore'):l[0];if(g.rng.d6()>=3)g.addFx(t,{k:'wound',v:-1,until:'turn'});}};
};
