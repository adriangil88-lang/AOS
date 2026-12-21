'use strict';const OD=require('../geom.js').objDist;
// Texto literal — Summon Loyal Subjects (Your Movement Phase): «Declare: Pick a friendly HERO with any noble deeds points to use this ability. Effect: Spend any number of that HERO's noble deeds points as follows: • Spend 1 point to return 1 model to a friendly Cryptguard unit within 9". • Spend 2 points to return 1 model to a friendly Morbheg Knights unit within 9".»
// Texto literal — Predator's Pounce (Passive): «Effect: This unit can use CHARGE abilities even if it used a RETREAT ability in the same turn. In addition, no mortal damage is inflicted on this unit when it uses RETREAT abilities.»
// 10 Flesh-eater Courts — Carrion Retainers. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');const {OBJ_R}=require('../turn.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const touching=(u,o)=>u.models.some(m=>OD(o,m.x,m.y)-m.r<=0);
 // Noble Deeds — Passive: "Each time a friendly HERO uses a FIGHT ability, after its attacks have been resolved, give that HERO a number of noble deeds points equal to the number of damage points allocated by that ability. Each HERO can have a maximum of 6 noble deeds points at any time."
 // «after its attacks have been resolved … damage points allocated by that ability» = daño causado por esa habilidad FIGHT (afterFight)
 g.on('afterFight',(gg,{unit,dealt})=>{if(unit.owner!==owner||!unit.kw.includes('HERO'))return;unit.tokens.deeds=Math.min(6,(unit.tokens.deeds||0)+(dealt||0));});
 // Feeding Frenzy — Passive: "Add 1 to the Attacks characteristic of melee weapons used by friendly units while they are wholly within 12" of any friendly HEROES that have 6 noble deeds points."
 for(const u of mine())g.addFx(u,{k:'atk',v:1,until:'battle',cond:(cx)=>cx.w&&cx.w.k==='melee'&&g.live(owner).some(h=>h.kw.includes('HERO')&&(h.tokens.deeds||0)>=6&&wh(u,h,12))});
 // Summon Loyal Subjects — Your Movement Phase, Declare: "Pick a friendly HERO with any noble deeds points to use this ability." Effect: "Spend any number of that HERO's noble deeds points as follows: Spend 1 point to return 1 model to a friendly Cryptguard unit within 9". Spend 2 points to return 1 model to a friendly Morbheg Knights unit within 9"."
 A[owner].push({name:'Summon Loyal Subjects',phase:'movement',who:'own',trait:true,can:()=>g.live(owner).some(h=>h.kw.includes('HERO')&&(h.tokens.deeds||0)>0),
  run(ag){const hs=g.live(owner).filter(h=>h.kw.includes('HERO')&&(h.tokens.deeds||0)>0);const h=ag.pickUnits?ag.pickUnits(g,owner,hs,1,'Summon Loyal Subjects')[0]:hs[0];
   while((h.tokens.deeds||0)>0){const opts=[];for(const [nm,c] of [['Cryptguard',1],['Morbheg Knights',2]])for(const t of g.live(owner))if(t.name===nm&&t.models.length<t.n0&&G.unitGap(h,t)<=9&&h.tokens.deeds>=c)opts.push({t,c});if(!opts.length)break;
    const o=ag.choose?ag.choose(g,'Summon Loyal Subjects',opts.concat([null]),{h}):opts[0];if(!o)break;h.tokens.deeds-=o.c;g.returnModels(o.t,1);}}});
 // Crusading Army — Passive: "Add 1 to run rolls and charge rolls for friendly units."
 if(pick()==='Crusading Army')for(const u of mine()){g.addFx(u,{k:'run',v:1,until:'battle'});g.addFx(u,{k:'charge',v:1,until:'battle'});}
 // Defenders of the Realm — Passive: "Add 1 to save rolls for friendly units that are contesting an objective you control."
 if(pick()==='Defenders of the Realm')for(const u of mine())g.addFx(u,{k:'save',v:1,until:'battle',cond:()=>g.objectives.some(o=>o.ctrl===owner&&touching(u,o))});
 // Ulguan Cloak — Passive: "Your general is not visible to enemy models that are more than 12" away from them."
 if(enh()==='Ulguan Cloak'&&gen())g.addFx(gen(),{k:'cloak',flag:true,until:'battle'});
 // Blood-river Chalice — Once Per Battle, Your Hero Phase: "Heal (2D3) your general."
 if(enh()==='Blood-river Chalice')A[owner].push({name:'Blood-river Chalice',phase:'hero',who:'own',oncePerBattle:true,can:()=>!!gen()&&gen().dmg>0,run(){g.heal(gen(),g.rng.expr('2D3'));}});
 // Rousing Oration — Your Hero Phase: "Roll a dice for each friendly unit wholly within 12" of your general. Do not roll a dice for your general. For each 5+, give 1 noble deeds point to your general."
 if(enh()==='Rousing Oration')A[owner].push({name:'Rousing Oration',phase:'hero',who:'own',can:()=>!!gen(),run(){const x=gen();let k=0;for(const u of g.live(owner))if(u!==x&&wh(u,x,12)&&g.rng.d6()>=5)k++;x.tokens.deeds=Math.min(6,(x.tokens.deeds||0)+k);}});
 // Crimson Victuals — Your Hero Phase, Declare: "Pick a visible enemy unit within 18" of your general to be the target, then make a casting roll of 2D6." Effect: "On a 6+, inflict D3 mortal damage on the target. Then, if your Cryptguard unit is within 6" of the target, you can return 1 slain model to your Cryptguard unit for each damage point allocated by this ability."
 if(enh()==='Crimson Victuals')A[owner].push({name:'Crimson Victuals',phase:'hero',who:'own',can:()=>!!gen()&&cv().length>0,
  run(ag){const x=gen(),l=cv();const t=ag.pickTarget?ag.pickTarget(g,x,l,'Crimson Victuals'):l[0];if(g.cast(owner,x)<6)return;const before=t.dmg+(t.n0-t.models.length)*t.hp;g.mortal(t,g.rng.d3(),x);const alloc=Math.max(0,(t.dmg+(t.n0-t.models.length)*t.hp)-before);const cg=g.live(owner).find(u=>u.name==='Cryptguard');if(cg&&alloc>0&&G.unitGap(cg,t)<=6)g.returnModels(cg,alloc);}});
 function cv(){const x=gen();return x?g.live(1-owner).filter(t=>g.visible(x,t)&&G.unitGap(x,t)<=18):[];}
 // Deranged Transformation — Your Hero Phase, Declare: "Pick a visible friendly unit wholly within 18" of this unit to be the target, then make a casting roll of 2D6." Effect: "On a 6+, until the start of your next turn, add 2" to the target's Move characteristic and add 1 to wound rolls for its attacks."
 g.unitAbilities['Abhorrant Archregent:Deranged Transformation']={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>(t===u||g.visible(u,t))&&wh(t,u,18));const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Deranged Transformation')[0]:l[0];if(g.cast(owner,u)<6)return;g.addFx(t,{k:'move',v:2,until:'nextturn'});g.addFx(t,{k:'wound',v:1,until:'nextturn'});}};
 // Royal Bodyguard — Passive: "Add 1 to ward rolls for friendly HEROES that are wholly within this unit's combat range."
 for(const h of mine().filter(x=>x.kw.includes('HERO')))g.addFx(h,{k:'wardRoll',v:1,until:'battle',cond:()=>g.live(owner).some(c=>c.name==='Cryptguard'&&wh(h,c,3))});
 // Predator's Pounce — Passive: "This unit can use CHARGE abilities even if it used a RETREAT ability in the same turn. In addition, no mortal damage is inflicted on this unit when it uses RETREAT abilities."
 for(const u of mine().filter(x=>x.name==='Morbheg Knights')){g.addFx(u,{k:'retreatThenCharge',flag:true,until:'battle'});g.addFx(u,{k:'noRetreatMortal',flag:true,until:'battle'});}
 // Victory Feast — End of Any Turn: "If any models were slain by this unit this turn, Heal (D6) this unit, and this unit can immediately use the 'Retreat' ability without any mortal damage being inflicted on it."
 g.on('modelSlain',(gg,{src})=>{if(src&&src.owner===owner&&src.name==='Varghulf Courtier')src._slewT=tk();});
 g.on('endTurn',()=>{for(const u of g.live(owner).filter(x=>x.name==='Varghulf Courtier'&&x._slewT===tk())){g.heal(u,g.rng.d6());const ag=g.agents[owner];if(g.inCombat(u)&&(!ag.decide||ag.decide(g,'Victory Feast retreat',{u}))){const e=g.centroid(u);const f=g.enemiesInCombat(u)[0];const fc=g.centroid(f);g.addFx(u,{k:'noRetreatMortal',flag:true,until:'turn'});g.doMove(u,'retreat',ag.retreatDest?ag.retreatDest(g,u):{x:e.x+(e.x-fc.x)*3,y:e.y+(e.y-fc.y)*3});}}});
};
