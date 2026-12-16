'use strict';
// 13 Gloomspite Gitz — Bad Moon Madmob. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};g.moonUsers=g.moonUsers||[false,false];g.moonUsers[owner]=true;
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 const whTerr=(u,p)=>u.models.every(m=>g.cfg.territory(p)(m));
 // Under the Light of the Bad Moon — Once Per Battle, Start of the First Battle Round, Declare: "Pick a territory (either friendly territory or enemy territory) to be under the Light of the Bad Moon. If both players can use this ability, the players roll off and the winner picks... The territory picked remains under the Light in the first and second battle rounds. In the third and fourth battle rounds, the other territory is under the Light." Effect: Frothing Zealots / Lunar Squigs / Moonlit Hide (ver abajo).
 g.on('startRound',(gg,{round})=>{if(round!==1||g.moon)return;let w=owner;if(g.moonUsers[0]&&g.moonUsers[1]){let a,b;do{a=g.rng.d6();b=g.rng.d6();}while(a===b);w=a>b?0:1;}
  const ag=g.agents[w],c=ag.choose?ag.choose(g,'Under the Light of the Bad Moon',['friendly','enemy'],{}):'friendly';g.moon={user:w,first:c==='friendly'?w:1-w};g.say(`  Luz de la Luna Mala sobre el territorio de J${g.moon.first+1} (rondas 1-2)`);});
 const under=(p)=>g.moon&&g.moon.user===owner?(g.round<=2?g.moon.first:1-g.moon.first)===p:false;
 const inLight=(u)=>g.moon&&g.moon.user===owner&&(()=>{const t=g.round<=2?g.moon.first:1-g.moon.first;return whTerr(u,t);})();
 // Frothing Zealots: "If the unit is a Moonclan Stabbas unit, add 3 to its control score."
 for(const u of mine().filter(x=>x.name==='Moonclan Stabbas'))g.addFx(u,{k:'ctl',v:3,until:'battle',cond:()=>inLight(u)});
 // Lunar Squigs: "If the unit is a Squig Hoppers unit, no mortal damage is inflicted on it when it uses RETREAT abilities."
 for(const u of mine().filter(x=>x.name==='Squig Hoppers'))g.addFx(u,{k:'noRetreatMortal',flag:true,until:'battle',cond:()=>inLight(u)});
 // Moonlit Hide: "If the unit is a Rockgut Troggoths unit, add 1 to save rolls for it."
 for(const u of mine().filter(x=>x.name==='Rockgut Troggoths'))g.addFx(u,{k:'save',v:1,until:'battle',cond:()=>inLight(u)});
 // Squigalanche — Your Movement Phase: "One of your units of Squig Hoppers is not set up during the deployment phase. Instead, from the third battle round onwards, they can use this ability. Effect: Set up this unit wholly within your territory, wholly within 3" of a battlefield edge and more than 6" from all enemy units."
 const sq=mine().find(u=>u.name==='Squig Hoppers');if(sq)sq.reserve=true;
 A[owner].push({name:'Squigalanche',phase:'movement',who:'own',trait:true,can:()=>g.round>=3&&!!sq&&sq.reserve&&!sq.destroyed,
  run(ag){const foes=g.live(1-owner);for(let i=0;i<800;i++){const s=i%4,t=((i*7919)%1000)/1000,d=0.7+((i*13)%20)/10;const p=ag.deployPoint?ag.deployPoint(g,sq,i):(s===0?{x:t*g.W,y:d}:s===1?{x:t*g.W,y:g.H-d}:s===2?{x:d,y:t*g.H}:{x:g.W-d,y:t*g.H});const tmp={models:G.formation(sq.n0,sq.r,p.x,p.y)};if(tmp.models.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=g.W-m.r&&m.y<=g.H-m.r&&Math.min(m.x,m.y,g.W-m.x,g.H-m.y)-m.r<=3)&&whTerr(tmp,owner)&&foes.every(e=>G.unitGap(tmp,e)>6)&&!g.overlapAny(sq,tmp.models)){g.place(sq,p.x,p.y);if(!g.units.includes(sq))g.units.push(sq);return;}}}});
 // The Lunatic Hordes — Your Hero Phase, Declare: "Pick a friendly Moonclan Stabbas unit to use this ability." Effect: "You can return up to D3 slain models to that unit."
 if(pick()==='The Lunatic Hordes')A[owner].push({name:'The Lunatic Hordes',phase:'hero',who:'own',can:()=>g.live(owner).some(u=>u.name==='Moonclan Stabbas'&&u.models.length<u.n0),run(ag){const l=g.live(owner).filter(u=>u.name==='Moonclan Stabbas'&&u.models.length<u.n0);const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'The Lunatic Hordes')[0]:l[0];g.returnModels(t,g.rng.d3());}});
 // The Hand of Gork — Once Per Battle (Army), Your Movement Phase, Declare: "Pick a friendly unit that is not in combat to use this ability." Effect: "Remove that unit from the battlefield and set it up again more than 9" from all enemy units."
 if(pick()==='The Hand of Gork')A[owner].push({name:'The Hand of Gork',phase:'movement',who:'own',oncePerBattle:true,can:()=>g.live(owner).some(u=>!g.inCombat(u)),
  run(ag){const l=g.live(owner).filter(u=>!g.inCombat(u));const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'The Hand of Gork')[0]:l[0];const foes=g.live(1-owner);for(let i=0;i<900;i++){const p=ag.deployPoint?ag.deployPoint(g,u,i):{x:1+(i*37)%28,y:1+((i*53)%20)};const tmp={models:G.formation(u.models.length,u.r,p.x,p.y)};if(tmp.models.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=g.W-m.r&&m.y<=g.H-m.r)&&foes.every(e=>G.unitGap(tmp,e)>9)&&!g.overlapAny(u,tmp.models)){u.models=tmp.models;return;}}}});
 // Fight Another Day — End of Any Turn, Declare: "Pick your general to use this ability if they used a FIGHT ability this turn." Effect: "Your general can make a 2D6" move but cannot end that move in combat."
 if(enh()==='Fight Another Day'){g.on('fought',(gg,{unit})=>{if(unit===gen())unit._foughtT=tk();});g.on('endTurn',()=>{const x=gen();if(!x||x._foughtT!==tk())return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Fight Another Day',{x}))return;const d=g.rng.nd6(2);g.translate(x,ag.moveDest?ag.moveDest(g,x,d):g.centroid(x),d,'noCombat');});}
 // The Clammy Cowl — Passive: "Subtract 1 from hit rolls for attacks that target your general."
 if(enh()==='The Clammy Cowl'&&gen())g.addFx(gen(),{k:'hit_against',v:-1,until:'battle'});
 // Hallucinogenic Fungus Brew — Passive: "Your general has WARD (4+) in the first battle round, WARD (5+) in the second battle round, and WARD (6+) in the third and fourth battle rounds."
 if(enh()==='Hallucinogenic Fungus Brew'&&gen())g.addFx(gen(),{k:'ward',v:4,until:'battle',cond:()=>g.round===1}),g.addFx(gen(),{k:'ward',v:5,until:'battle',cond:()=>g.round===2}),g.addFx(gen(),{k:'ward',v:6,until:'battle',cond:()=>g.round>=3});
 // Nightshade Mushroom — Once Per Battle, Enemy Movement Phase, Declare: "Pick a friendly unit within your general's combat range." Effect: "That unit cannot be targeted by shooting attacks in the next shooting phase."
 if(enh()==='Nightshade Mushroom')A[owner].push({name:'Nightshade Mushroom',phase:'movement',who:'enemy',oncePerBattle:true,can:()=>!!gen()&&g.live(owner).some(u=>G.unitGap(gen(),u)<=3),
  run(ag){const l=g.live(owner).filter(u=>G.unitGap(gen(),u)<=3);const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Nightshade Mushroom')[0]:l[0];g.addFx(t,{k:'noShootTarget',flag:true,until:'turn',cond:()=>g.phase==='shooting'});}});
 // I'm da Boss — Your Hero Phase, Declare: "Pick a friendly Moonclan Stabbas unit wholly within 12" of this unit to be the target." Effect: "Pick 1: Beckon the Loonatic Hordes: If the target unit is not in combat, you can return D6 slain models to it. Stab 'Em Good!: Add 1 to hit rolls for attacks made by the target unit until the start of your next turn."
 g.unitAbilities["Loonboss:I'm da Boss"]={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>t.name==='Moonclan Stabbas'&&wh(t,u,12));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,"I'm da Boss")[0]:l[0];const o=['Beckon the Loonatic Hordes','Stab \'Em Good!'];const c=ag.choose?ag.choose(g,"I'm da Boss",o,{t}):(t.models.length<t.n0&&!g.inCombat(t)?o[0]:o[1]);if(c===o[0]){if(!g.inCombat(t))g.returnModels(t,g.rng.d6());}else g.addFx(t,{k:'hit',v:1,until:'nextturn'});}};
 // Boing! Boing! Boing! — Any Movement Phase, Declare: "Pick an enemy unit that any models in this unit passed across this phase to be the target, then roll a dice for each model in this unit that did so." Effect: "For each 4+, inflict 1 mortal damage on the target."
 const distSeg=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy||1e-9;let t=((p.x-a.x)*dx+(p.y-a.y)*dy)/L;t=Math.max(0,Math.min(1,t));return Math.hypot(p.x-(a.x+t*dx),p.y-(a.y+t*dy));};
 g.on('moved',(gg,{unit,from})=>{if(unit.owner!==owner||unit.name!=='Squig Hoppers')return;unit._passed={};unit.models.forEach((m,i)=>{const f=from[i];if(!f)return;for(const e of g.live(1-owner))if(e.models.some(em=>distSeg(em,f,m)<em.r+m.r&&Math.hypot(em.x-f.x,em.y-f.y)>em.r+m.r&&Math.hypot(em.x-m.x,em.y-m.y)>em.r+m.r)){const r=unit._passed[e.id]=unit._passed[e.id]||{e,mark:new Set()};r.mark.add(i);}});unit._passedTurn=tk();});
 g.unitAbilities['Squig Hoppers:Boing! Boing! Boing!']={phase:'movement',who:'any',run(ag,u){if(u._passedTurn!==tk())return;const l=Object.values(u._passed).filter(x=>!x.e.destroyed);if(!l.length)return;const e=ag.pickTarget?ag.pickTarget(g,u,l.map(x=>x.e),'Boing!'):l[0].e;const rec=l.find(x=>x.e===e)||l[0];let k=0;for(let i=0;i<rec.mark.size;i++)if(g.rng.d6()>=4)k++;if(k)g.mortal(rec.e,k,u);}};
 // Regeneration — Start of Any Turn: "Heal (D3) this unit."
 g.on('startTurn',()=>{for(const u of g.live(owner).filter(x=>x.name==='Rockgut Troggoths'))g.heal(u,g.rng.d3());});
 // Netters — Any Combat Phase, Declare: "Pick an enemy INFANTRY unit in combat with this unit to be the target." Effect: "Roll a dice. On a 2+, subtract 1 from hit rolls for attacks made by the target unit this phase."
 g.unitAbilities['Moonclan Stabbas:Netters']={phase:'combat',who:'any',run(ag,u){const l=g.enemiesInCombat(u).filter(t=>t.kw.includes('INFANTRY'));if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Netters'):l[0];if(g.rng.d6()>=2)g.addFx(t,{k:'hit',v:-1,until:'phase'});}};
};
