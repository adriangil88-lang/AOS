'use strict';const OD=require('../geom.js').objDist;
// 23 Maggotkin of Nurgle — Bleak Host. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');const {OBJ_R}=require('../turn.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};g.disease=g.disease||[0,0];g.desecrated=g.desecrated||[];
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 const touching=(u,o)=>u.models.some(m=>OD(o,m.x,m.y)-m.r<=0);
 // Diseased — Passive: "Each time an attack made by a friendly model scores a critical hit, you receive 1 disease point, to a maximum of 7."
 g.on('crit',(gg,{att})=>{if(att.owner===owner)g.disease[owner]=Math.min(7,g.disease[owner]+1);});
 // Nurgle's Embrace — End of Any Turn: "Spend any number of your disease points. For each disease point you spend, pick an enemy unit that is in combat with any of your units and roll a dice. On a 5+, inflict 1 mortal damage on that unit (you can pick the same enemy unit more than once)."
 g.on('endTurn',()=>{const ag=g.agents[owner];const n=ag.choose?ag.choose(g,"Nurgle's Embrace",Array.from({length:g.disease[owner]+1},(_,i)=>i),{}):g.disease[owner];
  for(let i=0;i<n&&g.disease[owner]>0;i++){const l=g.live(1-owner).filter(e=>g.enemiesInCombat(e).some(f=>f.owner===owner));if(!l.length)break;g.disease[owner]--;const t=ag.pickTarget?ag.pickTarget(g,null,l,"Nurgle's Embrace"):l[0];if(g.rng.d6()>=5)g.mortal(t,1,null);}});
 // The Infectious Hosts — Your Movement Phase (Daemonic Summoning): "One of your Pusgoyle Blightlords and one of your Plaguebearers units are not set up during the deployment phase. Instead, from the third battle round onwards, they can use the following ability: DAEMONIC SUMMONING - Effect: Set up this unit anywhere on the battlefield more than 6" from all enemy units."
 const sum=[mine().find(u=>u.name==='Pusgoyle Blightlord'),mine().find(u=>u.name==='Plaguebearers')].filter(Boolean);for(const u of sum)u.reserve=true;
 A[owner].push({name:'Daemonic Summoning',phase:'movement',who:'own',trait:true,can:()=>g.round>=3&&sum.some(u=>u.reserve&&!u.destroyed),
  run(ag){for(const u of sum.filter(x=>x.reserve&&!x.destroyed)){const foes=g.live(1-owner);for(let i=0;i<900;i++){const p=ag.deployPoint?ag.deployPoint(g,u,i):{x:1+(i*37)%28,y:1+((i*53)%20)};const tmp={models:G.formation(u.n0,u.r,p.x,p.y)};if(tmp.models.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=g.W-m.r&&m.y<=g.H-m.r)&&foes.every(e=>G.unitGap(tmp,e)>6)&&!g.overlapAny(u,tmp.models)){g.place(u,p.x,p.y);if(!g.units.includes(u))g.units.push(u);break;}}}}});
 // Locus of Fecundity — Once Per Phase, Your Hero Phase, Declare: "Pick a friendly unit." Effect: "Heal (D3) that unit."
 if(pick()==='Locus of Fecundity')A[owner].push({name:'Locus of Fecundity',phase:'hero',who:'own',can:()=>g.live(owner).some(u=>u.dmg>0),run(ag){const l=g.live(owner).filter(u=>u.dmg>0);const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Locus of Fecundity')[0]:l[0];g.heal(u,g.rng.d3());}});
 // Infested with Wonders — Passive: "Each time a friendly model is slain, before it is removed from play, you can pick an enemy unit within 1" of it and roll a dice. On a 4+, inflict 1 mortal damage to that unit."
 if(pick()==='Infested with Wonders')g.on('modelSlain',(gg,{unit,model})=>{if(unit.owner!==owner||!model)return;const l=g.live(1-owner).filter(e=>e.models.some(m=>Math.max(0,Math.hypot(m.x-model.x,m.y-model.y)-m.r-model.r)<=1));if(!l.length)return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Infested with Wonders',{l}))return;const t=ag.pickTarget?ag.pickTarget(g,unit,l,'Infested with Wonders'):l[0];if(g.rng.d6()>=4)g.mortal(t,1,null);});
 // Summoner of Plaguebearers — End of Any Turn, Declare: "Pick a friendly Plaguebearers unit wholly within 14" of your general." Effect: "Return 1 slain model to that unit."
 if(enh()==='Summoner of Plaguebearers')g.on('endTurn',()=>{const x=gen();if(!x)return;const l=g.live(owner).filter(u=>u.name==='Plaguebearers'&&wh(u,x,14)&&u.models.length<u.n0);if(!l.length)return;const ag=g.agents[owner];g.returnModels(ag.pickUnits?ag.pickUnits(g,owner,l,1,'Summoner of Plaguebearers')[0]:l[0],1);});
 // Gardener of Nurgle — Your Movement Phase, Declare: "If your general is contesting an objective not contested by any enemy models, roll a dice." Effect: "On a 3+, that objective is desecrated. Friendly units contesting a desecrated objective gain WARD (4+). If your opponent controls it, it is no longer desecrated."
 if(enh()==='Gardener of Nurgle'){A[owner].push({name:'Gardener of Nurgle',phase:'movement',who:'own',can:()=>!!gen()&&gn()!==undefined,run(){const o=gn();if(o&&g.rng.d6()>=3&&!g.desecrated.includes(o))g.desecrated.push(o);}});
  g.on('endTurn',()=>{g.desecrated=g.desecrated.filter(o=>o.ctrl!==1-owner);});
  for(const u of mine())g.addFx(u,{k:'ward',v:4,until:'battle',cond:()=>g.desecrated.some(o=>touching(u,o))});}
 function gn(){const x=gen();if(!x)return undefined;return g.objectives.find(o=>touching(x,o)&&!g.contested(o)[1-owner]);}
 // Pestilent Breath — Your Shooting Phase, Declare: "Pick an enemy unit within 7" of your general and a dice for each model in that unit." Effect: "For each 5+, inflict 1 mortal damage on that unit."
 if(enh()==='Pestilent Breath')A[owner].push({name:'Pestilent Breath',phase:'shooting',who:'own',can:()=>!!gen()&&pb().length>0,run(ag){const l=pb();const t=ag.pickTarget?ag.pickTarget(g,gen(),l,'Pestilent Breath'):l[0];let k=0;for(let i=0;i<t.models.length;i++)if(g.rng.d6()>=5)k++;if(k)g.mortal(t,k,gen());}});
 function pb(){const x=gen();return x?g.live(1-owner).filter(t=>G.unitGap(x,t)<=7):[];}
 // Gift of Febrile Frenzy — Once Per Battle, Any Combat Phase: "Until the end of the phase, add 1 to the Attacks characteristic of melee weapons used by friendly units while they are wholly within 7" of your general."
 if(enh()==='Gift of Febrile Frenzy')A[owner].push({name:'Gift of Febrile Frenzy',phase:'combat',who:'any',oncePerBattle:true,can:()=>!!gen(),run(){const x=gen();for(const u of mine())g.addFx(u,{k:'atk',v:1,until:'phase',cond:(cx)=>cx.w&&cx.w.k==='melee'&&!x.destroyed&&wh(u,x,7)});}});
 // Keep Counting, I'm Watching You — Your Hero Phase, Declare: "Pick a friendly Plaguebearers unit wholly within 14" of this unit to be the target." Effect: "Pick one: Tally of Blows: Add 1 to the Attacks characteristic of the target unit's melee weapons. Recorded Stamina: Add 1 to save rolls for the target unit." (hasta el inicio de tu próximo turno)
 g.unitAbilities["Spoilpox Scrivener:Keep Counting, I'm Watching You"]={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>t.name==='Plaguebearers'&&wh(t,u,14));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Keep Counting')[0]:l[0];const o=['Tally of Blows','Recorded Stamina'];const c=ag.choose?ag.choose(g,'Keep Counting',o,{t}):o[0];if(c===o[0])g.addFx(t,{k:'atk',v:1,until:'nextturn',cond:(cx)=>cx.w&&cx.w.k==='melee'});else g.addFx(t,{k:'save',v:1,until:'nextturn'});}};
 // Wrack and Ruin — Any Charge Phase, Declare: "If this unit charged this phase, pick an enemy unit within 1" of it to be the target and roll a dice." Effect: "On a 2+, inflict D3 mortal damage on the target."
 g.unitAbilities['Pusgoyle Blightlord:Wrack and Ruin']={phase:'charge',who:'any',run(ag,u){if(u.chargedTurn!==tk())return;const l=g.live(1-owner).filter(t=>G.unitGap(u,t)<=1);if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Wrack and Ruin'):l[0];if(g.rng.d6()>=2)g.mortal(t,g.rng.d3(),u);}};
 // Relentless Attackers — End of Any Turn, Declare: "Pick an enemy INFANTRY unit in combat with this unit to be the target and roll a dice for each model in this unit that is within the target unit's combat range." Effect: "For each roll that exceeds the target's Health characteristic, inflict 1 mortal damage on it."
 g.unitAbilities['Putrid Blightkings:Relentless Attackers']={phase:'end',who:'any',run(ag,u){const l=g.enemiesInCombat(u).filter(t=>t.kw.includes('INFANTRY'));if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Relentless Attackers'):l[0];let k=0;for(const m of u.models)if(t.models.some(tm=>Math.max(0,Math.hypot(m.x-tm.x,m.y-tm.y)-m.r-tm.r)<=3)&&g.rng.d6()>t.hp)k++;if(k)g.mortal(t,k,u);}};
 // Cloud of Flies — Passive: "Subtract 1 from hit rolls for shooting attacks that target this unit."
 for(const u of mine().filter(x=>x.name==='Plaguebearers'))g.addFx(u,{k:'hit_against',v:-1,until:'battle',cond:(cx)=>cx.mode==='ranged'});
};
