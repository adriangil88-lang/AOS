'use strict';
// 27 Ogor Mawtribes — Scrapglutt. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 // Better Late Than Never — Setup / Your Movement Phase: "A unit of Ironguts with 4 models is not set up during the deployment phase. Instead, in the third battle round, that unit can use the following ability: LET'S GET STUCK IN - Your Movement Phase. Effect: Set up this unit wholly within friendly territory, wholly within 6" of the battlefield edge, and not in combat."
 const late=mine().find(u=>u.name==='Ironguts'&&u.n0===4);if(late)late.reserve=true;
 A[owner].push({name:"Let's Get Stuck In",phase:'movement',who:'own',trait:true,can:()=>!!late&&late.reserve&&!late.destroyed&&g.round===3,run(ag){const u=late,f=g.live(1-owner),terr=g.cfg&&g.cfg.territory?g.cfg.territory(owner):null;
  const edge=(m)=>Math.min(m.x,m.y,g.W-m.x,g.H-m.y)+m.r<=6; // «wholly within 6"»: el modelo entero (centro + radio)
  for(let i=0;i<2000;i++){const p=ag.deployPoint?ag.deployPoint(g,u,i):{x:g.rng.next()*g.W,y:g.rng.next()*g.H};const ms=G.formation(u.n0,u.r,p.x,p.y);const tmp={models:ms};
   if(ms.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=g.W-m.r&&m.y<=g.H-m.r&&edge(m)&&(!terr||terr(m)))&&f.every(e=>G.unitGap(tmp,e)>3)&&!g.overlapAny(u,ms)){g.place(u,p.x,p.y);u.reserve=false;if(!g.units.includes(u))g.units.push(u);return;}}}});
 // It's a Hard Life — Any Hero Phase, Declare: "Pick a friendly Gnoblars unit within your general's combat range to be the target." Effect: "Roll a D3. On a 2+: • Heal (X) your general where X is an amount equal to the roll. • 1 model in that Gnoblars unit is slain."
 if(pick()==="It's a Hard Life")A[owner].push({name:"It's a Hard Life",phase:'hero',who:'any',can:()=>!!gen()&&hl().length>0,run(ag){const l=hl();const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,"It's a Hard Life")[0]:l[0];const r=g.rng.d3();if(r<2)return;if(!g.fx(gen(),'noHeal',{}).has)gen().dmg=Math.max(0,gen().dmg-r);g.slayModel(t,null);}});
 function hl(){const x=gen();return x?g.live(owner).filter(u=>u.name==='Gnoblars'&&G.within(x,u,3)):[];}
 // Frenzied Artillery — Passive: "If the unmodified charge roll for a friendly Gnoblar Scraplauncher is 6+, add 3 to the Attacks characteristic of the target's Companion weapons for the rest of the turn." [VERIFICAR: texto fuente literal, se aplica a las armas Companion del objetivo]
 if(pick()==='Frenzied Artillery')g.on('chargeRoll',(gg,{unit,raw,target})=>{if(unit.owner!==owner||unit.name!=='Gnoblar Scraplauncher')return;if(unit._frenz){unit.fx=unit.fx.filter(f=>f!==unit._frenz);unit._frenz=null;}const r=Array.isArray(raw)?raw.reduce((a,b)=>a+b,0):+raw;if(r>=6&&target){g.addFx(unit,{k:'atk',v:3,comp:true,until:'turn',cond:(cx)=>cx.w&&g.hasAb(cx.w,'Companion')});unit._frenz=unit.fx[unit.fx.length-1];}}); // texto oficial (sin «Declare»): «add 3 to the Attacks characteristic of the target's Companion weapons»; «the target» no está definido en la habilidad: se lee como las armas Companion del Scraplauncher que cargó (lectura de la comunidad: +3 a Rhinox's Sharp Horns); una repetición de la tirada sustituye a la anterior
 // Savage Instincts — Reaction: You declared a FIGHT ability for your general. Effect: "Pick a friendly unit that has not used a FIGHT ability this turn and is within your general's combat range to be the target. The target can be picked to use a FIGHT ability immediately after the FIGHT ability used by your general has been resolved."
 if(enh()==='Savage Instincts'){g.fightReactions=g.fightReactions||[];g.fightReactions.push((u)=>{if(u.owner!==owner||!u.general)return null;const l=g.live(owner).filter(x=>x!==u&&g.canFight(x)&&G.within(u,x,3));if(!l.length)return null;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Savage Instincts',{l}))return null;return ag.pickUnits?ag.pickUnits(g,owner,l,1,'Savage Instincts')[0]:l[0];});}
 // Nasty Trap — Once Per Battle, Your Movement Phase, Declare: "Pick an enemy unit within 12" of your general to be the target." Effect: "Give the target your general's Trap token. While the target has a Trap token, each time the target is picked to use a MOVE or CHARGE ability, roll a dice. On a 4+, that MOVE or CHARGE ability has no effect. Then remove the Trap token."
 if(enh()==='Nasty Trap'){A[owner].push({name:'Nasty Trap',phase:'movement',who:'own',oncePerBattle:true,can:()=>!!gen()&&nt().length>0,run(ag){const l=nt();const t=ag.pickTarget?ag.pickTarget(g,gen(),l,'Nasty Trap'):l[0];t.flags.trap=true;}});
  g.on('beforeMove',(gg,ev)=>{const u=ev.unit;if(!u.flags.trap||u.owner===owner)return;u.flags.trap=false;if(g.rng.d6()>=4)ev.cancel=true;});}
 function nt(){const x=gen();return x?g.live(1-owner).filter(t=>G.unitGap(x,t)<=12):[];}
 // Massive Bulk — Passive: "Add 2 to the Health characteristic of your general."
 if(enh()==='Massive Bulk'&&gen())gen().hp+=2;
 // Veteran Hunter — Once Per Battle, Any Hero Phase, Declare: "Pick an enemy unit within 12" of your general to be the target." Effect: "For the rest of the turn, add 1 to the Rend characteristic of your general's combat attacks that target that unit."
 if(enh()==='Veteran Hunter')A[owner].push({name:'Veteran Hunter',phase:'hero',who:'any',oncePerBattle:true,can:()=>!!gen()&&nt().length>0,run(ag){const l=nt();const t=ag.pickTarget?ag.pickTarget(g,gen(),l,'Veteran Hunter'):l[0];g.addFx(gen(),{k:'rend',v:1,until:'turn',cond:(cx)=>cx.w&&cx.w.k==='melee'&&cx.tgt===t});}});
 // Staying Useful — Passive: "While any of this unit's Gnoblar or Frost Sabre tokens are on the battlefield, this unit has WARD (5+). Each time you make a successful ward roll for this unit, remove 1 of this unit's tokens from the battlefield. If this unit's Frost Sabre token has been removed, it can no longer attack with its Frost Sabre's Fangs."
 for(const u of mine().filter(x=>x.name==='Mantrappers')){u.tokens.gnoblar=3;u.tokens.sabre=1;
  g.addFx(u,{k:'ward',v:5,until:'battle',cond:()=>u.tokens.gnoblar+u.tokens.sabre>0});
  g.on('wardSaved',(gg,{unit,n})=>{if(unit!==u)return;const ag=g.agents[owner];for(let i=0;i<n;i++){const o=[];if(u.tokens.gnoblar>0)o.push('gnoblar');if(u.tokens.sabre>0)o.push('sabre');if(!o.length)break;const c=ag.choose?ag.choose(g,'Staying Useful',o,{}):o[0];u.tokens[c]--;if(c==='sabre')u.weapons=u.weapons.filter(w=>!/Frost Sabre/.test(w.n));}});}
 // No Slacking! — Your Hero Phase, Declare: "Pick a friendly INFANTRY unit wholly within 12" of this unit." Effect: "Roll a dice. On a 3+, add the result to the target's control score until the start of your next turn."
 g.unitAbilities['Mantrappers:No Slacking!']={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>t.kw.includes('INFANTRY')&&wh(t,u,12));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'No Slacking!')[0]:l[0];const r=g.rng.d6();if(r>=3)g.addFx(t,{k:'ctl',v:r,until:'nextturn'});}};
 // Rain of Scrap — Your Shooting Phase, Declare: "Pick an enemy unit that had any models slain this turn by this unit's shooting attacks to be the target." Effect: "Subtract 1 from hit rolls for the target's attacks for the rest of the turn."
 g.on('modelSlain',(gg,{unit,src})=>{if(src&&src.owner===owner&&src.name==='Gnoblar Scraplauncher'&&g.phase==='shooting')unit._rain=tk()+':'+src.id;});
 g.unitAbilities['Gnoblar Scraplauncher:Rain of Scrap']={phase:'shooting',run(ag,u){const l=g.live(1-owner).filter(t=>t._rain===tk()+':'+u.id);if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Rain of Scrap'):l[0];g.addFx(t,{k:'hit',v:-1,until:'turn'});}};
 // No Shortage of Volunteers — End of Any Turn: "You can return D3 models to this unit."
 g.unitAbilities['Gnoblars:No Shortage of Volunteers']={phase:'end',who:'any',run(ag,u){const n=g.rng.d3();if(ag.decide&&!ag.decide(g,'No Shortage of Volunteers',{u,n}))return;g.returnModels(u,n);}};
 // Down to the Ironguts — Passive: "Ignore negative modifiers to this unit's control score."
 for(const u of mine().filter(x=>x.name==='Ironguts'))g.addFx(u,{k:'ignoreNegCtl',flag:true,until:'battle'});
};
