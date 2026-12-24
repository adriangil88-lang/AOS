'use strict';
// Despacho de habilidades manuales (manual/NN.js) al bucle de turno.
// g.abilities[owner] = [{name,phase,who:'own'|'any'|'enemy',oncePerBattle,oncePerBattleArmy,oncePerTurn,oncePerTurnArmy,oncePerPhase,can(),run(ag)}]
// g.unitAbilities['<unidad>:<habilidad>'] = {phase,who,oncePerBattle,oncePerBattleArmy,run(ag,u)}
// Las decisiones opcionales pasan por ag.decide(g,nombre,ctx) (autoaprendizaje); sin agente que decida se usa la habilidad.
const {Game}=require('./game.js');const P=Game.prototype;
const tk=g=>g.round*10+g.turn;
// g.unitAbilities: registro de habilidades de unidad POR PROPIETARIO. Antes era un diccionario por «Unidad:Habilidad»: si dos ejércitos compartían nombre de unidad y habilidad (mismo ejército
// en espejo, o bandas hermanas como 17/18), la segunda instalación pisaba a la primera y la unidad del otro jugador ejecutaba el código con el `owner` equivocado (o una unidad rival sin manual
// usaba la habilidad ajena). Ahora cada registro recuerda el asiento que lo instaló (g._curOwner) y el despachador sólo lo aplica a las unidades de ese asiento.
function mkUA(g){const store=[];const find=k=>store.find(x=>x.key===k);
 return new Proxy({},{
  get(_,k){if(k==='__store')return store;const e=typeof k==='string'?find(k):null;return e&&e.ua;},
  set(_,k,v){const o=g._curOwner;if(v&&typeof v==='object')v._own=o;const i=store.findIndex(x=>x.key===k&&x.own===o);if(i>=0)store[i]={key:k,ua:v,own:o};else store.push({key:k,ua:v,own:o});return true;},
  ownKeys(){return [...new Set(store.map(x=>x.key))];},
  getOwnPropertyDescriptor(_,k){const e=typeof k==='string'?find(k):null;return e?{value:e.ua,enumerable:true,configurable:true,writable:true}:undefined;},
  has(_,k){return typeof k==='string'&&!!find(k);}});}
Object.defineProperty(Game.prototype,'unitAbilities',{get(){return this._uaP||(this._uaP=mkUA(this));},set(v){/* los manuales hacen g.unitAbilities=g.unitAbilities||{}: se conserva el registro */},configurable:true});
function withDefaults(ag){const x=Object.create(ag);if(!ag.pickUnits)x.pickUnits=(g,o,l,n)=>l.slice(0,Math.max(1,n));if(!ag.pickTarget)x.pickTarget=(g,u,l)=>l[0];return x;}
P.abilityLog=function(){return this._ab=this._ab||{battle:{},turn:{},phase:{}};};
// Core 24.0 / FAQ 24.0: una unidad colocada en el campo fuera de la fase de despliegue no puede usar habilidades Move en la fase de movimiento de ese mismo turno.
// Se detecta cualquier recolocación hecha por una habilidad que no sea un movimiento normal (translate/carga/pile-in marcan _mvT) y también la llegada desde reserva o la reposición de una unidad destruida.
P.trackSetup=function(fn){
 const t=this._tick=(this._tick||0)+1,snap=new Map(),pos=u=>(u.reserve||u.destroyed||!u.models.length)?null:this.centroid(u);
 for(const u of this.units)snap.set(u,pos(u));
 const r=fn();
 for(const u of this.units){const now=pos(u);if(!now)continue;const was=snap.has(u)?snap.get(u):null;if(was===null||Math.hypot(now.x-was.x,now.y-was.y)>1e-4&&u._mvT!==t)u.placedTurn=this.round*10+this.turn;}
 return r;};
P.useAbilities=function(phase,tag){
 const L=this.abilityLog(),order=[this.active,1-this.active];if(this.useCommands&&tag!=='post')this.useCommands({phase},{});if(this.cpUse&&tag!=='post')this.cpUse({phase},{});
 const phKey=this.round+'.'+this.turn+'.'+phase; // el límite por defecto es una vez por fase (antes y después de las cargas es la misma fase)
 for(const o of order){
  const ag=withDefaults(this.agents[o]);if(!this.abilities||!this.abilities[o])continue;
  // habilidades de ejército
  for(const a of this.abilities[o].slice()){
   if(a.phase!==phase)continue;
   if(a.who==='own'&&o!==this.active)continue;
   if(a.who==='enemy'&&o===this.active)continue;
   const kb=o+':'+a.name,kt=kb+':'+tk(this),kp=kb+':'+phKey+':'+(tag||'');
   if((a.oncePerBattle||a.oncePerBattleArmy)&&L.battle[kb])continue;
   if((a.oncePerTurn||a.oncePerTurnArmy)&&L.turn[kt])continue;
   if(L.phase[kb+':'+phKey])continue; // una vez por fase por defecto
   const kop=kb+':OP:'+this.round+'.'+this.turn+'.'+phase;if(a.oncePerPhase&&L.phase[kop])continue; // «Once Per Phase»: una sola vez en toda la fase (antes y después de las cargas cuentan como la misma fase)
   if(a.can&&!a.can())continue;
   if(!a.trait&&ag.decide&&!ag.decide(this,a.name,{phase,owner:o}))continue;
   const before=this.snapshotKey?this.snapshotKey():null;
   if(!this.human(o)||a.trait)this.note('auto',{owner:o,name:a.name,trait:!!a.trait,text:(this.human(o)?'Se aplica automáticamente: ':`La IA (J${o+1}) usa `)+a.name});
   this.trackSetup(()=>{this._abOwner=o;this._abName=a.name;try{return a.run(ag);}finally{this._abOwner=undefined;this._abName=undefined;}});
   L.phase[kop]=true;L.phase[kb+':'+phKey]=true;if(a.oncePerBattle||a.oncePerBattleArmy)L.battle[kb]=true;if(a.oncePerTurn||a.oncePerTurnArmy)L.turn[kt]=true;
   this.emit('abilityUsed',{owner:o,name:a.name,phase});this.say(`  ${'J'+(o+1)} usa ${a.name}`);
  }
  // habilidades de unidad
  for(const {key,ua,own} of this.unitAbilities.__store.slice()){
   if(ua.phase!==phase)continue;if(own!==undefined&&own!==o)continue;
   const i=key.indexOf(':'),un=key.slice(0,i);
   if(ua.who==='enemy'){if(o===this.active)continue;}else if(ua.who!=='any'&&o!==this.active)continue; // «Enemy X Phase» = solo en el turno del rival; «Any» = ambos; «Your» = solo propio
   for(const u of this.live(o).filter(x=>x.name===un&&!this.fx(x,'noAbilities',{}).has)){
    const ku=(u.id||u.name)+':'+key,kb=o+':'+key;
    if(L.phase[ku+':'+phKey])continue;
    const kuo=ku+':OP:'+this.round+'.'+this.turn+'.'+phase;if(ua.oncePerPhase&&L.phase[kuo])continue;
    if(ua.can&&!ua.can(u))continue;
    if((ua.oncePerBattle||ua.oncePerBattleArmy)&&L.battle[ua.oncePerBattleArmy?kb:ku])continue;
    if(ua.oncePerTurnArmy&&L.turn[kb+':'+tk(this)])continue; // «Once Per Turn (Army)»: una vez por turno en todo el ejército (antes no se aplicaba a habilidades de unidad)
    if(ua.oncePerTurn&&L.turn[ku+':'+tk(this)])continue;
    if(ag.decide&&!ag.decide(this,key.slice(i+1),{phase,owner:o,unit:u}))continue;
    if(!this.human(o))this.note('auto',{owner:o,name:key,text:`La IA (J${o+1}) usa ${key.slice(i+1)} con ${u.name}`});
    this.trackSetup(()=>{this._abOwner=o;this._abName=key.slice(i+1);try{return ua.run(ag,u);}finally{this._abOwner=undefined;this._abName=undefined;}});
    L.phase[kuo]=true;L.phase[ku+':'+phKey]=true;if(ua.oncePerTurnArmy)L.turn[kb+':'+tk(this)]=true;if(ua.oncePerTurn)L.turn[ku+':'+tk(this)]=true;if(ua.oncePerBattle)L.battle[ku]=true;if(ua.oncePerBattleArmy)L.battle[kb]=true;
    this.emit('abilityUsed',{owner:o,name:key,phase,unit:u});this.say(`  J${o+1} usa ${key}`);
   }
  }
 }
};
