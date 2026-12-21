'use strict';
// VISIBILIDAD 3D (Core 6.0): «A target model is visible to another model if you can draw a straight line through the air (horizontal, diagonal or vertical) from ANY POINT on the observing model
// to ANY POINT on the target model that does not intersect any objects except for other models in the observing model's unit.» Los modelos (de ambos ejércitos y los amigos de otras unidades) bloquean.
// Cada miniatura es un mapa de alturas por columna (mín/máx de y por celda de 0,1") rasterizado de la malla ORIGINAL del mod (engine/heights.json, tools/mk_heights.py); la línea se marcha por las celdas.
const HJ=require('./heights.json');
const b64=s=>{if(typeof Buffer!=='undefined'){const b=Buffer.from(s,'base64');const u=new Uint8Array(b.length);u.set(b);return new Uint16Array(u.buffer);}const bin=atob(s),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new Uint16Array(u.buffer);};
let BYNAME=null;
function byName(){if(BYNAME)return BYNAME;BYNAME={};for(const nn in HJ)for(const u in HJ[nn])if(!BYNAME[u])BYNAME[u]=HJ[nn][u];return BYNAME;}
function decode(v){if(v._d)return v._d;const lo=b64(v.lo),hi=b64(v.hi),N=v.N,c=v.c,S=v.S,H=v.H/100;
 let top=null,mnx=null,mxx=null,mnz=null,mxz=null;
 for(let iz=0;iz<N;iz++)for(let ix=0;ix<N;ix++){const k=iz*N+ix,h=hi[k];if(!h)continue;const p={ix,iz,h:h/100};
  if(!top||p.h>top.h)top=p;
  if(!mnx||ix<mnx.ix||(ix===mnx.ix&&p.h>mnx.h))mnx=p;if(!mxx||ix>mxx.ix||(ix===mxx.ix&&p.h>mxx.h))mxx=p;
  if(!mnz||iz<mnz.iz||(iz===mnz.iz&&p.h>mnz.h))mnz=p;if(!mxz||iz>mxz.iz||(iz===mxz.iz&&p.h>mxz.h))mxz=p;}
 const P=(p,f)=>[-S+(p.ix+.5)*c,p.h*f,-S+(p.iz+.5)*c];
 const pts=top?[P(top,1)]:[[0,H||1,0]];for(const p of [mnx,mxx,mnz,mxz])if(p)pts.push(P(p,1));for(const p of [mnx,mxx,mnz,mxz])if(p)pts.push(P(p,0.5));
 return v._d={lo,hi,N,c,S,H,pts};}
// malla (variante por índice de modelo) de una unidad; null si la unidad no tiene malla (unidades de prueba)
function meshOf(u,i){const vs=byName()[u.name];if(!vs)return null;return decode(vs[i%vs.length]);}
const solid=(d,x,y,z)=>{const ix=Math.floor((x+d.S)/d.c),iz=Math.floor((z+d.S)/d.c);if(ix<0||iz<0||ix>=d.N||iz>=d.N)return false;const k=iz*d.N+ix,h=d.hi[k];if(!h)return false;const yy=y*100;return yy>=d.lo[k]-1&&yy<=h+1;};
// ¿el segmento P→Q (3D, pulgadas) corta el volumen de la miniatura d centrada en (cx,cz)?
// th = guiñada del modelo (la malla se gira con la peana: el frente local +z apunta a (sin th, cos th) en el tablero); se lleva el segmento al sistema local de la malla
function segHits(d,cx,cz,P,Q,th){const c=Math.cos(th||0),sn=Math.sin(th||0),ox=P[0]-cx,oz=P[2]-cz,ex=Q[0]-P[0],ez=Q[2]-P[2];
 const o=[ox*c-oz*sn,P[1],ox*sn+oz*c],e=[ex*c-ez*sn,Q[1]-P[1],ex*sn+ez*c];let t0=0,t1=1;
 const lim=[[-d.S,d.S],[0,d.H+0.02],[-d.S,d.S]];
 for(let a=0;a<3;a++){if(Math.abs(e[a])<1e-12){if(o[a]<lim[a][0]||o[a]>lim[a][1])return false;continue;}let ta=(lim[a][0]-o[a])/e[a],tb=(lim[a][1]-o[a])/e[a];if(ta>tb){const t=ta;ta=tb;tb=t;}if(ta>t0)t0=ta;if(tb<t1)t1=tb;if(t0>t1)return false;}
 const L=Math.hypot(e[0],e[1],e[2])*(t1-t0),n=Math.max(1,Math.ceil(L/0.05));
 for(let k=0;k<=n;k++){const t=t0+(t1-t0)*k/n;if(solid(d,o[0]+e[0]*t,o[1]+e[1]*t,o[2]+e[2]*t))return true;}return false;}
function allBlockers(g,A,B){const out=[];if(process.env.AOS_NO_MODEL_LOS)return out; // solo para sondas de habilidades (oracle3): ahí las demás unidades del ejército están apiladas en una fila que taparía la línea; la visibilidad 3D se prueba en oracle5
 for(const u of g.units){if(u.destroyed||u.reserve||!u.models.length)continue;
  if((u!==A&&A.id&&u.id===A.id)||(u!==B&&B.id&&u.id===B.id))continue; // versión «de prueba» (posición hipotética) de la misma unidad: la real no cuenta
  for(let i=0;i<u.models.length;i++){const d=meshOf(u,i);if(d)out.push({u,i,m:u.models[i],d});}}
 for(const P of [A,B])if(P.models&&!g.units.includes(P)&&P.name)for(let i=0;i<P.models.length;i++){const d=meshOf(P,i);if(d)out.push({u:P,i,m:P.models[i],d});}return out;}
function samples(u,i,m){const d=u.name?meshOf(u,i):null;return d?d.pts:[[0,1,0]];}
// ¿ve el modelo a (de la unidad A, índice ai) al modelo b (de B, índice bi)? blk = bloqueadores (modelos de todas las unidades)
function pairClear(A,a,ai,B,b,bi,blk,full){
 const pa=samples(A,ai,a),pb=samples(B,bi,b),na=full?pa.length:1,nb=full?pb.length:1,ca=Math.cos(a.th||0),sa=Math.sin(a.th||0),cb=Math.cos(b.th||0),sb=Math.sin(b.th||0);
 const L=Math.hypot(b.x-a.x,b.y-a.y)||1e-9,ux=(b.x-a.x)/L,uy=(b.y-a.y)/L,reach=(pa===pb?0:1)*0+Math.max(...(pa.map(p=>Math.hypot(p[0],p[2]))),0)+Math.max(...(pb.map(p=>Math.hypot(p[0],p[2]))),0);
 const near=[];for(const k of blk){if(k.u===A||k.m===b)continue;const dx=k.m.x-a.x,dy=k.m.y-a.y,t=dx*ux+dy*uy,px=Math.max(-1,Math.min(L+1,t)),cx=a.x+ux*px,cy=a.y+uy*px;if(Math.hypot(k.m.x-cx,k.m.y-cy)<=k.d.S*1.5+reach*0.5+1)near.push(k);}
 if(!near.length)return true;
 for(let i=0;i<na;i++)for(let j=0;j<nb;j++){const P=[a.x+pa[i][0]*ca+pa[i][2]*sa,pa[i][1],a.y-pa[i][0]*sa+pa[i][2]*ca],Q=[b.x+pb[j][0]*cb+pb[j][2]*sb,pb[j][1],b.y-pb[j][0]*sb+pb[j][2]*cb];let hit=false;
  for(const k of near){if(segHits(k.d,k.m.x,k.m.y,P,Q,k.m.th)){hit=true;break;}}if(!hit)return true;}
 return false;}
module.exports={meshOf,allBlockers,pairClear,segHits,decode,byName};
