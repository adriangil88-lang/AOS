'use strict';
// ORÁCULO 53 — «NO ATRAVESAR MODELOS» EN EL MOVIMIENTO CON PEANAS OVALADAS (cierra el límite del oráculo 11: «solo bases redondas» en el trayecto).
// Escenas dirigidas: una unidad con óvalos (o un bloqueador con óvalos) se coloca delante de otra unidad y se llama al g.doMove real (normal) con un destino más allá. En el trayecto REAL que ejecutó el motor (u._paths o segmento inicio→fin)
// se muestrea cada 0,05" la peana (óvalo girado, ángulo interpolado como en geom.sweepHit) y se comprueba con la geometría independiente (audit/lib_oval.js, contorno a 360 puntos; auditada en el 47):
//   T1 el modelo no solapa (>2e-3") a ningún modelo de otra unidad en ningún punto del trayecto (Core 15.0: no se atraviesan modelos; FLY exentas);  T2 la longitud de cada trayecto ≤ movimiento máximo;
//   T3 la posición final no solapa y la unidad acaba coherente;  T4 cada modelo acaba dentro del tablero.
//   node audit/gh_oracle53.js [partidas=8] | --selftest
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const G=require('../engine/geom.js');const L=require('./lib_oval.js');const {files}=S;const {Game}=require('../engine/game.js');const P=Game.prototype;
const LIMITS=['Escenas dirigidas sobre un despliegue real; el bloqueador se coloca en la línea del movimiento a 5–9" de la unidad; no se prueban atascos que solo surgen de formaciones densas de partida completa.','DUDA de interpretación (para una persona): el oráculo comprueba el trayecto con la peana ya girada a su orientación FINAL durante todo el recorrido (como pathCheck del motor: el jugador levanta la peana, la gira y la coloca); el reglamento no dice nada sobre el barrido de la rotación de una peana ovalada sobre su sitio (con interpolación lineal del ángulo aparecían 4 «atravesados» en 40 partidas, todos por giros de más de 2 rad cerca de un modelo propio). Pregunta: ¿debe exigirse que el giro no choque con modelos vecinos al principio o al final del movimiento? El motor tampoco lo exige.','Unidades FLY o con habilidades de atravesar (flyMove, Power Through) quedan exentas de T1 según el fx del motor; no se verifica que cada habilidad conceda la exención con razón.','El camino con desvío (u._paths) se toma tal como lo calcula el motor; no se verifica que sea el más corto (límite del oráculo 11).','Terreno (alturas, muros) no interviene: arena sin terreno; la verticalidad se audita en el oráculo 11.','Tolerancia 2e-3" (el mover se encoge 2e-3"). Solo elipses; no hay peanas poligonales en los datos.'];
const V=[];const viol=(r,m)=>{if(V.length<60&&!V.includes(r+': '+m))V.push(r+': '+m);};
let RS=5353;const rnd=()=>{RS=(RS*1103515245+12345)&0x7fffffff;return RS/0x7fffffff;};
const isOvU=u=>u.models.some(L.isOv);const clone=m=>({...m});const TOL=2e-3;
function mk(seed,fa,fb,plan){let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};try{S.run(seed,fa,fb,false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=plan;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}return g;}
function cohI(U){const M=U.models,CR=(U.coh||0.5)+1e-9;if(M.length<=1)return {v:true,front:false};const need=M.length>=7?2:1;let front=false;
 const g=(i,j)=>{const a=M[i],b=M[j];if(Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r>CR+0.05)return 99;const x=L.gapI(a,b);if(Math.abs(x-CR)<1e-3)front=true;return x;};
 const adj=M.map((m,i)=>{let c=0;for(let j=0;j<M.length;j++)if(i!==j&&g(i,j)<=CR)c++;return c;});if(adj.some(c=>c<need))return {v:false,front};
 const seen=new Set([0]),q=[0];while(q.length){const i=q.pop();for(let j=0;j<M.length;j++)if(!seen.has(j)&&g(i,j)<=CR){seen.add(j);q.push(j);}}return {v:seen.size===M.length,front};}
const shrink=m=>({...m,r:m.r-TOL,bx:m.bx!==undefined?m.bx-TOL:undefined,bz:m.bz!==undefined?m.bz-TOL:undefined});
function polyLen(p){let s=0;for(let i=1;i<p.length;i++)s+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return s;}
function ptsOf(u,i,b,a){const sp=u._paths&&u._paths[i];if(sp&&sp.pts&&Math.hypot(sp.pts[0][0]-b.x,sp.pts[0][1]-b.y)<1e-6&&Math.hypot(sp.pts[sp.pts.length-1][0]-a.x,sp.pts[sp.pts.length-1][1]-a.y)<1e-6)return sp.pts;return [[b.x,b.y],[a.x,a.y]];}
function at(pts,s){let acc=0;for(let k=1;k<pts.length;k++){const l=Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]);if(acc+l>=s-1e-12){const t=l?(s-acc)/l:0;return [pts[k-1][0]+(pts[k][0]-pts[k-1][0])*t,pts[k-1][1]+(pts[k][1]-pts[k-1][1])*t];}acc+=l;}return pts[pts.length-1];}
function colocarBloq(g,u,bl,dir,d){const cu=g.centroid(u),cb=g.centroid(bl);const tx=cu.x+dir.x*d-cb.x,ty=cu.y+dir.y*d-cb.y;bl.models.forEach(m=>{m.x+=tx;m.y+=ty;});}
function una(g,u,bl,hook,st){const fly=u.kw.includes('FLY')||g.fx(u,'flyMove',{}).has||g.fx(u,'noAbilities',{}).has;const sU=u.models.map(clone),sB=bl.models.map(clone);const sv={moved:u.movedTurn,paths:u._paths,placed:u.placedTurn,ran:u.ranTurn,noS:u.noShootT,noC:u.noChargeT,by:u.noChargeBy,mt:u._mvT};const ph=g.phase,act=g.active;
 try{const cu=g.centroid(u);const ang=rnd()*2*Math.PI;const dir={x:Math.cos(ang),y:Math.sin(ang)};colocarBloq(g,u,bl,dir,5+rnd()*4);
  if(bl.models.some(m=>g.units.some(o=>!o.destroyed&&!o.reserve&&o!==bl&&o!==u&&o.models.some(q=>G.overlap(m,q))))||u.models.some(m=>bl.models.some(q=>G.overlap(m,q))))return;
  if(g.inCombat(u))return;g.phase='movement';g.active=u.owner;u.placedTurn=undefined;
  const b0=u.models.map(clone);const maxM=g.maxMove(u);const dest={x:cu.x+dir.x*14,y:cu.y+dir.y*14};
  g.doMove(u,'normal',dest);if(hook)hook(g,u,bl,b0,dir);
  if(u.destroyed||u.models.length!==b0.length)return;const a=u.models;if(!a.some((m,i)=>Math.hypot(m.x-b0[i].x,m.y-b0[i].y)>1e-6))return;st.mov++;
  for(let i=0;i<a.length;i++){const pts=ptsOf(u,i,b0[i],a[i]);const len=polyLen(pts);if(len>maxM+1e-6){viol('T2',`${u.name} recorrió ${len.toFixed(2)}" > ${maxM}"`);break;}}
  if(!fly){for(let i=0;i<a.length;i++){const pts=ptsOf(u,i,b0[i],a[i]);const len=polyLen(pts);const n=Math.max(1,Math.ceil(len/0.05));const mm0=shrink({...b0[i]}),mm1=shrink({...b0[i],th:a[i].th});const ya=new Set();for(const o of g.units){if(o===u||o.destroyed||o.reserve)continue;for(const q of o.models){if(Math.hypot(mm0.x-q.x,mm0.y-q.y)<mm0.r+q.r&&L.overlapI(mm0,q))ya.add(q);else if(Math.hypot(mm1.x-q.x,mm1.y-q.y)<mm1.r+q.r&&L.overlapI(mm1,q)){ya.add(q);st.rot++;}}}let dth=((a[i].th||0)-(b0[i].th||0));dth=Math.atan2(Math.sin(dth),Math.cos(dth));
    for(let k=0;k<=n;k++){const t=k/n,p=at(pts,len*t);const mm=shrink({...a[i],x:p[0],y:p[1],th:a[i].th});
     for(const o of g.units){if(o===u||o.destroyed||o.reserve)continue;for(const q of o.models){if(ya.has(q))continue;if(Math.hypot(mm.x-q.x,mm.y-q.y)>=mm.r+q.r)continue;st.cmp++;if(L.overlapI(mm,q)){viol('T1',`${u.name} atravesó un modelo de ${o.name} (${o.owner===u.owner?'propio':'enemigo'}) a ${(len*t).toFixed(2)}" de recorrido`+(process.env.DBG?' '+JSON.stringify({mm,q,b0:b0[i],a:a[i],pts,gapI:L.gapI(mm,q),engOv:G.overlap(mm,q)}):''));k=n+1;break;}}if(k>n)break;}}}}
  for(const m of a)for(const o of g.units){if(o.destroyed||o.reserve)continue;const list=o===u?a.filter(q=>q!==m):o.models;for(const q of list){if(Math.hypot(m.x-q.x,m.y-q.y)>=m.r+q.r)continue;if(L.overlapI(shrink(m),q))viol('T3',`${u.name} acabó solapando con ${o===u?'sí misma':o.name}`);}}
  const c=cohI(u);if(!c.v&&!c.front)viol('T3',`${u.name} acabó sin coherencia`);
  for(const m of a){const [hx,hy]=L.extI(m);if(m.x-hx<-TOL||m.y-hy<-TOL||m.x+hx>g.W+TOL||m.y+hy>g.H+TOL){viol('T4',`${u.name} acabó fuera del tablero`);break;}}
 }finally{u.models.forEach((m,i)=>sU[i]&&Object.assign(m,sU[i]));if(u.models.length>sU.length)u.models.length=sU.length;bl.models.forEach((m,i)=>Object.assign(m,sB[i]));u.movedTurn=sv.moved;u._paths=sv.paths;u.placedTurn=sv.placed;u.ranTurn=sv.ran;u.noShootT=sv.noS;u.noChargeT=sv.noC;u.noChargeBy=sv.by;u._mvT=sv.mt;g.phase=ph;g.active=act;}}
function suite(partidas,hook){const st={esc:0,mov:0,cmp:0,rot:0};const n=files.length;
 for(let k=0;k<partidas;k++){const g=mk(900+k,files[(k*3)%n],files[(k*3+19)%n],1+(k%12));if(!g)continue;const live=g.live().filter(u=>u.models.length);const ovs=live.filter(isOvU);
  for(const u of ovs){const bls=live.filter(b=>b!==u).sort(()=>rnd()-0.5).slice(0,3);for(const bl of bls){st.esc++;una(g,u,bl,hook,st);}}
  for(const bl of ovs.slice(0,2)){const mine=live.filter(u=>u!==bl&&!isOvU(u)).sort(()=>rnd()-0.5).slice(0,3);for(const u of mine){st.esc++;una(g,u,bl,hook,st);}}}
 return st;}
function selftest(){const out=[];V.length=0;let st=suite(6);out.push(['sano: sin violaciones ('+st.esc+' escenas, '+st.mov+' con movimiento, '+st.cmp+' contactos probados)',V.length===0&&st.mov>3]);if(V.length)console.log(V.slice(0,4).join('\n'));V.length=0;
 const m=(name,fn,hook)=>{V.length=0;suite(6,hook);out.push(['detecta '+name,V.some(v=>v.startsWith(fn))]);V.length=0;};
 m('un salto por encima del bloqueador','T1',(g,u,bl,b0,dir)=>{u._paths=null;const cb=g.centroid(bl);u.models.forEach((mm,i)=>{mm.x=b0[i].x+dir.x*10;mm.y=b0[i].y+dir.y*10;});});
 m('un trayecto de 40"','T2',(g,u,bl,b0,dir)=>{u._paths=null;u.models.forEach((mm,i)=>{mm.x=b0[i].x+dir.x*40;mm.y=b0[i].y+dir.y*40;});});
 m('acabar encima del bloqueador','T3',(g,u,bl,b0,dir)=>{u._paths=null;const cb=bl.models[0];u.models[0].x=cb.x;u.models[0].y=cb.y;});
 m('acabar fuera del tablero','T4',(g,u)=>{u.models.forEach(mm=>{mm.x=g.W+4;});});
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||8);const t0=Date.now();const st=suite(N);
 console.log(`Oráculo 53: ${N} partidas, ${st.esc} escenas, ${st.mov} con movimiento, ${st.cmp} contactos probados en trayecto, ${st.rot} giros en el sitio de salida que chocarían con un vecino (DUDA declarada); ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
