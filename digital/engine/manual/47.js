'use strict';
// 47 Cities of Sigmar — Zenestra's Zealots (PDF oficial Warhammer Community). Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>G.gap(m,mm)<=r));
 const vis=(a,b)=>g.visible(a,b);
 const heal=(u,n)=>{if(!g.fx(u,'noHeal',{}).has)g.heal(u,n);};
 // Shadowy Spymaster / Sudden Ambush — "Your Whisperblade is not set up during the deployment phase. Instead, from the second battle round onwards, it can use the following ability: SUDDEN AMBUSH (Your Movement Phase) - Effect: Set up this unit within 6" of an enemy unit and not in combat."
 const wb=mine().find(u=>u.name==='Whisperblade');if(wb)wb.reserve=true;
 A[owner].push({name:'Sudden Ambush',phase:'movement',who:'own',trait:true,can:()=>!!wb&&wb.reserve&&!wb.destroyed&&g.round>=2&&g.live(1-owner).length>0,run(ag){const u=wb,f=g.live(1-owner);
  const t0=ag.pickTarget?ag.pickTarget(g,u,f,'Sudden Ambush'):f[0];const ord=[t0].concat(f.filter(x=>x!==t0));
  for(const e of ord){const c=g.centroid(e);for(let i=0;i<400;i++){const a=g.rng.next()*Math.PI*2,r=3+g.rng.next()*8;const p={x:c.x+Math.cos(a)*r,y:c.y+Math.sin(a)*r};const ms=G.formation(u.n0,u.shape||u.r,p.x,p.y);const tmp={models:ms};
   if(!g.inBoard(ms)||g.overlapAny(u,ms))continue;if(f.some(x=>G.unitGap(tmp,x)<=3))continue;if(!f.some(x=>G.unitGap(tmp,x)<=6))continue;
   g.place(u,p.x,p.y);u.reserve=false;if(!g.units.includes(u))g.units.push(u);return;}}}});
 // Forewarned Is Forearmed — Passive: "While it is your turn, this unit has Strike-first."
 if(wb)g.addFx(wb,{k:'sfirst',flag:true,until:'battle',cond:()=>g.active===owner});
 // Lady of the Wheel — Passive: "Each time a friendly model is slain by a combat attack, roll a number of dice equal to that model's Health characteristic. For each 5+, inflict 1 mortal damage on the attacking unit after the Fight ability has been resolved."
 const pend=new Map();
 g.on('modelSlain',(gg,{unit,src})=>{if(unit.owner!==owner||!g._inFight||g._inFight.owner===owner)return;const att=g._inFight;let n=0;for(let i=0;i<unit.hp;i++)if(g.rng.d6()>=5)n++;if(n)pend.set(att,(pend.get(att)||0)+n);});
 g.on('afterFight',(gg,{unit})=>{const n=pend.get(unit);if(n){pend.delete(unit);if(!unit.destroyed)g.mortal(unit,n,null);}pend.clear();});
 // Relic Envoy — Passive: "While a friendly unit other than this unit has the Relic Envoy token, add 1 to wound rolls for that unit's combat attacks. If this unit is destroyed, remove the Relic Envoy token from the battlefield." (el token es del Marshal; Marshal's Orders lo traslada: ver duda en el oráculo)
 const marshal=mine().find(u=>u.name==='Freeguild Marshal');g.relicEnvoy=g.relicEnvoy||[null,null];g.relicEnvoy[owner]=marshal||null;
 for(const u of mine())g.addFx(u,{k:'wound',v:1,until:'battle',cond:(cx)=>g.relicEnvoy[owner]===u&&u!==marshal&&!(marshal&&marshal.destroyed)&&(!cx.w||cx.w.k==='melee')});
 // Marshal's Orders — Your Hero Phase, Declare: "Pick a visible friendly unit wholly within 12" of this unit to be the target." Effect: "Remove this unit's Relic Envoy token from the battlefield, then give it to the target."
 g.unitAbilities['Freeguild Marshal:Marshal\'s Orders']={phase:'hero',can:u=>!u.destroyed,run(ag,u){const l=g.live(owner).filter(t=>t!==u&&vis(u,t)&&wh(t,u,12)&&g.relicEnvoy[owner]!==t);if(!l.length)return;g.relicEnvoy[owner]=ag.pickUnits?ag.pickUnits(g,owner,l,1,"Marshal's Orders")[0]:l[0];}};
 // Fierce Zealots — Passive: "Add 3 to the control scores of friendly Freeguild Steelhelms units."
 if(pick()==='Fierce Zealots')for(const u of mine().filter(x=>x.name==='Freeguild Steelhelms'))g.addFx(u,{k:'ctl',v:3,until:'battle'});
 // Fervent Rush — Once Per Turn (Army), Your Movement Phase, Declare: "Pick a friendly unit to use this ability." Effect: "This unit can use Charge abilities this turn even if it used a Run ability in the same turn."
 if(pick()==='Fervent Rush')A[owner].push({name:'Fervent Rush',phase:'movement',who:'own',oncePerTurnArmy:true,can:()=>g.live(owner).length>0,run(ag){const l=g.live(owner);const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Fervent Rush')[0]:l[0];g.addFx(t,{k:'runThenCharge',flag:true,until:'turn'});}});
 // Stand Fast, Comrades — Once Per Battle, Your Hero Phase, Declare: "Pick a visible friendly non-Hero unit wholly within 12" of your general to be the target." Effect: "The target has Ward (4+) until the start of the next battle round."
 const nh=()=>{const x=gen();return x?g.live(owner).filter(u=>!u.kw.includes('HERO')&&vis(x,u)&&wh(u,x,12)):[];};
 if(enh()==='Stand Fast, Comrades')A[owner].push({name:'Stand Fast, Comrades',phase:'hero',who:'own',oncePerBattle:true,can:()=>!!gen()&&nh().length>0,run(ag){const l=nh();const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Stand Fast, Comrades')[0]:l[0];g.addFx(t,{k:'ward',v:4,until:'round'});}});
 // Step to It! — Once Per Turn, Reaction: "You declared a Run ability for a non-Hero unit wholly within 12" of your general." Effect: "Do not make a run roll as part of that Run ability. Instead, add 6" to that non-Hero unit's Move characteristic to determine the distance each model in that unit can move as part of that Run ability."
 if(enh()==='Step to It!'){let used='';g.on('beforeMove',(gg,ev)=>{const u=ev.unit;if(ev.kind!=='run'||u.owner!==owner||u.kw.includes('HERO')||used===tk())return;const x=gen();if(!x||!wh(u,x,12))return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Step to It!',{u}))return;used=tk();u._atd=true;});}
 // Ardent Demand — Any Combat Phase, Declare: "Pick a visible friendly non-Hero unit wholly within 12" of your general to be the target." Effect: "Add 1 to hit rolls for the target's combat attacks for the rest of the turn."
 if(enh()==='Ardent Demand')A[owner].push({name:'Ardent Demand',phase:'combat',who:'any',can:()=>!!gen()&&nh().length>0,run(ag){const l=nh();const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Ardent Demand')[0]:l[0];g.addFx(t,{k:'hit',v:1,until:'turn',cond:(cx)=>!cx.w||cx.w.k==='melee'});}});
 // Devout Commander — Passive: "Add 1 to the Attacks characteristic and the Rend characteristic of your general's Master-forged Weapon."
 if(enh()==='Devout Commander'&&gen()){g.addFx(gen(),{k:'atk',v:1,until:'battle',cond:(cx)=>cx.w&&cx.w.n==='Master-forged Weapon'});g.addFx(gen(),{k:'rend',v:1,until:'battle',cond:(cx)=>cx.w&&cx.w.n==='Master-forged Weapon'});}
 // Vessel of Sigmar — Your Hero Phase, Declare: "Pick up to 3 visible friendly or enemy units to be the targets." Effect: "Roll a D3 for each target. On a 2+: • If it is a friendly target, it has Ward (5+) until the start of your next turn. • If it is an enemy target, inflict an amount of mortal damage on it equal to the roll."
 g.unitAbilities['Pontifex Zenestra:Vessel of Sigmar']={phase:'hero',run(ag,u){const l=g.live().filter(t=>t!==u&&vis(u,t));if(!l.length)return;const ts=ag.pickUnits?ag.pickUnits(g,owner,l,Math.min(3,l.length),'Vessel of Sigmar'):l.slice(0,3);for(const t of ts.slice(0,3)){if(t.destroyed)continue;const r=g.rng.d3();if(r<2)continue;if(t.owner===owner)g.addFx(t,{k:'ward',v:5,until:'nextturn'});else g.mortal(t,r,u);}}};
 // Talented Champions — Once Per Turn, Reaction: "You used a command." Effect: "After that command has been resolved, return the card to your hand."
 let tcT=-1;g.on('commandUsed',(gg,{player,card})=>{if(player!==owner||!card||!g.hand||tcT===tk())return;if(!g.live(owner).some(u=>u.name==='Arch-Knight and Retinue'))return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Talented Champions',{card}))return;const i=g.discard[owner].lastIndexOf(card);tcT=tk();const ret=()=>{const j=g.discard[owner].lastIndexOf(card);if(j>=0){g.discard[owner].splice(j,1);g.hand[owner].push(card);}};if(i>=0)ret();});
 // Fanatical Followers — Any Combat Phase, Effect: "Return 1 slain model to this unit."
 g.unitAbilities['Freeguild Steelhelms:Fanatical Followers']={phase:'combat',who:'any',can:u=>u.models.length<u.n0,run(ag,u){g.returnModels(u,1);}};
};
