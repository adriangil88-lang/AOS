'use strict';
// ORÁCULO 42 — DADOS: calidad estadística del generador, expresiones de dados de las armas y tiradas reales de las partidas.
// Independiente del motor (solo usa el generador y la función expr como cajas negras y compara con matemática exacta):
//   D1 uniformidad del D6 (600 000 tiradas, χ² con 5 g.l.) y del D3 (χ² 2 g.l.)
//   D2 uniformidad de la primera tirada con semillas consecutivas 1…60 000 (cada partida nueva empieza con una semilla distinta)
//   D3 independencia: pares consecutivos (36 casillas, χ² 35 g.l.), autocorrelación de retardo 1…3 y racha máxima de iguales
//   D4 suma de dados: nd6(2) y nd6(3) contra la convolución exacta (χ²)
//   D5 TODAS las cadenas de ataques/daño de data/*.json cumplen la gramática de dados (N, DN, NDN, DN+k, NDN+k, «-», entero) y expr devuelve exactamente su rango (mínimo y máximo) y media (±4σ)
//   D6 determinismo: misma semilla → misma secuencia; semillas distintas → secuencias distintas
//   D7 en partidas reales (IA contra IA, GH y Spearhead, con manual): los dados crudos del generador salen uniformes (χ² D6 y pares), toda tirada simple (owner, tipo) es entero 1…6 y, sin habilidad que la sustituya, uniforme por jugador y por tipo; ningún jugador tiene más suerte que el otro (media de tiradas simples, z ≤ 4)
//   node audit/gh_oracle42.js [partidas=60]     node audit/gh_oracle42.js --selftest
const path=require('path'),fs=require('fs');process.chdir(path.join(__dirname,'..','engine'));
const {RNG}=require('../engine/rng.js');const SIM=require('../engine/sim_test.js');const {Game}=require('../engine/turn.js');const {files}=SIM;const P=Game.prototype;
const LIMITS=['Un contraste estadístico NO prueba que el generador sea perfecto: con umbral p=0,001 por prueba y semillas fijas el resultado es determinista y reproducible, pero un sesgo menor que la sensibilidad (≈0,3 % en 600 000 tiradas) no se detectaría.',
 'mulberry32 no es un generador criptográfico ni pasa baterías como PractRand en su totalidad; para un juego de mesa digital basta, y solo se auditan las propiedades que el jugador puede notar (uniformidad, independencia de pares y retardos 1–3).',
 'D7 solo mira tiradas simples (n=1) sin sustitución por habilidades; las tiradas múltiples (2D6 de carga, etc.) se auditan en D4 por el generador, no una a una dentro de la partida.',
 'Las partidas son IA contra IA con la heurística; las decisiones del jugador no cambian los dados (el generador es independiente), por lo que no se repite con humano (el oráculo 39 verifica que las respuestas reproducen la misma secuencia).',
 'No se audita la presentación visual de los dados (oráculos 31 y 33) ni que cada tirada deba mostrarse; solo su valor y su distribución.'];
const V=[];const viol=(r,m)=>{if(V.length<200&&!V.includes(`${r}: ${m}`))V.push(`${r}: ${m}`);};
const CHI={2:13.82,5:20.52,35:66.62};
const chi=(obs,exp)=>obs.reduce((s,o,i)=>s+(o-exp[i])**2/exp[i],0);
// ---- Parte A: generador y expresiones ----
function parteA(R,ctx,N){N=N||600000;const out={};
 const mk=s=>new R(s);
 {const r=mk(12345);const c=Array(6).fill(0);for(let i=0;i<N;i++)c[r.d6()-1]++;out.d1=chi(c,Array(6).fill(N/6));if(c.some((x,i)=>!x&&i>=0)||out.d1>CHI[5])viol('D1 UNIFORMIDAD',`${ctx}: D6 χ²=${out.d1.toFixed(1)} > ${CHI[5]} (cuentas ${c.join(',')})`);}
 {const r=mk(777);const c=Array(3).fill(0);const n=N/2;for(let i=0;i<n;i++){const v=r.d3();if(v<1||v>3||!Number.isInteger(v)){viol('D1 UNIFORMIDAD',`${ctx}: D3 devuelve ${v}`);break;}c[v-1]++;}const x=chi(c,Array(3).fill(n/3));out.d3=x;if(x>CHI[2])viol('D1 UNIFORMIDAD',`${ctx}: D3 χ²=${x.toFixed(1)} > ${CHI[2]} (${c.join(',')})`);}
 {const n=60000;const c=Array(6).fill(0);const pr=Array.from({length:36},()=>0);let prev=null;for(let s=1;s<=n;s++){const r=mk(s);const v=r.d6();c[v-1]++;if(prev!==null)pr[(prev-1)*6+v-1]++;prev=v;}const x=chi(c,Array(6).fill(n/6));out.seeds=x;if(x>CHI[5])viol('D2 SEMILLAS',`${ctx}: primera tirada con semillas consecutivas χ²=${x.toFixed(1)} > ${CHI[5]} (${c.join(',')})`);const y=chi(pr,Array(36).fill((n-1)/36));out.seedPairs=y;if(y>CHI[35])viol('D2 SEMILLAS',`${ctx}: pares de semillas consecutivas χ²=${y.toFixed(1)} > ${CHI[35]}`);}
 {const r=mk(2024);const n=N;const pr=Array(36).fill(0);let prev=r.d6();let run=1,maxRun=1;const xs=[prev];for(let i=1;i<n;i++){const v=r.d6();pr[(prev-1)*6+v-1]++;if(v===prev){run++;if(run>maxRun)maxRun=run;}else run=1;prev=v;xs.push(v);}
  const x=chi(pr,Array(36).fill((n-1)/36));out.pairs=x;if(x>CHI[35])viol('D3 INDEPENDENCIA',`${ctx}: pares consecutivos χ²=${x.toFixed(1)} > ${CHI[35]}`);
  const m=3.5,vr=35/12;for(let lag=1;lag<=3;lag++){let s=0;for(let i=lag;i<n;i++)s+=(xs[i]-m)*(xs[i-lag]-m);const rho=s/((n-lag)*vr);if(Math.abs(rho)>4/Math.sqrt(n))viol('D3 INDEPENDENCIA',`${ctx}: autocorrelación de retardo ${lag} = ${rho.toFixed(4)} (límite ${(4/Math.sqrt(n)).toFixed(4)})`);}
  const lim=Math.ceil(Math.log(n)/Math.log(6))+4;if(maxRun>lim)viol('D3 INDEPENDENCIA',`${ctx}: racha de ${maxRun} valores iguales (esperable ≤ ${lim})`);out.maxRun=maxRun;}
 for(const k of [2,3]){const r=mk(31*k);const n=N/4;let dist={0:1};for(let i=0;i<k;i++){const nd={};for(const s in dist)for(let f=1;f<=6;f++)nd[+s+f]=(nd[+s+f]||0)+dist[s]/6;dist=nd;}
  const keys=Object.keys(dist).map(Number).sort((a,b)=>a-b);const obs=Array(keys.length).fill(0);for(let i=0;i<n;i++){const v=r.nd6(k);const j=keys.indexOf(v);if(j<0){viol('D4 SUMAS',`${ctx}: ${k}D6 devuelve ${v} (fuera de rango)`);break;}obs[j]++;}
  const x=chi(obs,keys.map(s=>n*dist[s]));const df=keys.length-1;const crit=df===10?29.59:df===15?37.70:50;if(x>crit)viol('D4 SUMAS',`${ctx}: ${k}D6 χ²=${x.toFixed(1)} > ${crit}`);}
 return out;}
function gramatica(s){s=String(s).trim();if(s===''||s==='-')return{min:0,max:0,mean:0,v:0};let m=s.match(/^(\d+)$/);if(m){const k=+m[1];return{min:k,max:k,mean:k,v:0};}
 m=s.match(/^(\d*)D(6|3)(?:\+(\d+))?$/);if(!m)return null;const n=m[1]?+m[1]:1,f=+m[2],k=m[3]?+m[3]:0;return{min:n+k,max:n*f+k,mean:n*(f+1)/2+k,v:n*(f*f-1)/12};}
function parteExpr(R,ctx,cadenas){for(const s of cadenas){const g=gramatica(s);if(!g){viol('D5 EXPRESIONES',`${ctx}: la cadena «${s}» no cumple la gramática de dados (expr la interpretaría como ${new R(1).expr(s)})`);continue;}
  const r=new R(99);const n=40000;let mn=1e9,mx=-1e9,sum=0,sq=0;const vistos=new Set();for(let i=0;i<n;i++){const v=r.expr(s);if(v<mn)mn=v;if(v>mx)mx=v;sum+=v;sq+=v*v;vistos.add(v);}
  if(mn!==g.min||mx!==g.max)viol('D5 EXPRESIONES',`${ctx}: «${s}» da rango ${mn}…${mx} y debería ser ${g.min}…${g.max}`);
  const mean=sum/n;const vari=sq/n-mean*mean;if(g.v>0&&Math.abs(vari-g.v)>0.06*g.v)viol('D5 EXPRESIONES',`${ctx}: «${s}» varianza ${vari.toFixed(3)} y debería ser ${g.v.toFixed(3)} (¿suma de dados mal hecha?)`);if(vistos.size!==g.max-g.min+1)viol('D5 EXPRESIONES',`${ctx}: «${s}» alcanza ${vistos.size} valores distintos y debería alcanzar ${g.max-g.min+1}`);const sd=Math.sqrt(g.v/n);if(Math.abs(mean-g.mean)>Math.max(4*sd,1e-9))viol('D5 EXPRESIONES',`${ctx}: «${s}» media ${mean.toFixed(3)} y debería ser ${g.mean}`);}}
function cadenasDatos(){const set=new Set();const dd=path.join(__dirname,'..','data');for(const f of fs.readdirSync(dd).filter(f=>f.endsWith('.json'))){const d=JSON.parse(fs.readFileSync(path.join(dd,f)));for(const u of d.units||[])for(const w of u.weapons||[]){if(w.a!==undefined)set.add(String(w.a));if(w.d!==undefined)set.add(String(w.d));}}return[...set];}
// ---- Parte B: dados dentro de partidas reales ----
function juegaB(a,b,seed,gh,acum){const origRun=P.runBattle,origRoll=P.roll,origD6=RNG.prototype.d6;
 let prev=null;RNG.prototype.d6=function(){const v=origD6.call(this);acum.raw[v-1]++;if(prev!==null)acum.pr[(prev-1)*6+v-1]++;prev=v;return v;};
 P.roll=function(owner,kind,n){const v=origRoll.apply(this,arguments);if((n===undefined||n===1)&&!this._rep){if(!Number.isInteger(v)||v<1||v>6)viol('D7 PARTIDAS',`tirada simple ${kind} de J${owner+1} = ${v}`);else{const k=acum.k[kind]=acum.k[kind]||[0,0,0,0,0,0];k[v-1]++;acum.own[owner]=acum.own[owner]||{s:0,n:0};acum.own[owner].s+=v;acum.own[owner].n++;}}return v;};
 P.runBattle=function(){for(const [nn,o] of [[a,0],[b,1]]){const f=files.find(x=>x.startsWith(nn));const d=JSON.parse(fs.readFileSync(path.join(__dirname,'..','data',f),'utf8'));
   const reg=d.regiment&&d.regiment.length?d.regiment[(seed+o)%d.regiment.length].n:null,enh=d.enh&&d.enh.length?d.enh[(seed*3+o)%d.enh.length].n:null;this.regimentPick=this.regimentPick||[null,null];this.enhPick=this.enhPick||[null,null];this.regimentPick[o]=reg;this.enhPick[o]=enh;this._curOwner=o;try{require('../engine/manual/'+nn+'.js')(this,o);}catch(e){viol('MANUAL',`${nn}: ${e.message}`);}this._curOwner=undefined;}
  return origRun.call(this);};
 try{SIM.run(seed,files.find(x=>x.startsWith(a)),files.find(x=>x.startsWith(b)),false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{if(gh){x.cfg.gh=1+(seed%12);x.cfg.W=60;x.cfg.H=44;}}});}finally{P.runBattle=origRun;P.roll=origRoll;RNG.prototype.d6=origD6;}}
function parteB(N,ctx){const acum={raw:Array(6).fill(0),pr:Array(36).fill(0),k:{},own:{}};const nums=files.map(f=>f.slice(0,2));let seed=4200,n=0;
 for(let i=0;n<N;i++){for(const gh of [true,false]){if(n>=N)break;seed++;const a=nums[i%nums.length],b=nums[(i*7+11)%nums.length];try{juegaB(a,b,seed,gh,acum);}catch(e){viol('CRASH',`${ctx} ${a} vs ${b}: ${e.message}`);}n++;}}
 const tot=acum.raw.reduce((x,y)=>x+y,0);const x=chi(acum.raw,Array(6).fill(tot/6));if(x>CHI[5])viol('D7 PARTIDAS',`${ctx}: dados crudos de ${n} partidas χ²=${x.toFixed(1)} > ${CHI[5]} (${acum.raw.join(',')})`);
 const tp=acum.pr.reduce((p,q)=>p+q,0);const y=chi(acum.pr,Array(36).fill(tp/36));if(y>CHI[35])viol('D7 PARTIDAS',`${ctx}: pares de dados crudos dentro de partidas χ²=${y.toFixed(1)} > ${CHI[35]}`);
 const kinds={};for(const [k,c] of Object.entries(acum.k)){const m=c.reduce((p,q)=>p+q,0);if(m<600)continue;const z=chi(c,Array(6).fill(m/6));kinds[k]=[m,z];if(z>CHI[5]*1.0)kinds[k].push('SESGO');}
 const lines=Object.entries(kinds).filter(([,v])=>v[2]).map(([k,v])=>`${k} (${v[0]} tiradas, χ²=${v[1].toFixed(1)})`);
 // tipos con sesgo: puede ser legítimo si la tirada simple incluye modificadores propios del motor; se informan como violación para revisarlos uno a uno
 for(const l of lines)viol('D7 PARTIDAS',`${ctx}: tirada simple de tipo ${l} no uniforme (revisar si el motor la modifica)`);
 const o=acum.own;if(o[0]&&o[1]){const m0=o[0].s/o[0].n,m1=o[1].s/o[1].n;const sd=Math.sqrt((35/12)*(1/o[0].n+1/o[1].n));const z=(m0-m1)/sd;if(Math.abs(z)>4)viol('D7 PARTIDAS',`${ctx}: J1 media ${m0.toFixed(3)} (${o[0].n} tiradas) y J2 ${m1.toFixed(3)} (${o[1].n}): z=${z.toFixed(1)}`);acum.z=z;}
 acum.n=n;acum.kinds=kinds;acum.chiRaw=x;acum.chiPr=y;acum.tot=tot;return acum;}
function selftest(){const out=[];const A=(R,N)=>{V.length=0;parteA(R,'m',N||120000);return V.slice();};
 V.length=0;parteA(RNG,'sano',120000);parteExpr(RNG,'sano',['D6','2D6','D3','D6+4','3D6','D3+3','5','-']);out.push(['sano: sin violaciones',V.length===0]);if(V.length)console.log(V.join('\n'));
 class Sesgo extends RNG{d6(){const v=super.d6();return v===1?super.d6():v;}}out.push(['dado sesgado (reintenta los 1) detectado (D1)',A(Sesgo).some(v=>/D1/.test(v))]);
 class Corr extends RNG{d6(){let v=super.d6();if(this._p===v)v=super.d6();this._p=v;return v;}}out.push(['dados correlacionados (menos repeticiones) detectado (D3)',A(Corr).some(v=>/D3/.test(v))]);
 class SemSesgo extends RNG{constructor(s){super(s);this.s=(s>>>8);}}out.push(['semillas con poco rango detectado (D2/D1)',A(SemSesgo).some(v=>/D2|D1/.test(v))]);
 class D3Mal extends RNG{d3(){return 1+Math.floor(this.next()*4)%3;}}out.push(['D3 sesgado detectado (D1)',A(D3Mal).some(v=>/D1/.test(v))]);
 class Nd6Mal extends RNG{nd6(n){return n*(super.d6());}}out.push(['suma de dados mal hecha (n×D6) detectada (D4)',A(Nd6Mal).some(v=>/D4/.test(v))]);
 class ExprMal extends RNG{expr(e){const s=String(e);return s==='2D6'?this.d6()*2:super.expr(e);}}V.length=0;parteExpr(ExprMal,'m',['2D6']);out.push(['2D6 como D6×2 detectado (D5)',V.some(v=>/D5/.test(v))]);
 class ExprMal2 extends RNG{expr(e){return String(e)==='D3+3'?this.d3()+2:super.expr(e);}}V.length=0;parteExpr(ExprMal2,'m',['D3+3']);out.push(['D3+3 con constante mal detectado (D5)',V.some(v=>/D5/.test(v))]);
 V.length=0;parteExpr(RNG,'m',['D6+D3']);out.push(['cadena fuera de gramática detectada (D5)',V.some(v=>/D5/.test(v))]);
 // mutante de partida: J2 nunca saca 6 en tiradas simples
 V.length=0;{const o=P.roll;P.roll=function(owner,kind,n){let v=o.apply(this,arguments);if(owner===1&&(n===undefined||n===1)&&!this._rep&&v===6)v=5;return v;};try{parteB(6,'m');}finally{P.roll=o;}}out.push(['jugador con dados recortados detectado (D7)',V.some(v=>/D7/.test(v))]);
 V.length=0;
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||60);const cad=cadenasDatos();
 const a=parteA(RNG,'generador');parteExpr(RNG,'datos',cad);
 // D6 determinismo
 {const s1=[],s2=[],s3=[];const r1=new RNG(5),r2=new RNG(5),r3=new RNG(6);for(let i=0;i<500;i++){s1.push(r1.d6());s2.push(r2.d6());s3.push(r3.d6());}if(s1.join()!==s2.join())viol('D6 DETERMINISMO','la misma semilla da secuencias distintas');if(s1.join()===s3.join())viol('D6 DETERMINISMO','semillas distintas dan la misma secuencia');}
 const b=parteB(N,'partidas');
 console.log(`Oráculo 42: generador (χ² D6 ${a.d1.toFixed(1)}/${CHI[5]}, D3 ${a.d3.toFixed(1)}/${CHI[2]}, semillas ${a.seeds.toFixed(1)}, pares ${a.pairs.toFixed(1)}/${CHI[35]}, racha máx ${a.maxRun}); ${cad.length} cadenas de dados de las armas (${cad.join(' ')}); ${b.n} partidas con ${b.tot} dados crudos (χ² ${b.chiRaw.toFixed(1)}, pares ${b.chiPr.toFixed(1)}), tipos de tirada simple medidos: ${Object.entries(b.kinds).map(([k,v])=>k+':'+v[0]).join(', ')}; diferencia de suerte J1–J2 z=${(b.z||0).toFixed(2)}`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
