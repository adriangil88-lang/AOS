'use strict';const OD=require('../geom.js').objDist;
// 05 Cities of Sigmar — Castelite Company. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');const {OBJ_R}=require('../turn.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};g.consecrated=g.consecrated||[];
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const touching=(u,o)=>u.models.some(m=>OD(o,m.x,m.y)-m.r<=0);
 // The Officar's Order — Once Per Battle Round, Start of Battle Round: "Pick a battle tactic card in your hand and place it face-down separately... When you use the command on that card, it is not discarded but returns to your hand... you cannot use the command on it in the same phase it went back into your hand." (depende del sistema de cartas: g.cards.officar(owner))
 g.on('startRound',()=>{if(g.cards&&g.cards.officar)g.cards.officar(owner);});
 // For Sigmar, Charge! — Passive: "Friendly CAVALRY units have STRIKE-FIRST if they charged in the same turn."
 if(pick()==='For Sigmar, Charge!')for(const u of g.units.filter(x=>x.owner===owner&&x.kw.includes('CAVALRY')))g.addFx(u,{k:'sfirst',flag:true,until:'battle',cond:()=>u.chargedTurn===tk()});
 // Ironweld Discipline — Once Per Turn, Enemy Shooting Phase, Declare: "Pick your Ironweld Great Cannon to use this ability." Effect: "Roll a dice. On a 3+, it can use the 'Shoot' ability as if it were your shooting phase."
 if(pick()==='Ironweld Discipline')A[owner].push({name:'Ironweld Discipline',phase:'shooting',who:'enemy',oncePerTurn:true,can:()=>g.live(owner).some(u=>u.name==='Ironweld Great Cannon'),
  run(ag){const c=g.live(owner).find(u=>u.name==='Ironweld Great Cannon');if(g.rng.d6()<3)return;const ts=g.shootTargets(c);if(!ts.length)return;const t=ag.shootTarget?ag.shootTarget(g,c,ts):ts[0];if(t)g.doShoot(c,t);}});
 // Flask of Lethisian Darkwater — Once Per Battle, Start of Any Turn: "Heal (D6) your general."
 if(enh()==='Flask of Lethisian Darkwater')A[owner].push({name:'Flask of Lethisian Darkwater',phase:'start',who:'any',oncePerBattle:true,can:()=>!!gen()&&gen().dmg>0,run(){const x=gen();g.heal(x,g.rng.d6());}});
 // Heirloom Blade — Passive: "Add 1 to the Rend characteristic of your general's Master-forged Longsword."
 if(enh()==='Heirloom Blade')g.addFx(gen(),{k:'rend',v:1,until:'battle',cond:(c)=>c.w&&c.w.n==='Master-forged Longsword'});
 // Brazier of Holy Flame — End of Any Turn, Declare: "Pick a Freeguild Steelhelms unit within your general's combat range." Effect: "You can return up to D3 slain models to that unit."
 if(enh()==='Brazier of Holy Flame')g.on('endTurn',()=>{const x=gen();if(!x)return;const c=g.live(owner).filter(u=>u.name==='Freeguild Steelhelms'&&G.unitGap(x,u)<=3&&u.models.length<u.n0);if(!c.length)return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Brazier of Holy Flame',{c}))return;g.returnModels(ag.pickUnits?ag.pickUnits(g,owner,c,1,'Brazier')[0]:c[0],g.rng.d3());});
 // Glimmering — Passive: "Each phase, you can re-roll 1 hit roll, or 1 wound roll, or 1 save roll made for your general."
 if(enh()==='Glimmering'){const x=gen();if(x)g.addFx(x,{k:'rerollOne',flag:true,until:'battle'});}
 // Decisive Commander — Your Hero Phase, Declare: "Pick a friendly Freeguild Steelhelms unit wholly within 12" of this unit to be the target and roll a dice." Effect: "On a 2+, pick: On Your Feet!: If the target unit is not in combat you can return D3 slain models to it. Yield No Quarter!: Add 3 to the target unit's control score until the start of your next turn."
 g.unitAbilities['Freeguild Cavalier-Marshal:Decisive Commander']={phase:'hero',run(ag,u){const c=g.live(owner).filter(t=>t.name==='Freeguild Steelhelms'&&t.models.every(m=>u.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=12)));if(!c.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,c,'Decisive Commander'):c[0];if(g.rng.d6()<2)return;
  const opts=[];if(!g.inCombat(t)&&t.models.length<t.n0)opts.push('On Your Feet!');opts.push('Yield No Quarter!');const o=ag.choose?ag.choose(g,'Decisive Commander',opts,{u,t}):opts[0];
  if(o==='On Your Feet!')g.returnModels(t,g.rng.d3());else g.addFx(t,{k:'ctl',v:3,until:'nextturn'});}};
 // Consecrate the Land — Your Movement Phase, Declare: "If this unit is contesting an objective you control that is not contested by any enemy models, roll a dice." Effect: "On a 3+, that objective is considered by you to be consecrated. Friendly units have WARD (6+) while they are contesting a consecrated objective. If your opponent gains control of a consecrated objective, it is no longer consecrated."
 g.unitAbilities['Freeguild Steelhelms:Consecrate the Land']={phase:'movement',run(ag,u){const o=g.objectives.find(o=>o.ctrl===owner&&touching(u,o)&&!g.contested(o)[1-owner]);if(!o)return;if(g.rng.d6()>=3&&!g.consecrated.includes(o))g.consecrated.push(o);}};
 g.addConsecrated=true;
 for(const u of g.units.filter(x=>x.owner===owner))g.addFx(u,{k:'ward',v:6,until:'battle',cond:()=>g.consecrated.some(o=>o.ctrl===owner&&touching(u,o))});
 g.on('endTurn',()=>{g.consecrated=g.consecrated.filter(o=>o.ctrl===owner);});
 // Devastating Charge — Any Charge Phase, Declare: "If this unit charged this phase, pick an enemy unit in combat with it to be the target and roll a dice." Effect: "On a 2+, inflict D3 mortal damage on the target."
 g.unitAbilities['Freeguild Cavaliers:Devastating Charge']={phase:'charge',who:'any',run(ag,u){if(u.chargedTurn!==tk())return;const ts=g.enemiesInCombat(u);if(!ts.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,ts,'Devastating Charge'):ts[0];if(g.rng.d6()>=2)g.mortal(t,g.rng.d3(),u);}};
 // Shoot and Shell — Passive: "Each time this unit uses a SHOOT ability, choose either the Cannonball or Grapeshot... The Cannonball can only be chosen if this unit has not used a MOVE ability that turn."
 g.on('chooseProfile',(gg,{unit,mode,group,options})=>{if(unit.owner!==owner||unit.name!=='Ironweld Great Cannon'||mode!=='ranged'||group!=='Great Cannon')return;if(unit.movedTurn===tk()){const k=options.findIndex(n=>/Cannonball/.test(n));if(k>=0&&options.length>1)options.splice(k,1);}});
};
