'use strict';const OD=require('./geom.js').objDist;
// Twist cards (Spearhead): se roba 1 por ronda tras determinar el underdog; la regla se aplica esa ronda. Texto exacto en cards.json.
// Las twists que dependen de datos de mapa aún inexistentes (reliquias, objetos colocables, carreteras, terreno grande) se marcan como 'sinDatos' y no tienen efecto.
const {Game}=require('./game.js');const G=require('./geom.js');const P=Game.prototype;
const cards=require('../cards.json');
const tk=g=>g.round*10+g.turn;
const DECKS={'Aqshy':/^Twist Aqshy/,'Ghyran':/^Twist Ghyran/,'Ossia':/^Ossia/,'Dolorum':/^Dolorum/,'Shattered Crossroads':/^Shattered/,'Ashen Bastion':/^Ashen/};
const OBJ_R=2;
// objetivo (su contorno completo) wholly within el territorio de p
const whollyIn=(g,o,p)=>{const t=g.cfg.territory(p);for(const q of (o.w?G.objOutline(o):G.objOutline(o)))if(!t(q))return false;return t({x:o.x,y:o.y});};
const contest=(u,o)=>u.models.some(m=>OD(o,m.x,m.y)-m.r<=0);
const rollOff=g=>{let a,b;do{a=g.rng.d6();b=g.rng.d6();}while(a===b);return a>b?0:1;};
// quién decide: underdog, o ganador de tirada enfrentada si no hay
const decider=g=>g.underdogP>=0?g.underdogP:rollOff(g);
const pickOne=(g,p,name,list)=>{if(!list.length)return null;const ag=g.agents[p];const r=ag.choose?ag.choose(g,name,list,{}):null;return r&&list.includes(r)?r:list[Math.floor(g.rng.next()*list.length)];};
const myUnit=(g,p,n)=>{const l=g.live(p);if(!l.length)return null;const ag=g.agents[p];return ag.pickUnits?ag.pickUnits(g,p,l,1,n)[0]:pickOne(g,p,n,l);};
const foeUnit=(g,p,n)=>{const l=g.live(1-p);if(!l.length)return null;const ag=g.agents[p];return ag.pickUnits?ag.pickUnits(g,p,l,1,n)[0]:pickOne(g,p,n,l);};
const tkk=g=>g.round*10+g.turn;
const objs=g=>g.objectives.filter(o=>!o.temp);
const heal=(g,u,n)=>{if(!g.fx(u,'noHeal',{}).has)u.dmg=Math.max(0,u.dmg-n);};
// Control de terrain feature (Core 32.3 + FAQ abril 2026): se disputa dentro del combat range (3"), cada unidad usa su control score; mayor total gana; empate = nadie; no persiste.
const nearTF0=(u,T)=>u.models.some(m=>{const dx=Math.max(T.x0-m.x,0,m.x-T.x1),dy=Math.max(T.y0-m.y,0,m.y-T.y1);return Math.hypot(dx,dy)-m.r<=3;});
const tfCtl=(g,T)=>g.tfCtl(T); // cada unidad disputa solo 1 terrain feature (Core 32.3): la más cercana dentro de 3"

const TW={
 'RING OF FIRE':{start(g){const p=decider(g);const o=pickOne(g,p,'Ring of Fire',objs(g));o.lockRound=g.round;g.tw.ring=o;g.updateControl();},after(g){const o=g.tw&&g.tw.ring;if(!o)return;/* «inflict D3 mortal damage on each unit that has any models on it (roll for each unit)» — it = ese objetivo */for(const u of g.live().filter(u=>contest(u,o))){g.mortal(u,g.rng.d3(),null);}}},
 'LET THE BLOOD FLOW':{start(g){if(g.underdogP>=0){const u=myUnit(g,g.underdogP,'Let the Blood Flow');if(u)g.addFx(u,{k:'hit',v:1,until:'round',cond:(c)=>c.w&&c.w.k==='melee'});}},score:(g,p)=>g.tt.destroyed[1-p].length},
 'BLOODMARKED':{start(g){g.tw.m=[null,null];if(g.underdogP>=0){g.tw.m=[myUnit(g,0,'Bloodmarked')&&null,null];for(const p of [0,1])g.tw.m[p]=pickOne(g,g.underdogP,'Bloodmarked',g.live(p))||null;}else{for(const p of [g.active,1-g.active])g.tw.m[1-p]=pickOne(g,p,'Bloodmarked',g.live(1-p))||null;}},endRound(g){for(const p of [0,1]){const m=g.tw.m&&g.tw.m[1-p];if(m&&m.destroyed){g.vp[p]++;g.say(`  Twist: J${p+1} +1 VP (bloodmarked destruida)`);}}}},
 'RECLAIM AQSHY':{start(g){const os=objs(g);g.tw.o=[];if(g.underdogP>=0){const a=pickOne(g,g.underdogP,'Reclaim',os);g.tw.o=[a,pickOne(g,g.underdogP,'Reclaim',os.filter(x=>x!==a))];}else{for(const p of [g.active,1-g.active])g.tw.o.push(pickOne(g,p,'Reclaim',os.filter(x=>!g.tw.o.includes(x))));}},score:(g,p)=>(g.tw.o||[]).filter(o=>o&&o.ctrl===p).length},
 'MOUNT THE ATTACK':{start(g){if(g.underdogP>=0){const u=myUnit(g,g.underdogP,'Mount the Attack');if(u)g.addFx(u,{k:'dmg',v:1,until:'round',cond:(c)=>c.w&&c.w.k==='melee'&&u.chargedTurn===tk(g)});}},score:(g,p)=>g.objectives.filter((o,i)=>o.ctrl===p&&g.tt.ctrl0[i]===1-p).length},
 'WREATHED IN SMOKE':{start(g){g.tw.o=pickOne(g,decider(g),'Wreathed in Smoke',objs(g));g.tw.smoke=true;}},
 'ALARIELLE\'S BLESSING':{start(g){const p=decider(g);const e=pickOne(g,p,'Alarielle',['Shield of Thorns','Rain of Jade']);if(e==='Shield of Thorns'){const u=myUnit(g,p,'Shield of Thorns');if(u){if(g.wardOf(u))g.addFx(u,{k:'wardRoll',v:1,until:'round'});else g.addFx(u,{k:'ward',v:6,until:'round'});}}else{const used=[];for(let i=0;i<3;i++){const l=g.live(p).filter(x=>!used.includes(x));if(!l.length)break;const u=pickOne(g,p,'Rain of Jade',l);used.push(u);heal(g,u,g.rng.d3());}}}},
 'GRASPING VINES':{start(g){const p=decider(g);const u=foeUnit(g,p,'Grasping Vines');if(u){g.addFx(u,{k:'move',v:()=>-Math.floor(u.mv/2),until:'round'});g.addFx(u,{k:'chargeDice',v:-1,until:'round'});}}},
 'THE GRANDFATHER\'S BLESSING':{start(g){const p=decider(g);const e=pickOne(g,p,'Grandfather',['Nurgle\'s Rot','Eroding Miasma']);const u=foeUnit(g,p,'Grandfather');if(!u)return;if(e==='Nurgle\'s Rot')g.addFx(u,{k:'save',v:-1,until:'round'});else g.addFx(u,{k:'noWard',flag:true,until:'round'});}},
 'LIFESPRING':{start(g){g.tw.o=pickOne(g,decider(g),'Lifespring',objs(g));},score:(g,p)=>g.tw.o&&g.tw.o.ctrl===p?1:0,after(g){for(const u of g.live())if(g.tw.o&&contest(u,g.tw.o))heal(g,u,1);}},
 'RECLAIM GHYRAN':null,
 'WILL OF THE NECROPOLIS':{start(g){const p=decider(g);const e=pickOne(g,p,'Will',['Adaptable Defence','Broken Will']);if(e==='Adaptable Defence'){const u=myUnit(g,p,'Adaptable Defence');if(u)g.addFx(u,{k:'ignoreSaveMods',flag:true,until:'round'});}else{const u=foeUnit(g,p,'Broken Will');if(u)g.addFx(u,{k:'ctlMax',set:1,until:'round'});}}},
 'CO-ORDINATED BOMBARDMENT':{start(g){const p=decider(g);const o=pickOne(g,p,'Bombardment',objs(g));if(!o)return;for(const u of g.units)if(u.owner===1-p)g.addFx(u,{k:'hit',v:-1,until:'round',cond:()=>contest(u,o)});}},
 'UNCOMPROMISING INVASION':{start(g){if(g.underdogP>=0){const u=myUnit(g,g.underdogP,'Uncompromising');if(u)g.addFx(u,{k:'ctl',v:g.rng.d6(),until:'round'});}},score:(g,p)=>objs(g).filter(o=>o.ctrl===p&&!whollyIn(g,o,p)&&!g.live(1-p).some(u=>contest(u,o))).length},
 'INVINCIBLE REDOUBTS':{start(g){const p=decider(g);const e=pickOne(g,p,'Redoubts',['Precision Strike','Dissent in the Ranks']);if(e==='Precision Strike'){const u=myUnit(g,p,'Precision Strike');if(u)g.addFx(u,{k:'sfirst',flag:true,until:'round',cond:()=>u.models.every(m=>g.cfg.territory(p)({x:m.x,y:m.y}))});}else{const u=foeUnit(g,p,'Dissent');if(u)g.addFx(u,{k:'slast',flag:true,until:'round',cond:()=>u.models.every(m=>g.cfg.territory(1-p)({x:m.x,y:m.y}))});}}},
 'DISCIPLINED CONQUEST':{start(g){const os=objs(g);g.tw.o=[];if(g.underdogP>=0){const a=pickOne(g,g.underdogP,'Disciplined',os);g.tw.o=[a,pickOne(g,g.underdogP,'Disciplined',os.filter(x=>x!==a))];}else{for(const p of [g.active,1-g.active])g.tw.o.push(pickOne(g,p,'Disciplined',os.filter(x=>!g.tw.o.includes(x))));}},score:(g,p)=>g.tw.o&&g.tw.o.length===2&&g.tw.o.every(o=>o&&o.ctrl===p)?2:0},
 'SECURED SUPPLY LINES':{start(g){const ts=g.terrain||[];g.tw.t=[];if(ts.length<2)return;if(g.underdogP>=0){const a=pickOne(g,g.underdogP,'Supply Lines',ts);g.tw.t=[a,pickOne(g,g.underdogP,'Supply Lines',ts.filter(x=>x!==a))];const u=myUnit(g,g.underdogP,'Supply Lines');if(u)g.addFx(u,{k:'ward',v:5,until:'round',cond:()=>g.tw.t.some(T=>T&&g.tfPick(u)===T)});}else{for(const p of [g.active,1-g.active])g.tw.t.push(pickOne(g,p,'Supply Lines',ts.filter(x=>!g.tw.t.includes(x))));}},score:(g,p)=>g.tw.t&&g.tw.t.length===2&&g.tw.t.every(T=>T&&tfCtl(g,T)===p)?1:0},
 'EQUIVALENT ESCALADES':{start(g){g.placeRelic(decider(g),'Barrel of Emberstone');},score:(g,p)=>{const T=(g.terrain||[]).find(t=>t.large&&t.owner===1-p);return T&&tfCtl(g,T)===p?1:0;}},
 'BANISH YOUR FEARS':{start(g){if(g.underdogP>=0){const u=myUnit(g,g.underdogP,'Banish');if(u)g.addFx(u,{k:'rend',v:1,until:'round',cond:(c)=>c.w&&c.w.k==='melee'&&c.tgt&&c.tgt.chargedTurn===tk(g)});}},score:(g,p)=>g.objectives.filter((o,i)=>o.ctrl===p&&g.tt.ctrl0[i]===1-p).length},
 'SURVIVOR\'S GRIEF':{start(g){const p=decider(g);const u=myUnit(g,p,'Survivor\'s Grief');if(u){g.addFx(u,{k:'runThenCharge',flag:true,until:'round'});g.addFx(u,{k:'retreatThenCharge',flag:true,until:'round'});}},score:(g,p)=>g.units.filter(u=>u.owner===p&&!u.isReplacement&&(u.destroyed||u.replaced)).length},
 'SAVAGE MOURNING':{score:(g,p)=>{let s=g.live(p).filter(u=>g.inCombat(u)).length;if(g.underdogP===p&&g.units.filter(u=>u.owner===p&&u.destroyed).length>g.units.filter(u=>u.owner===1-p&&u.destroyed).length)s++;return s;}},
 'OVERPOWERING GRIEF':{start(g){const o=pickOne(g,decider(g),'Overpowering',objs(g));o.lockRound=g.round;g.updateControl();}},
 'ADRENALINE RUSH':{start(g){const order=g.underdogP>=0?[g.underdogP,1-g.underdogP]:[g.active,1-g.active];for(const p of order){const ag=g.agents[p];for(let i=0;i<2;i++){const l=g.live(p).filter(u=>!g.inCombat(u)&&!u._adr);if(!l.length)break;const u=ag.pickUnits?ag.pickUnits(g,p,l,1,'Adrenaline Rush')[0]:l[0];u._adr=true;const dest=ag.moveDest?ag.moveDest(g,u,3):g.centroid(u);g.translate(u,dest,3,p===g.underdogP?'other':'noCombat');}}for(const u of g.units)u._adr=false;}},
 'ASSASSINATE':{start(g){g.tw.m=[null,null];g.placeRelic(decider(g),'Inconspicuous Manhole');for(const p of [g.active,1-g.active])g.tw.m[p]=pickOne(g,p,'Assassinate',g.live(1-p))||null;},endRound(g){for(const p of [0,1]){const m=g.tw.m&&g.tw.m[p];if(m&&m.destroyed){g.vp[p]++;g.say(`  Twist: J${p+1} +1 VP (objetivo eliminado)`);}}}},
 'AGGRESSIVE VALUATION':{start(g){g.tw.m=[null,null];for(const p of [g.active,1-g.active]){let u=pickOne(g,p,'Guarded loot',g.live(p));g.tw.m[p]=u;if(g.underdogP===1-p&&(!g.agents[1-p].decide||g.agents[1-p].decide(g,'Forzar al rival a elegir otra unidad (tirada 3+)',{}))&&g.rng.d6()>=3){const l=g.live(p).filter(x=>x!==u);if(l.length)g.tw.m[p]=pickOne(g,p,'Guarded loot',l);}}},endRound(g){for(const p of [0,1]){const m=g.tw.m&&g.tw.m[1-p];if(m&&m.destroyed){g.vp[p]++;g.say(`  Twist: J${p+1} +1 VP (botín destruido)`);}}}},
 'GOT YOUR BACK':{start(g){g.placeRelic(decider(g),'Crate of Aqua Ghyranis');for(const u of g.units)g.addFx(u,{k:'save',v:1,until:'round',cond:()=>g.live(u.owner).some(o=>o!==u&&G.unitGap(u,o)<=3)});}},
 'A TIMELY EXIT':{start(g){if(g.underdogP>=0){g.tw.edge=pickOne(g,g.underdogP,'Timely Exit',['N','S','E','W',null]);}},score:(g,p)=>{let n=0;for(const e of ['N','S','E','W']){if(g.tw.edge===e)continue;const near=u=>u.models.some(m=>e==='N'?m.y-m.r<=3:e==='S'?g.H-m.y-m.r<=3:e==='W'?m.x-m.r<=3:g.W-m.x-m.r<=3);if(!g.live(1-p).some(near))n++;}return n;}},
 'STAGING POSTS':{start(g){g.tw.o=[];const os=objs(g);for(const p of [g.active,1-g.active]){let o=pickOne(g,p,'Staging Posts',os.filter(x=>!g.tw.o.includes(x)));if(g.underdogP===1-p&&(!g.agents[1-p].decide||g.agents[1-p].decide(g,'Forzar al rival a elegir otro objetivo (tirada 3+)',{}))&&g.rng.d6()>=3){const l=os.filter(x=>!g.tw.o.includes(x)&&x!==o);if(l.length)o=pickOne(g,p,'Staging Posts',l);}g.tw.o.push(o);}},score:(g,p)=>(g.tw.o||[]).filter(o=>o&&o.ctrl===p).length},
 'TAKE THE LAND':{start(g){if(g.underdogP>=0){const p=g.underdogP;for(const u of g.units)if(u.owner===p)g.addFx(u,{k:'wound',v:1,until:'round',cond:c=>{const t=c.tgt&&g.tfPick(c.tgt);return !!t&&!!t.large;}});}},score:(g,p)=>{const T=(g.terrain||[]).find(t=>t.large&&t.owner===1-p);if(!T)return 0;const sc=g.tfScore(T);return sc[p]>sc[1-p]?1:0;}},
 'DARKENED SKIES':{start(g){const p=decider(g);const o=pickOne(g,p,'Darkened Skies',objs(g));o.phantom={p,round:g.round};g.updateControl();}},
 'HAUNTED LOCUS':{start(g){g.placeIcon(decider(g));}},
 'CRUX POINT':{start(g){g.placeRelic(decider(g),'Ulguan Steel Caltrops');},score:(g,p)=>{const o=objs(g).find(x=>x.name==='Junction');return o&&o.ctrl===p?1:0;}},
 'STOCKPILING DRIVE':{start(g){g.placeRelic(decider(g),'Battered Barricade');const me=g.tw;g.on('startTurn',()=>{if(g.tw!==me)return;me.c0=new Map((g.relics||[]).map(r=>[r,g.relicCtrl(r)]));});},score:(g,p)=>(g.relics||[]).filter(r=>g.relicCtrl(r)===p&&(!g.tw.c0||g.tw.c0.get(r)!==p)).length},
 'CURSED TREASURE':{start(g){for(const p of [g.active,1-g.active]){const l=g.live(1-p).filter(u=>(g.relics||[]).some(r=>g.tfWithin(u,r,3)));const u=pickOne(g,p,'Cursed Treasure',l);if(u)g.addFx(u,{k:'ctlMax',set:1,until:'round'});}g.placeRelic(decider(g),'Ulguan Steel Caltrops');}},
 "WE'LL HAVE THAT!":{start(g){if(g.underdogP>=0){const u=myUnit(g,g.underdogP,'Assault force');if(u)g.addFx(u,{k:'charge',v:2,until:'round'});}},score:(g,p)=>(g.relics||[]).some(r=>r.startRelic&&r.startOwner===1-p&&g.relicCtrl(r)===p)?1:0},
 'RAPID MANOEUVRES':{start(g){for(const u of g.units)g.addFx(u,{k:'roadCharge',flag:true,until:'round',cond:()=>g.onRoads(u)});if(g.underdogP>=0){const u=myUnit(g,g.underdogP,'Rapid Manoeuvres');if(u)g.addFx(u,{k:'rend',v:1,until:'round',cond:c=>c.w&&c.w.k==='melee'&&c.tgt&&c.tgt.chargedTurn===tkk(g)});}}},
};
TW['RECLAIM GHYRAN']=TW['RECLAIM AQSHY'];
// sin datos de mapa (reliquias, objetos, carreteras): TAKE THE LAND, DARKENED SKIES, HAUNTED LOCUS, CRUX POINT, STOCKPILING DRIVE, RAPID MANOEUVRES, CURSED TREASURE, WE'LL HAVE THAT!
P.initTwists=function(cfg){
 this.initRelics(cfg);
 const name=(cfg&&cfg.twist)||'Aqshy';const re=DECKS[name];this.twistDeck=cards.filter(c=>re.test(c.deck)).map(c=>c.name);
 for(let i=this.twistDeck.length-1;i>0;i--){const j=Math.floor(this.rng.next()*(i+1));[this.twistDeck[i],this.twistDeck[j]]=[this.twistDeck[j],this.twistDeck[i]];}
 this.tw=null;
 this.on('startRound',()=>{if(!this.twistDeck.length)return;const n=this.twistDeck.shift();const t=TW[n]||TW[n.replace(/\s*\(.*$/,'').trim()];this.tw={name:n,round:this.round,def:t};this.say(`  TWIST: ${n}${t?'':' (sin datos de mapa: sin efecto)'}`);this.emit('twistDrawn',{name:n});if(t&&t.start)t.start(this);},-2);
 this.on('endRound',()=>{if(this.tw&&this.tw.def&&this.tw.def.endRound)this.tw.def.endRound(this);});
 this.on('attackDeclared',(g,{att,tgt})=>{const t=this.tw;if(t&&t.smoke&&t.o&&contest(tgt,t.o))this.addFx(att,{k:'hitOnly6',flag:true,until:'phase',cond:(c)=>c.tgt===tgt});});
};
P.twistScore=function(p){const t=this.tw;if(!t||!t.def||!t.def.score)return 0;const s=t.def.score(this,p);if(s)this.say(`  Twist ${t.name}: +${s} VP`);return s;};
P.twistAfter=function(p){const t=this.tw;if(t&&t.def&&t.def.after)t.def.after(this,p);};
Game.TW=TW;
