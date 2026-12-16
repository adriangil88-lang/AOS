'use strict';
// 26 Nighthaunt — Slasher Host. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 // Wave of Terror — Any Charge Phase, Declare: "Pick a friendly unit to use this ability if it charged this phase and the charge roll was 10+. Then, pick an enemy unit within 1" of it to be the target." Effect: "The target has STRIKE-LAST this turn."
 g.on('chargeRoll',(gg,{unit,raw})=>{if(unit.owner===owner)unit._wot=(raw+g.fx(unit,'charge',{}).sum>=10)?tk():0;});
 A[owner].push({name:'Wave of Terror',phase:'charge',who:'any',trait:true,can:()=>mine().some(w),run(ag){const l=mine().filter(w);const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Wave of Terror')[0]:l[0];const e=g.live(1-owner).filter(t=>G.unitGap(u,t)<=1);if(!e.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,e,'Wave of Terror'):e[0];g.addFx(t,{k:'slast',flag:true,until:'turn'});}});
 function w(u){return !u.destroyed&&u.owner===owner&&u._wot===tk()&&u.chargedTurn===tk();}
 // Ethereal — Passive: "Ignore negative modifiers to save rolls for friendly units (positive and negative)." [VERIFICAR: el texto fuente dice "(positive and negative)"; se ignoran los modificadores positivos y negativos]
 for(const u of mine())g.addFx(u,{k:'ignoreSaveMods',flag:true,until:'battle'});
 // Death Stalkers — Start of the First Battle Round, Declare: "Pick an enemy unit on the battlefield." Effect: "Add 1 to the Rend characteristic of melee weapons used for attacks that target that unit."
 if(pick()==='Death Stalkers')g.on('startRound',()=>{if(g.round!==1)return;const l=g.live(1-owner);if(!l.length)return;const ag=g.agents[owner];const t=ag.pickTarget?ag.pickTarget(g,null,l,'Death Stalkers'):l[0];g.addFx(t,{k:'rend_against',v:1,until:'battle',cond:(cx)=>cx.w&&cx.w.k==='melee'&&cx.att.owner===owner});});
 // Chorus of Terror — Passive: "Subtract 1 from hit rolls for combat attacks that target a friendly unit that charged in the same turn."
 if(pick()==='Chorus of Terror')for(const u of mine())g.addFx(u,{k:'hit_against',v:-1,until:'battle',cond:(cx)=>cx.w&&cx.w.k==='melee'&&u.chargedTurn===tk()});
 // Soulfire Ring — End of Any Turn: "If any models were slain by your general this turn, Heal (D6) your general."
 if(enh()==='Soulfire Ring'){let sl=0;g.on('modelSlain',(gg,{src})=>{if(src&&gen()&&src===gen())sl=tk();});g.on('endTurn',()=>{const x=gen();if(x&&sl===tk()&&!g.fx(x,'noHeal',{}).has)g.heal(x,g.rng.d6());});}
 // Cloaked in Shadow — Passive: "No more than 1 enemy unit can target your general with attacks (shooting or combat) per phase."
 if(enh()==='Cloaked in Shadow'&&gen())g.addFx(gen(),{k:'oneAttacker',flag:true,until:'battle'});
 // Beacon of Nagashizzar — Once Per Battle, Your Hero Phase: "Return 1 slain model to each friendly unit on the battlefield."
 if(enh()==='Beacon of Nagashizzar')A[owner].push({name:'Beacon of Nagashizzar',phase:'hero',who:'own',oncePerBattle:true,can:()=>true,run(){for(const u of g.live(owner))g.returnModels(u,1);}});
 // Shadow's Edge — Passive: "Your general's Sword of Stolen Hours has Crit (Mortal)."
 if(enh()==="Shadow's Edge"&&gen())g.addFx(gen(),{k:'critMortal',flag:true,until:'battle',cond:(cx)=>cx.w&&/Sword of Stolen Hours/.test(cx.w.n)});
 // Discorporate — Your Hero Phase, Declare: "Pick a friendly unit wholly within 9" of this unit to be the target." Effect: "Until the start of your next turn, the target has WARD (5+)."
 g.unitAbilities['Knight of Shrouds:Discorporate']={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>wh(t,u,9));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Discorporate')[0]:l[0];g.addFx(t,{k:'ward',v:5,until:'nextturn'});}};
 // Drawn to War — Passive: "Your general has WARD (4+) while they are within 1" of this unit."
 for(const s of mine().filter(x=>x.name==='Spirit Hosts'))if(gen())g.addFx(gen(),{k:'ward',v:4,until:'battle',cond:()=>!s.destroyed&&G.unitGap(gen(),s)<=1});
 // Reaped Like Corn — Passive: "Combat attacks made by this unit score critical hits on unmodified hit rolls of 5+ if the target unit has 5 or more models."
 for(const u of mine().filter(x=>x.name==='Grimghast Reapers'))g.addFx(u,{k:'crit5',flag:true,until:'battle',cond:(cx)=>cx.w&&cx.w.k==='melee'&&cx.tgt.models.length>=5});
 // Chilling Horde — Passive: "Add 1 to wound rolls for combat attacks made by this unit if it charged in the same turn."
 for(const u of mine().filter(x=>x.name==='Chainrasps'))g.addFx(u,{k:'wound',v:1,until:'battle',cond:(cx)=>cx.w&&cx.w.k==='melee'&&u.chargedTurn===tk()});
};
