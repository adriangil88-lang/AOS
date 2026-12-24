'use strict';
// ORÁCULO 37 — LA IA DECIDE POR AUTOAPRENDIZAJE Y LOS 3 NIVELES SON REALES (norma del usuario: «las decisiones opcionales de la IA deben salir del
// autoaprendizaje: elecciones, movimiento, ataque, retiradas, defensa/ataque de objetivos, posicionarse, sacrificar unidades, forzar decisiones del rival»).
// Independiente de las reglas: mide la IA como caja negra en partidas reales.
//   A1 cobertura dinámica: cada método de decisión del agente que se llama en partidas reales debe pasar por Brain.select (el aprendizaje); un método que se llama y nunca consulta al cerebro es una decisión fija;
//   A2 opciones de retirada: cuando la IA está en combate, la decisión de movimiento ofrece ≥3 opciones (mantener + ≥2 destinos de retirada distintos), es decir, el destino de la retirada también se aprende;
//   A3 los métodos que el motor llama sobre el agente existen todos (si falta uno, el motor aplica un valor por defecto sin preguntar a la IA);
//   A6 el jugador humano define todos los métodos de decisión que el motor llama (si no, el humano nunca puede decidir y se aplica un valor por defecto);
//   A4 niveles: parámetros T/eps monótonos y archivos de pesos existentes y no vacíos;
//   A5 fuerza: difícil > fácil y medio > fácil por partidas con cambio de asiento; difícil no es peor que medio; un cerebro con los pesos invertidos pierde (el cerebro realmente manda).
//   node audit/gh_oracle37.js [factor=1]     node audit/gh_oracle37.js --selftest
const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');const S=require(ROOT+'/engine/sim_test.js');const AI=require(ROOT+'/engine/ai.js');
const V=[];const viol=(r,m)=>{if(V.length<100)V.push(`${r}: ${m}`);};
const LIMITS=[
 'Los niveles se definen solo por temperatura y desviación aleatoria sobre la MISMA política aprendida (src:hard). La diferencia de fuerza entre difícil y medio es pequeña (≈52 % en 96 partidas, no significativa): se exige solo que difícil no sea peor que medio. Pregunta para una persona: ¿quieres un nivel medio claramente más flojo (más temperatura/desviación) o reentrenar los niveles?',
 'La fuerza se mide con 6 parejas de ejércitos, 24-48 partidas por enfrentamiento, en modo GH: el margen estadístico es amplio (±10 puntos); un resultado cercano al umbral puede cambiar con otra muestra.',
 'La cobertura (A1) solo ve los métodos del agente que las partidas llegan a llamar; los métodos no llamados se listan como «no ejercitados». No puede saber si el motor toma por su cuenta una decisión opcional sin llamar nunca al agente (p. ej. elegir en una habilidad sin pasar por pickTarget/choose/decide).',
 'Que una decisión pase por Brain.select no prueba que sea una buena decisión, solo que sale del aprendizaje y que su peso influye (A5 mide el efecto global, no decisión por decisión).',
 'Las decisiones se miden contra la política vigente en el repositorio (ai_weights_gh_hard.json); no se vuelve a entrenar.'];
const DECISION_ALLOW={}; // métodos que se permiten sin Brain.select, con justificación (vacío a propósito)
const mkAgent=(level,seed,me,inv,opt)=>{const b=AI.loadBrain(level,true);if(inv)for(const k of Object.keys(b.w))b.w[k]=b.w[k].map(x=>-x);let q=seed;b.rng=()=>{q=(q*16807)%2147483647;return q/2147483647;};b.eps=AI.LEVELS[level].eps;b.T=AI.LEVELS[level].T;const a=AI.makeAgent(b,null,me);a._b=b;return a;};
const PAIRS=[['13','31'],['06','20'],['15','19'],['51','03'],['04','05'],['10','22']];
const fnum=n=>S.files.find(x=>x.startsWith(n+'_'));
const runGame=(seed,pair,ags,gh=1)=>S.run(seed,fnum(pair[0]),fnum(pair[1]),false,{agents:ags,deploy:true,onGame:g=>{if(gh){g.cfg.gh=1;g.cfg.W=60;g.cfg.H=44;}}});
// A1/A2: instrumentar select y los métodos
function cobertura(nGames){const cnt={};let cur=null;const sel0=AI.Brain.prototype.select;const opc={};
 AI.Brain.prototype.select=function(p,name,opts,rng){if(cur){cur.sel++;if(/^moveC/.test(name)){opc.moveC=opc.moveC||new Set();opc.moveC.add(opts.length);}}return sel0.apply(this,arguments);};
 try{for(let i=0;i<nGames;i++){const pair=PAIRS[i%PAIRS.length];const ags=[0,1].map(me=>{const a=mkAgent('medium',500+i*3+me,me);for(const k of Object.keys(a)){if(typeof a[k]!=='function'||k==='_b')continue;const f=a[k];a[k]=function(){const c=cnt[k]||(cnt[k]={calls:0,withSel:0});const prev=cur;const rec={sel:0};cur=rec;c.calls++;try{return f.apply(this,arguments);}finally{if(rec.sel>0)c.withSel++;cur=prev;if(prev)prev.sel+=rec.sel;}};}return a;});
  try{runGame(900+i,pair,ags,i%3===2?0:1);}catch(e){viol('A1','la partida de cobertura falló: '+String(e).slice(0,100));}}}finally{AI.Brain.prototype.select=sel0;}
 return {cnt,opc};}
function evaluaCobertura(r,proto){const sinUsar=[];for(const m of proto){const c=r.cnt[m];if(!c||c.calls===0){sinUsar.push(m);continue;}if(c.withSel===0&&!DECISION_ALLOW[m])viol('A1',`el método ${m} se llamó ${c.calls} veces y NUNCA consultó al cerebro (decisión fija, sin autoaprendizaje)`);}
 const mc=r.opc.moveC;if(!mc)viol('A2','no se observó ninguna decisión de movimiento en combate (moveC)');else if(Math.max(...mc)<3)viol('A2',`la decisión de movimiento en combate ofrece como máximo ${Math.max(...mc)} opciones: el destino de la retirada no se aprende (solo «mantener» o «retirarse en la dirección fija»)`);
 return sinUsar;}
// A3: métodos que el motor llama sobre el agente
function metodosMotor(){const names=new Set();const rx=/(?:agents\[[^\]]*\]|\bag\b|\bagent\b|\bhum\b)(?:\s*&&\s*[\w.\[\]]+)?\s*\??\.\s*([a-zA-Z_]\w*)\s*\(/g;
 for(const f of fs.readdirSync(ROOT+'/engine').filter(x=>x.endsWith('.js')&&!/^(ai|human|sim_test|gh_test|test_manual)/.test(x))){const s=fs.readFileSync(ROOT+'/engine/'+f,'utf8');let m;while((m=rx.exec(s)))names.add(m[1]);}
 for(const f of fs.readdirSync(ROOT+'/engine/manual')){const s=fs.readFileSync(ROOT+'/engine/manual/'+f,'utf8');let m;while((m=rx.exec(s)))names.add(m[1]);}
 return [...names];}
const SOLO_HUMANO={hopPoint:'el humano elige el punto del Blot Toad; la IA usa pickPoint (aprendido)'};
const SOLO_IA={pickPoint:'candidatos de colocación: el humano elige libremente con hopPoint',relicPoint:'el humano coloca la reliquia con su propio popup (tap)',scorePoint:'obsoleto'};
function evaluaA3(llamados,proto,hum){const ign=new Set(['notify','human','call','apply','bind']);for(const n of llamados){if(ign.has(n))continue;if(!proto.includes(n)&&!SOLO_HUMANO[n])viol('A3',`el motor llama a agente.${n}() y la IA no lo define: se usa un valor por defecto sin preguntar al aprendizaje`);
  if(hum&&!hum.includes(n)&&!SOLO_IA[n])viol('A6',`el motor llama a agente.${n}() y el jugador humano no lo define: el humano no puede decidir (se aplica un valor por defecto)`);}}
function humanoMetodos(){const s=fs.readFileSync(ROOT+'/engine/human.js','utf8');const i=s.indexOf('const H={human:true');const j=s.indexOf('return H;}');const body=s.slice(i,j);const out=new Set();let m;const rx=/^\s{1,3}([a-zA-Z_]\w*)\(/gm;while((m=rx.exec(body)))out.add(m[1]);return [...out];}
// A4
function a4(){const L=AI.LEVELS;if(!(L.easy.T>L.medium.T&&L.medium.T>L.hard.T))viol('A4','la temperatura no es estrictamente decreciente fácil>medio>difícil');if(!(L.easy.eps>L.medium.eps&&L.medium.eps>=L.hard.eps))viol('A4','la desviación aleatoria eps no es decreciente fácil>medio≥difícil');
 for(const n of ['hard','medium','easy']){const b=AI.loadBrain(n,true);const k=Object.keys(b.w||{});if(k.length<20)viol('A4',`el cerebro ${n} tiene solo ${k.length} decisiones aprendidas`);if(!k.some(x=>b.w[x].some((v,j)=>j<10&&Math.abs(v)>1e-6)))viol('A4',`el cerebro ${n} no tiene pesos aprendidos distintos de cero`);}}
// A5
function partidas(L1,L2,N,inv1){let s=0,n=0;for(let i=0;i<N;i++){const pair=PAIRS[i%PAIRS.length];const seat=i%2;const seed=100+i;const ags=[null,null];ags[seat]=mkAgent(L1,seed*7+1,seat,inv1);ags[1-seat]=mkAgent(L2,seed*13+5,1-seat,false);
  try{const r=runGame(seed,pair,ags);s+=(r.w===seat?1:r.w===1-seat?0:0.5);n++;}catch(e){viol('A5','partida fallida: '+String(e).slice(0,100));}}return {s,n};}
function evaluaFuerza(R){const f=x=>x.n?x.s/x.n:0;
 if(f(R.he)<0.6)viol('A5',`difícil gana solo ${(100*f(R.he)).toFixed(0)} % a fácil (${R.he.s}/${R.he.n}); se exige ≥60 %`);
 if(f(R.me)<0.55)viol('A5',`medio gana solo ${(100*f(R.me)).toFixed(0)} % a fácil (${R.me.s}/${R.me.n}); se exige ≥55 %`);
 if(f(R.hm)<0.45)viol('A5',`difícil gana solo ${(100*f(R.hm)).toFixed(0)} % a medio (${R.hm.s}/${R.hm.n}): el nivel difícil es peor que el medio`);
 if(f(R.inv)>0.4)viol('A5',`un cerebro con los pesos invertidos puntúa ${(100*f(R.inv)).toFixed(0)} % contra el difícil (${R.inv.s}/${R.inv.n}): el cerebro no manda en la partida`);}
function selftest(){const out=[];let ok=true;const T=(n,c)=>{out.push([n,c]);};
 const proto=['moveOrder','shootTarget','retreatX'];
 V.length=0;evaluaCobertura({cnt:{moveOrder:{calls:9,withSel:9},shootTarget:{calls:5,withSel:5},retreatX:{calls:4,withSel:0}},opc:{moveC:new Set([4])}},proto);T('método sin cerebro detectado (A1)',V.some(v=>/A1.*retreatX/.test(v)));
 V.length=0;evaluaCobertura({cnt:{moveOrder:{calls:9,withSel:9},shootTarget:{calls:5,withSel:5},retreatX:{calls:4,withSel:4}},opc:{moveC:new Set([4])}},proto);T('cobertura sana sin violaciones',V.length===0);
 V.length=0;evaluaCobertura({cnt:{moveOrder:{calls:9,withSel:9},shootTarget:{calls:5,withSel:5},retreatX:{calls:4,withSel:4}},opc:{moveC:new Set([2])}},proto);T('retirada sin destinos aprendidos detectada (A2)',V.some(v=>/A2/.test(v)));
 V.length=0;evaluaA3(['moveOrder','nuevoMetodo'],proto,['moveOrder']);T('método del motor sin definir detectado (A3)',V.some(v=>/A3.*nuevoMetodo/.test(v)));
 V.length=0;evaluaA3(['moveOrder'],proto,[]);T('método sin versión humana detectado (A6)',V.some(v=>/A6.*moveOrder/.test(v)));
 V.length=0;evaluaA3(['moveOrder','hopPoint'],proto,['moveOrder','hopPoint']);T('A3/A6 sano (solo-humano permitido)',V.length===0);
 V.length=0;{const h=humanoMetodos();T('humanoMetodos lee chooseProfile y useDestiny',h.includes('chooseProfile')&&h.includes('useDestiny')&&h.includes('moveOrder'));}
 V.length=0;evaluaFuerza({he:{s:19,n:24},me:{s:15,n:24},hm:{s:25,n:48},inv:{s:6,n:24}});T('fuerza sana sin violaciones',V.length===0);
 V.length=0;evaluaFuerza({he:{s:12,n:24},me:{s:15,n:24},hm:{s:25,n:48},inv:{s:6,n:24}});T('difícil≈fácil detectado',V.some(v=>/gana solo.*fácil/.test(v)));
 V.length=0;evaluaFuerza({he:{s:19,n:24},me:{s:15,n:24},hm:{s:15,n:48},inv:{s:6,n:24}});T('difícil peor que medio detectado',V.some(v=>/peor que el medio/.test(v)));
 V.length=0;evaluaFuerza({he:{s:19,n:24},me:{s:15,n:24},hm:{s:25,n:48},inv:{s:14,n:24}});T('cerebro que no manda detectado',V.some(v=>/no manda/.test(v)));
 // mutante real: un agente cuyo método de disparo ignora al cerebro se detecta en la cobertura dinámica
 V.length=0;{const sel0=AI.Brain.prototype.select;const orig=AI.makeAgent;AI.makeAgent=function(){const a=orig.apply(this,arguments);const f=a.fightTarget;a.fightTarget=function(g,u,ts){return ts[0];};return a;};try{const r=cobertura(3);evaluaCobertura(r,['fightTarget']);}finally{AI.makeAgent=orig;}T('mutante: fightTarget sin cerebro detectado en partidas reales',V.some(v=>/A1.*fightTarget/.test(v)));}
 V.length=0;
 for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const F=+process.argv.find(x=>/^[\d.]+$/.test(x)&&x!==process.argv[1])||1;
 const A=AI.makeAgent(mkAgent('medium',1,0)._b,null,0);const proto=Object.keys(A).filter(k=>typeof A[k]==='function');
 const r=cobertura(Math.round(12*F));const sinUsar=evaluaCobertura(r,proto);evaluaA3(metodosMotor(),proto,humanoMetodos());a4();
 const R={he:partidas('hard','easy',Math.round(24*F)),me:partidas('medium','easy',Math.round(24*F)),hm:partidas('hard','medium',Math.round(48*F)),inv:partidas('hard','hard',Math.round(24*F),true)};evaluaFuerza(R);
 console.log('Oráculo 37: IA por autoaprendizaje (A1 cobertura de decisiones, A2 destino de retirada, A3 métodos del motor, A4 niveles, A5 fuerza)');
 console.log('Cobertura por método:');for(const m of proto){const c=r.cnt[m];console.log(`  ${m}: ${c?c.calls+' llamadas, '+c.withSel+' con cerebro':'no ejercitado'}`);}
 if(sinUsar.length)console.log('No ejercitados en estas partidas: '+sinUsar.join(', '));
 const f=x=>`${x.s}/${x.n} (${(100*x.s/x.n).toFixed(0)} %)`;console.log(`Fuerza: difícil vs fácil ${f(R.he)}; medio vs fácil ${f(R.me)}; difícil vs medio ${f(R.hm)}; difícil con pesos invertidos vs difícil ${f(R.inv)}`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(` ${i+1}. ${l}`));
 if(V.length){console.log(`VIOLACIONES (${V.length}):`);V.forEach(v=>console.log('  '+v));process.exit(1);}console.log('Sin violaciones.');}
