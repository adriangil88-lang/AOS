'use strict';
// Motor Spearhead (AoS 4ª ed.) — núcleo. Reglas: Core p6-28 + Spearhead p43-59 + FAQ/errata abril 2026.
const {RNG}=require('./rng.js');const G=require('./geom.js');const LOS=require('./los.js');
const BASE={INFANTRY:0.63,CAVALRY:0.95,MONSTER:2.0,'WAR MACHINE':1.2,BEAST:0.9};   // radios de reserva SOLO para unidades de prueba sin peana en bases.json
const BASES=require('./bases.json');   // peanas REALES del mod (base.obj): semiejes bx (x local) y bz (z local = frente) en pulgadas; tools/mk_bases.py
const PHASES=['start','hero','movement','shooting','charge','combat','end'];
let UID=1;
function baseR(u){if(u.kw.includes('MONSTER'))return BASE.MONSTER;if(u.kw.includes('WAR MACHINE'))return BASE['WAR MACHINE'];if(u.kw.includes('CAVALRY'))return BASE.CAVALRY;if(u.kw.includes('BEAST'))return BASE.BEAST;return BASE.INFANTRY;}
function makeUnit(def,owner,opts={}){
 const u={id:UID++,owner,name:def.n,def,mv:parseMove(def.mv),hp:def.hp,sv:parseInt(def.sv)||7,ctl:def.ctl,ward:def.ward?parseInt(def.ward):null,
  kw:def.kw||[],weapons:(def.weapons||[]).map(w=>({...w})),abil:def.abil||[],general:!!def.general,models:[],n0:0,dmg:0,
  fx:[],used:{},flags:{},reinf:!!def.reinforcement||(def.kw||[]).includes('REINFORCEMENTS'),replacement:!!opts.replacement,destroyed:false,reserve:false,enh:[],tokens:{}};
 u.n0=def.models;const B=BASES[def.n];
 if(B){u.r=Math.max(B.bx,B.bz);u.shape=Math.abs(B.bx-B.bz)>1e-9?{r:u.r,bx:B.bx,bz:B.bz}:null;u.mm=B.mm;}else{u.r=baseR(u);u.shape=null;}return u;}
const COMPK=new Set(['hit','wound','atk','rend','rendSet','crit2','critAW','critMortal','critD6','hitMortal','dmg','dmgSet','damage']);
function parseMove(m){if(typeof m==='number')return m;const s=String(m);const e=s.match(/^D6\+(\d+)$/);return e?{rand:'D6',add:+e[1]}:parseInt(s)||0;}
class Game{
 constructor(cfg){this.rng=new RNG(cfg.seed||1);this._wrapDice();this.log=[];this.cfg=cfg;this.W=cfg.W||30;this.H=cfg.H||22;G.BOARD.W=this.W;G.BOARD.H=this.H;this.round=0;this.turn=0;this.phase='';this.vp=[0,0];
  this.units=[];this.agents=cfg.agents;this.objectives=cfg.map.objectives.map((o,i)=>({...o,id:i,ctrl:null}));this.terrain=cfg.terrain||[];
  this.active=0;this.underdog=null;this.over=false;this.hooks=cfg.hooks||{};this.firstPlayer=null;this.tacticsScored=[0,0];this.stats={attacks:0,dmg:[0,0],kills:[0,0]};}
 // Dados visibles (norma del usuario): toda tirada fuera de _rec (combate/carga/conjuro/roll-off…) en una partida con jugador humano sale como aviso 'dice' ANTES de aplicar su efecto.
 // Efectos automáticos derivados de eventos (pasivas): se anuncian al jugador ANTES de ocurrir (aviso 'auto'), salvo dentro de habilidades ya anunciadas o ataques con tabla.
 _ann(text){if(!this._inH||this._abName||this._rec||this._inAnn||!this.humanSeats||!this.humanSeats.length)return;this._inAnn=true;try{this.note('auto',{text:'Efecto automático: '+text},[0,1]);}finally{this._inAnn=false;}}
 _wrapDice(){const r=this.rng,g=this;r.d6=function(){const v=RNG.prototype.d6.call(this);g._autoDie(v,6);return v;};r.d3=function(){const p=g._inAuto;g._inAuto=true;let raw;try{raw=this.d6();}finally{g._inAuto=p;}const v=Math.ceil(raw/2);g._autoDie(v,3);return v;};r.d6raw=function(){const p=g._inAuto;g._inAuto=true;try{return this.d6();}finally{g._inAuto=p;}};}
 _autoDie(v,f){if(this._rec||this._inAuto||!this.humanSeats||!this.humanSeats.length)return;this._inAuto=true;try{const k=this._abName||'Tirada';this.note('dice',{rec:[{o:this._abOwner,k:k+(f===3?' (D3)':''),n:1,v,vals:null}],att:k,tgt:''},[0,1]);}finally{this._inAuto=false;}}
 say(m){if(this.cfg.verbose)console.log(m);this.log.push(m);}
 other(p){return 1-p;}
 cast(owner,unit){const b={v:0};if(this.emit)this.emit('castBonus',{owner,unit,bonus:b});const hv=this.human(owner)||(this.humanSeats&&this.humanSeats.length&&this.agents&&true);if(this.humanSeats&&this.humanSeats.length){this._rec=[];this.note('table2',{title:`Conjuro de ${unit?unit.name:'un HÉROE'}`,rows:[['Tirada','2D6'+(b.v?` (${b.v>0?'+':''}${b.v})`:'')],['Éxito','según el conjuro (se muestra el resultado total)']]});}const r=this.roll(owner,'cast',2);const r2=this._rep?r:r+b.v;if(this.humanSeats&&this.humanSeats.length&&this._rec){const rec=this._rec;this._rec=null;this.note('dice',{rec,att:unit?unit.name:'',tgt:'',w:'Conjuro'});}return r2;}
 // Core 3.0: tirada de canto (chanting roll) de D6; admite bonificadores (p. ej. Channel Wrath de un Place of Power, +1 al Sacerdote/Mago que la activó). En Spearhead no hay fallo automático con 1 (los rituales se resuelven como cualquier habilidad).
 chant(owner,unit){const b={v:0};if(this.emit)this.emit('chantBonus',{owner,unit,bonus:b});const hum=this.humanSeats&&this.humanSeats.length;if(hum){this._rec=[];this.note('table2',{title:`Canto de ${unit?unit.name:'un HÉROE'}`,rows:[['Tirada','D6'+(b.v?` (${b.v>0?'+':''}${b.v})`:'')],['Éxito','según la habilidad (se muestra el resultado total)']]});}const r=this.roll(owner,'chant',1);const r2=this._rep?r:r+b.v;if(hum&&this._rec){const rec=this._rec;this._rec=null;this.note('dice',{rec,att:unit?unit.name:'',tgt:'',w:'Canto'});}return r2;}
 isUnderdog(p){return this.underdogP===p;}
 roll(owner,kind,n=1){const h=this.rollHooks&&this.rollHooks[owner];let r;this._rep=false;if(h){r=h(kind,n);if(r!==null&&r!==undefined)this._rep=true;}let vals=null;if(r===null||r===undefined){if(n===1)r=this.rng.d6();else if(this._rec){vals=[];r=0;for(let i=0;i<n;i++){const d=this.rng.d6();vals.push(d);r+=d;}}else r=this.rng.nd6(n);}if(this._rec)this._rec.push({o:owner,k:kind,n,v:r,vals});return r;}
 note(kind,data,involved){const hs=this.humanSeats;if(!hs||!hs.length)return;for(const p of hs){if(involved&&!involved.includes(p))continue;const ag=this.agents[p];if(ag&&ag.notify)ag.notify(this,kind,data);}}
 human(p){return !!(this.humanSeats&&this.humanSeats.includes(p));}
 live(p){return this.units.filter(u=>!u.destroyed&&!u.reserve&&(p===undefined||u.owner===p));}
 // ---------- modificadores ----------
 // effect: {k:'hit'|'wound'|'save'|'rend'|'atk'|'dmg'|'move'|'ctl'|'charge'|'ward'|'sfirst'|'slast'|..., v, until:'phase'|'turn'|'nextturn'|'battle', scope:'atk'|'tgt', cond:fn, id}
 // Ordinal de unidad ESTABLE dentro de la partida (id global − id mínimo de la partida): los ids de unidad son un contador global que en la app no se reinicia entre partidas; las heurísticas que
 // reparten posiciones por id (ai.js, sim_test.js) usaban u.id%5 y por eso el resultado dependía de cuántas partidas se habían jugado antes (oráculo 28).
 ord(u){if(this._idBase===undefined){const ids=this.units.map(x=>x.id).filter(Number.isFinite);this._idBase=ids.length?Math.min(...ids)-1:0;}return u.id-this._idBase;}
 addFx(u,fx){if(!u)return fx;this._ann(`${u.name} (J${u.owner+1}): ${fx.k}${fx.v!==undefined&&fx.v!==null?' '+fx.v:''}${fx.until?' hasta '+fx.until:''}`);fx.src=this.active;fx.own=this._curOwner!==undefined?this._curOwner:(this._abOwner!==undefined?this._abOwner:this.active);fx.born={round:this.round,turn:this.turn,phase:this.phase};u.fx.push(fx);return fx;}
 expire(kind){for(const u of this.units)u.fx=u.fx.filter(f=>!(f.until===kind));}
 fx(u,k,ctx){let s=0,set=null,has=false,setRk=null,neu=null;const _cw=ctx&&ctx.w&&ctx.att===u&&COMPK.has(k)&&this.hasAb(ctx.w,'Companion');for(const f of u.fx){if(f.k!==k)continue;if(f.cond&&!f.cond(ctx||{},this))continue;if(_cw&&!f.comp){const v=f.set!==undefined?f.set:(f.flag?1:(typeof f.v==='function'?f.v(ctx||{},this):f.v));if(f.set!==undefined||f.flag||!(v<0))continue;} // Companion: solo se aplican modificadores negativos
  if(f.set!==undefined){ // Core 29.0/30.0: gana el efecto «aplicado más recientemente»; los pasivos (y efectos persistentes, 28.1) del jugador activo son más recientes que los del rival y estos que los neutrales
   const rk=f.own===undefined||f.own===null?0:(f.own===this.active?2:1);if(rk===0)(neu||(neu=[])).push(f.set);if(setRk===null||rk>=setRk){set=f.set;setRk=rk;}}else if(f.flag)has=true;else s+=(typeof f.v==='function'?f.v(ctx||{},this):f.v);}
  // Core 30.0: «The active player chooses the order in which neutral passive effects are applied»: si hay efectos neutrales «set» en conflicto y ninguno del activo/rival los pisa, el jugador activo elige cuál se aplica en último lugar (el más reciente).
  if(neu&&setRk===0){const vals=[...new Set(neu.map(x=>JSON.stringify(x)))];if(vals.length>1){const key=u.id+':'+k+':'+this.round+'.'+this.turn+':'+vals.join('|');this._neuOrd=this._neuOrd||new Map();let r=this._neuOrd.get(key);if(r===undefined){const ag=this.agents&&this.agents[this.active];r=vals[vals.length-1];if(ag&&ag.choose){const c=ag.choose(this,'Orden de efectos neutrales ('+k+' de '+u.name+'): ¿cuál se aplica en último lugar?',vals.map(x=>x),{});if(vals.includes(c))r=c;}this._neuOrd.set(key,r);}set=JSON.parse(r);}}
  return {sum:s,set,has};}
 // ---------- distancias / combate ----------
 // Core 6.0 (3D): el modelo b es visible para a si existe una línea recta desde CUALQUIER punto de a a CUALQUIER punto de b que no corte ningún objeto salvo otros modelos de la unidad de a.
 // Terreno: solo bloquean los obscuring (regla Spearhead) salvo ignoreTerrain; los MODELOS (de cualquier unidad, propia o enemiga) bloquean según su malla real (engine/los.js).
 _modelSeesC(A,m,B,mode){const sig=this._sig(A,B);if(this._msSig!==sig){this._msSig=sig;this._msC=new Map();}const i=A.models.indexOf(m);const k=A.id+':'+i+':'+B.id+':'+mode;let v=this._msC.get(k);if(v===undefined){v=i<0?true:this.modelSees(A,i,B,mode==='melee');this._msC.set(k,v);}return v;}
 // GH 2026-27 (pág. 51, tarjeta de terreno): «Obscuring: While every model in a non-Monster unit that does not have the Fly keyword is within 1" of this terrain feature: that unit is only visible to enemy units that are within its combat range; the Range characteristic of that unit's ranged weapons is halved (rounding down to the nearest inch).» Sustituye en GH a la línea de visión de Spearhead/Core.
 ghObscured(u){if(!this.cfg.gh||!u||!u.models||!u.models.length||u.kw.includes('MONSTER')||u.kw.includes('FLY'))return false;return (this.terrain||[]).some(T=>T.obscuring&&u.models.every(m=>G.rectGapM(m,T)<=1+1e-9));}
 // Core 27.0: primero se dividen/multiplican las características y luego se suma/resta; «halved» redondea hacia abajo
 wRange(u,w){let b=parseInt(w.rng)||0;if(this.ghObscured(u))b=Math.floor(b/2);return b+this.fx(u,'range',{w}).sum;}
 ghHidden(A,B,ignoreTerrain){return !!this.cfg.gh&&!ignoreTerrain&&A.owner!==B.owner&&this.ghObscured(B)&&!this.inCombatRange(A,B);}
 _terrBlocks(A,a,b,ignoreTerrain,B){if(this.cfg.gh)return false;if(ignoreTerrain||(B&&B.kw.includes('FLY')))return false;const w=G.closestPts(a,b);for(const T of this.terrain){if(T.obscuring&&G.segHitsRect(w[0],w[1],T))return true;}return false;} // FAQ abril 2026 (Terrain): la línea va del punto más cercano de la peana del atacante al punto más cercano de la peana del objetivo
 _sig(A,B){let h=0;for(const u of this.units){if(u.destroyed||u.reserve)continue;h=(h*31+u.id)|0;for(const m of u.models)h=(h*31+((m.x*100)|0)*7+((m.y*100)|0)+((((m.th||0)*100)|0)*13))|0;}
  for(const u of [A,B])if(!this.units.includes(u))for(const m of u.models)h=(h*31+((m.x*100)|0)*7+((m.y*100)|0))|0;return h;}
 visible(A,B,ignoreTerrain){
  if(this.ghHidden(A,B,ignoreTerrain))return false;
  const cloak=B.fx&&B.fx.some(f=>f.k==='cloak');
  const key=(A.id&&B.id)?A.id+':'+B.id+':'+(ignoreTerrain?1:0)+(A.kw.includes('FLY')?'f':'')+(B.kw.includes('FLY')?'t':''):null;let sig=null;
  if(key){sig=this._sig(A,B);if(this._losSig!==sig){this._losSig=sig;this._losC=new Map();}const c=this._losC.get(key);if(c!==undefined&&!cloak)return c;}
  const r=this._visible(A,B,ignoreTerrain,cloak);if(key&&!cloak)this._losC.set(key,r);return r;}
 _visible(A,B,ignoreTerrain,cloak){
  const blk=LOS.allBlockers(this,A,B);
  const pairs=[];for(let i=0;i<A.models.length;i++)for(let j=0;j<B.models.length;j++){const a=A.models[i],b=B.models[j];if(cloak&&G.gap(a,b)>12)continue;if(this._terrBlocks(A,a,b,ignoreTerrain,B))continue;pairs.push([i,j]);}
  for(const [i,j] of pairs)if(LOS.pairClear(A,A.models[i],i,B,B.models[j],j,blk,false))return true;
  for(const [i,j] of pairs)if(LOS.pairClear(A,A.models[i],i,B,B.models[j],j,blk,true))return true;
  return false;}
 // ¿ve el modelo a (índice ai) de la unidad A a alguno de los modelos de B? (FAQ Core 16.0: solo atacan los modelos para los que el objetivo es visible)
 modelSees(A,ai,B,ignoreTerrain){if(this.ghHidden(A,B,ignoreTerrain))return false;const a=A.models[ai];const blk=LOS.allBlockers(this,A,B);const cloak=B.fx&&B.fx.some(f=>f.k==='cloak');const js=[];
  for(let j=0;j<B.models.length;j++){const b=B.models[j];if(cloak&&G.gap(a,b)>12)continue;if(this._terrBlocks(A,a,b,ignoreTerrain,B))continue;js.push(j);}
  for(const j of js)if(LOS.pairClear(A,a,ai,B,B.models[j],j,blk,false))return true;
  for(const j of js)if(LOS.pairClear(A,a,ai,B,B.models[j],j,blk,true))return true;return false;}
 rerollHook(kind,u,v,tgt,mode){
  // Glimmering (Cities of Sigmar): «Each phase, you can re-roll 1 hit roll, or 1 wound roll, or 1 save roll made for your general»
  if(u&&(kind==='hit'||kind==='wound'||kind==='save')&&this.fx(u,'rerollOne',{}).has){const k=this.round+'.'+this.turn+'.'+this.phase;if(u._r1!==k){const ag=this.agents[u.owner];if(!ag.decide||ag.decide(this,'Re-roll',{kind,u,v})){u._r1=k;return true;}}}
  for(const f of (this.rerollFns||[])){if(f(kind,u,v,tgt,mode))return true;}return false;}
 oaBlocked(att,tgt){if(!this.fx(tgt,'oneAttacker',{}).has)return false;const k=this.round*10+this.turn+'.'+this.phase;return !!(tgt._oa&&tgt._oa.k===k&&tgt._oa.u!==att);}
 inCombatRange(A,B){return G.withinC(A,B);}
 // Core 25.0 Guarded Hero: HERO que no sea MONSTER ni WAR MACHINE y esté en el combat range de una unidad amiga que no sea HERO.
 isGuarded(t){if(!t.kw.includes('HERO')||t.kw.includes('MONSTER')||t.kw.includes('WAR MACHINE'))return false;return this.live(t.owner).some(f=>f!==t&&!f.kw.includes('HERO')&&this.inCombatRange(t,f));}
 // «If this HERO is INFANTRY, it cannot be picked as the target of shooting attacks made by models more than 12" from them.»
 guardFar(t){return t.kw.includes('INFANTRY')&&this.isGuarded(t);}
 enemiesInCombat(u){return this.live(1-u.owner).filter(e=>this.inCombatRange(u,e)&&this.visible(u,e,true)&&this.visible(e,u,true));}
 inCombat(u){return this.enemiesInCombat(u).length>0;}
 centroid(u){const n=u.models.length;return {x:u.models.reduce((s,m)=>s+m.x,0)/n,y:u.models.reduce((s,m)=>s+m.y,0)/n};}
 // ---------- deployment ----------
 place(u,cx,cy,cols){u.models=G.formation(u.n0,u.shape||u.r,cx,cy,cols);if(u.roles)u.models.forEach((m,i)=>{if(u.roles[i])m.role=u.roles[i];});u.reserve=false;u.destroyed=false;u.placedTurn=this.round*10+this.turn;}
 inTerritory(pt,owner){const t=this.cfg.territory(owner);return t(pt);}
 // Core 9.1.2 / 32.0: «within» un territorio = alguna parte del elemento (marcador de objetivo o terreno) está dentro; «wholly within» = todo el elemento está dentro. Un marcador sobre la frontera está within de todos esos territorios pero wholly within de ninguno.
 objTerrPts(o){const G2=require('./geom.js');if(o.x0!==undefined){const out=[];for(let i=0;i<=8;i++)for(let j=0;j<=8;j++)out.push({x:o.x0+(o.x1-o.x0)*i/8,y:o.y0+(o.y1-o.y0)*j/8});return out;}return [{x:o.x,y:o.y},...G2.objOutline(o)];}
 unitWithinTerr(u,owner,wholly){const t=this.cfg.territory(owner);const G2=require('./geom.js');const inM=m=>{const pts=[[m.x,m.y]];for(let k=0;k<48;k++){const a=2*Math.PI*k/48;pts.push(G2.sup(m,Math.cos(a),Math.sin(a)));}return wholly?pts.every(q=>t({x:q[0],y:q[1]})):pts.some(q=>t({x:q[0],y:q[1]}));};return wholly?u.models.every(inM):u.models.some(inM);} // Core 9.1.2: within = alguna parte de la peana de algún modelo; wholly within = toda la peana de todos los modelos
 objWithinTerr(o,owner,wholly){const t=this.cfg.territory(owner);const pts=this.objTerrPts(o);return wholly?pts.every(q=>t(q)):pts.some(q=>t(q));}
 // ---------- ataque ----------
 weaponAbils(w){return (w.ab||'').split(/,\s*/).map(s=>s.trim()).filter(s=>s&&s!=='-');}
 hasAb(w,name){return this.weaponAbils(w).some(a=>a.toLowerCase().startsWith(name.toLowerCase()));}
 // resuelve ataques de una unidad contra una unidad objetivo. mode:'melee'|'ranged'. Devuelve puntos de daño (pool) antes de wards.
 // «cannot be picked to be the target of friendly abilities» (Scroll of Petrification)
 pickable(list,owner){const l=list.filter(x=>!(x.owner===owner&&x.fx&&this.fx(x,'noAbilities',{}).has));return l.length?l:list;}
 profileWeapons(att,mode,tgt){
  let ws=att.weapons.filter(w=>w.k===mode);
  if(mode==='ranged'&&this.units.includes(att)&&this.inCombat(att)&&!this.fx(att,'shootInCombat',{}).has)ws=ws.filter(w=>this.hasAb(w,'Shoot in Combat')); // Core 16.0/20.0: una unidad en combate solo dispara con las armas que tienen Shoot in Combat
  {const groups={};for(const w of ws){const i=w.n.indexOf(': ');if(i>0)(groups[w.n.slice(0,i)]=groups[w.n.slice(0,i)]||[]).push(w);}
   for(const gname in groups){if(groups[gname].length<2)continue;let opts=groups[gname].map(w=>w.n);this.emit('chooseProfile',{unit:att,mode,group:gname,options:opts,target:tgt});if(!opts.length)opts=groups[gname].map(w=>w.n);
    const ag=this.agents[att.owner];const pick=(att._chosen&&att._chosen[gname]&&opts.includes(att._chosen[gname]))?att._chosen[gname]:(ag.chooseProfile?ag.chooseProfile(this,att,opts,tgt):opts[0]);
    ws=ws.filter(w=>!(groups[gname].includes(w)&&w.n!==pick));}}
  return ws;}
 attack(att,tgt,mode,opts={}){
  let pool=0;const rng=this.rng;const ctxBase={att,tgt,mode};(att._tgtLog=att._tgtLog||{})[mode+':'+tgt.id]=this.round*10+this.turn; // registro de «unidades objetivo de sus ataques este turno»
  if(this.emit)this.emit('attackDeclared',{att,tgt,mode});if(this.fx(tgt,'oneAttacker',{}).has){const k=this.round*10+this.turn+'.'+this.phase;if(!tgt._oa||tgt._oa.k!==k)tgt._oa={k,u:att};}
  const plan=opts.plan||null;let ws=plan?plan.ws:this.profileWeapons(att,mode,tgt);
  for(const w of ws){
   // modelos que atacan: los que alcanzan (simplificación: todos los modelos con el objetivo en alcance/visible)
   const _curv=mode==='ranged'&&att.general&&this.curvedShots&&this.curvedShots[att.owner]&&this.leeward&&this.leeward[att.owner];const _ep=_curv?this.edgePt(att.owner,tgt):null;
   const gf=mode==='ranged'&&this.guardFar(tgt);
   let models=att.models.filter(m0=>{const m=_ep||m0;if(mode==='ranged'){const rng2=this.wRange(att,w)+0;if(gf&&!tgt.models.some(t=>G.gap(m,t)<=12+1e-9))return false;return tgt.models.some(t=>G.gap(m,t)<=rng2);}return tgt.models.some(t=>G.gap(m,t)<3-1e-6);});
   if(w.role)models=models.filter(m=>m.role===w.role);if(w.notRole)models=models.filter(m=>m.role!==w.notRole); // arma de un solo modelo con papel (p. ej. el Kyndledroth) / arma de los demás modelos
   if(!_ep&&att.id&&this.units.includes(att))models=models.filter(m0=>{return this._modelSeesC(att,m0,tgt,mode);}); // FAQ Core 16.0: solo atacan los modelos para los que el objetivo es visible
   if(opts.models)models=models.filter(m=>opts.models.includes(m));
   let takeOf=null;if(plan){takeOf=new Map(plan.entries.filter(e=>e.w===w&&e.take>0).map(e=>[e.m,e.take]));models=att.models.filter(m=>takeOf.has(m));}
   if(w.damagedOnly&&!att.dmg)continue;
   const comp=this.hasAb(w,'Companion');
   for(const m of models){
    let A=plan?takeOf.get(m):rng.expr(w.a);
    const ctx={...ctxBase,w};
    if(!plan){const fa=this.fx(att,'atk',ctx);A=fa.set!==null?Math.max(1,(typeof fa.set==='string'?rng.expr(fa.set):fa.set)+fa.sum):Math.max(1,A+fa.sum);}
    const critMortal=this.hasAb(w,'Crit (Mortal)')||this.fx(att,'critMortal',ctx).has,crit2=this.hasAb(w,'Crit (2 Hits)')||this.fx(att,'crit2',ctx).has,critAW=this.hasAb(w,'Crit (Auto-wound)')||this.fx(att,'critAW',ctx).has;
    let rend=(parseInt(w.r)||0);
    {const rs=this.fx(att,'rendSet',ctx).set;if(rs!==null&&rs!==undefined)rend=rs;}
    const _anti=new Set();for(const ab of this.weaponAbils(w)){const a=ab.match(/^Anti-([A-Za-z\- ]+)\s*\(\+1 Rend\)/i);if(a){const k=a[1].trim().toUpperCase();if(_anti.has(k))continue;_anti.add(k);if(tgt.kw.includes(k)||(k==='CHARGE'&&tgt.chargedTurn===this.round*10+this.turn)||(k==='HERO'&&tgt.kw.includes('HERO')))rend++;}}
    rend+=this.fx(att,'rend',ctx).sum+this.fx(tgt,'rend_against',ctx).sum;if(!comp)rend+=0;rend=Math.max(0,rend);
    let dmgChar=w.d;
    const _hv=this.human(att.owner)||this.human(tgt.owner);if(_hv){this._rec=[];this.note('table',{att:att.name,tgt:tgt.name,w:w.n,models:models.length,A:w.a,hit:parseInt(w.h)||6,hitMod:(()=>{const cl=x=>Math.max(-1,Math.min(1,x));const b=this.fx(att,'hit',ctx).sum+this.fx(tgt,'hit_against',ctx).sum-(mode==='ranged'&&this.isGuarded(tgt)?1:0);const cn=models.filter(m=>this.cover(att,tgt,mode,m)).length;return cl(b-(cn===models.length&&cn>0?1:0));})(),hitCov:(()=>{const cl=x=>Math.max(-1,Math.min(1,x));const b=this.fx(att,'hit',ctx).sum+this.fx(tgt,'hit_against',ctx).sum-(mode==='ranged'&&this.isGuarded(tgt)?1:0);const cn=models.filter(m=>this.cover(att,tgt,mode,m)).length;return cn>0&&cn<models.length?{n:cn,mod:cl(b-1)}:null;})(),wound:parseInt(w.w)||6,woundMod:Math.max(-1,Math.min(1,this.fx(att,'wound',ctx).sum+this.fx(tgt,'wound_against',ctx).sum)),save:tgt.sv,rend,ward:this.wardOf(tgt),dmg:w.d,owner:att.owner,tgtOwner:tgt.owner},[att.owner,tgt.owner]);}
    for(let i=0;i<A;i++){
     this.stats.attacks++;
     if(w.noSequence){if(this.rng.d6()>=w.noSequence.roll)pool+=w.noSequence.mortal;continue;}
     // HIT
     const hitNeed=parseInt(w.h)||6;let hr=this.roll(att.owner,'hit');const repH=this._rep;if(this.emit)this.emit('hitRoll',{att,roll:hr,mode});let hmod=this.fx(att,'hit',ctx).sum+this.fx(tgt,'hit_against',ctx).sum;
     if(this.cover(att,tgt,mode,m))hmod-=1;
     if(mode==='ranged'&&this.isGuarded(tgt))hmod-=1; // Core 25.0: -1 a los disparos contra un Guarded Hero (también si una habilidad ignora la restricción de objetivo: FAQ 25.0)
     hmod=Math.max(-1,Math.min(1,hmod));if(repH)hmod=0; // dado de destino: «count as unmodified rolls and cannot be re-rolled or modified»
     let critHit=!this._noCrit&&(hr===6||(att.fx.some(f=>f.k==='crit5'&&(!f.cond||f.cond(ctx,this)))&&hr>=5));
     let hit=(hr!==1)&&(hr+hmod>=hitNeed||critHit&&hr+hmod>=hitNeed);
     if(hit&&hr<=3&&this.fx(tgt,'failLow',ctx).has)hit=false;
     let _ended=false;{const fm=this.fx(tgt,'hitFailMax',ctx).sum;if(mode==='ranged'&&fm>0&&hr<=fm&&!repH){hit=false;_ended=true;}} // «If the unmodified hit roll for a shooting attack that targets … is 1-4, the attack fails and the attack sequence ends» (sin re-roll ni habilidades de fallo)
     if(hit&&att.fx.some(f=>f.k==='hitOnly6'&&(!f.cond||f.cond(ctx,this)))&&hr!==6)hit=false;
     if(critHit&&hit&&this.emit)this.emit('crit',{att});
     if(!hit&&!repH&&!_ended&&this.rerollHook('hit',att,hr,tgt,mode)){hr=this.roll(att.owner,'hit');critHit=!this._noCrit&&(hr===6||(att.fx.some(f=>f.k==='crit5'&&(!f.cond||f.cond(ctx,this)))&&hr>=5));hit=(hr!==1)&&(hr+hmod>=hitNeed);}if(this._hitLog)this._hitLog.push(hr);
     if(!hit&&!_ended&&this.failHook&&this.failHook('hit',att,att,tgt)){hr=6;hit=true;critHit=true;}
     if(critHit&&critMortal){const d=this.dmgVal(att,tgt,w,mode,ctx);pool+=d;continue;}
     if(!hit)continue;
     if(this.fx(att,'hitMortal',ctx).has){pool+=1;continue;}
     let hits=(critHit&&crit2)?2:1;if(critHit&&this.fx(att,'critD6',ctx).has)hits=this.rng.d6();
     for(let h=0;h<hits;h++){
      // WOUND
      let wn;const wneed=parseInt(w.w)||6;const autoW=critHit&&critAW;const wr=autoW?(this.rng.d6(),7):this.roll(att.owner,'wound');const repW=autoW?false:this._rep; /* Crit (Auto-wound): no se hace tirada de herir; el dado se consume (misma secuencia aleatoria) pero no se muestra ni cuenta como tirada */let wmod=this.fx(att,'wound',ctx).sum+this.fx(tgt,'wound_against',ctx).sum;wmod=Math.max(-1,Math.min(1,wmod));if(repW)wmod=0;
      wn=(critHit&&critAW)?true:(wr!==1&&wr+wmod>=wneed);if(wn&&wr<=3&&this.fx(tgt,'failLow',ctx).has)wn=false;
      if(!wn&&!repW&&this.rerollHook('wound',att)){const w2=this.roll(att.owner,'wound');wn=w2!==1&&w2+wmod>=wneed;}
      if(!wn&&this.failHook&&this.failHook('wound',att,att,tgt))wn=true;
      if(!wn)continue;
      // SAVE
      const sr=this.roll(tgt.owner,'save');const repS=this._rep;if(this.emit)this.emit('saveRoll',{unit:tgt,roll:sr,att,mode});let smod=this.fx(tgt,'save',ctx).sum;smod=Math.min(1,smod);if(this.fx(tgt,'ignoreSaveMods',ctx).has)smod=0;if(smod<0&&this.fx(tgt,'ignoreNegSave',ctx).has)smod=0;if(repS)smod=0;
      const svNeed=tgt.sv;
      let saved=sr!==1&&(sr+smod-rend>=svNeed);
      if(!saved&&!repS&&this.rerollHook('save',tgt)){const s2=this.roll(tgt.owner,'save');saved=s2!==1&&(s2+smod-rend>=svNeed);}
      if(!saved&&this.failHook&&this.failHook('save',tgt,att,tgt))saved=true;
      if(saved)continue;
      pool+=this.dmgVal(att,tgt,w,mode,ctx);
     }
    }
   }
   if(this._rec){const rec=this._rec;this._rec=null;if(rec.length)this.note('dice',{rec,att:att.name,tgt:tgt.name,w:w.n},[att.owner,tgt.owner]);}
  }
  return pool;}
 edgePt(owner,tgt){const c=this.centroid(tgt),e=this.leeward[owner];return e==='top'?{x:c.x,y:0,r:0}:e==='bottom'?{x:c.x,y:this.H,r:0}:e==='left'?{x:0,y:c.y,r:0}:{x:this.W,y:c.y,r:0};}
 dmgVal(att,tgt,w,mode,ctx){let d=this.rng.expr(w.d);{const ds=this.fx(att,'dmgSet',{...ctx,w}).set;if(ds!==null&&ds!==undefined)d=typeof ds==='string'?this.rng.expr(ds):ds;}if(this.hasAb(w,'Charge (+1 Damage)')&&att.chargedTurn===this.round*10+this.turn)d+=1;/* Core 27.0: primero fijar, luego sumar */d+=this.fx(att,'dmg',{...ctx,w}).sum;return Math.max(1,d);}

 // aplica pool de daño: wards, asignación, bajas. Devuelve {dealt, slain}
 applyDamage(tgt,pool,src){
  if(pool<=0)return{dealt:0,slain:0};
  if(this.fx(tgt,'egomaniak',{}).has){let r=0;for(let i=0;i<pool;i++)if(this.rng.d6()>=4)r++;const others=this.live(tgt.owner).filter(x=>x!==tgt&&G.within(tgt,x,3));if(r&&others.length){const ag=this.agents[tgt.owner];const o=ag.pickUnits?ag.pickUnits(this,tgt.owner,others,1,'Egomaniak')[0]:others[0];const rr=this.applyDamage(o,r,src);pool-=r;if(pool<=0)return rr;}}
  const _pw=pool;let _ftp=0;if(this.cfg.gh&&this.ghFightThroughPain&&!tgt._noFTP)_ftp=this.ghFightThroughPain(tgt,pool);
  pool-=_ftp;if(pool<=0)return{dealt:0,slain:0};
  const ward=(this.fx(tgt,'noWard',{}).has||(src&&this.fx(src,'noWardAtk',{}).has))?null:this.wardOf(tgt);let p=pool;
  const _wv=ward&&(this.human(tgt.owner)||(src&&this.human(src.owner)));if(_wv)this.note('table2',{title:`Protección de ${tgt.name}`,rows:[['Ward',ward+'+'],['Tiradas (una por daño)',pool]]},[0,1]);const _wr=_wv?[]:null;
  if(ward){let k=0,ones=0;for(let i=0;i<pool;i++){const rw=this.rng.d6();if(_wr)_wr.push({k:'ward',v:rw});if(rw===1)ones++;if(rw+this.fx(tgt,'wardRoll',{}).sum+(src?this.fx(src,'wardRollBy',{combat:this._inFight===src}).sum:0)>=ward)k++;}p=pool-k;if(_wr)this.note('dice',{rec:_wr,att:'',tgt:tgt.name,w:'Protección'},[0,1]);if(ones&&this.emit)this.emit('wardOne',{unit:tgt,n:ones});if(k&&this.emit)this.emit('wardSaved',{unit:tgt,n:k});}
  if(p>0&&this.fx(tgt,'ignoreFirst',{}).has){const k=this.round+'.'+this.turn+'.'+this.phase;if(tgt._ign!==k){tgt._ign=k;p--;}}
  tgt.dmg+=p;let slain=0;if(p>0&&this.emit)this.emit('damaged',{unit:tgt,src,n:p});
  this._casEv=(this._casEv||0)+1;while(tgt.dmg>=tgt.hp&&tgt.models.length>0){tgt.dmg-=tgt.hp;if(tgt.models.length===1&&this.emit){const bd={unit:tgt,src};this.emit('beforeDestroy',bd);if(bd.cancel){tgt.dmg=Math.max(0,tgt.hp-1);break;}}const rmM=this.removeModel(tgt);slain++;if(this.emit)this.emit('modelSlain',{unit:tgt,model:rmM,src});}
  if(slain&&tgt.models.length>1)slain+=this.fixCoherence(tgt,src);
  if(tgt.models.length===0)this.destroy(tgt,src);
  if(src)this.stats.dmg[src.owner]+=p;
  return{dealt:p,slain};}
 slayModel(u,src){ // "1 model in that unit is slain": no es daño, no hay ward ni mortal
  if(!u||u.destroyed||!u.models.length)return 0;
  if(u.models.length===1&&this.emit){const bd={unit:u,src};this.emit('beforeDestroy',bd);if(bd.cancel)return 0;}
  this._casEv=(this._casEv||0)+1;const rm=this.removeModel(u);if(this.emit)this.emit('modelSlain',{unit:u,model:rm,src});
  let n=1;if(u.models.length>1)n+=this.fixCoherence(u,src);
  if(u.models.length===0)this.destroy(u,src);return n;}
 wardOf(u){let best=u.ward||null;for(const f of u.fx)if(f.k==='ward'&&(!f.cond||f.cond({},this))){best=best===null?f.v:Math.min(best,f.v);}return best;}
 hasRole(u,role){return u.models.some(m=>m.role===role);}
 // El propietario elige qué modelo de la unidad es la baja (Core 18.2). Humano: toca el modelo (o pide «Automático»); IA: decisión de autoaprendizaje (pickCasualty); sin agente: política por defecto.
 autoCasualty(u){const c=this.centroid(u);const idx=u.models.map((m,i)=>i).sort((a,b)=>(u.models[a].role?1:0)-(u.models[b].role?1:0)||G.dist(u.models[b],c)-G.dist(u.models[a],c));
  if(u.models.length>2&&u.models.length<=40){for(const i of idx){const t=u.models.slice();t.splice(i,1);if(G.coherent({models:t,coh:u.coh}))return i;}}
  return idx[0];}
 casualtyIndex(u,reason){
  if(u.models.length<=1)return 0;
  const ag=this.agents&&this.agents[u.owner];
  if(ag&&ag.pickCasualty&&!(this._casAuto&&this._casAuto===this._casEv+':'+u.id)){const r=ag.pickCasualty(this,u,reason||'baja');
   if(r==='auto'){this._casAuto=this._casEv+':'+u.id;}else if(Number.isInteger(r)&&r>=0&&r<u.models.length)return r;}
  return this.autoCasualty(u);}
 removeModel(u){return u.models.splice(this.casualtyIndex(u,'baja'),1)[0];}
 fixCoherence(u,src){ // tras retirar bajas la unidad debe ser un único grupo coherente; si no, el propietario retira modelos adicionales hasta serlo (cuentan como bajas)
  let extra=0;while(u.models.length>1&&u.models.length<=40&&!G.coherent(u)){const k=this.casualtyIndex(u,'coherencia');const m=u.models.splice(k,1)[0];extra++;if(this.emit)this.emit('modelSlain',{unit:u,model:m,src});}
  return extra;}
 destroy(u,src){u.destroyed=true;u.models=[];u.dmg=0;this.say(`  ✖ ${u.name} (J${u.owner+1}) destruida`);if(src)this.stats.kills[src.owner]++;if(this.hooks.onDestroy)this.hooks.onDestroy(this,u);}
 mortal(tgt,n,src){if(n>0&&!(this.human(tgt.owner)||(src&&this.human(src.owner))))this._ann(`${n} de daño mortal a ${tgt.name}${src?' por '+src.name:''}`);if(n>0&&this.humanSeats&&this.humanSeats.length&&(this.human(tgt.owner)||(src&&this.human(src.owner))))this.note('auto',{text:`${n} de daño mortal a ${tgt.name}${src?' por '+src.name:''}`});return this.applyDamage(tgt,n,src);}
}
module.exports={Game,makeUnit,PHASES,parseMove,resetIds:()=>{UID=1;}};
