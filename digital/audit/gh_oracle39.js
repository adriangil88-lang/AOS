'use strict';
// ORÁCULO 39 — DETERMINISMO, GUARDAR/CONTINUAR Y REEJECUCIÓN.
// La app guarda solo {o, answers, fast} y reconstruye la partida rehaciéndola entera (playHuman). Todo depende de que sea una función pura de (o, answers).
//   R1 determinismo: misma entrada → misma salida (decisión pendiente, instantánea, registro, fotogramas, PV) en la misma instancia, en orden inverso y en una instancia recién cargada.
//   R2 prefijos: el registro y los fotogramas de cada paso son prefijo de los del paso siguiente (la historia no se reescribe al decidir).
//   R3 guardar→JSON→cargar: las respuestas sobreviven a JSON sin pérdida (undefined/NaN/Infinity/Set se corromperían) y reproducen el mismo resultado.
//   R4 puntero de ranura: slots == respuestas consumidas (ni respuestas sobrantes sin usar ni decisiones saltadas) y playHuman no modifica el array de respuestas.
//   R5 sin estado global: intercalar otra partida distinta no altera el resultado de la primera.
//   R6 sensibilidad: otra semilla o respuestas distintas producen salida distinta (el determinismo no es trivial).
//   R7 estático: ni el motor ni los manuales usan Math.random/Date/performance fuera de la lista revisada; la IA recibe su rng sembrado.
//   R9 navegador: el motor corre en el iPhone sin Buffer/require de Node; todo uso de Buffer debe estar protegido con typeof Buffer!=='undefined' y las partidas se ejecutan en un contexto sin Buffer (como el navegador).
//   R8 versión: lo guardado lleva la huella del motor y la app descarta/avisa si no coincide (si no, tras actualizar la app, continuar una partida desincroniza las respuestas).
//   node audit/gh_oracle39.js [pasos=40]     node audit/gh_oracle39.js --selftest
const O30=require('./gh_oracle30.js');const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');
const V=[];const viol=(r,m)=>{if(V.length<100)V.push(`${r}: ${m}`);};
const LIMITS=['Se ejecuta en Node (V8). La partida guardada se reanuda en el iPhone (JavaScriptCore): las funciones matemáticas transcendentes (Math.sin, Math.exp, Math.pow con no enteros) pueden diferir en el último bit entre motores y, si alguna decisión depende de un empate exacto, una partida guardada en un dispositivo podría desincronizarse en otro. No se ha medido en iPhone; la guardada se reanuda en el mismo dispositivo en la práctica.',
 'Se prueban prefijos de partidas de 3 parejas (2 modo General\'s Handbook y 1 Spearhead) con respuestas aleatorias, no partidas completas hasta el final con todas las parejas; los pasos tardíos de la partida se cubren solo si se sube el parámetro de pasos.',
 'R7 es léxico: detecta usos directos de Math.random/Date/performance, no fuentes ocultas de no determinismo (orden de iteración de objetos con claves numéricas ya es determinista en JS; sort sin comparador sobre números sí sería, y no se analiza).',
 'La huella del motor (R8) cubre código y datos del paquete; no cubre cambios de la propia app (app.js) que alteren qué respuestas se guardan; esos cambios exigen subir el formato de guardado.',
 'Si la huella no coincide la app avisa y deja elegir; no intenta migrar respuestas de una versión a otra (no es posible en general con reejecución).'];
let CTX='';const call=(AOS,o,ans)=>{const c=ans.slice();const r=AOS.playHuman(o,c);if(JSON.stringify(c)!==JSON.stringify(ans))viol('R4 RANURAS',`${CTX}: playHuman modificó el array de respuestas`);return r;};
const sig=r=>JSON.stringify({d:r.done,n:r.need,s:r.snap,l:r.log,f:r.frames,v:r.vp,w:r.winner,k:r.slots});
const PARES=[['06','20',1,1],['15','19',0,1],['03','09',0,0]];
function juega(AOS,o,maxPasos,rnd,W,Hh){const answers=[];const rs=[];let r=call(AOS,o,answers);rs.push(sig(r));let n=0,reint=0,ult=null;const logs=[],frs=[],slots=[];
 const reg=r=>{logs.push(r.log?r.log.length:0);frs.push(r.frames?r.frames.length:0);slots.push(r.slots);};reg(r);
 const logsFull=[r.log||[]];
 while(r.need&&n<maxPasos){const d=r.need;const tx=d.type+'|'+d.text;if(d.type==='tap'){if(tx===ult)reint++;else reint=0;ult=tx;}else{reint=0;ult=null;}if(d.type==='tap'&&reint>40)break;
  answers.push(O30.respuesta(d,rnd,W,Hh,reint,r.snap));r=call(AOS,o,answers);rs.push(sig(r));reg(r);logsFull.push(r.log||[]);n++;}
 return{answers,rs,logs,frs,slots,logsFull,done:!!r.done};}
function prefijo(a,b){if(a.length>b.length)return false;for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true;}
function evalua(AOS,o,ctx,maxPasos,opt){opt=opt||{};CTX=ctx;const rnd=O30.rngf(o.seed*17+3);const W=o.gh?60:30,Hh=o.gh?44:22;
 const g=juega(AOS,o,maxPasos,rnd,W,Hh);const n=g.rs.length;
 // R1 en orden inverso (misma instancia): cada prefijo reproduce exactamente
 const copia=JSON.stringify(g.answers);
 for(let j=n-1;j>=0;j--){const r=call(AOS,o,g.answers.slice(0,j));if(sig(r)!==g.rs[j]){viol('R1 DETERMINISMO',`${ctx}: el prefijo de ${j} respuestas no reproduce el resultado la segunda vez (orden inverso)`);break;}}
 // R1 instancia recién cargada (como tras cerrar y abrir la app): puntos al inicio, a mitad y final
 const AOS2=opt.cargar?opt.cargar():O30.cargar();for(const j of [0,Math.floor(n/2),n-1]){const r=AOS2.playHuman(o,g.answers.slice(0,j));if(sig(r)!==g.rs[j]){viol('R1 DETERMINISMO',`${ctx}: en una instancia recién cargada el prefijo de ${j} respuestas da otro resultado`);break;}}
 // R2 prefijos de registro / fotogramas
 for(let j=1;j<n;j++){if(!prefijo(g.logsFull[j-1],g.logsFull[j])){viol('R2 HISTORIA',`${ctx}: el registro del paso ${j-1} no es prefijo del paso ${j} (la partida se reescribe al decidir)`);break;}if(g.frs[j]<g.frs[j-1]){viol('R2 HISTORIA',`${ctx}: los fotogramas disminuyen del paso ${j-1} al ${j}`);break;}}
 // R3 JSON
 const sv=JSON.stringify({o,answers:g.answers,fast:false});const back=JSON.parse(sv);
 if(JSON.stringify(back.answers)!==copia||JSON.stringify(g.answers.map(a=>a===undefined?'__u':a))!==JSON.stringify(g.answers.map(a=>a===undefined?'__u':a))){viol('R3 JSON','x');}
 g.answers.forEach((a,i)=>{const s=JSON.stringify(a);const b=s===undefined?undefined:JSON.parse(s);if(a===undefined||s===undefined||!deepEq(a,b)){viol('R3 JSON',`${ctx}: la respuesta ${i} (${String(s).slice(0,60)}) no sobrevive a guardar→cargar`);}});
 {const r=AOS.playHuman(back.o,back.answers);if(sig(r)!==g.rs[n-1])viol('R3 JSON',`${ctx}: reanudar desde el JSON guardado da otro resultado que sin guardar`);}
 // R4 ranuras
 for(let j=0;j<n;j++){const esperado=g.rs[j]?JSON.parse(g.rs[j]):null;const k=esperado.k;if(esperado.d){if(k>j)viol('R4 RANURAS',`${ctx}: partida terminada con ${j} respuestas pero consumió ${k} ranuras`);else if(k<j)viol('R4 RANURAS',`${ctx}: partida terminada consumiendo ${k} ranuras pero se pasaron ${j} respuestas (sobrantes sin usar)`);}else if(k!==j+1){viol("R4 RANURAS",`${ctx}: decisión pendiente tras ${j} respuestas pero la ranura es ${k} (esperada ${j+1})`);break;}}
 return{n,done:g.done,answers:g.answers,rs:g.rs};}
function deepEq(a,b){if(a===b)return true;if(typeof a!==typeof b||a===null||b===null||typeof a!=='object')return false;if(Array.isArray(a)!==Array.isArray(b))return false;const ka=Object.keys(a),kb=Object.keys(b);if(ka.length!==kb.length)return false;return ka.every(k=>deepEq(a[k],b[k]));}
function sigObj(a){try{return JSON.stringify(a);}catch(e){return 'ERR';}}
function r5r6(AOS,pares){const [a,b,seat,gh]=pares[0],[a2,b2,seat2,gh2]=pares[1];const o1={nnA:a,nnB:b,seed:50,seat,gh,levelA:'medium',levelB:'medium'};const o2={nnA:a2,nnB:b2,seed:51,seat:seat2,gh:gh2,levelA:'hard',levelB:'easy'};
 const rnd=O30.rngf(77);const g1=juega(AOS,o1,6,rnd,gh?60:30,gh?44:22);
 const g2=juega(AOS,o2,6,rnd,gh2?60:30,gh2?44:22);
 const r=AOS.playHuman(o1,g1.answers);if(sig(r)!==g1.rs[g1.rs.length-1])viol('R5 ESTADO GLOBAL',`tras jugar otra partida (${a2} vs ${b2}) la primera (${a} vs ${b}) con las mismas respuestas da otro resultado`);
 const o3=Object.assign({},o1,{seed:o1.seed+1});const r3=AOS.playHuman(o3,[]);if(sig(r3)===g1.rs[0])viol('R6 SENSIBILIDAD',`otra semilla da exactamente el mismo estado inicial: la semilla no se usa`);
 if(g1.answers.length>0){const alt=g1.answers.slice();const k=0;const d0=JSON.parse(g1.rs[0]).n;const x=O30.respuesta(d0,O30.rngf(999),gh?60:30,gh?44:22,0,JSON.parse(g1.rs[0]).s);if(JSON.stringify(x)===JSON.stringify(alt[k])){}else{alt[k]=x;const ra=AOS.playHuman(o1,alt);if(sig(ra)===g1.rs[g1.rs.length-1]&&alt.length>0)viol('R6 SENSIBILIDAD',`otra respuesta inicial produce la misma partida: las respuestas del jugador no se aplican`);}}}
const SEGUROS=[ // usos revisados
 {f:/engine\/ai\.js$/,re:/this\.rng=Math\.random/,por:'rng por defecto de Brain; la app y playHuman lo sustituyen por uno sembrado (R7 lo comprueba)'},
 {f:/engine\/(sim_test|gh_test|gh_dbg|test_manual)\.js$/,re:/./,por:'herramientas de prueba que no entran en el paquete'}];
function estatico(){const lst=[];const rec=d=>{for(const f of fs.readdirSync(d)){const p=path.join(d,f);if(fs.statSync(p).isDirectory())rec(p);else if(/\.js$/.test(f))lst.push(p);}};rec(path.join(ROOT,'engine'));lst.push(path.join(ROOT,'ui/entry.js'));
 for(const p of lst){const rel=p.slice(ROOT.length+1);const txt=fs.readFileSync(p,'utf8').split('\n');txt.forEach((l,i)=>{const code=l.replace(/\/\/.*$/,'');const bf=code.match(/\bBuffer\b/);if(bf&&!/typeof Buffer\s*!==\s*'undefined'/.test(code)&&!/^\s*\/\//.test(l))viol('R9 NAVEGADOR',`${rel}:${i+1}: usa Buffer sin protegerlo con typeof (no existe en el navegador): ${code.trim().slice(0,80)}`);const m=code.match(/Math\.random|Date\.now|new Date|performance\.now|crypto\.getRandomValues/);if(!m)return;const ok=SEGUROS.some(s=>s.f.test('/'+rel)&&s.re.test(code));if(!ok)viol('R7 NO DETERMINISTA',`${rel}:${i+1}: usa ${m[0]} (${code.trim().slice(0,80)})`);});}
 const ent=fs.readFileSync(path.join(ROOT,'ui/entry.js'),'utf8');const pl=ent.slice(ent.indexOf('function playHuman'));if(!/b\.rng=\(\)=>/.test(pl))viol('R7 NO DETERMINISTA','playHuman no sustituye el rng de la IA por uno sembrado');}
function version(src){src=src||{};const app=src.app||fs.readFileSync(path.join(ROOT,'ui/app.js'),'utf8'),ent=src.ent||fs.readFileSync(path.join(ROOT,'ui/entry.js'),'utf8'),bld=src.bld||fs.readFileSync(path.join(ROOT,'ui/build.js'),'utf8');
 const gu=app.match(/const save=\(\)=>\{[^\n]*\n/);if(!gu||!/ev\s*:\s*AOS\.ver/.test(gu[0]))viol('R8 VERSIÓN','la partida guardada no lleva la huella del motor (ev:AOS.ver): tras actualizar la app, continuar una partida guardada con otro motor desincroniza las respuestas');
 if(!/sv\.ev\s*!==\s*AOS\.ver/.test(app)||!/contDel/.test(app))viol('R8 VERSIÓN','«Continuar» no compara la huella del motor guardada ni ofrece descartarla');
 if(!/ver\s*:/.test(ent)||!/__ENGINE_VER__/.test(ent))viol('R8 VERSIÓN','entry.js no exporta AOS.ver');
 if(!/__ENGINE_VER__/.test(bld))viol('R8 VERSIÓN','build.js no inyecta la huella del motor');}
function selftest(){const out=[];
 const AOS=O30.cargar();const o={nnA:'06',nnB:'20',seed:40,seat:1,gh:1,levelA:'medium',levelB:'medium'};
 V.length=0;evalua(AOS,o,'sano',6);const sano=V.length===0;out.push(['sano: sin violaciones',sano]);if(!sano)console.log(V.join('\n'));
 const envuelve=(fn)=>{const A=O30.cargar();const f=A.playHuman;A.playHuman=function(oo,aa){return fn(f,oo,aa,this);};return A;};
 // mutante 1: ruido no determinista en el registro
 V.length=0;{let c=0;const A=envuelve((f,oo,aa,t)=>{const r=f.call(t,oo,aa);if(r.log&&(++c%7===0))r.log=r.log.concat(['x'+Math.random()]);return r;});evalua(A,o,'m1',6);}out.push(['no determinismo detectado (R1)',V.some(v=>/R1/.test(v))]);
 // mutante 2: reescribir la historia
 V.length=0;{const A=envuelve((f,oo,aa,t)=>{const r=f.call(t,oo,aa);if(r.log&&r.log.length>3&&aa.length%2===1)r.log=r.log.slice();if(r.log&&r.log.length>3&&aa.length%2===1)r.log[1]='reescrito'+aa.length;return r;});evalua(A,o,'m2',6);}out.push(['historia reescrita detectada (R2)',V.some(v=>/R2|R1/.test(v))]);
 // mutante 3: modificar el array de respuestas
 V.length=0;{const A=envuelve((f,oo,aa,t)=>{const r=f.call(t,oo,aa);if(aa.length>2)aa.push(aa[0]);return r;});evalua(A,o,'m3',6);}out.push(['respuestas modificadas detectado (R4)',V.some(v=>/R4/.test(v))]);
 // mutante 4: respuesta no JSON (NaN)
 V.length=0;{const A=envuelve((f,oo,aa,t)=>f.call(t,oo,aa));const orig=O30.respuesta;O30.respuesta=function(...a){const x=orig.apply(this,a);return(x&&typeof x==='object')?Object.assign({},x,{z:NaN}):x;};evalua(A,o,'m4',8);O30.respuesta=orig;}out.push(['respuesta no serializable detectada (R3)',V.some(v=>/R3/.test(v))]);
 // mutante 5: estado global filtrado entre partidas
 V.length=0;{let ctr=0;const A=envuelve((f,oo,aa,t)=>{const r=f.call(t,oo,aa);if(oo.nnA==='15')ctr++;if(r.log&&ctr>0&&oo.nnA==='06')r.log=r.log.concat(['c'+ctr]);return r;});r5r6(A,PARES);}out.push(['estado global detectado (R5)',V.some(v=>/R5/.test(v))]);
 // mutante 6: ignorar la semilla
 V.length=0;{const A=envuelve((f,oo,aa,t)=>f.call(t,Object.assign({},oo,{seed:40}),aa));r5r6(A,PARES);}out.push(['semilla ignorada detectada (R6)',V.some(v=>/R6/.test(v))]);
 // mutante 7: versión (código fuente sin huella)
 V.length=0;version({app:"const save=()=>{localStorage.setItem(SAVE,JSON.stringify({o:H.o,answers:H.answers,fast:H.fast}));};\n$('cont').onclick=()=>{}",ent:'x',bld:'y'});out.push(['falta de huella de versión detectada (R8)',V.some(v=>/R8/.test(v))]);
 // mutante 8: Math.random en el motor (comprobación estática sobre texto)
 V.length=0;{const rd=fs.readFileSync;const f0=path.join(ROOT,'engine/turn.js');fs.readFileSync=function(p,...a){const t=rd.call(fs,p,...a);return String(p)===f0?t+'\nconst __z=Math.random();':t;};try{estatico();}finally{fs.readFileSync=rd;}}out.push(['Math.random en el motor detectado (R7)',V.some(v=>/R7/.test(v)&&/turn\.js/.test(v))]);
 V.length=0;{const rd=fs.readFileSync;const f0=path.join(ROOT,'engine/relics.js');fs.readFileSync=function(p,...a){const t=rd.call(fs,p,...a);return String(p)===f0?t+'\nconst __b=Buffer.from("x");':t;};try{estatico();}finally{fs.readFileSync=rd;}}out.push(['Buffer sin proteger detectado (R9)',V.some(v=>/R9/.test(v))]);
 V.length=0;
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const P=+(process.argv.find(x=>/^\d+$/.test(x))||40);const AOS=O30.cargar();
 estatico();version();
 PARES.forEach(([a,b,seat,gh],i)=>{const o={nnA:a,nnB:b,seed:60+i,seat,gh,levelA:'medium',levelB:i===1?'hard':'medium'};const t0=Date.now();const r=evalua(AOS,o,`${a} vs ${b}${gh?' (GH)':' (Spearhead)'}`,P);console.log(`  ${a} vs ${b}${gh?' GH':' SH'}: ${r.n} prefijos verificados${r.done?' (partida completa)':''}, ${((Date.now()-t0)/1000).toFixed(0)} s`);});
 r5r6(AOS,PARES);
 console.log('Oráculo 39: determinismo, guardar/continuar y huella de versión');console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
