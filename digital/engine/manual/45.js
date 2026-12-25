'use strict';
// 45 Sylvaneth — Bitterbark Copse. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>G.gap(m,mm)<=r));
 const touching=(u,o)=>u.models.some(m=>require('../geom.js').objGapM(o,m)<=0); // geometría real del objetivo (círculo o rectángulo)
 const vis=(a,b)=>!g.visible||g.visible(a,b);
 const inB=ms=>ms.every(m=>g.inBoard([m]));
 const nearT=(m,T,r)=>{const dx=Math.max(T.x0-m.x,0,m.x-T.x1),dy=Math.max(T.y0-m.y,0,m.y-T.y1);return Math.hypot(dx,dy)-m.r<=r;};
 const anyT=(u,r)=>(g.terrain||[]).some(T=>u.models.some(m=>nearT(m,T,r)));
 const allT=ms=>ms.every(m=>(g.terrain||[]).some(T=>nearT(m,T,3)));
 const heal=(u,n)=>{if(g.fx(u,'noHeal',{}).has)return;g.heal(u,n);};
 const reset=(u,needT,ag)=>{const f=g.live(1-owner);const old=u.models;for(let i=0;i<3000;i++){let p;if(needT&&g.terrain.length&&i%2===0){const T=g.terrain[Math.floor(g.rng.next()*g.terrain.length)];p={x:T.x0+(T.x1-T.x0)*g.rng.next(),y:T.y0+(T.y1-T.y0)*g.rng.next()};}else p=ag.deployPoint?ag.deployPoint(g,u,i):{x:g.rng.next()*g.W,y:g.rng.next()*g.H};
  const ms=G.formation(old.length,u.shape||u.r,p.x,p.y),t={models:ms};if(inB(ms)&&(!needT||allT(ms))&&f.every(e=>G.unitGap(t,e)>6)){u.models=ms;if(g.overlapAny(u,ms)){u.models=old;continue;}return true;}}u.models=old;return false;};
 // Ley Lines — Once Per Turn, End of Any Turn, Effect: "Heal (1) each friendly unit that is within 3" of any terrain features."
 let llKey='';g.on('endTurn',()=>{if(llKey===tk())return;llKey=tk();for(const u of g.live(owner))if(anyT(u,3))heal(u,1);});
 // Strike and Fade — Once Per Turn, End of Any Turn, Declare: "Pick a friendly unit that used a FIGHT ability this turn and is within 3" of any terrain features, then roll a dice." Effect: "On a 2+, remove that unit from the battlefield and set it up again so that each model in the unit is within 3" of any terrain features and more than 6" from all enemy units."
 let sfKey='';g.on('endTurn',()=>{if(sfKey===tk())return;const l=g.live(owner).filter(u=>u.foughtTurn===tk()&&anyT(u,3));if(!l.length)return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Strike and Fade',{l}))return;sfKey=tk();const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Strike and Fade')[0]:l[0];if(g.rng.d6()>=2)reset(u,true,ag);});
 g.on('fought',(gg,{unit})=>{if(unit.owner===owner)unit.foughtTurn=tk();});
 // Vengeful Spirits of the Land — Once Per Turn, End of Any Turn, Declare: "Pick an enemy unit that is contesting an objective and roll a dice." Effect: "On a 4+, inflict D3 mortal damage on that enemy unit."
 if(pick()==='Vengeful Spirits of the Land'){let vk='';g.on('endTurn',()=>{if(vk===tk())return;const l=g.live(1-owner).filter(e=>g.objectives.some(o=>touching(e,o)));if(!l.length)return;vk=tk();const ag=g.agents[owner];const t=ag.pickTarget?ag.pickTarget(g,gen()||g.live(owner)[0],l,'Vengeful Spirits of the Land'):l[0];if(g.rng.d6()>=4)g.mortal(t,g.rng.d3(),null);});}
 // Walkers of the Hidden Paths — Once Per Turn, Your Movement Phase, Declare: "Pick a friendly unit that is within 3" of any terrain features and not in combat." Effect: "Remove that unit from the battlefield and set it up again more than 6" from all enemy units. That unit cannot use MOVE abilities for the rest of the phase."
 if(pick()==='Walkers of the Hidden Paths'){let wk='';A[owner].push({name:'Walkers of the Hidden Paths',phase:'movement',who:'own',can:()=>wk!==tk()&&g.live(owner).some(u=>!g.inCombat(u)&&anyT(u,3)),run(ag){const l=g.live(owner).filter(u=>!g.inCombat(u)&&anyT(u,3));const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Walkers of the Hidden Paths')[0]:l[0];wk=tk();if(reset(u,false,ag))u.noMovePhase=g.round+'.'+g.turn+'.'+g.phase;}});
  g.on('beforeMove',(gg,m)=>{if(m.unit.owner===owner&&m.unit.noMovePhase===g.round+'.'+g.turn+'.'+g.phase)m.cancel=true;});}
 // Regrowth — Your Hero Phase, Declare: "Pick a visible friendly unit wholly within 18" of your general to be the target, then make a casting roll of 2D6." Effect: "On a 5+, Heal (D6) the target."
 if(enh()==='Regrowth')A[owner].push({name:'Regrowth',phase:'hero',who:'own',can:()=>!!gen(),run(ag){const x=gen();const l=g.live(owner).filter(u=>vis(x,u)&&wh(u,x,18));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Regrowth')[0]:l[0];if(g.cast(owner,x)>=5)heal(t,g.rng.d6());}});
 // Gnarled Warrior — Passive: "Ignore negative modifiers to save rolls for your general."
 if(enh()==='Gnarled Warrior'&&gen())g.addFx(gen(),{k:'ignoreNegSave',flag:true,until:'battle'});
 // Treesong — Your Hero Phase, Declare: "Pick a visible friendly unit wholly within 12" of your general to be the target, then make a casting roll of 2D6." Effect: "On a 7+, add 1 to the Rend characteristic of the target unit's melee weapons until the start of your next turn."
 if(enh()==='Treesong')A[owner].push({name:'Treesong',phase:'hero',who:'own',can:()=>!!gen(),run(ag){const x=gen();const l=g.live(owner).filter(u=>vis(x,u)&&wh(u,x,12));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Treesong')[0]:l[0];if(g.cast(owner,x)>=7)g.addFx(t,{k:'rend',v:1,until:'nextturn',cond:(c)=>c.w&&c.w.k==='melee'});}});
 // Seed of Rebirth — Passive: "If your general would be destroyed, roll a dice. On a 3+, it is not destroyed, ignore remaining damage, and Heal (1). This ability can only be used once per battle. This unit cannot use this ability again for the rest of the battle."
 if(enh()==='Seed of Rebirth'){let used=false;g.on('beforeDestroy',(gg,bd)=>{if(used||bd.unit.owner!==owner||!bd.unit.general)return;used=true;if(g.rng.d6()>=3&&!g.fx(bd.unit,'noHeal',{}).has)bd.cancel=true;/* FAQ abril 2026 (21.0): si otra habilidad impide curar, la unidad se destruye igualmente */});}
 // Verdurous Harmony — Your Hero Phase (End of Any Turn), Declare: "Pick a visible friendly unit wholly within 18" of this unit to be the target, then make a casting roll of 2D6." Effect: "On a 7+, you can return 1 slain model to the target unit. If you picked a Tree-Revenants unit, you can return D3 slain models instead of 1."
 g.unitAbilities['Branchwych:Verdurous Harmony']={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>vis(u,t)&&wh(t,u,18)&&t.models.length<t.n0);if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Verdurous Harmony')[0]:l[0];if(g.cast(owner,u)>=7)g.returnModels(t,t.name==='Tree-Revenants'?g.rng.d3():1);}};
 // Groundshaker — Any Combat Phase, Declare: "Pick an enemy unit in combat with this unit to be the target, then roll a dice." Effect: "On a 4+, the target has STRIKE-LAST this phase."
 g.unitAbilities['Treelord:Groundshaker']={phase:'combat',who:'any',run(ag,u){const es=g.enemiesInCombat(u);if(!es.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,es,'Groundshaker'):es[0];if(g.rng.d6()>=4)g.addFx(t,{k:'slast',flag:true,until:'phase'});}};
 // Battle Damaged — Passive: "While this unit has 10 or more damage points, the Attacks characteristic of Massive Impaling Talons is 1."
 for(const u of mine())if(u.name==='Treelord')g.addFx(u,{k:'atk',set:1,until:'battle',cond:(cx)=>u.dmg>=10&&cx.w&&/Massive Impaling Talons/.test(cx.w.n)});
 // Envoys of the Everqueen — Passive: "While this unit is contesting an objective, friendly units contesting that objective have WARD (6+)."
 for(const k of mine())if(k.name==='Kurnoth Hunters')for(const u of mine())g.addFx(u,{k:'ward',v:6,until:'battle',cond:()=>!k.destroyed&&!k.reserve&&g.objectives.some(o=>touching(k,o)&&touching(u,o))});
 // Martial Memories — Any Combat Phase, Effect: "Pick 1 of the following effects to apply to this unit this phase: • Memories of War: Add 1 to hit rolls for attacks made by this unit. • Memories of Peace: Add 1 to save rolls for this unit."
 g.unitAbilities['Tree-Revenants:Martial Memories']={phase:'combat',who:'any',run(ag,u){const o=ag.choose?ag.choose(g,'Martial Memories',['Memories of War','Memories of Peace'],{u}):'Memories of War';g.addFx(u,o==='Memories of Peace'?{k:'save',v:1,until:'phase'}:{k:'hit',v:1,until:'phase'});}};
};
