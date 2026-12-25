'use strict';
// Modo GH 2026-27 (General's Handbook, 12 battleplans del mod de Poro): tablero 60×44", rejilla de territorios 4×4 (celdas 15"×11"),
// objetivos de cada plan, puntuación por plan y reglas de temporada (furia/rabia). Fuente: mesa_poro/reglas_GH2026-27/battleplans_GH2026-27.md
const fs=require('fs'),path=require('path');
const MAPS=JSON.parse(fs.readFileSync(path.join(__dirname,'gh_maps.json'))).plans;
const TERR=JSON.parse(fs.readFileSync(path.join(__dirname,'gh_terrain.json')));
const NAMES=['Into the Fire','Bloodstained Coasts','Avalanche of Ash','Caverns of Slaughter',"What's Yours Is Ours",'Hidden Under Ash-Clouds','Warped Ruins','Curse of the Gnaw','Seize the Embers','Treacherous Ground','Escape from the Coast','Power of the Realms'];
const TYPE_NAME={lion:'Golden Lions',sun:'Sun Seekers',hammer:'Heldenhain',comet:'Comet'};
const W=60,H=44,CW=15,CH=11,OBJ_R=2;
// Territorio: 'A' = atacante, 'D' = defensor, 'N' = neutral (celda de la rejilla 4×4 de la foto del plan)
function cellOf(x,y){if(!(x===x)||!(y===y))return [0,0];const cx=Math.max(0,Math.min(3,Math.floor(x/CW))),cy=Math.max(0,Math.min(3,Math.floor(y/CH)));return [cx,cy];}
function terrAt(plan,x,y){const [cx,cy]=cellOf(x,y);return MAPS[plan].territory[cy][cx];}
// pares de objetivos (planes 4 y 7): mismo tipo de objetivo
function pairsOf(plan){const o=MAPS[plan].objectives,by={};for(const x of o)(by[x.type]=by[x.type]||[]).push(x);return Object.values(by).filter(a=>a.length===2);}
function makeObjectives(plan){return MAPS[plan].objectives.map((o,i)=>({id:i,x:o.x,y:o.y,type:o.type,name:TYPE_NAME[o.type],ctrl:null,gh:true,r:0.7874,cr:3.7874}));}
// ---------- puntuación al final del turno de p (VP): s = {mine,theirs,objs,...} ----------
// ctx: {plan,round,p,objs(array vivos),ctrl(o)->0|1|null,start(o)->control al inicio del turno,units?,usedBack?,primary?,stable?(o),coveted?,terrain?}
function scorePlan(plan,ctx){
 const {p,objs,ctrl}=ctx;const mine=objs.filter(o=>ctrl(o)===p),theirs=objs.filter(o=>ctrl(o)===1-p);const parts={};let s=0;const add=(k,v)=>{if(v){parts[k]=(parts[k]||0)+v;s+=v;}};
 const livePairs=()=>{const by={};for(const o of objs)(by[o.type]=by[o.type]||[]).push(o);return Object.values(by).filter(a=>a.length===2);};
 const std=()=>{if(mine.length>=1)add('≥1',3);if(mine.length>=2)add('≥2',3);if(mine.length>theirs.length)add('más',4);};
 switch(plan){
  case 1:case 6:case 11:std();break;
  case 2:if(mine.length>=1)add('≥1',3);if(mine.length>=2)add('≥2',3);
   if(ctx.round===1){if(mine.length>theirs.length)add('más',4);}else if(mine.some(o=>ctx.start(o)===1-p))add('quitado',4);break;
  case 3:std();{const n=objs.length;if(n<=1&&ctx.terrainInEnemy&&ctx.terrainInEnemy(p)>=1)add('terreno',3);if(n===0&&ctx.terrainCtl&&ctx.terrainCtl(p)>ctx.terrainCtl(1-p))add('terrenos',7);}break;
  case 4:if(mine.length>=1)add('≥1',3);if(mine.length>=2)add('≥2',3);if(livePairs().some(pr=>pr.every(o=>ctrl(o)===p)))add('par',4);break;
  case 5:{const t=ctx.coveted;if(mine.length>=1)add('≥1',3);if(t&&t.length&&t.every(o=>ctrl(o)===p))add('par codiciado',3);if(mine.length>theirs.length)add('más',4);}break;
  case 7:if(mine.length>=1)add('≥1',3);if(livePairs().some(pr=>pr.every(o=>ctrl(o)===p)))add('par',3);if(mine.length>theirs.length)add('más',4);break;
  case 8:if(mine.some(o=>o.type==='lion'))add('leones',3);if(mine.some(o=>o.type==='sun'))add('sol',3);if(mine.length>theirs.length)add('más',4);break;
  case 9:if(mine.length>=1)add('≥1',3);if(ctx.round===1){if(mine.length>=2)add('≥2',3);}else if(ctx.usedBack)add('base',3);if(mine.length>theirs.length)add('más',4);break;
  case 10:{const st=objs.filter(o=>ctx.stable(o)),m2=st.filter(o=>ctrl(o)===p),t2=st.filter(o=>ctrl(o)===1-p);if(m2.length>=1)add('≥1 est.',3);if(m2.length>=2)add('≥2 est.',3);if(m2.length>t2.length)add('más est.',4);}break;
  case 12:{const pr=ctx.primary;if(pr&&ctrl(pr)===p)add('primario',3);if(mine.filter(o=>o!==pr).length>=2)add('≥2 sec.',3);if(mine.length>theirs.length)add('más',4);}break;
 }
 return {vp:s,parts};}
// ---------- temporada 2026-27: furia y rabia ----------
const FURY_MAX=7;
function raising(attacker){return [attacker?1:2];} // atacante 1, defensor 2
function fury0(p,attacker){return p===attacker?1:2;}
function ignite(st,p){st.rage[p]+=2;st.fury[p]=Math.min(FURY_MAX,st.fury[p]+2);}
function simmering(st){for(const p of [0,1])st.rage[p]=st.fury[p];}   // al inicio de la ronda
function endRound(st){st.rage=[0,0];}                                    // los dados sin gastar se pierden
function fightThroughPain(st,p,spend,rolls){const n=Math.min(spend,st.rage[p]);st.rage[p]-=n;st.fury[p]=Math.max(0,st.fury[p]-n);let heal=0;for(const r of rolls.slice(0,n))if(r>=3)heal++;return heal;}
// Eruption of Fury: rolls = tiradas de impactar sin modificar; devuelve {mortalFoe: nº de seises (D3 cada uno a cada enemigo en combate), selfD3: nº de unos, fury rival +seises}
function eruption(st,p,spend,rolls){const n=Math.min(3,spend,st.rage[p]);st.rage[p]-=n;const r=rolls.slice(0,n);const six=r.filter(x=>x===6).length,one=r.filter(x=>x===1).length;st.fury[1-p]=Math.min(FURY_MAX,st.fury[1-p]+six);return {n,six,one};}
module.exports={MAPS,TERR,NAMES,TYPE_NAME,W,H,CW,CH,OBJ_R,cellOf,terrAt,pairsOf,makeObjectives,scorePlan,FURY_MAX,fury0,ignite,simmering,endRound,fightThroughPain,eruption};
// ---------- integración con el motor ----------
const {Game}=require('./game.js');const P=Game.prototype;
const rectDist=(pt,x0,y0,x1,y1)=>{const dx=Math.max(x0-pt.x,0,pt.x-x1),dy=Math.max(y0-pt.y,0,pt.y-y1);return Math.hypot(dx,dy);};
P.ghSetup=function(plan,att){const cfg=this.cfg;cfg.gh=plan;cfg.W=W;cfg.H=H;this.W=W;this.H=H;require('./geom.js').BOARD.W=W;require('./geom.js').BOARD.H=H;const cls=p=>p===cfg.attacker?'A':'D';
 const tr=MAPS[plan].territory;const cells=c=>{const L=[];for(let cy=0;cy<4;cy++)for(let cx=0;cx<4;cx++)if(tr[cy][cx]===c)L.push([cx*CW,cy*CH,(cx+1)*CW,(cy+1)*CH]);return L;};
 cfg.territory=p=>{const c=cls(p);return pt=>terrAt(plan,pt.x,pt.y)===c;};
 cfg.distOut=p=>{const L=[];for(let cy=0;cy<4;cy++)for(let cx=0;cx<4;cx++)if(tr[cy][cx]!==cls(p))L.push([cx*CW,cy*CH,(cx+1)*CW,(cy+1)*CH]);return pt=>L.reduce((m,r)=>Math.min(m,rectDist(pt,...r)),1e9);}; // distancia al exterior del territorio de p (wholly within: >= radio)
 cfg.distTo=q=>{const L=cells(cls(q));return pt=>L.reduce((m,r)=>Math.min(m,rectDist(pt,...r)),1e9);};
 cfg.terrPoly=[0,1].map(p=>cells(cls(p)).map(r=>[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]]));
 cfg.mapName='gh'+plan;cfg.terrOwner='A';
 cfg.map={objectives:makeObjectives(plan)};this.objectives=cfg.map.objectives.map(o=>({...o}));
 this.gh={plan,fury:[0,0],rage:[0,0],attacker:cfg.attacker};};
P.ghScore=function(){this.updateControl();const g=this.gh,p=this.active;const start=o=>o._startCtrl;
 const r=scorePlan(g.plan,{plan:g.plan,p,round:this.round,objs:this.objectives,ctrl:o=>o.ctrl,start,stable:o=>o.stable!==false,coveted:this.ghCoveted?this.ghCoveted():null,primary:this.ghPrimary?this.ghPrimary():null,usedBack:this._usedBack&&this._usedBack[p],terrainInEnemy:q=>this.ghTerrainCtlCount(q,true),terrainCtl:q=>this.ghTerrainCtlCount(q,false)});
 const tv=this.ghTacticsScore(p);r.vp+=tv;if(tv)r.parts.tácticas=tv;this._vpParts={obj:r.vp-tv,twist:0,tact:tv,gh:r.parts};this.vp[p]+=r.vp;this.say(`  VP J${p+1} (GH ${g.plan}): +${r.vp} ${JSON.stringify(r.parts)} → ${this.vp.join('-')}`);return r.vp;};

// ---------- temporada 2026-27 en la partida ----------
P.ghStart=function(){const g=this.gh,att=this.cfg.attacker;g.fury=[fury0(0,att),fury0(1,att)];g.rage=[0,0];
 this.note('table2',{title:'Raising the Heat: nivel de furia inicial',rows:[['Atacante (J'+(att+1)+')',g.fury[att]],['Defensor (J'+(2-att)+')',g.fury[1-att]]]},[0,1]);
 for(const ev of ['castBonus','chantBonus'])this.on(ev,(gm,{owner,unit,bonus})=>{const c=gm.gh&&gm.gh.channel;if(c&&c[owner]&&c[owner].k===gm.round*10+gm.turn&&unit&&c[owner].hero===unit&&(unit.kw.includes('WIZARD')||unit.kw.includes('PRIEST')))bonus.v=(bonus.v||0)+1;});
 this.ghTacticsInit();
 this.say(`  Raising the Heat: furia J1=${g.fury[0]} J2=${g.fury[1]}`);};
P.ghStartRound=function(){const g=this.gh;simmering(g);if(g.plan===8&&!g.instability)g.instability=1;
 this.note('table2',{title:'Simmering Rage: dados de rabia = nivel de furia',rows:[['J1',g.rage[0]+' dados (furia '+g.fury[0]+')'],['J2',g.rage[1]+' dados (furia '+g.fury[1]+')']]},[0,1]);
};
P.ghEndRound=function(){endRound(this.gh);};
require('./gh_terrain.js');require('./gh_tactics.js');require('./gh_twists.js');

// ----- Fight Through the Pain (pasiva): antes de asignar daño a una unidad propia -----
// Fight Through the Pain (tarjeta GH + FAQ oficial «all at once»): «spend any number of rage dice. For each, reduce your fury level by 1, to a minimum of 0, THEN roll a dice»: se pueden gastar más dados que furia (la furia se queda en 0) y que daño; todos a la vez; también vale para el daño mortal de los 1 de Eruption of Fury (la tarjeta no lo excluye).
P.ghFightThroughPain=function(tgt,pool){const g=this.gh,p=tgt.owner;if(!g||g.rage[p]<=0||pool<=0||tgt.destroyed)return 0;
 const max=g.rage[p];const ag=this.agents[p];const opts=[];for(let i=0;i<=max;i++)opts.push(String(i));
 this.note('table2',{title:'Fight Through the Pain: '+tgt.name,rows:[['Daño por asignar',pool],['Dados de rabia',g.rage[p]],['Furia',g.fury[p]],['Cada dado gastado','−1 furia; tirada 3+ quita 1 de daño']]},[p]);
 const pick=ag.choose?ag.choose(this,'Fight Through the Pain: ¿cuántos dados de rabia gastas?',opts,{unit:tgt}):String(max);const n=Math.max(0,Math.min(max,parseInt(pick)||0));
 if(!n)return 0;const rolls=[];this._rec=this.humanSeats&&this.humanSeats.length?[]:null;for(let i=0;i<n;i++)rolls.push(this.roll(p,'rage'));
 if(this._rec)this.note('dice',{rec:this._rec,att:'',tgt:tgt.name,w:'Fight Through the Pain'},[0,1]);this._rec=null;
 const heal=fightThroughPain(g,p,n,rolls);this.say(`  Fight Through the Pain (${tgt.name}): ${n} dados, −${heal} daño; furia J${p+1}=${g.fury[p]}`);return Math.min(heal,pool);};
// ----- Eruption of Fury (Attack/Fight): unidad propia + enemigo en combate; elegir arma melee y gastar hasta 3 dados -----
const d3=g=>Math.ceil(g.rng.d6()/2);
// Eruption of Fury (tarjeta GH): «Once Per Turn (Army), End of Any Turn» — habilidad ATTACK/FIGHT propia (NO parte de la lucha de la unidad): al final de CUALQUIER turno (también el del rival) cada ejército puede usarla una vez. Declare: unidad amiga + unidad enemiga en combate con ella.
P.ghEruptionEnd=function(p){const g=this.gh;if(!g||g.rage[p]<=0)return;g.eruptUsed=g.eruptUsed||{};const k=this.round*10+this.turn+':'+p;if(g.eruptUsed[k])return;
 const cands=this.live(p).filter(u=>!u.destroyed&&!u.reserve&&u.models.length&&u.weapons.some(w=>w.k==='melee')&&this.enemiesInCombat(u).length);if(!cands.length)return;
 const ag=this.agents[p];const u=cands.length===1||!ag.pickUnits?cands[0]:(ag.pickUnits(this,p,cands,1,'Eruption of Fury')[0]||cands[0]);
 const tg=this.enemiesInCombat(u);const t=tg.length===1||!ag.fightTarget?tg[0]:(ag.fightTarget(this,u,tg)||tg[0]);
 const r0=g.rage[p];this.ghEruption(u,t,tg);if(g.rage[p]!==r0||u._eruptDone){g.eruptUsed[k]=1;u._atkTurn=this.round*10+this.turn;}};
P.ghEruption=function(u,t,tgs){const g=this.gh,p=u.owner;if(!g||g.rage[p]<=0||u.destroyed||!t||t.destroyed)return;
 const ws=u.weapons.filter(w=>w.k==='melee');if(!ws.length)return;const max=Math.min(3,g.rage[p]);const ag=this.agents[p];
 const opts=['0'];for(let i=1;i<=max;i++)opts.push(String(i));
 this.note('table2',{title:'Eruption of Fury: '+u.name+' vs '+t.name,rows:[['Dados de rabia',g.rage[p]],['Máximo a gastar',max],['6 sin modificar','D3 mortales a cada enemigo en combate; el rival sube furia +1'],['1 sin modificar','D3 mortales a '+u.name+' (sin ward)']]},[p]);
 const pk=ag.choose?ag.choose(this,'Eruption of Fury: ¿cuántos dados de rabia gastas?',opts,{unit:u}):String(max);const n=Math.max(0,Math.min(max,parseInt(pk)||0));if(!n)return;
 let w=ws[0];if(ws.length>1&&ag.choose){const lab=ws.map(x=>x.n);const wn=ag.choose(this,'Eruption of Fury: arma',lab,{unit:u});w=ws.find(x=>x.n===wn)||ws[0];}
 const m=u.models.find(mm=>t.models.some(tm=>require('./geom.js').gap(mm,tm)<3-1e-6));if(!m)return;
 const st=g;const rolls=[];st.rage[p]-=n;this._noCrit=true;this._hitLog=rolls;
 let pool=0;try{pool=this.attack(u,t,'melee',{plan:{ws:[w],entries:[{w,m,take:n}]}});}finally{this._noCrit=false;this._hitLog=null;}
 const six=rolls.filter(x=>x===6).length,one=rolls.filter(x=>x===1).length;st.rage[p]+=n;eruption(st,p,n,rolls); // contabiliza gasto y furia del rival
 this.applyDamage(t,pool,u);
 for(let i=0;i<six;i++)for(const e of this.enemiesInCombat(u))this.mortal(e,d3(this),u);
 for(let i=0;i<one;i++){const dm=d3(this);u.fx.push({k:'noWard',flag:true,until:'_eruption'});try{this.mortal(u,dm,u);}finally{u.fx=u.fx.filter(f=>f.until!=='_eruption');}}
 this.say(`  Eruption of Fury (${u.name}): ${n} dados, hits ${rolls.join(',')}; 6s=${six} 1s=${one}; furia J${2-p}=${st.fury[1-p]}`);};
// ----- Activate Place of Power (Once Per Turn (Army), Start of Any Turn) -----
P.ghPlaces=function(){return (this.terrain||[]).filter(T=>T.pop).map(T=>({x:T.cx,y:T.cy}));};
// Activate Place of Power (tarjeta GH): «within 3" of any Place of Power» = distancia a la HUELLA del terreno (no a su centro); Eruption of Fury: «each enemy unit in combat with the unit using this ability».
P.ghActivate=function(p){const g=this.gh;g.used=g.used||{};const k=this.round*10+this.turn;if(g.used[k+':'+p])return;const pl=this.ghPlaces();if(!pl.length)return;
 const G=require('./geom.js');const heroes=this.live(p).filter(u=>u.kw.includes('HERO')&&u.models.some(m=>this.terrain.some(T=>T.pop&&G.rectGapM(m,T)<=3+1e-9)));if(!heroes.length)return;
 const ag=this.agents[p];this.note('table2',{title:'Activate Place of Power',rows:[['Héroes a ≤3" de un Place of Power',heroes.map(h=>h.name).join(', ')],['1','D3 mortales al HÉROE'],['2+','Ignite Fury / Channel Wrath / Dizzying Rage']]},[p]);
 const yes=ag.choose?ag.choose(this,'Activate Place of Power: ¿activar?',['Sí','No'],{}):'Sí';if(yes!=='Sí')return;
 const hero=heroes.length===1||!ag.pickUnits?heroes[0]:ag.pickUnits(this,p,heroes,1,'Activate Place of Power')[0];
 g.used[k+':'+p]=1;this._rec=this.humanSeats&&this.humanSeats.length?[]:null;const r=this.roll(p,'place');if(this._rec)this.note('dice',{rec:this._rec,att:'',tgt:hero.name,w:'Activate Place of Power'},[0,1]);this._rec=null;
 g.instability=Math.min(6,(g.instability||1)+(g.plan===8?1:0)); // plan 8: cada uso suma 1 al nivel de inestabilidad (máx. 6), también si sale 1
 if(r===1){this.mortal(hero,d3(this),hero);this.say('  Activate Place of Power: 1 → D3 mortales al héroe');return;}
 const opts=['Ignite Fury'];if(hero.kw.includes('WIZARD')||hero.kw.includes('PRIEST'))opts.push('Channel Wrath');
 const c=ag.choose?ag.choose(this,'Activate Place of Power: elige efecto',opts,{unit:hero}):opts[0];
 if(c==='Channel Wrath'){g.channel=g.channel||{};g.channel[p]={k,hero};}else{ignite(g,p);}
 this.say(`  Activate Place of Power (${hero.name}): ${r} → ${c}; furia J${p+1}=${g.fury[p]} rabia=${g.rage[p]}`);};
