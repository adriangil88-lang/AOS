'use strict';
// MÓDULO OPCIONAL «Reglas avanzadas: Comandos» (Core Advanced Rules p.29-30 + GH 2026-27 CM 2026-27). Solo con cfg.cp=true (por defecto NO: Spearhead no usa las Advanced Rules).
// CM 1.1: al inicio de cada ronda, tras determinar el underdog, cada jugador gana 4 CP (+1 el underdog); al final de la ronda los CP no gastados se pierden.
// CM 1.2: una unidad solo puede usar 1 comando por fase; cada comando solo 1 vez por ejército y fase; hay que pagar su coste en CP.
const {Game}=require('./game.js');const G=require('./geom.js');const P=Game.prototype;
const tk=g=>g.round*10+g.turn;
const own=(g,p)=>g.live(p);
const pickU=(g,p,l,n)=>{const ag=g.agents[p];return ag.pickUnits?ag.pickUnits(g,p,l,1,n)[0]:l[0];};
const phKey=g=>g.round+'.'+g.turn+'.'+g.phase;
// ¿spell/prayer? (habilidad de unidad que lanza o canta): se detecta por el código registrado
const isSpell=ua=>/\b(cast|chant)\s*\(/.test(String(ua.run));
const CP={
 'RALLY':{cost:1,w:{phase:'hero',side:'any'},unit:g=>0,
  elig:(g,p)=>own(g,p).filter(u=>!g.inCombat(u)&&(u.dmg>0||u.models.length<u.n0)),
  run(g,p,ag,u){ // 6 tiradas de D6; cada 4+ = 1 punto de rally; Heal(1) por punto, o devolver un modelo gastando tantos puntos como el Health de la unidad
   let pts=0;const rec=[];for(let i=0;i<6;i++){const r=g.rng.d6();rec.push(r);if(r>=4)pts++;}
   g.say(`    Rally: ${rec.join(',')} → ${pts} puntos`);
   const hp=u.hp||1;
   while(pts>0){ // el jugador elige la combinación; la IA prioriza devolver modelos si puede, si no sanar
    const canRet=u.models.length<u.n0&&pts>=hp&&!g.fx(u,'noHeal',{}).has,canHeal=u.dmg>0&&!g.fx(u,'noHeal',{}).has;
    if(!canRet&&!canHeal)break;
    let ret=canRet;if(canRet&&canHeal&&ag.choose){const r=ag.choose(g,'Rally',['Devolver un modelo ('+hp+' puntos)','Sanar 1 (1 punto)'],{});ret=!r||/Devolver/.test(String(r));}
    if(ret){g.returnModels(u,1);pts-=hp;}else{g.heal(u,1);pts--;}}
  }},
 'REDEPLOY':{cost:1,w:{phase:'movement',side:'enemy'},elig:(g,p)=>own(g,p).filter(u=>!g.inCombat(u)),
  run(g,p,ag,u){const d=g.rng.d6();const dest=ag.moveDest?ag.moveDest(g,u,d):g.centroid(u);g.translate(u,dest,d,'noCombat');}}, // el movimiento no puede atravesar ni terminar en combat range enemigo
 'AT THE DOUBLE':{cost:1,w:{react:'run'},elig:(g,p,c)=>c.unit&&c.unit.owner===p?[c.unit]:[],run(g,p,ag,u){u._atd=true;}},
 'MAGICAL INTERVENTION':{cost:1,w:{phase:'hero',side:'enemy'},elig:(g,p)=>own(g,p).filter(u=>(u.kw.includes('WIZARD')||u.kw.includes('PRIEST'))&&Object.keys(g.unitAbilities||{}).some(k=>k.startsWith(u.name+':')&&g.unitAbilities[k].phase==='hero'&&isSpell(g.unitAbilities[k]))),
  run(g,p,ag,u){ // la unidad usa un Spell/Prayer como si fuera tu fase de héroes; resta 1 a la tirada de lanzar/cantar
   const L=g.abilityLog(),ks=Object.keys(g.unitAbilities).filter(k=>k.startsWith(u.name+':')&&g.unitAbilities[k].phase==='hero'&&isSpell(g.unitAbilities[k]));
   const cand=ks.filter(k=>!L.phase[(u.id||u.name)+':'+k+':'+g.round+'.'+g.turn+'.hero']&&!(g.unitAbilities[k].oncePerBattle&&L.battle[(u.id||u.name)+':'+k])&&!(g.unitAbilities[k].can&&!g.unitAbilities[k].can(u)));
   if(!cand.length)return false;
   const k=ag.choose&&cand.length>1?(ag.choose(g,'Magical Intervention',cand.map(x=>x.slice(x.indexOf(':')+1)),{})):null;
   const key=cand.find(x=>x.slice(x.indexOf(':')+1)===k)||cand[0],ua=g.unitAbilities[key];
   g.addFx(u,{k:'castPenalty',v:-1,until:'phase'});
   g._abOwner=p;try{g.trackSetup(()=>ua.run(ag,u));}finally{g._abOwner=undefined;}
   L.phase[(u.id||u.name)+':'+key+':'+g.round+'.'+g.turn+'.hero']=true;if(ua.oncePerBattle)L.battle[(u.id||u.name)+':'+key]=true;
  }},
 'COVERING FIRE':{cost:1,w:{phase:'shooting',side:'enemy'},
  elig:(g,p)=>own(g,p).filter(u=>u.ranTurn!==tk(g)&&!g.inCombat(u)&&g.shootTargets(u).length),
  run(g,p,ag,u){const ts=g.shootTargets(u);let best=null,bd=1e9;for(const e of g.live(1-p)){if(!ts.includes(e))continue;const d=G.unitGap(u,e);if(d<bd){bd=d;best=e;}}
   if(!best)return false;g.addFx(u,{k:'hit',v:-1,until:'phase'});g.doShoot(u,best);},hitPenalty:true}, // el objetivo es la unidad enemiga más cercana que pueda ser objetivo de disparos
 'COUNTER-CHARGE':{cost:2,w:{phase:'charge',side:'enemy'},elig:(g,p)=>own(g,p).filter(u=>!g.inCombat(u)&&g.live(1-p).length&&!g.chargeLocked(u)&&!g.fx(u,'noCharge',{}).has&&!g.fx(u,'noAbilities',{}).has),
  run(g,p,ag,u){const t=ag.chargeTarget?ag.chargeTarget(g,u,g.live(1-p)):null;if(t)g.doCharge(u,t);}},
 'FORWARD TO VICTORY':{cost:1,w:{react:'charge'},elig:(g,p,c)=>c.unit&&c.unit.owner===p?[c.unit]:[],run(g,p,ag,u){g.addFx(u,{k:'rerollCharge',flag:true,once:true,until:'turn'});}},
 'ALL-OUT ATTACK':{cost:1,w:{react:'attack'},elig:(g,p,c)=>c.att&&c.att.owner===p?[c.att]:[],run(g,p,ag,u){
   g.addFx(u,{k:'hit',v:1,comp:true,until:'turn',_cpOnce:true}); // +1 a impactar en los ataques de esa habilidad de ataque (también armas Companion)
   if(!u.fx.some(f=>f.tag==='cp_aoa'))g.addFx(u,{k:'save',v:-1,until:'turn',tag:'cp_aoa'}); // CM 2026-27: −1 a las salvaciones hasta el final del turno; no se acumula (FAQ: un efecto persistente no afecta dos veces)
  }},
 'ALL-OUT DEFENCE':{cost:1,w:{react:'attack'},elig:(g,p,c)=>c.tgt&&c.tgt.owner===p?[c.tgt]:[],run(g,p,ag,u){g.addFx(u,{k:'save',v:1,until:'turn',_cpOnce:true});}}, // +1 a las salvaciones de la unidad objetivo hasta que esa habilidad de ataque se resuelva
 'POWER THROUGH':{cost:1,w:{end:true},
  elig:(g,p)=>own(g,p).filter(u=>u.chargedTurn===tk(g)&&!g.fx(u,'noAbilities',{}).has&&g.enemiesInCombat(u).some(e=>(e.hp||1)<(u.hp||1))),
  run(g,p,ag,u){ // Declare: unidad que cargó este turno; objetivo = unidad enemiga en combate con ella con Health menor. Effect: D3 de daño mortal y luego mueve hasta su Move
   const ts=g.enemiesInCombat(u).filter(e=>(e.hp||1)<(u.hp||1));const t=ts.length>1&&ag.pickTarget?ag.pickTarget(g,u,ts,'Power Through'):ts[0];if(!t)return false;
   const incombat=g.enemiesInCombat(u).slice();g.mortal(t,g.rng.d3(),u);if(u.destroyed||!u.models.length)return;
   const mv=g.maxMove(u),dest=ag.moveDest?ag.moveDest(g,u,mv):g.centroid(u);u._ptEx=incombat; // puede atravesar y acabar en el combat range de las unidades que estaban en combate con ella al empezar; no en el de otras; no hace falta acabar en combate
   g.translate(u,dest,mv,'noCombatExcept');u._ptEx=null;}},
};
P.cpInfo=()=>Object.keys(CP).map(k=>({name:k,cost:CP[k].cost}));
P.cpUse=function(win,ctx){
 if(!this.cfg.cp||!this.cp)return;
 for(const p of [this.active,1-this.active]){
  const ag=this.agents[p];
  for(const name of Object.keys(CP)){
   const c=CP[name],w=c.w;let ok=false;
   if(win.react)ok=w.react===win.react||(w.react==='attack'&&win.react==='shoot'&&false);
   else if(win.end)ok=!!w.end;
   else if(w.phase===win.phase)ok=win.stage==='end'?((w.side==='enemy'||w.side==='any')&&p!==this.active):((w.side==='own'||w.side==='any')&&p===this.active); // Core 12.0: el activo usa sus habilidades de la fase y después el rival (las «Enemy…» y las «Any» del rival van al cierre de la fase)
   if(!ok)continue;
   if(this.cp[p]<c.cost)continue;
   const ph=phKey(this);if(this._cpArmy[p+':'+name+':'+ph])continue; // 1 vez por ejército y fase
   const l=c.elig(this,p,ctx||{}).filter(u=>!this._cpUnit[(u.id||u.name)+':'+ph]); // 1 comando por unidad y fase
   if(!l.length)continue;
   const use=ag.decide?ag.decide(this,'Command '+name+' ('+c.cost+' CP; tienes '+this.cp[p]+')',{command:name,cp:this.cp[p],ctx}):this.rng.next()<0.3;
   if(!use)continue;
   const u=l.length>1?pickU(this,p,l,name):l[0];
   this.cp[p]-=c.cost;this._cpArmy[p+':'+name+':'+ph]=true;this._cpUnit[(u.id||u.name)+':'+ph]=true;
   if(!this.human(p))this.note('auto',{owner:p,name,text:`La IA (J${p+1}) usa el comando ${name} (${c.cost} CP) con ${u.name}`});
   this.say(`  J${p+1} usa el comando ${name} (${c.cost} CP) con ${u.name}; le quedan ${this.cp[p]} CP`);this.emit('commandUsed',{player:p,command:name,cp:true});
   this.trackSetup(()=>{this._abOwner=p;try{return c.run(this,p,ag,u);}finally{this._abOwner=undefined;}});
  }
 }
};
P.initCP=function(){
 if(!this.cfg.cp)return;
 // los efectos «hasta que esa habilidad de ataque se resuelva» se retiran al terminar Shoot/Fight
 for(const fn of ['doShoot','doFight']){const o=Object.getPrototypeOf(this)[fn];this[fn]=function(){try{return o.apply(this,arguments);}finally{for(const x of this.units)if(x.fx&&x.fx.some(f=>f._cpOnce))x.fx=x.fx.filter(f=>!f._cpOnce);}};}this.cp=[0,0];this._cpArmy={};this._cpUnit={};
 this.on('startRound',()=>{const ud=this.underdogP;this.cp=[4+(ud===0?1:0),4+(ud===1?1:0)];this._cpArmy={};this._cpUnit={};this.say(`  CP: J1 ${this.cp[0]}, J2 ${this.cp[1]}`);});
 this.on('endRound',()=>{this.cp=[0,0];});
 for(const ev of ['castBonus','chantBonus'])this.on(ev,(g,e)=>{if(e.unit)e.bonus.v+=this.fx(e.unit,'castPenalty',{}).sum;}); // Magical Intervention: −1 a la tirada de lanzar/cantar
 this.on('attackDeclared',(g,e)=>{this.cpUse({react:'attack'},e);});
 this.on('endTurn',()=>{this.cpUse({end:true},{});});
 this.on('beforeMove',(g,e)=>{if(e.kind==='run')this.cpUse({react:'run'},{unit:e.unit});if(e.kind==='charge')this.cpUse({react:'charge'},{unit:e.unit});});
};
Game.CP=CP;
