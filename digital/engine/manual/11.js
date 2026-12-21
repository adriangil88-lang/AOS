'use strict';const OD=require('../geom.js').objDist;
// Texto literal — A Worthy Challenge (Once Per Battle, Any Combat Phase): «Declare: Pick an enemy unit that started the battle with 3 or fewer models and is in combat with your general to be the target. Effect: Your opponent must decide whether the target will accept or refuse your general's challenge. • If they accept, for the rest of the phase, when your general and the target are picked to use a FIGHT ability, all of their attacks must target each other. • If they refuse, the target has STRIKE-LAST for the rest of the phase.»
// 11 Flesh-eater Courts — Charnel Watch. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');const {OBJ_R}=require('../turn.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};g.delusion=g.delusion||[null,null];g.delusionLast=g.delusionLast||[null,null];
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 const touching=(u,o)=>u.models.some(m=>OD(o,m.x,m.y)-m.r<=0);
 const contesting=(m)=>g.objectives.some(o=>OD(o,m.x,m.y)-m.r<=0);
 const believes=(d)=>g.delusion[owner]===d;
 const options=()=>['Great Feast','Knightly Host'].concat(pick()==='Delusion of the Sentinel'?['Sentinel']:[]).concat(pick()==='Delusion of the Hunter'?['Hunter']:[]);
 // Delusions and Madness — Once Per Battle Round (Army), Start of Battle Round, Declare: "You must use this ability at the start of each battle round. If it is the first battle round, pick a DELUSION. Otherwise, make a delusion roll by rolling a D6." Effect: "On a 1-3, you must pick a different DELUSION to the one you picked last time. On a 4+, you must pick the same DELUSION as last time. For the rest of the battle round, you believe the DELUSION you picked."
 g.on('startRound',(gg,{round})=>{const ag=g.agents[owner],opts=options(),last=g.delusionLast[owner];let choices=opts;
  if(round>1){let r=g.rng.d6();
   // Almost Lucid — Once Per Battle, Reaction: "You declared the 'Delusions and Madness' ability" "Effect: You can re-roll the delusion roll."
   if(enh()==='Almost Lucid'&&!g._lucid&&(!ag.decide||ag.decide(g,'Almost Lucid',{r,last}))){g._lucid=true;r=g.rng.d6();}
   choices=r>=4?[last]:opts.filter(o=>o!==last);}
  const d=choices.length===1?choices[0]:(ag.choose?ag.choose(g,'Delusion',choices,{round}):choices[0]);g.delusion[owner]=d;g.delusionLast[owner]=d;g.say(`  J${owner+1} cree en la Ilusión: ${d}`);});
 // Delusion of the Great Feast — Once Per Turn (Army), End of Any Turn, Declare: "If you believe this DELUSION, pick each friendly unit on the battlefield to be the targets." Effect: "Heal (1) each target. If the target is a SERFS unit, return D3 slain models to it instead."
 g.on('endTurn',()=>{if(!believes('Great Feast'))return;for(const u of g.live(owner)){if(u.kw.includes('SERFS'))g.returnModels(u,g.rng.d3());else g.heal(u,1);}});
 // Delusion of the Knightly Host — Passive: "While you believe this DELUSION, if the unmodified charge roll for a friendly HERO or KNIGHTS unit is 8+, add 1 to hit rolls for that unit's combat attacks for the rest of the turn."
 g.on('chargeRoll',(gg,{unit,raw})=>{if(unit.owner===owner&&believes('Knightly Host')&&raw>=8&&(unit.kw.includes('HERO')||unit.kw.includes('KNIGHTS')))g.addFx(unit,{k:'hit',v:1,until:'turn',cond:(cx)=>cx.mode==='melee'});});
 // Delusion of the Sentinel — Passive: "While you believe this DELUSION, add 1 to ward rolls for friendly units while each model in the unit is contesting an objective."
 if(pick()==='Delusion of the Sentinel')for(const u of mine())g.addFx(u,{k:'wardRoll',v:1,until:'battle',cond:()=>believes('Sentinel')&&u.models.every(contesting)});
 // Delusion of the Hunter — Passive: "While you believe this DELUSION, add 1 to wound rolls for combat attacks made by friendly units while no models in the unit are contesting an objective."
 if(pick()==='Delusion of the Hunter')for(const u of mine())g.addFx(u,{k:'wound',v:1,until:'battle',cond:(cx)=>cx.mode==='melee'&&believes('Hunter')&&!u.models.some(contesting)});
 // Companion of the Hunt — End of Any Turn: "If your general is not in combat, they can move 3". They cannot move into combat during any part of that move."
 if(enh()==='Companion of the Hunt')g.on('endTurn',()=>{const x=gen();if(!x||g.inCombat(x))return;const ag=g.agents[owner];const dest=ag.moveDest?ag.moveDest(g,x,3):g.centroid(x);g.translate(x,dest,3,'noCombat');});
 // A Worthy Challenge — Once Per Battle, Any Combat Phase, Declare: "Pick an enemy unit that started the battle with 3 or fewer models and is in combat with your general to be the target." Effect: "Your opponent must decide whether the target will accept or refuse your general's challenge. If they accept, for the rest of the phase, when your general and the target are picked to use a FIGHT ability, all of their attacks must target each other. If they refuse, the target has STRIKE-LAST for the rest of the phase."
 if(enh()==='A Worthy Challenge')A[owner].push({name:'A Worthy Challenge',phase:'combat',who:'any',oncePerBattle:true,can:()=>!!gen()&&wc().length>0,
  run(ag){const x=gen(),l=wc();const t=ag.pickTarget?ag.pickTarget(g,x,l,'A Worthy Challenge'):l[0];const op=g.agents[1-owner];const acc=op.decide?op.decide(g,'Accept challenge',{x,t}):true;if(acc){x._forceTarget=t;t._forceTarget=x;x._forceTurn=t._forceTurn=tk();}else g.addFx(t,{k:'slast',flag:true,until:'phase'});}});
 function wc(){const x=gen();return x?g.enemiesInCombat(x).filter(t=>t.n0<=3):[];}
 // Choirmaster — Once Per Battle, Your Shooting Phase, Declare: "Pick a visible enemy unit within 6" of your general to be the target." Effect: "For the rest of the turn, add 1 to the Damage characteristic of friendly units' ranged weapons for attacks that target that enemy unit."
 if(enh()==='Choirmaster')A[owner].push({name:'Choirmaster',phase:'shooting',who:'own',oncePerBattle:true,can:()=>!!gen()&&cm().length>0,run(ag){const l=cm();const t=ag.pickTarget?ag.pickTarget(g,gen(),l,'Choirmaster'):l[0];for(const u of mine())g.addFx(u,{k:'dmg',v:1,until:'turn',cond:(cx)=>cx.w&&cx.w.k==='ranged'&&cx.tgt===t});}});
 function cm(){const x=gen();return x?g.live(1-owner).filter(t=>g.visible(x,t)&&G.unitGap(x,t)<=6):[];}
 // Sound the Pursuit! — Your Hero Phase, Declare: "Pick a friendly unit wholly within 12" of this unit to be the target, then make a casting roll of 2D6." Effect: "On a 6+, until the start of your next turn, when making charge rolls for the target, add 1 to the number of dice rolled, to a maximum of 3, then remove 1 dice of your choice and use the remaining dice as the charge roll."
 g.unitAbilities['Abhorrant Gorewarden:Sound the Pursuit!']={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>wh(t,u,12));const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Sound the Pursuit!')[0]:l[0];if(g.cast(owner,u)>=6)g.addFx(t,{k:'chargeKeep',flag:true,until:'nextturn'});}};
 // Lie of the Land — Your Movement Phase: "If this unit is not in combat and is wholly within 6" of a battlefield edge, remove this unit from the battlefield and set it up again wholly within 6" of a battlefield edge and more than 6" from all enemy units."
 g.unitAbilities['Royal Beastflayers:Lie of the Land']={phase:'movement',run(ag,u){const edge=(m)=>Math.min(m.x,m.y,g.W-m.x,g.H-m.y)-m.r<=6;if(g.inCombat(u)||!u.models.every(edge))return;const foes=g.live(1-owner);for(let i=0;i<600;i++){const s=i%4,t=((i*7919)%1000)/1000,d=0.7+((i*13)%50)/10;const p=s===0?{x:t*g.W,y:d}:s===1?{x:t*g.W,y:g.H-d}:s===2?{x:d,y:t*g.H}:{x:g.W-d,y:t*g.H};const pp=ag.deployPoint?ag.deployPoint(g,u,i):p;const tmp={models:G.formation(u.models.length,u.r,pp.x,pp.y)};if(tmp.models.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=g.W-m.r&&m.y<=g.H-m.r&&edge(m))&&foes.every(e=>G.unitGap(tmp,e)>6)&&!g.overlapAny(u,tmp.models)){u.models=tmp.models;u.movedTurn=tk();return;}}}};
 // Holy Blades of Bone — Any Combat Phase, Declare: "Pick an enemy unit in combat with this unit and that charged this turn to be the target." Effect: "Roll a dice for each model in the target unit. For each 5+, inflict 1 mortal damage on the target unit."
 g.unitAbilities['Crypt Horrors:Holy Blades of Bone']={phase:'combat',who:'any',run(ag,u){const l=g.enemiesInCombat(u).filter(t=>t.chargedTurn===tk());if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Holy Blades of Bone'):l[0];let k=0;for(let i=0;i<t.models.length;i++)if(g.rng.d6()>=5)k++;if(k)g.mortal(t,k,u);}};
 // Unholy Chorus — Your Shooting Phase, Declare: "Pick a visible enemy unit within 10" of this unit to be the target." Effect: "For the rest of the turn, subtract an amount from the target's control score equal to the number of damage points allocated to the target this phase by this unit's shooting attacks."
 g.on('damaged',(gg,{unit,src,n})=>{if(src&&src.owner===owner&&src.name==='Crypt Flayers'&&g.phase==='shooting'){unit._chorus=unit._chorus||{};unit._chorus[src.id]=(unit._chorus[src.id]||0)+n;unit._chorusT=tk();}});
 g.unitAbilities['Crypt Flayers:Unholy Chorus']={phase:'shooting',run(ag,u){const l=g.live(1-owner).filter(t=>g.visible(u,t)&&G.unitGap(u,t)<=10&&t._chorusT===tk()&&t._chorus&&t._chorus[u.id]);if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Unholy Chorus'):l[0];g.addFx(t,{k:'ctl',v:-t._chorus[u.id],until:'turn'});}};
 g.on('startTurn',()=>{for(const u of g.units)if(u._chorus)u._chorus=null;});
};
