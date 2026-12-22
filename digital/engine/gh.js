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
function cellOf(x,y){const cx=Math.max(0,Math.min(3,Math.floor(x/CW))),cy=Math.max(0,Math.min(3,Math.floor(y/CH)));return [cx,cy];}
function terrAt(plan,x,y){const [cx,cy]=cellOf(x,y);return MAPS[plan].territory[cy][cx];}
// pares de objetivos (planes 4 y 7): mismo tipo de objetivo
function pairsOf(plan){const o=MAPS[plan].objectives,by={};for(const x of o)(by[x.type]=by[x.type]||[]).push(x);return Object.values(by).filter(a=>a.length===2);}
function makeObjectives(plan){return MAPS[plan].objectives.map((o,i)=>({id:i,x:o.x,y:o.y,type:o.type,name:TYPE_NAME[o.type],ctrl:null,gh:true}));}
// ---------- puntuación al final del turno de p (VP): s = {mine,theirs,objs,...} ----------
// ctx: {plan,round,p,objs(array vivos),ctrl(o)->0|1|null,start(o)->control al inicio del turno,units?,usedBack?,primary?,stable?(o),coveted?,terrain?}
function scorePlan(plan,ctx){
 const {p,objs,ctrl}=ctx;const mine=objs.filter(o=>ctrl(o)===p),theirs=objs.filter(o=>ctrl(o)===1-p);const parts={};let s=0;const add=(k,v)=>{if(v){parts[k]=(parts[k]||0)+v;s+=v;}};
 const std=()=>{if(mine.length>=1)add('≥1',3);if(mine.length>=2)add('≥2',3);if(mine.length>theirs.length)add('más',4);};
 switch(plan){
  case 1:case 6:case 11:std();break;
  case 2:if(mine.length>=1)add('≥1',3);if(mine.length>=2)add('≥2',3);
   if(ctx.round===1){if(mine.length>theirs.length)add('más',4);}else if(mine.some(o=>ctx.start(o)===1-p))add('quitado',4);break;
  case 3:std();{const n=objs.length;if(n<=1&&ctx.terrainInEnemy&&ctx.terrainInEnemy(p)>=1)add('terreno',3);if(n===0&&ctx.terrainCtl&&ctx.terrainCtl(p)>ctx.terrainCtl(1-p))add('terrenos',7);}break;
  case 4:if(mine.length>=1)add('≥1',3);if(mine.length>=2)add('≥2',3);if(pairsOf(4).length===0?false:pairsOf(4).some(pr=>pr.every(o=>ctrl(o)===p)))add('par',4);break;
  case 5:{const t=ctx.coveted;if(mine.length>=1)add('≥1',3);if(t&&t.length&&t.every(o=>ctrl(o)===p))add('par codiciado',3);if(mine.length>theirs.length)add('más',4);}break;
  case 7:if(mine.length>=1)add('≥1',3);if(pairsOf(7).some(pr=>pr.every(o=>ctrl(o)===p)))add('par',3);if(mine.length>theirs.length)add('más',4);break;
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
function fightThroughPain(st,p,spend,rolls){const n=Math.min(spend,st.rage[p],st.fury[p]);st.rage[p]-=n;st.fury[p]=Math.max(0,st.fury[p]-n);let heal=0;for(const r of rolls.slice(0,n))if(r>=3)heal++;return heal;}
// Eruption of Fury: rolls = tiradas de impactar sin modificar; devuelve {mortalFoe: nº de seises (D3 cada uno a cada enemigo en combate), selfD3: nº de unos, fury rival +seises}
function eruption(st,p,spend,rolls){const n=Math.min(3,spend,st.rage[p]);st.rage[p]-=n;const r=rolls.slice(0,n);const six=r.filter(x=>x===6).length,one=r.filter(x=>x===1).length;st.fury[1-p]=Math.min(FURY_MAX,st.fury[1-p]+six);return {n,six,one};}
module.exports={MAPS,TERR,NAMES,TYPE_NAME,W,H,CW,CH,OBJ_R,cellOf,terrAt,pairsOf,makeObjectives,scorePlan,FURY_MAX,fury0,ignite,simmering,endRound,fightThroughPain,eruption};
// ---------- integración con el motor ----------
const {Game}=require('./game.js');const P=Game.prototype;
const rectDist=(pt,x0,y0,x1,y1)=>{const dx=Math.max(x0-pt.x,0,pt.x-x1),dy=Math.max(y0-pt.y,0,pt.y-y1);return Math.hypot(dx,dy);};
P.ghSetup=function(plan,att){const cfg=this.cfg;cfg.gh=plan;const cls=p=>p===cfg.attacker?'A':'D';
 const tr=MAPS[plan].territory;const cells=c=>{const L=[];for(let cy=0;cy<4;cy++)for(let cx=0;cx<4;cx++)if(tr[cy][cx]===c)L.push([cx*CW,cy*CH,(cx+1)*CW,(cy+1)*CH]);return L;};
 cfg.territory=p=>{const c=cls(p);return pt=>terrAt(plan,pt.x,pt.y)===c;};
 cfg.distTo=q=>{const L=cells(cls(q));return pt=>L.reduce((m,r)=>Math.min(m,rectDist(pt,...r)),1e9);};
 cfg.terrPoly=[0,1].map(p=>cells(cls(p)).map(r=>[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]]));
 cfg.mapName='gh'+plan;cfg.terrOwner='A';
 cfg.map={objectives:makeObjectives(plan)};this.objectives=cfg.map.objectives.map(o=>({...o}));
 this.gh={plan,fury:[0,0],rage:[0,0],attacker:cfg.attacker};};
P.ghScore=function(){this.updateControl();const g=this.gh,p=this.active;const start=o=>o._startCtrl;
 const r=scorePlan(g.plan,{plan:g.plan,p,round:this.round,objs:this.objectives,ctrl:o=>o.ctrl,start,stable:o=>o.stable!==false,coveted:this.ghCoveted?this.ghCoveted():null,primary:this.ghPrimary?this.ghPrimary():null,usedBack:this._usedBack&&this._usedBack[p]});
 this._vpParts={obj:r.vp,twist:0,tact:0,gh:r.parts};this.vp[p]+=r.vp;this.say(`  VP J${p+1} (GH ${g.plan}): +${r.vp} ${JSON.stringify(r.parts)} → ${this.vp.join('-')}`);return r.vp;};

// ---------- temporada 2026-27 en la partida ----------
P.ghStart=function(){const g=this.gh,att=this.cfg.attacker;g.fury=[fury0(0,att),fury0(1,att)];g.rage=[0,0];
 this.note('table2',{title:'Raising the Heat: nivel de furia inicial',rows:[['Atacante (J'+(att+1)+')',g.fury[att]],['Defensor (J'+(2-att)+')',g.fury[1-att]]]},[0,1]);
 this.say(`  Raising the Heat: furia J1=${g.fury[0]} J2=${g.fury[1]}`);};
P.ghStartRound=function(){const g=this.gh;simmering(g);
 this.note('table2',{title:'Simmering Rage: dados de rabia = nivel de furia',rows:[['J1',g.rage[0]+' dados (furia '+g.fury[0]+')'],['J2',g.rage[1]+' dados (furia '+g.fury[1]+')']]},[0,1]);
};
P.ghEndRound=function(){endRound(this.gh);};
