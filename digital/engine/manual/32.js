'use strict';
// 32 Ossiarch Bonereapers — Mortisan Elite. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner),foes=()=>g.units.filter(u=>u.owner!==owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 const near=(g0,r)=>g0?g.live(owner).filter(u=>g.visible(g0,u)&&wh(u,g0,r)):[];
 const pk=()=>g.round+'.'+g.turn+'.'+g.phase;
 // Relentless Discipline — Once Per Phase (Army), Declare: "Pick a friendly unit to be the target." Effect: "Make a discipline roll of D6. Add 1 to the roll if the target is wholly within 12" of your general. On a 4+, pick 1 of the effects below: • Your Movement Phase: Add 2" to the target's Move characteristic for the rest of the phase. • Your Charge Phase: Add 1 to charge rolls for the target for the rest of the phase. • Any Combat Phase: Add 1 to wound rolls for combat attacks made by the target for the rest of the phase. • Any Combat Phase: The target has WARD (5+) for the rest of the phase."
 // Immaculate Generalship — Passive: "Add 1 to discipline rolls you make."
 // Heralds of Nagash (unit) — Passive: "Add 1 to discipline rolls for this unit while it is not wholly within 12" of your general."
 // Peerless Cohesion — Once Per Turn (Army), Reaction: You declared the 'Relentless Discipline' ability. Effect: "You can use the 'Relentless Discipline' ability for a second time this phase but you must pick a different target to the one you picked the first time."
 let rdKey='',rdN=0,pcTurn=0;
 const discipline=(ag,t)=>{let r=g.rng.d6();if(gen()&&wh(t,gen(),12))r++;if(pick()==='Immaculate Generalship')r++;if(t.name==='Morghast Archai'&&!(gen()&&wh(t,gen(),12)))r++;if(r<4)return;
  const ph=g.phase;if(ph==='movement')g.addFx(t,{k:'move',v:2,until:'phase'});else if(ph==='charge')g.addFx(t,{k:'charge',v:1,until:'phase'});
  else{const o=['Add 1 to wound rolls','WARD (5+)'];const c=ag.choose?ag.choose(g,'Relentless Discipline',o,{t}):o[0];if(c===o[0])g.addFx(t,{k:'wound',v:1,until:'phase',cond:(cx)=>cx.w&&cx.w.k==='melee'});else g.addFx(t,{k:'ward',v:5,until:'phase'});}};
 const rd=(ph,who)=>A[owner].push({name:'Relentless Discipline',phase:ph,who,trait:true,can:()=>{if(rdKey!==pk()){rdKey=pk();rdN=0;}return g.live(owner).length>0&&(rdN===0||(rdN===1&&pick()==='Peerless Cohesion'&&pcTurn!==tk()));},
  run(ag){if(rdKey!==pk()){rdKey=pk();rdN=0;}let l=g.live(owner);const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Relentless Discipline')[0]:l[0];discipline(ag,t);rdN++;
   if(pick()==='Peerless Cohesion'&&pcTurn!==tk()&&l.length>1&&(!ag.decide||ag.decide(g,'Peerless Cohesion',{t}))){pcTurn=tk();const l2=l.filter(x=>x!==t);const t2=ag.pickUnits?ag.pickUnits(g,owner,l2,1,'Peerless Cohesion')[0]:l2[0];discipline(ag,t2);rdN++;}}});
 rd('movement','own');rd('charge','own');rd('combat','any');
 // Heralds of Nagash — Setup / Once Per Turn (Army), Your Movement Phase: "Your unit of Morghast Archai is not set up during the deployment phase. Instead, from the second battle round onwards, it can use the following ability: DREAD DESCENT - Effect: Set up this unit anywhere on the battlefield more than 6" from all enemy units."
 const ma=mine().find(u=>u.name==='Morghast Archai');if(ma)ma.reserve=true;
 A[owner].push({name:'Dread Descent',phase:'movement',who:'own',trait:true,oncePerTurnArmy:true,can:()=>!!ma&&ma.reserve&&!ma.destroyed&&g.round>=2,run(ag){const u=ma,f=g.live(1-owner);for(let i=0;i<900;i++){const p=ag.deployPoint?ag.deployPoint(g,u,i):{x:1+(i*37)%28,y:1+((i*53)%20)};const ms=G.formation(u.n0,u.r,p.x,p.y),tmp={models:ms};if(ms.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=g.W-m.r&&m.y<=g.H-m.r)&&f.every(e=>G.unitGap(tmp,e)>6)&&!g.overlapAny(u,ms)){g.place(u,p.x,p.y);u.reserve=false;if(!g.units.includes(u))g.units.push(u);break;}}}});
 // Shard Storm — Your Hero Phase, Declare: "Pick a visible enemy unit within 12" of your general to be the target, then make a casting roll of 2D6." Effect: "On a 7+, roll a number of dice equal to the number of models in the target unit. For each 5+, inflict 1 mortal damage on the target."
 if(enh()==='Shard Storm')A[owner].push({name:'Shard Storm',phase:'hero',who:'own',can:()=>!!gen()&&ss().length>0,run(ag){const l=ss();const t=ag.pickTarget?ag.pickTarget(g,gen(),l,'Shard Storm'):l[0];if(g.cast(owner,gen())<7)return;let k=0;for(let i=0,n=t.models.length;i<n;i++)if(g.rng.d6()>=5)k++;if(k)g.mortal(t,k,gen());}});
 function ss(){const x=gen();return x?g.live(1-owner).filter(t=>g.visible(x,t)&&G.unitGap(x,t)<=12):[];}
 // Mend Constructs — Your Hero Phase, Declare: "Pick a visible friendly unit wholly within 12" of your general to be the target, then make a casting roll of 2D6." Effect: "On a 6+, Heal (D3) the target."
 if(enh()==='Mend Constructs')A[owner].push({name:'Mend Constructs',phase:'hero',who:'own',can:()=>!!gen()&&near(gen(),12).length>0,run(ag){const l=near(gen(),12);const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Mend Constructs')[0]:l[0];if(g.cast(owner,gen())>=6&&!g.fx(t,'noHeal',{}).has)g.heal(t,g.rng.d3());}});
 // Lode of Saturation — Passive: "Subtract 1 from the Rend characteristic of melee weapons used for combat attacks that target this general."
 if(enh()==='Lode of Saturation'&&gen())g.addFx(gen(),{k:'rend_against',v:-1,until:'battle',cond:(cx)=>cx.w&&cx.w.k==='melee'});
 // Helm of Tyranny — Once Per Battle, End of Your Turn, Declare: "Pick an enemy unit within 12" of your general to be the target and roll a dice." Effect: "On a 3+, subtract 3 from the control score of the target for the rest of the turn."
 if(enh()==='Helm of Tyranny'){let helm=false;g.on('endTurn',(gg,{player})=>{if(player!==owner||!gen()||helm)return;const l=ss0();if(!l.length)return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Helm of Tyranny',{l}))return;helm=true;const t=ag.pickTarget?ag.pickTarget(g,gen(),l,'Helm of Tyranny'):l[0];if(g.rng.d6()>=3)g.addFx(t,{k:'ctl',v:-3,until:'turn'});});}
 function ss0(){const x=gen();return x?g.live(1-owner).filter(t=>G.unitGap(x,t)<=12):[];}
 // Refined Creations — Your Hero Phase, Declare: "Pick a visible friendly unit wholly within 12" of this unit to be the target, then make a casting roll of 2D6." Effect: "On a 5+, the target's melee weapons have Crit (2 Hits) until the start of your next turn."
 g.unitAbilities['Mortisan Ossifector:Refined Creations']={phase:'hero',run(ag,u){const l=near(u,12);if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Refined Creations')[0]:l[0];if(g.cast(owner,u)>=5)g.addFx(t,{k:'crit2',flag:true,until:'nextturn',cond:(cx)=>cx.w&&cx.w.k==='melee'});}};
 // Soulbound Protectors — Passive: "Your general has WARD (5+) while they are within this unit's combat range."
 for(const u of mine().filter(x=>x.name==='Immortis Guard'))if(gen())g.addFx(gen(),{k:'ward',v:5,until:'battle',cond:()=>!u.destroyed&&G.within(gen(),u,3)});
 // Switch Aspects — Any Combat Phase: "Pick 1 of the following effects to apply for the rest of the turn: • Blade-parry Aspect: Subtract 1 from hit rolls for combat attacks that target this unit. • Destroyer Aspect: Ward rolls cannot be made for damage points inflicted by this unit's combat attacks."
 g.unitAbilities['Necropolis Stalkers:Switch Aspects']={phase:'combat',who:'any',run(ag,u){const o=['Blade-parry Aspect','Destroyer Aspect'];const c=ag.choose?ag.choose(g,'Switch Aspects',o,{u}):o[0];if(c===o[0])g.addFx(u,{k:'hit_against',v:-1,until:'turn',cond:(cx)=>cx.w&&cx.w.k==='melee'});else g.addFx(u,{k:'noWardAtk',flag:true,until:'turn',cond:()=>g.phase==='combat'});}};
};
