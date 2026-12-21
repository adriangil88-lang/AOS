'use strict';
// Texto literal — Strike Where Needed (Once Per Battle, You declared a RETREAT ability): «Used By: The unit using that RETREAT ability. Effect: No mortal damage is inflicted on that unit by that RETREAT ability. In addition, that unit can still use CHARGE abilities this turn even though it used a RETREAT ability.»
// 43 Stormcast Eternals — Vigilant Brotherhood. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 const touching=(u,o)=>u.models.some(m=>require('../geom.js').objDist(o,m.x,m.y)-m.r<=0); // geometría real del objetivo (círculo o rectángulo)
 // 'wholly within friendly territory' para un objetivo (círculo de 2"): centro y 16 puntos del borde
 const whollyT=(o)=>{if(!g.inTerritory(o,owner))return false;for(const q of G.objOutline(o))if(!g.inTerritory(q,owner))return false;return true;};
 const vis=(a,b)=>!g.visible||g.visible(a,b);
 // Shield of Azyr — Once Per Turn, Your Hero Phase, Declare: "Pick a friendly unit." Effect: "Until the start of your next turn, that unit has WARD (5+)."
 let saKey='';A[owner].push({name:'Shield of Azyr',phase:'hero',who:'own',trait:true,can:()=>saKey!==tk()&&g.live(owner).length>0,run(ag){saKey=tk();const l=g.live(owner);const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Shield of Azyr')[0]:l[0];g.addFx(t,{k:'ward',v:5,until:'nextturn'});}});
 // Storm Charge — Once Per Battle, Your Charge Phase, Declare: "Pick a friendly unit that is not in combat." Effect: "That unit can use CHARGE abilities this turn even if it used a RUN ability in the same turn."
 A[owner].push({name:'Storm Charge',phase:'charge',who:'own',trait:true,oncePerBattle:true,can:()=>g.live(owner).some(u=>!g.inCombat(u)),run(ag){const l=g.live(owner).filter(u=>!g.inCombat(u)).sort((x,y)=>(y.ranTurn===tk())-(x.ranTurn===tk())); /* texto: «Pick a friendly unit that is not in combat» (sin exigir que haya corrido; por defecto se prefiere la que corrió) */ const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Storm Charge')[0]:l[0];g.addFx(t,{k:'runThenCharge',flag:true,until:'turn'});}});
 // Strike Where Needed — Once Per Battle, "You declared a RETREAT ability", Used By: the unit. Effect: "No mortal damage is inflicted on that unit by that RETREAT ability. In addition, that unit can still use CHARGE abilities this turn even though it used a RETREAT ability."
 let swn=pick()==='Strike Where Needed';
 if(swn)g.on('beforeMove',(gg,m)=>{if(!swn||m.kind!=='retreat'||m.unit.owner!==owner)return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Strike Where Needed',{u:m.unit}))return;swn=false;g.addFx(m.unit,{k:'noRetreatMortal',flag:true,until:'turn'});g.addFx(m.unit,{k:'retreatThenCharge',flag:true,until:'turn'});});
 // Blaze of Glory — Once Per Battle, Any Combat Phase, Declare: "Pick a friendly unit that is in combat." Effect: "Until the end of the phase, each time a model in that unit is slain, make a vengeance roll of D6. On a 4+, inflict 1 mortal damage on an enemy unit in combat with that unit."
 if(pick()==='Blaze of Glory'){let on=null,key='';A[owner].push({name:'Blaze of Glory',phase:'combat',who:'any',oncePerBattle:true,can:()=>g.live(owner).some(u=>g.inCombat(u)),run(ag){const l=g.live(owner).filter(u=>g.inCombat(u));on=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Blaze of Glory')[0]:l[0];key=g.round+'.'+g.turn+'.'+g.phase;}});
  g.on('modelSlain',(gg,{unit})=>{if(!on||unit!==on||key!==g.round+'.'+g.turn+'.'+g.phase)return;if(g.rng.d6()<4)return;const es=g.enemiesInCombat(unit);if(!es.length)return;const ag=g.agents[owner];g.mortal(ag.pickTarget?ag.pickTarget(g,unit,es,'Blaze of Glory'):es[0],1,unit);});}
 // Hallowed Scrolls — Passive: "Your general has WARD (5+)."
 if(enh()==='Hallowed Scrolls'&&gen())g.addFx(gen(),{k:'ward',v:5,until:'battle'});
 // Morrda's Talon — Passive: "Your general's Hallowed Greataxe has Crit (Mortal)."
 if(enh()==="Morrda's Talon"&&gen())g.addFx(gen(),{k:'critMortal',flag:true,until:'battle',cond:(cx)=>cx.w&&/Hallowed Greataxe/.test(cx.w.n)});
 // Quicksilver Draught — Once Per Battle, Any Combat Phase, Effect: "Your general has STRIKE-FIRST this phase."
 if(enh()==='Quicksilver Draught')A[owner].push({name:'Quicksilver Draught',phase:'combat',who:'any',oncePerBattle:true,can:()=>!!gen()&&g.inCombat(gen()),run(ag){g.addFx(gen(),{k:'sfirst',flag:true,until:'phase'});}});
 // Null Pendant — Once Per Battle, End of Any Turn, Declare: "Roll a dice for each enemy unit contesting the same objective as your general." Effect: "On a 2+, subtract the roll from the control score of that enemy unit this turn."
 if(enh()==='Null Pendant'){let used=false;g.on('endTurn',()=>{const x=gen();if(used||!x)return;const os=g.objectives.filter(o=>touching(x,o));const es=g.live(1-owner).filter(e=>os.some(o=>touching(e,o)));if(!es.length)return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Null Pendant',{es}))return;used=true;for(const e of es){const r=g.rng.d6();if(r>=2)g.addFx(e,{k:'ctl',v:-r,until:'turn'});}});}
 // Deliver Judgement — Once Per Battle, Any Combat Phase, Declare: "Pick a friendly non-HERO unit wholly within 12" of this unit to be the target." Effect: "The target can use 2 FIGHT abilities this phase. After the first is used, however, the target has STRIKE-LAST for the rest of the phase."
 g.unitAbilities['Lord-Vigilant on Gryph-stalker:Deliver Judgement']={phase:'combat',who:'any',oncePerBattle:true,run(ag,u){const l=g.live(owner).filter(t=>!t.kw.includes('HERO')&&wh(t,u,12)).sort((x,y)=>(g.inCombat(y)?1:0)-(g.inCombat(x)?1:0));if(!l.length)return; /* texto: solo «non-HERO wholly within 12"»; por defecto se prefiere una unidad en combate */ const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Deliver Judgement')[0]:l[0];g.addFx(t,{k:'twoFights',flag:true,until:'phase'});}};
 // Plan the Attack — Your Hero Phase, Declare: "Pick an objective you do not control." Effect: "For the rest of the turn, add 1 to hit rolls for combat attacks made by friendly units that target enemy units contesting that objective."
 g.unitAbilities['Lord-Vigilant on Gryph-stalker:Plan the Attack']={phase:'hero',run(ag,u){const l=g.objectives.filter(o=>o.ctrl!==owner);if(!l.length)return;const o=ag.choose?ag.choose(g,'Plan the Attack',l,{u}):l[0]||l[0];const ob=o||l[0];for(const f of g.live(owner))g.addFx(f,{k:'hit',v:1,until:'turn',cond:(cx)=>cx.w&&cx.w.k==='melee'&&cx.tgt&&touching(cx.tgt,ob)});}};
 // Sense Unholy Sorcery — Passive: "This unit's Gryph-crow is a token. This unit has WARD (5+) while its Gryph-crow is on the battlefield. If you make an unmodified ward roll of 1 for this unit, remove its Gryph-crow from the battlefield."
 for(const u of mine())if(u.name==='Lord-Veritant'){u.crow=true;g.addFx(u,{k:'ward',v:5,until:'battle',cond:()=>u.crow});}
 g.on('wardOne',(gg,{unit})=>{if(unit.owner===owner&&unit.name==='Lord-Veritant')unit.crow=false;});
 // Cleansing Fires — Your Hero Phase, Declare: "Pick a visible enemy unit within 12" of this unit to be the target, then make a chanting roll of D6." Effect: "On a 3+, roll a dice for each model in the target unit. For each 5+, inflict 1 mortal damage on the target unit."
 g.unitAbilities['Lord-Veritant:Cleansing Fires']={phase:'hero',run(ag,u){const l=g.live(1-owner).filter(t=>vis(u,t)&&G.unitGap(u,t)<=12);if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Cleansing Fires'):l[0];if(g.rng.d6()<3)return;let k=0;for(let i=0;i<t.models.length;i++)if(g.rng.d6()>=5)k++;if(k)g.mortal(t,k,u);}};
 // Skirmishers — Passive: "This unit has a coherency range of 2"." (dato de unidad: coherencia)
 for(const u of mine())if(u.name==='Prosecutors')u.coh=2;
 // Heralds of Righteousness — Passive: "When you make a charge roll for this unit, roll 1 additional dice." (chargeDice +1)
 for(const u of mine())if(u.name==='Prosecutors')g.addFx(u,{k:'chargeDice',v:1,until:'battle'});
 // Stalwart Defenders — Passive: "Add 3 to this unit's control score while it contests an objective wholly within friendly territory."
 for(const u of mine())if(u.name==='Liberators')g.addFx(u,{k:'ctl',v:3,until:'battle',cond:()=>g.objectives.some(o=>touching(u,o)&&whollyT(o))});
};
