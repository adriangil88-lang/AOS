'use strict';
const NS=360;
// ---- independiente ----
const isOv=m=>m.bx!==undefined&&m.bz!==undefined&&Math.abs(m.bx-m.bz)>1e-9;
function ax(m){return isOv(m)?[m.bx,m.bz]:[m.r,m.r];}
function pt(m,t){const [a,b]=ax(m),th=m.th||0,c=Math.cos(th),s=Math.sin(th);const u=a*Math.cos(t),v=b*Math.sin(t);return [m.x+u*c+v*s,m.y-u*s+v*c];}
function contorno(m){const out=[];for(let i=0;i<NS;i++)out.push(pt(m,2*Math.PI*i/NS));return out;}
function inside(m,x,y){const [a,b]=ax(m),th=m.th||0,c=Math.cos(th),s=Math.sin(th);const dx=x-m.x,dy=y-m.y;const u=dx*c-dy*s,v=dx*s+dy*c;return (u*u)/(a*a)+(v*v)/(b*b)<=1+1e-12;}
function distSeg(P,Q,R){// distancia del punto P al segmento QR
 const ex=R[0]-Q[0],ey=R[1]-Q[1],L=ex*ex+ey*ey;let t=L?((P[0]-Q[0])*ex+(P[1]-Q[1])*ey)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(P[0]-Q[0]-ex*t,P[1]-Q[1]-ey*t);}
function dContornos(A,B){const ca=contorno(A),cb=contorno(B);let best=1e18;
 for(let i=0;i<NS;i++){const p=ca[i];for(let j=0;j<NS;j++){const q=cb[j],q2=cb[(j+1)%NS];const d=distSeg(p,q,q2);if(d<best)best=d;}}
 for(let j=0;j<NS;j++){const p=cb[j];for(let i=0;i<NS;i+=1){const q=ca[i],q2=ca[(i+1)%NS];const d=distSeg(p,q,q2);if(d<best)best=d;}}return best;}
function gapI(A,B){// círculo-círculo exacto por fórmula; si no, contornos
 if(!isOv(A)&&!isOv(B))return Math.max(0,Math.hypot(A.x-B.x,A.y-B.y)-A.r-B.r);
 if(Math.hypot(A.x-B.x,A.y-B.y)>A.r+B.r+0.0001){const dc=Math.hypot(A.x-B.x,A.y-B.y);
  // descarte por cotas: gap ≥ dc−rA−rB
  if(dc-A.r-B.r>40)return dc-A.r-B.r;}
 if(inside(A,B.x,B.y)||inside(B,A.x,A.y))return 0;
 // ¿algún punto del contorno de uno está dentro del otro?
 for(const p of contorno(A))if(inside(B,p[0],p[1]))return 0;for(const p of contorno(B))if(inside(A,p[0],p[1]))return 0;
 return dContornos(A,B);}
function overlapI(A,B){if(Math.hypot(A.x-B.x,A.y-B.y)>=A.r+B.r)return false;
 // interiores que se cortan más de 1e-6": un punto de un contorno dentro del otro con margen
 const grow=(m,e)=>({...m,bx:m.bx!==undefined?m.bx-e:undefined,bz:m.bz!==undefined?m.bz-e:undefined,r:m.r-e});
 const a=grow(A,1e-6),b=grow(B,1e-6);return gapI(a,b)===0&&(inside(a,B.x,B.y)||inside(b,A.x,A.y)||contorno(a).some(p=>inside(b,p[0],p[1]))||contorno(b).some(p=>inside(a,p[0],p[1])));}
function ptGapI(m,x,y){if(inside(m,x,y))return 0;let best=1e18;const c=contorno(m);for(let i=0;i<NS;i++)best=Math.min(best,distSeg([x,y],c[i],c[(i+1)%NS]));return best;}
function extI(m){let hx=0,hy=0;for(const p of contorno(m)){hx=Math.max(hx,Math.abs(p[0]-m.x));hy=Math.max(hy,Math.abs(p[1]-m.y));}return [hx,hy];}

module.exports={isOv,ax,pt,contorno,inside,gapI,overlapI,ptGapI,extI};
