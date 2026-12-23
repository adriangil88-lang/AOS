'use strict';
// Texto literal — Temptations of Slaanesh (Start of Battle Round / Passive): «You receive 6 temptation dice at the start of the battle round. Each time your opponent makes a failed hit roll, a failed wound roll or a failed save roll, you can offer them a temptation dice. If they accept your offer, that roll is replaced with a 6. Rolls replaced in this way cannot be re-rolled or modified. Each time your opponent accepts your offer of a temptation dice, you gain D6 depravity points. Each time your opponent rejects your offer of a temptation dice, inflict D3 mortal damage on the unit for which the roll was made. You cannot offer your opponent a temptation dice for the same enemy unit more than once per phase. At the end of the battle round, all remaining temptation dice are lost. All friendly units gain passive abilities from the table below based on the number of depravity points you have. These abilities are cumulative. • 12+ DP: TANTALISING TORMENT: This unit can use a RUN ability and still use CHARGE abilities later in the turn. • 18+ DP: SADISTIC SPITE: This unit's melee weapons have Crit (Mortal). • 24+ DP: OBLIVIOUS INDULGENCE: This unit has WARD (5+).»
// 15 Hedonites of Slaanesh — Blades of the Lurid Dream. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};g.dp=g.dp||[0,0];g.temptDice=g.temptDice||[0,0];g.temptUsers=g.temptUsers||[false,false];g.temptUsers[owner]=true;
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 // Temptations of Slaanesh — Start of Battle Round / Passive: "You receive 6 temptation dice at the start of the battle round. Each time your opponent makes a failed hit roll, a failed wound roll or a failed save roll, you can offer them a temptation dice. If they accept your offer, that roll is replaced with a 6. Rolls replaced in this way cannot be re-rolled or modified. Each time your opponent accepts your offer of a temptation dice, you gain D6 depravity points. Each time your opponent rejects your offer of a temptation dice, inflict D3 mortal damage on the unit for which the roll was made. You cannot offer your opponent a temptation dice for the same enemy unit more than once per phase. At the end of the battle round, all remaining temptation dice are lost."
 g.on('startRound',()=>{g.temptDice[owner]=6;});g.on('endRound',()=>{g.temptDice[owner]=0;});
 g.offered=g.offered||new Set();
 const prev=g.failHook;
 g.failHook=function(kind,unit,att,tgt){ // unit = la unidad para la que se hizo la tirada (el rival del dueño)
  if(prev&&prev.call(g,kind,unit,att,tgt))return true;
  if(unit.owner===owner||g.temptDice[owner]<=0)return false;const key=unit.id+'-'+g.round+'.'+g.turn+'.'+g.phase;if(g.offered.has(key+'-'+owner))return false;
  const me=g.agents[owner],op=g.agents[unit.owner];
  if(me.decide&&!me.decide(g,'Offer temptation',{kind,unit}))return false;
  g.offered.add(key+'-'+owner);g.temptDice[owner]--;
  const acc=op.decide?op.decide(g,'Accept temptation',{kind,unit}):false;
  if(acc){g.dp[owner]+=g.rng.d6();g.say(`  J${unit.owner+1} acepta la tentación (${kind}); PD J${owner+1}: ${g.dp[owner]}`);return true;}
  g.say(`  J${unit.owner+1} rechaza la tentación`);g.mortal(unit,g.rng.d3(),null);return false;};
 // 12+ DP: TANTALISING TORMENT — "This unit can use a RUN ability and still use CHARGE abilities later in the turn."
 // 18+ DP: SADISTIC SPITE — "This unit's melee weapons have Crit (Mortal)."  24+ DP: OBLIVIOUS INDULGENCE — "This unit has WARD (5+)."
 for(const u of mine()){g.addFx(u,{k:'runThenCharge',flag:true,until:'battle',cond:()=>g.dp[owner]>=12});g.addFx(u,{k:'critMortal',flag:true,until:'battle',cond:(cx)=>cx.w&&cx.w.k==='melee'&&g.dp[owner]>=18});g.addFx(u,{k:'ward',v:5,until:'battle',cond:()=>g.dp[owner]>=24});}
 // Unparalleled Speed — Once Per Battle, Any Combat Phase, Declare: "Pick a friendly unit to use this ability." Effect: "That unit has STRIKE-FIRST this phase."
 if(pick()==='Unparalleled Speed')A[owner].push({name:'Unparalleled Speed',phase:'combat',who:'any',oncePerBattle:true,can:()=>g.live(owner).length>0,run(ag){const l=g.live(owner);g.addFx(ag.pickUnits?ag.pickUnits(g,owner,l,1,'Unparalleled Speed')[0]:l[0],{k:'sfirst',flag:true,until:'phase'});}});
 // Locus of Diversion — Your Movement Phase (errata nov-2026: se quitó «Once Per Turn»), Declare: "Pick a friendly unit to use this ability." Effect: "For the rest of the turn, that unit can use a RETREAT ability and still use SHOOT and/or CHARGE abilities later in the turn."
 if(pick()==='Locus of Diversion')A[owner].push({name:'Locus of Diversion',phase:'movement',who:'own',can:()=>g.live(owner).length>0,run(ag){const l=g.live(owner);const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Locus of Diversion')[0]:l[0];g.addFx(u,{k:'retreatThenShoot',flag:true,until:'turn'});g.addFx(u,{k:'retreatThenCharge',flag:true,until:'turn'});}});
 // Sceptre of Domination — Any Combat Phase, Declare: "Roll a dice for each enemy unit in combat with your general." Effect: "On a 5+, the unit being rolled for has STRIKE-LAST this phase."
 if(enh()==='Sceptre of Domination')A[owner].push({name:'Sceptre of Domination',phase:'combat',who:'any',can:()=>!!gen()&&g.enemiesInCombat(gen()).length>0,run(){for(const e of g.enemiesInCombat(gen()))if(g.rng.d6()>=5)g.addFx(e,{k:'slast',flag:true,until:'phase'});}});
 // Twisted Mirror — Once Per Turn, Your Shooting Phase, Declare: "Pick an enemy unit within 9" of your general and roll a dice." Effect: "On a 4+, subtract 1 from save rolls for that unit until the start of your next turn."
 if(enh()==='Twisted Mirror')A[owner].push({name:'Twisted Mirror',phase:'shooting',who:'own',oncePerTurn:true,can:()=>!!gen()&&tm().length>0,run(ag){const l=tm();const t=ag.pickTarget?ag.pickTarget(g,gen(),l,'Twisted Mirror'):l[0];if(g.rng.d6()>=4)g.addFx(t,{k:'save',v:-1,until:'nextturn'});}});
 function tm(){const x=gen();return x?g.live(1-owner).filter(t=>G.unitGap(x,t)<=9):[];}
 // Cacophonic Choir — Your Hero Phase, Declare: "Make a casting roll of 2D6." Effect: "On a 6+, make a cacophony roll of D6. Inflict D3 mortal damage on each enemy unit (roll for each) within 6" of your general that has a Control characteristic less than the cacophony roll."
 if(enh()==='Cacophonic Choir')A[owner].push({name:'Cacophonic Choir',phase:'hero',who:'own',can:()=>!!gen(),run(){if(g.cast(owner,gen())<6)return;const c=g.rng.d6();for(const e of g.live(1-owner).filter(t=>G.unitGap(gen(),t)<=6&&t.ctl<c))g.mortal(e,g.rng.d3(),gen());}});
 // Pendant of Slaanesh — Your Hero Phase: "Heal (D3) your general."
 if(enh()==='Pendant of Slaanesh')A[owner].push({name:'Pendant of Slaanesh',phase:'hero',who:'own',can:()=>!!gen()&&gen().dmg>0,run(){g.heal(gen(),g.rng.d3());}});
 // Vision of Damnation — Your Hero Phase, Declare: "Make a casting roll of 2D6." Effect: "On a 6+, roll 6 dice. For each 4+, you receive 1 depravity point."
 g.unitAbilities['Shardspeaker of Slaanesh:Vision of Damnation']={phase:'hero',run(ag,u){if(g.cast(owner,u)<6)return;let k=0;for(let i=0;i<6;i++)if(g.rng.d6()>=4)k++;g.dp[owner]+=k;}};
 // Unrivalled Velocity — Passive: "You can re-roll charge rolls for this unit."
 for(const u of mine().filter(x=>x.name==='Slickblade Seekers'))g.addFx(u,{k:'rerollCharge',flag:true,until:'battle'});
 // Slaughter at Any Cost — Enemy Shooting Phase, Declare: "This unit can use this ability if any damage points were allocated to it this turn." Effect: "This unit can use the 'Normal Move' ability as if it were your movement phase."
 g.on('damaged',(gg,{unit})=>{if(unit.owner===owner)unit._dmgT=tk();});
 g.unitAbilities['Slaangor Fiendbloods:Slaughter at Any Cost']={phase:'shooting',who:'enemy',can:(u)=>u._dmgT===tk(),run(ag,u){if(u._dmgT!==tk())return;const a=ag.moveOrder?ag.moveOrder(g,u):null;g.doMove(u,'normal',a&&a.dest?a.dest:g.centroid(u));}};
 // Light-footed Killers — Passive: "This unit can use SHOOT abilities even if it used a RUN ability in the same turn."
 for(const u of mine().filter(x=>x.name==='Blissbarb Archers'))g.addFx(u,{k:'runThenShoot',flag:true,until:'battle'});
};
