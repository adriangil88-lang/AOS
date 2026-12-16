'use strict';
// 14 Gloomspite Gitz — Snarlpack Huntaz. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 const melee=(cx)=>cx.w&&cx.w.k==='melee';
 // Fast as Frazzlegit — Passive: "Friendly units can use CHARGE abilities even if they used a RETREAT ability in the same turn. In addition, no mortal damage is inflicted on friendly units by RETREAT abilities."
 for(const u of mine()){g.addFx(u,{k:'retreatThenCharge',flag:true,until:'battle'});g.addFx(u,{k:'noRetreatMortal',flag:true,until:'battle'});}
 // Flankin' Force — Once Per Battle, Deployment Phase, Declare: "Pick up to 2 friendly units." Effect: "Remove them from the battlefield and set them up again anywhere on the battlefield more than 6" from all enemy units."
 if(pick()==="Flankin' Force")g.on('startRound',(gg,{round})=>{if(round!==1)return;const ag=g.agents[owner];const l=g.live(owner);const ps=ag.pickUnits?ag.pickUnits(g,owner,l,2,"Flankin' Force"):l.slice(0,2);
  for(const u of ps){const foes=g.live(1-owner);let best=null;for(let i=0;i<900&&!best;i++){const p=ag.deployPoint?ag.deployPoint(g,u,i):{x:1+(i*37)%28,y:1+((i*53)%20)};const tmp={models:G.formation(u.models.length,u.r,p.x,p.y)};if(tmp.models.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=g.W-m.r&&m.y<=g.H-m.r)&&foes.every(e=>G.unitGap(tmp,e)>6)&&!g.overlapAny(u,tmp.models))best=tmp.models;}if(best)u.models=best;}});
 // Frazzleboom — Passive: "Each time a friendly WAR MACHINE is destroyed, before removing it from play, pick an enemy unit within 3" of that WAR MACHINE and roll a D3. On a 2+, inflict an amount of mortal damage on that unit equal to the roll."
 if(pick()==='Frazzleboom')g.on('beforeDestroy',(gg,{unit})=>{if(unit.owner!==owner||!unit.kw.includes('WAR MACHINE'))return;const l=g.live(1-owner).filter(t=>G.unitGap(unit,t)<=3);if(!l.length)return;const ag=g.agents[owner];const t=ag.pickTarget?ag.pickTarget(g,unit,l,'Frazzleboom'):l[0];const r=g.rng.d3();if(r>=2)g.mortal(t,r,unit);});
 // Kunnin' as a Snarlfang — Once Per Battle, Any Combat Phase: "For the rest of the turn, add 1 to the Rend characteristic of melee weapons used by friendly units while they are wholly within 12" of the bearer."
 if(enh()==="Kunnin' as a Snarlfang")A[owner].push({name:"Kunnin' as a Snarlfang",phase:'combat',who:'any',oncePerBattle:true,can:()=>!!gen(),run(){const b=gen();for(const u of mine())g.addFx(u,{k:'rend',v:1,until:'turn',cond:(cx)=>melee(cx)&&!b.destroyed&&wh(u,b,12)});}});
 // Glare of Frazzlegit — Once Per Battle, Any Combat Phase, Declare: "Pick an enemy unit in combat with your general to be the target." Effect: "Subtract 1 from hit rolls for attacks made by the target for the rest of the turn."
 if(enh()==='Glare of Frazzlegit')A[owner].push({name:'Glare of Frazzlegit',phase:'combat',who:'any',oncePerBattle:true,can:()=>!!gen()&&g.enemiesInCombat(gen()).length>0,run(ag){const l=g.enemiesInCombat(gen());g.addFx(ag.pickTarget?ag.pickTarget(g,gen(),l,'Glare of Frazzlegit'):l[0],{k:'hit',v:-1,until:'turn'});}});
 // Sunsteala Shard — Once Per Battle, Enemy Movement Phase: "For the rest of the turn, friendly units cannot be targeted by shooting attacks while they are wholly within 6" of this unit, unless the attacking unit is in combat with the target unit."
 if(enh()==='Sunsteala Shard')A[owner].push({name:'Sunsteala Shard',phase:'movement',who:'enemy',oncePerBattle:true,can:()=>!!gen(),run(){const b=gen();for(const u of mine())g.addFx(u,{k:'noShootTarget',flag:true,until:'turn',cond:(cx)=>!b.destroyed&&wh(u,b,6)&&!(cx.att&&g.enemiesInCombat(u).includes(cx.att))});}});
 // Devious Backstabba — End of Any Turn, Declare: "Pick an enemy HERO in combat with this unit to be the target." Effect: "Roll a D3. On a 2+, inflict an amount of mortal damage on the target equal to the roll."
 if(enh()==='Devious Backstabba')g.on('endTurn',()=>{const x=gen();if(!x)return;const l=g.enemiesInCombat(x).filter(t=>t.kw.includes('HERO'));if(!l.length)return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Devious Backstabba',{l}))return;const t=ag.pickTarget?ag.pickTarget(g,x,l,'Devious Backstabba'):l[0];const r=g.rng.d3();if(r>=2)g.mortal(t,r,x);});
 // Great Snarlin' Howl — Once Per Turn (Army), Your Hero Phase, Declare: "Pick this unit and another friendly unit within this unit's combat range to be the targets." Effect: "Roll a dice. On a 3+, add 1 to the Attacks characteristic of the targets' Companion melee weapons for the rest of the turn."
 g.unitAbilities["Snarlboss:Great Snarlin' Howl"]={phase:'hero',oncePerTurnArmy:true,run(ag,u){const l=g.live(owner).filter(t=>t!==u&&G.unitGap(u,t)<=3);if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,"Great Snarlin' Howl")[0]:l[0];if(g.rng.d6()>=3)for(const x of [u,t])g.addFx(x,{k:'atk',v:1,comp:true,until:'turn',cond:(cx)=>melee(cx)&&g.hasAb(cx.w,'Companion')});}};
 // I Got Dis, Boss — Passive: "While a friendly Snarlboss is within this unit's combat range, both this unit and that Snarlboss have WARD (5+)."
 for(const r of mine().filter(x=>x.name==='Wolfgit Retinue'))for(const t of mine().filter(x=>x.name==='Snarlboss'||x===r))g.addFx(t,{k:'ward',v:5,until:'battle',cond:()=>g.live(owner).some(b=>b.name==='Snarlboss'&&!r.destroyed&&G.unitGap(r,b)<=3)});
 // Frazzleburned Scrap — Once Per Turn (Army), Any Combat Phase: "If this unit charged this turn, it has STRIKE-FIRST for the rest of the turn."
 for(const u of mine().filter(x=>x.name==='Snarlpack Cavalry'))g.addFx(u,{k:'sfirst',flag:true,until:'battle',cond:()=>u.chargedTurn===tk()});
 // Careening Destruction — Your Movement Phase: "This unit can move a distance up to its Move characteristic. It can pass through other models and the combat ranges of enemy units, but it cannot end that move in combat. Then, pick up to 1 enemy INFANTRY unit that this unit passed across during that move to be the target. Inflict D3 mortal damage on the target." (Designer's Note: puede usarla aunque esté en combate.)
 const distSeg=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy||1e-9;let t=((p.x-a.x)*dx+(p.y-a.y)*dy)/L;t=Math.max(0,Math.min(1,t));return Math.hypot(p.x-(a.x+t*dx),p.y-(a.y+t*dy));};
 g.on('moved',(gg,{unit,from})=>{if(unit.owner!==owner||unit.name!=='Sunsteala Wheelas')return;unit._passedInf=[];for(const e of g.live(1-owner).filter(x=>x.kw.includes('INFANTRY')))if(unit.models.some((m,i)=>from[i]&&e.models.some(em=>distSeg(em,from[i],m)<em.r+m.r)))unit._passedInf.push(e);});
 g.unitAbilities['Sunsteala Wheelas:Careening Destruction']={phase:'movement',run(ag,u){const mv=g.maxMove(u);const a=ag.moveOrder?ag.moveOrder(g,u):null;const dest=a&&a.dest?a.dest:g.centroid(u);u._passedInf=[];const from=u.models.map(m=>({x:m.x,y:m.y,r:m.r}));g.translate(u,dest,mv,'noCombat');g.emit('moved',{unit:u,from,kind:'ability'});
  const l=(u._passedInf||[]).filter(e=>!e.destroyed);if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Careening Destruction'):l[0];g.mortal(t,g.rng.d3(),u);}};
};
