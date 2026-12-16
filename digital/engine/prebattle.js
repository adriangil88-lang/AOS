'use strict';
// Secuencia PRE-BATALLA del battleplan Fire and Jade (libro Spearhead p55):
// 1. Roll-off: el ganador elige quién es atacante y quién defensor.
// 2. El atacante elige su habilidad de regimiento y su mejora; luego el defensor.
// 3. El defensor elige el lado del campo: Aqshy o Ghyran (decide el mazo de twists).
// 4. El defensor elige 1 de los mapas de despliegue y qué territorio es de cada jugador.
// 5. (terreno y despliegue: terrain.js) · Ronda 1: el atacante decide quién juega primero (turn.js).
const fs=require('fs'),path=require('path');const {Game}=require('./game.js');const P=Game.prototype;
const MAPDATA=JSON.parse(fs.readFileSync(path.join(__dirname,'..','data_maps.json')));const MAPS=MAPDATA.maps,BOARDS=MAPDATA.boards||{};
// Territorio A/B de cada mapa (Spearhead p55): horizontal = mitad superior/inferior; diagonal = lado superior-izquierdo/inferior-derecho de la diagonal (0,22)-(30,0).
const TERR={horizontal:{A:pt=>pt.y<11,B:pt=>pt.y>11},diagonal:{A:pt=>pt.x/30+pt.y/22<1,B:pt=>pt.x/30+pt.y/22>1}};
// distancia con signo a la frontera entre territorios (positivo hacia B): horizontal y=11; diagonal x/30+y/22=1
const SD={horizontal:pt=>pt.y-11,diagonal:pt=>(pt.x/30+pt.y/22-1)/Math.sqrt(1/900+1/484)};
const NAMES={horizontal:'Mapa horizontal',diagonal:'Mapa diagonal'};
const TN={horizontal:{A:'Territorio A (arriba)',B:'Territorio B (abajo)'},diagonal:{A:'Territorio A (arriba-izquierda)',B:'Territorio B (abajo-derecha)'}};
// polígonos (para dibujar): territorio A/B de cada mapa
const POLY={horizontal:{A:[[0,0],[30,0],[30,11],[0,11]],B:[[0,11],[30,11],[30,22],[0,22]]},diagonal:{A:[[0,0],[30,0],[0,22]],B:[[30,0],[30,22],[0,22]]}};
P.setMap=function(mapName,own){ // own: 'A'|'B' = territorio del DEFENSOR
 const cfg=this.cfg,def=cfg.defender;const t=TERR[mapName];
 cfg.mapName=mapName;cfg.terrOwner=own;const bd=BOARDS[cfg.twist||'Aqshy'];cfg.board=bd||null;cfg.map=bd?{...MAPS[mapName],objectives:bd.objectives.map(o=>({...o}))}:MAPS[mapName];
 cfg.territory=p=>t[p===def?own:(own==='A'?'B':'A')];
 const side=q=>q===def?own:(own==='A'?'B':'A');cfg.distTo=q=>{const A=side(q)==='A',sd=SD[mapName];return pt=>{const v=sd(pt);return Math.max(0,A?v:-v);};};
 cfg.terrPoly=[0,1].map(p=>POLY[mapName][p===def?own:(own==='A'?'B':'A')]);
 this.objectives=cfg.map.objectives.map((o,i)=>({...o,id:i,ctrl:null}));};
P.prebattle=function(info){ // info[p]={regs:[nombres],enhs:[nombres]}; cfg.pre={reg:[..],enh:[..],attacker,map,own,realm} fuerza decisiones (tests)
 const cfg=this.cfg,ag=this.agents,F=cfg.pre||{};
 const ch=(p,name,list)=>{if(list.length<=1)return list[0];const a=ag[p];return a.choose?a.choose(this,name,list,{}):list[0];};
 // 1. roll-off
 let a,b,rec;do{a=this.rng.d6();b=this.rng.d6();rec=[{k:'rolloff',v:a},{k:'rolloff',v:b}];
  if(a===b)this.note('table2',{title:'Pre-batalla · roll-off (empate: se repite)',rows:[['J1',a],['J2',b]]},[0,1]);}while(a===b);
 const w=a>b?0:1;
 this.note('table2',{title:'Pre-batalla · roll-off: el ganador elige atacante o defensor',rows:[['J1',a],['J2',b],['Gana','Jugador '+(w+1)]]},[0,1]);
 this.note('dice',{rec,att:'',tgt:'',w:'Roll-off'},[0,1]);
 let att;if(F.attacker!==undefined)att=F.attacker;else{const c=ch(w,'Eres el ganador del roll-off: ¿atacante o defensor?',['Atacante','Defensor']);att=c==='Atacante'?w:1-w;}
 const def=1-att;cfg.attacker=att;cfg.defender=def;this.say(`  Pre-batalla: roll-off ${a}-${b}; atacante J${att+1}, defensor J${def+1}`);
 // 2. regimiento y mejora: atacante, luego defensor
 this.regimentPick=this.regimentPick||[null,null];this.enhPick=this.enhPick||[null,null];
 for(const p of [att,def]){
  if(F.reg&&F.reg[p])this.regimentPick[p]=F.reg[p];else this.regimentPick[p]=ch(p,'Elige tu habilidad de regimiento',info[p].regs);
  if(F.enh&&F.enh[p])this.enhPick[p]=F.enh[p];else this.enhPick[p]=ch(p,'Elige la mejora de tu general',info[p].enhs);
  this.say(`  J${p+1}: regimiento «${this.regimentPick[p]}», mejora «${this.enhPick[p]}»`);}
 // 3. lado del campo (mazo de twists)
 if(!cfg.twist||F.realm){cfg.twist=F.realm||ch(def,'Defensor: ¿en qué lado del campo se lucha?',['Aqshy','Ghyran']);}
 this.say(`  Lado del campo: ${cfg.twist}`);
 // 4. mapa y territorio
 const mn=F.map||ch(def,'Defensor: elige el mapa de despliegue',['horizontal','diagonal'].map(m=>NAMES[m]));
 const mapName=mn==='horizontal'||mn==='diagonal'?mn:(mn===NAMES.diagonal?'diagonal':'horizontal');
 let own=F.own;if(!own){const t=ch(def,'Defensor: elige tu territorio',[TN[mapName].A,TN[mapName].B]);own=t===TN[mapName].B?'B':'A';}
 this.setMap(mapName,own);this.say(`  Mapa ${mapName}; el defensor (J${def+1}) toma el territorio ${own}`);};
// Geometría genérica para la IA: profundidad (distancia al territorio enemigo) de cada punto de MI territorio, en cuadrícula de 1".
P.depthGrid=function(p){const key=this.cfg.mapName+this.cfg.terrOwner+'/'+this.cfg.defender+'/'+p;this._dg=this._dg||{};if(this._dg[key])return this._dg[key];
 const ter=this.cfg.territory(p),dt=this.cfg.distTo(1-p);const d=[];let mx=0;
 for(let x=0;x<=30;x++){d[x]=[];for(let y=0;y<=22;y++){const pt={x,y};if(!ter(pt)){d[x][y]=-1;continue;}const v=dt(pt);d[x][y]=v;if(v>mx)mx=v;}}
 return this._dg[key]={d,mx};};
// Punto aleatorio de mi territorio cerca de (x, profundidad dep) con holgura j; rng = this.rng
P.zonePoint=function(p,x0,dep,j){const {d,mx}=this.depthGrid(p);let best=null;
 for(let k=0;k<40;k++){const x=Math.max(1,Math.min(29,x0+(this.rng.next()-0.5)*2*j)),y=1+this.rng.next()*20;const v=d[Math.round(x)][Math.round(y)];if(v<0)continue;best=best||{x,y};if(Math.abs(v-dep)<=1+0.4*j)return{x,y};}
 return best||{x:1+this.rng.next()*28,y:1+this.rng.next()*20};};
module.exports={MAPS,TERR,POLY};
