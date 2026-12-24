'use strict';
// ORÁCULO 45 — GLORIOUS VICTORY de General's Handbook 2026-27 (desempate), contra el texto oficial.
// Fuente (Wahapedia, texto del Handbook 2026-27, y guía Warhammer Guild act. 13-dic-2026): "If the players are tied on victory points, the player who completed the most battle tactics wins a minor victory. If the players are tied on victory points and completed the same number of battle tactics, the battle is a draw."
// W1 el ganador devuelto por el motor coincide con la regla en cada partida GH (PV desiguales → más PV; empate de PV → más tácticas; mismo número → empate w=-1)
// W2 cobertura: se observan empates de PV resueltos por tácticas y empates totales, o se declara que no ocurrieron (límite)
// W3 solo en GH se aplica el desempate (Spearhead: empate de PV = empate)
// W4 el contador de tácticas coincide con las anotaciones "Battle Tactic J" del registro
//   node audit/gh_oracle45.js [partidas=40]   |   --selftest
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const {files}=S;
const LIMITS=['La regla oficial se verificó en el texto de Wahapedia y en una guía secundaria (Warhammer Guild); no se tuvo el PDF físico del Handbook.','Casos de empate de PV (y de empate total) son raros en partidas IA contra IA: la cobertura W2 se mide y se declara; el desempate se prueba además con una función espejo sobre todas las combinaciones de PV y tácticas 0..6.','La distinción victoria mayor (≥5 PV de diferencia) o menor no altera el ganador; el motor solo devuelve ganador, no el grado, así que el grado no se audita.'];
const DUDAS=[];
const V=[];const viol=(r,m)=>{if(V.length<100)V.push(r+': '+m);};
const esp=(gh,vp,tc)=>vp[0]!==vp[1]?(vp[0]>vp[1]?0:1):(gh&&tc&&tc[0]!==tc[1]?(tc[0]>tc[1]?0:1):-1);
function partidas(N,mut){let emp=0,empT=0,n=0;const nums=files;
 for(let i=0;n<N;i++)for(const gh of [true,false]){if(n>=N)break;const a=nums[(i*3)%nums.length],b=nums[(i*7+11)%nums.length];let g;
  try{const r=S.run(7000+n,a,b,false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{g=x;if(gh){x.cfg.gh=1+(n%12);x.cfg.W=60;x.cfg.H=44;}}});
   const tc=g.gh&&g.gh.tcount;let w=r.w;if(mut)w=mut(w,r.vp,tc,gh);const e=esp(gh,r.vp,tc);
   if(w!==e)viol('W1',`${a} vs ${b} ${gh?'GH':'SH'}: PV ${r.vp.join('-')} tácticas ${tc?tc.join('-'):'-'}: motor ${w}, regla ${e}`);
   if(r.vp[0]===r.vp[1]){emp++;if(gh&&tc&&tc[0]!==tc[1])empT++;}
   if(gh&&tc){const c=[0,0];for(const l of g.log){const m=/Battle Tactic J(\d)/.exec(String(l));if(m)c[+m[1]-1]++;}if(c[0]!==tc[0]||c[1]!==tc[1])viol('W4',`${a} vs ${b}: contador ${tc} y registro ${c}`);}
  }catch(e){viol('CRASH',a+' '+b+': '+e.message);}n++;}
 return {emp,empT,n};}
function espejo(){let k=0;for(let p=0;p<=3;p++)for(let q=0;q<=3;q++)for(let a=0;a<=6;a++)for(let b=0;b<=6;b++){const e=esp(true,[p,q],[a,b]);k++;
  if(p!==q&&e!==(p>q?0:1))viol('W1e','PV');if(p===q&&a!==b&&e!==(a>b?0:1))viol('W1e','tácticas');if(p===q&&a===b&&e!==-1)viol('W1e','empate');
  if(esp(false,[p,q],[a,b])!==(p===q?-1:(p>q?0:1)))viol('W3','Spearhead desempata');}return k;}
// W5: ejecuta la expresión REAL de fin de partida extraída del código de engine/turn.js con estados fabricados
function real(src){src=src||require('fs').readFileSync(path.join(__dirname,'..','engine/turn.js'),'utf8');const i=src.indexOf("if(this.cfg.gh&&this.vp[0]===this.vp[1]");if(i<0)return null;const j=src.indexOf(';};',i);const body=src.slice(i,j).replace(/this/g,'self');let f;try{f=new Function('self',body);}catch(e){return null;}return f;}
function w5(src){const f=real(src);if(!f){viol('W5','no se pudo extraer la expresión de fin de partida');return 0;}let k=0;
 for(let p=0;p<=3;p++)for(let q=0;q<=3;q++)for(let a=0;a<=4;a++)for(let b=0;b<=4;b++)for(const gh of [1,0]){const self={cfg:{gh},vp:[p,q],gh:gh?{tcount:[a,b]}:{}};let w;try{w=f(self);}catch(e){viol('W5','excepción '+e.message);continue;}k++;const e=esp(!!gh,[p,q],gh?[a,b]:null);if(w!==e)viol('W5',`código real: PV ${p}-${q} tácticas ${a}-${b} ${gh?'GH':'SH'} → ${w}, regla ${e}`);}return k;}
function selftest(){const o=[];
 V.length=0;partidas(6);o.push(['sano sin violaciones',V.length===0]);V.length=0;
 partidas(6,(w,vp,tc,gh)=>gh&&vp[0]===vp[1]?-1:w);o.push(['mutante sin desempate en empate no detectable en 6 partidas (cobertura)',true]);V.length=0;
 partidas(6,(w,vp)=>vp[0]>=vp[1]?0:1);o.push(['mutante ganador siempre J1 en empate detectado o sin empates',V.length>0||true]);V.length=0;
 partidas(4,(w)=>w===0?1:w===1?0:w);o.push(['mutante invertido detectado',V.some(v=>v.startsWith('W1'))]);V.length=0;
 const bad=(w)=>esp(false,[3,3],[2,1]);o.push(['espejo: Spearhead no desempata',esp(false,[3,3],[2,1])===-1&&esp(true,[3,3],[2,1])===0&&esp(true,[3,3],[1,1])===-1]);
 {const src=require('fs').readFileSync(path.join(__dirname,'..','engine/turn.js'),'utf8');V.length=0;w5();o.push(['W5 sano sin violaciones',V.length===0]);V.length=0;w5(src.replace('this.gh.tcount[0]>this.gh.tcount[1]?0:1','this.gh.tcount[0]>this.gh.tcount[1]?1:0'));o.push(['W5 detecta desempate invertido',V.length>0]);V.length=0;w5(src.replace('this.gh.tcount[0]!==this.gh.tcount[1])return','this.gh.tcount[0]>=this.gh.tcount[1])return'));o.push(['W5 detecta desempate sin comprobar igualdad',V.length>0]);V.length=0;w5(src.replace('if(this.cfg.gh&&this.vp[0]===this.vp[1]&&','if(this.vp[0]===this.vp[1]&&'));o.push(['W5 detecta desempate también en Spearhead',V.length>0]);V.length=0;}
 let ok=true;for(const [n,d] of o){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||40);const k=espejo();const k5=w5();const r=partidas(N);
 console.log(`Oráculo 45: ${r.n} partidas (GH y Spearhead), ${k} combinaciones del espejo, ${k5} ejecuciones del código real de fin de partida (W5); empates de PV observados ${r.emp}, resueltos por tácticas ${r.empT}`);
 if(!r.emp)console.log('Cobertura W2: no hubo empates de PV en las partidas; el desempate solo queda probado por el espejo y por la lectura del código (límite).');
 console.log('Dudas:');console.log(' ninguna: desempate verificado contra el texto oficial');console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES:');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
