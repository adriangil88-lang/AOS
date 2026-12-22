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
 'Trayecto: el motor mueve cada unidad como TRASLACIÓN RÍGIDA en línea recta; el oráculo supone esa misma trayectoria (segmento inicio→fin de cada modelo, muestreado cada 0.05"). Si un jugador real moviera modelos por trayectos curvos no se comprueba (el motor no los ofrece).',
 'Atravesar modelos PROPIOS: el motor deja que los modelos propios se esquiven individualmente (simplificación declarada en pathBlocked); el oráculo solo exige no atravesar modelos ENEMIGOS y cuenta como AVISO (no violación) cruzar modelos amigos. Core 15.0 prohíbe ambos.',
 'En combate = ≤3" Y visibles entre sí (Core 7.0, FAQ: estricto <3"). En partidas reales la visibilidad es la del motor (g.visible); en los escenarios dirigidos se usa campo abierto sin terreno (visibilidad trivial). El bloqueo por malla 3D no se verifica aquí (ver oráculo 5).',
 'Solo bases redondas: unidades con peana ovalada/rectangular (u.shape) se excluyen de todas las comprobaciones geométricas del trayecto (la rotación de la peana cambia su huella).',
 'Verticalidad (Core 15.2: subir/bajar terreno >1" cuenta como distancia) NO se verifica: el oráculo mide solo distancia horizontal ≤ maxD; el motor puede recorrer menos por la distancia vertical, nunca más.',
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
const isFly=(g,u)=>u.kw.includes('FLY')||(g.fx(u,'flyMove',{}).has);
const visB=(g,a,b,open)=>open||!g.visible||(g.visible(a,b,true)&&g.visible(b,a,true));
const tkk=g=>g.round*10+g.turn;
let OPEN=false; // true en los escenarios dirigidos (sin terreno: visibilidad trivial)
let games=0,CTX='';
// ---------- envoltura de translate: verificación completa del trayecto ----------
const origT=P.translate;
const wrapT=function(u,dest,maxD,rule){
 const g=this;const roundOK=ok(u);const before=u.models.map(m=>({x:m.x,y:m.y,r:m.r}));
 const res=origT.call(this,u,dest,maxD,rule);
 if(!roundOK||!before.length)return res;
 const after=u.models.map(m=>({x:m.x,y:m.y,r:m.r}));if(after.length!==before.length)return res;
 const moved=after.some((a,i)=>Math.hypot(a.x-before[i].x,a.y-before[i].y)>1e-9);if(!moved)return res;
 const fly=isFly(g,u);const kind=rule;const id='MOVE-'+kind;
 // T1 distancia por modelo ≤ maxD
 hit(id+'-dist');let mxd=0;for(let i=0;i<after.length;i++)mxd=Math.max(mxd,Math.hypot(after[i].x-before[i].x,after[i].y-before[i].y));
 if(mxd>maxD+1e-6)viol(id+'-dist',`${u.name} movió un modelo ${mxd.toFixed(3)}" > máximo ${maxD.toFixed(3)}"`,CTX);
 // T2 tablero y T3 no acabar sobre otro modelo
 hit('MOVE-board');for(const a of after)if(a.x-a.r<-1e-6||a.y-a.r<-1e-6||a.x+a.r>g.W+1e-6||a.y+a.r>g.H+1e-6)viol('MOVE-board',`${u.name} acabó fuera del tablero (${a.x.toFixed(2)},${a.y.toFixed(2)})`,CTX);
 hit('MOVE-overlap');for(const o of g.units){if(o===u||o.destroyed||o.reserve||!ok(o))continue;for(const b of o.models){for(const a of after)if(mgap(a,b)<-1e-6)viol('MOVE-overlap',`${u.name} acabó solapando a ${o.name} (${mgap(a,b).toFixed(3)}")`,CTX);}}
 // T4 no atravesar modelos (sin FLY): trayecto de cada modelo = segmento inicio→fin
 if(!fly){hit('MOVE-through');for(const o of g.units){if(o===u||o.destroyed||o.reserve||!ok(o))continue;for(const b of o.models){for(let i=0;i<after.length;i++){const d=segDist(b,before[i],after[i]);if(d<before[i].r+b.r-1e-6){const m=`${u.name}→${o.name}: el trayecto pasa a ${(d-before[i].r-b.r).toFixed(3)}" de un modelo (atraviesa)`;if(o.owner!==u.owner)viol('MOVE-through',m,CTX);else av('MOVE-through-propio',m);}}}}}
 // T5 «cannot move into combat during any part of that move» (normal/run; sin FLY), muestreado cada 0.05"
 if((kind==='noCombat')&&!fly){hit('MOVE-no-combat-path');const foes=live(g,1-u.owner).filter(ok);const vec=after.map((a,i)=>({dx:a.x-before[i].x,dy:a.y-before[i].y}));const D=Math.max(...vec.map(v=>Math.hypot(v.dx,v.dy)));const steps=Math.max(1,Math.ceil(D/0.05));
  for(let s=1;s<=steps;s++){const t=s/steps;const ms=before.map((b,i)=>({x:b.x+vec[i].dx*t,y:b.y+vec[i].dy*t,r:b.r}));for(const e of foes){if(ugapAt(ms,e)<3-1e-9&&visB(g,{models:ms,name:u.name,kw:u.kw,fx:u.fx,owner:u.owner,id:u.id},e,OPEN)){viol('MOVE-no-combat-path',`${u.name} entró en combate con ${e.name} a ${(t*100).toFixed(0)}% del trayecto (gap ${ugapAt(ms,e).toFixed(2)}")`,CTX);s=steps+1;break;}}}}
 // T6 no acabar en combate: normal/run/FLY (cualquier regla ≠ retreat/charge/mustCombat) y retirada (cualquier enemigo ≤3", sin visibilidad)
 if(kind==='noCombat'||kind==='noCombatEnd'){hit('MOVE-end-combat');for(const e of live(g,1-u.owner).filter(ok)){const gp=ugapAt(after,e);if(gp<3-1e-9&&visB(g,{models:after,name:u.name,kw:u.kw,fx:u.fx,owner:u.owner,id:u.id},e,OPEN))viol('MOVE-end-combat',`${u.name} (${kind}${fly?' FLY':''}) acabó en combate con ${e.name} (${gp.toFixed(2)}")`,CTX);}}
 if(kind==='retreat'){hit('MOVE-retreat-end');for(const e of live(g,1-u.owner).filter(ok)){const gp=ugapAt(after,e);if(gp<3-1e-9)viol('MOVE-retreat-end',`${u.name} se retiró y acabó a ${gp.toFixed(2)}" de ${e.name} (<3")`,CTX);}}
 if(kind==='charge'){hit('MOVE-charge-end');let m=1e9;for(const e of live(g,1-u.owner)){if(!ok(e))continue;m=Math.min(m,ugapAt(after,e));}if(m>0.5+1e-6&&m<1e8)viol('MOVE-charge-end',`${u.name} cargó y acabó a ${m.toFixed(2)}" del enemigo más cercano (>½")`,CTX);}
 return res;};
// ---------- pile-in: 3" por modelo, sin atravesar modelos, sin solapar ----------
const origPI=P.pileIn;
const wrapPI=function(u){const g=this;const rd=ok(u);const before=u.models.map(m=>({x:m.x,y:m.y,r:m.r}));const r=origPI.call(this,u);if(!rd||before.length!==u.models.length)return r;
 const after=u.models.map(m=>({x:m.x,y:m.y,r:m.r}));const fly=isFly(g,u);
 hit('PILE-dist');for(let i=0;i<after.length;i++){const d=Math.hypot(after[i].x-before[i].x,after[i].y-before[i].y);if(d>3+1e-6)viol('PILE-dist',`${u.name}: un modelo se movió ${d.toFixed(3)}" en el pile-in (>3")`,CTX);}
 hit('PILE-overlap');for(const o of g.units){if(o===u||o.destroyed||o.reserve||!ok(o))continue;for(const b of o.models)for(const a of after)if(mgap(a,b)<-1e-6)viol('PILE-overlap',`${u.name} acabó el pile-in solapando a ${o.name}`,CTX);}
 if(!fly){hit('PILE-through');for(const o of g.units){if(o===u||o.destroyed||o.reserve||!ok(o))continue;if(o.owner===u.owner)continue;for(const b of o.models)for(let i=0;i<after.length;i++){const d=segDist(b,before[i],after[i]);if(d<before[i].r+b.r-1e-6)viol('PILE-through',`${u.name} atravesó un modelo de ${o.name} en el pile-in`,CTX);}}}
 return r;};
// ---------- Regla de Uno: registro de habilidades Core por unidad y fase ----------
let LOG=null;const phaseKey=g=>g.round+'.'+g.turn+'.'+g.phase;
const O={};for(const n of ['doMove','doShoot','doCharge','doFight','useAbilities'])O[n]=P[n];
const wrapMove=function(u,kind,dest){const before=u.movedTurn;const r=O.doMove.call(this,u,kind,dest);if(LOG&&kind!=='none'&&(kind==='normal'||kind==='run'||kind==='retreat')&&r!==false&&!u.destroyed)LOG.push({k:'move:'+kind,u,ph:phaseKey(this),tk:tkk(this),g:this});return r;};
const wrapShoot=function(u,t){const had=u.noShootT===tkk(this);const r=O.doShoot.call(this,u,t);if(LOG&&!had)LOG.push({k:'shoot',u,ph:phaseKey(this),tk:tkk(this),g:this,ran:u.ranTurn===tkk(this),ret:u.noShootT===tkk(this)});return r;};
const wrapCharge=function(u,t){const g=this;const rd=ok(u);const before=u.models.map(m=>({x:m.x,y:m.y,r:m.r}));const r=O.doCharge.call(this,u,t);if(LOG)LOG.push({k:'charge',u,ph:phaseKey(this),tk:tkk(this),g:this});
 if(!rd||before.length!==u.models.length)return r;const after=u.models.map(m=>({x:m.x,y:m.y,r:m.r}));if(!after.some((a,i)=>Math.hypot(a.x-before[i].x,a.y-before[i].y)>1e-9))return r;
 const fly=isFly(g,u);hit('CHARGE-path');
 for(const o of g.units){if(o===u||o.destroyed||o.reserve||!ok(o))continue;for(const b of o.models){for(let i=0;i<after.length;i++){if(mgap(after[i],b)<-1e-6)viol('CHARGE-path',`${u.name} acabó la carga solapando a ${o.name}`,CTX);if(!fly){const d=segDist(b,before[i],after[i]);if(d<before[i].r+b.r-1e-6){const m=`${u.name}→${o.name}: la carga atraviesa un modelo (${(d-before[i].r-b.r).toFixed(3)}")`;if(o.owner!==u.owner)viol('CHARGE-path',m,CTX);else av('CHARGE-through-propio',m);}}}}}
 for(const a of after)if(a.x-a.r<-1e-6||a.y-a.r<-1e-6||a.x+a.r>g.W+1e-6||a.y+a.r>g.H+1e-6)viol('CHARGE-path',`${u.name} acabó la carga fuera del tablero`,CTX);
 let mn=1e9;for(const e of live(g,1-u.owner)){if(ok(e))mn=Math.min(mn,ugapAt(after,e));}if(mn<1e8){hit('CHARGE-end');if(mn>0.5+1e-6)viol('CHARGE-end',`${u.name} cargó y acabó a ${mn.toFixed(2)}" del enemigo más cercano (>½")`,CTX);}
 return r;};
const wrapFight=function(u){if(LOG)LOG.push({k:'fight',u,ph:phaseKey(this),tk:tkk(this),g:this});return O.doFight.call(this,u);};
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
 const plan=(seed%12)+1;CTX=`seed ${seed} plan ${plan}`;LOG=[];OPEN=false;const EV=[];
 P.translate=wrapT;P.pileIn=wrapPI;P.doMove=wrapMove;P.doShoot=wrapShoot;P.doCharge=wrapCharge;P.doFight=wrapFight;
 P.emit=function(n,d){if(n==='abilityUsed'&&d){const e={owner:d.owner,name:d.name,phase:d.phase,unit:d.unit,round:this.round,turn:this.turn};Object.assign(e,abilFlags(this,e));EV.push(e);}return origEmit.apply(this,arguments);};
 try{run(seed,files[(seed*5)%files.length],files[(seed*7+3)%files.length],false,{deploy:true,pre:{attacker:seed%2,realm:'Aqshy',map:'horizontal',own:'B'},onGame:g=>{g.cfg.gh=plan;g.cfg.W=60;g.cfg.H=44;g.cfg.attacker=seed%2;g.cfg.defender=1-seed%2;}});}
 catch(e){viol('CRASH',e.message+' '+(e.stack||'').split('\n')[1],CTX);}
 finally{P.translate=origT;P.pileIn=origPI;P.doMove=O.doMove;P.doShoot=O.doShoot;P.doCharge=O.doCharge;P.doFight=O.doFight;P.emit=origEmit;}
 try{checkOne();checkAbil(EV);}catch(e){viol('CRASH',e.message+' (check) '+(e.stack||'').split('\n')[1],CTX);}
 LOG=null;games++;
}

// ================= ESCENARIOS DIRIGIDOS (arena limpia, sin terreno) =================
const mkArena=()=>{let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};
 try{run(1,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=1;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}
 for(const u of g.units)if(u.shape){u.shape=undefined;for(const m of u.models){delete m.bx;delete m.bz;m.r=Math.max(m.r||0.6,0.6);}}
 g.terrain=[];g.objectives=[];g.round=2;g.turn=1;g.active=0;
 const us=g.units.filter(u=>u.models.length===1&&!u.destroyed);const A=us.find(u=>u.owner===0),B=us.find(u=>u.owner===1);let C=us.find(u=>u.owner===1&&u!==B)||null;if(!C){C=g.units.find(u=>u.owner===1&&u!==B&&!u.destroyed);if(C){C.models=C.models.slice(0,1);C.shape=undefined;for(const m of C.models){delete m.bx;delete m.bz;m.r=Math.max(m.r||0.6,0.6);}}}
 for(const u of g.units)if(u!==A&&u!==B&&u!==C)u.models.forEach((m,i)=>{m.x=2+(u.id%20)*2.7+i*0.01;m.y=u.owner?3:41;});
 A.ward=null;B.ward=null;A.fx=[];B.fx=[];A.kw=A.kw.filter(k=>k!=='FLY');B.kw=B.kw.filter(k=>k!=='FLY');if(C){C.fx=[];C.kw=C.kw.filter(k=>k!=='FLY');}
 A.mv=Math.max(6,typeof A.mv==='number'?A.mv:6);return {g,A,B,C};};
const put=(u,x,y)=>{u.hp=1e6;u.dmg=0;u.noChargeT=undefined;u.noShootT=undefined;u.chargedTurn=undefined;u.models[0].x=x;u.models[0].y=y;};
const rad=u=>u.models[0].r;
P.translate=wrapT;P.pileIn=wrapPI;P.doCharge=wrapCharge;OPEN=true;CTX='dirigido';
{const {g,A,B,C}=mkArena();const Mv=A.mv;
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
 // D6: borde del tablero
 put(A,2,22);put(B,50,40);if(C)put(C,50,5);g.doMove(A,'normal',{x:-20,y:22});hit('D6-edge');
 // D7: distancia exacta en campo abierto
 put(A,15,22);put(B,55,40);if(C)put(C,55,5);const a0=A.models[0].x;g.doMove(A,'normal',{x:15+30,y:22});hit('D7-exact');const dm=A.models[0].x-a0;const expd=A.mv+g.fx(A,'move',{}).sum;if(dm<expd-0.25-1e-6)viol('D7-exact',`en campo abierto un Normal Move recorrió ${dm.toFixed(2)}" < Move ${expd}" (−0.25" de tolerancia de muestreo)`);if(dm>expd+1e-6)viol('D7-exact',`Normal Move recorrió ${dm.toFixed(2)}" > Move ${expd}"`);
 // D8: Regla de Uno en vivo: dos doMove seguidos de la misma unidad el motor NO lo impide por sí mismo (lo impide el bucle de fases): se documenta como límite
}
P.translate=origT;P.pileIn=origPI;P.doCharge=O.doCharge;

console.log(`Oráculo 11: ${games} partidas GH completas observadas.`);console.log('Comprobaciones:',JSON.stringify(CHK));
const avk=Object.keys(AV);if(avk.length)console.log('AVISOS (no violaciones; ver límites):',JSON.stringify(Object.fromEntries(avk.map(k=>[k,AV[k].length]))));
console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
const ids=Object.keys(V);if(ids.length){console.log('VIOLACIONES por bloque:',JSON.stringify(Object.fromEntries(ids.map(k=>[k,V[k].length]))));for(const k of ids){console.log(' '+k+':');V[k].slice(0,4).forEach(x=>console.log('   '+x));}process.exitCode=1;}else console.log('Sin violaciones.');
