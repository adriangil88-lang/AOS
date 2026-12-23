'use strict';
// 50 Sons of Behemat — Stone Lobbas (PDF oficial Warhammer Community). Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>G.gap(m,mm)<=r));
 const vis=(a,b)=>g.visible(a,b);
 const melee=cx=>!cx.w||cx.w.k==='melee';
 // Boulder Basher — Note: "Add the Hero keyword to your general's warscroll and remove the Reinforcements keyword."
 for(const u of mine().filter(x=>x.general)){u.kw=u.kw.filter(k=>k!=='REINFORCEMENTS');if(!u.kw.includes('HERO'))u.kw.push('HERO');u.reinf=false;}
 // Bowled Over — Your Shooting Phase, Declare: "Pick an enemy unit that was allocated any damage points by a friendly unit's shooting attacks this turn to be the target." Effect: "Roll a dice. On a 3+, until the start of your next turn, each time your opponent makes a charge roll for the target, they must change the highest D6 to match the lowest D6."
 g.on('damaged',(gg,{unit,src})=>{if(g.phase==='shooting'&&src&&src.owner===owner&&unit.owner!==owner)unit._bowled=tk();});
 A[owner].push({name:'Bowled Over',phase:'shooting',who:'own',trait:false,can:()=>g.live(1-owner).some(u=>u._bowled===tk()),run(ag){const l=g.live(1-owner).filter(u=>u._bowled===tk());const t=ag.pickTarget?ag.pickTarget(g,gen()||g.live(owner)[0],l,'Bowled Over'):l[0];if(g.rng.d6()>=3)g.addFx(t,{k:'chargeLow',flag:true,until:'nextturn'});}});
 // Close One Eye! — Your Hero Phase, Declare: "Pick your general to use this ability, then pick another friendly unit wholly within 12" of them to be the target." Effect: "Add 1 to hit rolls for the target's shooting attacks for the rest of the turn."
 A[owner].push({name:'Close One Eye!',phase:'hero',who:'own',can:()=>!!gen()&&coe().length>0,run(ag){const l=coe();const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Close One Eye!')[0]:l[0];g.addFx(t,{k:'hit',v:1,until:'turn',cond:cx=>!cx.w||cx.w.k==='ranged'});}});
 function coe(){const x=gen();return x?g.live(owner).filter(u=>u!==x&&wh(u,x,12)):[];}
 // Surly Sorts — Once Per Battle, Any Combat Phase, Declare: "Pick a friendly unit in combat to be the target." Effect: "Add 1 to the Attacks characteristic of the target's melee weapons for the rest of the turn."
 if(pick()==='Surly Sorts')A[owner].push({name:'Surly Sorts',phase:'combat',who:'any',oncePerBattle:true,can:()=>g.live(owner).some(u=>g.inCombat(u)),run(ag){const l=g.live(owner).filter(u=>g.inCombat(u));const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Surly Sorts')[0]:l[0];g.addFx(t,{k:'atk',v:1,until:'turn',cond:melee});}});
 // Greedy and Grabby — Passive: "Add 5 to the control scores of friendly units."
 if(pick()==='Greedy and Grabby')for(const u of mine())g.addFx(u,{k:'ctl',v:5,until:'battle'});
 // 'Ard 'Ead — Once Per Battle, Any Combat Phase, Effect: "Add 1 to hit rolls for combat attacks made with your general's 'Eadbutt for the rest of the turn."
 if(enh()==="'Ard 'Ead")A[owner].push({name:"'Ard 'Ead",phase:'combat',who:'any',oncePerBattle:true,can:()=>!!gen(),run(){g.addFx(gen(),{k:'hit',v:1,until:'turn',cond:cx=>!!cx.w&&cx.w.n==="'Eadbutt"});}});
 // Hungry Gobbler — End of Any Turn, Effect: "If any enemy models were slain by your general's combat attacks this turn, Heal (D3) your general."
 if(enh()==='Hungry Gobbler'){let slew=-1;g.on('modelSlain',(gg,{unit,src})=>{if(unit.owner!==owner&&src&&src===gen()&&g._inFight===src)slew=tk();});
  A[owner].push({name:'Hungry Gobbler',phase:'end',who:'any',can:()=>!!gen()&&slew===tk(),run(){if(!g.fx(gen(),'noHeal',{}).has)g.heal(gen(),g.rng.d3());}});}
 // Humongous Strides — Passive: "Add 1 to charge rolls for your general."
 if(enh()==='Humongous Strides'&&gen())g.addFx(gen(),{k:'charge',v:1,until:'battle'});
 // Lucky Rock — Once Per Battle, Your Shooting Phase, Effect: "Add 1 to the Attacks characteristic of your general's Hurlin' Rocks for the rest of the turn."
 if(enh()==='Lucky Rock')A[owner].push({name:'Lucky Rock',phase:'shooting',who:'own',oncePerBattle:true,can:()=>!!gen(),run(){g.addFx(gen(),{k:'atk',v:1,until:'turn',cond:cx=>!!cx.w&&cx.w.n==="Hurlin' Rocks"});}});
 // Drop, Toss Or Roll — Your Shooting Phase, Effect: "Pick 1 of the following effects to apply to this unit for the rest of the turn. You cannot pick the same effect to apply to any other friendly units this turn. • Drop: This unit's ranged weapons have Shoot in Combat. • Toss: Add 6" to the Range characteristic of this unit's ranged weapons. • Roll: Add 1 to hit rolls for this unit's shooting attacks."
 const dtr={t:-1,used:new Set()};
 g.unitAbilities['Rock-Hurler:Drop, Toss Or Roll']={phase:'shooting',can:()=>{if(dtr.t!==tk()){dtr.t=tk();dtr.used=new Set();}return dtr.used.size<3;},run(ag,u){if(dtr.t!==tk()){dtr.t=tk();dtr.used=new Set();}
  const opts=['Drop','Toss','Roll'].filter(o=>!dtr.used.has(o));if(!opts.length)return;const c=ag.choose?ag.choose(g,'Drop, Toss Or Roll',opts,{u}):opts[0];dtr.used.add(c);
  if(c==='Drop')g.addFx(u,{k:'shootInCombat',flag:true,until:'turn'});else if(c==='Toss')g.addFx(u,{k:'range',v:6,until:'turn'});else g.addFx(u,{k:'hit',v:1,until:'turn',cond:cx=>!cx.w||cx.w.k==='ranged'});}};
};
