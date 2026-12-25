const BOARD={W:30,H:22}; // dimensiones del tablero activo (Spearhead 30×22; modo GH 60×44)
// Geometría: PEANAS REALES (círculo u óvalo/elipse) tomadas del base.obj del mod, distancias borde a borde exactas, coherencia, control de objetivos
// Un modelo es {x,y,r} (círculo de radio r) o {x,y,r,bx,bz,th}: elipse de semiejes bx (eje x local) y bz (eje z local, hacia donde «mira» la miniatura), girada th (guiñada de la vista 3D:
// el frente es (sin th, cos th) en coordenadas del tablero); r es el radio circunscrito (el mayor semieje). Un círculo con bx===bz no necesita th.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const isOval=m=>m.bx!==undefined&&m.bz!==undefined&&Math.abs(m.bx-m.bz)>1e-9;
// punto de la forma más lejano en la dirección (dx,dy) (función soporte; las formas son convexas)
function sup(m,dx,dy){
 if(m.poly){let b=-1e18,p=null;for(const q of m.poly){const v=q.x*dx+q.y*dy;if(v>b){b=v;p=q;}}return [p.x,p.y];}
 if(!isOval(m)){const r=m.rr!==undefined?m.rr:(m.r||0);if(!r)return [m.x,m.y];const L=Math.hypot(dx,dy)||1;return [m.x+dx/L*r,m.y+dy/L*r];}
 const c=Math.cos(m.th||0),s=Math.sin(m.th||0),lx=dx*c-dy*s,lz=dx*s+dy*c,ax=m.bx-(m.sh||0),az=m.bz-(m.sh||0),k=Math.hypot(ax*lx,az*lz)||1,px=ax*ax*lx/k,pz=az*az*lz/k;
 return [m.x+px*c+pz*s,m.y-px*s+pz*c];}
const _cl=(a,b)=>{const ex=b[0]-a[0],ey=b[1]-a[1],L=ex*ex+ey*ey;let t=L?-(a[0]*ex+a[1]*ey)/L:0;t=t<0?0:t>1?1:t;return [a[0]+ex*t,a[1]+ey*t,t];};
// distancia mínima entre dos formas convexas (GJK exacto, 0 si se tocan o solapan)
function convexDist(A,B,out){
 const S=(dx,dy)=>{const p=sup(A,dx,dy),q=sup(B,-dx,-dy);return [p[0]-q[0],p[1]-q[1]];};
 let dx=B.x-A.x,dy=B.y-A.y;if(Math.abs(dx)+Math.abs(dy)<1e-12){dx=1;dy=0;}
 let P=[S(dx,dy)],v=P[0];
 for(let it=0;it<80;it++){
  const vv=v[0]*v[0]+v[1]*v[1];if(vv<1e-20)return 0;
  const w=S(-v[0],-v[1]);if(vv-(v[0]*w[0]+v[1]*w[1])<=1e-12*vv+1e-18){if(out){out[0]=v[0];out[1]=v[1];}return Math.sqrt(vv);}
  P.push(w);
  if(P.length===2){const c=_cl(P[0],P[1]);if(c[2]<=0){P=[P[0]];v=P[0];}else if(c[2]>=1){P=[P[1]];v=P[0];}else v=[c[0],c[1]];}
  else{const [a,b,c3]=P;const cr=(p,q)=>p[0]*q[1]-p[1]*q[0];const d1=cr([b[0]-a[0],b[1]-a[1]],[-a[0],-a[1]]),d2=cr([c3[0]-b[0],c3[1]-b[1]],[-b[0],-b[1]]),d3=cr([a[0]-c3[0],a[1]-c3[1]],[-c3[0],-c3[1]]);
   if((d1>=0&&d2>=0&&d3>=0)||(d1<=0&&d2<=0&&d3<=0))return 0;
   let best=null;for(const [p,q] of [[a,b],[b,c3],[c3,a]]){const c=_cl(p,q),dd=c[0]*c[0]+c[1]*c[1];if(!best||dd<best.dd)best={dd,p,q,c};}
   const c=best.c;if(c[2]<=0){P=[best.p];v=P[0];}else if(c[2]>=1){P=[best.q];v=P[0];}else{P=[best.p,best.q];v=[c[0],c[1]];}}
 }
 return Math.hypot(v[0],v[1]);}
// distancia entre peanas (borde a borde); círculos: fórmula directa, óvalos: GJK
const gap=(a,b)=>{const d=dist(a,b);if(!isOval(a)&&!isOval(b))return Math.max(0,d-a.r-b.r);if(d-a.r-b.r>60)return d-a.r-b.r;return convexDist(a,b);};
// ¿se solapan las peanas (interiores que se cortan más de 1e-6")?
const overlap=(a,b)=>{const d=dist(a,b);if(!isOval(a)&&!isOval(b))return d<a.r+b.r-1e-6;if(d>=a.r+b.r)return false;return convexDist({...a,sh:1e-6,rr:a.r-1e-6},{...b,sh:1e-6,rr:b.r-1e-6})<1e-9;};
// distancia de un punto a la peana (0 si está dentro)
const ptGap=(m,x,y)=>isOval(m)?convexDist(m,{x,y,r:0}):Math.max(0,Math.hypot(m.x-x,m.y-y)-m.r);
// semiextensiones horizontales y verticales (para los bordes del tablero)
// puntos más cercanos de dos peanas (punto fijo: cada extremo es el punto de su forma más alejado hacia la otra; exacto en círculos y convergente en óvalos)
function closestPts(a,b){
 // formas separadas y suaves (círculos/elipses): GJK da el vector v=pa−pb del par más cercano; los puntos más cercanos son los soportes en la dirección normal n=(pb−pa)/|…| (exacto). El punto fijo anterior no convergía en óvalos (fallaba en cobertura y visibilidad).
 if(isOval(a)||isOval(b)){const lv=[];const d=convexDist(a,b,lv);if(lv.length&&Math.hypot(lv[0],lv[1])>1e-12){const L=Math.hypot(lv[0],lv[1])||1,nx=-lv[0]/L,ny=-lv[1]/L;const p=sup(a,nx,ny),q=sup(b,-nx,-ny);return [{x:p[0],y:p[1]},{x:q[0],y:q[1]}];}
  /* peanas que se tocan o se solapan: no hay hueco; los «puntos más cercanos» coinciden (punto medio de los soportes sobre la línea de centros) */ if(d<=1e-9){let dx=b.x-a.x,dy=b.y-a.y;if(Math.abs(dx)+Math.abs(dy)<1e-12){dx=1;dy=0;}const p=sup(a,dx,dy),q=sup(b,-dx,-dy),mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2;return [{x:mx,y:my},{x:mx,y:my}];}}
 let pa={x:a.x,y:a.y},pb={x:b.x,y:b.y};for(let it=0;it<8;it++){let dx=pb.x-pa.x,dy=pb.y-pa.y;if(Math.abs(dx)+Math.abs(dy)<1e-12){dx=b.x-a.x;dy=b.y-a.y;if(Math.abs(dx)+Math.abs(dy)<1e-12){dx=1;dy=0;}}const p=sup(a,dx,dy),q=sup(b,-dx,-dy);const np={x:p[0],y:p[1]},nq={x:q[0],y:q[1]};if(Math.hypot(np.x-pa.x,np.y-pa.y)<1e-9&&Math.hypot(nq.x-pb.x,nq.y-pb.y)<1e-9)break;pa=np;pb=nq;}return [pa,pb];}
function ext(m){if(!isOval(m))return [m.r,m.r];const c=Math.cos(m.th||0),s=Math.sin(m.th||0);return [Math.hypot(m.bx*c,m.bz*s),Math.hypot(m.bx*s,m.bz*c)];}
// copia de un modelo desplazado (conserva forma y orientación)
const mv=(m,x,y,th)=>{const o={x,y,r:m.r};if(m.bx!==undefined){o.bx=m.bx;o.bz=m.bz;}if(th!==undefined||m.th!==undefined)o.th=th!==undefined?th:m.th;return o;};
const unitGap=(A,B)=>{let m=1e9;for(const a of A.models)for(const b of B.models){if(!a.poly&&!b.poly&&dist(a,b)-a.r-b.r>=m)continue;/* cota inferior: gap ≥ d−ra−rb (r = radio circunscrito); no puede mejorar el mínimo */const g=gap(a,b);if(g<m)m=g;}return m;};
// ¿hay algún par de modelos con hueco ≤ thr (o < thr si strict)? Equivale a unitGap≤thr / <thr pero sale en el primer par que lo cumple y descarta con la cota d−ra−rb (margen 1e-6)
const unitWithin=(A,B,thr,strict)=>{for(const a of A.models)for(const b of B.models){if(!a.poly&&!b.poly&&dist(a,b)-a.r-b.r>thr+1e-6)continue;const g=gap(a,b);if(strict?g<thr:g<=thr)return true;}return strict?1e9<thr:1e9<=thr;};
const within=(A,B,d)=>unitWithin(A,B,d+1e-9,false);
// FAQ Core 7.0: un modelo en contacto que retrocede 3" ya no está en combate ⇒ el combat range es ESTRICTO (<3" de borde a borde)
const withinC=(A,B)=>unitWithin(A,B,3-1e-6,true);
const modelWithinPoint=(m,p,d)=>ptGap(m,p.x,p.y)<=d+1e-9;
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
function formationC(n,r,cx,cy,cols){const out=[];if(n===0)return out;if(cols){const st=2*r+0.05;const c=Math.min(n,cols),rows=Math.ceil(n/c);for(let i=0;i<n;i++)out.push({x:cx+((i%c)-(c-1)/2)*st,y:cy+(Math.floor(i/c)-(rows-1)/2)*st,r});if(coherent({models:out}))return out;out.length=0;} // la cuadrícula debe ser coherente (Core 15.1); si no, retícula hexagonal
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

// disposición de n modelos con la forma de peana R: número (círculo de radio R) u objeto {r,bx,bz} (óvalo si bx!==bz; th = guiñada de la fila, el frente es (sin th, cos th)).
// Los óvalos van en filas alineadas con el frente (eje largo hacia delante, como en la mesa); la formación debe ser coherente (Core 15.1).
function formation(n,R,cx,cy,cols,th){
 if(typeof R!=='object'||R===null||!isOval(R)){const o=formationC(n,typeof R==='object'&&R?R.r:R,cx,cy,cols);const t=th===undefined?Math.atan2(BOARD.W/2-cx,BOARD.H/2-cy):th;for(const m of o)m.th=t;return o;}
 th=th===undefined?Math.atan2(BOARD.W/2-cx,BOARD.H/2-cy):th;const out=[];if(n===0)return out;const c0=Math.cos(th),s0=Math.sin(th),sa=2*R.bx+0.05,sd=2*R.bz+0.05;
 const build=c=>{const o=[],rows=Math.ceil(n/c);for(let i=0;i<n;i++){const col=i%c,row=Math.floor(i/c),inRow=row===rows-1&&n%c?n%c:c;const lx=(col-(inRow-1)/2)*sa,lz=(row-(rows-1)/2)*sd;
   o.push({x:cx+lx*c0+lz*s0,y:cy-lx*s0+lz*c0,r:R.r,bx:R.bx,bz:R.bz,th});}return o;};
 const tryC=cols?[cols]:[];if(true){const c1=Math.max(1,Math.min(n,Math.round(Math.sqrt(n*R.bz/R.bx))));for(let d=0;d<n;d++){for(const c of [c1+d,c1-d])if(c>=1&&c<=n&&!tryC.includes(c))tryC.push(c);}}
 for(const c of tryC){const o=build(c);if(coherent({models:o}))return o;}
 return build(tryC[0]);}
// ---- Objetivos con forma (círculo {x,y,r} o rectángulo girado {x,y,w,h,rot}) ----
// distancia de un punto a la forma del objetivo (0 si está dentro). Un modelo está sobre el objetivo (total o parcialmente) si objDist(o,m.x,m.y)-m.r<=0.
function objDist(o,px,py){
 if(!o.w){return Math.max(0,Math.hypot(px-o.x,py-o.y)-(o.cr||o.r||2));}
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
 if(!o.w){const dx=Math.max(R.x0-o.x,0,o.x-R.x1),dy=Math.max(R.y0-o.y,0,o.y-R.y1);return Math.max(0,Math.hypot(dx,dy)-(o.cr||o.r||2));}
 const A=[{x:R.x0,y:R.y0},{x:R.x1,y:R.y0},{x:R.x1,y:R.y1},{x:R.x0,y:R.y1}],B=objCorners(o);
 if(A.some(p=>_inPoly(p,B))||B.some(p=>_inPoly(p,A)))return 0;
 let m=1e9;for(const p of A)for(let i=0;i<4;i++)m=Math.min(m,_segD(p,B[i],B[(i+1)%4]));for(const p of B)for(let i=0;i<4;i++)m=Math.min(m,_segD(p,A[i],A[(i+1)%4]));
 // aristas que se cruzan sin vértice dentro
 const cross=(a,b,c,d)=>{const o1=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x),o2=(b.x-a.x)*(d.y-a.y)-(b.y-a.y)*(d.x-a.x),o3=(d.x-c.x)*(a.y-c.y)-(d.y-c.y)*(a.x-c.x),o4=(d.x-c.x)*(b.y-c.y)-(d.y-c.y)*(b.x-c.x);return o1*o2<0&&o3*o4<0;};
 for(let i=0;i<4;i++)for(let j=0;j<4;j++)if(cross(A[i],A[(i+1)%4],B[j],B[(j+1)%4]))return 0;
 return m;}
// distancia entre un modelo y la forma del objetivo (≤0 = el modelo está sobre el objetivo, total o parcialmente). Círculos: igual que antes; óvalos: GJK.
function objGapM(o,m){
 if(!isOval(m))return objDist(o,m.x,m.y)-m.r;
 const sh=o.w?{x:o.x,y:o.y,poly:objCorners(o)}:{x:o.x,y:o.y,r:o.cr||o.r||2};return convexDist(m,sh)-1e-9;}
// distancia entre un modelo y un rectángulo alineado R={x0,y0,x1,y1} (0 si se tocan o solapan)
function rectGapM(m,R){if(!isOval(m))return Math.max(0,Math.hypot(Math.max(R.x0-m.x,0,m.x-R.x1),Math.max(R.y0-m.y,0,m.y-R.y1))-m.r);
 return convexDist(m,{x:(R.x0+R.x1)/2,y:(R.y0+R.y1)/2,poly:[{x:R.x0,y:R.y0},{x:R.x1,y:R.y0},{x:R.x1,y:R.y1},{x:R.x0,y:R.y1}]});}
// ¿el modelo m, al ir de la posición f a la actual (m), solapa en algún punto del trayecto con el modelo em? (círculos: fórmula exacta; óvalos: barrido cada 0,05")
function sweepHit(f,m,em){
 if(!isOval(m)&&!isOval(em)){const dx=m.x-f.x,dy=m.y-f.y,L=dx*dx+dy*dy||1e-9;let t=((em.x-f.x)*dx+(em.y-f.y)*dy)/L;t=Math.max(0,Math.min(1,t));return Math.hypot(em.x-(f.x+t*dx),em.y-(f.y+t*dy))<em.r+m.r;}
 const L=Math.hypot(m.x-f.x,m.y-f.y),n=Math.max(1,Math.ceil(L/0.05));let dth=((m.th||0)-(f.th||0));dth=Math.atan2(Math.sin(dth),Math.cos(dth));
 for(let k=0;k<=n;k++){const t=k/n;if(overlap({...m,x:f.x+(m.x-f.x)*t,y:f.y+(m.y-f.y)*t,th:(f.th||0)+dth*t},em))return true;}return false;}
// distancia del punto (px,py) al punto MÁS LEJANO de la peana (para «wholly within X" de un punto»)
function farDist(m,px,py){if(!isOval(m))return Math.hypot(m.x-px,m.y-py)+m.r;let dx=m.x-px,dy=m.y-py,best=0;for(let i=0;i<6;i++){const q=sup(m,dx,dy);const d=Math.hypot(q[0]-px,q[1]-py);if(d>best)best=d;dx=q[0]-px;dy=q[1]-py;}return best;}
module.exports={BOARD,closestPts,sweepHit,farDist,rectGapM,isOval,sup,convexDist,overlap,ptGap,ext,mv,objGapM,withinC,dist,gap,unitGap,within,modelWithinPoint,segHitsRect,coherent,formation,objDist,objCorners,objOutline,rectObjDist};
