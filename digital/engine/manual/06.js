'use strict';
// 06 Cities of Sigmar — Fusil-Platoon. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');const {makeUnit}=require('../turn.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 // Fortify Position — Passive: "Subtract 1 from the Rend characteristic of weapons used for attacks that target friendly Castelite units if they did not use a MOVE ability in the same turn."
 for(const u of g.units.filter(x=>x.owner===owner&&x.kw.includes('CASTELITE')))g.addFx(u,{k:'rend_against',v:-1,until:'battle',cond:()=>u.movedTurn!==tk()&&u.ranTurn!==tk()});
 // Well Provisioned — Once Per Turn (Army), Your Shooting Phase, Declare: "Pick a friendly non-HERO unit to be the target." Effect: "Roll a dice. On a 3+, add 1 to wound rolls for that unit's shooting attacks for the rest of the phase."
 if(pick()==='Well Provisioned')A[owner].push({name:'Well Provisioned',phase:'shooting',who:'own',oncePerTurn:true,can:()=>g.live(owner).some(u=>!u.kw.includes('HERO')),
  run(ag){const c=g.live(owner).filter(u=>!u.kw.includes('HERO'));const t=ag.pickUnits?ag.pickUnits(g,owner,c,1,'Well Provisioned')[0]:c[0];if(g.rng.d6()>=3)g.addFx(t,{k:'wound',v:1,until:'phase',cond:(c2)=>c2.mode==='ranged'});}});
 // Respected Leader — Once Per Battle, Deployment Phase: "Friendly Wildercorps Hunters units gain the REINFORCEMENTS keyword."
 if(pick()==='Respected Leader')for(const u of g.units.filter(x=>x.owner===owner&&x.name==='Wildercorps Hunters')){if(!u.kw.includes('REINFORCEMENTS')){u.kw=[...u.kw,'REINFORCEMENTS'];u.reinf=true;}}
 // Adept Tactician — Once Per Battle, Your Movement Phase, Declare: "Pick 2 friendly Freeguild Fusiliers units that have been destroyed and have not already been replaced." Effect: "Set up a single replacement Freeguild Fusiliers unit with 10 models more than 6" from all enemy units."
 if(enh()==='Adept Tactician')A[owner].push({name:'Adept Tactician',phase:'movement',who:'own',oncePerBattle:true,can:()=>dead().length>=2,
  run(ag){const d=dead().slice(0,2);d.forEach(u=>u.replaced=true);const nu=makeUnit(d[0].def,owner,{replacement:true});nu.n0=10;
   const en=g.live(1-owner);let spot=null;for(let i=0;i<400&&!spot;i++){const p=ag.deployPoint?ag.deployPoint(g,nu,i):{x:2+g.rng.d6()*4+(i%20),y:1+(i*7)%20};const tmp={models:G.formation(10,nu.r,p.x,p.y)};if(tmp.models.every(m=>m.x>m.r&&m.y>m.r&&m.x<g.W-m.r&&m.y<g.H-m.r)&&en.every(e=>G.unitGap(tmp,e)>6)&&!g.overlapAny(nu,tmp.models))spot=p;}
   if(spot){g.place(nu,spot.x,spot.y);g.units.push(nu);g.replayInstall(nu,d[0]);}}});
 function dead(){return g.units.filter(u=>u.owner===owner&&u.destroyed&&u.name==='Freeguild Fusiliers'&&!u.replaced&&!u.replacement);}
 // Shield Bash — Once Per Turn, Your Movement Phase, Declare: "Pick an enemy INFANTRY, WAR MACHINE or CAVALRY unit in combat with your general to be the target." Effect: "Roll a dice. On a 3+, the target must immediately use the 'Retreat' ability as if it were the enemy movement phase."
 if(enh()==='Shield Bash')A[owner].push({name:'Shield Bash',phase:'movement',who:'own',oncePerTurn:true,can:()=>!!gen()&&cand().length>0,
  run(ag){const c=cand();const t=ag.pickTarget?ag.pickTarget(g,gen(),c,'Shield Bash'):c[0];if(g.rng.d6()<3)return;const e=g.agents[1-owner],ct=g.centroid(t),gc=g.centroid(gen());const dest=e.retreatDest?e.retreatDest(g,t):{x:ct.x+(ct.x-gc.x)*3,y:ct.y+(ct.y-gc.y)*3};g.doMove(t,'retreat',dest);}});
 function cand(){const x=gen();return x?g.enemiesInCombat(x).filter(t=>['INFANTRY','WAR MACHINE','CAVALRY'].some(k=>t.kw.includes(k))):[];}
 // Brace! — Passive: "Your general has WARD (5+)."
 if(enh()==='Brace!'&&gen())g.addFx(gen(),{k:'ward',v:5,until:'battle'});
 // Point-Blank Volley — Once Per Turn, Enemy Combat Phase, Declare: "Pick an enemy unit in combat with your general to be the target." Effect: "Roll a D3. On a 2+, inflict an amount of mortal damage on the target equal to the roll."
 if(enh()==='Point-Blank Volley')A[owner].push({name:'Point-Blank Volley',phase:'combat',who:'enemy',oncePerTurn:true,can:()=>!!gen()&&g.enemiesInCombat(gen()).length>0,
  run(ag){const c=g.enemiesInCombat(gen());const t=ag.pickTarget?ag.pickTarget(g,gen(),c,'Point-Blank Volley'):c[0];const r=g.rng.d3();if(r>=2)g.mortal(t,r,gen());}});
 // Mark Targets — Your Shooting Phase, Declare: "Pick an enemy unit that was targeted by this unit's shooting attacks this turn to be the target." Effect: "Add 1 to hit rolls for shooting attacks made by friendly units that target that unit for the rest of the turn."
 g.unitAbilities['Fusil-Major on Ogor War Hulk:Mark Targets']={phase:'shooting',run(ag,u){const c=g.live(1-owner).filter(t=>u._tgtLog&&u._tgtLog['ranged:'+t.id]===tk());if(!c.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,c,'Mark Targets'):c[0];for(const f of g.live(owner))g.addFx(f,{k:'hit',v:1,until:'turn',cond:(cx)=>cx.mode==='ranged'&&cx.tgt===t});}};
 g.on('shot',(gg,{unit,target})=>{unit._shotAt=unit._shotAt||{};unit._shotAt[target.id]=tk();});
 // Blazing Weapons — Your Hero Phase, Declare: "Pick a friendly unit wholly within 12" of this unit to be the target, then make a casting roll of 2D6." Effect: "On a 6+, the target's melee weapons have Crit (Mortal) until the start of your next turn."
 g.unitAbilities['Alchemite War Forger:Blazing Weapons']={phase:'hero',run(ag,u){const c=g.live(owner).filter(t=>t.models.every(m=>u.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=12)));if(!c.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,c,1,'Blazing Weapons')[0]:c[0];if(g.cast(owner,u)>=6)g.addFx(t,{k:'critMortal',flag:true,until:'nextturn',cond:(cx)=>cx.w&&cx.w.k==='melee'});}};
 // Blackpowder Squire — Passive: "While this unit has a Blackpowder Squire token, this unit's ranged weapons have Shoot in Combat."
 const fus=()=>g.units.filter(u=>u.owner===owner&&u.name==='Freeguild Fusiliers');
 const first=fus().find(u=>!u.destroyed);if(first)first.tokens.squire=1;
 for(const u of fus())g.addFx(u,{k:'shootInCombat',flag:true,until:'battle',cond:()=>!!u.tokens.squire});
 // Can't Stop — Once Per Turn (Army), Your Shooting Phase, Declare: "Pick another friendly Freeguild Fusiliers unit to be the target." Effect: "Remove this unit's Blackpowder Squire token from the battlefield, then give it to the target."
 g.unitAbilities['Freeguild Fusiliers:Can\'t Stop']={phase:'shooting',oncePerTurnArmy:true,run(ag,u){if(!u.tokens.squire)return;const c=g.live(owner).filter(t=>t!==u&&t.name==='Freeguild Fusiliers');if(!c.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,c,1,"Can't Stop")[0]:c[0];u.tokens.squire=0;t.tokens.squire=1;}};
 // Expert Trackers — Deployment Phase: "This unit can use the 'Normal Move' ability as if it were your movement phase."
 g.unitAbilities['Wildercorps Hunters:Expert Trackers']={phase:'deployment',run(ag,u){const a=ag.moveOrder?ag.moveOrder(g,u):{kind:'normal',dest:g.centroid(u)};g.doMove(u,'normal',a.dest);}};
};
