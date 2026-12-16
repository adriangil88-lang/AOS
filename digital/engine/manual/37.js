'use strict';
// 37 Skaven — Warpspark Clawpack. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));
 const pk=()=>g.round+'.'+g.turn+'.'+g.phase;
 const toObj=(ag,u)=>{let d=ag.moveDest?ag.moveDest(g,u,g.maxMove(u),'Normal Move'):null;if(!d){const c=g.centroid(u);const ob=g.objectives.filter(o=>o.ctrl!==owner).sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y))[0];d=ob?{x:ob.x,y:ob.y}:c;}return d;};
 // Always Three Clawsteps Ahead — Once Per Phase, Enemy Movement Phase, Declare: "Pick a friendly unit that is not in combat." Effect: "That unit can use the 'Normal Move' ability as if it were your movement phase."
 let atcKey='';A[owner].push({name:'Always Three Clawsteps Ahead',phase:'movement',who:'enemy',trait:true,can:()=>g.active!==owner&&atcKey!==pk()&&g.live(owner).some(u=>!g.inCombat(u)),run(ag){atcKey=pk();const l=g.live(owner).filter(u=>!g.inCombat(u));const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Always Three Clawsteps Ahead')[0]:l[0];g.doMove(u,'normal',toObj(ag,u));}});
 // Warpstone-laced Armour — Once Per Battle, Reaction: Opponent declared an ATTACK ability and targeted your Stormfiends unit. Effect: "Your Stormfiends unit has WARD (5+) for the rest of the turn."
 if(pick()==='Warpstone-laced Armour'){let used=false;g.on('attackDeclared',(gg,{att,tgt})=>{if(used||tgt.owner!==owner||tgt.name!=='Stormfiends'||att.owner===owner)return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Warpstone-laced Armour',{att,tgt}))return;used=true;g.addFx(tgt,{k:'ward',v:5,until:'turn'});});}
 // Endless Swarm of Rats — Passive: "When a friendly Clanrats unit uses its 'Seething Swarm' ability, you can return D6 slain models to that unit instead of D3."
 // Seething Swarm — End of Any Turn: "You can return D3 slain models to this unit."
 g.unitAbilities['Clanrats:Seething Swarm']={phase:'end',who:'any',run(ag,u){const big=pick()==='Endless Swarm of Rats';const n=big?g.rng.d6():g.rng.d3();if(ag.decide&&!ag.decide(g,'Seething Swarm',{u,n}))return;g.returnModels(u,n);}};
 // Skilled Manipulator — Passive: "Your general has WARD (4+) while they are within 1" of any friendly Clanrats unit."
 if(enh()==='Skilled Manipulator'&&gen())g.addFx(gen(),{k:'ward',v:4,until:'battle',cond:()=>g.live(owner).some(u=>u.name==='Clanrats'&&G.unitGap(gen(),u)<=1)});
 // Skitterleap — Your Hero Phase, Declare: "Make a casting roll of 2D6." Effect: "On a 6+, remove your general from the battlefield and set them up again on the battlefield more than 6" from all enemy units. They cannot use MOVE abilities in the following movement phase."
 if(enh()==='Skitterleap'){A[owner].push({name:'Skitterleap',phase:'hero',who:'own',can:()=>!!gen(),run(ag){if(g.cast(owner,gen())<6)return;const u=gen(),f=g.live(1-owner);const keep=u.models;u.models=[];for(let i=0;i<900;i++){const p=ag.deployPoint?ag.deployPoint(g,u,i):{x:1+(i*37)%28,y:1+((i*53)%20)};const ms=G.formation(u.n0,u.r,p.x,p.y),tmp={models:ms};if(ms.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=g.W-m.r&&m.y<=g.H-m.r)&&f.every(e=>G.unitGap(tmp,e)>6)&&!g.overlapAny(u,ms)){u.models=keep;g.place(u,p.x,p.y);u._skit=g.round*10+g.turn;return;}}u.models=keep;}});
  // «the following movement phase» = la fase de movimiento que sigue a esta fase de héroe (mismo turno)
  g.on('beforeMove',(gg,ev)=>{const u=ev.unit;if(u.owner===owner&&u.general&&u._skit&&ev.kind!=='charge'&&g.phase==='movement'&&u._skit===g.round*10+g.turn)ev.cancel=true;});}
 // Cage Warp of Lightning — Once Per Battle, Any Combat Phase, Declare: "Pick a visible enemy unit within 6" of your general and roll a dice." Effect: "On a 2+, the enemy unit has STRIKE-LAST this phase. On a 1, inflict 1 mortal damage on your general."
 if(enh()==='Cage Warp of Lightning')A[owner].push({name:'Cage Warp of Lightning',phase:'combat',who:'any',oncePerBattle:true,can:()=>!!gen()&&cw().length>0,run(ag){const l=cw();const t=ag.pickTarget?ag.pickTarget(g,gen(),l,'Cage Warp of Lightning'):l[0];const r=g.rng.d6();if(r>=2)g.addFx(t,{k:'slast',flag:true,until:'phase'});else g.mortal(gen(),1,null);}});
 function cw(){const x=gen();return x?g.live(1-owner).filter(t=>g.visible(x,t)&&G.unitGap(x,t)<=6):[];}
 // Scurry Away — Any Combat Phase: "Roll a dice. On a 3+, this unit can immediately use the 'Retreat' ability as if it were your movement phase. If it does so, no mortal damage is inflicted on it."
 if(enh()==='Scurry Away')A[owner].push({name:'Scurry Away',phase:'combat',who:'any',can:()=>!!gen()&&g.inCombat(gen()),run(ag){const x=gen();if(g.rng.d6()<3)return;let d=ag.retreatDest?ag.retreatDest(g,x):null;if(!d){const e=g.enemiesInCombat(x)[0];const c=g.centroid(x),o=g.centroid(e),L=Math.hypot(c.x-o.x,c.y-o.y)||1,mv=g.maxMove(x);d={x:c.x+(c.x-o.x)/L*mv,y:c.y+(c.y-o.y)/L*mv};}g.addFx(x,{k:'noRetreatMortal',flag:true,until:'phase'});g.doMove(x,'retreat',d);}});
 // Will of the Horned Rat — Your Hero Phase, Declare: "Pick a friendly unit wholly within 13" of this unit to be the target, then roll a dice." Effect: "On a 3+, add the roll to the target's control score until the start of your next turn."
 g.unitAbilities['Grey Seer:Will of the Horned Rat']={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>wh(t,u,13));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Will of the Horned Rat')[0]:l[0];const r=g.rng.d6();if(r>=3)g.addFx(t,{k:'ctl',v:r,until:'nextturn'});}};
 // Wither — Your Hero Phase, Declare: "Pick a visible enemy unit wholly within 13" of this unit to be the target, then make a casting roll of 2D6." Effect: "On a 6+, inflict D3 mortal damage on the target."
 g.unitAbilities['Grey Seer:Wither']={phase:'hero',run(ag,u){const l=g.live(1-owner).filter(t=>g.visible(u,t)&&wh(t,u,13));if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Wither'):l[0];if(g.cast(owner,u)>=6)g.mortal(t,g.rng.d3(),u);}};
 // Shock Gauntlets — Passive: "Each time an attack made with this unit's Shock Gauntlets scores a critical hit, that attack scores D6 hits instead of 1 (make a wound roll for each hit)."
 for(const u of mine().filter(x=>x.name==='Stormfiends'))g.addFx(u,{k:'critD6',flag:true,until:'battle',cond:(cx)=>cx.w&&/Shock Gauntlets/.test(cx.w.n)});
 // Warp Lightning Blast — Passive: "Each attack made with this weapon in a single phase must target the same enemy unit. Each hit inflicts 1 mortal damage on the target and the attack sequence ends."
 for(const u of mine().filter(x=>x.name==='Warp Lightning Cannon'))g.addFx(u,{k:'hitMortal',flag:true,until:'battle',cond:(cx)=>cx.w&&/Warp Lightning Blast/.test(cx.w.n)});
};
