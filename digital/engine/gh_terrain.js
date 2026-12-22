'use strict';
// Terreno GH: piezas del mod de Poro (bolsas «N. Nombre del plan»), huellas = tamaño real de la malla × escala del mod, giradas (se usa su caja envolvente alineada a ejes).
// Límites (documentados en el oráculo): fichas «Obscuring» (token) = 2,0"×escala sin verificar; orientación del terreno respecto al mapa elegida por mejor ajuste con los iconos de la foto (incierta en planes 1,2,3,11).
const fs=require('fs'),path=require('path');
const {Game}=require('./game.js');const P=Game.prototype;
const T2=JSON.parse(fs.readFileSync(path.join(__dirname,'gh_terrain2.json')));const OR=JSON.parse(fs.readFileSync(path.join(__dirname,'gh_orient.json')));
function pieces(plan){const o=OR[plan];const out=[];
 for(const p of T2[plan]){if(p.w<2&&p.d<2)continue; // marcadores diminutos
  const g=p.glb.slice(0,3);const isPoP=g==='028'||g==='045';const obscuring=p.kind==='Obscuring';
  if(g==='034'&&p.kind==='Custom_Model')continue; // objetivo/marcador sin tipo de terreno
  let x=p.x,y=p.y;if(o==='fx')x=60-x;else if(o==='fy')y=44-y;else if(o==='r180'){x=60-x;y=44-y;}
  const a=p.rot*Math.PI/180,hx=Math.abs(p.w/2*Math.cos(a))+Math.abs(p.d/2*Math.sin(a)),hy=Math.abs(p.w/2*Math.sin(a))+Math.abs(p.d/2*Math.cos(a));
  out.push({x0:x-hx,x1:x+hx,y0:y-hy,y1:y+hy,cx:x,cy:y,kind:isPoP?'Place of Power':obscuring?'Obscuring':(p.kind==='Area Terrain'?'Area Terrain':'Obstacle'),obscuring,pop:isPoP,large:p.h>0.05,noCover:isPoP,faction:false,h:p.h});}
 return out;}
P.ghSetupTerrain=function(){this.terrain=pieces(this.cfg.gh);this.say(`  Terreno GH ${this.cfg.gh}: ${this.terrain.length} piezas del mod`);};
// control de un elemento de terreno (Core 32.3): puntuación de control de las unidades con algún modelo a ≤3"; cada unidad disputa 1 elemento (el más cercano)
P.ghTerrainCtl=function(T){const s=[0,0];for(const u of this.live()){let best=null,bd=1e9;for(const F of this.terrain){const d=Math.min(...u.models.map(m=>Math.hypot(Math.max(F.x0-m.x,0,m.x-F.x1),Math.max(F.y0-m.y,0,m.y-F.y1))-m.r));if(d<bd){bd=d;best=F;}}
  if(best===T&&bd<=3)s[u.owner]+=Math.max(1,this.ctlOf(u));}
 return s[0]>s[1]?0:s[1]>s[0]?1:-1;};
P.ghTerrainCtlCount=function(p,inEnemyOnly){return this.terrain.filter(T=>!T.faction&&this.ghTerrainCtl(T)===p&&(!inEnemyOnly||this.cfg.territory(1-p)({x:T.cx,y:T.cy}))).length;};
module.exports={pieces};
