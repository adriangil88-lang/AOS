'use strict';
// 49 Khazalite Holds — Magmic Fyrd (PDF oficial Warhammer Community). Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>G.gap(m,mm)<=r));
 const vis=(a,b)=>g.visible(a,b);
 const melee=cx=>!cx.w||cx.w.k==='melee';
 // Kyndledroth: «1 model in this unit is a Kyndledroth. The Kyndledroth is armed with Kyndledroth's Fangs instead of Vulkyn Weapons.»
 for(const u of mine().filter(x=>x.name==='Vulkyn Flameseekers')){u.roles=['Kyndledroth'];u.models.forEach((m,i)=>{if(u.roles[i])m.role=u.roles[i];});}
 // Hearthguard Reserve / Fiery Reinforcements — "Your Auric Hearthguard unit is not set up during the deployment phase. Instead, from the third battle round onwards, it can use the following ability: FIERY REINFORCEMENTS (Start of Your Turn) - Effect: Set up this unit on the battlefield, within 1" of a battlefield edge and more than 6" from all enemy units."
 const hg=mine().find(u=>u.name==='Auric Hearthguard');if(hg)hg.reserve=true;
 const edgePt=(u,i)=>{const s=i%4,t=(i*7919%1000)/1000,off=(((i>>2)*13)%10+1)/10;const ms=G.formation(u.n0,u.shape||u.r,0,0);const mnx=Math.min(...ms.map(m=>m.x-m.r)),mxx=Math.max(...ms.map(m=>m.x+m.r)),mny=Math.min(...ms.map(m=>m.y-m.r)),mxy=Math.max(...ms.map(m=>m.y+m.r));
  return s===0?{x:t*g.W,y:off-mny}:s===1?{x:t*g.W,y:g.H-off-mxy}:s===2?{x:off-mnx,y:t*g.H}:{x:g.W-off-mxx,y:t*g.H};};
 A[owner].push({name:'Fiery Reinforcements',phase:'start',who:'own',trait:true,can:()=>!!hg&&hg.reserve&&!hg.destroyed&&g.round>=3,run(ag){const u=hg,foes=g.live(1-owner);for(let i=0;i<2000;i++){const p=ag.deployPoint?ag.deployPoint(g,u,i):edgePt(u,i);const ms=G.formation(u.n0,u.shape||u.r,p.x,p.y);const tmp={models:ms};
  if(ms.every(m=>g.inBoard([m]))&&ms.some(m=>Math.min(m.x-G.ext(m)[0],m.y-G.ext(m)[1],g.W-m.x-G.ext(m)[0],g.H-m.y-G.ext(m)[1])<=1)&&foes.every(e=>G.unitGap(tmp,e)>6)&&!g.overlapAny(u,ms)){g.place(u,p.x,p.y);u.reserve=false;if(!g.units.includes(u))g.units.push(u);return;}}}});
 // Fury For the Fallen — Passive: "Add 1 to the Attacks characteristic of melee weapons used by your Vulkyn Flameseekers and Auric Hearthguard units while they have half or less than half of their starting models. Add 1 to the Attacks characteristic of your Auric Runesmiter's melee weapons while it has 3 or more damage points. Add 1 to the Attacks characteristic of your general's melee weapons while they have 8 or more damage points."
 for(const u of mine()){
  if(u.name==='Vulkyn Flameseekers'||u.name==='Auric Hearthguard')g.addFx(u,{k:'atk',v:1,until:'battle',cond:cx=>melee(cx)&&u.models.length*2<=u.n0});
  if(u.name==='Auric Runesmiter')g.addFx(u,{k:'atk',v:1,until:'battle',cond:cx=>melee(cx)&&u.dmg>=3});
  if(u.general)g.addFx(u,{k:'atk',v:1,until:'battle',cond:cx=>melee(cx)&&u.dmg>=8});}
 // Berserk Charge — Once Per Battle (Army), Reaction: "You declared a Charge ability for a friendly unit." Effect: "You can re-roll the charge roll. If you do, until the start of your next turn, the unit using that Charge ability has Strike-first if it charged in the same turn."
 let bcUsed=false,bcU=null;
 g.on('beforeMove',(gg,ev)=>{const u=ev.unit;if(ev.kind!=='charge'||u.owner!==owner||bcUsed)return;const ag=g.agents[owner];if(ag.decide&&!ag.decide(g,'Berserk Charge',{u}))return;bcUsed=true;bcU=u;g.addFx(u,{k:'rerollCharge',flag:true,once:true,until:'turn'});});
 g.on('chargeRoll',(gg,{unit,reroll})=>{if(!reroll||unit!==bcU)return;bcU=null;const T=tk();g.addFx(unit,{k:'sfirst',flag:true,until:'nextturn',cond:()=>unit.chargedTurn===T});});
 // Eager For Battle — Once Per Battle (Army), Deployment Phase, Declare: "Pick a friendly non-Monster unit to be the target." Effect: "The target can use the 'Normal Move' ability as if it were your movement phase."
 if(pick()==='Eager For Battle')g.on('startRound',(gg,{round})=>{if(round!==1)return;const ag=g.agents[owner];const l=g.live(owner).filter(u=>!u.kw.includes('MONSTER'));if(!l.length)return;if(ag.decide&&!ag.decide(g,'Eager For Battle',{l}))return;const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Eager For Battle')[0]:l[0];const a=ag.moveOrder?ag.moveOrder(g,u):{kind:'normal',dest:g.centroid(u)};g.doMove(u,'normal',a.dest);});
 // Flaming Runes — Once Per Turn (Army), End of Enemy Turn, Declare: "Pick a friendly unit to use this ability, then pick an enemy unit in combat with it to be the target." Effect: "Roll 6 dice. For each 4+, inflict 1 mortal damage on the target. The unit using this ability cannot use this ability for the rest of the battle."
 if(pick()==='Flaming Runes')A[owner].push({name:'Flaming Runes',phase:'end',who:'enemy',oncePerTurnArmy:true,can:()=>g.live(owner).some(u=>!u._flamed&&g.inCombat(u)),run(ag){const l=g.live(owner).filter(u=>!u._flamed&&g.inCombat(u));const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Flaming Runes')[0]:l[0];const es=g.enemiesInCombat(u);const t=ag.pickTarget?ag.pickTarget(g,u,es,'Flaming Runes'):es[0];let n=0;for(let i=0;i<6;i++)if(g.rng.d6()>=4)n++;u._flamed=true;if(n)g.mortal(t,n,u);}});
 // Stoke the Fire — Once Per Battle, Your Shooting Phase, Effect: "For the rest of the phase: • The Attacks characteristic of your general's Roaring Fyrestream is D3+4 instead of 4. • For each unmodified hit roll of 1 for your general's shooting attacks, allocate D3 damage points to your general after the Shoot ability has been resolved (ward rolls cannot be made for those damage points)."
 if(enh()==='Stoke the Fire'){let on=false,ones=0;
  A[owner].push({name:'Stoke the Fire',phase:'shooting',who:'own',oncePerBattle:true,can:()=>!!gen(),run(){on=true;ones=0;const x=gen();g.addFx(x,{k:'atk',set:'D3+4',comp:true,until:'phase',cond:cx=>!!cx.w&&cx.w.n==='Roaring Fyrestream'});}});
  g.on('hitRoll',(gg,{att,roll,mode})=>{if(on&&att===gen()&&mode==='ranged'&&roll===1)ones++;});
  g.on('afterShoot',(gg,{unit})=>{if(!on||unit!==gen())return;let n=0;for(let i=0;i<ones;i++)n+=g.rng.d3();ones=0;if(n>0&&!unit.destroyed){const f=g.addFx(unit,{k:'noWard',flag:true,until:'phase'});g.applyDamage(unit,n,unit);unit.fx=unit.fx.filter(x=>x!==f);}});
  g.on('startTurn',()=>{on=false;ones=0;});}
 // Lodgefather — Passive: "Add 1 to ward rolls for friendly non-Monster units while they are wholly within 3" of your general."
 if(enh()==='Lodgefather')for(const u of mine().filter(x=>!x.kw.includes('MONSTER')))g.addFx(u,{k:'wardRoll',v:1,until:'battle',cond:()=>{const x=gen();return !!x&&wh(u,x,3);}});
 // Halo of Flames — Once Per Battle, Any Combat Phase, Effect: "Your general has Ward (4+) for the rest of the turn. Then, from the start of the next turn, subtract 1 from ward rolls for your general for the rest of the battle."
 if(enh()==='Halo of Flames'){let T=null;A[owner].push({name:'Halo of Flames',phase:'combat',who:'any',oncePerBattle:true,can:()=>!!gen(),run(){T=tk();g.addFx(gen(),{k:'ward',v:4,until:'turn'});}});
  for(const u of mine().filter(x=>x.general))g.addFx(u,{k:'wardRoll',v:-1,until:'battle',cond:()=>T!==null&&tk()>T});}
 // Fyrespawn — End of Any Turn, Declare: "Pick an enemy unit in combat with your general to be the target." Effect: "Inflict 1 mortal damage on the target."
 if(enh()==='Fyrespawn')A[owner].push({name:'Fyrespawn',phase:'end',who:'any',can:()=>!!gen()&&g.enemiesInCombat(gen()).length>0,run(ag){const l=g.enemiesInCombat(gen());const t=ag.pickTarget?ag.pickTarget(g,gen(),l,'Fyrespawn'):l[0];g.mortal(t,1,gen());}});
 // Volcanic Blood — Passive: "Subtract 1 from the control scores of enemy units while they are in combat with this unit."
 const vb=mine().find(u=>u.name==='Auric Runefather on Magmadroth');
 if(vb){const addV=()=>{for(const e of g.units.filter(x=>x.owner!==owner)){if(e._vb)continue;e._vb=true;g.addFx(e,{k:'ctl',v:-1,until:'battle',cond:()=>!vb.destroyed&&!vb.reserve&&G.unitGap(vb,e)<=3&&g.enemiesInCombat(vb).includes(e)});}};addV();g.on('startTurn',addV);
  // Battle Damaged — Passive: "While this unit has 10 or more damage points, the Attacks characteristic of its Magmadroth's Maw, Claws and Horns is 4."
  g.addFx(vb,{k:'atk',set:4,comp:true,until:'battle',cond:cx=>!!cx.w&&/Magmadroth's Maw/.test(cx.w.n)&&vb.dmg>=10});}
 // Awaken the Runes — Your Hero Phase, Declare: "Pick a visible friendly unit wholly within 12" of this unit to be the target, then make a chanting roll of D6." Effect: "On a 3+, subtract 1 from wound rolls for combat attacks that target that friendly unit until the start of your next turn."
 g.unitAbilities['Auric Runesmiter:Awaken the Runes']={phase:'hero',run(ag,u){const l=g.live(owner).filter(t=>vis(u,t)&&wh(t,u,12));if(!l.length)return;const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Awaken the Runes')[0]:l[0];if(g.chant(owner,u)>=3)g.addFx(t,{k:'wound_against',v:-1,until:'nextturn',cond:cx=>!cx.w||cx.w.k==='melee'});}};
 // Confounded Beast! — Any Combat Phase, Declare: "If this unit has a Kyndledroth, pick an enemy unit in combat with this unit to be the target." Effect: "Roll a dice. On a 3+, subtract 1 from hit rolls for the target's combat attacks for the rest of the turn."
 g.unitAbilities['Vulkyn Flameseekers:Confounded Beast!']={phase:'combat',who:'any',can:u=>g.hasRole(u,'Kyndledroth')&&g.enemiesInCombat(u).length>0,run(ag,u){const l=g.enemiesInCombat(u);const t=ag.pickTarget?ag.pickTarget(g,u,l,'Confounded Beast!'):l[0];if(g.rng.d6()>=3)g.addFx(t,{k:'hit',v:-1,until:'turn',cond:cx=>!cx.w||cx.w.k==='melee'});}};
 // Molten Rockbolts — Your Shooting Phase, Declare: "Pick an enemy unit that had any damage points allocated to it this turn by this unit's shooting attacks to be the target." Effect: "Roll a dice. On a 3+, subtract 1" from the target's Move characteristic until the start of your next turn."
 g.on('shot',(gg,{unit,target})=>{if(unit.name==='Auric Hearthguard'&&unit.owner===owner){unit._rb=unit._rb||{};unit._rb[target.id]={t:tk(),dm:target.dmg,n:target.models.length};}});
 g.on('afterShoot',(gg,{unit,target,dealt})=>{if(unit.name==='Auric Hearthguard'&&unit.owner===owner&&unit._rb&&unit._rb[target.id]&&dealt>0)unit._rb[target.id].hit=true;});
 g.unitAbilities['Auric Hearthguard:Molten Rockbolts']={phase:'shooting',can:u=>!!u._rb&&Object.values(u._rb).some(x=>x.t===tk()&&x.hit),run(ag,u){const l=g.live(1-owner).filter(t=>u._rb&&u._rb[t.id]&&u._rb[t.id].t===tk()&&u._rb[t.id].hit);if(!l.length)return;const t=ag.pickTarget?ag.pickTarget(g,u,l,'Molten Rockbolts'):l[0];if(g.rng.d6()>=3)g.addFx(t,{k:'move',v:-1,until:'nextturn'});}};
};
