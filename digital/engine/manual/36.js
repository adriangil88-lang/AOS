'use strict';
// 36 Skaven — Gnawfeast Clawpack. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner),foes=()=>g.units.filter(u=>u.owner!==owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 // The Lurking Vermintide — Once Per Battle, Deployment Phase, Declare: "Pick a friendly unit that has not been deployed to be the target." Effect: "The target unit is set up in reserve in the tunnels below. Units in the tunnels below that have not used the 'Gnawhole Ambush' ability by the end of the third battle round are destroyed."  [aprox.: se usa al inicio de la ronda 1, antes del despliegue de ese turno]
 g.on('startRound',()=>{if(g.round!==1)return;const l=g.live(owner).filter(u=>!u.general);if(!l.length)return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'The Lurking Vermintide',{l}))return;const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'The Lurking Vermintide')[0]:l[0];u.reserve=true;u.tunnels=true;});
 g.on('endRound',()=>{if(g.round!==3)return;for(const u of mine())if(u.tunnels&&u.reserve&&!u.destroyed)g.destroy(u,null);});
 // Gnawhole Ambush — Your Movement Phase, Declare: "Pick a friendly unit that is in the tunnels below to use this ability." Effect: "Set up that unit wholly within 6" of a corner of the battlefield and more than 9" from all enemy units."
 A[owner].push({name:'Gnawhole Ambush',phase:'movement',who:'own',trait:true,can:()=>mine().some(u=>u.tunnels&&u.reserve&&!u.destroyed),run(ag){const l=mine().filter(u=>u.tunnels&&u.reserve&&!u.destroyed);const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Gnawhole Ambush')[0]:l[0];const f=g.live(1-owner);const cs=[[0,0],[g.W,0],[0,g.H],[g.W,g.H]];
  for(let i=0;i<2000;i++){const p=ag.deployPoint?ag.deployPoint(g,u,i):(()=>{const c=cs[Math.floor(g.rng.next()*4)];return{x:Math.abs(c[0]-g.rng.next()*6),y:Math.abs(c[1]-g.rng.next()*6)};})();const ms=G.formation(u.n0,u.r,p.x,p.y),tmp={models:ms};
   if(ms.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=g.W-m.r&&m.y<=g.H-m.r&&cs.some(c=>Math.hypot(m.x-c[0],m.y-c[1])+m.r<=6))&&f.every(e=>G.unitGap(tmp,e)>9)&&!g.overlapAny(u,ms)){g.place(u,p.x,p.y);u.reserve=false;u.tunnels=false;if(!g.units.includes(u))g.units.push(u);return;}}}});
 // Warpstone-laced Bullets — Once Per Battle, Your Shooting Phase, Declare: "Pick a ranged weapon a friendly unit is armed with." Effect: "That weapon has Crit (Mortal) this phase."
 if(pick()==='Warpstone-laced Bullets')A[owner].push({name:'Warpstone-laced Bullets',phase:'shooting',who:'own',oncePerBattle:true,can:()=>g.live(owner).some(u=>u.weapons.some(w=>w.k==='ranged')),run(ag){const o=[];for(const u of g.live(owner))for(const w of u.weapons)if(w.k==='ranged')o.push({u,w});const c=ag.choose?ag.choose(g,'Warpstone-laced Bullets',o,{}):o[0];g.addFx(c.u,{k:'critMortal',flag:true,until:'phase',cond:(cx)=>cx.w&&cx.w.n===c.w.n});}});
 // Too Quick to Hit-hit — Passive: "No mortal damage is inflicted on friendly units when they use RETREAT abilities."
 if(pick()==='Too Quick to Hit-hit')for(const u of mine())g.addFx(u,{k:'noRetreatMortal',flag:true,until:'battle'});
 // Lead the Seething Horde — Reaction: You declared 'Call for Reinforcements'. Effect: "Instead of the 'Call for Reinforcements' set-up instructions, the replacement unit can be set up wholly within 13" of this unit and not in combat." [pendiente: 'Call for Reinforcements' aún no está en el motor; se deja g.reinfAlt[owner]]
 if(enh()==='Lead the Seething Horde'&&gen()){g.reinfAlt=g.reinfAlt||[null,null];g.reinfAlt[owner]={from:()=>gen(),r:13,notInCombat:true};}
 // Skryre Connections — Passive: "Your general's Ratling Pistol has an Attacks characteristic of 2D6 instead of D6."
 if(enh()==='Skryre Connections'&&gen())g.addFx(gen(),{k:'atk',set:'2D6',until:'battle',cond:(cx)=>cx.w&&/Ratling Pistol/.test(cx.w.n)});
 // Warpstone Charm — Passive: "Subtract 1 from save rolls for enemy units in combat with your general."
 if(enh()==='Warpstone Charm'){const wc=(e)=>g.addFx(e,{k:'save',v:-1,until:'battle',cond:()=>gen()&&g.enemiesInCombat(gen()).includes(e)});for(const e of foes())wc(e);g.on('reinforced',(gg,{unit})=>{if(unit.owner!==owner)wc(unit);});}
 // Cloak of Stitched Victories — Passive: "Your general has WARD (5+)."
 if(enh()==='Cloak of Stitched Victories'&&gen())g.addFx(gen(),{k:'ward',v:5,until:'battle'});
 // Cornered Rat — Passive: "While this unit is damaged, add 3 to the Attacks characteristic of its Warpforged Halberd."
 for(const u of mine().filter(x=>x.name==='Clawlord on Gnaw-beast'))g.addFx(u,{k:'atk',v:3,until:'battle',cond:(cx)=>cx.w&&/Warpforged Halberd/.test(cx.w.n)&&u.dmg>0});
 // Will of the Horned Rat — Your Hero Phase, Declare: "Pick a friendly unit wholly within 13" of this unit to be the target, then roll a dice." Effect: "On a 3+, add the roll to the target's control score until the start of your next turn."
 g.unitAbilities['Grey Seer:Will of the Horned Rat']={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>wh(t,u,13));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Will of the Horned Rat')[0]:l[0];const r=g.rng.d6();if(r>=3)g.addFx(t,{k:'ctl',v:r,until:'nextturn'});}};
 // Wither — Your Hero Phase, Declare: "Pick a visible enemy unit wholly within 13" of this unit to be the target, then make a casting roll of 2D6." Effect: "On a 6+, inflict D3 mortal damage on the target."
 g.unitAbilities['Grey Seer:Wither']={phase:'hero',run(ag,u){const l=g.live(1-owner).filter(t=>g.visible(u,t)&&wh(t,u,13));if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Wither'):l[0];if(g.cast(owner,u)>=6)g.mortal(t,g.rng.d3(),u);}};
 // More-more Warp Energy! — Reaction: You declared a SHOOT ability for this unit and it has not used a MOVE ability this turn. Effect: "Roll a dice. On a 2+, set the Damage characteristic of its Warplock Musket to 3 this phase. On a 1, inflict D3 mortal damage on this unit."
 g.on('attackDeclared',(gg,{att,mode})=>{if(att.owner!==owner||att.name!=='Warlock Engineer'||mode!=='ranged'||att.movedTurn===tk()||att._mmw===tk())return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'More-more Warp Energy!',{att}))return;att._mmw=tk();const r=g.rng.d6();if(r>=2)g.addFx(att,{k:'dmgSet',set:3,until:'phase',cond:(cx)=>cx.w&&/Warplock Musket/.test(cx.w.n)});else g.mortal(att,g.rng.d3(),null);});
 // Seething Swarm — End of Any Turn: "You can return D3 slain models to this unit."
 g.unitAbilities['Clanrats:Seething Swarm']={phase:'end',who:'any',run(ag,u){const n=g.rng.d3();if(ag.decide&&!ag.decide(g,'Seething Swarm',{u,n}))return;g.returnModels(u,n);}};
 // Unleashed Warp-fury — Any Combat Phase, Once Per Battle: "Inflict D3 mortal damage on this unit. Then, add 1 to the Attacks characteristic of its melee weapons this phase."
 g.unitAbilities['Rat Ogors:Unleashed Warp-fury']={phase:'combat',who:'any',oncePerBattle:true,run(ag,u){g.mortal(u,g.rng.d3(),null);if(!u.destroyed)g.addFx(u,{k:'atk',v:1,until:'phase',cond:(cx)=>cx.w&&cx.w.k==='melee'});}};
};
