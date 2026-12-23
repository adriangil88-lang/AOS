'use strict';
// 46 Sylvaneth — Spitewing Flight (PDF oficial Warhammer Community). Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};g.quarry=g.quarry||[null,null];g.chords=g.chords||[0,0];
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>G.gap(m,mm)<=r));
 const q=()=>{const x=g.quarry[owner];return x&&!x.destroyed&&!x.reserve?x:null;};
 const vis=(a,b)=>g.visible(a,b);
 const heal=(u,n)=>{if(!g.fx(u,'noHeal',{}).has)g.heal(u,n);};
 // Target of Vengeance — Once Per Battle Round (Army), Start of Battle Round, Declare: "If there is no enemy quarry on the battlefield, pick an enemy unit on the battlefield to be the target." Effect: "The target is the quarry for the rest of the battle."
 g.on('startRound',()=>{if(q())return;const hs=g.live(1-owner);if(!hs.length)return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Target of Vengeance',{hs}))return;g.quarry[owner]=ag.pickTarget?ag.pickTarget(g,gen()||g.live(owner)[0],hs,'Target of Vengeance'):hs[0];if(g.human(1-owner)||g.human(owner))g.note('auto',{owner,name:'Target of Vengeance',text:`${g.quarry[owner].name} es la presa (quarry)`});});
 // Airborne Cohesion — Passive: "Friendly units have a coherency range of 2"."
 const coh=()=>{for(const u of mine())u.coh=2;};coh();g.on('startTurn',coh);g.on('reinforced',coh);
 // Song of the Hunt — Passive: "You gain 1 chord each time an enemy quarry is destroyed. ... 1 chord (Simple): Add 1 to run rolls and charge rolls for friendly units while they are within 9" of the enemy quarry. 2 chords (Tuneful): Add 1 to hit rolls for friendly units' attacks while they are within 9" of the enemy quarry. 3+ chords (Melodic): Add 1 to wound rolls for friendly units' attacks while they are within 9" of the enemy quarry."
 g.on('destroyed',(gg,{unit})=>{if(g.quarry[owner]===unit){g.chords[owner]++;}});
 const ch=u=>g.chords[owner]+(u._horn?1:0);
 const near=u=>{const x=q();return !!x&&G.unitGap(u,x)<=9;};
 const sotH=()=>{for(const u of mine()){if(u._sotH)continue;u._sotH=true;
  g.addFx(u,{k:'run',v:1,until:'battle',cond:()=>ch(u)>=1&&near(u)});g.addFx(u,{k:'charge',v:1,until:'battle',cond:()=>ch(u)>=1&&near(u)});
  g.addFx(u,{k:'hit',v:1,until:'battle',cond:()=>ch(u)>=2&&near(u)});g.addFx(u,{k:'wound',v:1,until:'battle',cond:()=>ch(u)>=3&&near(u)});}};
 sotH();g.on('startTurn',sotH);g.on('reinforced',sotH);
 // Leaves on the Wind — Once Per Battle (Army), End of Any Turn, Declare: "Pick a friendly unit that is in combat to be the target." Effect: "The target can immediately use the 'Retreat' ability as if it were your movement phase and no mortal damage is inflicted on it if it does so."
 if(pick()==='Leaves on the Wind')A[owner].push({name:'Leaves on the Wind',phase:'end',who:'any',oncePerBattleArmy:true,can:()=>g.live(owner).some(u=>g.inCombat(u)),run(ag){const l=g.live(owner).filter(u=>g.inCombat(u));const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Leaves on the Wind')[0]:l[0];const c=g.centroid(t),f=g.centroid(g.enemiesInCombat(t)[0]);g.addFx(t,{k:'noRetreatMortal',flag:true,until:'turn'});g.doMove(t,'retreat',ag.retreatDest?ag.retreatDest(g,t):{x:c.x+(c.x-f.x)*3,y:c.y+(c.y-f.y)*3});}});
 // Lifebringers — Once Per Turn (Army), End of Any Turn, Effect: "Heal (D3) each friendly unit."
 if(pick()==='Lifebringers')A[owner].push({name:'Lifebringers',phase:'end',who:'any',oncePerTurnArmy:true,run(){for(const u of g.live(owner))heal(u,g.rng.d3());}});
 // Zephyrkin — Reaction: "You declared a Fight ability for your general." Effect: "If your general charged this turn, they can move up to 2D6" after that Fight ability has been resolved. They cannot end that move in combat."
 if(enh()==='Zephyrkin')g.on('afterFight',(gg,{unit})=>{if(unit.owner!==owner||!unit.general||unit.destroyed||unit.chargedTurn!==tk())return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Zephyrkin',{unit}))return;const d=g.rng.nd6?g.rng.nd6(2):g.rng.d6()+g.rng.d6();const dest=ag.moveDest?ag.moveDest(g,unit,d):g.centroid(unit);g.translate(unit,dest,d,'noCombatEnd');});
 // Bold Spirit — Once Per Battle (Army), Any Hero Phase, Effect: "For the rest of the turn, add 1 to wound rolls for friendly units' combat attacks while they are within your general's combat range."
 if(enh()==='Bold Spirit')A[owner].push({name:'Bold Spirit',phase:'hero',who:'any',oncePerBattleArmy:true,can:()=>!!gen(),run(){for(const u of g.live(owner))g.addFx(u,{k:'wound',v:1,until:'turn',cond:(cx)=>!!gen()&&(!cx.w||cx.w.k==='melee')&&(u===gen()||G.within(gen(),u,3))});}});
 // Cunning Pursuer — Passive: "While your general is in combat, add 1 to charge rolls for friendly units wholly within 12" of them. Add 2 instead while your general is in combat with the quarry."
 if(enh()==='Cunning Pursuer')for(const u of mine())g.addFx(u,{k:'charge',v:()=>{const x=gen();if(!x||!g.inCombat(x)||!wh(u,x,12))return 0;return q()&&g.enemiesInCombat(x).includes(q())?2:1;},until:'battle'});
 // Head of the Hunt — Passive: "Add 1 to the Rend characteristic of your general's melee weapons while the enemy quarry is within 9" of and visible to them."
 if(enh()==='Head of the Hunt'&&gen())g.addFx(gen(),{k:'rend',v:1,until:'battle',cond:(cx)=>(!cx.w||cx.w.k==='melee')&&!!q()&&G.unitGap(gen(),q())<=9&&vis(gen(),q())});
 // Heartwood Hunting Horn — Your Hero Phase, Declare: "Pick a visible friendly unit wholly within 12" of this unit to be the target." Effect: "Until the start of your next turn, when determining which effects of the 'Song of the Hunt' ability apply to the target, you count as having 1 additional chord."
 g.unitAbilities['Arch-Revenant:Heartwood Hunting Horn']={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>vis(u,t)&&wh(t,u,12));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Heartwood Hunting Horn')[0]:l[0];t._horn=true;}};
 g.on('startTurn',(gg,{player})=>{if(player===owner)for(const u of mine())u._horn=false;});
 // Zephyrspites — Reaction: "You declared a Shoot ability for this unit." Effect: "After that Shoot ability has been resolved, this unit can move up to D6". It cannot move into combat during any part of that move."
 g.on('afterShoot',(gg,{unit})=>{if(unit.owner!==owner||unit.name!=='Gossamid Archers'||unit.destroyed)return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Zephyrspites',{unit}))return;const d=g.rng.d6();const dest=ag.moveDest?ag.moveDest(g,unit,d):g.centroid(unit);g.translate(unit,dest,d,'noCombatEnd');});
 // Spiterider Charge — Any Charge Phase, Declare: "If this unit charged this phase, pick a visible enemy unit within 1" of it to be the target." Effect: "Roll a D3. Add 1 to the roll if the target is the enemy quarry. On a 2+, inflict an amount of mortal damage on the target equal to the roll."
 g.unitAbilities['Spiterider Lancers:Spiterider Charge']={phase:'charge',who:'any',can:u=>u.chargedTurn===tk()&&g.live(1-owner).some(e=>vis(u,e)&&G.unitGap(u,e)<=1),run(ag,u){const l=g.live(1-owner).filter(e=>vis(u,e)&&G.unitGap(u,e)<=1);const t=ag.pickTarget?ag.pickTarget(g,u,l,'Spiterider Charge'):l[0];let r=g.rng.d3();if(t===q())r++;if(r>=2)g.mortal(t,r,u);}};
 // Deafening Drone — Any Combat Phase, Declare: "If this unit did not charge this turn, pick an enemy unit in combat with it to be the target." Effect: "Roll a dice. If the roll exceeds the target's Control characteristic, subtract 1 from the Attacks characteristic of the target's melee weapons for the rest of the turn."
 g.unitAbilities['Revenant Seekers:Deafening Drone']={phase:'combat',who:'any',can:u=>u.chargedTurn!==tk()&&g.enemiesInCombat(u).length>0,run(ag,u){const l=g.enemiesInCombat(u);const t=ag.pickTarget?ag.pickTarget(g,u,l,'Deafening Drone'):l[0];if(g.rng.d6()>t.ctl)g.addFx(t,{k:'atk',v:-1,until:'turn',cond:(cx)=>!cx.w||cx.w.k==='melee'});}};
};
