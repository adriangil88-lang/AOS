'use strict';
// Texto literal — Death's Descent (Setup / Your Movement Phase): «Your Vargheists unit is not set up during the deployment phase. Instead, from the third battle round onwards, it can use the following ability: SWOOP DOWN (Your Movement Phase, CORE) - Effect: Set up this unit anywhere on the battlefield more than 6" from all enemy units.»
// 41 Soulblight Gravelords — Bloodcrave Hunt. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const vis=(a,b)=>!g.visible||g.visible(a,b);
 const inB=ms=>ms.every(m=>g.inBoard([m]));
 const clear=(u,ms,d)=>{const t={models:ms};return g.live(1-owner).every(e=>G.unitGap(t,e)>d)&&!g.overlapAny(u,ms);};
 const spot=(u,n,d,terr,tag)=>{const ag=g.agents[owner];for(let i=0;i<3000;i++){const p=ag.deployPoint?ag.deployPoint(g,u,i):{x:g.rng.next()*g.W,y:g.rng.next()*g.H};const ms=G.formation(n,u.shape||u.r,p.x,p.y);
  if(inB(ms)&&clear(u,ms,d)&&(!terr||ms.every(m=>g.inTerritory(m,owner))))return p;}return null;};
 // The Hunger — Passive: "Each time a friendly VAMPIRE unit uses a FIGHT ability, after all of its attacks have been resolved, Heal (X) that VAMPIRE unit where X is the number of damage points allocated by those attacks."
 g.on('afterFight',(gg,{unit,dealt})=>{if(unit.owner!==owner||!unit.kw.includes('VAMPIRE')||unit.destroyed||!dealt)return;if(g.fx(unit,'noHeal',{}).has)return;g.heal(unit,dealt);});
 // Death's Descent — "Your Vargheists unit is not set up during the deployment phase. Instead, from the third battle round onwards, it can use the following ability:"
 g.on('startRound',()=>{if(g.round!==1)return;for(const u of mine())if(u.name==='Vargheists'){u.reserve=true;u.swoop=true;}});
 // SWOOP DOWN (Your Movement Phase, CORE) — Effect: "Set up this unit anywhere on the battlefield more than 6" from all enemy units."
 A[owner].push({name:'Swoop Down',phase:'movement',who:'own',trait:true,can:()=>g.round>=3&&mine().some(u=>u.swoop&&u.reserve&&!u.destroyed),run(ag){const u=mine().find(x=>x.swoop&&x.reserve&&!x.destroyed);const p=spot(u,u.n0,6,false);if(!p)return;g.place(u,p.x,p.y);u.swoop=false;if(!g.units.includes(u))g.units.push(u);}});
 // Endless Legions — Once Per Battle, Your Movement Phase, Declare: "Pick a friendly Deathrattle Skeletons unit that has been destroyed." Effect: "You can set up a replacement unit with D6 models in friendly territory more than 6" from enemy units."
 if(pick()==='Endless Legions')A[owner].push({name:'Endless Legions',phase:'movement',who:'own',oncePerBattle:true,can:()=>mine().some(u=>u.name==='Deathrattle Skeletons'&&u.destroyed),run(ag){const l=mine().filter(u=>u.name==='Deathrattle Skeletons'&&u.destroyed);const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Endless Legions')[0]:l[0];const n=g.rng.d6();const p=spot(u,n,6,true);if(!p)return;g.place(u,p.x,p.y);u.models=u.models.slice(0,n);u.n0=u.models.length;/* FAQ 24.2: tamaño nuevo */u.fx=u.fx.filter(f=>f.until==='battle');/* FAQ abril 2026 (28.0/persisting): los efectos persistentes no se aplican a la unidad que vuelve */u.dmg=0;u.destroyed=false;if(!g.units.includes(u))g.units.push(u);}});
 // Ruinous Chargers — Any Charge Phase, Declare: "Pick your Blood Knights unit to use this ability if it charged this turn." Effect: "Inflict D3 mortal damage on each enemy unit it passed across during that CHARGE ability."
 const path={};g.on('charged',(gg,{unit,from})=>{if(unit.owner===owner)path[unit.id||unit.name]={from,t:tk()};});
 if(pick()==='Ruinous Chargers')A[owner].push({name:'Ruinous Chargers',phase:'charge',who:'any',can:()=>mine().some(u=>u.name==='Blood Knights'&&!u.destroyed&&u.chargedTurn===tk()),run(ag){const u=mine().find(x=>x.name==='Blood Knights'&&!x.destroyed&&x.chargedTurn===tk());const p=path[u.id||u.name];if(!p||p.t!==tk())return;const a=p.from,c=g.centroid(u);
  const cross=e=>e.models.some(m=>{const dx=c.x-a.x,dy=c.y-a.y,L=dx*dx+dy*dy||1e-9;let s=((m.x-a.x)*dx+(m.y-a.y)*dy)/L;s=Math.max(0,Math.min(1,s));return Math.hypot(m.x-(a.x+s*dx),m.y-(a.y+s*dy))<=m.r+u.r;});
  for(const e of g.live(1-owner).filter(cross))g.mortal(e,g.rng.d3(),u);}});
 // Riders of Ruin — Passive: "Models in this unit can pass across enemy INFANTRY models as if this unit had FLY."
 for(const u of mine())if(u.name==='Blood Knights')g.addFx(u,{k:'flyMove',flag:true,until:'battle',cond:(cx)=>!!cx&&!!cx.blockers&&cx.blockers.every(b=>b.kw&&b.kw.includes('INFANTRY'))});
 // The Scent of Gore — Passive: "Add 1 to wound rolls for attacks made by this unit that target a damaged unit."
 for(const u of mine())if(u.name==='Vargheists')g.addFx(u,{k:'wound',v:1,until:'battle',cond:(cx)=>cx.tgt&&cx.tgt.dmg>0});
 // Skeleton Legion — Your Combat Phase, Effect: "For each slain model from this unit, make a legion roll of D6. For each 6, return 1 slain model to this unit."
 // Grave-sand Shard — Once Per Battle, Reaction: "You declared the 'Skeleton Legion' ability for a unit within 9" of your general" Effect: "Add 1 to each legion roll made for that unit."
 let shard=enh()==='Grave-sand Shard';
 g.unitAbilities['Deathrattle Skeletons:Skeleton Legion']={phase:'combat',who:'own',run(ag,u){const k=u.n0-u.models.length;if(k<=0)return;let add=0;const x=gen();if(shard&&x&&G.unitGap(u,x)<=9&&(!ag.decide||ag.decide(g,'Grave-sand Shard',{u}))){shard=false;add=1;}let r=0;for(let i=0;i<k;i++)if(g.rng.d6()+add>=6)r++;g.returnModels(u,r);}};
 // Cloud of Bats — Once Per Battle, Your Movement Phase, Effect: "Remove your general from the battlefield and set them up again anywhere on the battlefield more than 6" from all enemy units."
 if(enh()==='Cloud of Bats')A[owner].push({name:'Cloud of Bats',phase:'movement',who:'own',oncePerBattle:true,can:()=>!!gen(),run(ag){const x=gen();const o=x.models.slice();const p=spot(x,x.models.length,6,false);if(!p)return;const n=x.models.length;g.place(x,p.x,p.y);x.models=x.models.slice(0,n);}});
 // Aura of Night — Passive: "Ignore negative modifiers to save rolls for shooting attacks that target your general."
 if(enh()==='Aura of Night'&&gen())g.addFx(gen(),{k:'ignoreNegSave',flag:true,until:'battle',cond:(cx)=>cx.att&&cx.att.mode==='shoot'||cx.mode==='shoot'||(cx.w&&cx.w.k==='shoot')||(cx.w&&cx.w.k==='ranged')});
 // Spirit Gale — Your Hero Phase, Declare: "Make a casting roll of 2D6." Effect: "On a 7+, inflict 1 mortal damage on each enemy unit on the battlefield."
 if(enh()==='Spirit Gale')A[owner].push({name:'Spirit Gale',phase:'hero',who:'own',can:()=>!!gen(),run(ag){const x=gen();if(g.cast(owner,x)>=7)for(const e of g.live(1-owner))g.mortal(e,1,x);}});
 // Vile Transference — Your Hero Phase, Declare: "Pick a visible enemy unit within 6" of this unit to be the target, then make a casting roll of 2D6." Effect: "On a 6+, roll a number of dice equal to the target's Health characteristic. For each 5+, inflict 1 mortal damage on the target and Heal (1) this unit."
 g.unitAbilities['Vampire Lord:Vile Transference']={phase:'hero',run(ag,u){const l=g.live(1-owner).filter(t=>vis(u,t)&&G.unitGap(u,t)<=6);if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Vile Transference'):l[0];if(g.cast(owner,u)<6)return;let k=0;for(let i=0;i<t.hp;i++)if(g.rng.d6()>=5)k++;if(!k)return;g.mortal(t,k,u);if(!g.fx(u,'noHeal',{}).has)g.heal(u,k);}};
};
