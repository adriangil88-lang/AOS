'use strict';
// Trayectos por modelo (Core 15.0: «Models cannot move … through other models»). Cada modelo recorre el camino MÁS CORTO que rodea los modelos de OTRAS unidades (propias y enemigas)
// entre su posición inicial y final. Obstáculo = peana del otro modelo inflada por el radio circunscrito del modelo que se mueve (exacto para peanas redondas; conservador para ovaladas).
// Camino mínimo: grafo de visibilidad (Dijkstra) con vértices en polígonos circunscritos (64 lados) y comprobación de cruce contra la forma exacta (círculo) o el polígono inscrito (óvalos, 96 lados).
const {Game}=require('./game.js');const G=require('./geom.js');const P=Game.prototype;
const K=64,KO=96,EPS=1e-7;
const segDist=(px,py,ax,ay,bx,by)=>{const ex=bx-ax,ey=by-ay,L2=ex*ex+ey*ey;const t=L2<1e-18?0:Math.max(0,Math.min(1,((px-ax)*ex+(py-ay)*ey)/L2));return Math.hypot(px-(ax+ex*t),py-(ay+ey*t));};
// obstáculo inflado: círculo {c:1,x,y,R} u óvalo {c:0,x,y,inner:[[x,y]...],lines:[[nx,ny,h]...],outer:[[x,y]...],R}
function obstacle(b,rm){
 if(!G.isOval(b)&&!b.poly)return {c:1,x:b.x,y:b.y,R:b.r+rm,outer:null};
 // caché exacta por geometría: mismo soporte ⇒ mismo obstáculo (solo evita recalcular 2×KO soportes por modelo y consulta)
 let pk='';if(b.poly){let h=0;for(const q of b.poly)h=h*1.000003+q.x*3+q.y*7;pk=b.poly.length+':'+h;}
 const key=[rm,b.x,b.y,b.th,b.bx,b.bz,b.sh,b.rr,b.r,pk].join('|');const oc=b._obc;if(oc&&oc.key===key)return oc.ob;
 const ob=obstacle0(b,rm);try{Object.defineProperty(b,'_obc',{value:{key,ob},writable:true,configurable:true,enumerable:false});}catch(e){}return ob;}
function obstacle0(b,rm){
 const inner=[],lines=[];for(let k=0;k<KO;k++){const a=2*Math.PI*k/KO,nx=Math.cos(a),ny=Math.sin(a);const s=G.sup(b,nx,ny);inner.push([s[0]+rm*nx,s[1]+rm*ny]);lines.push([nx,ny,(s[0]+rm*nx)*nx+(s[1]+rm*ny)*ny]);}
 const outer=[];for(let k=0;k<KO;k++){const [a1,b1,c1]=lines[k],[a2,b2,c2]=lines[(k+1)%KO];const det=a1*b2-a2*b1;outer.push([(c1*b2-c2*b1)/det,(a1*c2-a2*c1)/det]);}
 let R=0;for(const q of outer)R=Math.max(R,Math.hypot(q[0]-b.x,q[1]-b.y));return {c:0,x:b.x,y:b.y,inner,lines,outer,R};}
function circOuter(o){const out=[],rr=o.R/Math.cos(Math.PI/K)*(1+1e-9);for(let k=0;k<K;k++){const a=2*Math.PI*(k+0.5)/K;out.push([o.x+rr*Math.cos(a),o.y+rr*Math.sin(a)]);}return out;}
// ¿el segmento p→q atraviesa el interior del obstáculo?
function crosses(p,q,o){
 const R=o.R;if((p[0]<o.x-R&&q[0]<o.x-R)||(p[0]>o.x+R&&q[0]>o.x+R)||(p[1]<o.y-R&&q[1]<o.y-R)||(p[1]>o.y+R&&q[1]>o.y+R))return false; // caja envolvente: descarte exacto y barato
 { // descarte/aceptación rápidos con distancia² (margen 1e-6 ≫ error de coma flotante); los casos del borde caen al cálculo exacto de siempre
  const ex=q[0]-p[0],ey=q[1]-p[1],L2=ex*ex+ey*ey;const tt=L2<1e-18?0:Math.max(0,Math.min(1,((o.x-p[0])*ex+(o.y-p[1])*ey)/L2));const cx=o.x-(p[0]+ex*tt),cy=o.y-(p[1]+ey*tt),d2=cx*cx+cy*cy;
  const hi=R+1e-6;if(d2>hi*hi)return false;
  if(o.c){const lo=o.R-1e-6;if(lo>0&&d2<lo*lo)return true;}}
 if(o.c)return segDist(o.x,o.y,p[0],p[1],q[0],q[1])<o.R-EPS;
 if(segDist(o.x,o.y,p[0],p[1],q[0],q[1])>=o.R)return false; // el polígono interior está dentro del círculo circunscrito R: descarte exacto y barato
 const dx=q[0]-p[0],dy=q[1]-p[1];let t0=0,t1=1;
 for(let k=0;k<o.lines.length;k++){const [nx,ny,h]=o.lines[k];const den=nx*dx+ny*dy,num=h-(nx*p[0]+ny*p[1])-EPS;
  if(Math.abs(den)<1e-14){if(num<0)return false;continue;}const t=num/den;if(den>0){if(t<t1)t1=t;}else{if(t>t0)t0=t;}if(t0>=t1)return false;}
 const L=Math.hypot(dx,dy)||1;return (t1-t0)*L>1e-6;}
// camino mínimo de S a E rodeando obstáculos. Devuelve {len,pts} o null si supera limit o es imposible.
function shortest(S,E,obs,limit){
 const straight=Math.hypot(E[0]-S[0],E[1]-S[1]);if(straight>limit+1e-9)return null;
 if(!obs.some(o=>crosses(S,E,o)))return {len:straight,pts:[S,E],detour:false};
 const nodes=[S,E];for(const o of obs){const ov=o.outer||(o.outer=circOuter(o));for(const v of ov)if(Math.hypot(v[0]-S[0],v[1]-S[1])+Math.hypot(v[0]-E[0],v[1]-E[1])<=limit+1e-9)nodes.push(v);}
 // poda exacta: un vértice dentro del interior de otro obstáculo es inalcanzable (toda arista que llega a él cruza ese obstáculo)
 {let w=2;for(let i=2;i<nodes.length;i++){const v=nodes[i];let dentro=false;for(const o of obs){if(o.c){if(Math.hypot(v[0]-o.x,v[1]-o.y)<o.R-EPS){dentro=true;break;}}else if(Math.hypot(v[0]-o.x,v[1]-o.y)<o.R){let all=true;for(let k=0;k<o.lines.length;k++){const L=o.lines[k];if(L[0]*v[0]+L[1]*v[1]-L[2]>-1e-5){all=false;break;}}if(all){dentro=true;break;}}}if(!dentro)nodes[w++]=v;}nodes.length=w;}
 const n=nodes.length,dist=new Array(n).fill(Infinity),prev=new Array(n).fill(-1),done=new Array(n).fill(false);dist[0]=0;
 for(let it=0;it<n;it++){let u=-1,bd=Infinity;for(let i=0;i<n;i++)if(!done[i]&&dist[i]<bd){bd=dist[i];u=i;}if(u<0||bd>limit+1e-9)break;if(u===1)break;done[u]=true;
  for(let v=0;v<n;v++){if(done[v])continue;const w=Math.hypot(nodes[v][0]-nodes[u][0],nodes[v][1]-nodes[u][1]);if(dist[u]+w>=dist[v])continue;if(dist[u]+w+Math.hypot(nodes[v][0]-E[0],nodes[v][1]-E[1])>limit+1e-9)continue;
   let bad=false;{const pu=nodes[u],pv=nodes[v];const ax=pu[0]<pv[0]?pu[0]:pv[0],bx=pu[0]<pv[0]?pv[0]:pu[0],ay=pu[1]<pv[1]?pu[1]:pv[1],by=pu[1]<pv[1]?pv[1]:pu[1];
    for(let oi=0;oi<obs.length;oi++){const o=obs[oi],R=o.R;if(bx<o.x-R||ax>o.x+R||by<o.y-R||ay>o.y+R)continue; // misma caja envolvente que al inicio de crosses
     if(crosses(pu,pv,o)){bad=true;if(oi>0){obs[oi]=obs[0];obs[0]=o;}break;}}}if(bad)continue;dist[v]=dist[u]+w;prev[v]=u;}}
 if(!(dist[1]<=limit+1e-9))return null;const pts=[];for(let c=1;c>=0&&c!==-1;c=prev[c]){pts.push(nodes[c]);if(c===0)break;}pts.reverse();return {len:dist[1],pts,detour:true};}
// peanas ovaladas ya muy cerca al empezar: se muestrea el camino (0.05") con la forma REAL del modelo y se rechaza si solapa alguna de ellas (tolerancia 0.001")
function realClear(m,pts,list,th){const TOL=0.001;let L=0;for(let i=1;i<pts.length;i++)L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);const n=Math.max(1,Math.ceil(L/0.05));let acc=0,seg=1,sl=Math.hypot(pts[1][0]-pts[0][0],pts[1][1]-pts[0][1]);
 for(let k=1;k<=n;k++){const sd=L*k/n;while(seg<pts.length-1&&acc+sl<sd-1e-12){acc+=sl;seg++;sl=Math.hypot(pts[seg][0]-pts[seg-1][0],pts[seg][1]-pts[seg-1][1]);}const t=sl?(sd-acc)/sl:0,a=pts[seg-1],c=pts[seg];
  const q={...m,x:a[0]+(c[0]-a[0])*t,y:a[1]+(c[1]-a[1])*t};if(th!==undefined)q.th=th;if(m.bx!==undefined){q.bx=m.bx-TOL;q.bz=m.bz-TOL;}q.r=m.r-TOL;for(const b of list)if(G.overlap(q,b))return false;}return true;}
// Comprueba el desplazamiento (ex,ey) de TODOS los modelos de u (traslación rígida del extremo final, cada modelo por su camino mínimo). limit = recorrido máximo por modelo.
// opts.skip: Set de unidades que se pueden atravesar (habilidad flyMove con blockers); opts.own: incluir modelos de la propia unidad (pile-in: no).
P.pathCheck=function(u,ex,ey,limit,opts){
 opts=opts||{};const skip=opts.skip||null;const paths=[];let detour=false,maxLen=0;
 const others=[];for(const o of this.units){if(o===u||o.destroyed||o.reserve||(skip&&skip.has(o)))continue;for(const b of o.models)others.push(b);}
 for(const m of u.models){const S=[m.x,m.y],E=[m.x+ex,m.y+ey];const rm=m.r||0;const mx0=Math.min(S[0],E[0])-limit-rm,mx1=Math.max(S[0],E[0])+limit+rm,my0=Math.min(S[1],E[1])-limit-rm,my1=Math.max(S[1],E[1])+limit+rm;
  const obs=[],ign=[];for(const b of others){const re=b.r+rm;if(b.x<mx0-re||b.x>mx1+re||b.y<my0-re||b.y>my1+re)continue;if(Math.hypot(b.x-S[0],b.y-S[1])<re-1e-6){ign.push(b);continue;} // dentro de la zona inflada (peanas ovaladas encajadas): se comprueba con la forma real al muestrear el camino
   if(Math.hypot(b.x-E[0],b.y-E[1])<re-1e-6)return {ok:false,paths:null};obs.push(obstacle(b,rm));}
  const sp=shortest(S,E,obs,limit);if(!sp)return {ok:false,paths:null};if(ign.length&&!realClear(m,sp.pts,ign,opts.TH?opts.TH(m):undefined))return {ok:false,paths:null};if(sp.detour)detour=true;maxLen=Math.max(maxLen,sp.len);paths.push(sp);}
 return {ok:true,paths,detour,maxLen};};
// un solo modelo (pile-in: los modelos de la propia unidad se mueven uno a uno en el orden elegido, así que no cuentan como obstáculo): true si existe camino ≤ limit
P.modelPath=function(u,m,ex,ey,limit){const S=[m.x,m.y],E=[m.x+ex,m.y+ey],rm=m.r||0;const obs=[];for(const o of this.units){if(o===u||o.destroyed||o.reserve)continue;for(const b of o.models){const re=b.r+rm;if(Math.hypot(b.x-S[0],b.y-S[1])<re-1e-6)continue;if(Math.hypot(b.x-E[0],b.y-E[1])<re-1e-6)return null;if(segDist(b.x,b.y,S[0],S[1],E[0],E[1])>limit+re)continue;obs.push(obstacle(b,rm));}}return shortest(S,E,obs,limit)||null;};
P.modelPathOK=function(u,m,ex,ey,limit){return !!this.modelPath(u,m,ex,ey,limit);};
// posición del modelo i tras recorrer s de su camino
P.pathPos=function(sp,s){if(s<=0)return sp.pts[0];let acc=0;for(let i=1;i<sp.pts.length;i++){const a=sp.pts[i-1],b=sp.pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(acc+l>=s-1e-12){const t=l?(s-acc)/l:0;return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}acc+=l;}return sp.pts[sp.pts.length-1];};
// «wholly within friendly/enemy territory» (Core 24.0/Spearhead): TODA la peana dentro del territorio de p (no solo su centro). 48 puntos del borde real (soporte de la forma) + centro.
P.whollyWithin=function(p,m){const T=this.cfg.territory(p);if(!T)return true;if(!T({x:m.x,y:m.y}))return false;for(let k=0;k<48;k++){const a=2*Math.PI*k/48;const q=G.sup(m,Math.cos(a),Math.sin(a));if(!T({x:q[0],y:q[1]}))return false;}return true;};
module.exports={};
