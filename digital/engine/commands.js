'use strict';
// Commands de las cartas de battle tactic (parte alternativa de cada carta). Texto exacto en cards.json.
// Ventanas: {phase,side:'own'|'enemy'|'any'} | {end:true} (End of Any Turn) | {react:'attack'|'shoot'|'charge'|'retreat'}
const {Game}=require('./game.js');const G=require('./geom.js');const P=Game.prototype;
const cards=require('../cards.json');
const tk=g=>g.round*10+g.turn;
// mapa deck → carta → nombre de command
const MAP={};for(const c of cards){if(!/^(Battle|Sand and Bone|City of Ash)/.test(c.deck))continue;const m=c.text.match(/Command \(([^)]*)\)\s*([A-Z][A-Z' \-]+?)(?=:|\s\[|\s\(|$)/);const dk=c.file;(MAP[dk]=MAP[dk]||{})[c.name]=m?m[2].trim():null;}
const FILES={'Fire and Jade':'cartas_fire_and_jade.md','Sand and Bone':'cartas_sand_and_bone.md','City of Ash':'cartas_city_of_ash.md'};
const pickU=(g,p,l,n)=>{const ag=g.agents[p];return ag.pickUnits?ag.pickUnits(g,p,l,1,n)[0]:l[0];};
const tgtE=(g,p,u,l,n)=>{const ag=g.agents[p];return ag.pickTarget?ag.pickTarget(g,u,l,n):l[0];};
const vis=(g,a,b)=>!g.visible||g.visible(a,b);
const heal=(g,u,n)=>{if(!g.fx(u,'noHeal',{}).has)u.dmg=Math.max(0,u.dmg-n);};
const farFromEnemy=(g,u,ms,d,p)=>{const t={models:ms};return g.live(1-p).every(e=>G.unitGap(t,e)>d)&&ms.every(m=>g.inBoard([m]));};
function resetUnit(g,p,u,n){const ag=g.agents[p];const nm=n||u.models.length;for(let i=0;i<3000;i++){const pt=ag.deployPoint?ag.deployPoint(g,u,i):{x:g.rng.next()*g.W,y:g.rng.next()*g.H};const ms=G.formation(nm,u.shape||u.r,pt.x,pt.y);if(farFromEnemy(g,u,ms,6,p)&&!g.overlapAny(u,ms)){u.models=ms;return true;}}return false;}
function replacement(g,p,mode){ // FINAL BREATH / LAST-DITCH EFFORT
 const l=g.units.filter(u=>u.owner===p&&u.destroyed&&!u.replaced);if(!l.length)return false;const u=pickU(g,p,l,'Final Breath');
 const ag=g.agents[p];let n=Math.max(1,Math.floor(4/u.hp)),dmg=0;if(u.hp>4){n=1;dmg=u.hp-4;}
 n=Math.min(n,u.n0);for(let i=0;i<3000;i++){const pt=ag.deployPoint?ag.deployPoint(g,u,i):{x:g.rng.next()*g.W,y:g.rng.next()*g.H};const ms=G.formation(n,u.shape||u.r,pt.x,pt.y);if(farFromEnemy(g,u,ms,6,p)&&!g.overlapAny(u,ms)){u.models=ms;u.destroyed=false;u.dmg=dmg;u.replaced=true;if(!g.units.includes(u))g.units.push(u);return true;}}return false;}
const own=(g,p)=>g.live(p);
// «a terrain feature within friendly territory»: alguna parte del elemento dentro del territorio (no «wholly»)
const monTF=(g,p)=>(g.terrain||[]).filter(T=>{const t=g.cfg.territory(p);for(let i=0;i<=4;i++)for(let k=0;k<=4;k++)if(t({x:T.x0+(T.x1-T.x0)*i/4,y:T.y0+(T.y1-T.y0)*k/4}))return true;return false;});
const pickRelic=(g,p,l,n)=>{const ag=g.agents[p];const r=ag.choose?ag.choose(g,n,l,{}):null;return r&&l.includes(r)?r:l[Math.floor(g.rng.next()*l.length)];};
const CMD={
 // ---- Fire and Jade ----
 'STAND GUARD':{w:{phase:'hero',side:'enemy'},can:(g,p)=>own(g,p).length>0,run(g,p){const u=pickU(g,p,own(g,p),'Stand Guard');g.addFx(u,{k:'sfirst',flag:true,until:'turn'});}},
 'STEEL DEFENCE':{w:{react:'attack'},can:(g,p,c)=>c.tgt.owner===p,run(g,p,ag,c){g.addFx(c.tgt,{k:'rend_against',v:-99,until:'phase'});}},
 'REDEPLOY':{w:{phase:'movement',side:'enemy'},can:(g,p)=>own(g,p).some(u=>!g.inCombat(u)),run(g,p,ag){const u=pickU(g,p,own(g,p).filter(x=>!g.inCombat(x)),'Redeploy');const d=g.rng.d6();const dest=ag.moveDest?ag.moveDest(g,u,d):g.centroid(u);g.translate(u,dest,d,'noCombat');}},
 'FIGHT TO THE LAST':{w:{react:'attack'},can:(g,p,c)=>c.tgt.owner===p,run(g,p,ag,c){g.addFx(c.tgt,{k:'ward',v:5,until:'phase'});}},
 'RISE TO THE CHALLENGE':{w:{phase:'combat',side:'any'},can:(g,p)=>own(g,p).some(u=>u.kw.includes('HERO')&&u.dmg>0),run(g,p){const u=pickU(g,p,own(g,p).filter(x=>x.kw.includes('HERO')&&x.dmg>0),'Rise to the Challenge');heal(g,u,g.rng.d6());}},
 'COUNTER-CHARGE':{w:{phase:'charge',side:'enemy'},can:(g,p)=>own(g,p).some(u=>!g.inCombat(u)&&g.live(1-p).length),run(g,p,ag){const u=pickU(g,p,own(g,p).filter(x=>!g.inCombat(x)),'Counter-charge');const t=ag.chargeTarget?ag.chargeTarget(g,u,g.live(1-p)):null;if(t)g.doCharge(u,t);}},
 'FORWARD TO VICTORY':{w:{react:'charge'},can:(g,p,c)=>c.unit.owner===p,run(g,p,ag,c){g.addFx(c.unit,{k:'rerollCharge',flag:true,once:true,until:'turn'});}},
 'SCROLL OF ARCANE BOLT':{w:{phase:'hero',side:'any'},can:(g,p)=>own(g,p).some(h=>h.kw.includes('HERO')&&g.live(1-p).some(e=>vis(g,h,e)&&G.unitGap(h,e)<=12)),run(g,p){const hs=own(g,p).filter(h=>h.kw.includes('HERO')&&g.live(1-p).some(e=>vis(g,h,e)&&G.unitGap(h,e)<=12));const h=pickU(g,p,hs,'Scroll of Arcane Bolt');const es=g.live(1-p).filter(e=>vis(g,h,e)&&G.unitGap(h,e)<=12);const t=tgtE(g,p,h,es,'Scroll of Arcane Bolt');if(g.rng.d6()>=2)g.mortal(t,g.rng.d3(),h);}},
 'GO TO GROUND':{w:{react:'shoot'},can:(g,p,c)=>c.tgt.owner===p,run(g,p,ag,c){const t=c.tgt;g.addFx(c.att,{k:'hitOnly6',flag:true,until:'phase',cond:(cx)=>cx.tgt===t});g.addFx(t,{k:'slast',flag:true,until:'turn'});}},
 'INSPIRING PRESENCE':{w:{phase:'hero',side:'any'},can:(g,p)=>own(g,p).some(u=>u.kw.includes('HERO')),run(g,p){const h=pickU(g,p,own(g,p).filter(u=>u.kw.includes('HERO')),'Inspiring Presence');const r=g.rng.d6();g.addFx(h,{k:'ctl',v:r,until:'turn'});}},
 'CALL REINFORCEMENTS':{w:{phase:'movement',side:'any'},can:(g,p)=>g.units.some(u=>u.owner===p&&u.destroyed&&!u.replaced&&(u.kw.includes('INFANTRY')||u.kw.includes('CAVALRY'))&&u.n0>=5),run(g,p,ag){const l=g.units.filter(u=>u.owner===p&&u.destroyed&&!u.replaced&&(u.kw.includes('INFANTRY')||u.kw.includes('CAVALRY'))&&u.n0>=5);const u=pickU(g,p,l,'Call Reinforcements');const n=Math.min(u.n0,g.rng.d3());for(let i=0;i<3000;i++){const pt=ag.deployPoint?ag.deployPoint(g,u,i):{x:g.rng.next()*g.W,y:g.rng.next()*g.H};const ms=G.formation(n,u.shape||u.r,pt.x,pt.y);if(farFromEnemy(g,u,ms,6,p)&&!g.overlapAny(u,ms)){u.models=ms;u.destroyed=false;u.dmg=0;u.replaced=true;if(!g.units.includes(u))g.units.push(u);return;}}}},
 'FALL BACK AND RALLY':{w:{react:'retreat'},can:(g,p,c)=>c.unit.owner===p,run(g,p,ag,c){const u=c.unit;g.addFx(u,{k:'noRetreatMortal',flag:true,until:'turn'});u._rally=true;}},
 // ---- Sand and Bone ----
 'SPEED OF DEATH':{w:{end:true},can:(g,p)=>own(g,p).some(u=>g.inCombat(u)),run(g,p){const u=pickU(g,p,own(g,p).filter(x=>g.inCombat(x)),'Speed of Death');resetUnit(g,p,u);}},
 'FRANTIC SCRAMBLE':{w:{phase:'combat',side:'any'},can:(g,p)=>own(g,p).some(u=>g.inCombat(u)),run(g,p,ag){const u=pickU(g,p,own(g,p).filter(x=>g.inCombat(x)),'Frantic Scramble');const dest=ag.moveDest?ag.moveDest(g,u,3):g.centroid(u);g.translate(u,dest,3,'other');}},
 'TERRIFYING ASSAULT':{w:{phase:'charge',side:'any'},can:(g,p)=>own(g,p).some(u=>g.inCombat(u)),run(g,p){const u=pickU(g,p,own(g,p).filter(x=>g.inCombat(x)),'Terrifying Assault');const t=tgtE(g,p,u,g.enemiesInCombat(u),'Terrifying Assault');g.addFx(t,{k:'ctl',v:-g.rng.d6(),until:'turn'});}},
 'UNLEASH BLOODLUST':{w:{phase:'combat',side:'enemy'},can:(g,p)=>own(g,p).length>0,run(g,p){const u=pickU(g,p,own(g,p),'Unleash Bloodlust');g.addFx(u,{k:'atk',v:1,until:'turn',cond:(c)=>c.w&&c.w.k==='melee'});g.addFx(u,{k:'ctlMax',set:1,until:'round'});}},
 'GRIND THEM TO DUST':{w:{phase:'combat',side:'any'},can:(g,p)=>own(g,p).some(u=>g.canFight(u)),run(g,p){const u=pickU(g,p,own(g,p).filter(x=>g.canFight(x)),'Grind Them to Dust');g.addFx(u,{k:'twoFights',flag:true,until:'phase'});let done=false;g.on('afterFight',(gg,e)=>{if(done||e.unit!==u)return;done=true;g.mortal(u,g.rng.d3(),null);g.addFx(u,{k:'slast',flag:true,until:'turn'});});}},
 'FINAL BREATH':{w:{phase:'hero',side:'own'},can:(g,p)=>g.units.some(u=>u.owner===p&&u.destroyed&&!u.replaced),run(g,p){replacement(g,p);}},
 'AURA OF ENDING':{w:{phase:'hero',side:'own'},can:(g,p)=>own(g,p).some(h=>h.kw.includes('HERO')&&g.objectives.some(o=>g.touchObj&&g.touchObj(h,o))),run(g,p){const h=pickU(g,p,own(g,p).filter(x=>x.kw.includes('HERO')&&g.objectives.some(o=>g.touchObj(x,o))),'Aura of Ending');const o=g.objectives.find(o=>g.touchObj(h,o));for(const e of g.live(1-p).filter(e=>g.touchObj(e,o)))if(g.rng.d6()>=4)g.mortal(e,2,h);}},
 'TRANSLUCENT FLESH':{w:{react:'attack'},can:(g,p,c)=>c.tgt.owner===p,run(g,p,ag,c){g.addFx(c.tgt,{k:'failLow',flag:true,until:'phase'});}},
 'DETERMINED EFFORT':{w:{phase:'charge',side:'any'},can:(g,p)=>own(g,p).some(u=>!g.inCombat(u)),run(g,p){const u=pickU(g,p,own(g,p).filter(x=>!g.inCombat(x)),'Determined Effort');g.addFx(u,{k:'charge',v:()=>g.rng.d3(),until:'turn'});}},
 'MONUMENT OF LIVING BONE':{w:{phase:'hero',side:'any'},can:(g,p)=>monTF(g,p).length>0,run(g,p){const l=monTF(g,p);const ag=g.agents[p];let T=ag&&ag.choose?ag.choose(g,'Monument of Living Bone: elige el elemento de terreno',l,{}):null;if(!T||!l.includes(T))T=l[0];
  // «the target is also treated as an objective for the rest of the turn» (errata abril 2026): el objetivo ES la huella del elemento de terreno
  const o={x:(T.x0+T.x1)/2,y:(T.y0+T.y1)/2,w:T.x1-T.x0,h:T.y1-T.y0,rot:0,ctrl:null,id:g.objectives.length,temp:true};g.objectives.push(o);g._tempObj=(g._tempObj||[]).concat([{o,t:tk(g)}]);}},
 'RE-FORM THE LINE':{w:{phase:'movement',side:'enemy'},can:(g,p)=>own(g,p).length>0,run(g,p,ag){const u=pickU(g,p,own(g,p),'Re-form the Line');if(g.inCombat(u)){const dest=ag.retreatDest?ag.retreatDest(g,u):g.centroid(u);g.doMove(u,'retreat',dest);}else if(u.dmg===0){let k=0;for(let i=0;i<u.n0-u.models.length;i++)if(g.rng.d6()>=5)k++;g.returnModels(u,k);}else{let k=0;for(let i=0;i<u.dmg;i++)if(g.rng.d6()>=5)k++;heal(g,u,k);}}},
 // ---- City of Ash ----
 'GO DOWN FIGHTING':{w:{phase:'hero',side:'any'},can:(g,p)=>own(g,p).length>0,run(g,p){const u=pickU(g,p,own(g,p),'Go Down Fighting');const t0=tk(g);const pend=new Map();
  // «each time you make an unmodified save roll of 5+ for a combat attack that targets this unit, inflict 1 mortal damage on the attacking unit after the FIGHT ability has been resolved»
  g.on('saveRoll',(gg,e)=>{if(e.unit!==u||e.roll<5||!e.att||e.mode!=='melee'||tk(g)!==t0)return;pend.set(e.att,(pend.get(e.att)||0)+1);});
  g.on('afterFight',(gg,e)=>{if(tk(g)!==t0)return;const n=pend.get(e.unit);if(!n)return;pend.delete(e.unit);if(!e.unit.destroyed)g.mortal(e.unit,n,u);});}},
 'PREPARED RIPOSTE':{w:{phase:'movement',side:'enemy'},can:(g,p)=>own(g,p).length>0,run(g,p){const u=pickU(g,p,own(g,p),'Prepared Riposte');g.addFx(u,{k:'sfirst',flag:true,until:'turn',cond:()=>g.enemiesInCombat(u).some(e=>e.chargedTurn===tk(g))});}},
 'SLIP AWAY':{w:{phase:'combat',side:'any'},can:(g,p)=>own(g,p).some(u=>g.inCombat(u)),run(g,p,ag){const u=pickU(g,p,own(g,p).filter(x=>g.inCombat(x)),'Slip Away');const dest=ag.moveDest?ag.moveDest(g,u,5):g.centroid(u);g.translate(u,dest,5,'retreat');}},
 'LAST-DITCH EFFORT':{w:{phase:'hero',side:'own'},can:(g,p)=>g.units.some(u=>u.owner===p&&u.destroyed&&!u.replaced),run(g,p){replacement(g,p);}},
 // ---- City of Ash: reliquias (textos exactos de las cartas) ----
 'RIGGED EXPLOSIONS':{w:{end:true},can:(g)=>(g.relics||[]).length>0,run(g,p,ag){const r=pickRelic(g,p,g.relics,'Rigged Explosions');for(const u of g.live().filter(u=>g.tfWithin(u,r,3)))g.mortal(u,g.rng.d3(),null);}},
 'MOTIVATED BY GREED':{w:{phase:'hero',side:'any'},can:(g,p)=>(g.relics||[]).length>0&&own(g,p).some(u=>g.relics.some(r=>g.tfWithin(u,r,6))),run(g,p){const u=pickU(g,p,own(g,p).filter(x=>g.relics.some(r=>g.tfWithin(x,r,6))),'Motivated by Greed');g.addFx(u,{k:'ctl',v:g.rng.d6(),until:'nextturn'});}},
 'COVETOUS FRENZY':{w:{phase:'combat',side:'any'},can:(g)=>(g.relics||[]).length>0,run(g,p){const r=pickRelic(g,p,g.relics,'Covetous Frenzy');for(const u of own(g,p))g.addFx(u,{k:'hit',v:1,until:'turn',cond:()=>g.tfWithin(u,r,3)});}},
 'RACE FOR THE LOOT':{w:{phase:'charge',side:'any'},can:(g)=>(g.relics||[]).length>0,run(g,p){const r=pickRelic(g,p,g.relics,'Race for the Loot');g.raceLoot={p,r,k:tk(g)};}},
 'FOOL\'S GOLD':{w:{end:true},can:(g)=>(g.relics||[]).length>0,run(g,p){const r=pickRelic(g,p,g.relics,"Fool's Gold");g.moveRelic(p,r);}},
};
CMD['COUNTER-CHARGE (igual F&J).']=CMD['COUNTER-CHARGE'];
const norm=n=>n&&n.replace(/\s*\(igual.*$/,'').trim();
P.commandOf=function(card,p){const nm=this.deckFiles&&this.deckFiles[p];const n=nm&&MAP[nm]&&MAP[nm][card];return norm(n);};
P.useCommands=function(win,ctx){
 if(!this.hand)return;
 for(const p of [this.active,1-this.active]){
  const ag=this.agents[p];
  for(const card of this.hand[p].concat(this.aside?this.aside[p]:[])){
   const cn=this.commandOf(card,p);const c=cn&&CMD[cn];if(!c)continue;const w=c.w;
   let ok=false;
   if(win.react)ok=w.react===win.react&&(!ctx||!ctx.att||ctx.att.owner!==p||w.react==='charge');
   else if(win.end)ok=!!w.end;
   else if(w.phase===win.phase)ok=win.stage==='end'?((w.side==='enemy'||w.side==='any')&&p!==this.active):((w.side==='own'||w.side==='any')&&p===this.active);
   if(!ok)continue;
   if(!this.hand[p].includes(card)&&!(this.aside&&this.aside[p].includes(card)))continue;
   if(this._noCmd&&this._noCmd[card]===this._cmdKey())continue; // The Officar's Order: no se puede usar el command de la carta en la misma fase en que volvió a la mano
   if(!c.can(this,p,ctx||{}))continue;
   const use=ag.decide?ag.decide(this,'Command '+cn,{card,ctx}):this.rng.next()<0.3;
   if(!use)continue;
   if(this._officar&&this._officar[p]===card&&this.aside[p].includes(card)){this.aside[p].splice(this.aside[p].indexOf(card),1);this.hand[p].push(card);this._noCmd[card]=this._cmdKey();this._officar[p]=null;}else{
   if(this.hand[p].includes(card))this.hand[p].splice(this.hand[p].indexOf(card),1);else this.aside[p].splice(this.aside[p].indexOf(card),1);this.discard[p].push(card);}
   if(!this.human(p))this.note('auto',{owner:p,name:cn,text:`La IA (J${p+1}) usa el command ${cn} (carta ${card})`});
   this.say(`  J${p+1} usa el command ${cn} (carta ${card})`);this.emit('commandUsed',{player:p,command:cn,card});
   this.trackSetup(()=>{this._abOwner=p;try{return c.run(this,p,ag,ctx||{});}finally{this._abOwner=undefined;}});
  }
 }
};
// ventanas
P.initCommands=function(){
 this.on('attackDeclared',(g,e)=>{if(!this.hand)return;this.useCommands({react:'attack'},e);if(e.mode!=='melee')this.useCommands({react:'shoot'},e);});
 this.on('beforeMove',(g,e)=>{if(!this.hand)return;if(e.kind==='charge')this.useCommands({react:'charge'},{unit:e.unit});if(e.kind==='retreat')this.useCommands({react:'retreat'},{unit:e.unit});});
 this.on('moved',(g,e)=>{const u=e.unit;if(e.kind==='retreat'&&u._rally){u._rally=false;let k=0;for(let i=0;i<u.n0-u.models.length;i++)if(this.rng.d6()>=5)k++;this.returnModels(u,k);}});
 this.on('endTurn',()=>{this.useCommands({end:true});});
};


// «contesting an objective»: algún modelo de la unidad dentro del rango del objetivo (misma medida que el control, Core 32.2)
P.touchObj=function(u,o){return u.models.some(m=>G.objGapM(o,m)<=0);};
Game.CMD=CMD;
