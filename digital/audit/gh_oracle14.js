'use strict';
// ORÁCULO 14 — COMANDOS CON PUNTOS DE MANDO (módulo opcional «Reglas avanzadas: Comandos», Core Advanced Rules p.29-30 + CM 2026-27). Solo se activa con cfg.cp; por defecto Spearhead NO los usa.
// Verifica desde el TEXTO de las reglas: 1.1 ganancia de CP (4 por ronda, +1 el underdog, se pierden al final de la ronda), 1.2 uso (1 comando por unidad y fase; 1 vez por ejército y fase por comando; coste en CP),
// ventanas de cada comando (Rally: cualquier fase de héroes; Redeploy/Magical Intervention/Covering Fire/Counter-charge: fase ENEMIGA; reacciones At the Double, Forward to Victory, All-out Attack/Defence) y su efecto.
// Uso: node audit/gh_oracle14.js [partidas=24]
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const {run,files}=require('../engine/sim_test.js');const {Game}=require('../engine/game.js');const P=Game.prototype;const CP=Game.CP;
const N=+process.argv[2]||24;const V=[];const viol=(id,m)=>{V.push(id+': '+m);};
const COST={'RALLY':1,'REDEPLOY':1,'AT THE DOUBLE':1,'MAGICAL INTERVENTION':1,'COVERING FIRE':1,'COUNTER-CHARGE':2,'FORWARD TO VICTORY':1,'ALL-OUT ATTACK':1,'ALL-OUT DEFENCE':1};
const WIN={'RALLY':['hero','any'],'REDEPLOY':['movement','enemy'],'MAGICAL INTERVENTION':['hero','enemy'],'COVERING FIRE':['shooting','enemy'],'COUNTER-CHARGE':['charge','enemy'],'AT THE DOUBLE':['movement','own'],'FORWARD TO VICTORY':['charge','own'],'ALL-OUT ATTACK':[null,'react'],'ALL-OUT DEFENCE':[null,'react']};
const LIMITS=[
 'El módulo es OPCIONAL y está desactivado por defecto: Spearhead no usa las Advanced Rules (Spearhead p.58). El oráculo comprueba el módulo cuando se activa, no que Spearhead lo exija.',
 'Los textos de los comandos son los del Core Advanced Rules (p.29-30) con las diferencias de GH 2026-27 recogidas en el glosario de Wahapedia (All-out Attack: +1 a impactar y −1 a las salvaciones del atacante; Rally: 6 dados, 4+). No se ha tenido acceso al texto completo del módulo CM 2026-27: sus apartados 1.1-1.2 se toman del Core Advanced Rules.',
 'POWER THROUGH (End of Any Turn, Core Advanced Rules) no figura en el glosario de GH 2026-27: NO se implementa. Si el CM 2026-27 lo mantiene, falta.',
 'El underdog esperado se toma de g.underdogP (incluye el bloqueo de «Seizing the Initiative» de GH); no se recalcula aquí.',
 'Magical Intervention: Spearhead no tiene fallo de lanzamiento; el −1 se verifica en la tirada de lanzar/cantar (castBonus/chantBonus). La unidad sólo puede usar conjuros/cantos que el motor registre como habilidad de héroes que llame a cast/chant.',
 'La decisión de la IA de usar un comando sale del selector de autoaprendizaje (clave «dec:Command …»); el oráculo no valida que esa decisión sea óptima, solo que sea legal.'];
// ---- A) partidas completas con cp activo: economía y límites ----
const log=[];let games=0,cmds=0;
for(const name of Object.keys(CP)){const orig=CP[name].run;CP[name].run=function(g,p,ag,u){log.push({g,name,p,u,cp:g.cp[p]+CP[name].cost,round:g.round,turn:g.turn,phase:g.phase,active:g.active,ud:g.underdogP});return orig.apply(this,arguments);};}
for(let s=1;s<=N;s++){
 const starts=[],ends=[];log.length=0;
 try{run(s,files[(s*3)%files.length],files[(s*5+1)%files.length],false,{deploy:true,pre:{attacker:s%2,realm:'Aqshy',map:'horizontal',own:'B'},onGame:g=>{g.cfg.gh=1+(s%12);g.cfg.W=60;g.cfg.H=44;g.cfg.cp=true;g.initCP();
   g.on('startRound',(gg)=>{starts.push({r:g.round,cp:g.cp.slice(),ud:g.underdogP});});g.on('endRound',()=>{ends.push({r:g.round,cp:g.cp.slice()});});}});}catch(e){viol('CRASH','partida '+s+': '+String(e.stack).split('\n').slice(0,3).join(' | '));continue;}
 games++;
 for(const st of starts){const e=[4+(st.ud===0?1:0),4+(st.ud===1?1:0)];if(st.cp[0]!==e[0]||st.cp[1]!==e[1])viol('CP-gana',`p${s} ronda ${st.r}: CP ${st.cp} esperado ${e}`);}
 for(const en of ends)if(en.cp[0]!==0||en.cp[1]!==0)viol('CP-reset',`p${s} ronda ${en.r}: quedan ${en.cp} al final de la ronda`);
 const spent={},perU={},perArmy={};
 for(const l of log){cmds++;const c=COST[l.name];
  if(l.cp<c)viol('CP-coste',`p${s}: ${l.name} sin CP suficientes (${l.cp}<${c})`);
  const rk=l.round+':'+l.p;spent[rk]=(spent[rk]||0)+c;const lim=4+(l.ud===l.p?1:0);if(spent[rk]>lim)viol('CP-gasto',`p${s} ronda ${l.round} J${l.p+1}: gasta ${spent[rk]}>${lim}`);
  const ku=(l.u.id||l.u.name)+':'+l.round+'.'+l.turn+'.'+l.phase;if(perU[ku])viol('CP-1unidad',`p${s}: ${l.u.name} usa 2 comandos en ${l.phase}`);perU[ku]=1;
  const ka=l.p+':'+l.name+':'+l.round+'.'+l.turn+'.'+l.phase;if(perArmy[ka])viol('CP-1ejercito',`p${s}: ${l.name} dos veces en ${l.phase} por el mismo ejército`);perArmy[ka]=1;
  const w=WIN[l.name];if(w[0]&&l.phase!==w[0])viol('CP-ventana',`p${s}: ${l.name} en fase ${l.phase} (esperada ${w[0]})`);
  if(w[1]==='enemy'&&l.p===l.active)viol('CP-ventana',`p${s}: ${l.name} usado en TU propia fase (debe ser la del enemigo)`);
  if(w[1]==='own'&&l.p!==l.active)viol('CP-ventana',`p${s}: ${l.name} fuera de tu turno`);
  if(l.u.owner!==l.p)viol('CP-unidad',`p${s}: ${l.name} sobre unidad que no es propia`);}
}
// ---- B) escenarios dirigidos ----
const mk=(f0)=>{let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};try{run(1,f0||files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=1;x.cfg.W=60;x.cfg.H=44;x.cfg.cp=true;x.initCP();}});}finally{P.runBattle=o;}
 g.terrain=[];g.objectives=g.objectives||[];g.cp=[4,4];g._cpArmy={};g._cpUnit={};const A=g.units.find(u=>u.owner===0&&!u.destroyed),B=g.units.find(u=>u.owner===1&&!u.destroyed);return {g,A,B};};
{const {g,A,B}=mk();g.round=2;g.turn=0;g.phase='hero';
 // D1 RALLY: 6 dados, 4+ = punto; Heal(1) por punto o modelo con tantos puntos como el Health
 A.models=A.models.slice(0,Math.max(1,A.n0-1));A.dmg=Math.min(3,A.hp*A.models.length-1);const ag=g.agents[0];
 for(const dice of [[4,4,4,6,1,1],[1,2,3,3,2,1],[6,6,6,6,6,6]]){const pts=dice.filter(x=>x>=4).length;const d0=A.dmg,m0=A.models.length;let i=0;g.rollHooks=g.rollHooks||[];const keepD=g.rng.d6;g.rng.d6=()=>dice[i++%6];
  CP['RALLY'].run(g,0,ag,A);g.rng.d6=keepD;const healed=d0-A.dmg,ret=A.models.length-m0;
  if(healed+ret*(A.hp||1)>pts)viol('RALLY',`gasta más puntos de los obtenidos (${healed}+${ret}×${A.hp} > ${pts}) con dados ${dice}`);
  if(healed<0||ret<0)viol('RALLY','efecto negativo');
  if(healed+ret*(A.hp||1)<Math.min(pts,Math.min(d0,pts))&&pts>0&&d0>0&&ret===0&&healed<Math.min(pts,d0))viol('RALLY',`puntos sin gastar pudiendo sanar (dados ${dice})`);
  A.models=A.models.slice(0,Math.max(1,A.n0-1));A.dmg=Math.min(3,A.hp*A.models.length-1);}
 // D2 ALL-OUT ATTACK / DEFENCE
 g.fx&&(()=>{A.fx=[];B.fx=[];CP['ALL-OUT ATTACK'].run(g,0,ag,A);const h=g.fx(A,'hit',{}).sum,s=g.fx(A,'save',{}).sum;if(h!==1)viol('ALL-OUT-ATTACK',`+1 a impactar esperado, hay ${h}`);if(s!==-1)viol('ALL-OUT-ATTACK',`−1 a las salvaciones del atacante esperado (CM 2026-27, 6.0), hay ${s}`);
  CP['ALL-OUT DEFENCE'].run(g,1,g.agents[1],B);const sb=g.fx(B,'save',{}).sum;if(sb!==1)viol('ALL-OUT-DEFENCE',`+1 a las salvaciones del objetivo esperado, hay ${sb}`);if(g.fx(B,'hit',{}).sum!==0)viol('ALL-OUT-DEFENCE','modifica impactar');})();
 // D3 elegibilidad de reacciones
 const cA={att:A,tgt:B,mode:'melee'};if(CP['ALL-OUT ATTACK'].elig(g,0,cA)[0]!==A||CP['ALL-OUT ATTACK'].elig(g,1,cA).length)viol('ALL-OUT-ATTACK','«Used by: la unidad que usa esa habilidad de ataque» (solo el atacante)');
 if(CP['ALL-OUT DEFENCE'].elig(g,1,cA)[0]!==B||CP['ALL-OUT DEFENCE'].elig(g,0,cA).length)viol('ALL-OUT-DEFENCE','«Used by: la unidad objetivo» (solo el objetivo)');
 // D4 límites por unidad/ejército y CP insuficientes
 g.cp=[0,0];g.phase='hero';g.active=0;let used=0;g.on('commandUsed',()=>used++);g.cpUse({phase:'hero'},{});if(used)viol('CP-sin-puntos','usa comandos con 0 CP');
}
// D5 Covering Fire: objetivo = unidad enemiga más cercana que pueda ser objetivo de disparos; −1 a impactar; no en combate / sin Run
{const {g,A,B}=mk();g.round=2;g.turn=0;g.phase='shooting';g.active=1;const ag=g.agents[0];const el=CP['COVERING FIRE'].elig(g,0,{});
 for(const u of el){if(u.ranTurn===g.round*10+g.turn)viol('COVERING-FIRE','unidad que usó Run elegible');if(g.inCombat(u))viol('COVERING-FIRE','unidad en combate elegible');if(!g.shootTargets(u).length)viol('COVERING-FIRE','sin objetivo posible');}
 const u=el[0];if(u){let tgt=null,hit=null;g.on('attackDeclared',(gg,e)=>{tgt=e.tgt;hit=g.fx(e.att,'hit',{}).sum;});const ts=g.shootTargets(u);let best=null,bd=1e9;const G=require('../engine/geom.js');for(const e of g.live(1-u.owner))if(ts.includes(e)){const d=G.unitGap(u,e);if(d<bd){bd=d;best=e;}}
  CP['COVERING FIRE'].run(g,0,ag,u);if(tgt&&tgt!==best)viol('COVERING-FIRE',`objetivo ${tgt.name} ≠ más cercano ${best&&best.name}`);if(tgt&&hit!==-1)viol('COVERING-FIRE',`−1 a impactar esperado, hay ${hit}`);}}
// D6 At the Double: sin tirada de run, +6" al Move
{const {g,A}=mk();g.round=2;g.turn=0;g.phase='movement';g.active=0;A.fx=[];A.ranTurn=undefined;A.noShootT=undefined;let runRolls=0;g.rollHooks=[(k,n)=>{if(k==='run')runRolls++;return null;},null];
 const c0=g.centroid(A);A._atd=true;const dest={x:c0.x+40*(A.owner?-1:1),y:c0.y};const mv=g.maxMove(A);g.doMove(A,'run',dest);const c1=g.centroid(A);const dd=Math.hypot(c1.x-c0.x,c1.y-c0.y);
 if(runRolls)viol('AT-THE-DOUBLE','sigue tirando el dado de run');if(dd>mv+6+0.5)viol('AT-THE-DOUBLE',`movió ${dd.toFixed(2)}" > Move ${mv}+6`);if(A._atd)viol('AT-THE-DOUBLE','efecto no consumido');}
// D7 Magical Intervention: −1 a lanzar/cantar
{let found=0,ok=0;for(const f of files.slice(0,43)){const {g}=(()=>{try{return mk(f);}catch(e){return {};}})();if(!g)break;const nn=require('path').basename(f).slice(0,2);
  g.regimentPick=[null,null];g.enhPick=[null,null];g.abilities=[[],[]];g.unitAbilities={};try{require('../engine/manual/'+nn+'.js')(g,0);}catch(e){continue;}
  const U=g.units.find(u=>u.owner===0&&(u.kw.includes('WIZARD')||u.kw.includes('PRIEST')));if(!U)continue;if(!CP['MAGICAL INTERVENTION'].elig(g,0,{}).length)continue;
  found++;let pen=null;g.on('castBonus',(gg,e)=>{pen=e.bonus.v;});g.on('chantBonus',(gg,e)=>{pen=e.bonus.v;});g.round=2;g.turn=0;g.phase='hero';g.active=1;CP['MAGICAL INTERVENTION'].run(g,0,g.agents[0],CP['MAGICAL INTERVENTION'].elig(g,0,{})[0]);
  if(pen!==null){ok++;if(pen>-1)viol('MAGICAL-INTERVENTION',`${nn}: sin −1 a la tirada (bonus ${pen})`);}}
 if(!found)viol('MAGICAL-INTERVENTION','ningún ejército con Wizard/Priest y conjuro utilizable: comando sin cubrir');console.log(`Magical Intervention: ${found} ejércitos con candidato, ${ok} con tirada observada.`);}
console.log(`Oráculo 14: ${games} partidas con CP activo, ${cmds} comandos usados.`);
console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
if(V.length){const by={};for(const v of V){const k=v.split(':')[0];(by[k]=by[k]||[]).push(v);}console.log('VIOLACIONES: '+V.length);for(const k in by){console.log(' '+k+' ×'+by[k].length);by[k].slice(0,3).forEach(x=>console.log('   '+x.slice(0,220)));}process.exitCode=1;}else console.log('Sin violaciones.');
