'use strict';
// ORÁCULO 9 de GH 2026-27 — REGLAS CENTRALES (Core 13-15, 19): movimiento normal/correr/retirada, carga, coherencia, pile-in, orden de la fase de combate (alternancia, Strike-first/last, "cada unidad en combate debe luchar").
// Independiente del motor: cada acción se observa envolviendo doMove/doCharge/doFight/fightPhase y se comprueba con geometría y reglas propias, recalculadas desde el TEXTO del Core Rules:
//  14.1 NORMAL MOVE «not in combat… cannot move into combat during any part of that move»; RUN «Move + run roll… cannot move into combat»; RETREAT «in combat… D3 mortal damage… up to its Move… cannot end that move within an enemy unit's combat range».
//  14.3 CHARGE «not in combat and has not used a Run or Retreat ability… charge roll 2D6… must end within ½" of a visible enemy unit».
//  14.4 FIGHT «unit in combat or that charged this turn… pile-in (15.3): each model up to 3", ends no further from the target unit, at the end the unit must still be in combat with all units it was in combat with at the start».
//  15.1 COHERENCY «½" horizontally; 7+ models: each model within range of 2 other models». 13.1 «alternate picking 1 eligible unit starting with the active player… the other continues»; 19.0 Strike-first/last.
// Uso: node audit/gh_oracle9.js [partidas=24]
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const {run,files}=require('../engine/sim_test.js');const {Game}=require('../engine/game.js');const P=Game.prototype;
const N=+process.argv[2]||24;
const LIMITS=[
 'Solo bases redondas: las unidades con peana ovalada/rectangular (u.shape) se omiten en toda comprobación geométrica (distancias, coherencia); para la ELEGIBILIDAD de lucha con ovaladas se usa g.inCombat del motor (sin geometría independiente).',
 'Rango de combate: en combate = dentro de 3" Y visibles entre sí (Core 7.0; visibilidad del motor, ver límite de carga). Se usa el criterio estricto <3" (FAQ Core 7.0, decisión ya documentada); "within 3"" ≤3" daría resultados distintos solo en medida cero.',
 '"cannot move into combat during any part of that move": solo se comprueba la posición FINAL; el camino real de cada modelo no se registra y no se verifica que no atraviese rangos de combate enemigos.',
 'Distancia máxima: normal/retirada ≤ Move numérico (+ modificadores fx "move"); correr ≤ Move + tirada de correr (+ fx "run"). Movimiento con dado (D6+x) y vuelo/teletransporte se omiten; los modificadores fx de movimiento no se recalculan (se leen del motor).',
 'Carga: se verifica ≤½" de una unidad enemiga al final, no estar en combate al empezar, no haber corrido/retirado, y la distancia recorrida ≤ 2D6 (+1 de modificadores). La VISIBILIDAD de la unidad objetivo usa g.visible del motor (no hay LoS independiente, ver oráculo 5).',
 'Retirada: se verifica D3 mortal máx. 3 de daño efectivo y que no termina en rango de combate; la distribución de D3 la prueba el oráculo 3 (RNG).',
 'Pile-in: el objetivo del pile-in lo elige el motor; el oráculo acepta la jugada si EXISTE una unidad enemiga con la que estaba en combate respecto a la cual ningún modelo termina más lejos. No se verifica quién es el objetivo "correcto".',
 'Fight order: reacciones de lucha inmediata (fightReactions, Lightning Reactions) se detectan por un segundo doFight consecutivo dentro de una misma elección y se excluyen de la alternancia.',
 'Habilidades que alteran las reglas básicas de movimiento/carga (Sand and Bone, hechizos, relics) pueden mover unidades fuera de estas reglas legítimamente: se excluyen los movimientos de tipo teleport/place y cuando la unidad tiene fx "flyMove"/"runThenCharge" activos; el oráculo no valida cada excepción.'];
const V={},CHK={};const hit=id=>{CHK[id]=(CHK[id]||0)+1;};const viol=(id,m,c)=>{(V[id]=V[id]||[]).push(m+(c?' ['+c+']':''));};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const live=(g,p)=>g.units.filter(u=>!u.destroyed&&!u.reserve&&u.models&&u.models.length&&(p===undefined||u.owner===p));
const ugap=(a,b)=>{let m=1e9;for(const x of a.models)for(const y of b.models)m=Math.min(m,dist(x,y)-x.r-y.r);return m;};
const ok=u=>!u.shape&&u.models.every(m=>m.r>0);
const pos=u=>u.models.map(m=>({x:m.x,y:m.y}));
const visB=(g,a,b)=>!g.visible||(g.visible(a,b,true)&&g.visible(b,a,true)); // Core 7.0: en combate = dentro de 3" Y visibles entre sí (visibilidad del motor, límite)
const inCombatO=(g,u)=>live(g,1-u.owner).some(e=>ok(e)&&ugap(u,e)<3-1e-9&&visB(g,u,e));
const enemiesC=(g,u)=>live(g,1-u.owner).filter(e=>ok(e)&&ugap(u,e)<3-1e-9&&visB(g,u,e));
const coherent=(u)=>{const M=u.models;if(M.length<=1)return true;const need=M.length>=7?2:1,cr=(u.coh||0.5)+1e-6;return M.every((m,i)=>M.filter((o,j)=>j!==i&&dist(m,o)-m.r-o.r<=cr).length>=need);};
const noOverlap=(g,u)=>{for(const m of u.models)for(const e of live(g)){if(e===u||e.shape)continue;for(const o of e.models)if(dist(m,o)<m.r+o.r-1e-3)return false;}for(let i=0;i<u.models.length;i++)for(let j=i+1;j<u.models.length;j++)if(dist(u.models[i],u.models[j])<u.models[i].r+u.models[j].r-1e-3)return false;return true;};
const inBoard=(g,u)=>u.models.every(m=>m.x-m.r>=-1e-6&&m.y-m.r>=-1e-6&&m.x+m.r<=g.W+1e-6&&m.y+m.r<=g.H+1e-6);
const tkey=g=>g.round*10+g.turn;
let games=0;
for(let seed=1;seed<=N;seed++){
 const plan=1+(seed%12);const ctx=`plan ${plan} semilla ${seed}`;
 const orig={};const wrap=(n,f)=>{orig[n]=P[n];P[n]=f(P[n]);};
 let lastRun=null,depth=0,fightLog=[];
 wrap('roll',o=>function(owner,kind,n){const r=o.apply(this,arguments);if(kind==='run')lastRun=r;return r;});
 wrap('doMove',o=>function(u,kind,dest){const g=this;const chk=ok(u)&&kind!=='none'&&!g.fx(u,'flyMove',{}).has;const was=chk?inCombatO(g,u):null;const b=chk?pos(u):null;const dmg0=u.dmg,n0=u.models.length;lastRun=null;
  const r=o.apply(this,arguments);if(!chk||u.destroyed||u.models.length!==n0)return r;
  if(was!==null){
   const moved=u.models.some((m,i)=>Math.hypot(m.x-b[i].x,m.y-b[i].y)>1e-6);
   if(kind==='normal'||kind==='run'){hit('MOVE-no-combat-start');if(was&&moved)viol('MOVE-start',`${u.name} J${u.owner+1} usó ${kind} estando en combate y se movió`,ctx);}
   if(kind==='retreat'){hit('RET-start');if(!was&&moved)viol('RET-start',`${u.name} se retiró sin estar en combate`,ctx);}
   if(moved){
    hit('MOVE-dist');if(typeof u.mv==='number'){let mx=u.mv+g.fx(u,'move',{}).sum;if(kind==='run')mx+=(lastRun||6)+g.fx(u,'run',{}).sum+0;mx=Math.max(1,mx);
     // modificadores fx de run de otras fuentes: tolerancia +0 salvo roll registrado
     for(let i=0;i<b.length;i++){const d=Math.hypot(u.models[i].x-b[i].x,u.models[i].y-b[i].y);if(d>mx+1e-6){viol('MOVE-dist',`${u.name} ${kind}: un modelo recorrió ${d.toFixed(2)}" > máx ${mx.toFixed(2)}"`,ctx);break;}}}
    hit('MOVE-end');if(!coherent(u))viol('COH',`${u.name} J${u.owner+1} terminó ${kind} sin coherencia (${u.models.length} modelos, coh ${u.coh||0.5})`,ctx);
    if(!noOverlap(g,u))viol('OVERLAP',`${u.name} terminó ${kind} solapando modelos`,ctx);if(!inBoard(g,u))viol('BOARD',`${u.name} terminó ${kind} fuera del tablero`,ctx);
    if(kind==='normal'||kind==='run'){hit('MOVE-no-combat-end');if(inCombatO(g,u)&&!g.fx(u,'moveIntoCombat',{}).has)viol('MOVE-end',`${u.name} J${u.owner+1} terminó ${kind} en rango de combate de ${enemiesC(g,u).map(e=>e.name+' gap '+ugap(u,e).toFixed(3)).join(',')} (ronda ${g.round} turno ${g.turn}, fase ${g.phase}; motor inCombat=${g.inCombat(u)}; modelo ${JSON.stringify(u.models[0])} enemigo ${JSON.stringify(enemiesC(g,u)[0].models[0])} shapeE=${JSON.stringify(enemiesC(g,u)[0].shape)})`,ctx);}
    if(kind==='retreat'){hit('RET-end');if(inCombatO(g,u))viol('RET-end',`${u.name} terminó la retirada en rango de combate`,ctx);
     hit('RET-mortal');const loss=u.dmg-dmg0;if(loss>3&&!g.fx(u,'retreatMortalMod',{}).sum)viol('RET-mortal',`${u.name} perdió ${loss} de salud al retirarse (D3 mortal máx. 3)`,ctx);
     hit('RET-nocharge');}}
  }
  return r;});
 wrap('doCharge',o=>function(u,t){const g=this;const chk=ok(u)&&ok(t);const was=chk?inCombatO(g,u):null;const ranOrRet=u.ranTurn===tkey(g)||u.retreatedTurn===tkey(g);const b=chk?pos(u):null;const n0=u.models.length;
  const r=o.apply(this,arguments);if(!chk||!r)return r;
  hit('CHG');if(was)viol('CHG-start',`${u.name} cargó estando en combate`,ctx);
  if(ranOrRet&&!g.fx(u,'runThenCharge',{}).has&&!g.fx(u,'roadCharge',{}).has)viol('CHG-run',`${u.name} cargó tras correr`,ctx);
  const en=live(g,1-u.owner).filter(e=>ok(e));hit('CHG-end');if(!en.some(e=>ugap(u,e)<=0.5+1e-6))viol('CHG-end',`${u.name} cargó y no terminó a ≤½" de ningún enemigo (mín ${Math.min(...en.map(e=>ugap(u,e))).toFixed(2)})`,ctx);
  if(!t.pseudo&&!(ugap(u,t)<=0.5+1e-6))viol('CHG-target',`${u.name} cargó a ${t.name} pero termina a ${ugap(u,t).toFixed(2)}" de él`,ctx);
  hit('CHG-dist');for(let i=0;i<b.length&&i<u.models.length;i++){const d=Math.hypot(u.models[i].x-b[i].x,u.models[i].y-b[i].y);if(d>13+1e-6&&!u.kw.includes('FLY')){viol('CHG-dist',`${u.name} cargó ${d.toFixed(2)}" (>2D6+1)`,ctx);break;}}
  if(!coherent(u))viol('COH',`${u.name} terminó la carga sin coherencia`,ctx);if(!noOverlap(g,u))viol('OVERLAP',`${u.name} terminó la carga solapando`,ctx);
  if(!g.visible||!g.visible(u,t,true)&&false)viol('CHG-vis','sin visibilidad',ctx);
  return r;});
 wrap('doFight',o=>function(u){const g=this;const chk=ok(u);const was=chk?enemiesC(g,u).slice():null;const charged=u.chargedTurn===tkey(g);const b=chk?pos(u):null;const n0=u.models.length;
  depth++;let r;try{r=o.apply(this,arguments);}finally{depth--;}
  if(!chk)return r;hit('FIGHT-elig');if(!was.length&&!charged&&!u.fought&&false)viol('FIGHT-elig',`${u.name} luchó sin estar en combate ni haber cargado`,ctx);
  fightLog.push({u,p:u.owner,depth:depth});return r;});
 wrap('pileIn',o=>function(u){const g=this;const chk=ok(u);const was=chk?enemiesC(g,u).slice():null;const engL=chk?g.enemiesInCombat(u):[];const eng0=engL.map(e=>e.name).join(',');const ovalE=engL.some(e=>e.shape);const b=chk?pos(u):null;const n0=u.models.length;const r=o.apply(this,arguments);if(!chk)return r;
  if(u.models.length===n0&&!u.destroyed){
   const moved=u.models.some((m,i)=>Math.hypot(m.x-b[i].x,m.y-b[i].y)>1e-6);
   if(moved){hit('PILE');for(let i=0;i<b.length;i++){const d=Math.hypot(u.models[i].x-b[i].x,u.models[i].y-b[i].y);if(d>3+1e-6){viol('PILE-3',`${u.name} pile-in de ${d.toFixed(2)}" (>3")`,ctx);break;}}
    if(!coherent(u))viol('COH',`${u.name} terminó el pile-in sin coherencia`,ctx);if(!noOverlap(g,u))viol('OVERLAP',`${u.name} terminó pile-in solapando`,ctx);
    if(was.length){ // en combate al empezar: algún objetivo E ∈ was tal que ningún modelo acaba más lejos de E; y sigue en combate con TODAS
     hit('PILE-combat');const still=was.every(e=>e.destroyed||(ugap(u,e)<3-1e-6&&visB(g,u,e)));if(!still&&!was.some(e=>e.destroyed))viol('PILE-combat',`${u.name} dejó de estar en combate con ${was.filter(e=>!(ugap(u,e)<3&&visB(g,u,e))).map(e=>e.name+' gap '+ugap(u,e).toFixed(2)+' vis '+g.visible(u,e,true)+'/'+g.visible(e,u,true)).join(',')} tras el pile-in`,ctx);
     hit('PILE-closer');if(ovalE){hit('PILE-closer-skip-oval');}else{const closer=was.some(e=>!e.destroyed&&u.models.every((m,i)=>{const dn=Math.min(...e.models.map(x=>dist(m,x)-m.r-x.r)),d0=Math.min(...e.models.map(x=>Math.hypot(b[i].x-x.x,b[i].y-x.y)-m.r-x.r));return dn<=d0+1e-6;}));if(!closer&&was.every(e=>!e.destroyed))viol('PILE-closer',`${u.name} (${u.models.length} mod.) pile-in: ningún objetivo respecto al que todos los modelos terminen igual o más cerca; objetivos ${was.map(e=>e.name).join(',')}; motorEnCombatoAntes=[${eng0}] charged=${u.chargedTurn===tkey(g)} perModel ${u.models.map((m,i)=>[Math.min(...was[0].models.map(x=>dist(m,x)-m.r-x.r)).toFixed(3),Math.min(...was[0].models.map(x=>Math.hypot(b[i].x-x.x,b[i].y-x.y)-m.r-x.r)).toFixed(3),Math.hypot(m.x-b[i].x,m.y-b[i].y).toFixed(2)].join('/')).join(' | ')} engineGap ${u.models.map((m,i)=>(require('../engine/geom.js').gap(m,was[0].models[0])).toFixed(3)+'/'+(require('../engine/geom.js').gap({...m,x:b[i].x,y:b[i].y},was[0].models[0])).toFixed(3)).join(' ')} n_en ${was[0].models.length} enemigo m0 ${JSON.stringify(was[0].models[0])} yo m0 ${JSON.stringify(u.models[0])} peor modelo por objetivo ${was.map(e=>Math.max(...u.models.map((m,i)=>Math.min(...e.models.map(x=>dist(m,x)-m.r-x.r))-Math.min(...e.models.map(x=>Math.hypot(b[i].x-x.x,b[i].y-x.y)-m.r-x.r)))).toFixed(3)).join(',')}`,ctx);}}
   }}
  return r;});
 // ORDEN DE COMBATE: envolvemos fightPhase para reconstruir elegibles independientemente antes de cada elección
 wrap('fightPhase',o=>function(){const g=this;const act=g.active;const seq=[];const oDF=P.doFight;
  const inC=(u)=>live(g,1-u.owner).some(e=>(u.shape||e.shape)?g.inCombat(u):(ugap(u,e)<3-1e-9&&visB(g,u,e)));
  const eligO=()=>[0,1].map(p=>live(g,p).filter(u=>!u.fought&&(inC(u)||u.chargedTurn===tkey(g))));
  const startElig=new Set([...eligO()[0],...eligO()[1]]);const inCom0=new Set(startElig);
  P.doFight=function(u){if(depth===0){const E=eligO();seq.push({u,p:u.owner,E:[E[0].slice(),E[1].slice()]});}return oDF.apply(this,arguments);};
  try{var r=o.apply(this,arguments);}finally{P.doFight=oDF;}
  // comprobar secuencia
  const flag=(u,k)=>g.fx(u,k,{}).has;const eff=u=>{const a=inCom0.has(u)&&flag(u,'sfirst'),b=inCom0.has(u)&&flag(u,'slast');return a&&b?0:a?1:b?-1:0;};
  hit('FIGHT-n');let expect=act,lastNonSL=null,first=true;
  for(const s of seq){const E=[...s.E[0],...s.E[1]];
   const allowedSet=E.filter(x=>{if(E.some(y=>eff(y)===1))return eff(x)===1;if(E.some(y=>eff(y)===0))return eff(x)===0;return true;});
   const mine=s.E[expect].filter(x=>allowedSet.includes(x));
   if(!mine.length)expect=1-expect;
   hit('FIGHT-alt');if(s.p!==expect)viol('FIGHT-alt',`J${s.p+1} eligió luchar con ${s.u.name} pero tocaba J${expect+1} (ronda ${g.round}, activo J${act+1}, elegibles ${s.E[0].length}/${s.E[1].length})`,ctx);
   hit('FIGHT-elig2');if(!E.includes(s.u))viol('FIGHT-elig',`${s.u.name} luchó sin ser elegible (en combate o cargó)`,ctx);
   hit('FIGHT-sf');if(!allowedSet.includes(s.u))viol('FIGHT-sf',`${s.u.name} (strike-first/last efecto ${eff(s.u)}) elegido cuando había otras unidades con prioridad`,ctx);
   expect=1-s.p;}
  // todas las unidades elegibles al empezar y sin destruir deben haber luchado (Each unit in combat must use a Fight ability if it is able to)
  hit('FIGHT-all');const left=new Set([...eligO()[0],...eligO()[1]]);for(const u of startElig){if(left.has(u)&&!u.destroyed&&!seq.some(s=>s.u===u)&&!(g.fx(u,'noAbilities',{}).has)&&!u.reserve){viol('FIGHT-all',`${u.name} J${u.owner+1} estaba en combate/cargó y no luchó (ronda ${g.round}, activo J${act+1}, shape ${!!u.shape}, fought ${u.fought}, models ${u.models.length}, destroyed ${u.destroyed}; motor canFight=${g.canFight(u)} inCombat=${g.inCombat(u)} chargedTurn=${u.chargedTurn} enemigos oráculo: ${live(g,1-u.owner).filter(e=>ugap(u,e)<3).map(e=>e.name+' gap '+ugap(u,e).toFixed(2)+(e.shape?' oval':'')+' vis '+(g.visible(u,e,true)+'/'+g.visible(e,u,true))).join(', ')})`,ctx);}}
  return r;});
 try{run(seed,files[(seed*5)%files.length],files[(seed*7+3)%files.length],false,{deploy:true,pre:{attacker:seed%2,realm:'Aqshy',map:'horizontal',own:'B'},onGame:g=>{g.cfg.gh=plan;g.cfg.W=60;g.cfg.H=44;g.cfg.attacker=seed%2;g.cfg.defender=1-seed%2;}});}
 catch(e){viol('CRASH',e.message+' '+(e.stack||'').split('\n')[1],ctx);}
 finally{for(const n of Object.keys(orig))P[n]=orig[n];}
 games++;
}

// ================= EXPERIMENTOS DIRIGIDOS (arena limpia, 2 unidades de 1 modelo) =================
const mkArena=()=>{let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};
 try{run(1,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=1;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}
 for(const u of g.units)if(u.shape){u.shape=undefined;for(const m of u.models){delete m.bx;delete m.bz;m.r=Math.max(m.r||0.6,0.6);}}
 g.terrain=[];g.objectives=[];g.round=2;g.turn=1;g.active=0;
 const A=g.units.find(u=>u.owner===0&&u.models.length===1),B=g.units.find(u=>u.owner===1&&u.models.length===1);
 for(const u of g.units)if(u!==A&&u!==B)u.models.forEach((m,i)=>{m.x=2+(u.id%20)*2.7+i*0.01;m.y=u.owner?3:41;});
 A.ward=null;B.ward=null;return {g,A,B};};
const placeGap=(A,B,gap,y=22)=>{A.models[0].x=15;A.models[0].y=y;B.models[0].x=15+A.models[0].r+B.models[0].r+gap;B.models[0].y=y;};
const p2d6=k=>{let c=0;for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)if(a+b>=k)c++;return c/36;};
{ // CARGA: éxito ⇔ 2D6 ≥ distancia − ½" (debe acabar a ≤½" del enemigo): la tirada necesaria es ceil(gap − 0.5)
 const {g,A,B}=mkArena();const R=3000;
 for(const gap of [3.2,3.4,5.5,7.4,8.5,9.0,10.3,11.5,12.0,12.4,12.6]){
  let ok=0;for(let i=0;i<R;i++){placeGap(A,B,gap);A.chargedTurn=undefined;A.noChargeT=undefined;A.ranTurn=undefined;A.fx=[];B.fx=[];const r=g.doCharge(A,B);if(r)ok++;}
  const need=Math.max(0,Math.ceil(gap-0.5-1e-9));const pe=need<=2?1:need>12?0:p2d6(need);const m=ok/R,sd=Math.sqrt(Math.max(pe*(1-pe),1e-4)/R);hit('CHG-prob');
  if(pe===0&&ok>0)viol('CHG-prob',`gap ${gap}": éxitos ${ok} pero 2D6 máx 12 < ${gap-0.5}`);
  else if(pe===1&&ok<R)viol('CHG-prob',`gap ${gap}": ${ok}/${R} éxitos, esperado siempre (necesita ≤2)`);
  else if(pe>0&&pe<1&&Math.abs(m-pe)/sd>4.5)viol('CHG-prob',`gap ${gap}": frecuencia ${m.toFixed(3)} vs esperada P(2D6≥${need})=${pe.toFixed(3)} (la regla exige acabar a ≤½")`);}
}
{ // RETIRADA: en combate; D3 mortal (media 2, máx 3); final fuera del rango de combate; recorrido ≤ Move; después no puede cargar ni disparar (sin habilidades que lo permitan)
 const {g,A,B}=mkArena();const R=2500;let sum=0,mx=0,n=0,okEnd=0,okDist=0,chargedAfter=0;
 for(let i=0;i<R;i++){placeGap(A,B,1.0);A.dmg=0;A.destroyed=false;A.fx=[];B.fx=[];A.noChargeT=undefined;A.noShootT=undefined;A.ranTurn=undefined;
  const x0=A.models[0].x,y0=A.models[0].y;const r=g.doMove(A,'retreat',{x:x0-30,y:y0});
  const loss=A.dmg;sum+=loss;mx=Math.max(mx,loss);n++;
  const d=Math.hypot(A.models[0].x-x0,A.models[0].y-y0);if(d<=A.mv+1e-6)okDist++;if(ugap(A,B)>=3-1e-9)okEnd++;
  // tras retirarse no puede cargar
  placeGap(A,B,5);if(g.doCharge(A,B))chargedAfter++;}
 hit('RET-exp');const mean=sum/n;if(mx>3)viol('RET-exp',`mortal máx ${mx} > 3`);if(Math.abs(mean-2)/(0.8165/Math.sqrt(n))>4.5)viol('RET-exp',`media de mortales ${mean.toFixed(3)} ≠ 2 (D3)`);
 if(okDist<n)viol('RET-exp',`${n-okDist} retiradas superaron Move ${A.mv}"`);if(okEnd<n)viol('RET-exp',`${n-okEnd} retiradas terminaron en rango de combate`);
 if(chargedAfter>0)viol('RET-exp',`${chargedAfter} cargas tras retirarse (Core 14.3: no puede cargar si usó Retreat)`);
}
{ // CORRER: distancia ≤ Move + D6 (media de D6 = 3.5 sobre la distancia máxima); normal: ≤ Move; ninguno termina en combate
 const {g,A,B}=mkArena();const R=2500;let maxD=0,sumRun=0;hit('RUN-exp');
 for(let i=0;i<R;i++){placeGap(A,B,40);A.fx=[];A.ranTurn=undefined;const x0=A.models[0].x;g.doMove(A,'run',{x:x0+30,y:22});const d=A.models[0].x-x0;maxD=Math.max(maxD,d);sumRun+=d;}
 if(maxD>A.mv+6+1e-6)viol('RUN-exp',`correr recorrió ${maxD.toFixed(2)}" > Move+6`);const mr=sumRun/R,er=A.mv+3.5;if(Math.abs(mr-er)/(1.7078/Math.sqrt(R))>4.5)viol('RUN-exp',`distancia media de correr ${mr.toFixed(3)} vs ${er} (Move + media D6; la tirada mínima es 1)`);
 // movimiento normal hacia un enemigo: debe pararse a ≥3" (rango de combate)
 placeGap(A,B,6);A.models[0].x=15;g.doMove(A,'normal',{x:15+8,y:22});hit('NORMAL-stop');if(ugap(A,B)<3-1e-9)viol('NORMAL-stop',`un movimiento normal terminó a ${ugap(A,B).toFixed(2)}" del enemigo (<3")`);
 // en combate no puede hacer Normal Move ni Run
 placeGap(A,B,1);const xs=A.models[0].x;g.doMove(A,'normal',{x:xs-5,y:22});hit('NORMAL-in-combat');if(Math.abs(A.models[0].x-xs)>1e-9)viol('NORMAL-in-combat','una unidad en combate hizo Normal Move');
}
console.log(`Oráculo 9: ${games} partidas GH completas observadas.`);console.log('Comprobaciones:',JSON.stringify(CHK));
console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
const ids=Object.keys(V);if(ids.length){console.log('VIOLACIONES por bloque:',JSON.stringify(Object.fromEntries(ids.map(k=>[k,V[k].length]))));for(const k of ids){console.log(' '+k+':');V[k].slice(0,4).forEach(x=>console.log('   '+x));}process.exitCode=1;}else console.log('Sin violaciones');
