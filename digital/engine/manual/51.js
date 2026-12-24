'use strict';
// 51 Seraphon — Claws of Tepok (PDF oficial Warhammer Community). Cada bloque cita el texto exacto (auditoría).
const G=require('../geom.js');
module.exports=function install(g,owner){ if(!g._replay)(g._installs=g._installs||{})[owner]=install;
 const A=g.abilities=g.abilities||[[],[]];g.unitAbilities=g.unitAbilities||{};g.markers=g.markers||[];
 const pick=()=>g.regimentPick&&g.regimentPick[owner],enh=()=>g.enhPick&&g.enhPick[owner];
 const gen=()=>g.live(owner).find(u=>u.general),tk=()=>g.round*10+g.turn;
 const mine=()=>g.units.filter(u=>u.owner===owner);
 const wh=(u,c,r)=>u.models.every(m=>c.models.some(mm=>G.gap(m,mm)<=r));
 const vis=(a,b)=>g.visible(a,b);
 const melee=cx=>!cx.w||cx.w.k==='melee';
 const TR=0.79; // radio del marcador Blot Toad: el PDF no indica tamaño (peana de 40 mm); declarado como límite en el oráculo
 const toads=()=>g.markers.filter(k=>k.owner===owner&&k.toad);
 const gapTo=(u,k)=>Math.min(...u.models.map(m=>G.ptGap(m,k.x,k.y)))-k.r;
 const nearToad=(u,r)=>toads().some(k=>gapTo(u,k)<=r+1e-9);
 const freeSpot=(k,x,y)=>{const c={x,y,r:k.r};if(x<k.r||y<k.r||x>g.W-k.r||y>g.H-k.r)return false;for(const o of g.units){if(o.destroyed||o.reserve)continue;for(const m of o.models)if(G.overlap(m,c))return false;}
  for(const o of g.markers)if(o!==k&&G.overlap(o,c))return false;for(const T of (g.terrain||[]))if(x>T.x0-k.r&&x<T.x1+k.r&&y>T.y0-k.r&&y<T.y1+k.r)return false;return true;};
 const unitsAny=()=>g.live();
 // Dispersed Formations — Passive: "Friendly Terradon Riders and Ripperdactyl Riders units have a coherency range of 2"."
 const coh=()=>{for(const u of mine().filter(x=>x.name==='Terradon Riders'||x.name==='Ripperdactyl Riders'))u.coh=2;};coh();g.on('startTurn',coh);g.on('reinforced',coh);
 // Blot Toad — Once Per Battle (Army), Deployment Phase, Effect: "Place a friendly Blot Toad marker anywhere wholly within friendly territory. Then, place a friendly Blot Toad marker anywhere within enemy territory more than 6" from all enemy units. Models (friendly and enemy) can move through Blot Toad markers but cannot end a move on them, and they cannot be moved other than by using the 'Harmless Hopping' ability. Blot Toad markers cannot be placed on models or terrain."
 g.on('startRound',(gg,{round})=>{if(round!==1||toads().length)return;const ag=g.agents[owner];const foes=g.live(1-owner);
  for(const kind of ['own','enemy']){const k={x:0,y:0,r:TR,owner,toad:true};let ok=false;
   for(let i=0;i<4000&&!ok;i++){const p=ag.deployPoint?ag.deployPoint(g,{r:TR,n0:1,shape:null,name:'Blot Toad'},i):{x:1+g.rng.next()*(g.W-2),y:1+g.rng.next()*(g.H-2)};k.x=p.x;k.y=p.y;if(!freeSpot(k,k.x,k.y))continue;
    if(kind==='own'){if(!g.whollyWithin(owner,k))continue;}else{if(!g.cfg.territory(1-owner)({x:k.x,y:k.y}))continue;if(foes.some(e=>Math.min(...e.models.map(m=>G.ptGap(m,k.x,k.y)))-k.r<=6))continue;}ok=true;}
   if(ok){g.markers.push(k);if(g.human(owner)||g.human(1-owner))g.note('auto',{owner,name:'Blot Toad',text:`Blot Toad ${kind==='own'?'en territorio propio':'en territorio enemigo'}`});}}});
 // Harmless Hopping — Once Per Turn (Army), Any Hero Phase, Declare: "Pick a friendly Blot Toad marker to be the target." Effect: "Pick a point on the battlefield within D6" of the target. Remove the target from the battlefield and place it so that its base is touching that point."
 // Toad Bait — Once Per Battle (Army), Reaction: "You declared the 'Harmless Hopping' ability." Effect: "You can pick a point on the battlefield within 6" of the target instead of D6"."
 let tbUsed=false;
 A[owner].push({name:'Harmless Hopping',phase:'hero',who:'any',oncePerTurnArmy:true,can:()=>toads().length>0,run(ag){const l=toads();const k=ag.pickTarget?ag.pickTarget(g,gen()||g.live(owner)[0],l,'Harmless Hopping'):l[0];
  let d=g.rng.d6();if(pick()==='Toad Bait'&&!tbUsed&&(!ag.decide||ag.decide(g,'Toad Bait',{d}))){tbUsed=true;d=6;}
  const okPt=(x,y)=>{const old={x:k.x,y:k.y};k.x=-99;k.y=-99;const ok=freeSpot(k,x,y);k.x=old.x;k.y=old.y;return ok;};
  let best=null;
  if(ag.human&&ag.hopPoint){for(let t=0;t<8&&!best;t++){const a=ag.hopPoint(g,k,d,t);if(a&&Math.hypot(a.x-k.x,a.y-k.y)<=d+1e-9&&okPt(a.x,a.y))best={x:a.x,y:a.y,r:k.r};}} // el jugador elige el punto (Toad Bait / salto); si no da uno válido, cae al mejor candidato
  if(!best){const cands=[];for(let i=0;i<500;i++){const a=g.rng.next()*Math.PI*2,r=g.rng.next()*d;const x=k.x+Math.cos(a)*r,y=k.y+Math.sin(a)*r;if(!okPt(x,y))continue;
   const pt={x,y,r:k.r};let s=0;for(const e of g.live(1-owner)){const gp=Math.min(...e.models.map(m=>G.ptGap(m,x,y)))-k.r;if(gp<=1)s+=3;else s-=gp*0.02;}for(const u of mine()){if(u.name==='Ripperdactyl Riders'&&Math.min(...u.models.map(m=>G.ptGap(m,x,y)))-k.r<=3)s+=1;}
   cands.push({pt,s});}
   cands.sort((a,b)=>b.s-a.s);const top=cands.slice(0,6);if(top.length)best=top[ag.pickPoint&&top.length>1?ag.pickPoint(g,top.map(c=>c.pt),'Harmless Hopping'):0].pt;}
  if(best){k.x=best.x;k.y=best.y;}}});
 // Toad Stink — Passive: "Subtract 3 from the control scores of enemy units while they are within 1" of a friendly Blot Toad marker."
 if(pick()==='Toad Stink'){const addS=()=>{for(const e of g.units.filter(x=>x.owner!==owner)){if(e._ts)continue;e._ts=true;g.addFx(e,{k:'ctl',v:-3,until:'battle',cond:()=>nearToad(e,1)});}};addS();g.on('startTurn',addS);}
 // Shield of Tepok — Passive: "If the unmodified hit roll for a shooting attack that targets a friendly unit wholly within 6" of your general is 1-4, the attack fails and the attack sequence ends."
 if(enh()==='Shield of Tepok')for(const u of mine())g.addFx(u,{k:'hitFailMax',v:4,until:'battle',cond:()=>{const x=gen();return !!x&&wh(u,x,6);}});
 // Swift Prognostication — Once Per Battle, Deployment Phase, Effect: "Each friendly Infantry unit can use the 'Normal Move' ability as if it were your movement phase."
 if(enh()==='Swift Prognostication')g.on('startRound',(gg,{round})=>{if(round!==1)return;const ag=g.agents[owner];for(const u of g.live(owner).filter(x=>x.kw.includes('INFANTRY'))){const a=ag.moveOrder?ag.moveOrder(g,u):{kind:'normal',dest:g.centroid(u)};g.doMove(u,'normal',a.dest);}});
 // Wrath of Xapati — Your Hero Phase, Declare: "Pick a visible friendly unit wholly within 12" of your general to be the target, then make a chanting roll of 2D6." Effect: "On a 4+, for the rest of the turn, add 1 to the Damage characteristic of the target's melee weapons while it is within 6" of any damaged enemy units."
 if(enh()==='Wrath of Xapati')A[owner].push({name:'Wrath of Xapati',phase:'hero',who:'own',can:()=>!!gen()&&g.live(owner).some(u=>vis(gen(),u)&&wh(u,gen(),12)),run(ag){const x=gen();const l=g.live(owner).filter(u=>vis(x,u)&&wh(u,x,12));const t=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Wrath of Xapati')[0]:l[0];
  const b={v:0};g.emit('chantBonus',{owner,unit:x,bonus:b});const r=g.roll(owner,'chant',2)+b.v;if(r>=4)g.addFx(t,{k:'dmg',v:1,until:'turn',cond:cx=>melee(cx)&&g.live(1-owner).some(e=>e.dmg>0&&G.unitGap(t,e)<=6)});}});
 // Fury of the Flock — Any Combat Phase, Declare: "Pick a friendly Blot Toad marker within 3" of your general to be the target." Effect: "Remove the target from the battlefield. Set the Attacks characteristic of this unit's Astromancer's Staff to 2D6 for the rest of the turn."
 if(enh()==='Fury of the Flock')A[owner].push({name:'Fury of the Flock',phase:'combat',who:'any',can:()=>!!gen()&&fof().length>0,run(ag){const l=fof();const k=ag.pickTarget?ag.pickTarget(g,gen(),l,'Fury of the Flock'):l[0];g.markers.splice(g.markers.indexOf(k),1);g.addFx(gen(),{k:'atk',set:'2D6',until:'turn',cond:cx=>!!cx.w&&cx.w.n==="Astromancer's Staff"});}});
 function fof(){const x=gen();return x?toads().filter(k=>gapTo(x,k)<=3):[];}
 // Marked For Doom — Your Hero Phase, Declare: "Pick up to 3 visible enemy units within 12" of this unit to be the targets, then make a chanting roll of D6." Effect: "On a 3+, roll 3 dice for each target. Add 1 to each roll if the target is within 3" of any friendly Blot Toad markers. For each 4+, inflict 1 mortal damage on the target."
 g.unitAbilities['Skink Starseer:Marked For Doom']={phase:'hero',can:u=>g.live(1-owner).some(e=>vis(u,e)&&G.unitGap(u,e)<=12),run(ag,u){const l=g.live(1-owner).filter(e=>vis(u,e)&&G.unitGap(u,e)<=12);const ts=ag.pickUnits?ag.pickUnits(g,owner,l,Math.min(3,l.length),'Marked For Doom'):l.slice(0,3);if(g.chant(owner,u)<3)return;
  for(const t of ts.slice(0,3)){if(t.destroyed)continue;const bonus=nearToad(t,3)?1:0;let n=0;for(let i=0;i<3;i++)if(g.rng.d6()+bonus>=4)n++;if(n)g.mortal(t,n,u);}}};
 // Swooping Assault — End of Your Turn, Effect: "This unit can use the 'Retreat' ability as if it were your movement phase. No mortal damage is inflicted on this unit as part of that ability."
 g.unitAbilities['Terradon Riders:Swooping Assault']={phase:'end',who:'own',can:u=>g.inCombat(u),run(ag,u){const c=g.centroid(u),f=g.centroid(g.enemiesInCombat(u)[0]);g.addFx(u,{k:'noRetreatMortal',flag:true,until:'turn'});g.doMove(u,'retreat',ag.retreatDest?ag.retreatDest(g,u):{x:c.x+(c.x-f.x)*3,y:c.y+(c.y-f.y)*3});}};
 // Circling Flocks — Once Per Turn (Army), Any Hero Phase, Declare: "Pick a friendly Terradon Riders or Ripperdactyl Riders unit to be the target." Effect: "Return D3 slain models to the target unit. Then, remove the target from the battlefield and set it up again wholly within 6" of a battlefield edge and more than 6" from all enemy units."
 A[owner].push({name:'Circling Flocks',phase:'hero',who:'any',oncePerTurnArmy:true,can:()=>g.live(owner).some(u=>u.name==='Terradon Riders'||u.name==='Ripperdactyl Riders'),run(ag){const l=g.live(owner).filter(u=>u.name==='Terradon Riders'||u.name==='Ripperdactyl Riders');const u=ag.pickUnits?ag.pickUnits(g,owner,l,1,'Circling Flocks')[0]:l[0];g.returnModels(u,g.rng.d3());
  const foes=g.live(1-owner);const edge=m=>Math.max(...G.ext(m))+0;const near=m=>Math.min(m.x-G.ext(m)[0],m.y-G.ext(m)[1],g.W-m.x-G.ext(m)[0],g.H-m.y-G.ext(m)[1]);
  for(let i=0;i<2500;i++){const p=ag.deployPoint?ag.deployPoint(g,u,i):{x:g.rng.next()*g.W,y:g.rng.next()*g.H};const ms=G.formation(u.models.length,u.shape||u.r,p.x,p.y);const tmp={models:ms};
   if(!ms.every(m=>g.inBoard([m])&&near(m)+2*Math.max(...G.ext(m))<=6+1e-9))continue;if(!foes.every(e=>G.unitGap(tmp,e)>6)||g.overlapAny(u,ms))continue;
   u.models.forEach((m,k)=>{if(ms[k]){m.x=ms[k].x;m.y=ms[k].y;}});u.placedTurn=tk();return;}}});
 // Toad Rage — Passive: "Add 1 to the Rend and Attacks characteristics of this unit's Ripperdactyl's Jaws while it is within 3" of any friendly Blot Toad markers."
 for(const u of mine().filter(x=>x.name==='Ripperdactyl Riders')){const c=cx=>!!cx.w&&/Ripperdactyl's Jaws/.test(cx.w.n)&&nearToad(u,3);g.addFx(u,{k:'atk',v:1,comp:true,until:'battle',cond:c});g.addFx(u,{k:'rend',v:1,comp:true,until:'battle',cond:c});}
 // Peppered with Hallucinogens — Once Per Turn (Army), Any Combat Phase, Declare: "Pick a non-Monster enemy unit in combat with this unit to be the target." Effect: "For the rest of the turn, subtract 1 from hit rolls for the target's attacks while it is in combat with this unit."
 g.unitAbilities['Skinks:Peppered with Hallucinogens']={phase:'combat',who:'any',oncePerTurnArmy:true,can:u=>g.enemiesInCombat(u).some(e=>!e.kw.includes('MONSTER')),run(ag,u){const l=g.enemiesInCombat(u).filter(e=>!e.kw.includes('MONSTER'));const t=ag.pickTarget?ag.pickTarget(g,u,l,'Peppered with Hallucinogens'):l[0];g.addFx(t,{k:'hit',v:-1,until:'turn',cond:()=>!u.destroyed&&g.enemiesInCombat(u).includes(t)});}};
};
