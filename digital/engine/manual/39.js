'use strict';
// 39 Slaves to Darkness — Darkoath Raiding Party. Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};g.oath=g.oath||[null,null];g.rerollFns=g.rerollFns||[];
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>G.gap(m,mm)<=r));
 // Oaths of Darkness — Once Per Turn (Army), Your Hero Phase: "You can reveal 1 battle tactic card in your hand. If you do so, that battle tactic card becomes your oath for the rest of the turn. While this battle tactic card is your oath, you can still use the command on it, or attempt to score the battle tactic on it, as normal. If you score the battle tactic on your oath this turn, your oath is fulfilled. Instead of discarding the card, it is placed to one side but you can still use the command on it. Once you do so, the card is discarded as normal. Fulfilled oaths placed to one side in this way do not count towards the 3 battle tactic cards you can have in your hand. If you use the command on your oath before it is scored, it is discarded as normal. At the end of the turn, if the oath is still in your hand and that oath has not been fulfilled, it ceases to be your oath."
 
 A[owner].push({name:'Oaths of Darkness',phase:'hero',who:'own',trait:true,oncePerTurnArmy:true,can:()=>!!(g.hand&&g.hand[owner]&&g.hand[owner].length),run(ag){const h=g.hand[owner];const c=ag.choose?ag.choose(g,'Oaths of Darkness',h,{}):h[0];g.oath[owner]={card:c,turn:tk(),fulfilled:false};g.say(`  J${owner+1} jura sobre ${c}`);}});
 // El cumplimiento (carta aparte) lo gestiona cards.js (scoreTactics/useCommands, `g.aside`); aquí solo el estado del juramento.
 g.on('commandUsed',(gg,{player,card})=>{const t=g.oath[owner];if(player===owner&&t&&t.card===card)g.oath[owner]=null;}); // usar el command antes de puntuar: se descarta como siempre
 g.on('startTurn',()=>{const t=g.oath[owner];if(t&&t.turn!==tk())g.oath[owner]=null;}); // «At the end of the turn, if the oath is still in your hand and that oath has not been fulfilled, it ceases to be your oath» (tras puntuar)
 // Rage of Arkhar (errata nov-2026 + tarjeta) — Once Per Turn (Army), Any Combat Phase, Declare: "Pick a friendly unit in combat to be the target." Effect: "For the rest of the turn, add 1 to the Attacks and Rend characteristics of the target's melee weapons." Designer's Note: "This does not affect Companion weapons."
 if(pick()==='Rage of Arkhar')A[owner].push({name:'Rage of Arkhar',phase:'combat',who:'any',oncePerTurnArmy:true,can:()=>g.live(owner).some(u=>g.inCombat(u)),run(ag){const l=g.live(owner).filter(u=>g.inCombat(u));const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Rage of Arkhar')[0]:l[0];for(const k of ['atk','rend'])g.addFx(t,{k,v:1,until:'turn',cond:(cx)=>cx.w&&cx.w.k==='melee'&&!/Companion/.test(cx.w.ab||'')});}});
 // Fearless Invaders — Once Per Turn (Army), Your Movement Phase, Declare: "Pick a friendly unit in combat to be the target." Effect: "If the target uses a RETREAT ability this turn, no mortal damage is inflicted on it and it can still use CHARGE abilities later in the turn."
 if(pick()==='Fearless Invaders')A[owner].push({name:'Fearless Invaders',phase:'movement',who:'own',oncePerTurnArmy:true,can:()=>g.live(owner).some(u=>g.inCombat(u)),run(ag){const l=g.live(owner).filter(u=>g.inCombat(u));const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Fearless Invaders')[0]:l[0];g.addFx(t,{k:'noRetreatMortal',flag:true,until:'turn'});g.addFx(t,{k:'retreatThenCharge',flag:true,until:'turn'});}});
 // Bloodthirsty Blade — Passive: "The Rend characteristic of your general's Rune-etched Axe is 2."
 if(enh()==='Bloodthirsty Blade'&&gen())g.addFx(gen(),{k:'rendSet',set:2,until:'battle',cond:(cx)=>cx.w&&/Rune-etched Axe/.test(cx.w.n)});
 // Godshadow Talisman — Passive: "Your general has WARD (4+)."
 if(enh()==='Godshadow Talisman'&&gen())g.addFx(gen(),{k:'ward',v:4,until:'battle'});
 // Champion of Raids — Your Charge Phase, Declare: "Pick another friendly unit wholly within 12" of your general to be the target." Effect: "The target can re-roll charge rolls for the rest of the turn."
 if(enh()==='Champion of Raids')A[owner].push({name:'Champion of Raids',phase:'charge',who:'own',can:()=>!!gen()&&cr().length>0,run(ag){const l=cr();const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Champion of Raids')[0]:l[0];g.addFx(t,{k:'rerollCharge',flag:true,until:'turn'});}});
 function cr(){const x=gen();return x?g.live(owner).filter(u=>u!==x&&wh(u,x,12)):[];}
 // Fell Ritualist — Passive: "Each time you draw battle tactic cards, if your general is on the battlefield, you can choose to draw 1 additional battle tactic card, then put 1 of your battle tactic cards in your hand back at the bottom of your battle tactic deck." (implementado en cards.js drawCards)
 if(enh()==='Fell Ritualist'){g.fellRitualist=g.fellRitualist||[false,false];g.fellRitualist[owner]=true;}
 // Oath of Supremacy — Your Hero Phase, Declare: "Pick a friendly unit wholly within 12" of your general to be the target." Effect: "Until the start of your next turn, add 1 to hit rolls for attacks made by the target."
 g.unitAbilities['Darkoath Warqueen:Oath of Supremacy']={phase:'hero',run(ag,u){const x=gen();if(!x)return;const l=g.live(owner).filter(t=>wh(t,x,12));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Oath of Supremacy')[0]:l[0];g.addFx(t,{k:'hit',v:1,until:'nextturn'});}};
 // Visions of Glory — Your Hero Phase: "If this unit includes a Godspeaker, roll 8 dice. For each 4+, until the start of your next turn, you can re-roll 1 hit roll, 1 wound roll, 1 run roll or 1 save roll for this unit." [Casualty choice: igual que Sunblood — el Godspeaker se protege como último modelo; la elección de bajas no se pregunta al jugador en todo el motor]
 for(const u of mine().filter(x=>x.name==='Darkoath Savagers')){u.roles=['Godspeaker'];u.models.forEach((m,i)=>{if(u.roles[i])m.role=u.roles[i];});} // «1 model in this unit is a Godspeaker.»
 g.unitAbilities['Darkoath Savagers:Visions of Glory']={phase:'hero',run(ag,u){if(!g.hasRole(u,'Godspeaker'))return;let k=0;for(let i=0;i<8;i++)if(g.rng.d6()>=4)k++;u.tokens.rr=k;u.tokens.rrExp=tk()+10;}};
 g.rerollFns.push((kind,u,v)=>{if(u.owner!==owner||!u.tokens||!(u.tokens.rr>0)||tk()>=u.tokens.rrExp)return false;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Re-roll',{kind,u,v}))return false;u.tokens.rr--;return true;});
 // Swift Attackers — Passive: "Subtract 1 from hit rolls for shooting attacks that target this unit."
 for(const u of mine().filter(x=>x.name==='Darkoath Fellriders'))g.addFx(u,{k:'hit_against',v:-1,until:'battle',cond:(cx)=>cx.mode==='ranged'});
 // Glorious Death (tarjeta oficial v7.1.0, sin condición de 12" del general) — Passive: "Each time a model in this unit is slain by a combat attack and that model was in combat with the attacking model, roll a dice. [errata nov-2026; el motor reparte el daño por lote de ataque, así que «attacking model» se aproxima con: algún modelo atacante a ≤3" del modelo caído — límite anotado en el oráculo 16] On a 5+, inflict 1 mortal damage on the attacking unit after the FIGHT ability has been resolved."
 g.on('modelSlain',(gg,{unit,model,src})=>{if(unit.owner!==owner||unit.name!=='Darkoath Marauders'||!model||!src||g.phase!=='combat')return;if(!src.models.some(m=>G.gap(m,model)<=3))return;src._gd=(src._gd||0)+1;});
 g.on('afterFight',(gg,{unit})=>{const n=unit._gd||0;unit._gd=0;for(let i=0;i<n&&!unit.destroyed;i++)if(g.rng.d6()>=5)g.mortal(unit,1,null);});
};
