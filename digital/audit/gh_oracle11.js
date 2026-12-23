'use strict';
// ORÁCULO 11 de GH 2026-27 — MOVIMIENTO POR TRAYECTO (Core 14.0, 15.0-15.4) y "REGLA DE UNO" (Core 5.3 / 28.2).
// Independiente del motor: cada movimiento se observa envolviendo translate()/pileIn()/doMove()/doCharge()/doShoot()/doFight() y se recalcula con geometría propia, desde el TEXTO del Core Rules:
//  14.1 NORMAL MOVE / RUN «cannot move into combat during any part of that move» → NINGUNA posición del trayecto puede estar en combate (≤3" y visible). RETREAT «can move through the combat ranges of any enemy units but cannot end
//       that move within an enemy unit's combat range». 14.3 CHARGE «can move through the combat ranges… must end within ½" of a visible enemy unit».
//  15.0 «Models cannot move beyond the edge of the battlefield or through other models, and they can never end a move standing on top of another model» (sin FLY). 15.3 pile-in: 3" por modelo, sin atravesar modelos.
//  15.4 FLY «ignores other models, terrain features and the combat ranges of enemy units. It cannot end its move in combat unless specified in the ability».
//  5.3 «A unit cannot use more than 1 Core ability per phase» y «cannot use the same ability more than once per phase»; 28.2 «Once Per Phase/Turn/Battle»: máximo una vez por unidad (o por jugador/ejército si dice (Army)).
// Uso: node audit/gh_oracle11.js [partidas=24]
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const {run,files}=require('../engine/sim_test.js');const {Game}=require('../engine/game.js');const P=Game.prototype;
const N=+process.argv[2]||24;
const LIMITS=[
 'CHARGE-end: no se comprueba cuando el objetivo de la carga es una reliquia (Race for the Loot, pseudo-unidad) o una unidad con peana no circular/sin radio (ok() la excluye de la medición); en esos casos la distancia final al objetivo no se verifica aquí.',
 'Trayecto: el motor mueve cada unidad como TRASLACIÓN RÍGIDA en línea recta; el oráculo supone esa misma trayectoria (segmento inicio→fin de cada modelo, muestreado cada 0.05"). Si un jugador real moviera modelos por trayectos curvos no se comprueba (el motor no los ofrece).',
 'Trayecto con desvío: el motor calcula para cada modelo el camino MÁS CORTO que rodea modelos propios y enemigos (grafo de visibilidad, polígono circunscrito de 64 lados: error <0.1% por exceso, nunca permite un camino ilegal) y expone u._paths; el oráculo verifica ese camino (longitud ≤ máximo, ninguna distancia < suma de radios con ningún modelo redondo). No se verifica que el camino sea el óptimo (el motor puede ser algo más restrictivo que el jugador en <0.1%).',
 'En combate = ≤3" Y visibles entre sí (Core 7.0, FAQ: estricto <3"). En partidas reales la visibilidad es la del motor (g.visible); en los escenarios dirigidos se usa campo abierto sin terreno (visibilidad trivial). El bloqueo por malla 3D no se verifica aquí (ver oráculo 5).',
 'Solo bases redondas: unidades con peana ovalada/rectangular (u.shape) se excluyen de todas las comprobaciones geométricas del trayecto (la rotación de la peana cambia su huella).',
 'Verticalidad (Core 15.2): se verifica horizontal + Σ|Δaltura| (muestreo 0.01") ≤ máximo con los MAPAS DE ALTURA de las mallas del mod (terrain_hf.js); no se verifica independientemente que cada pieza use la malla correcta (asignación kind→malla copiada del mod) ni la altura de las mallas. Tolerancia 0.06" (el motor muestrea cada 0.05" sobre una malla de 0.25"). Las subidas/bajadas en CARGA y pile-in se verifican solo en el motor (moveCost).',
 'Movimientos por habilidades que colocan/teletransportan (placedTurn, pendingTeleport, relicas, Sand and Bone) no pasan por translate() y no se verifican aquí; los modificadores fx de movimiento (move/run) se toman del propio motor para el límite superior.',
 'Regla de Uno: se verifica a partir de los eventos del motor (doMove/doShoot/doCharge/doFight y abilityUsed). Las excepciones fx (runThenShoot, runThenCharge, retreatThenShoot, retreatThenCharge, twoFights) se aceptan solo si la unidad lleva ese fx; no se verifica que cada habilidad concreta de los 43 ejércitos lo conceda con razón.',
 'Los límites "Once Per Turn/Battle (Army)" se comprueban con las banderas oncePer* de las propias habilidades del motor; que cada habilidad de cada ejército lleve la bandera correcta no se verifica de forma independiente (requeriría releer las 43 warscrolls).',
 'Reservas/refuerzos (u.reserve) no se verifican en este oráculo: en GH 2026-27 sólo las habilidades específicas de cada ejército las usan y no hay regla central de Reserves en el Core leído.'];
const V={},CHK={},AV={};const hit=id=>{CHK[id]=(CHK[id]||0)+1;};const viol=(id,m,c)=>{(V[id]=V[id]||[]).push(m+(c?' ['+c+']':''));};const av=(id,m)=>{(AV[id]=AV[id]||[]).push(m);};
const live=(g,p)=>g.units.filter(u=>!u.destroyed&&!u.reserve&&u.models&&u.models.length&&(p===undefined||u.owner===p));
const ok=u=>!u.shape&&u.models.every(m=>m.r>0);
const mgap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r;
const ugapAt=(ms,o)=>{let m=1e9;for(const x of ms)for(const y of o.models)m=Math.min(m,mgap(x,y));return m;};
const segDist=(p,a,b)=>{const ex=b.x-a.x,ey=b.y-a.y,L2=ex*ex+ey*ey;const t=L2<1e-12?0:Math.max(0,Math.min(1,((p.x-a.x)*ex+(p.y-a.y)*ey)/L2));return Math.hypot(p.x-(a.x+ex*t),p.y-(a.y+ey*t));};
const polyDist=(p,pts)=>{let m=1e9;for(let i=1;i<pts.length;i++)m=Math.min(m,segDist(p,{x:pts[i-1][0],y:pts[i-1][1]},{x:pts[i][0],y:pts[i][1]}));return m;};
const polyLen=pts=>{let l=0;for(let i=1;i<pts.length;i++)l+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);return l;};
const ptsOf=(u,i,b,a)=>{const sp=u._paths&&u._paths[i];if(sp&&sp.pts&&Math.hypot(sp.pts[0][0]-b.x,sp.pts[0][1]-b.y)<1e-6&&Math.hypot(sp.pts[sp.pts.length-1][0]-a.x,sp.pts[sp.pts.length-1][1]-a.y)<1e-6)return sp.pts;return [[b.x,b.y],[a.x,a.y]];};
const G=require('../engine/geom.js');
// ¿el modelo (con su peana real, círculo u óvalo) solapa con algún modelo de otra unidad en algún punto del camino? (muestreo 0.04"; GJK de geom.js para ovalados: ver límites)
const crossHits=(g,u,pts,mshape,skipOwn)=>{const out=[];const rm=mshape.r;for(const o of g.units){if(o===u||o.destroyed||o.reserve)continue;if(skipOwn&&o.owner===u.owner)continue;for(const b of o.models){const dd=polyDist(b,pts);if(dd>b.r+rm+0.1)continue;
  const L=polyLen(pts),n=Math.max(1,Math.ceil(L/0.04));let acc=0,seg=1,segLen=Math.hypot(pts[1][0]-pts[0][0],pts[1][1]-pts[0][1]);
  for(let k=0;k<=n;k++){const sdist=L*k/n;while(seg<pts.length-1&&acc+segLen<sdist-1e-12){acc+=segLen;seg++;segLen=Math.hypot(pts[seg][0]-pts[seg-1][0],pts[seg][1]-pts[seg-1][1]);}
   const t=segLen?(sdist-acc)/segLen:0,a=pts[seg-1],c=pts[seg];const TOL=0.002;const m2={...mshape,x:a[0]+(c[0]-a[0])*t,y:a[1]+(c[1]-a[1])*t};if(mshape.bx!==undefined){m2.bx=mshape.bx-TOL;m2.bz=mshape.bz-TOL;}m2.r=mshape.r-TOL;if(G.overlap(m2,b)){out.push({o,depth:G.gap(m2,b)});break;}}}}return out;};
// ---- verticalidad (Core 15.2): altura de la superficie de cada pieza alta a partir de los MAPAS DE ALTURA del mod (terrain_hf.js), consultados con código propio ----
const HFD=require('../engine/terrain_hf.js');
const hfMesh=(R)=>{let key=null,v=0;if(R.kind==='large'&&R.manor){key='Ruined_Manor';v=R.manor==='Ruined Manor 1'?1:0;}else if(R.kind==='large'){key='Ruined_Domicile';v=R.owner===1?1:0;}else if(R.kind==='small'){key='Ravaged_Shrine';v=R.owner===1?0:1;}else if(R.kind==='crypt')key='Crypt_of';
 if(!key||!HFD[key])return null;const m=HFD[key][v];if(!m._od){m._od=Buffer.from(m.h,'base64');m._omx=Math.max(...m._od)*0.05;}const W=R.x1-R.x0,D=R.y1-R.y0;return {m,rot:Math.abs(W-m.w)+Math.abs(D-m.d)>Math.abs(W-m.d)+Math.abs(D-m.w)};};
const surfO=(feats,x,y)=>{let h=0;for(const R of feats){if(x<R.x0||x>R.x1||y<R.y0||y>R.y1)continue;const hf=hfMesh(R);let t=0;
  if(!hf)t=R.tallH&&R.tallH>1?R.tallH:0;else if(hf.m._omx>1){const m=hf.m,cx=(R.x0+R.x1)/2,cy=(R.y0+R.y1)/2;let a=x-cx,b=y-cy;if(hf.rot){const q=a;a=b;b=-q;}const i=Math.floor((a+m.w/2)/0.25),j=Math.floor((b+m.d/2)/0.25);if(i>=0&&j>=0&&i<m.nx&&j<m.nz)t=m._od[j*m.nx+i]*0.05;}
  if(t>h)h=t;}return h;};
// recorrido total de un camino = longitud horizontal + Σ|Δaltura| muestreada cada 0.01"
const pathCostV=(g,pts)=>{const feats=g.features?g.features():[];const L=polyLen(pts);if(!feats.length)return L;const n=Math.max(1,Math.ceil(L/0.01));let acc=0,seg=1,sl=Math.hypot(pts[1][0]-pts[0][0],pts[1][1]-pts[0][1]),h0=surfO(feats,pts[0][0],pts[0][1]),c=0;
 for(let k=1;k<=n;k++){const sd=L*k/n;while(seg<pts.length-1&&acc+sl<sd-1e-12){acc+=sl;seg++;sl=Math.hypot(pts[seg][0]-pts[seg-1][0],pts[seg][1]-pts[seg-1][1]);}const t=sl?(sd-acc)/sl:0,a=pts[seg-1],cc=pts[seg];const h1=surfO(feats,a[0]+(cc[0]-a[0])*t,a[1]+(cc[1]-a[1])*t);c+=Math.abs(h1-h0);h0=h1;}return L+c;};
const isFly=(g,u)=>u.kw.includes('FLY')||(g.fx(u,'flyMove',{}).has);
const visB=(g,a,b,open)=>open||!g.visible||(g.visible(a,b,true)&&g.visible(b,a,true));
const tkk=g=>g.round*10+g.turn;
let OPEN=false; // true en los escenarios dirigidos (sin terreno: visibilidad trivial)
let games=0,CTX='';
// ---------- envoltura de translate: verificación completa del trayecto ----------
const MOVED=new Set();
const origT=P.translate;
const wrapT=function(u,dest,maxD,rule){
 const g=this;const roundOK=true;const before=u.models.map(m=>({x:m.x,y:m.y,r:m.r}));MOVED.add(u);
 const res=origT.call(this,u,dest,maxD,rule);
 if(!roundOK||!before.length)return res;
 const after=u.models.map(m=>({x:m.x,y:m.y,r:m.r}));if(after.length!==before.length)return res;
 const moved=after.some((a,i)=>Math.hypot(a.x-before[i].x,a.y-before[i].y)>1e-9);if(!moved)return res;
 const fly=isFly(g,u);const kind=rule;const id='MOVE-'+kind;
 // T1 distancia por modelo ≤ maxD
 hit(id+'-dist');let mxd=0;for(let i=0;i<after.length;i++)mxd=Math.max(mxd,Math.hypot(after[i].x-before[i].x,after[i].y-before[i].y));
 if(mxd>maxD+1e-6)viol(id+'-dist',`${u.name} movió un modelo ${mxd.toFixed(3)}" > máximo ${maxD.toFixed(3)}"`,CTX);
 if(!fly){hit('MOVE-through');for(let i=0;i<after.length;i++){const pts=ptsOf(u,i,before[i],after[i]);hit('MOVE-pathlen');if(polyLen(pts)>maxD+1e-6)viol('MOVE-pathlen',`${u.name}: un modelo recorrió ${polyLen(pts).toFixed(3)}" por su camino > máximo ${maxD.toFixed(3)}"`,CTX);hit('MOVE-vertical');{const pc=pathCostV(g,pts);if(pc>maxD+0.06)viol('MOVE-vertical',`${u.name}: camino horizontal+vertical ${pc.toFixed(3)}" > máximo ${maxD.toFixed(3)}" (Core 15.2)`,CTX);}
  for(const h of crossHits(g,u,pts,u.models[i],false))viol('MOVE-through',`${u.name}→${h.o.name} (${h.o.owner===u.owner?'propio':'enemigo'}): el camino de un modelo atraviesa un modelo`,CTX);}}
 if(!ok(u))return res; // el resto usa distancias circulares: solo bases redondas
 // T2 tablero y T3 no acabar sobre otro modelo
 hit('MOVE-board');for(const a of after)if(a.x-a.r<-1e-6||a.y-a.r<-1e-6||a.x+a.r>g.W+1e-6||a.y+a.r>g.H+1e-6)viol('MOVE-board',`${u.name} acabó fuera del tablero (${a.x.toFixed(2)},${a.y.toFixed(2)})`,CTX);
 hit('MOVE-overlap');for(const o of g.units){if(o===u||o.destroyed||o.reserve||!ok(o))continue;for(const b of o.models){for(const a of after)if(mgap(a,b)<-1e-6)viol('MOVE-overlap',`${u.name} acabó solapando a ${o.name} (${mgap(a,b).toFixed(3)}")`,CTX);}}
 // T4 no atravesar modelos (sin FLY): trayecto de cada modelo = segmento inicio→fin
 // T5 «cannot move into combat during any part of that move» (normal/run; sin FLY), muestreado cada 0.05"
 if((kind==='noCombat')&&!fly){hit('MOVE-no-combat-path');const foes=live(g,1-u.owner).filter(ok);const PT=after.map((a,i)=>ptsOf(u,i,before[i],a));const LEN=PT.map(polyLen);const D=Math.max(...LEN);const steps=Math.max(1,Math.ceil(D/0.05));
  const at=(pts,s)=>{let acc=0;for(let k=1;k<pts.length;k++){const l=Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]);if(acc+l>=s-1e-12){const t=l?(s-acc)/l:0;return {x:pts[k-1][0]+(pts[k][0]-pts[k-1][0])*t,y:pts[k-1][1]+(pts[k][1]-pts[k-1][1])*t};}acc+=l;}const e=pts[pts.length-1];return {x:e[0],y:e[1]};};
  for(let s=1;s<=steps;s++){const tt=D*s/steps;const ms=before.map((b,i)=>{const q=at(PT[i],Math.min(tt,LEN[i]));return {x:q.x,y:q.y,r:b.r};});for(const e of foes){if(ugapAt(ms,e)<3-1e-9&&visB(g,{models:ms,name:u.name,kw:u.kw,fx:u.fx,owner:u.owner,id:u.id},e,OPEN)){viol('MOVE-no-combat-path',`${u.name} entró en combate con ${e.name} durante el trayecto (gap ${ugapAt(ms,e).toFixed(2)}")`,CTX);s=steps+1;break;}}}}
 // T6 no acabar en combate: normal/run/FLY (cualquier regla ≠ retreat/charge/mustCombat) y retirada (cualquier enemigo ≤3", sin visibilidad)
 if(kind==='noCombat'||kind==='noCombatEnd'){hit('MOVE-end-combat');for(const e of live(g,1-u.owner).filter(ok)){const gp=ugapAt(after,e);if(gp<3-1e-9&&visB(g,{models:after,name:u.name,kw:u.kw,fx:u.fx,owner:u.owner,id:u.id},e,OPEN))viol('MOVE-end-combat',`${u.name} (${kind}${fly?' FLY':''}) acabó en combate con ${e.name} (${gp.toFixed(2)}")`,CTX);}}
 if(kind==='retreat'){hit('MOVE-retreat-end');for(const e of live(g,1-u.owner).filter(ok)){const gp=ugapAt(after,e);if(gp<3-1e-9)viol('MOVE-retreat-end',`${u.name} se retiró y acabó a ${gp.toFixed(2)}" de ${e.name} (<3")`,CTX);}}
 if(kind==='charge'){hit('MOVE-charge-end');let m=1e9;for(const e of live(g,1-u.owner)){if(!ok(e))continue;m=Math.min(m,ugapAt(after,e));}if(m>0.5+1e-6&&m<1e8)viol('MOVE-charge-end',`${u.name} cargó y acabó a ${m.toFixed(2)}" del enemigo más cercano (>½")`,CTX);}
 return res;};
// ---------- pile-in: 3" por modelo, sin atravesar modelos, sin solapar ----------
const origPI=P.pileIn;
const wrapPI=function(u){MOVED.add(u);const g=this;const rd=ok(u);const before=u.models.map(m=>({x:m.x,y:m.y,r:m.r}));const r=origPI.call(this,u);if(!rd||before.length!==u.models.length)return r;
 const after=u.models.map(m=>({x:m.x,y:m.y,r:m.r}));const fly=isFly(g,u);
 hit('PILE-dist');for(let i=0;i<after.length;i++){const d=Math.hypot(after[i].x-before[i].x,after[i].y-before[i].y);if(d>3+1e-6)viol('PILE-dist',`${u.name}: un modelo se movió ${d.toFixed(3)}" en el pile-in (>3")`,CTX);}
 hit('PILE-overlap');for(const o of g.units){if(o===u||o.destroyed||o.reserve||!ok(o))continue;for(const b of o.models)for(const a of after)if(mgap(a,b)<-1e-6)viol('PILE-overlap',`${u.name} acabó el pile-in solapando a ${o.name}`,CTX);}
 if(!fly){hit('PILE-through');for(let i=0;i<after.length;i++){const pts=[[before[i].x,before[i].y],[after[i].x,after[i].y]];if(polyLen(pts)<1e-9)continue;for(const h of crossHits(g,u,pts,u.models[i],false))viol('PILE-through',`${u.name} atravesó un modelo de ${h.o.name} (${h.o.owner===u.owner?'propio':'enemigo'}) en el pile-in`,CTX);}}
 return r;};
// ---------- Regla de Uno: registro de habilidades Core por unidad y fase ----------
let LOG=null;const phaseKey=g=>g.round+'.'+g.turn+'.'+g.phase;
const O={};for(const n of ['doMove','doShoot','doCharge','doFight','useAbilities'])O[n]=P[n];
const wrapMove=function(u,kind,dest){const wasPlaced=u.placedTurn===tkk(this)&&kind!=='none';const r=O.doMove.call(this,u,kind,dest);if(LOG&&wasPlaced&&r&&(kind==='normal'||kind==='run'||kind==='retreat')){hit('SETUP-nomove');viol('SETUP-nomove',`${u.name} usó ${kind} en el mismo turno en que fue colocada (Core 24.0)`,CTX);}
 if(LOG&&kind!=='none'&&(kind==='normal'||kind==='run'||kind==='retreat')&&r!==false&&!u.destroyed)LOG.push({k:'move:'+kind,u,ph:phaseKey(this),tk:tkk(this),g:this});return r;};
const wrapShoot=function(u,t){const had=u.noShootT===tkk(this);const r=O.doShoot.call(this,u,t);if(LOG&&!had)LOG.push({k:'shoot',u,ph:phaseKey(this),tk:tkk(this),g:this,ran:u.ranTurn===tkk(this),ret:u.noShootT===tkk(this)});return r;};
const wrapCharge=function(u,t){MOVED.add(u);const g=this;const rd=true;const before=u.models.map(m=>({x:m.x,y:m.y,r:m.r}));const r=O.doCharge.call(this,u,t);if(LOG)LOG.push({k:'charge',u,ph:phaseKey(this),tk:tkk(this),g:this});
 if(!rd||before.length!==u.models.length)return r;const after=u.models.map(m=>({x:m.x,y:m.y,r:m.r}));if(!after.some((a,i)=>Math.hypot(a.x-before[i].x,a.y-before[i].y)>1e-9))return r;
 const fly=isFly(g,u);hit('CHARGE-path');
  for(let i=0;i<after.length;i++){const pts=ptsOf(u,i,before[i],after[i]);if(!fly&&polyLen(pts)>13+1e-6)viol('CHARGE-path',`${u.name}: la carga recorrió ${polyLen(pts).toFixed(2)}" por el camino (>12+1 posible)`,CTX);
  if(!fly)for(const h of crossHits(g,u,pts,u.models[i],false))viol('CHARGE-path',`${u.name}→${h.o.name}: la carga atraviesa un modelo (${h.o.owner===u.owner?'propio':'enemigo'})`,CTX);}
 if(!ok(u))return r;
 for(const a of after)if(a.x-a.r<-1e-6||a.y-a.r<-1e-6||a.x+a.r>g.W+1e-6||a.y+a.r>g.H+1e-6)viol('CHARGE-path',`${u.name} acabó la carga fuera del tablero`,CTX);
 let mn=1e9;for(const e of live(g,1-u.owner)){if(ok(e))mn=Math.min(mn,ugapAt(after,e));}if(mn<1e8&&!(t&&(t.pseudo||!ok(t)))){hit('CHARGE-end');if(mn>0.5+1e-6)viol('CHARGE-end',`${u.name} cargó y acabó a ${mn.toFixed(2)}" del enemigo más cercano (>½")`,CTX);}
 return r;};
const wrapFight=function(u){if(LOG)LOG.push({k:'fight',u,ph:phaseKey(this),tk:tkk(this),g:this});return O.doFight.call(this,u);};
// colocación / teletransporte (Core 24.0, 15.1): cualquier unidad cuyas posiciones cambian durante useAbilities sin pasar por translate/carga/pile-in fue «colocada»: todos sus modelos, en el tablero, sin solapar, coherentes
const cohOK=u=>{const ms=u.models;const need=ms.length>=7?2:1;const cr=(u.coh||0.5)+1e-6;for(const m of ms){let c=0;for(const o of ms)if(o!==m&&Math.hypot(m.x-o.x,m.y-o.y)-m.r-o.r<=cr)c++;if(c<need&&ms.length>1)return false;}
 // grupo único (conexión)
 const seen=new Set([0]),q=[0];while(q.length){const i=q.pop();for(let j=0;j<ms.length;j++)if(!seen.has(j)&&Math.hypot(ms[i].x-ms[j].x,ms[i].y-ms[j].y)-ms[i].r-ms[j].r<=cr){seen.add(j);q.push(j);}}return seen.size===ms.length;};
// condiciones de colocación de cada habilidad (texto de compiled/abilities.json): gt6 = >6" de todas las enemigas; e1 = dentro de 1" de un borde; w3/w6 = wholly dentro de 3"/6" de un borde; terr = wholly en territorio propio; nc = no en combate
const PLACE={'Fated Arrival':['terr','e1','gt6'],'Squigalanche':['terr','w3','gt6'],'Lie of the Land':['w6','gt6'],'Rapid Relocation':['gt6'],'Leap into the Storm':['gt6'],'Daemonic Summoning':['gt6'],'Cackling Arrival':['gt6'],"Let's Get Stuck In":['terr','w6','nc'],
 'Bellowing Arrival':['e1','gt6'],"'Ere We Go!":['gt6'],'Dread Descent':['gt6'],'Contingent Arrival':['w3','gt6'],'Chameleon Ambush':['gt6'],'Blessed by the Old Ones':['gt6'],'Gnawhole Ambush':['c6','gt9'],'Dreaded Arrival':['terr','e1','gt6'],
 'Swoop Down':['gt6'],'The Rising Dead':['w3','gt6'],'Lightning-Strike Arrival':['gt6'],'Walkers of the Hidden Paths':['gt6'],'Mark of Tzeentch':['gt6'],'Fold Reality':['gt6'],'Call for Reinforcements':['terr','w6','nc'],'Strike and Fade':['gt6']};
const supPts=(m,N=64)=>{const o=[];for(let k=0;k<N;k++){const a=2*Math.PI*k/N;o.push(G.sup(m,Math.cos(a),Math.sin(a)));}return o;};
const edgeD=(q,g)=>Math.min(q[0],q[1],g.W-q[0],g.H-q[1]);
const placeCond=(g,u,c)=>{const foes=live(g,1-u.owner);
 if(c==='gt6'||c==='gt9'){const lim=c==='gt6'?6:9;for(const e of foes)for(const b of e.models)for(const m of u.models){const gp=e.shape||!ok(u)?G.gap(m,b):mgap(m,b);if(gp<=lim-1e-9)return `a ${gp.toFixed(2)}" de ${e.name} (>${lim}" exigido)`;}return null;}
 if(c==='nc'){for(const e of foes)for(const b of e.models)for(const m of u.models)if(G.gap(m,b)<3-1e-9)return `en combate con ${e.name}`;return null;}
 if(c==='e1'){let best=1e9;for(const m of u.models)for(const q of supPts(m))best=Math.min(best,edgeD(q,g));return best<=1+1e-6?null:`a ${best.toFixed(2)}" del borde (≤1" exigido)`;}
 if(c==='w3'||c==='w6'){const L=c==='w3'?3:6;for(const m of u.models)for(const q of supPts(m))if(edgeD(q,g)>L+1e-6)return `un punto de la peana a ${edgeD(q,g).toFixed(2)}" del borde (wholly ≤${L}" exigido)`;return null;}
 if(c==='c6'){const cs=[[0,0],[g.W,0],[0,g.H],[g.W,g.H]];return cs.some(cn=>u.models.every(m=>supPts(m).every(q=>Math.hypot(q[0]-cn[0],q[1]-cn[1])<=6+1e-6)))?null:'no wholly dentro de 6" de una esquina';}
 if(c==='terr'){const T=g.cfg.territory(u.owner);for(const m of u.models){if(!T({x:m.x,y:m.y}))return 'centro fuera del territorio propio';for(const q of supPts(m))if(!T({x:q[0],y:q[1]}))return 'parte de la peana fuera del territorio propio (wholly exigido)';}return null;}
 return null;};
let EVCUR=null;
const wrapUA=function(phase,tag){const e0=EVCUR?EVCUR.length:0;const g=this;const snap=new Map();for(const u of g.units)snap.set(u,u.destroyed||u.reserve?null:JSON.stringify(u.models.map(m=>[+m.x.toFixed(4),+m.y.toFixed(4)])));MOVED.clear();
 const r=O.useAbilities.call(this,phase,tag);
 for(const u of g.units){const b=snap.get(u),a=u.destroyed||u.reserve?null:JSON.stringify(u.models.map(m=>[+m.x.toFixed(4),+m.y.toFixed(4)]));if(!a||a===b||MOVED.has(u))continue;
  // colocada (o movida por una habilidad que no usa translate)
  hit('SETUP-board');if(!ok(u))continue;
  for(const m of u.models)if(m.x-m.r<-1e-6||m.y-m.r<-1e-6||m.x+m.r>g.W+1e-6||m.y+m.r>g.H+1e-6)viol('SETUP-board',`${u.name} quedó con un modelo fuera del tablero tras una habilidad (${phase})`,CTX);
  hit('SETUP-overlap');for(const o of g.units){if(o===u||o.destroyed||o.reserve||!ok(o))continue;for(const b2 of o.models)for(const m of u.models)if(mgap(m,b2)<-1e-6)viol('SETUP-overlap',`${u.name} quedó solapando a ${o.name} tras una habilidad (${phase})`,CTX);}
  hit('SETUP-coherency');if(!cohOK(u))viol('SETUP-coherency',`${u.name} quedó sin coherencia tras una habilidad (${phase}): Core 15.1 «any time a unit is set up or ends a move»`,CTX);
  {const evs=(EVCUR||[]).slice(e0).filter(e=>e.owner===u.owner||e.unit===u);const names=[...new Set(evs.map(e=>{const nm=String(e.name);return nm.includes(':')?nm.split(':').pop():nm;}))].filter(n=>PLACE[n]);
   if(names.length){hit('SETUP-cond');const fails=names.map(n=>{for(const c of PLACE[n]){const r=placeCond(g,u,c);if(r)return `${n}: ${u.name} ${r}`;}return null;});if(fails.every(f=>f))viol('SETUP-cond',fails.join(' | '),CTX);}
   else{hit('SETUP-unknown');av('SETUP-sin-regla',`${u.name} colocada por una habilidad no tabulada (${evs.map(e=>e.name).join(',')||'ninguna registrada'})`);}}
  hit('SETUP-count');if(b!==null&&b!==undefined&&JSON.parse(b).length!==u.models.length)viol('SETUP-count',`${u.name} cambió su número de modelos al colocarla (${JSON.parse(b).length}→${u.models.length})`,CTX);}
 return r;};
const checkOne=()=>{ // por unidad: fases y turnos
 const by=new Map();for(const e of LOG){const key=e.u.id+'|'+e.ph;(by.get(key)||by.set(key,[]).get(key)).push(e);}
 for(const [key,L] of by){const u=L[0].u,g=L[0].g;
  const core=L.filter(e=>e.k.startsWith('move')||e.k==='charge'||e.k==='shoot'||e.k==='fight');
  hit('ONE-core');
  const nm=L.filter(e=>e.k.startsWith('move')).length;if(nm>1)viol('ONE-core',`${u.name} J${u.owner+1} usó ${nm} habilidades de movimiento (${L.filter(e=>e.k.startsWith('move')).map(e=>e.k).join('+')}) en la fase ${L[0].ph}`,CTX);
  const nf=L.filter(e=>e.k==='fight').length;if(nf>1&&!g.fx(u,'twoFights',{}).has&&!u._tf)viol('ONE-core',`${u.name} luchó ${nf} veces en la fase ${L[0].ph} sin efecto de doble lucha`,CTX);
  if(L.filter(e=>e.k==='shoot').length>1)viol('ONE-core',`${u.name} disparó más de una vez en la fase ${L[0].ph}`,CTX);
  if(L.filter(e=>e.k==='charge').length>1)viol('ONE-core',`${u.name} cargó más de una vez en la fase ${L[0].ph}`,CTX);}
 // Core 14.2 SHOOT: «has not used a Run or Retreat ability this turn»; 14.3 CHARGE ídem — por turno
 const byT=new Map();for(const e of LOG){const key=e.u.id+'|'+e.tk;(byT.get(key)||byT.set(key,[]).get(key)).push(e);}
 for(const [key,L] of byT){const u=L[0].u,g=L[0].g;hit('ONE-runshoot');const rr=L.find(e=>e.k==='move:run'),rt=L.find(e=>e.k==='move:retreat');
  const sh=L.find(e=>e.k==='shoot'),ch=L.find(e=>e.k==='charge');
  if(rr&&sh&&!g.fx(u,'runThenShoot',{}).has&&!u._rts)viol('ONE-runshoot',`${u.name} corrió y disparó en el mismo turno sin runThenShoot`,CTX);
  if(rt&&sh&&!g.fx(u,'retreatThenShoot',{}).has)viol('ONE-runshoot',`${u.name} se retiró y disparó en el mismo turno`,CTX);
  if(rt&&ch&&!g.fx(u,'retreatThenCharge',{}).has)viol('ONE-runshoot',`${u.name} se retiró y cargó en el mismo turno`,CTX);
  if(rr&&ch&&!g.fx(u,'runThenCharge',{}).has&&!g.fx(u,'roadCharge',{}).has)viol('ONE-runshoot',`${u.name} corrió y cargó en el mismo turno`,CTX);}};
// habilidades (no Core): 28.2 Once Per Phase/Turn/Battle por abilityUsed
const checkAbil=(ev)=>{ // ev: lista de {owner,name,phase,unit,round,turn}
 const ph=new Map(),tn=new Map(),bt=new Map();
 for(const e of ev){hit('ONE-abil');const kp=e.owner+'|'+e.name+'|'+(e.unit?e.unit.id:'-')+'|'+e.round+'.'+e.turn+'.'+e.phase;
  if(ph.has(kp))viol('ONE-abil',`${e.name} (J${e.owner+1}${e.unit?' '+e.unit.name:''}) usada 2 veces en la misma fase ${e.phase} de ${e.round}.${e.turn}`,CTX);ph.set(kp,1);
  const kt=e.owner+'|'+e.name+'|'+(e.unit?e.unit.id:'-')+'|'+e.round+'.'+e.turn;if(e.op&&tn.has(kt))viol('ONE-abil',`${e.name} Once Per Turn usada 2 veces`,CTX);if(e.op)tn.set(kt,1);
  const kb=e.owner+'|'+e.name+'|'+(e.unit?e.unit.id:'-');if(e.ob&&bt.has(kb))viol('ONE-abil',`${e.name} Once Per Battle usada 2 veces`,CTX);if(e.ob)bt.set(kb,1);}};
const abilFlags=(g,e)=>{let f={};for(const o of [0,1])for(const a of (g.abilities&&g.abilities[o]||[]))if(a.name===e.name&&o===e.owner)f={op:!!(a.oncePerTurn||a.oncePerTurnArmy),ob:!!(a.oncePerBattle||a.oncePerBattleArmy)};
 const ua=g.unitAbilities&&Object.entries(g.unitAbilities).find(([k])=>k===e.name);if(ua){f={op:false,ob:!!(ua[1].oncePerBattle||ua[1].oncePerBattleArmy)};}return f;};

// ================= PARTIDAS REALES =================
const origEmit=P.emit;
for(let seed=1;seed<=N;seed++){
 const plan=(seed%12)+1;CTX=`seed ${seed} plan ${plan}`;LOG=[];OPEN=false;const EV=[];EVCUR=EV;
 P.translate=wrapT;P.pileIn=wrapPI;P.doMove=wrapMove;P.doShoot=wrapShoot;P.doCharge=wrapCharge;P.doFight=wrapFight;P.useAbilities=wrapUA;
 P.emit=function(n,d){if(n==='abilityUsed'&&d){const e={owner:d.owner,name:d.name,phase:d.phase,unit:d.unit,round:this.round,turn:this.turn};Object.assign(e,abilFlags(this,e));EV.push(e);}return origEmit.apply(this,arguments);};
 try{run(seed,files[(seed*5)%files.length],files[(seed*7+3)%files.length],false,{deploy:true,pre:{attacker:seed%2,realm:'Aqshy',map:'horizontal',own:'B'},onGame:g=>{g.cfg.gh=plan;g.cfg.W=60;g.cfg.H=44;g.cfg.attacker=seed%2;g.cfg.defender=1-seed%2;}});}
 catch(e){viol('CRASH',e.message+' '+(e.stack||'').split('\n')[1],CTX);}
 finally{P.translate=origT;P.pileIn=origPI;P.doMove=O.doMove;P.doShoot=O.doShoot;P.doCharge=O.doCharge;P.doFight=O.doFight;P.useAbilities=O.useAbilities;P.emit=origEmit;}
 try{checkOne();checkAbil(EV);}catch(e){viol('CRASH',e.message+' (check) '+(e.stack||'').split('\n')[1],CTX);}
 LOG=null;games++;
}

// ================= ESCENARIOS DIRIGIDOS (arena limpia, sin terreno) =================
const mkArena=()=>{let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};
 try{run(1,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=1;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}
 for(const u of g.units)if(u.shape){u.shape=undefined;for(const m of u.models){delete m.bx;delete m.bz;m.r=Math.max(m.r||0.6,0.6);}}
 g.terrain=[];g.objectives=[];g.round=2;g.turn=1;g.active=0;
 let F=g.units.find(u=>u.owner===0&&u!==g.units.find(z=>z.owner===0&&z.models.length===1&&!z.destroyed)&&!u.destroyed);if(F){F.models=F.models.slice(0,1);F.shape=undefined;for(const m of F.models){delete m.bx;delete m.bz;m.r=Math.max(m.r||0.6,0.6);}}
 const us=g.units.filter(u=>u.models.length===1&&!u.destroyed);const A=us.find(u=>u.owner===0),B=us.find(u=>u.owner===1);let C=us.find(u=>u.owner===1&&u!==B)||null;if(!C){C=g.units.find(u=>u.owner===1&&u!==B&&!u.destroyed);if(C){C.models=C.models.slice(0,1);C.shape=undefined;for(const m of C.models){delete m.bx;delete m.bz;m.r=Math.max(m.r||0.6,0.6);}}}
 for(const u of g.units)if(u!==A&&u!==B&&u!==C&&u!==F)u.models.forEach((m,i)=>{m.x=2+(u.id%20)*2.7+i*0.01;m.y=u.owner?3:41;});
 A.ward=null;B.ward=null;A.fx=[];B.fx=[];A.kw=A.kw.filter(k=>k!=='FLY');B.kw=B.kw.filter(k=>k!=='FLY');if(C){C.fx=[];C.kw=C.kw.filter(k=>k!=='FLY');}
 A.mv=Math.max(6,typeof A.mv==='number'?A.mv:6);return {g,A,B,C,F};};
const put=(u,x,y)=>{u.hp=1e6;u.dmg=0;u.noChargeT=undefined;u.noShootT=undefined;u.chargedTurn=undefined;u.models[0].x=x;u.models[0].y=y;};
const rad=u=>u.models[0].r;
P.translate=wrapT;P.pileIn=wrapPI;P.doCharge=wrapCharge;OPEN=true;CTX='dirigido';
{const {g,A,B,C,F}=mkArena();const Mv=A.mv;
 // D1: enemigo justo delante, destino detrás: sin FLY nunca lo atraviesa y no entra en combate; con FLY lo sobrevuela y llega completo
 put(A,15,22);put(B,15+rad(A)+rad(B)+8,22);if(C)put(C,50,40);const dest={x:15+Mv,y:22};
 g.doMove(A,'normal',{x:15+Mv,y:22});hit('D1-nofly');const xr=A.models[0].x;if(xr>B.models[0].x-rad(A)-rad(B)-3+1e-6)viol('D1-nofly',`Normal Move con un enemigo delante: acabó en x=${xr.toFixed(2)} (enemigo en x=${B.models[0].x.toFixed(2)})`);
 // D2: enemigo a un lado (2" laterales): el trayecto rozaría <3": sin FLY no puede recorrer el tramo cercano de ese rango en línea recta (entra en combate) → debe pararse antes o desviarse; nunca acabar en combate
 for(const off of [1.6,2.4,2.9,3.2,4]){A.models[0].x=15;A.models[0].y=22;put(B,15+Mv/2,22+rad(A)+rad(B)+off);g.doMove(A,'normal',{x:15+Mv,y:22});hit('D2-skim');}
 // D3: FLY — sobrevuela un modelo enemigo situado justo en el camino y el rango de combate, y llega entero
 A.kw.push('FLY');const mv0=A.mv;A.mv=16;A.models[0].x=15;A.models[0].y=22;put(B,15+rad(A)+rad(B)+3.5,22);A.fx=[];const x0=A.models[0].x;g.doMove(A,'normal',{x:15+16,y:22});hit('D3-fly');
 const dd=A.models[0].x-x0;if(dd<16-0.5-1e-6)viol('D3-fly',`FLY: no sobrevoló al enemigo y sus rangos de combate (recorrió ${dd.toFixed(2)}" de 16"; el destino legal existe más allá del enemigo)`);
 if(ugapAt(A.models,B)<3-1e-9)viol('D3-fly','FLY acabó en combate');A.mv=mv0;
 A.kw=A.kw.filter(k=>k!=='FLY');
 // D4: retirada a través del rango de otro enemigo (permitida) y que acabe fuera de TODOS los combat ranges
 if(C){put(A,15,22);put(B,15+rad(A)+rad(B)+1,22);put(C,15-rad(A)-rad(C)-2.4,22+rad(A)+rad(C)+0.5);A.fx=[];B.fx=[];C.fx=[];g.doMove(A,'retreat',{x:15,y:22-Mv});hit('D4-retreat');}
 // D5: carga: no atraviesa modelos enemigos; sí puede pasar por el rango de combate de otro enemigo
 if(C){g.rollHooks={0:(k,n)=>k==='charge'?12:null};A.fx=[];put(A,15,22);put(B,15+rad(A)+rad(B)+7,22);put(C,15+rad(A)+rad(C)+3.5,22+rad(A)+rad(C)+1.2);const bx=A.models[0].x;g.doCharge(A,B);hit('D5-charge');g.rollHooks=null;}
 // D5b: carga con un enemigo C JUSTO en el camino hacia B: la carga puede pasar por el rango de combate de C pero no por el modelo → nunca atraviesa
 if(C){for(const off of [0,0.4,-0.4,0.9]){g.rollHooks={0:(k,n)=>k==='charge'?12:null};A.fx=[];put(A,15,22);put(C,15+rad(A)+rad(C)+4,22+off);put(B,15+rad(A)+rad(C)*2+rad(B)+4+5,22);g.doCharge(A,B);g.rollHooks=null;hit('D5b-charge-block');}}
 // D4b: retirada con un enemigo C JUSTO detrás: puede pasar por su rango pero no atravesarlo ni acabar a <3"
 if(C){for(const off of [0,0.5,-0.5]){put(A,30,22);put(B,30+rad(A)+rad(B)+1,22);put(C,30-rad(A)-rad(C)-4,22+off);A.fx=[];B.fx=[];C.fx=[];A.mv=10;g.doMove(A,'retreat',{x:30-10,y:22});hit('D4b-retreat-block');}}
 // D4c: retirada con un enemigo C a un lado del destino directo (a ~2" del punto final): el destino recto es ilegal (acabaría a <3") → debe elegir otro; nunca acabar en combat range
 if(C){for(const dy of [2.8,3.4,-3.4]){put(A,30,22);put(B,30+rad(A)+rad(B)+1,22);put(C,22,22+dy);A.fx=[];B.fx=[];C.fx=[];A.mv=10;g.doMove(A,'retreat',{x:20,y:22});hit('D4c-retreat-side');}}
 // D9: DESVÍO EXACTO alrededor de un modelo PROPIO en el camino (Core 15.0): longitud mínima analítica de rodear un círculo: 2·√(d²−R²)+R·(π−2·acos(R/d)) (S y E a la misma distancia d del centro, en línea)
 if(F&&B&&C){let nOk=0;const Rr=rad(A)+rad(F);const cases=[];for(const dd of [2*Rr+0.3,2*Rr+1,2*Rr+2.5,2*Rr+5]){const dc=dd/2,la=2*Math.sqrt(dc*dc-Rr*Rr)+Rr*(Math.PI-2*Math.acos(Rr/dc));cases.push([dd,la+0.3],[dd,Math.max(dd+0.05,la-0.3)]);}
  for(const [dd,mvv] of cases){const R=Rr,dc=dd/2;if(dc<=R+0.01)continue;const lenAn=2*Math.sqrt(dc*dc-R*R)+R*(Math.PI-2*Math.acos(R/dc));
   put(B,55,40);put(C,55,5);put(F,15+dc,22);put(A,15,22);A.fx=[];F.fx=[];A.mv=mvv;const xs=A.models[0].x;g.doMove(A,'normal',{x:15+dd,y:22});const reached=Math.abs(A.models[0].x-(15+dd))<0.3&&Math.abs(A.models[0].y-22)<0.3;hit('D9-detour');nOk++;
   if(lenAn<=mvv-0.02&&!reached)viol('D9-detour',`rodear al propio ${F.name}: camino mínimo ${lenAn.toFixed(3)}" ≤ Move ${mvv}" pero el motor no llegó al destino (x=${A.models[0].x.toFixed(2)},y=${A.models[0].y.toFixed(2)})`);
   if(lenAn>mvv+0.02&&reached)viol('D9-detour',`rodear al propio ${F.name}: camino mínimo ${lenAn.toFixed(3)}" > Move ${mvv}" pero el motor llegó al destino`);}
  A.mv=Mv;}
 // D10: verticalidad: una pieza de terreno alta (mesh Ruined Domicile del mod) en el camino; se comprueba por el wrapper (horizontal+vertical ≤ Move) y que se llegue a subirla (hay vertical>0)
 {const R={kind:'large',owner:0,x0:20,x1:26,y0:21,y1:23,tallH:0};const feats=[R];g.terrain=[R];g.relics=[];g.extraTF=[];g.icons=[];g._tallF=null;g._tallFn=-1;put(A,15,22);if(F)put(F,5,5);put(B,55,40);if(C)put(C,55,5);A.fx=[];A.mv=14;const pts=[[15,22],[29,22]];let vv=0;try{vv=pathCostV(g,pts)-14;}catch(e){}
  g.doMove(A,'normal',{x:29,y:22});hit('D10-vertical');if(process.env.DBG)console.log('D10 extra vertical',vv.toFixed(2),'x final',A.models[0].x.toFixed(2));
  if(vv>0.3&&A.models[0].x>29-1e-6)viol('D10-vertical',`el camino sobre la pieza alta cuesta ${(vv+14).toFixed(2)}" (>Move 14") y el motor llegó igualmente`);g.terrain=[];g._tallF=null;g._tallFn=-1;A.mv=Mv;}
 // D6: borde del tablero
 put(A,2,22);put(B,50,40);if(C)put(C,50,5);g.doMove(A,'normal',{x:-20,y:22});hit('D6-edge');
 // D7: distancia exacta en campo abierto
 if(F)put(F,5,5);put(A,15,22);put(B,55,40);if(C)put(C,55,5);const a0=A.models[0].x;g.doMove(A,'normal',{x:15+30,y:22});hit('D7-exact');const dm=A.models[0].x-a0;const expd=A.mv+g.fx(A,'move',{}).sum;if(dm<expd-0.25-1e-6)viol('D7-exact',`en campo abierto un Normal Move recorrió ${dm.toFixed(2)}" < Move ${expd}" (−0.25" de tolerancia de muestreo)`);if(dm>expd+1e-6)viol('D7-exact',`Normal Move recorrió ${dm.toFixed(2)}" > Move ${expd}"`);
 // D8: Regla de Uno en vivo: dos doMove seguidos de la misma unidad el motor NO lo impide por sí mismo (lo impide el bucle de fases): se documenta como límite
}
// D11: CALL FOR REINFORCEMENTS (Spearhead 7.0): wholly en territorio propio, wholly a ≤6" del borde del CAMPO (60×44 en GH), no en combate, sin solapar, en el tablero
{const bad=[];let n=0;for(let plan=1;plan<=12;plan+=1)for(const pl of [0,1]){const {g}=mkArena();g.cfg.gh=plan;try{g.ghSetup&&g.ghSetup();}catch(e){}
  const u=g.units.find(x=>x.owner===pl&&!x.destroyed&&x.models.length>=1);if(!u)continue;const saved=u.models;u.models=[];u.destroyed=true;u.reinf=true;u.replaced=false;
  let seed=plan*7+pl;const rn=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};const ag={deployPoint:()=>({x:rn()*g.W,y:rn()*g.H})};
  const ms=g.reinfSpot&&g.reinfSpot(pl,u,saved.length,ag);if(!ms)continue;n++;hit('D11-reinf');const T=g.cfg.territory(pl);const foes=live(g,1-pl).filter(ok);
  for(const m of ms){const dirs=[];for(let k=0;k<64;k++){const a=2*Math.PI*k/64;dirs.push([Math.cos(a),Math.sin(a)]);}
   // punto más alejado de la peana respecto del borde más cercano (6" → todos los puntos de la peana a ≤6" del borde)
   let far=0;for(const [dx,dy] of dirs){const q=G.sup(m,dx,dy);far=Math.max(far,Math.min(q[0],q[1],g.W-q[0],g.H-q[1]));}
   if(far>6+1e-6)bad.push(`plan ${plan} J${pl+1}: modelo con puntos a ${far.toFixed(2)}" del borde del campo (>6")`);
   if(m.x-m.r<-1e-6||m.y-m.r<-1e-6||m.x+m.r>g.W+1e-6||m.y+m.r>g.H+1e-6)bad.push(`plan ${plan}: fuera del tablero`);
   for(const [dx,dy] of dirs){const q=G.sup(m,dx,dy);if(!T({x:q[0],y:q[1]}))bad.push(`plan ${plan} J${pl+1}: la peana sale del territorio propio`);}
   for(const e of foes)for(const b of e.models)if(Math.hypot(m.x-b.x,m.y-b.y)-m.r-b.r<3-1e-9)bad.push(`plan ${plan}: reemplazo a <3" de ${e.name} (en combate)`);}
 }
 for(const b of bad.slice(0,5))viol('D11-reinf',b);if(!n)viol('D11-reinf','ningún reemplazo colocado en 24 intentos (¿hueco inexistente?)');}
P.translate=origT;P.pileIn=origPI;P.doCharge=O.doCharge;

console.log(`Oráculo 11: ${games} partidas GH completas observadas.`);console.log('Comprobaciones:',JSON.stringify(CHK));
const avk=Object.keys(AV);if(avk.length)console.log('AVISOS (no violaciones; ver límites):',JSON.stringify(Object.fromEntries(avk.map(k=>[k,AV[k].length]))));
console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
const ids=Object.keys(V);if(ids.length){console.log('VIOLACIONES por bloque:',JSON.stringify(Object.fromEntries(ids.map(k=>[k,V[k].length]))));for(const k of ids){console.log(' '+k+':');V[k].slice(0,4).forEach(x=>console.log('   '+x));}process.exitCode=1;}else console.log('Sin violaciones.');
