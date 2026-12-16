// Geometría: peanas circulares, distancias borde a borde, coherencia, control de objetivos
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const gap=(a,b)=>Math.max(0,dist(a,b)-a.r-b.r);          // distancia entre peanas
const unitGap=(A,B)=>{let m=1e9;for(const a of A.models)for(const b of B.models){const g=gap(a,b);if(g<m)m=g;}return m;};
const within=(A,B,d)=>unitGap(A,B)<=d+1e-9;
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
function formation(n,r,cx,cy,cols){const out=[];if(n===0)return out;if(cols){const st=2*r+0.05;const c=Math.min(n,cols),rows=Math.ceil(n/c);for(let i=0;i<n;i++)out.push({x:cx+((i%c)-(c-1)/2)*st,y:cy+(Math.floor(i/c)-(rows-1)/2)*st,r});return out;}const step=2*r+0.05;let ring=0,placed=0;out.push({x:cx,y:cy,r});placed=1;
 while(placed<n){ring++;const R=ring*step;const cnt=Math.max(1,Math.floor(2*Math.PI*R/step));for(let k=0;k<cnt&&placed<n;k++){const a=2*Math.PI*k/cnt;out.push({x:cx+R*Math.cos(a),y:cy+R*Math.sin(a),r});placed++;}}
 return out;}
module.exports={dist,gap,unitGap,within,modelWithinPoint,segHitsRect,coherent,formation};
