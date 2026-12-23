'use strict';
// ORÁCULO 12 de GH 2026-27 — TEMPORIZACIÓN DE HABILIDADES DE LOS 43 EJÉRCITOS (Core 28.0/28.2 «Once Per Phase/Turn/Battle (Army)», fase, quién la usa).
// Contrasta, para CADA ejército y CADA combinación regimiento × mejora, la temporización escrita en la warscroll (compiled/abilities.json, extraída del texto del juego) con la que registra el motor
// (manual/NN.js): bandera oncePerTurn/Battle/Phase (+ «(Army)»), fase y propietario (Your/Enemy/Any). También lista las habilidades ACTIVAS de la warscroll que el motor no registra.
// Uso: node audit/gh_oracle12.js
const path=require('path'),fs=require('fs');process.chdir(path.join(__dirname,'..','engine'));
const {run,files}=require('../engine/sim_test.js');const {Game}=require('../engine/game.js');const P=Game.prototype;
const comp=require('../compiled/abilities.json');
const LIMITS=[
 'Puntos de mando (CP) y comandos universales: NO se modelan a propósito. Core p.28 (Advanced Rules): sin la sección Commands se ignora toda habilidad con símbolo de CP; Spearhead (p.58): «No necesitas las Advanced Rules». Los únicos comandos de Spearhead/GH son los de las cartas de battle tactic (sin coste en CP; commands.js). El repo no contiene texto del General\'s Handbook que añada CP; si el usuario lo aporta, se implementa.',
 'La fuente de la temporización es compiled/abilities.json (texto de las warscrolls extraído de los PDFs/mod): el oráculo comprueba que el motor coincide con ese texto, no relee los PDFs originales.',
 'Solo se comparan habilidades ACTIVAS con temporización explícita; las pasivas y los efectos de «Start/End of Battle Round» se registran por eventos (no por abilities[]) y no se comparan por bandera.',
 '«Once Per Battle Round» y «Once Per Turn» de habilidades por eventos (g.on) no se verifican por bandera: se prueban al ejecutarlas en el oráculo 11 (ONE-abil).',
 'Habilidades de unidad: se asocian por el nombre «Unidad:Habilidad»; una habilidad que el motor implementa dentro de otra (p. ej. dos efectos en un mismo registro) se lista como «no registrada».',
 'El contenido del efecto de cada habilidad (qué hace exactamente) no se verifica aquí; ver oráculos 3 (dados/armas) y 4-6.'];
const V=[],AV=[];let CHK=0;
const mkg=(f,reg,enh)=>{let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};try{run(1,f,files[0]===f?files[1]:files[0],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=1;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}
 const nn=path.basename(f).slice(0,2);g.regimentPick=[reg,null];g.enhPick=[enh,null];g._curOwner=0;g.abilities=[[],[]];g.unitAbilities={};
 require('../engine/manual/'+nn+'.js')(g,0);g._curOwner=undefined;return g;};
const wh=(w)=>w==='own'||w===undefined?'your':w;
for(const f of files){const base=path.basename(f).replace(/\.json$/,'');const C=comp[base];const d=JSON.parse(fs.readFileSync(path.join(__dirname,'..','data',path.basename(f))));if(!C){V.push('sin compilado: '+base);continue;}
 const regs=(d.regiment||[]).map(r=>r.n),enhs=(d.enh||[]).map(e=>e.n);
 const notReg=new Set(),bad=new Set();
 for(const reg of regs.length?regs:[null])for(const enh of enhs.length?enhs:[null]){
  let g;try{g=mkg(f,reg,enh);}catch(e){V.push(`${base}: no se pudo instalar (${reg}/${enh}): ${e.message}`);continue;}
  const R=new Map();for(const a of g.abilities[0])R.set(a.name,{a,kind:'army'});for(const [k,v] of Object.entries(g.unitAbilities))R.set(k,{a:v,kind:'unit'});
  const exp=[...C.traits.map(x=>[x,null]),...C.regiment.filter(x=>!reg||x.reg===undefined||x.reg===reg||true).map(x=>[x,null]),...C.enh.map(x=>[x,null])];
  for(const [un,ar] of Object.entries(C.units||{}))for(const x of ar)exp.push([x,un]);
  for(const [x,un] of exp){const t=x.timing||{};if(t.kind!=='active')continue;
   // ¿corresponde a la selección de regimiento/mejora actual?
   if(x.reg&&reg&&x.reg!==reg)continue;if(x.enh&&enh&&x.enh!==enh)continue;
   const key=un?un+':'+x.n:x.n;let e=R.get(key)||[...R.entries()].find(([k])=>k.endsWith(':'+x.n)||k===x.n)?.[1];
   if(!e){notReg.add(key);continue;}
   CHK++;const a=e.a;const E={turn:!!(a.oncePerTurn||a.oncePerTurnArmy),turnA:!!a.oncePerTurnArmy,battle:!!(a.oncePerBattle||a.oncePerBattleArmy),battleA:!!a.oncePerBattleArmy,phase:!!a.oncePerPhase,phaseA:!!a.oncePerPhaseArmy};
   const W={turn:t.once==='turn',battle:t.once==='battle',phase:t.once==='phase'};
   const errs=[];const spec=t.phase&&['hero','movement','shooting','charge','combat'].includes(t.phase); // fase concreta: el límite por defecto «una vez por fase» (Core 5.3) ya implica «una vez por turno»
   const ar=!!t.army;
   if(t.once==='battle'||E.battle){if(W.battle!==E.battle)errs.push(`Once Per Battle: texto=${W.battle} motor=${E.battle}`);else if(W.battle&&e.kind==='unit'&&ar!==E.battleA)errs.push(`(Army): texto=${ar} motor=${E.battleA}`);}
   if(t.once==='turn'||E.turn){if(W.turn!==E.turn&&!(W.turn&&spec))errs.push(`Once Per Turn: texto=${W.turn} motor=${E.turn}`);if(W.turn&&e.kind==='unit'&&ar&&!E.turnA&&!E.phaseA)errs.push(`(Army) por turno en habilidad de unidad: el motor no limita a una sola unidad`);}
   if(t.once==='phase'){if(e.kind==='unit'&&ar&&!E.phaseA&&!E.turnA)errs.push(`Once Per Phase (Army) en habilidad de unidad: el motor no limita a una sola unidad`);}
   // (oncePerPhase del motor sin «Once Per Phase» en el texto es redundante: Core 5.3 ya limita a una vez por fase)
   if(t.once==='battle round'&&!(a.oncePerRound||a.oncePerBattleRound))errs.push(`Once Per Battle Round: no soportado por bandera (se implementa por evento)`);
   if(t.phase&&!['start','roundstart','end'].includes(t.phase)&&a.phase&&a.phase!==t.phase)errs.push(`fase: texto=${t.phase} motor=${a.phase}`);
   if(t.phase&&!['roundstart'].includes(t.phase)&&t.who&&e.kind==='army'&&wh(a.who)!==(t.who==='your'?'your':t.who))errs.push(`quién: texto=${t.who} motor=${wh(a.who)}`);
   if(errs.length)bad.add(`${key} [${t.raw}] → ${errs.join('; ')}`);}
 }
 for(const b of bad)V.push(base+': '+b);
 const src=fs.readFileSync(path.join(__dirname,'..','engine','manual',base.slice(0,2)+'.js'),'utf8');
 for(const n of notReg){const nm=n.includes(':')?n.split(':').slice(1).join(':'):n;if(!src.includes(nm)&&!src.includes(nm.replace(/'/g,"\\'")))V.push(`${base}: «${n}» (activa en la warscroll) NO aparece en manual/${base.slice(0,2)}.js: no implementada`);else AV.push(base+': '+n);}}
console.log(`Oráculo 12: ${files.length} ejércitos, ${CHK} comparaciones de temporización.`);console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
console.log(`Habilidades ACTIVAS de la warscroll sin registro en abilities[] (pueden estar implementadas por eventos): ${AV.length}`);AV.slice(0,40).forEach(x=>console.log('   · '+x));
if(V.length){console.log('VIOLACIONES: '+V.length);V.slice(0,60).forEach(x=>console.log('   '+x));process.exitCode=1;}else console.log('Sin violaciones.');
