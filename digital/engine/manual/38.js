'use strict';
// 38 Slaves to Darkness — Bloodwind Legion. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 const touching=(u,o)=>u.models.some(m=>require('../geom.js').objDist(o,m.x,m.y)-m.r<=0); // geometría real del objetivo (círculo o rectángulo)
 const terr=()=>g.cfg&&g.cfg.territory?g.cfg.territory(owner):null;
 const pk=()=>g.round+'.'+g.turn+'.'+g.phase;
 // Eye of the Gods table (PDF LuckyGoat pg38): 1 Snubbed by the Gods: No effect. 2 Ward of Tzeentch: This unit has WARD (6+). 3 Grace of Slaanesh: Add 1 to run rolls for this unit. 4 Blessing of Nurgle: Subtract 1 from wound rolls for attacks that target this unit. 5 Fury of Khorne: Add 1 to the Rend characteristic of this unit's melee weapons. 6 Champion of Chaos: Pick any ability from the table.
 const NAMES=['','Snubbed by the Gods','Ward of Tzeentch','Grace of Slaanesh','Blessing of Nurgle','Fury of Khorne','Champion of Chaos'];
 const gain=(u,r)=>{const ag=g.agents[owner];if(r===6){const o=[2,3,4,5].map(i=>NAMES[i]);const c=ag.choose?ag.choose(g,'Champion of Chaos',o,{u}):o[Math.floor(g.rng.next()*4)];r=NAMES.indexOf(c);}
  u.tokens.eye=u.tokens.eye||{};if(r<2||u.tokens.eye[r])return;u.tokens.eye[r]=true;
  if(r===2)g.addFx(u,{k:'ward',v:6,until:'battle'});else if(r===3)g.addFx(u,{k:'run',v:1,until:'battle'});else if(r===4)g.addFx(u,{k:'wound_against',v:-1,until:'battle'});else if(r===5)g.addFx(u,{k:'rend',v:1,until:'battle',cond:(cx)=>cx.w&&cx.w.k==='melee'});};
 const eye=(u)=>gain(u,g.rng.d6());
 // Eye of the Gods — Once Per Turn, End of Any Turn, Declare: "Pick one of the following friendly units to use this ability: • A unit that is contesting an objective not controlled by your opponent and is not in combat. • A unit that destroyed an enemy unit this turn." Effect: "Roll once on the Eye of the Gods table for that unit. That unit gains the Eye of the Gods passive ability that corresponds to the roll (the unit keeps all Eye of the Gods abilities gained in previous turns). If the same unit gains the same ability more than once in the battle, the effects are not cumulative."
 g.on('beforeDestroy',(gg,{src})=>{if(src&&src.owner===owner)src._killT=tk();});
 g.on('endTurn',()=>{const l=g.live(owner).filter(u=>(g.objectives.some(o=>o.ctrl!==1-owner&&touching(u,o))&&!g.inCombat(u))||u._killT===tk());if(!l.length)return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Eye of the Gods',{l}))return;eye(ag.pickUnits?ag.pickUnits(g,owner,l,1,'Eye of the Gods')[0]:l[0]);});
 // Dreaded Arrival — Setup / Your Movement Phase: "Your Chaos Knights unit is not set up during the deployment phase. Instead, from the second battle round onwards, they can use the following ability: DREADED ARRIVAL (Your Movement Phase) - Effect: Set up this unit wholly within your territory, within 1" of a battlefield edge and more than 6" from all enemy units."
 const ck=mine().find(u=>u.name==='Chaos Knights');if(ck)ck.reserve=true;
 A[owner].push({name:'Dreaded Arrival',phase:'movement',who:'own',trait:true,can:()=>!!ck&&ck.reserve&&!ck.destroyed&&g.round>=2,run(ag){const u=ck,f=g.live(1-owner),t=terr();for(let i=0;i<2000;i++){let p=ag.deployPoint?ag.deployPoint(g,u,i):null;if(!p){const e=Math.floor(g.rng.next()*4),q=g.rng.next();const o=u.r+g.rng.next()*4;p=e===0?{x:o,y:q*g.H}:e===1?{x:g.W-o,y:q*g.H}:e===2?{x:q*g.W,y:o}:{x:q*g.W,y:g.H-o};}
  const ms=G.formation(u.n0,u.r,p.x,p.y),tmp={models:ms};if(ms.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=g.W-m.r&&m.y<=g.H-m.r&&(!t||t(m)))&&ms.some(m=>Math.min(m.x,m.y,g.W-m.x,g.H-m.y)-m.r<=1)&&f.every(e=>G.unitGap(tmp,e)>6)&&!g.overlapAny(u,ms)){g.place(u,p.x,p.y);u.reserve=false;if(!g.units.includes(u))g.units.push(u);return;}}}});
 // The Dread Banner — Once Per Battle, Start of the First Battle Round, Declare: "Pick a friendly Chaos Warriors unit." Effect: "You can immediately roll on the Eye of the Gods table for that unit."
 if(pick()==='The Dread Banner')g.on('startRound',()=>{if(g.round!==1)return;const l=g.live(owner).filter(u=>u.name==='Chaos Warriors');if(!l.length)return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'The Dread Banner',{l}))return;eye(ag.pickUnits?ag.pickUnits(g,owner,l,1,'The Dread Banner')[0]:l[0]);});
 // Fierce Conquerors — Passive: "Add 3 to the control scores of friendly Chaos Warriors units."
 if(pick()==='Fierce Conquerors')for(const u of mine().filter(x=>x.name==='Chaos Warriors'))g.addFx(u,{k:'ctl',v:3,until:'battle'});
 // Mark of Khorne — Passive: "Add 1 to the Rend characteristic of your general's melee weapons if they charged in the same turn."
 if(enh()==='Mark of Khorne'&&gen())g.addFx(gen(),{k:'rend',v:1,until:'battle',cond:(cx)=>cx.w&&cx.w.k==='melee'&&gen().chargedTurn===tk()});
 // Mark of Tzeentch — Once Per Battle, Your Movement Phase, Declare: "Pick a friendly unit on the battlefield. You cannot pick your general." Effect: "Remove that unit from the battlefield and set it up again wholly within 6" of your general and more than 6" from all enemy units. It cannot use MOVE abilities for the rest of the phase."
 if(enh()==='Mark of Tzeentch'){A[owner].push({name:'Mark of Tzeentch',phase:'movement',who:'own',oncePerBattle:true,can:()=>!!gen()&&g.live(owner).some(u=>u!==gen()),run(ag){const l=g.live(owner).filter(u=>u!==gen());const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Mark of Tzeentch')[0]:l[0];const f=g.live(1-owner),x=gen(),keep=u.models;u.models=[];
   for(let i=0;i<1500;i++){const p=ag.deployPoint?ag.deployPoint(g,u,i):{x:x.models[0].x+(g.rng.next()-.5)*16,y:x.models[0].y+(g.rng.next()-.5)*16};const ms=G.formation(u.n0,u.r,p.x,p.y),tmp={models:ms};if(ms.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=g.W-m.r&&m.y<=g.H-m.r)&&wh(tmp,x,6)&&f.every(e=>G.unitGap(tmp,e)>6)&&!g.overlapAny(u,ms)){u.models=keep;g.place(u,p.x,p.y);u._tz=pk();return;}}u.models=keep;}});
  g.on('beforeMove',(gg,ev)=>{if(ev.unit._tz===pk()&&ev.kind!=='charge')ev.cancel=true;});}
 // Mark of Nurgle — Passive: "Subtract 1 from wound rolls for combat attacks that target your general."
 if(enh()==='Mark of Nurgle'&&gen())g.addFx(gen(),{k:'wound_against',v:-1,until:'battle',cond:(cx)=>cx.w&&cx.w.k==='melee'});
 // Mark of Slaanesh — Passive: "Your general has STRIKE-FIRST."
 if(enh()==='Mark of Slaanesh'&&gen())g.addFx(gen(),{k:'sfirst',flag:true,until:'battle'});
 // Favoured of the Pantheon — Your Hero Phase, Effect: "Roll a dice. On a 4+, you can roll on the Eye of the Gods table for this unit."
 g.unitAbilities['Chaos Lord:Favoured of the Pantheon']={phase:'hero',run(ag,u){if(g.rng.d6()>=4)eye(u);}};
 // Iron-willed Champion — Any Combat Phase, Declare: "Pick a friendly unit wholly within 12" of this unit to be the target and roll a dice. You cannot pick this unit." Effect: "On a 2+, add 1 to hit rolls for attacks made by the target unit this phase."
 g.unitAbilities['Chaos Lord:Iron-willed Champion']={phase:'combat',who:'any',run(ag,u){const l=g.live(owner).filter(t=>t!==u&&wh(t,u,12));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Iron-willed Champion')[0]:l[0];if(g.rng.d6()>=2)g.addFx(t,{k:'hit',v:1,until:'phase'});}};
 // Devastating Charge — Your Charge Phase, Declare: "If this unit charged this phase, pick an enemy unit within 1" of it to be the target and roll a dice." Effect: "On a 2+, inflict D3 mortal damage on the target."
 g.unitAbilities['Chaos Chariot:Devastating Charge']={phase:'charge',run(ag,u){if(u.chargedTurn!==tk())return;const l=g.live(1-owner).filter(t=>G.unitGap(u,t)<=1);if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Devastating Charge'):l[0];if(g.rng.d6()>=2)g.mortal(t,g.rng.d3(),u);}};
 // Bringers of Desolation — Passive: "Add 1 to wound rolls for combat attacks made by this unit that target an enemy unit that is contesting an objective you do not control."
 for(const u of mine().filter(x=>x.name==='Chaos Warriors'))g.addFx(u,{k:'wound',v:1,until:'battle',cond:(cx)=>cx.w&&cx.w.k==='melee'&&g.objectives.some(o=>o.ctrl!==owner&&touching(cx.tgt,o))});
 // Impaling Charge — Passive: "Add 1 to the Rend characteristic of this unit's Cursed Lances if it charged in the same turn."
 for(const u of mine().filter(x=>x.name==='Chaos Knights'))g.addFx(u,{k:'rend',v:1,until:'battle',cond:(cx)=>cx.w&&/Cursed Lance/.test(cx.w.n)&&u.chargedTurn===tk()});
};
