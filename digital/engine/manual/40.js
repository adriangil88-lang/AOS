'use strict';
// 40 Sons of Behemat — Wallsmasher Horde. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 const touching=(u,o)=>u.models.some(m=>require('../geom.js').objDist(o,m.x,m.y)-m.r<=0); // geometría real del objetivo (círculo o rectángulo)
 // Bullstomper — Note: "Your general has the HERO keyword (in addition to the MONSTER keyword) but does not have the REINFORCEMENTS keyword or icon."
 {const x=mine().find(u=>u.general);if(x){if(!x.kw.includes('HERO'))x.kw=x.kw.concat('HERO');x.kw=x.kw.filter(k=>k!=='REINFORCEMENTS');x.reinf=false;}}
 // Bellowing Roar — Any Combat Phase, Declare: "Pick a friendly unit to use this ability, pick an enemy unit in combat with it to be the target, then roll a dice." Effect: "On a 2+, subtract 1 from hit rolls for attacks made by the target unit this phase."
 A[owner].push({name:'Bellowing Roar',phase:'combat',who:'any',trait:true,can:()=>g.live(owner).some(u=>g.inCombat(u)),run(ag){const l=g.live(owner).filter(u=>g.inCombat(u));const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Bellowing Roar')[0]:l[0];const e=g.enemiesInCombat(u);const t=ag.pickTarget?ag.pickTarget(g,u,e,'Bellowing Roar'):e[0];if(g.rng.d6()>=2)g.addFx(t,{k:'hit',v:-1,until:'phase'});}});
 // 'Grab Those Rocks and Chuck 'Em!' — Your Hero Phase, Declare: "Pick your general to use this ability, then pick another friendly unit wholly within 12" of them." Effect: "Add 1 to the Attacks characteristic of that unit's Throwin' Rocks this turn."
 A[owner].push({name:"Grab Those Rocks and Chuck 'Em!",phase:'hero',who:'own',trait:true,can:()=>!!gen()&&gr().length>0,run(ag){const l=gr();const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,"Grab Those Rocks and Chuck 'Em!")[0]:l[0];g.addFx(t,{k:'atk',v:1,until:'turn',cond:(cx)=>cx.w&&/Throwin' Rocks/.test(cx.w.n)});}});
 function gr(){const x=gen();return x?g.live(owner).filter(u=>u!==x&&wh(u,x,12)):[];}
 // Foe-chompers — Passive: "Each time an enemy model is slain by a friendly unit's 'Stuff 'Em In Me Bag' ability, Heal (D3) that unit." (ver Stuff 'Em in Me Bag)
 // Earth-shaking Charge — Once Per Phase (Army), Any Charge Phase, Declare: "Pick a friendly unit that charged this phase to use this ability, then roll a dice for each enemy unit in combat with it." Effect: "On a 3+, that enemy unit has STRIKE-LAST this turn."
 let escKey='';if(pick()==='Earth-shaking Charge')A[owner].push({name:'Earth-shaking Charge',phase:'charge',who:'any',can:()=>escKey!==g.round+'.'+g.turn+'.'+g.phase&&g.live(owner).some(u=>u.chargedTurn===tk()&&g.inCombat(u)),run(ag){escKey=g.round+'.'+g.turn+'.'+g.phase;const l=g.live(owner).filter(u=>u.chargedTurn===tk()&&g.inCombat(u));const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Earth-shaking Charge')[0]:l[0];for(const e of g.enemiesInCombat(u))if(g.rng.d6()>=3)g.addFx(e,{k:'slast',flag:true,until:'turn'});}});
 // Monstrously Tough — Passive: "Your general has a Health characteristic of 15 instead of 12."
 if(enh()==='Monstrously Tough'&&gen())gen().hp=15;
 // Lanky Git — Passive: "When you make a charge roll for your general, roll 3D6 instead of 2D6."
 if(enh()==='Lanky Git'&&gen())g.addFx(gen(),{k:'chargeDice',v:1,until:'battle'});
 // Furiously Territorial — Passive: "Add 1 to hit rolls for attacks made by your general that target an enemy unit that is contesting an objective you do not control."
 if(enh()==='Furiously Territorial'&&gen())g.addFx(gen(),{k:'hit',v:1,until:'battle',cond:(cx)=>g.objectives.some(o=>o.ctrl!==owner&&touching(cx.tgt,o))});
 // Stuff 'Em in Me Bag — Any Combat Phase, Declare: "Pick an enemy unit in combat with this unit to be the target, then roll a dice." Effect: "If the roll is at least double the target unit's Health characteristic, 1 model in that unit is slain."
 // Extra-big Bag — Passive: "When your general uses their 'Stuff 'Em In Me Bag' ability, you can pick 2 enemy units instead of 1 (roll for each)."
 g.unitAbilities["Mancrusher Gargant:Stuff 'Em in Me Bag"]={phase:'combat',who:'any',run(ag,u){let l=g.enemiesInCombat(u);if(!l.length)return;const n=(enh()==='Extra-big Bag'&&u.general)?2:1;const ts=[];for(let i=0;i<n&&l.length;i++){const t=ag.pickTarget?ag.pickTarget(g,u,l,"Stuff 'Em in Me Bag"):l[0];ts.push(t);l=l.filter(x=>x!==t);}
  for(const t of ts){if(t.destroyed)continue;if(g.rng.d6()>=2*t.hp){const before=t.models.length;g.slayModel(t,u);if(pick()==='Foe-chompers'&&(t.destroyed||t.models.length<before)&&!g.fx(u,'noHeal',{}).has)g.heal(u,g.rng.d3());}}}};
 // Timber! — Passive: "If this model is slain, before removing it from the battlefield, the players must roll off. The winner picks a point on the battlefield up to 3" from this model. Inflict D3 mortal damage on each enemy unit within 2" of that point. This model is then removed from the battlefield."
 g.on('beforeDestroy',(gg,{unit})=>{if(unit.owner!==owner||unit.name!=='Mancrusher Gargant')return;let a,b;do{a=g.rng.d6();b=g.rng.d6();}while(a===b);const w=a>b?owner:1-owner;const c=unit.models[0];const pts=[];for(let k=0;k<8;k++)pts.push({x:c.x+3*Math.cos(k*Math.PI/4),y:c.y+3*Math.sin(k*Math.PI/4)});pts.push({x:c.x,y:c.y});
  const foes=g.live(1-owner).filter(e=>e!==unit);const hit=(p)=>foes.filter(e=>e.models.some(m=>Math.max(0,Math.hypot(m.x-p.x,m.y-p.y)-m.r)<=2));
  const ag=g.agents[w];let p=ag.choose?ag.choose(g,'Timber!',pts,{w}):null;if(!p){p=pts.slice().sort((x,y)=>w===owner?hit(y).length-hit(x).length:hit(x).length-hit(y).length)[0];}
  for(const e of hit(p))g.mortal(e,g.rng.d3(),null);});
};
