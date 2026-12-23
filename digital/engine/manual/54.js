'use strict';
// 54 Daughters of Khaine — Khainite Shadow Coven (PDF oficial Warhammer Community). Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>G.gap(m,mm)<=r));
 const vis=(a,b)=>g.visible(a,b);
 const melee=cx=>!cx.w||cx.w.k==='melee';
 const inf=u=>u.kw.includes('INFANTRY');
 // Shadowmasked — Once Per Turn, Any Charge Phase, Declare: "Pick a friendly Infantry unit that is in combat and did not charge this turn to be the target." Effect: "Subtract 1 from hit rolls and wound rolls for combat attacks that target that friendly unit for the rest of the turn."
 A[owner].push({name:'Shadowmasked',phase:'charge',who:'any',oncePerTurn:true,can:()=>sm().length>0,run(ag){const l=sm();const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Shadowmasked')[0]:l[0];g.addFx(t,{k:'hit_against',v:-1,until:'turn',cond:melee});g.addFx(t,{k:'wound_against',v:-1,until:'turn',cond:melee});}});
 function sm(){return g.live(owner).filter(u=>inf(u)&&g.inCombat(u)&&u.chargedTurn!==tk());}
 // Bleed Them Pale — Once Per Battle, Any Combat Phase, Declare: "Pick a friendly Infantry unit that is in combat and did not charge this turn to be the target." Effect: "The target can move 6" but cannot end that move in combat."
 if(pick()==='Bleed Them Pale')A[owner].push({name:'Bleed Them Pale',phase:'combat',who:'any',oncePerBattle:true,can:()=>sm().length>0,run(ag){const l=sm();const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Bleed Them Pale')[0]:l[0];const dest=ag.moveDest?ag.moveDest(g,u,6):g.centroid(u);g.translate(u,dest,6,'noCombatEnd');}});
 // Murderous Strike — Passive: "Add 1 to the Rend characteristic of melee weapons used by friendly Infantry units that charged in the same turn."
 if(pick()==='Murderous Strike')for(const u of mine().filter(inf))g.addFx(u,{k:'rend',v:1,until:'battle',cond:cx=>melee(cx)&&u.chargedTurn===tk()});
 // Frenzied Exhortations — Your Hero Phase, Declare: "Pick a visible friendly unit wholly within 12" of your general to be the target." Effect: "Roll a dice. On a 3+, add 1 to ward rolls for the target for the rest of the turn."
 if(enh()==='Frenzied Exhortations')A[owner].push({name:'Frenzied Exhortations',phase:'hero',who:'own',can:()=>!!gen()&&fe().length>0,run(ag){const l=fe();const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Frenzied Exhortations')[0]:l[0];if(g.rng.d6()>=3)g.addFx(t,{k:'wardRoll',v:1,until:'turn'});}});
 function fe(){const x=gen();return x?g.live(owner).filter(u=>vis(x,u)&&wh(u,x,12)):[];}
 // Boiling Blood — Your Shooting Phase, Declare: "Pick a visible enemy unit within 12" of your general to be the target." Effect: "Roll a dice. If the roll equals or exceeds the target's Save characteristic, halve the target's Move characteristic until the start of your next turn."
 if(enh()==='Boiling Blood')A[owner].push({name:'Boiling Blood',phase:'shooting',who:'own',can:()=>!!gen()&&bb().length>0,run(ag){const l=bb();const t=ag.pickTarget?ag.pickTarget(g,gen(),l,'Boiling Blood'):l[0];if(g.rng.d6()>=t.sv)g.addFx(t,{k:'move',v:(cx,gg)=>-Math.floor((typeof t.mv==='number'?t.mv:6)/2),until:'nextturn'});}});
 function bb(){const x=gen();return x?g.live(1-owner).filter(e=>vis(x,e)&&G.unitGap(x,e)<=12):[];}
 // Bladed Impact — Any Charge Phase, Declare: "If your general charged this phase, pick an enemy unit within 1" of them to be the target." Effect: "Roll a D3. On a 2+, inflict an amount of mortal damage on the target equal to the roll."
 if(enh()==='Bladed Impact')A[owner].push({name:'Bladed Impact',phase:'charge',who:'any',can:()=>!!gen()&&gen().chargedTurn===tk()&&g.live(1-owner).some(e=>G.unitGap(gen(),e)<=1),run(ag){const l=g.live(1-owner).filter(e=>G.unitGap(gen(),e)<=1);const t=ag.pickTarget?ag.pickTarget(g,gen(),l,'Bladed Impact'):l[0];const r=g.rng.d3();if(r>=2)g.mortal(t,r,gen());}});
 // Shadow Avatar — Once Per Battle, Your Combat Phase, Effect: "Add 1 to the Rend characteristic of your general's melee weapons for the rest of the turn."
 if(enh()==='Shadow Avatar')A[owner].push({name:'Shadow Avatar',phase:'combat',who:'own',oncePerBattle:true,can:()=>!!gen(),run(){g.addFx(gen(),{k:'rend',v:1,until:'turn',cond:melee});}});
 // Consecrated Revulsion — Your Hero Phase, Declare: "Pick a visible friendly Infantry unit wholly within 12" of this unit to be the target." Effect: "Roll a dice. On a 3+, add 1 to save rolls for the target until the start of your next turn."
 g.unitAbilities['Slaughter Queen on Cauldron of Blood:Consecrated Revulsion']={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>inf(t)&&vis(u,t)&&wh(t,u,12));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Consecrated Revulsion')[0]:l[0];if(g.rng.d6()>=3)g.addFx(t,{k:'save',v:1,until:'nextturn'});}};
 // Bloody Incitement — Any Combat Phase, Declare: "Pick a visible friendly unit wholly within 12" of this unit to be the target." Effect: "If this unit is in combat, the target's melee weapons have Crit (Auto-wound) for the rest of the turn. If this unit is not in combat, roll a dice. On a 3+, the target's melee weapons have Crit (Auto-wound) for the rest of the turn."
 g.unitAbilities['Hag Queen:Bloody Incitement']={phase:'combat',who:'any',can:u=>g.live(owner).some(t=>vis(u,t)&&wh(t,u,12)),run(ag,u){const l=g.live(owner).filter(t=>vis(u,t)&&wh(t,u,12));const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Bloody Incitement')[0]:l[0];if(g.inCombat(u)||g.rng.d6()>=3)g.addFx(t,{k:'critAW',flag:true,until:'turn',cond:melee});}};
 // Exsanguinating Glare — Your Shooting Phase, Declare: "If this unit is in combat, pick an enemy unit in combat with it to be the target. Otherwise, pick a visible enemy unit within 12" of it to be the target." Effect: "Roll a dice. On a 3+, inflict 1 mortal damage on the target. Then, if any enemy models were slain by that mortal damage, inflict an additional 1 mortal damage on the target."
 g.unitAbilities['Bloodwrack Medusa:Exsanguinating Glare']={phase:'shooting',can:u=>g.inCombat(u)?g.enemiesInCombat(u).length>0:g.live(1-owner).some(e=>vis(u,e)&&G.unitGap(u,e)<=12),run(ag,u){const l=g.inCombat(u)?g.enemiesInCombat(u):g.live(1-owner).filter(e=>vis(u,e)&&G.unitGap(u,e)<=12);const t=ag.pickTarget?ag.pickTarget(g,u,l,'Exsanguinating Glare'):l[0];if(g.rng.d6()<3)return;const n0=t.models.length;g.mortal(t,1,u);if(!t.destroyed&&t.models.length<n0)g.mortal(t,1,u);}};
 // Dance of Death — Once Per Turn (Army), Enemy Combat Phase, Effect: "If this unit is in combat, it can move 2D6". It can move through the combat ranges of enemy units but must end that move in combat."
 g.unitAbilities['Sisters of Slaughter:Dance of Death']={phase:'combat',who:'enemy',oncePerTurnArmy:true,can:u=>g.inCombat(u),run(ag,u){const d=g.rng.d6()+g.rng.d6();const es=g.enemiesInCombat(u);const dest=ag.moveDest?ag.moveDest(g,u,d):g.centroid(es[0]);g.translate(u,dest,d,'mustCombat');}};
 // Shadow Leap — Once Per Battle, Your Movement Phase, Effect: "Remove this unit from the battlefield and set it up again on the battlefield more than 6" from all enemy units."
 g.unitAbilities['Khainite Shadowstalkers:Shadow Leap']={phase:'movement',oncePerBattle:true,run(ag,u){const foes=g.live(1-owner);for(let i=0;i<2000;i++){const p=ag.deployPoint?ag.deployPoint(g,u,i):{x:1+g.rng.next()*(g.W-2),y:1+g.rng.next()*(g.H-2)};const ms=G.formation(u.models.length,u.shape||u.r,p.x,p.y);const tmp={models:ms};if(ms.every(m=>g.inBoard([m]))&&foes.every(e=>G.unitGap(tmp,e)>6)&&!g.overlapAny(u,ms)){u.models.forEach((m,k)=>{if(ms[k]){m.x=ms[k].x;m.y=ms[k].y;}});return;}}}};
};
