'use strict';
// ORÁCULO 46 — BATTLE TACTICS de General's Handbook 2026-27: reglas generales, erratas y FAQ oficiales, con un cálculo independiente de las condiciones.
// Fuentes: Wahapedia (texto del Handbook), Rules Updates oct./nov./ago. 2026 de Warhammer Community (FAQ y erratas), Warhammer Guild (Scorched Earth), transcripción de las cartas en mesa_poro/reglas_GH2026-27/battle_tactics_GH2026-27.md.
// Cada vez que el motor puntúa tácticas (al final del turno de un jugador) el oráculo, ANTES, calcula sin usar checks() qué tácticas deberían completarse y compara con lo que hace el motor:
//   B1 orden Affray→Strike→Domination en cada carta; máximo 1 táctica por carta y 2 por turno; cada una vale exactamente 5 PV; el contador g.gh.tcount coincide
//   B2 «si cumples las condiciones, debes completarla»: lo calculado de forma independiente se completa (4A, 4B, 4C, 2C, 3C, 5B, 6B) y nada se completa sin cumplirse (en las tácticas calculadas)
//   B3 quien toma la iniciativa no completa tácticas ese turno
//   B4 erratas/FAQ: Ambuscade solo cuenta objetivos y terreno NO FACTION y a >6" de todo el territorio propio por TODOS los modelos; Command from the Front no cuenta HÉROES en reserva
//   B5 cada jugador tiene 2 cartas distintas, de las 6 del Handbook, reveladas
//   B6 carta de Scorched Earth (7ª, dic. 2026): se declara como hueco (ver LIMITS/DUDAS): el motor no la ofrece
//   node audit/gh_oracle46.js [partidas=40]   |   --selftest
const path=require('path'),fs=require('fs');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const {Game}=require('../engine/turn.js');const P=Game.prototype;const G=require('../engine/geom.js');const {files}=S;
const T=require('../engine/gh_tactics.js');
const DUDAS=['Scorched Earth (7ª carta, Warhammer Community, 10-dic-2026, descarga gratuita; habilidad «Set Ablaze» al final del turno y tácticas Smoulder, Ignite, Incinerate): el motor NO la tiene. Con solo una descripción de segunda mano (Warhammer Guild: 3 unidades que no usaron habilidades de ataque ponen «ablaze» un terreno u objetivo que disputan, como máximo una desplegada ese turno; Smoulder = 3 distintos, ≥2 fuera de tu territorio; Ignite = controlas todos los Places of Power y usaste Activate Place of Power este turno; Incinerate = todos los terrenos no FACTION y objetivos fuera de tu territorio) no se puede implementar exacto: no define qué efecto tiene «ablaze» ni si es válida en juego igualado. Pregunta para una persona: pasar el PDF/imagen de la carta Scorched Earth y confirmar si se usa en juego igualado.'];
const LIMITS=['Las condiciones de las tácticas 1A-1C (hideout), 2A, 2B, 3A, 3B, 5A, 5C y 6A (rescate) no se recalculan de forma independiente: exigen geometría de esquinas, cuadrantes, emparejamientos y el seguimiento de ataques; solo se comprueban las reglas generales B1, B3 y B5 sobre ellas y la cobertura se mide.','La geometría de objetivos (contacto de un modelo con un objetivo, G.objGapM) y los territorios (g.cfg.territory) se reutilizan del motor: están auditados por separado en los oráculos 2, 4, 8, 9 y 13, no aquí.','El texto de las tácticas es una transcripción por OCR de las cartas del mod (fuente 1) contrastada con descripciones de Wahapedia, Warhammer Community (erratas y FAQ) y reseñas; no se tuvo el PDF físico del Handbook.','Para ejercitar Strike y Domination (casi nunca se alcanzan jugando) el oráculo adelanta artificialmente 0, 1 o 2 tácticas en cada carta al inicio de la partida (contador coherente): comprueba las condiciones y las reglas generales, no el ritmo natural de la partida.','Sin agentes de IA el motor elige siempre las dos primeras cartas (agente de prueba); la IA real con sus pesos elige variado (24 partidas medidas: 2+4 en 22 de 48 elecciones y las 6 cartas representadas), pero este oráculo FUERZA las 15 parejas con cfg.tacForce para cubrir todas las condiciones. La elección de carta por autoaprendizaje se audita en el oráculo 37.','La IA decide poco sobre las tácticas: las condiciones que no se cumplen en las partidas observadas solo se ejercitan por la cobertura medida (se informa al final).'];
const V=[];const viol=(r,m)=>{if(V.length<120&&!V.includes(r+': '+m))V.push(r+': '+m);};
const CARD_N=['1','2','3','4','5','6'];
function independiente(g,p){// devuelve {id:boolean} de las tácticas recalculadas sin checks()
 const o=1-p,mine=g.live(p),foes=g.live(o),O=g.objectives,bt=g.gh;const out={};
 const contests=(u,x)=>u.models.some(m=>G.objGapM(x,m)<=0);
 const terr=q=>g.cfg.territory(q);
 out['4A']=O.some(x=>x.ctrl===p&&foes.some(u=>contests(u,x)));
 out['4B']=bt.killed[p]>bt.killed[o];
 const enemyT=O.filter(x=>terr(o)({x:x.x,y:x.y}));out['4C']=enemyT.length>0&&enemyT.every(x=>x.ctrl===p);
 const cx=g.W/2,cy=g.H/2;out['2C']=mine.filter(u=>Math.min(...u.models.map(m=>Math.hypot(m.x-cx,m.y-cy)-m.r))<=3+1e-9&&!g.inCombat(u)).length>=3;
 const inT=(u,q)=>u.models.some(m=>terr(q)({x:m.x,y:m.y})||g.cfg.distTo(q)({x:m.x,y:m.y})<=m.r);
 const whollyT=(u,q)=>u.models.every(m=>{if(!terr(q)({x:m.x,y:m.y}))return false;for(let k=0;k<8;k++){const a=k*Math.PI/4;if(!terr(q)({x:m.x+Math.cos(a)*m.r,y:m.y+Math.sin(a)*m.r}))return false;}return true;});
 out['3C']=mine.filter(u=>inT(u,o)).length>foes.filter(u=>inT(u,o)).length&&mine.some(u=>u.kw.includes('HERO')&&whollyT(u,o));
 const f=bt.fugitive&&bt.fugitive[o];const fu=f&&!f.destroyed&&!f.reserve&&f.models.length?f:null;
 const gap=(a,b)=>G.unitGap(a,b);// peanas con polígono: la distancia entre unidades se reutiliza del motor (auditada en el oráculo 4)
 out['5B']=!fu||mine.filter(u=>!g.inCombat(u)&&gap(u,fu)<=12+1e-9).length>=3;
 const H=mine.filter(u=>u.kw.includes('HERO'));
 out['6B']=H.length>=2&&H.every(h=>foes.some(e=>gap(h,e)<=9+1e-9&&g.visible(h,e,true)))&&bt.heroLost[p]===0;
 return out;}
const PARES=[];for(let a=1;a<=6;a++)for(let b=a+1;b<=6;b++)PARES.push([String(a),String(b)]);let NOFORCE=false;let FORZAR=true;// se fuerzan las 15 parejas de cartas: la IA elige siempre las dos primeras (límite 5)
const TODAS=['1A','1B','1C','2A','2B','2C','3A','3B','3C','4A','4B','4C','5A','5B','5C','6A','6B','6C'];
function partidas(N,mut){const cob={};const comp={};let turnos=0,seized=0,puntuadas=0,conocidas=0;const nums=files;let n=0;
 for(let i=0;n<N;i++){const a=nums[(i*3)%nums.length],b=nums[(i*7+11)%nums.length];
  const orig=P.ghTacticsScore;let gref=null;const own=[0,0];
  P.ghTacticsScore=function(p){const g=this;const bt=g.gh;if(!bt.tac){return orig.call(this,p);}turnos++;
   if(FORZAR&&!g['_av'+p]){g['_av'+p]=1;const k=Math.floor((g._nAv||0)/15)%3;for(const c of bt.tac[p]){if(k){bt.tdone[p][c]=k;bt.tcount[p]+=k;}}}// ejercita Strike y Domination adelantando la carta (tcount coherente)
   const antes=[bt.tdone[p],bt.tcount[p]];const done0={};for(const c of bt.tac[p])done0[c]=bt.tdone[p][c]||0;
   // B5
   if(bt.tac[p].length!==2||bt.tac[p][0]===bt.tac[p][1]||!bt.tac[p].every(c=>CARD_N.includes(String(c))))viol('B5',`J${p+1} tiene cartas ${JSON.stringify(bt.tac[p])}`);
   let exp=null;if(g._seized!==p){try{exp=independiente(g,p);}catch(e){viol('CRASH','independiente: '+e.message);}}else seized++;
   const vp=orig.call(this,p);
   let hechas=0;for(const c of bt.tac[p]){const d=(bt.tdone[p][c]||0)-done0[c];if(d<0||d>1)viol('B1',`J${p+1} carta ${c}: ${d} tácticas en un turno`);hechas+=Math.max(d,0);
     const id=c+'ABC'[done0[c]];if(done0[c]<3){cob[id]=(cob[id]||0)+1;if(d===1)comp[id]=(comp[id]||0)+1;
      if(exp&&id in exp){conocidas++;let got=d===1;if(mut)got=mut(id,got,exp[id]);if(got!==exp[id])viol('B2',`J${p+1} ${id} (${g.gh.names?'':''}ronda ${g.round}): motor ${got?'completa':'no completa'}, independiente ${exp[id]}`);}}}
   if(g._seized===p&&(hechas||vp))viol('B3',`J${p+1} tomó la iniciativa y puntuó ${hechas} tácticas / ${vp} PV`);
   if(hechas>2)viol('B1',`J${p+1} completó ${hechas} tácticas en un turno`);
   if(vp!==5*hechas)viol('B1',`J${p+1}: ${hechas} tácticas pero ${vp} PV (deben ser 5 cada una)`);
   for(const c of bt.tac[p])if((bt.tdone[p][c]||0)>3)viol('B1','más de 3 tácticas en la carta '+c);
   if(bt.tcount[p]!==bt.tac[p].reduce((s,c)=>s+(bt.tdone[p][c]||0),0))viol('B1',`tcount ${bt.tcount[p]} ≠ suma por carta`);
   puntuadas+=hechas;return vp;};
  try{for(const gh of [true]){if(n>=N)break;const seed=9000+n;S.run(seed,a,b,false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{gref=x;x._nAv=n;x.cfg.gh=1+(seed%12);x.cfg.W=60;x.cfg.H=44;if(!NOFORCE)x.cfg.tacForce=PARES[n%PARES.length];}});n++;}}
  catch(e){viol('CRASH',a+' vs '+b+': '+e.message);n++;}finally{P.ghTacticsScore=orig;}}
 return{cob,comp,turnos,seized,puntuadas,conocidas};}
// B4: comprobaciones dirigidas de erratas/FAQ contra el código real
function b4(src){src=src||fs.readFileSync(path.join(__dirname,'..','engine/gh_tactics.js'),'utf8');const r=[];
 r.push(['Ambuscade usa solo terreno NO FACTION (errata)',/const terr=g\.terrain\.filter\(t=>!t\.faction\)/.test(src)&&/C\['3A'\]=\(\)=>\{const things=\[\.\.\.objs\.filter\(ctl\)\.map\(x=>\(\{o:x\}\)\),\.\.\.terr\.filter\(tctl\)/.test(src)]);
 r.push(['Ambuscade: TODOS los modelos a más de 6" del territorio propio (FAQ)',/q=u=>!setup\(u\)&&u\.models\.every\(m=>g\.cfg\.distTo\(p\)\(\{x:m\.x,y:m\.y\}\)-m\.r>6\+1e-9\)/.test(src)]);
 r.push(['Command from the Front: solo HÉROES en el campo (FAQ reserva)',/C\['6B'\]=\(\)=>\{const H=mine\.filter\(u=>u\.kw\.includes\('HERO'\)\)/.test(src)&&/mine=g\.live\(p\)/.test(src)]);
 r.push(['las unidades en reserva no están en live()',/live\(p\)\{return this\.units\.filter\(u=>!u\.destroyed&&!u\.reserve/.test(fs.readFileSync(path.join(__dirname,'..','engine/game.js'),'utf8'))]);
 return r;}
function selftest(){const out=[];
 {V.length=0;const r=partidas(4);out.push(['sano: sin violaciones en 4 partidas',V.length===0]);if(V.length)console.log(V.slice(0,4).join('\n'));V.length=0;}
 for(const [t,ok] of b4())out.push(['B4 '+t,ok]);
 {const src=fs.readFileSync(path.join(__dirname,'..','engine/gh_tactics.js'),'utf8');
  out.push(['B4 detecta Ambuscade con terreno FACTION',!b4(src.replace("const terr=g.terrain.filter(t=>!t.faction)","const terr=g.terrain.filter(t=>true)")).every(x=>x[1])]);
  out.push(['B4 detecta Ambuscade con solo un modelo fuera de 6"',!b4(src.replace("u.models.every(m=>g.cfg.distTo(p)({x:m.x,y:m.y})-m.r>6+1e-9)","u.models.some(m=>g.cfg.distTo(p)({x:m.x,y:m.y})-m.r>6+1e-9)")).every(x=>x[1])]);}
 {V.length=0;partidas(6,(id,got,e)=>!got);out.push(['B2 detecta tácticas invertidas (completa lo que no se cumple)',V.some(v=>v.startsWith('B2'))]);V.length=0;}
 {V.length=0;const o=P.ghTacticsScore;P.ghTacticsScore=function(p){const v=o.call(this,p);return v+1;};try{partidas(2);}finally{P.ghTacticsScore=o;}out.push(['B1 detecta PV de más por táctica',V.some(v=>v.startsWith('B1')||v.startsWith('B3')||v.startsWith('B2')||v.startsWith('B1'))]);V.length=0;}
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||60);const t0=Date.now();
 for(const [t,ok] of b4())if(!ok)viol('B4',t);
 viol&&0;const r=partidas(N);
 console.log(`Oráculo 46: ${N} partidas GH IA contra IA, ${r.turnos} puntuaciones de tácticas, ${r.puntuadas} tácticas completadas, ${r.seized} turnos con iniciativa tomada, ${r.conocidas} comprobaciones independientes de condiciones; ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('Cobertura (veces evaluada / completada): '+TODAS.map(id=>`${id} ${r.cob[id]||0}/${r.comp[id]||0}`).join(', '));
 const sin=TODAS.filter(id=>!r.comp[id]);if(sin.length)console.log('Nunca completadas en estas partidas (solo ejercitadas por cobertura): '+sin.join(', '));
 console.log('Dudas para una persona:');DUDAS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
