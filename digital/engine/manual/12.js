'use strict';
// Texto literal — Spirit of Grimnir (Passive): «Effect: You can re-roll activation rolls you make for the 'Ur-gold Runes' ability (see Battle Traits).»
// 12 Fyreslayers — Saga Axeband. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};g.runes=g.runes||[{},{}];
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 const melee=(cx)=>cx.w&&cx.w.k==='melee';
 // Awaken the Runes — Once Per Battle Round, Start of Your Turn, Declare: "Pick 1 of the ur-gold runes on the right, then make an activation roll of D6. Each ur-gold rune can only be activated once per battle." Effect: "On a 1-5, the rune's standard effect applies. On a 6, the rune's enhanced effect applies as well. The effects last until the start of your next turn."
 const RUNES={
  // Rune of Fury — Standard: "Add 1 to hit rolls for combat attacks made by friendly units." Enhanced: "In addition, add 1 to the Attacks characteristic of your units' melee weapons."
  'Rune of Fury':[(u)=>g.addFx(u,{k:'hit',v:1,until:'nextturn',cond:(cx)=>cx.mode==='melee'}),(u)=>g.addFx(u,{k:'atk',v:1,until:'nextturn',cond:melee})],
  // Rune of Searing Heat — Standard: "Add 1 to the Rend characteristic of your units' melee weapons." Enhanced: "In addition, add 1 to the Damage characteristic of your units' melee weapons."
  'Rune of Searing Heat':[(u)=>g.addFx(u,{k:'rend',v:1,until:'nextturn',cond:melee}),(u)=>g.addFx(u,{k:'dmg',v:1,until:'nextturn',cond:melee})],
  // Rune of Fiery Determination — Standard: "Your units have WARD (5+)." Enhanced: "In addition, add 1 to save rolls for friendly units."
  'Rune of Fiery Determination':[(u)=>g.addFx(u,{k:'ward',v:5,until:'nextturn'}),(u)=>g.addFx(u,{k:'save',v:1,until:'nextturn'})],
  // Rune of Relentless Zeal — Standard: "Add 2" to the Move characteristic of your units." Enhanced: "In addition, add 2 to charge rolls for your units."
  'Rune of Relentless Zeal':[(u)=>g.addFx(u,{k:'move',v:2,until:'nextturn'}),(u)=>g.addFx(u,{k:'charge',v:2,until:'nextturn'})]};
 g._rune=g._rune||[null,null];
 g.on('reinforced',(gg,{unit})=>{const R=g._rune[owner];if(!R||unit.owner!==owner||g.active!==owner)return;RUNES[R.r][0](unit);if(R.roll===6)RUNES[R.r][1](unit);}); // una unidad de reemplazo que llega mientras la runa está activa también la recibe («your units»)
 g.on('startTurn',(gg,{player})=>{if(player!==owner)return;g._rune[owner]=null;g._runeRound=g._runeRound||[0,0];if(g._runeRound[owner]===g.round)return;const left=Object.keys(RUNES).filter(r=>!g.runes[owner][r]);if(!left.length)return;const ag=g.agents[owner];
  const r=ag.choose?ag.choose(g,'Awaken the Runes',left.concat([null]),{}):left[0];if(!r)return;g._runeRound[owner]=g.round;g.runes[owner][r]=true;
  let roll=g.rng.d6();if(enh()==='Spirit of Grimnir'&&roll<6&&(!ag.decide||ag.decide(g,'Spirit of Grimnir',{roll,r})))roll=g.rng.d6();
  g.say(`  J${owner+1} activa ${r} (tirada ${roll})`);g._rune[owner]={r,roll};for(const u of mine()){RUNES[r][0](u);if(roll===6)RUNES[r][1](u);}});
 // Magmic Tunnels — Once Per Battle, Start of the First Battle Round: "Pick up to 2 friendly units. Remove them from the battlefield and set them up again anywhere on the battlefield more than 6" from all enemy units."
 if(pick()==='Magmic Tunnels')g.on('startRound',(gg,{round})=>{if(round!==1)return;const ag=g.agents[owner];const l=g.live(owner);const ps=ag.pickUnits?ag.pickUnits(g,owner,l,2,'Magmic Tunnels'):l.slice(0,2);
  for(const u of ps){const foes=g.live(1-owner);let best=null;for(let i=0;i<900&&!best;i++){const p=ag.deployPoint?ag.deployPoint(g,u,i):{x:1+(i*37)%28,y:1+((i*53)%20)};const tmp={models:G.formation(u.models.length,u.r,p.x,p.y)};if(tmp.models.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=g.W-m.r&&m.y<=g.H-m.r)&&foes.every(e=>G.unitGap(tmp,e)>6)&&!g.overlapAny(u,tmp.models))best=tmp.models;}if(best)u.models=best;}});
 // Fyresteel Throwing Axes — Once Per Turn (Army), Your Shooting Phase, Declare: "Pick any number of friendly units that are not in combat and are within 10" of any enemy units." Effect: "For each of those units, pick a visible enemy unit within 10" of it and roll a dice. On a 4+, inflict D3 mortal damage on that enemy unit."
 if(pick()==='Fyresteel Throwing Axes')A[owner].push({name:'Fyresteel Throwing Axes',phase:'shooting',who:'own',oncePerTurn:true,can:()=>g.live(owner).some(fa),
  run(ag){for(const u of g.live(owner).filter(fa)){if(ag.decide&&!ag.decide(g,'Fyresteel Throwing Axes',{u}))continue;const l=g.live(1-owner).filter(t=>g.visible(u,t)&&G.unitGap(u,t)<=10);if(!l.length)continue;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Fyresteel Throwing Axes'):l[0];if(g.rng.d6()>=4)g.mortal(t,g.rng.d3(),u);}}});
 function fa(u){return !g.inCombat(u)&&g.live(1-owner).some(t=>G.unitGap(u,t)<=10);}
 // Too Stubborn to Die — Start of Any Turn: "Heal (D3) your general."
 if(enh()==='Too Stubborn to Die'){const h=()=>{const x=gen();if(x)g.heal(x,g.rng.d3());};g.on('startTurn',h);}
 // Horn of Grimnir — Your Hero Phase, Declare: "Pick your general to use this ability if they are not in combat." Effect: "Roll a dice for each friendly unit on the battlefield that has any slain models. On a 3+, you can return 1 slain model to that unit."
 if(enh()==='Horn of Grimnir')A[owner].push({name:'Horn of Grimnir',phase:'hero',who:'own',can:()=>!!gen()&&!g.inCombat(gen()),run(){for(const u of g.live(owner))if(u.models.length<u.n0&&g.rng.d6()>=3)g.returnModels(u,1);}});
 // Powerful Presence — Passive: "Add 3 to your general's control score."
 if(enh()==='Powerful Presence'&&gen())g.addFx(gen(),{k:'ctl',v:3,until:'battle'});
 // Icon of Grimnir — Passive: "Add 1 to save rolls for friendly units while they are wholly within 12" of this unit."
 for(const b of mine().filter(x=>x.name==='Battlesmith'))for(const u of mine())g.addFx(u,{k:'save',v:1,until:'battle',cond:()=>!b.destroyed&&wh(u,b,12)});
 // Plant the Icon — Once Per Battle, Any Hero Phase: "For the rest of the turn, friendly units have WARD (5+) while they are wholly within 12" of this unit."
 g.unitAbilities['Battlesmith:Plant the Icon']={phase:'hero',who:'any',oncePerBattle:true,run(ag,b){for(const u of mine())g.addFx(u,{k:'ward',v:5,until:'turn',cond:()=>!b.destroyed&&wh(u,b,12)});}};
 // Duty Unto Death — Passive: "While your general is wholly within this unit's combat range, both this unit and your general have WARD (5+)."
 for(const h of mine().filter(x=>x.name==='Hearthguard Berzerkers'))for(const t of [h,gen()].filter(Boolean))g.addFx(t,{k:'ward',v:5,until:'battle',cond:()=>gen()&&!h.destroyed&&wh(gen(),h,3)});
 // Whirlwind of Destruction — Passive: "Add 1 to the Attacks characteristic of this unit's melee weapons if it charged in the same turn."
 for(const u of mine().filter(x=>x.name==='Vulkite Berzerkers'))g.addFx(u,{k:'atk',v:1,until:'battle',cond:(cx)=>melee(cx)&&u.chargedTurn===tk()});
};
