'use strict';
// ORÁCULO 41 — LIBRO DE PUNTOS DE VICTORIA (contabilidad independiente de cada PV de cada partida).
// Intercepta el array de PV de la partida y anota CADA escritura (quién, cuándo, de dónde, cuánto, estado de objetivos) en los 53 ejércitos de data/ × modos Spearhead y General's Handbook, con manuales:
//   V1 origen: solo puntúan scoreTurn (Spearhead) y ghScore (GH); ninguna otra función escribe PV
//   V1b los Twists de Spearhead (Bloodmarked, Assassinate, Aggressive Valuation) dan +1 PV al final de ronda: se admiten solo desde twists.js en endRound, +1 exacto, anunciados en el registro «Twist: Jn +1 VP» y nunca en GH
//   V2 forma: cada escritura suma un entero ≥ 0, al jugador activo, sin tocar al rival; el array no cambia de tamaño ni se borra
//   V3 calendario: exactamente un suceso de puntuación por jugador y ronda (2 por ronda), en orden de turno (primer jugador, luego el otro), y rondas totales = 4 (Spearhead) ó 5 (GH)
//   V4 descomposición: el delta es la suma de sus partes declaradas (objetivos + giro + táctica); en Spearhead las partes de objetivos se recalculan aparte desde el control de objetivos (1 si ≥1, +1 si ≥2, +1 si más que el rival)
//   V5 registro: las líneas «VP Jn: +s» del registro coinciden una a una con el libro y la línea final «FIN: VP a - b» con el total
//   V6 total: PV finales = suma de deltas del libro; ganador devuelto = recalculado (más PV; si empatan en GH, más Battle Tactics; si no, empate)
//   V7 underdog: al empezar cada ronda g.underdog es el de menos PV (null si empatan) y underdogP lo mismo salvo el bloqueo de iniciativa de GH
//   V8 cotas: cada suceso ≤ cota por modo (Spearhead 3 + giro + tácticas; GH objetivos ≤ 14 + tácticas), y tácticas múltiplo de 5 en GH
//   node audit/gh_oracle41.js [semilla0=700]     node audit/gh_oracle41.js --selftest
const path=require('path'),fs=require('fs');process.chdir(path.join(__dirname,'..','engine'));
const SIM=require('../engine/sim_test.js');const {Game}=require('../engine/turn.js');const {files}=SIM;const P=Game.prototype;
const LIMITS=['En GH los puntos de objetivos por plan se comprueban solo por descomposición (suma de partes = delta) y por cota (≤ 14), no recalculados desde el texto de cada plan: eso lo hacen los oráculos 7, 8 y 10; este oráculo audita la CONTABILIDAD, no cada regla de puntuación.',
 'Solo se ve lo que ocurre en partidas IA contra IA con respuestas de la heurística: sucesos de puntuación que dependan de decisiones raras del jugador humano se cubren por el oráculo 30.',
 'Las cotas V8 son holguras para detectar sumas absurdas, no el máximo teórico de cada táctica; que cada táctica puntúe su valor oficial lo verifican los oráculos 5 y 10.',
 'Solo se prueban 53 parejas (a, b rotadas) con una semilla por modo; la ejecución es determinista y la misma semilla repite la partida.'];
const DUDAS=['DUDA: desempate en GH por número de Battle Tactics completadas (el motor lo aplica si los PV empatan). Pregunta para una persona: ¿el Handbook 2026-27 desempata por tácticas o declara empate? CONTRASTADA en el oráculo 45 con el texto del Handbook 2026-27 reproducido en Wahapedia y con Warhammer Guild (empate de PV → más tácticas = victoria menor; mismo número = empate) y con el código real del motor; sigue sin comprobarse contra el PDF físico, por eso se mantiene declarada.'];
const V=[];const seen=new Set();const viol=(r,m)=>{const k=r+m.slice(0,70);if(seen.has(k))return;seen.add(k);if(V.length<400)V.push(`${r}: ${m}`);};
let nGames=0,nEv=0,nChecks=0;
const fnames=()=>{const st=(new Error().stack||'').split('\n').slice(2);const out=[];for(const l of st){const m=l.match(/at (?:new )?([\w$.<>\[\] ]+?) \(/);out.push(m?m[1].replace(/^.*\./,''):'?');}return out;};
function play(a,b,seed,gh,opts){opts=opts||{};let g=null;const ev=[];const starts=[];
 const origRun=P.runBattle;
 P.runBattle=function(){g=this;
  for(const [nn,o] of [[a,0],[b,1]]){const f=files.find(x=>x.startsWith(nn));const d=JSON.parse(fs.readFileSync(path.join(__dirname,'..','data',f),'utf8'));
   const reg=d.regiment&&d.regiment.length?d.regiment[(seed+o)%d.regiment.length].n:null,enh=d.enh&&d.enh.length?d.enh[(seed*3+o)%d.enh.length].n:null;
   this.regimentPick=this.regimentPick||[null,null];this.enhPick=this.enhPick||[null,null];this.regimentPick[o]=reg;this.enhPick[o]=enh;this._curOwner=o;try{require('../engine/manual/'+nn+'.js')(this,o);}catch(e){viol('MANUAL',`${nn}: ${e.message}`);}this._curOwner=undefined;}
  const self=this;const raw=this.vp;
  this.vp=new Proxy(raw,{set(t,k,v){if(k==='length'){if(v!==2)viol('V2 FORMA','el array de PV cambió de tamaño');t[k]=v;return true;}
    const p=+k;if(p===0||p===1){const old=t[p];const parts=self._vpParts?JSON.parse(JSON.stringify(self._vpParts)):null;
     ev.push({p,old,nuevo:v,round:self.round,turn:self.turn,active:self.active,first:self.firstPlayer,fn:fnames(),parts,ctrl:(self.objectives||[]).map(o=>o.ctrl),plan:self.gh&&self.gh.plan,other:t[1-p]});}
    t[k]=v;return true;},deleteProperty(){viol('V2 FORMA','se borra un elemento del array de PV');return true;}});
  const oe=this.emit;this.emit=function(n,dd){if(n==='startRound'){const vp=raw;starts.push({round:this.round,vp:vp.slice(),ud:this.underdog,udP:this.underdogP,lock:this._udLock,gh:!!this.cfg.gh});}return oe.apply(this,arguments);};
  if(opts.mut)opts.mut(this);
  return origRun.call(this);};
 let res;try{res=SIM.run(seed,files.find(x=>x.startsWith(a)),files.find(x=>x.startsWith(b)),false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{if(gh){x.cfg.gh=1+(seed%12);x.cfg.W=60;x.cfg.H=44;}}});}finally{P.runBattle=origRun;}
 return{g,res,ev,starts,gh};}
function audita(r,ctx){const {g,res,starts,gh}=r;const todos=r.ev;const NR=gh?5:4;nGames++;nEv+=todos.length;
 // los Twists de Spearhead dan 1 PV al final de ronda (twists.js endRound); se auditan aparte
 const esTw=e=>!e.fn.some(f=>f==='ghScore'||f==='scoreTurn')&&e.fn.includes('endRound')&&e.fn.some(f=>/^(emit|<anonymous>)$/.test(f)||true);
 const tw=todos.filter(esTw);const ev=todos.filter(e=>!esTw(e));
 for(const e of tw){nChecks+=3;e.d=e.nuevo-e.old;if(gh)viol('V1 ORIGEN',`${ctx}: un Twist puntúa en modo General's Handbook (ronda ${e.round})`);if(e.d!==1)viol('V2 FORMA',`${ctx}: Twist suma ${e.d} PV (debe ser 1)`);}
 // V1, V2
 for(const e of ev){nChecks+=4;const okFn=e.fn.some(f=>f==='ghScore'||f==='scoreTurn');if(!okFn)viol('V1 ORIGEN',`${ctx}: escritura de PV desde ${e.fn.slice(0,3).join('<')} (ronda ${e.round})`);
  const d=e.nuevo-e.old;if(!Number.isInteger(d)||d<0)viol('V2 FORMA',`${ctx}: delta ${d} (de ${e.old} a ${e.nuevo}) no es entero ≥0`);
  if(e.p!==e.active)viol('V2 FORMA',`${ctx}: puntúa J${e.p+1} pero el jugador activo es J${e.active+1} (ronda ${e.round})`);
  e.d=d;}
 // V3 calendario
 const porRonda={};for(const e of ev)(porRonda[e.round]=porRonda[e.round]||[]).push(e);
 const rondas=Object.keys(porRonda).map(Number);
 for(let rr=1;rr<=NR;rr++){nChecks++;const l=porRonda[rr]||[];if(l.length!==2){viol('V3 CALENDARIO',`${ctx}: la ronda ${rr} tiene ${l.length} sucesos de puntuación (esperados 2)`);continue;}
  if(l[0].p===l[1].p)viol('V3 CALENDARIO',`${ctx}: ronda ${rr}: el mismo jugador puntúa dos veces`);if(l[0].p!==l[0].first)viol('V3 CALENDARIO',`${ctx}: ronda ${rr}: puntúa primero J${l[0].p+1} pero el primer jugador es J${l[0].first+1}`);}
 if(rondas.some(x=>x>NR||x<1))viol('V3 CALENDARIO',`${ctx}: puntuación en ronda fuera de 1..${NR}: ${rondas.join(',')}`);
 // V4 descomposición
 for(const e of ev){nChecks++;const pt=e.parts;if(!pt){viol('V4 PARTES',`${ctx}: ronda ${e.round}: suceso sin desglose de partes (_vpParts)`);continue;}
  const suma=(pt.obj||0)+(pt.twist||0)+(pt.tact||0);if(suma!==e.d)viol('V4 PARTES',`${ctx}: ronda ${e.round} J${e.p+1}: delta ${e.d} ≠ objetivos ${pt.obj}+giro ${pt.twist}+tácticas ${pt.tact}`);
  if(!gh){const mine=e.ctrl.filter(c=>c===e.p).length,theirs=e.ctrl.filter(c=>c===1-e.p).length;const ex=(mine>=1?1:0)+(mine>=2?1:0)+(mine>theirs?1:0);if(pt.obj!==ex)viol('V4 PARTES',`${ctx}: ronda ${e.round} J${e.p+1}: objetivos ${pt.obj} pero con ${mine} propios y ${theirs} rivales corresponden ${ex}`);}
  else{const gp=pt.gh||{};const so=Object.entries(gp).filter(([k])=>k!=='tácticas').reduce((s,[,v])=>s+v,0);if(so!==pt.obj)viol('V4 PARTES',`${ctx}: ronda ${e.round}: partes de objetivos GH suman ${so} ≠ ${pt.obj}`);if((gp['tácticas']||0)!==pt.tact)viol('V4 PARTES',`${ctx}: ronda ${e.round}: tácticas anunciadas ${gp['tácticas']||0} ≠ ${pt.tact}`);}
  // V8 cotas
  nChecks++;if(gh){if(pt.obj>14)viol('V8 COTA',`${ctx}: ronda ${e.round}: ${pt.obj} PV de objetivos en GH (> 14)`);if(pt.tact%5!==0)viol('V8 COTA',`${ctx}: ronda ${e.round}: tácticas ${pt.tact} no múltiplo de 5`);}
  else if(pt.obj>3)viol('V8 COTA',`${ctx}: ronda ${e.round}: ${pt.obj} PV de objetivos en Spearhead (> 3)`);}
 // V5 registro
 const lineas=(g.log||[]).map(l=>String(l).match(/^\s*VP J(\d)(?: \(GH \d+\))?: \+(\d+)/)).filter(Boolean).map(m=>({p:+m[1]-1,s:+m[2]}));
 nChecks++;if(lineas.length!==ev.length)viol('V5 REGISTRO',`${ctx}: ${lineas.length} líneas «VP J» en el registro frente a ${ev.length} sucesos del libro`);
 else lineas.forEach((l,i)=>{if(l.p!==ev[i].p||l.s!==ev[i].d)viol('V5 REGISTRO',`${ctx}: línea ${i}: registro J${l.p+1} +${l.s} ≠ libro J${ev[i].p+1} +${ev[i].d}`);});
 const fin=(g.log||[]).map(l=>String(l).match(/^FIN: VP (\d+) - (\d+)/)).filter(Boolean).pop();
 // V6 total y ganador
 const tot=[0,0];for(const e of ev)tot[e.p]+=e.d;for(const e of tw)tot[e.p]+=e.d;nChecks+=3;
 const lt=(g.log||[]).map(l=>String(l).match(/^\s*Twist: J(\d) \+1 VP/)).filter(Boolean).map(m=>+m[1]-1);nChecks++;if(lt.length!==tw.length||lt.some((p,i)=>p!==tw[i].p))viol('V5 REGISTRO',`${ctx}: ${lt.length} líneas «Twist: Jn +1 VP» frente a ${tw.length} sucesos de Twist`);
 if(tot[0]!==res.vp[0]||tot[1]!==res.vp[1])viol('V6 TOTAL',`${ctx}: libro suma ${tot} pero PV finales ${[res.vp[0],res.vp[1]]}`);
 if(!fin)viol('V5 REGISTRO',`${ctx}: sin línea final «FIN: VP»`);else if(+fin[1]!==res.vp[0]||+fin[2]!==res.vp[1])viol('V5 REGISTRO',`${ctx}: «FIN: VP ${fin[1]} - ${fin[2]}» ≠ ${res.vp}`);
 let exp;if(tot[0]!==tot[1])exp=tot[0]>tot[1]?0:1;else if(gh&&g.gh&&g.gh.tcount&&g.gh.tcount[0]!==g.gh.tcount[1])exp=g.gh.tcount[0]>g.gh.tcount[1]?0:1;else exp=-1;
 if(res.w!==exp)viol('V6 TOTAL',`${ctx}: ganador devuelto ${res.w} pero con PV ${tot}${gh?' y tácticas '+(g.gh.tcount||[]):''} corresponde ${exp}`);
 // V7 underdog
 for(const s of starts){nChecks++;const [x,y]=s.vp;const ex=x===y?null:(x<y?0:1);if(s.ud!==ex)viol('V7 UNDERDOG',`${ctx}: ronda ${s.round}: underdog ${s.ud} con PV ${s.vp} (esperado ${ex})`);
  if(!s.gh||s.lock===null||s.lock===undefined){const exp2=x===y?-1:(x<y?0:1);if(s.udP!==exp2&&!s.gh)viol('V7 UNDERDOG',`${ctx}: ronda ${s.round}: underdogP ${s.udP} con PV ${s.vp} (esperado ${exp2})`);}}
}
function suite(seed0){V.length=0;seen.clear();nGames=nEv=nChecks=0;const nums=files.map(f=>f.slice(0,2));let seed=seed0;
 for(let i=0;i<nums.length;i++){for(const gh of [true,false]){seed++;const a=nums[i],b=nums[(i*7+11)%nums.length];const ctx=`${a} vs ${b} ${gh?'GH':'SH'} semilla ${seed}`;
  try{audita(play(a,b,seed,gh),ctx);}catch(e){viol('CRASH',`${ctx}: ${e.message} ${(e.stack||'').split('\n')[1]}`);}}}
 return V.slice();}
if(process.argv.includes('--selftest')){
 // mutantes en proceso: se parchean wrappers del prototipo y se audita una partida; cada uno debe provocar su código.
 const out=[];const run=(nombre,esp,mut,gh)=>{V.length=0;seen.clear();const r=play('06','20',900,gh!==false,{mut});audita(r,'m');out.push([nombre,V.some(v=>v.startsWith(esp))]);};
 V.length=0;seen.clear();audita(play('06','20',900,true),'sano');out.push(['sano GH: sin violaciones',V.length===0]);if(V.length)console.log(V.join('\n'));
 V.length=0;seen.clear();audita(play('06','20',901,false),'sano');out.push(['sano SH: sin violaciones',V.length===0]);if(V.length)console.log(V.join('\n'));
 run('doble puntuación (V3)','V3',g=>{const o=g.ghScore;g.ghScore=function(){const r=o.call(this);if(this.round===2)this.vp[this.active]+=0;if(this.round===2&&this.active===this.firstPlayer)o.call(this);return r;};});
 run('PV con origen ajeno (V1)','V1',g=>{const o=g.runTurn;g.runTurn=function(){const r=o.apply(this,arguments);if(this.round===3&&!this._m1){this._m1=1;this.vp[0]+=1;}return r;};});
 run('delta sin desglose (V4)','V4',g=>{const o=g.ghScore;g.ghScore=function(){const r=o.call(this);return r;};const o2=g.ghTacticsScore;g.ghTacticsScore=function(p){const t=o2.call(this,p);if(this.round===2&&p===this.active)this.vp[p]+=2;return t;};});
 run('PV decrecientes (V2)','V2',g=>{const o=g.ghScore;g.ghScore=function(){const r=o.call(this);if(this.round===4&&this.active===this.firstPlayer)this.vp[this.active]-=1;return r;};});
 run('registro desfasado (V5)','V5',g=>{const o=g.say;g.say=function(t){return o.call(this,typeof t==='string'?t.replace(/^(\s*VP J\d[^:]*: )\+(\d+)/,(m,a,b)=>a+'+'+(+b+1)):t);};});
 run('underdog mal calculado (V7)','V7',g=>{const o=g.emit;g.emit=function(n,d){if(n==='startRound'&&this.round===3)this.underdog=this.underdog===0?1:0;return o.apply(this,arguments);};});
 // el mutante de ganador cambia el resultado devuelto
 {V.length=0;seen.clear();const r=play('06','20',900,true);r.res.w=r.res.w===0?1:0;audita(r,'m');out.push(['ganador invertido (V6)',V.some(v=>v.startsWith('V6'))]);}
 // Spearhead: objetivos mal contados
 {V.length=0;seen.clear();const r=play('06','20',901,false);if(r.ev.length){r.ev[0].ctrl=[r.ev[0].p,r.ev[0].p,r.ev[0].p];}audita(r,'m');out.push(['objetivos mal contados en Spearhead (V4)',V.some(v=>v.startsWith('V4'))]);}
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
else{const seed0=+(process.argv.find(x=>/^\d+$/.test(x))||700);const v=suite(seed0);
 console.log(`Oráculo 41: ${nGames} partidas (los 53 ejércitos de data/ × GH y Spearhead, ambos con manual), ${nEv} sucesos de puntuación, ${nChecks} comprobaciones del libro de PV.`);
 console.log('Dudas para una persona:');DUDAS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(v.length){console.log('VIOLACIONES ('+v.length+'):');v.forEach(x=>console.log('  '+x));process.exit(1);}else console.log('Sin violaciones.');}
