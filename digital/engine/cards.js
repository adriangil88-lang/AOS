'use strict';const OD=require('./geom.js').objDist;
// Sistema de cartas de táctica de batalla (mazos Fire and Jade / Sand and Bone / City of Ash).
// Fase 1: mano (3 cartas), descarte/robo por ronda, y puntuación de tácticas al final del turno.
// Condiciones que dependen de reliquias, objetivos con nombre o terreno grande requieren g.relics / g.objNames / g.largeTerrain (si no existen, la táctica no se puede completar).
// Los commands (parte alternativa de cada carta) se implementan en fase 2 (commands.js).
const {Game}=require('./game.js');const G=require('./geom.js');const P=Game.prototype;
const cards=require('../cards.json');
const FILES={'Fire and Jade':'cartas_fire_and_jade.md','Sand and Bone':'cartas_sand_and_bone.md','City of Ash':'cartas_city_of_ash.md'};
P.deckList=function(name){const f=FILES[name];return cards.filter(c=>c.file===f&&/^(Battle|Sand and Bone|City of Ash)/.test(c.deck)).map(c=>c.name);};
const tk=g=>g.round*10+g.turn;
const OBJ_R=2;
const nearPt=(u,p,r)=>u.models.some(m=>Math.max(0,Math.hypot(m.x-p.x,m.y-p.y)-m.r)<=r);
// una reliquia es un elemento de terreno con huella rectangular (x0,x1,y0,y1): «within 3" of a relic» se mide al borde de esa huella, no a su centro
const nearRel=(u,r,d)=>r.x0===undefined?nearPt(u,r,d):u.models.some(m=>G.rectGapM(m,r)<=d);
// «a relic within enemy territory» (Core 9.1.2: within = alguna parte dentro del territorio)
const relWithin=(g,r,p)=>{const t=g.cfg.territory(p);if(r.x0===undefined)return t(r);for(let i=0;i<=8;i++)for(let k=0;k<=8;k++)if(t({x:r.x0+(r.x1-r.x0)*i/8,y:r.y0+(r.y1-r.y0)*k/8}))return true;return false;};
const contest=(g,u,o)=>u.models.some(m=>G.objGapM(o,m)<=0);
const whollyIn=(g,u,p)=>g.unitWithinTerr(u,p,true); // Core 9.1.2
const anyIn=(g,u,p)=>g.unitWithinTerr(u,p,false); // Core 9.1.2
// ---- seguimiento por turno ----
P.initCards=function(cfg){
 if(this._cardsInit)return;this._cardsInit=true;
 this.hand=[[],[]];this.deck=[[],[]];this.discard=[[],[]];this.aside=[[],[]];this.tt=null;
 const names=(cfg&&cfg.decks)||['Fire and Jade','Fire and Jade'];this.deckFiles=names.map(n=>FILES[n]);if(this.initCommands)this.initCommands();if(this.initCP)this.initCP();
 for(let p=0;p<2;p++){this.deck[p]=this.deckList(names[p]).slice();for(let i=this.deck[p].length-1;i>0;i--){const j=Math.floor(this.rng.next()*(i+1));[this.deck[p][i],this.deck[p][j]]=[this.deck[p][j],this.deck[p][i]];}}
 // API de cartas que usan los manuales (Predict the Future, Cheat Destiny, The Officar's Order, Infernal Gateway): antes no existía y esas habilidades no funcionaban nunca
 this._officar=[null,null];this._noCmd={};
 const kp=()=>this.round+'.'+this.turn+'.'+this.phase;this._cmdKey=kp;
 this.cards={
  discarded:p=>this.discard[p].length,
  // Cheat Destiny: en vez de descartar la carta usada, vuelve boca abajo al fondo del mazo
  toBottom:(p,card)=>{const i=this.discard[p].lastIndexOf(card);if(i<0)return;this.discard[p].splice(i,1);this.deck[p].push(card);this.say(`  J${p+1}: la carta ${card} vuelve al fondo del mazo (Cheat Destiny)`);},
  // Predict the Future: mira hasta n cartas de arriba del mazo y las devuelve, en el orden que quiera, arriba o abajo
  predict:(p,n,ag)=>{const top=this.deck[p].splice(0,Math.min(n,this.deck[p].length));if(!top.length)return;const rest=top.slice();let arriba=0,abajo=0;
   while(rest.length){let c=rest[0];if(rest.length>1&&ag.choose)c=ag.choose(this,'Predict the Future: ¿qué carta devuelves ahora? (la última que vuelva arriba quedará encima del mazo)',rest.slice(),{})||rest[0];rest.splice(rest.indexOf(c),1);
    const d=ag.choose?ag.choose(this,'Predict the Future: «'+c+'» vuelve a…',['Arriba del mazo','Abajo del mazo'],{}):'Arriba del mazo';
    if(d==='Abajo del mazo'){this.deck[p].push(c);abajo++;}else{this.deck[p].unshift(c);arriba++;}}
   this.say(`  J${p+1} mira ${top.length} carta(s) del mazo (Predict the Future): ${arriba} arriba, ${abajo} abajo`);},
  // The Officar's Order: al empezar la ronda aparta una carta de la mano; al usar su command no se descarta sino que vuelve a la mano (no puede usarse en esa misma fase)
  officar:p=>{if(!this.hand[p].length)return;const ag=this.agents[p];const l=this.hand[p].slice();const c=ag.choose?ag.choose(this,"The Officar's Order: aparta una carta de tu mano",l,{})||l[0]:l[0];const i=this.hand[p].indexOf(c);if(i<0)return;this.hand[p].splice(i,1);this.aside[p].push(c);this._officar[p]=c;this.say(`  J${p+1} aparta la carta ${c} (The Officar's Order)`);}};
 this.on('startTurn',()=>{this.tt={ctrl0:this.objectives.map(o=>o.ctrl),destroyed:[[],[]],fought:[[],[]],slainGen:[false,false],slainT:[0,0],atk:new Map(),killedNear:[[],[]]};});
 this.on('destroyed',(g,{unit,src})=>{if(!this.tt)return;this.tt.destroyed[unit.owner].push(unit);if(unit.general)this.tt.slainGen[unit.owner]=true;if(src&&src.owner!==unit.owner&&this.relics)this.tt.killedNear[src.owner].push({src,rel:this.relics.some(r=>nearRel(src,r,3))});});
 this.on('fought',(g,{unit})=>{if(this.tt)this.tt.fought[unit.owner].push(unit);});
 this.on('modelSlain',(g,{unit,model})=>{if(!this.tt||!model)return;const pt={x:model.x,y:model.y};if(this.cfg.territory(0)(pt))this.tt.slainT[0]++;else this.tt.slainT[1]++;});
 this.on('attackDeclared',(g,{att,tgt,mode})=>{if(!this.tt||mode!=='melee')return;const k=att;const s=this.tt.atk.get(k)||new Set();s.add(tgt);this.tt.atk.set(k,s);});
 this.on('startRound',()=>this.drawCards(),-1);
};
P.drawCards=function(){
 for(let p=0;p<2;p++){
  const nd=this.round>1&&this.noDraw&&this.noDraw[p]; // Seizing the Initiative: no roba, pero el descarte previo sigue permitido
  if(this.round>1){const ag=this.agents[p];const dis=ag.discardCards?ag.discardCards(this,p,this.hand[p].slice()):[];for(const c of dis){const i=this.hand[p].indexOf(c);if(i>=0){this.hand[p].splice(i,1);this.discard[p].push(c);}}}
  while(!nd&&this.hand[p].length<3&&this.deck[p].length)this.hand[p].push(this.deck[p].shift());
  // Fell Ritualist (39): «Each time you draw battle tactic cards, if your general is on the battlefield, you can choose to draw 1 additional battle tactic card, then put 1 of your battle tactic cards in your hand back at the bottom of your battle tactic deck.»
  if(!nd&&this.fellRitualist&&this.fellRitualist[p]&&this.deck[p].length&&this.live(p).some(u=>u.general)){const ag=this.agents[p];if(!ag.decide||ag.decide(this,'Fell Ritualist',{hand:this.hand[p].slice()})){this.hand[p].push(this.deck[p].shift());const back=ag.choose?ag.choose(this,'Fell Ritualist: devolver al fondo del mazo',this.hand[p].slice(),{}):this.hand[p][this.hand[p].length-1];const i=this.hand[p].indexOf(back);const c=this.hand[p].splice(i>=0?i:this.hand[p].length-1,1)[0];this.deck[p].push(c);this.say(`  J${p+1} (Fell Ritualist) roba 1 carta extra y devuelve una al fondo del mazo`);}}
 }
};
// ---- condiciones de táctica (al final del turno del jugador p) ----
const whollyObj=(g,o,p)=>{const t=g.cfg.territory(p);if(o.x===undefined||!t({x:o.x,y:o.y}))return false;for(const q of require('./geom.js').objOutline(o))if(!t(q))return false;return true;}; // objetivo (círculo de 2") wholly within territorio
const T={
 'WAR OF ATTRITION':(g,p)=>g.tt.destroyed[1-p].length>0&&g.tt.destroyed[1-p].length>g.tt.destroyed[p].length,
 'RAID':(g,p)=>g.live(p).some(u=>whollyIn(g,u,1-p)&&!g.inCombat(u)),
 'TAKE THE FLANKS':(g,p)=>{const us=g.live(p);return us.some(u=>u.models.some(m=>m.x-G.ext(m)[0]<=3))&&us.some(u=>u.models.some(m=>g.W-m.x-G.ext(m)[0]<=3));},
 'TAKE WITHOUT WARNING':(g,p)=>g.objectives.some((o,i)=>o.ctrl===p&&g.tt.ctrl0[i]===1-p&&![...g.live(0),...g.live(1)].filter(u=>contest(g,u,o)).some(u=>g.tt.fought[u.owner].includes(u))),
 'HOLD GROUND':(g,p)=>{const L=g.largeTerrain&&g.largeTerrain(p);if(!L)return g.terrain&&g.terrain.some(t=>t.large&&g.cfg.territory(p)({x:(t.x0+t.x1)/2,y:(t.y0+t.y1)/2}))?(()=>{const t=g.terrain.find(t=>t.large&&g.cfg.territory(p)({x:(t.x0+t.x1)/2,y:(t.y0+t.y1)/2}));const sc=[0,0];for(const u of g.live()){if(u.models.some(m=>{return G.rectGapM(m,t)<=3;}))sc[u.owner]+=g.ctlOf(u);}return sc[p]>sc[1-p];})():false;return false;},
 'CUT OFF THE HEAD':(g,p)=>g.tt.slainGen[1-p]||(g.enemyGeneralDead&&g.enemyGeneralDead[p]&&g.tt.destroyed[1-p].length>0),
 'RAZE':(g,p)=>g.live(p).some(u=>anyIn(g,u,1-p)&&u.models.some(m=>m.y-G.ext(m)[1]<=3||g.H-m.y-G.ext(m)[1]<=3)&&u.models.some(m=>g.cfg.territory(1-p)({x:m.x,y:m.y})&&(m.y-G.ext(m)[1]<=3||g.H-m.y-G.ext(m)[1]<=3))),
 'ATTACK ON TWO FRONTS':(g,p)=>g.objectives.filter((o,i)=>o.ctrl===p&&g.tt.ctrl0[i]===1-p).length>=2,
 'DO NOT WAVER':(g,p)=>g.tt.fought[p].length>0&&g.tt.destroyed[p].length===0,
 'DIG TWO GRAVES':(g,p)=>g.tt.slainT[p]>0&&g.tt.slainT[1-p]>0,
 'MORBID CONSECRATION':(g,p)=>g.objectives.some(o=>o.ctrl===p&&!whollyObj(g,o,p)&&!(g.objNames&&/Dais of Blood|Dais of the Necropolis/.test(g.objNames(o)||''))),
 'DESOLATE LANDSCAPES':(g,p)=>g.tt.fought[p].some(u=>!u.destroyed&&!g.objectives.some(o=>contest(g,u,o))),
 'THE GRIP OF DEATH':(g,p)=>g.objectives.filter(o=>o.ctrl===p&&!whollyObj(g,o,p)).length>=2,
 'PITILESS MURDER':(g,p)=>{const by=new Map();for(const [u,s] of g.tt.atk)if(u.owner===p&&s.size===1){const t=[...s][0];by.set(t,(by.get(t)||0)+1);}return [...by.values()].some(n=>n>=2);}, // un mismo enemigo objetivo de TODOS los ataques de 2+ unidades distintas
 'HOLD THE CENTRE':(g,p)=>g.live(p).filter(u=>nearPt(u,{x:g.W/2,y:g.H/2},3)).length>=2,
 'COMB THE AREA':(g,p)=>!!g.relics&&g.live(p).length>0&&g.live(p).every(u=>g.relics.some(r=>nearRel(u,r,3))),
 'TAKE WHAT\'S THEIRS':(g,p)=>!!g.relics&&g.relics.some(r=>g.relicCtrl&&g.relicCtrl(r)===p&&relWithin(g,r,1-p)),
 'MATERIAL GAINS':(g,p)=>!!g.relics&&g.relicCount&&g.relicCount(p)>g.relicCount(1-p),
 'PROTECT THE LOOT':(g,p)=>(g.tt.killedNear[p]||[]).some(k=>k.rel),
};
// objetivos con nombre: THE IGNAX DAIS, THE BEHEMAT DAIS, THE DRACOTHION DAIS, THE DAIS OF BLOOD, THE DAIS OF THE NECROPOLIS, DAIS OF THE COMET, DAIS OF THE HAMMER
const NAMED={'THE IGNAX DAIS':'Ignax','THE BEHEMAT DAIS':'Behemat','THE DRACOTHION DAIS':'Dracothion','THE DAIS OF BLOOD':'Dais of Blood','THE DAIS OF THE NECROPOLIS':'Dais of the Necropolis','DAIS OF THE COMET':'Twin-Tailed Comet','DAIS OF THE HAMMER':'Ghal Maraz'};
P.tacticMet=function(name,p){
 if(NAMED[name]){const o=this.objectives.find(o=>this.objNames&&(this.objNames(o)||'')===NAMED[name]);return !!o&&o.ctrl===p;}
 const f=T[name];return f?!!f(this,p):false;
};
P.scoreTactics=function(p){
 if(!this.hand||!this.tt)return 0;let s=0;const ag=this.agents[p];
 for(const c of this.hand[p].slice()){
  if(!this.tacticMet(c,p))continue;
  if(ag.decide&&!ag.decide(this,'Completar táctica '+c,{card:c}))continue;
  this.hand[p].splice(this.hand[p].indexOf(c),1);const oa=this.oath&&this.oath[p];if(oa&&oa.card===c&&oa.turn===this.round*10+this.turn){oa.fulfilled=true;this.aside[p].push(c);this.say(`  J${p+1} cumple su juramento (${c}): la carta queda aparte y aún puede usar su command`);}else this.discard[p].push(c); // Oaths of Darkness (39): un juramento cumplido se aparta en vez de descartarse
  s++;this.say(`  J${p+1} completa la táctica ${c} (+1 VP)`);this.emit('tacticScored',{player:p,card:c});this.tacticsScored[p]++;
 }
 return s;};
