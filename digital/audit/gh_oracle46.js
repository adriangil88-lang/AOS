'use strict';
// ORÁCULO 46 — BATTLE TACTICS de General's Handbook 2026-27: reglas generales, erratas y FAQ oficiales, con un cálculo independiente de las condiciones.
// Fuentes: Wahapedia (texto del Handbook), Rules Updates oct./nov./ago. 2026 de Warhammer Community (FAQ y erratas), Warhammer Guild (Scorched Earth), transcripción de las cartas en mesa_poro/reglas_GH2026-27/battle_tactics_GH2026-27.md.
// Cada vez que el motor puntúa tácticas (al final del turno de un jugador) el oráculo, ANTES, calcula sin usar checks() qué tácticas deberían completarse y compara con lo que hace el motor:
//   B1 orden Affray→Strike→Domination en cada carta; máximo 1 táctica por carta y 2 por turno; cada una vale exactamente 5 PV; el contador g.gh.tcount coincide
//   B2 «si cumples las condiciones, debes completarla»: lo calculado de forma independiente se completa (4A, 4B, 4C, 2C, 3C, 5B, 6B) y nada se completa sin cumplirse (en las tácticas calculadas)
//   B3 quien toma la iniciativa no completa tácticas ese turno
//   B4 erratas/FAQ: Ambuscade solo cuenta objetivos y terreno NO FACTION y a >6" de todo el territorio propio por TODOS los modelos; Command from the Front no cuenta HÉROES en reserva
//   B5 cada jugador tiene 2 cartas distintas, de las 6 del Handbook, reveladas
//   B7 escenarios dirigidos: se recolocan las unidades (esquinas, cuadrantes, centro, borde del territorio, objetivos) y se compara motor e independiente en 2A,2B,2C,3A,3B,3C,4A,4B,4C,5A,5B,5C,6B,6C,7A,7B,7C (1600 evaluaciones cada una)
//   B8 escenarios reales dirigidos (casos positivos que no salen jugando): 6A (dos rescates por ataque de combate real tras cargar), 1C/1B (dos bajas en el hideout), 7B (héroe en un Place of Power con Activate Place of Power real); el cálculo independiente usa oyentes propios
//   B6 Scorched Earth (7ª carta, dic. 2026, PDF oficial): Set Ablaze legal (≤3 unidades, ≤1 desplegada, sin ataque este turno, objetivo disputado y no FACTION, solo con la carta, nada se apaga) y tácticas 7A-7C recalculadas
//   node audit/gh_oracle46.js [partidas=40]   |   --selftest
const path=require('path'),fs=require('fs');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const {Game}=require('../engine/turn.js');const P=Game.prototype;const G=require('../engine/geom.js');const {files}=S;
const T=require('../engine/gh_tactics.js');
const DUDAS=['Scorched Earth (carta oficial de Warhammer Community, 10-dic-2026, texto leído del PDF oficial): IMPLEMENTADA en el motor. Decisiones de interpretación declaradas para una persona: (1) Set Ablaze y la finalización de tácticas ocurren ambas «al final de tu turno»: el motor ejecuta primero Set Ablaze y después puntúa las tácticas, para que Smoulder pueda completarse el mismo turno en que se prende el tercer objetivo; (2) un terreno está «dentro del territorio» según su centro (como ya hace el motor con el terreno en territorio enemigo), no por solapamiento parcial; (3) «disputar» un terreno = algún modelo a ≤3" (igual que el control de terreno, Core 32.3); (4) la carta es una opción extra de General\'s Handbook (Warhammer Community: «additional option»), así que el motor la ofrece como 7ª carta en la elección de 2; si un evento la prohíbe habría que quitarla en esa partida.'];
const LIMITS=['1A (daño en 3 fases), 1B/1C (el control del hideout reutiliza ghTerrainCtl del motor), 4B/1C (bajas) y 6A (rescate) se recalculan con oyentes propios sobre los eventos de daño, destrucción y ataque (el rescate se detecta con el último ataque de combate y la baja posterior, no con el estado del motor); 2A, 2B, 3A, 3B, 5A, 5C y 6C con fuerza bruta propia sobre la misma geometría base. B8 ejercita con el motor real los positivos de 6A, 1B/1C y 7B forzando visibilidad y un arma letal (visibilidad y armas se auditan en otros oráculos) y colocando unidades a mano; 1A se prueba en positivo emitiendo eventos de daño reales en 2 o 3 fases (los negativos salen de las partidas reales). En 7B el uso de Activate Place of Power se lee de g.gh.used del motor','La geometría de objetivos (contacto de un modelo con un objetivo, G.objGapM) y los territorios (g.cfg.territory) se reutilizan del motor: están auditados por separado en los oráculos 2, 4, 8, 9 y 13, no aquí.','El texto de las tácticas es una transcripción por OCR de las cartas del mod (fuente 1) contrastada con descripciones de Wahapedia, Warhammer Community (erratas y FAQ) y reseñas; no se tuvo el PDF físico del Handbook.','7B (Ignite) nunca se completa de forma natural en las partidas (hay que controlar todos los Place of Power y haber usado Activate Place of Power ese turno); solo se comprueba que el cálculo independiente y el motor coinciden en los casos negativos observados. 7C se ejercita rellenando artificialmente lo prendido (contador y estado coherentes) en la mitad de las partidas con la carta.','Set Ablaze: B6 comprueba ≤3 unidades, ≤1 desplegada, sin habilidad de ataque, objetivo disputado y no FACTION, nada se apaga, y solo con la carta; la correspondencia de unidades con el mismo nombre se hace por nombre (ambigüedad improbable).','Para ejercitar Strike y Domination (casi nunca se alcanzan jugando) el oráculo adelanta artificialmente 0, 1 o 2 tácticas en cada carta al inicio de la partida (contador coherente): comprueba las condiciones y las reglas generales, no el ritmo natural de la partida.','Sin agentes de IA el motor elige siempre las dos primeras cartas (agente de prueba); la IA real con sus pesos elige variado (24 partidas medidas: 2+4 en 22 de 48 elecciones y las 6 cartas representadas), pero este oráculo FUERZA las 15 parejas con cfg.tacForce para cubrir todas las condiciones. La elección de carta por autoaprendizaje se audita en el oráculo 37.','La IA decide poco sobre las tácticas: las condiciones que no se cumplen en las partidas observadas solo se ejercitan por la cobertura medida (se informa al final).'];
const V=[];const viol=(r,m)=>{if(V.length<120&&!V.includes(r+': '+m))V.push(r+': '+m);};
const CARD_N=['1','2','3','4','5','6','7'];
function independiente(g,p){const tr=g._tr46||{ph:new Map(),kill:[0,0],rescue:[false,false]};// devuelve {id:boolean} de las tácticas recalculadas sin checks()
 const o=1-p,mine=g.live(p),foes=g.live(o),O=g.objectives,bt=g.gh;const out={};
 const contests=(u,x)=>u.models.some(m=>G.objGapM(x,m)<=0);
 const terr=q=>g.cfg.territory(q);
 const inObjAny=(q,x)=>{const t=terr(q);const pts=[{x:x.x,y:x.y}];for(const f of [0.5,1])for(let k=0;k<72;k++){const a=2*Math.PI*k/72;pts.push({x:x.x+Math.cos(a)*(x.r||2)*f,y:x.y+Math.sin(a)*(x.r||2)*f});}return pts.some(z=>t(z));}; // Core 32.0: marcador «within» si alguna parte toca el territorio
 out['4A']=O.some(x=>x.ctrl===p&&foes.some(u=>contests(u,x)));
 out['4B']=tr.kill[p]>tr.kill[o];
 const enemyT=O.filter(x=>inObjAny(o,x));out['4C']=enemyT.length>0&&enemyT.every(x=>x.ctrl===p);
 const cx=g.W/2,cy=g.H/2;out['2C']=mine.filter(u=>Math.min(...u.models.map(m=>Math.hypot(m.x-cx,m.y-cy)-m.r))<=3+1e-9&&!g.inCombat(u)).length>=3;
 const inT=(u,q)=>u.models.some(m=>terr(q)({x:m.x,y:m.y})||g.cfg.distTo(q)({x:m.x,y:m.y})<=m.r);
 const whollyT=(u,q)=>u.models.every(m=>{if(!terr(q)({x:m.x,y:m.y}))return false;for(let k=0;k<8;k++){const a=k*Math.PI/4;if(!terr(q)({x:m.x+Math.cos(a)*m.r,y:m.y+Math.sin(a)*m.r}))return false;}return true;});
 out['3C']=mine.filter(u=>inT(u,o)).length>foes.filter(u=>inT(u,o)).length&&mine.some(u=>u.kw.includes('HERO')&&whollyT(u,o));
 const f=bt.fugitive&&bt.fugitive[o];const fu=f&&!f.destroyed&&!f.reserve&&f.models.length?f:null;
 const gap=(a,b)=>G.unitGap(a,b);// peanas con polígono: la distancia entre unidades se reutiliza del motor (auditada en el oráculo 4)
 out['5B']=!fu||mine.filter(u=>!g.inCombat(u)&&gap(u,fu)<=12+1e-9).length>=3;
 const H=mine.filter(u=>u.kw.includes('HERO'));
 out['6B']=H.length>=2&&H.every(h=>foes.some(e=>gap(h,e)<=9+1e-9&&g.visible(h,e,true)))&&bt.heroLost[p]===0;
 // ---- ampliación: 2A, 2B, 3A, 3B, 5A, 5C, 6C con código propio (fuerza bruta sobre subconjuntos; sin matchDistinct ni helpers del motor salvo geometría) ----
 {const kk=g.round*10+g.turn,T=terr(p),dT=g.cfg.distTo(p),setupU=u=>u.placedTurn===kk;
  const centreIn=m=>T({x:m.x,y:m.y});
  const whollyOut=u=>u.models.every(m=>dT({x:m.x,y:m.y})>=m.r-1e-9&&!centreIn(m));
  const within6=u=>u.models.every(m=>dT({x:m.x,y:m.y})+m.r<=6+1e-9);
  // 2A
  {let ok=false;const L=mine.filter(u=>whollyOut(u)&&within6(u));for(let i=0;i<L.length&&!ok;i++)for(let j=i+1;j<L.length;j++)if(G.unitGap(L[i],L[j])<=3+1e-9){ok=true;break;}out['2A']=ok;}
  // 2B
  out['2B']=O.some(x=>{if(!(x.ctrl===p&&inObjAny(o,x)))return false;const cs=mine.filter(u=>contests(u,x));for(const a of cs)if(a.movedTurn!==kk)for(const b of cs)if(b!==a&&b.chargedTurn===kk)return true;return false;});
  // 3A
  {const things=[...O.filter(x=>x.ctrl===p).map(x=>({o:x})),...g.terrain.filter(t=>!t.faction&&g.ghTerrainCtl(t)===p).map(t=>({t}))];
   const fuera6=u=>!setupU(u)&&u.models.every(m=>dT({x:m.x,y:m.y})-m.r>6+1e-9);
   const disp=(u,th)=>th.o?contests(u,th.o):u.models.some(m=>Math.hypot(Math.max(th.t.x0-m.x,0,m.x-th.t.x1),Math.max(th.t.y0-m.y,0,m.y-th.t.y1))-m.r<=3);
   let ok=false;const q=mine.filter(fuera6);for(let i=0;i<things.length&&!ok;i++)for(let j=i+1;j<things.length&&!ok;j++)for(const u of q){if(!disp(u,things[i]))continue;for(const v of q)if(v!==u&&disp(v,things[j])){ok=true;break;}if(ok)break;}out['3A']=ok;}
  // 3B
  {const C4=[[0,0],[g.W,0],[0,g.H],[g.W,g.H]];const q=mine.filter(u=>!setupU(u)&&whollyOut(u));const cerca=(u,c)=>Math.min(...u.models.map(m=>Math.hypot(m.x-c[0],m.y-c[1])-m.r))<=9+1e-9;let ok=false;
   for(let a=0;a<4&&!ok;a++)for(let b=a+1;b<4&&!ok;b++)for(const u of q){if(!cerca(u,C4[a]))continue;for(const v of q)if(v!==u&&cerca(v,C4[b])){ok=true;break;}if(ok)break;}out['3B']=ok;}
  // 5A
  {const cx=g.W/2,cy=g.H/2;const lejos=mine.filter(u=>Math.min(...u.models.map(m=>Math.hypot(m.x-cx,m.y-cy)-m.r))>9+1e-9);
   const enQ=(u,qx,qy)=>u.models.every(m=>m.x-m.r>=qx*cx-1e-9&&m.x+m.r<=(qx+1)*cx+1e-9&&m.y-m.r>=qy*cy-1e-9&&m.y+m.r<=(qy+1)*cy+1e-9);
   const Q=[[0,0],[1,0],[0,1],[1,1]].map(([a,b])=>lejos.filter(u=>enQ(u,a,b)));let ok=false;
   for(const a of Q[0])for(const b of Q[1]){if(b===a)continue;for(const c of Q[2]){if(c===a||c===b)continue;for(const d of Q[3]){if(d===a||d===b||d===c)continue;if([a,b,c,d].filter(setupU).length<=1)ok=true;}}}out['5A']=ok;}
  // 5C
  {const wholly=(x)=>{const outline=G.objOutline(x);return outline.every(pt=>!T(pt))&&!T({x:x.x,y:x.y});};
   if(fu)out['5C']=mine.filter(u=>g.inCombat(u)&&G.withinC(u,fu)).length>=3;else out['5C']=O.some(x=>wholly(x)&&mine.filter(u=>contests(u,x)).length>=3);
   // 6C
   out['6C']=O.some(x=>x.ctrl===p&&wholly(x)&&x._startCtrl!==p&&mine.some(u=>u.kw.includes('HERO')&&contests(u,x)));}
 }
 out['1A']=[...tr.ph.entries()].some(([u,S])=>u.owner===o&&S.size>=3);
 out['1B']=!!(bt.hideout&&bt.hideout[o]&&g.terrain.includes(bt.hideout[o])&&g.ghTerrainCtl(bt.hideout[o])===p);
 out['1C']=tr.kill[o]>=2&&out['1B'];
 out['6A']=!!tr.rescue[p];
 const inO=x=>{ // Core 9.1.2 / 32.0: «within» un territorio = alguna parte del marcador o del terreno dentro (muestreo propio, sin código del motor)
  const pts=[];if(x.x0!==undefined){for(let i=0;i<=12;i++)for(let j=0;j<=12;j++)pts.push({x:x.x0+(x.x1-x.x0)*i/12,y:x.y0+(x.y1-x.y0)*j/12});}else{pts.push({x:x.x,y:x.y});for(const f of [0.5,1])for(let k=0;k<72;k++){const a=2*Math.PI*k/72;pts.push({x:x.x+Math.cos(a)*(x.r||2)*f,y:x.y+Math.sin(a)*(x.r||2)*f});}}return pts.some(q=>terr(p)(q));};const A=[...(bt.ablaze?bt.ablaze[p]:[])];
 out['7A']=A.length>=3&&A.filter(x=>!inO(x)).length>=2;
 out['7B']=g.terrain.filter(t=>t.pop).length>0&&g.terrain.filter(t=>t.pop).every(t=>g.ghTerrainCtl(t)===p)&&!!(bt.used&&bt.used[g.round*10+g.turn+':'+p]);
 out['7C']=[...O,...g.terrain.filter(t=>!t.faction)].filter(x=>!inO(x)).every(x=>bt.ablaze[p].has(x));
 return out;}
const PARES=[];for(let a=1;a<=7;a++)for(let b=a+1;b<=7;b++)PARES.push([String(a),String(b)]);var posReal;let PERT=true,pmut=null;let NOFORCE=false;let FORZAR=true;// se fuerzan las 15 parejas de cartas: la IA elige siempre las dos primeras (límite 5)

// ---- fase metamórfica: recoloca las unidades propias en escenarios dirigidos (esquinas, cuadrantes, centro, borde del territorio, objetivos) y compara el motor con el cálculo independiente en TODAS las condiciones recalculadas ----
const posit={},evals={};let RS=12345;const rnd=()=>{RS=(RS*1103515245+12345)&0x7fffffff;return RS/0x7fffffff;};
function perturba(g,p,mut){const mine=g.live(p);if(!mine.length)return;const k=g.round*10+g.turn;const T=g.cfg.territory(p),dT=g.cfg.distTo(p),O=1-p;
 const saved=mine.map(u=>({u,models:u.models.map(m=>({m,x:m.x,y:m.y,poly:m.poly})),pt:u.placedTurn,mt:u.movedTurn,ct:u.chargedTurn}));const sObj=g.objectives.map(o=>[o,o.ctrl]);
 try{for(let rep=0;rep<10;rep++){
  const anchors=[];const W=g.W,H=g.H;
  for(const c of [[4,4],[W-4,4],[4,H-4],[W-4,H-4]])anchors.push(c);
  for(const q of [[W/4,H/4],[3*W/4,H/4],[W/4,3*H/4],[3*W/4,3*H/4]])anchors.push(q);
  anchors.push([W/2,H/2],[W/2+2,H/2]);for(const o of g.objectives)anchors.push([o.x,o.y]);
  for(let t=0;t<40;t++){const x=1+rnd()*(W-2),y=1+rnd()*(H-2);const d=dT({x,y});if(!T({x,y})&&d>0.5&&d<5)anchors.push([x,y]);if(!T({x,y})&&d>7.5)anchors.push([x,y]);if(anchors.length>60)break;}
  let cur=null;for(const sv of saved){const u=sv.u;if(!cur||rnd()<0.55)cur=anchors[Math.floor(rnd()*anchors.length)];const jx=(rnd()-0.5)*3,jy=(rnd()-0.5)*3;const m0=sv.models[0];const dx=cur[0]+jx-m0.x,dy=cur[1]+jy-m0.y;
   u.models.forEach((m,i)=>{const o=sv.models[i];m.x=o.x+dx;m.y=o.y+dy;if(o.poly)m.poly=o.poly.map(q=>({...q,x:q.x+dx,y:q.y+dy}));});
   u.placedTurn=rnd()<0.2?k:sv.pt;u.movedTurn=rnd()<0.5?k:sv.mt;u.chargedTurn=rnd()<0.4?k:sv.ct;}
  g.updateControl();for(const o of g.objectives)if(rnd()<0.3)o._startCtrl=null;
  if(rep%2===0){const foe=g.live(O)[0];if(foe){const ph0=g.phase;const fases=rep%4===0?['hero','shooting','combat']:['hero','shooting'];for(const f of fases){g.phase=f;g.emit('damaged',{unit:foe,n:1});}g.phase=ph0;}}
  const _ob=g.objectives;if(rep%5===0)g.objectives=[]; // sin objetivos en el campo: ninguna táctica sobre objetivos puede cumplirse por vacuidad
  let C;try{C=T_.checks(g,p);}catch(e){g.objectives=_ob;viol('CRASH','checks en escenario: '+e.message);continue;}let exp;try{exp=independiente(g,p);}catch(e){g.objectives=_ob;viol('CRASH','independiente en escenario: '+e.message);continue;}
  for(const id of Object.keys(exp)){if(!(id in C))continue;let a;try{a=!!C[id]();}catch(e){a=false;}if(mut)a=mut(id,a);evals[id]=(evals[id]||0)+1;if(exp[id])posit[id]=(posit[id]||0)+1;if(a!==exp[id])viol('B7',`escenario dirigido ${id}: motor ${a}, independiente ${exp[id]} (ronda ${g.round}, J${p+1})${g.objectives.length?'':' [sin objetivos]'}`);}g.objectives=_ob;}
 }finally{for(const sv of saved){sv.u.models.forEach((m,i)=>{const o=sv.models[i];m.x=o.x;m.y=o.y;if(o.poly)m.poly=o.poly;else delete m.poly;});sv.u.placedTurn=sv.pt;sv.u.movedTurn=sv.mt;sv.u.chargedTurn=sv.ct;}for(const [o,c] of sObj)o.ctrl=c;g.updateControl();}}

// ---- escenarios dirigidos con el motor real para casos positivos que no salen jugando: 6A (rescate), 1C (dos bajas + hideout), 7B (Ignite) ----
const dirPos={},dirEv={};
function dirigido(g,p,pmut){const o=1-p,k=g.round*10+g.turn,tr=g._tr46;dirEv.llamadas=(dirEv.llamadas||0)+1;if(!tr)return;const mine=g.live(p),foes=g.live(o);if(!mine.length||foes.length<3){dirEv.pocas=(dirEv.pocas||0)+1;return;}
 const bt=g.gh;const reg=(id,a,e)=>{dirEv[id]=(dirEv[id]||0)+1;if(e)dirPos[id]=(dirPos[id]||0)+1;if(pmut)a=pmut(id,a);if(a!==e)viol('B8',`escenario real ${id}: motor ${a}, independiente ${e} (ronda ${g.round}, J${p+1})`);};
 const saved=mine.map(u=>({u,models:u.models.map(m=>({m,x:m.x,y:m.y,poly:m.poly})),ct:u.chargedTurn,pt:u.placedTurn}));
 const mover=(u,cx,cy)=>{const m0=u.models[0];const dx=cx-m0.x,dy=cy-m0.y;for(const m of u.models){m.x+=dx;m.y+=dy;if(m.poly)m.poly=m.poly.map(q=>({...q,x:q.x+dx,y:q.y+dy}));}};
 const matar=(A,B)=>{g.phase='combat';g._modelSeesC=()=>true;g.profileWeapons=()=>[{n:'oráculo',k:'melee',a:'30',h:'2+',w:'2+',r:'5',d:'10',ab:''}];// arma fuerte y visibilidad forzada: solo importa el camino real de bajas (visibilidad y armas se auditan en otros oráculos)
 B.models.length=1;B.dmg=Math.max(0,B.hp-1);for(let i=0;i<60&&!B.destroyed;i++){try{const pool=g.attack(A,B,'melee');g.applyDamage(B,pool,A);}catch(e){if(e&&e.message==='need')throw e;break;}}return B.destroyed;};
 try{
  // 6A y 1C: dos enemigos que estaban en combate al inicio del turno son destruidos por una unidad propia que cargó este turno
  const A=mine[0];A.chargedTurn=k;const B1=foes[0],B2=foes[1];const hid=bt.hideout&&bt.hideout[o];
  const cx=hid?hid.cx:g.W/2,cy=hid?hid.cy:g.H/2;mover(A,cx,cy);mover(B1,cx+A.models[0].r+B1.models[0].r+0.3,cy);mover(B2,cx,cy+A.models[0].r+B2.models[0].r+0.3);
  tr.start.add(B1);tr.start.add(B2);if(bt.startCombat){bt.startCombat.add(B1);bt.startCombat.add(B2);}
  for(const u of mine.slice(1))mover(u,cx+(Math.random()*0),cy);// el resto, en el hideout para controlarlo (sin azar: misma posición)
  const ph0=g.phase;const m1=matar(A,B1),m2=matar(A,B2);g.phase=ph0;dirEv.m1=(dirEv.m1||0)+(m1?1:0);dirEv.m2=(dirEv.m2||0)+(m2?1:0);g.updateControl();
  const C=T_.checks(g,p);const exp=independiente(g,p);
  if(m1||m2){reg('6A',!!C['6A'](),exp['6A']);}
  if(m1&&m2){reg('1C',!!C['1C'](),exp['1C']);reg('1B',!!C['1B'](),exp['1B']);reg('4B',!!C['4B'](),exp['4B']);}
 }finally{for(const sv of saved){sv.u.models.forEach((m,i)=>{const q=sv.models[i];m.x=q.x;m.y=q.y;if(q.poly)m.poly=q.poly;});sv.u.chargedTurn=sv.ct;sv.u.placedTurn=sv.pt;}g.updateControl();}
 // 7B: héroe propio en un Place of Power, resto repartido por los demás; se usa Activate Place of Power de verdad
 try{if(bt.tac[p].includes('7')){const pops=g.terrain.filter(t=>t.pop);const heroes=g.live(p).filter(u=>u.kw.includes('HERO'));
   if(pops.length&&heroes.length){const sv2=g.live(p).map(u=>({u,models:u.models.map(m=>({m,x:m.x,y:m.y,poly:m.poly}))}));try{
     mover(heroes[0],pops[0].cx,pops[0].cy);let i=1;for(const u of g.live(p)){if(u===heroes[0])continue;const t=pops[i%pops.length];mover(u,t.cx,t.cy);i++;}
     g.ghActivate(p);g.updateControl();const C=T_.checks(g,p);const exp=independiente(g,p);reg('7B',!!C['7B'](),exp['7B']);
    }finally{for(const sv of sv2){sv.u.models.forEach((m,i)=>{const q=sv.models[i];m.x=q.x;m.y=q.y;if(q.poly)m.poly=q.poly;});}g.updateControl();}}}}catch(e){if(e&&e.message==='need')throw e;viol('CRASH','7B dirigido: '+e.message);}
}
const T_=require('../engine/gh_tactics.js');
const TODAS=['7A','7B','7C','1A','1B','1C','2A','2B','2C','3A','3B','3C','4A','4B','4C','5A','5B','5C','6A','6B','6C'];
function partidas(N,mut,pm){pmut=pm||null;const stat7={usos:0};posReal=Object.create(null);const cob={};const comp={};let turnos=0,seized=0,puntuadas=0,conocidas=0;const nums=files;let n=0;
 for(let i=0;n<N;i++){const a=nums[(i*3)%nums.length],b=nums[(i*7+11)%nums.length];
  const orig=P.ghTacticsScore;let gref=null;const own=[0,0];
  const oSA=P.ghSetAblaze,oNote=P.note,oAtk=P.attack;let capt=null;const atk=new Set();
  const oTS=P.ghTacticsTurnStart;P.ghTacticsTurnStart=function(p){const r=oTS.apply(this,arguments);const tr=this._tr46;if(tr){tr.ph=new Map();tr.kill=[0,0];tr.rescue=[false,false];tr.start=new Set(this.live().filter(u=>this.inCombat(u)));}return r;};
  P.attack=function(att,tgt,mode){if(att)atk.add(att.id+'@'+this.round*10+this.turn);const tr=this._tr46;if(tr)tr.lastAtk=(att&&tgt&&mode==='melee')?{att,tgt}:null;return oAtk.apply(this,arguments);};
  P.note=function(kind,o,to){if(kind==='table2'&&o&&o.title==='Set Ablaze (Scorched Earth)')capt=o;return oNote.apply(this,arguments);};
  P.ghSetAblaze=function(p){const g=this;capt=null;const k=g.round*10+g.turn;const before=g.gh.ablaze?g.gh.ablaze[p].size:0;const live=g.live(p).slice();const tieneCarta=g.gh.tac&&g.gh.tac[p].includes('7');const r=oSA.call(this,p);
   const nuevos=(g.gh.ablaze?g.gh.ablaze[p].size:0)-before;if(!tieneCarta&&nuevos)viol('B6',`J${p+1} prendió fuego sin tener la carta Scorched Earth`);
   if(capt){stat7.usos++;const rows=capt.rows;if(rows.length>3)viol('B6',`J${p+1} prendió con ${rows.length} unidades (máx. 3)`);let setups=0;const usadas=new Set();
    for(const [nm,lab] of rows){const cs=live.filter(u=>u.name===nm&&!usadas.has(u));if(!cs.length){viol('B6',`J${p+1}: «${nm}» no es una unidad propia viva`);continue;}
     const m=/\((\d+),(\d+)\)/.exec(lab);if(!m){viol('B6','etiqueta sin coordenadas '+lab);continue;}
     const o=lab.startsWith('Objetivo')?g.objectives.find(o=>o.x.toFixed(0)===m[1]&&o.y.toFixed(0)===m[2]):null;const t=o?null:g.terrain.find(t=>t.cx.toFixed(0)===m[1]&&t.cy.toFixed(0)===m[2]&&lab.startsWith(t.kind||'Terreno'));
     const disputa=u=>o?u.models.some(mm=>G.objGapM(o,mm)<=0):(t&&!t.faction&&u.models.some(mm=>Math.hypot(Math.max(t.x0-mm.x,0,mm.x-t.x1),Math.max(t.y0-mm.y,0,mm.y-t.y1))-mm.r<=3));
     const ok=cs.filter(u=>disputa(u)&&!atk.has(u.id+'@'+k));const c=ok[0]||cs[0];usadas.add(c);
     if(!ok.length){if(cs.some(u=>atk.has(u.id+'@'+k)&&disputa(u)))viol('B6',`J${p+1}: ${nm} usó una habilidad de ataque este turno y prendió fuego`);else viol('B6',`${nm} no disputa ${lab} (o es terreno FACTION)`);}
     if(c.placedTurn===k)setups++;}
    if(setups>1)viol('B6',`J${p+1}: ${setups} unidades desplegadas este turno prendieron fuego (máx. 1)`);}
   if(g.gh.ablaze&&g.gh.ablaze[p].size<before)viol('B6','algo dejó de estar en llamas');return r;};
  P.ghTacticsScore=function(p){const g=this;const bt=g.gh;if(!bt.tac){return orig.call(this,p);}turnos++;
   if(FORZAR&&!g['_av'+p]){g['_av'+p]=1;const k=Math.floor((g._nAv||0)/21)%3;for(const c of bt.tac[p]){if(k){bt.tdone[p][c]=k;bt.tcount[p]+=k;}}}// ejercita Strike y Domination adelantando la carta (tcount coherente)
   if(FORZAR&&bt.tac[p].includes('7')&&!g['_pf'+p]&&((g._nAv||0)%2===0)&&(bt.tdone[p]['7']||0)>=1){g['_pf'+p]=1;const o=1-p;for(const x of [...g.objectives,...g.terrain.filter(t=>!t.faction)]){const inOwn=g.objWithinTerr(x,p,false);if(!inOwn)bt.ablaze[p].add(x);}}// cobertura de Incinerate: prende todo lo que está fuera del territorio propio
   const antes=[bt.tdone[p],bt.tcount[p]];const done0={};for(const c of bt.tac[p])done0[c]=bt.tdone[p][c]||0;
   // B5
   if(bt.tac[p].length!==2||bt.tac[p][0]===bt.tac[p][1]||!bt.tac[p].every(c=>CARD_N.includes(String(c))))viol('B5',`J${p+1} tiene cartas ${JSON.stringify(bt.tac[p])}`);
   if(g.gh.tac)g.ghSetAblaze(p);let exp=null;if(g._seized!==p){try{exp=independiente(g,p);}catch(e){viol('CRASH','independiente: '+e.message);}}else seized++;
   const vp=orig.call(this,p);
   let hechas=0;for(const c of bt.tac[p]){const d=(bt.tdone[p][c]||0)-done0[c];if(d<0||d>1)viol('B1',`J${p+1} carta ${c}: ${d} tácticas en un turno`);hechas+=Math.max(d,0);
     const id=c+'ABC'[done0[c]];if(done0[c]<3){cob[id]=(cob[id]||0)+1;if(d===1)comp[id]=(comp[id]||0)+1;
      if(exp&&id in exp){conocidas++;if(exp[id])posReal[id]=(posReal[id]||0)+1;let got=d===1;if(mut)got=mut(id,got,exp[id]);if(got!==exp[id])viol('B2',`J${p+1} ${id} (${g.gh.names?'':''}ronda ${g.round}): motor ${got?'completa':'no completa'}, independiente ${exp[id]}`);}}}
   if(g._seized===p&&(hechas||vp))viol('B3',`J${p+1} tomó la iniciativa y puntuó ${hechas} tácticas / ${vp} PV`);
   if(hechas>2)viol('B1',`J${p+1} completó ${hechas} tácticas en un turno`);
   if(vp!==5*hechas)viol('B1',`J${p+1}: ${hechas} tácticas pero ${vp} PV (deben ser 5 cada una)`);
   for(const c of bt.tac[p])if((bt.tdone[p][c]||0)>3)viol('B1','más de 3 tácticas en la carta '+c);
   if(bt.tcount[p]!==bt.tac[p].reduce((s,c)=>s+(bt.tdone[p][c]||0),0))viol('B1',`tcount ${bt.tcount[p]} ≠ suma por carta`);
   puntuadas+=hechas;if(PERT&&bt.tac&&g._nAv%2===0&&(g.round+p)%2===0){const cp={tdone:JSON.stringify(bt.tdone),tc:bt.tcount.slice()};perturba(g,p,pmut);}if(PERT&&bt.tac&&g.round>=2&&!g['_dir'+p]&&(((g._nAv||0)%3===0)||bt.tac[p].includes('7'))){g['_dir'+p]=1;dirigido(g,p,pmut);}return vp;};
  try{for(const gh of [true]){if(n>=N)break;const seed=9000+n;S.run(seed,a,b,false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{gref=x;x._nAv=n;{const tr={ph:new Map(),kill:[0,0],rescue:[false,false],start:new Set(),k:-1};x._tr46=tr;x.on('damaged',(gm,{unit,n:nn})=>{if(!(nn>0))return;const S=tr.ph.get(unit)||new Set();S.add(gm.phase);tr.ph.set(unit,S);});x.on('destroyed',(gm,{unit})=>{tr.kill[unit.owner]++;const L=tr.lastAtk;if(L&&L.tgt===unit&&L.att.owner!==unit.owner&&L.att.chargedTurn===gm.round*10+gm.turn&&tr.start.has(unit))tr.rescue[L.att.owner]=true;});}x.cfg.gh=1+(seed%12);x.cfg.W=60;x.cfg.H=44;if(!NOFORCE)x.cfg.tacForce=PARES[n%PARES.length];}});n++;}}
  catch(e){viol('CRASH',a+' vs '+b+': '+e.message);n++;}finally{P.ghTacticsTurnStart=oTS;P.ghTacticsScore=orig;P.ghSetAblaze=oSA;P.note=oNote;P.attack=oAtk;}}
 return{cob,comp,turnos,seized,puntuadas,conocidas,usos:stat7.usos};}
// B4: comprobaciones dirigidas de erratas/FAQ contra el código real
function b4(src){src=src||fs.readFileSync(path.join(__dirname,'..','engine/gh_tactics.js'),'utf8');const r=[];
 r.push(['Ambuscade usa solo terreno NO FACTION (errata)',/const terr=g\.terrain\.filter\(t=>!t\.faction\)/.test(src)&&/C\['3A'\]=\(\)=>\{const things=\[\.\.\.objs\.filter\(ctl\)\.map\(x=>\(\{o:x\}\)\),\.\.\.terr\.filter\(tctl\)/.test(src)]);
 r.push(['Ambuscade: TODOS los modelos a más de 6" del territorio propio (FAQ)',/q=u=>!setup\(u\)&&u\.models\.every\(m=>g\.cfg\.distTo\(p\)\(\{x:m\.x,y:m\.y\}\)-m\.r>6\+1e-9\)/.test(src)]);
 r.push(['Command from the Front: solo HÉROES en el campo (FAQ reserva)',/C\['6B'\]=\(\)=>\{const H=mine\.filter\(u=>u\.kw\.includes\('HERO'\)\)/.test(src)&&/mine=g\.live\(p\)/.test(src)]);
 r.push(['las unidades en reserva no están en live()',/live\(p\)\{return this\.units\.filter\(u=>!u\.destroyed&&!u\.reserve/.test(fs.readFileSync(path.join(__dirname,'..','engine/game.js'),'utf8'))]);
 r.push(['Set Ablaze: hasta 3 unidades',/for\(let i=0;i<3;i\+\+\)\{const opts=\[\]/.test(src)]);
 r.push(['Set Ablaze: sin habilidad de ataque este turno',/u\._atkTurn!==k/.test(src)]);
 r.push(['Set Ablaze: como mucho 1 unidad desplegada este turno',/c\.u\.placedTurn===k&&setups>=1/.test(src)]);
 r.push(['Set Ablaze: solo terreno NO FACTION',/const terr=this\.terrain\.filter\(t=>!t\.faction\);const tl=/.test(src)]);
 r.push(['Set Ablaze: una vez por turno',/g\._ablK===k\+':'\+p/.test(src)]);
 r.push(['Set Ablaze: solo con la carta 7',/g\.tac\[p\]\.includes\('7'\)\)return;const k=key/.test(src)]);
 return r;}
function selftest(){const out=[];
 {V.length=0;const r=partidas(4);out.push(['sano: sin violaciones en 4 partidas',V.length===0]);if(V.length)console.log(V.slice(0,4).join('\n'));V.length=0;}
 for(const [t,ok] of b4())out.push(['B4 '+t,ok]);
 {const src=fs.readFileSync(path.join(__dirname,'..','engine/gh_tactics.js'),'utf8');
  out.push(['B4 detecta Ambuscade con terreno FACTION',!b4(src.replace("const terr=g.terrain.filter(t=>!t.faction)","const terr=g.terrain.filter(t=>true)")).every(x=>x[1])]);
  for(const [a,b,t] of [["for(let i=0;i<3;i++){const opts=[]","for(let i=0;i<4;i++){const opts=[]",'4 unidades'],["u._atkTurn!==k","true",'unidades que atacaron'],["c.u.placedTurn===k&&setups>=1","false",'más de 1 desplegada'],["const terr=this.terrain.filter(t=>!t.faction);const tl=","const terr=this.terrain.filter(t=>true);const tl=",'terreno FACTION']])out.push(['B6 detecta Set Ablaze con '+t,!b4(src.replace(a,b)).every(x=>x[1])]);
  out.push(['B4 detecta Ambuscade con solo un modelo fuera de 6"',!b4(src.replace("u.models.every(m=>g.cfg.distTo(p)({x:m.x,y:m.y})-m.r>6+1e-9)","u.models.some(m=>g.cfg.distTo(p)({x:m.x,y:m.y})-m.r>6+1e-9)")).every(x=>x[1])]);}
 {V.length=0;partidas(6,(id,got,e)=>!got);out.push(['B2 detecta tácticas invertidas (completa lo que no se cumple)',V.some(v=>v.startsWith('B2'))]);V.length=0;}
 {V.length=0;partidas(4,null,(id,a)=>id==='3B'||id==='5A'||id==='2A'?!a:a);out.push(['B7 detecta un motor que invierte 2A/3B/5A en escenarios dirigidos',V.some(v=>v.startsWith('B7'))]);V.length=0;}
 {V.length=0;partidas(8,null,(id,a)=>id==='6A'||id==='1C'||id==='7B'?!a:a);out.push(['B8 detecta un motor que invierte 6A/1C/7B en escenarios reales dirigidos',V.some(v=>v.startsWith('B8'))]);V.length=0;}
 {V.length=0;const o=P.ghTacticsScore;P.ghTacticsScore=function(p){const v=o.call(this,p);return v+1;};try{partidas(2);}finally{P.ghTacticsScore=o;}out.push(['B1 detecta PV de más por táctica',V.some(v=>v.startsWith('B1')||v.startsWith('B3')||v.startsWith('B2')||v.startsWith('B1'))]);V.length=0;}
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||63);const t0=Date.now();
 for(const [t,ok] of b4())if(!ok)viol('B4',t);
 viol&&0;const r=partidas(N);
 console.log(`Oráculo 46: ${N} partidas GH IA contra IA, ${r.turnos} puntuaciones de tácticas, ${r.puntuadas} tácticas completadas, ${r.seized} turnos con iniciativa tomada, ${r.conocidas} comprobaciones independientes de condiciones; ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('Cobertura (veces evaluada / completada): '+TODAS.map(id=>`${id} ${r.cob[id]||0}/${r.comp[id]||0}`).join(', '));
 console.log('Escenarios dirigidos (B7), evaluaciones / casos positivos: '+Object.keys(evals).sort().map(id=>`${id} ${evals[id]}/${posit[id]||0}`).join(', '));console.log('Casos positivos del cálculo independiente en partidas reales: '+TODAS.map(id=>id+' '+(posReal[id]||0)).join(', '));console.log('Escenarios reales dirigidos (B8), evaluaciones / casos positivos: '+Object.keys(dirEv).sort().map(id=>`${id} ${dirEv[id]}/${dirPos[id]||0}`).join(', '));const sinPos=Object.keys(evals).filter(id=>!posit[id]);if(sinPos.length)console.log('Sin ningún caso positivo en los escenarios (solo negativos): '+sinPos.join(', '));const sin=TODAS.filter(id=>!r.comp[id]);if(sin.length)console.log('Nunca completadas en estas partidas (solo ejercitadas por cobertura): '+sin.join(', '));
 console.log('Dudas para una persona:');DUDAS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
