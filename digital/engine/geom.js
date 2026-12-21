// Geometría: peanas circulares, distancias borde a borde, coherencia, control de objetivos
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const gap=(a,b)=>Math.max(0,dist(a,b)-a.r-b.r);          // distancia entre peanas
const unitGap=(A,B)=>{let m=1e9;for(const a of A.models)for(const b of B.models){const g=gap(a,b);if(g<m)m=g;}return m;};
const within=(A,B,d)=>unitGap(A,B)<=d+1e-9;
// FAQ Core 7.0: un modelo en contacto que retrocede 3" ya no está en combate ⇒ el combat range es ESTRICTO (<3" de borde a borde)
const withinC=(A,B)=>unitGap(A,B)<3-1e-6;
const modelWithinPoint=(m,p,d)=>Math.max(0,dist(m,p)-m.r)<=d+1e-9;
// segmento círculo (para terreno rectangular): línea entre dos puntos cruza rectángulo
function segHitsRect(a,b,R){
 let t0=0,t1=1,dx=b.x-a.x,dy=b.y-a.y;
 const clip=(p,q)=>{if(p===0)return q>=0;const r=q/p;if(p<0){if(r>t1)return false;if(r>t0)t0=r;}else{if(r<t0)return false;if(r<t1)t1=r;}return true;};
 return clip(-dx,a.x-R.x0)&&clip(dx,R.x1-a.x)&&clip(-dy,a.y-R.y0)&&clip(dy,R.y1-a.y)&&t0<=t1;}
// coherencia: cada modelo a ≤1/2" (horizontal) de otro (≥7 modelos: de 2)
function coherent(U){const M=U.models;const CR=(U.coh||0.5)+1e-9;if(M.length<=1)return true;const need=M.length>=7?2:1;
 const adj=M.map((m,i)=>M.reduce((c,o,j)=>c+(i!==j&&gap(m,o)<=CR?1:0),0));
 if(adj.some(c=>c<need))return false;
 const seen=new Set([0]),q=[0];while(q.length){const i=q.pop();M.forEach((o,j)=>{if(!seen.has(j)&&gap(M[i],o)<=CR){seen.add(j);q.push(j);}});}
 return seen.size===M.length;}
// disposición compacta (anillos) de n modelos de radio r alrededor de (cx,cy)
function formation(n,r,cx,cy,cols){const out=[];if(n===0)return out;if(cols){const st=2*r+0.05;const c=Math.min(n,cols),rows=Math.ceil(n/c);for(let i=0;i<n;i++)out.push({x:cx+((i%c)-(c-1)/2)*st,y:cy+(Math.floor(i/c)-(rows-1)/2)*st,r});if(coherent({models:out}))return out;out.length=0;} // la cuadrícula debe ser coherente (Core 15.1); si no, retícula hexagonal
 // Coherencia (Core 15.1): cada modelo a ≤½" de otro (≥7 modelos: de al menos 2). Retícula hexagonal compacta; cada modelo nuevo toca a ≥2 ya colocados (el primero y el segundo, a 1).
 const step=2*r+0.05,h=step*Math.sqrt(3)/2;const key=(a,b)=>a+','+b;const pos=(a,b)=>({x:(a+b/2)*step,y:b*h});const placed=[{a:0,b:0}],set=new Set([key(0,0)]);
 const NB=[[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]];
 while(placed.length<n){let best=null;const seen=new Set();
  for(const q of placed)for(const [da,db] of NB){const a=q.a+da,b=q.b+db,k=key(a,b);if(set.has(k)||seen.has(k))continue;seen.add(k);
   const cnt=NB.reduce((c,[x,y])=>c+(set.has(key(a+x,b+y))?1:0),0);const p=pos(a,b);const d=Math.hypot(p.x,p.y);
   const need=placed.length>=2?2:1;if(cnt<need)continue;const sc=cnt*100-d;if(!best||sc>best.sc)best={a,b,sc};}
  if(!best){const q=placed[placed.length-1];best={a:q.a+1,b:q.b};}placed.push(best);set.add(key(best.a,best.b));}
 const P=placed.map(q=>pos(q.a,q.b));const mx=P.reduce((s,q)=>s+q.x,0)/n,my=P.reduce((s,q)=>s+q.y,0)/n;
 for(const q of P)out.push({x:cx+q.x-mx,y:cy+q.y-my,r});return out;}

// ---- Objetivos con forma (círculo {x,y,r} o rectángulo girado {x,y,w,h,rot}) ----
// distancia de un punto a la forma del objetivo (0 si está dentro). Un modelo está sobre el objetivo (total o parcialmente) si objDist(o,m.x,m.y)-m.r<=0.
function objDist(o,px,py){
 if(!o.w){return Math.max(0,Math.hypot(px-o.x,py-o.y)-(o.r||2));}
 const c=Math.cos(o.rot||0),s=Math.sin(o.rot||0),dx=px-o.x,dy=py-o.y,lx=dx*c+dy*s,ly=-dx*s+dy*c;
 return Math.hypot(Math.max(Math.abs(lx)-o.w/2,0),Math.max(Math.abs(ly)-o.h/2,0));}
// esquinas de un objetivo rectangular (orden horario en coordenadas de tablero)
function objCorners(o){if(!o.w)return [];const c=Math.cos(o.rot||0),s=Math.sin(o.rot||0);
 return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>({x:o.x+a*o.w/2*c-b*o.h/2*s,y:o.y+a*o.w/2*s+b*o.h/2*c}));}
// puntos del contorno del objetivo (para comprobar «wholly within»): circulo en 16 puntos, rectángulo en esquinas y aristas
function objOutline(o){if(!o.w){const out=[];for(let i=0;i<16;i++){const a=i*Math.PI/8;out.push({x:o.x+(o.r||2)*Math.cos(a),y:o.y+(o.r||2)*Math.sin(a)});}return out;}
 const K=objCorners(o),out=[];for(let i=0;i<4;i++){const a=K[i],b=K[(i+1)%4];for(let t=0;t<8;t++)out.push({x:a.x+(b.x-a.x)*t/8,y:a.y+(b.y-a.y)*t/8});}return out;}
const _segD=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy;let t=L?((p.x-a.x)*dx+(p.y-a.y)*dy)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p.x-(a.x+t*dx),p.y-(a.y+t*dy));};
const _inPoly=(p,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){if((P[i].y>p.y)!==(P[j].y>p.y)&&p.x<(P[j].x-P[i].x)*(p.y-P[i].y)/(P[j].y-P[i].y)+P[i].x)c=!c;}return c;};
// distancia entre un rectángulo alineado R={x0,y0,x1,y1} y la forma del objetivo (0 si se tocan o solapan)
function rectObjDist(R,o){
 if(!o.w){const dx=Math.max(R.x0-o.x,0,o.x-R.x1),dy=Math.max(R.y0-o.y,0,o.y-R.y1);return Math.max(0,Math.hypot(dx,dy)-(o.r||2));}
 const A=[{x:R.x0,y:R.y0},{x:R.x1,y:R.y0},{x:R.x1,y:R.y1},{x:R.x0,y:R.y1}],B=objCorners(o);
 if(A.some(p=>_inPoly(p,B))||B.some(p=>_inPoly(p,A)))return 0;
 let m=1e9;for(const p of A)for(let i=0;i<4;i++)m=Math.min(m,_segD(p,B[i],B[(i+1)%4]));for(const p of B)for(let i=0;i<4;i++)m=Math.min(m,_segD(p,A[i],A[(i+1)%4]));
 // aristas que se cruzan sin vértice dentro
 const cross=(a,b,c,d)=>{const o1=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x),o2=(b.x-a.x)*(d.y-a.y)-(b.y-a.y)*(d.x-a.x),o3=(d.x-c.x)*(a.y-c.y)-(d.y-c.y)*(a.x-c.x),o4=(d.x-c.x)*(b.y-c.y)-(d.y-c.y)*(b.x-c.x);return o1*o2<0&&o3*o4<0;};
 for(let i=0;i<4;i++)for(let j=0;j<4;j++)if(cross(A[i],A[(i+1)%4],B[j],B[(j+1)%4]))return 0;
 return m;}
module.exports={withinC,dist,gap,unitGap,within,modelWithinPoint,segHitsRect,coherent,formation,objDist,objCorners,objOutline,rectObjDist};
