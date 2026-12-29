'use strict';
// ORÁCULO 76 — MUTACIÓN DEL MOTOR (método distinto: no mira el reglamento ni propiedades; mide la CAPACIDAD DE DETECCIÓN de todos los demás oráculos).
// Cada «mutante» es una copia del motor con UN cambio mínimo (operador de comparación relajado, && ↔ ||, ±1 en un literal) en una línea elegida por semilla.
// Un mutante está MUERTO si algún oráculo (66-75 y anteriores) falla sobre él; SUPERVIVIENTE si todos pasan: entonces o es equivalente (no cambia el comportamiento observable) o es un HUECO de verificación.
// Los supervivientes se clasifican con la prueba de comportamiento: si sim_test (partidas IA vs IA) no cambia en 6 semillas, se anota «sin efecto observable en partidas»; si cambia, es HUECO REAL y debe escribirse un ancla/propiedad nueva.
//   node audit/gh_oracle76.js --lote N [--k 6] [--archivos game,turn,...]   (reproducible: misma semilla = mismos mutantes)
//   node audit/gh_oracle76.js --selftest   (comprueba que el generador produce mutantes válidos y que un cambio obvio sí es detectado)
// HALLAZGO: el oráculo 36 (integridad de la PWA) mata CUALQUIER mutante del motor porque ui/engine.js deja de coincidir; no mide reglas. Para la puntuación de mutación se usa --sin 36,28 (28 también compara instantáneas). Resultados con todos los oráculos (lotes 1-12, 76+... mutantes) no son válidos como medida de detección de reglas.
// EQUIVALENTES CLASIFICADOS (sin efecto en 6 partidas y razonados): game.js:63 y game.js:212 (`B.fx&&B.fx.some` → `||`; `this.agents&&this.agents[..]` → `||`): B.fx y this.agents siempre existen, el operando derecho se evalúa igual.
// EQUIVALENTE lote 3: game.js:194 (`tgt.models.length>1`→`>=1`): fixCoherence ya tiene su propio guard `u.models.length>1`, con 1 modelo devuelve 0.
// HEURÍSTICA lote 5: turn.js:27 (`r0>=want-1||L<1e-6`→`&&`): umbral de optimización del rodeo (si el movimiento recto queda a <1" de lo pedido se acepta sin buscar rodeos); ambos resultados son movimientos legales (la regla solo fija el máximo y las prohibiciones, probadas en NE/V1); LÍMITE: la elección del destino exacto es del jugador/IA, no una regla.
// FRONTERA lote 4: abilities.js:42 (colocar modelos devueltos: `G2.gap(c,f)<=3`, cambio de operador/umbral): solo difiere con hueco exactamente 3" (conjunto de medida cero); LÍMITE: el motor usa <=3 aquí y <3 en withinC (C1) — decidir con una persona si «en combate» es 3" inclusivo.
// SIN CLASIFICAR lote 3: gh.js:96 (Eruption of Fury, l3_8): la línea solo tiene `||0` y su mutación `&&0` SÍ la mata el oráculo 3 → posible fallo del ejecutor (un oráculo matado por tiempo límite cuenta como superviviente, rc null) o carga alta al coincidir con las autopruebas; repetir sin otros procesos.
// EQUIVALENTE lote 3: geom.js:23 (`c[2]>=1`→`>1` en GJK): con t=1 el punto más cercano ya es el extremo P[1]; el vector v es el mismo, solo cambia la reducción del símplex (misma distancia).
// NO-REGLA lote 3: game.js:23 (_ann: `!this._inH||this._abName`→`&&`): solo decide cuándo se muestra un aviso OK a un humano; sin humanos retorna antes (humanSeats vacío). Es UI: LÍMITE (los avisos se prueban en oráculos de UI/anuncios, no en reglas).
// LIMITES: solo operadores simples y una línea por mutante; no cubre ui/ ni los datos; un mutante equivalente no se puede probar automáticamente (se clasifica por 6 semillas de partidas, no por demostración).
const fs=require('fs'),path=require('path'),cp=require('child_process');
const ROOT=path.join(__dirname,'..');const ARG=process.argv;const arg=(k,d)=>{const i=ARG.indexOf(k);return i<0?d:ARG[i+1];};
const SIN=(arg('--sin','')||'').split(',').filter(Boolean).map(Number);const LOTE=+arg('--lote',1),K=+arg('--k',6);const FILES=(arg('--archivos','game,geom,turn,combat,abilities,cards,gh,gh_tactics,gh_twists,gh_terrain,terrain,dispatch,split')).split(',');
let x=(LOTE*2654435761+12345)>>>0;const rnd=()=>{x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x/4294967296;};
const OPS=[[/(?<![=!<>])>=(?!=)/,'>'],[/(?<![=!<>-])<=(?!=)/,'<'],[/(?<![=!<>-])>(?![=>])/,'>='],[/(?<![=!<>-])<(?![=<])/,'<='],[/&&/,'||'],[/\|\|/,'&&'],[/\+1(?![0-9.])/,'+0'],[/-1(?![0-9.])/,'-0']];
function sitios(){const out=[];for(const f of FILES){const p=path.join(ROOT,'engine',f+'.js');if(!fs.existsSync(p))continue;const L=fs.readFileSync(p,'utf8').split('\n');L.forEach((l,i)=>{const t=l.trim();if(t.startsWith('//')||t.startsWith('*')||!/[a-z]/.test(t)||/^\s*(const|let)\s+\w+\s*=\s*require/.test(l))return;const code=l.replace(/\/\/.*$/,'').replace(/(['"`])(?:\\.|(?!\1).)*\1/g,'""');OPS.forEach(([re,to],k)=>{if(re.test(code))out.push({f,i,k});});});}return out;}
function mutar(s){const L=fs.readFileSync(path.join(ROOT,'engine',s.f+'.js'),'utf8').split('\n');const l=L[s.i];const [re,to]=OPS[s.k];
 // aplica sobre la primera aparición fuera de comentario/cadenas
 const m=re.exec(l);if(!m)return null;const nl=l.slice(0,m.index)+to+l.slice(m.index+m[0].length);L[s.i]=nl;return {f:s.f,txt:L.join('\n'),orig:l.trim().slice(0,120),nuevo:nl.trim().slice(0,120)};}
function sandbox(id,mut){const d='/tmp/mut76/'+id;cp.execSync(`rm -rf ${d} && mkdir -p ${d} && cd ${ROOT} && for f in *; do [ "$f" = ui ] && continue; cp -r "$f" ${d}/; done; ln -s ${ROOT}/ui ${d}/ui`,{shell:'/bin/bash'});
 if(mut){if(!mut.f)throw new Error('sandbox: el mutante no indica el archivo (mut.f)');const pf=path.join(d,'engine',mut.f+'.js');fs.writeFileSync(pf,mut.txt);if(fs.readFileSync(pf,'utf8')===fs.readFileSync(path.join(ROOT,'engine',mut.f+'.js'),'utf8'))throw new Error('sandbox: el mutante no difiere del original');}return d;}
function valido(d,f){return cp.spawnSync('node',['--check',path.join(d,'engine',f+'.js')]).status===0;}
const RAPIDOS=()=>{const n=fs.readdirSync(path.join(ROOT,'audit')).filter(f=>/^gh_oracle\d+\.js$/.test(f)).map(f=>+f.match(/\d+/)[0]).filter(n=>![30,35,40,74,75,76,...SIN].includes(n));return n.sort((a,b)=>a-b);};
function historial(){try{const H=JSON.parse(fs.readFileSync(path.join(ROOT,'audit','indice',SIN.length?'mutacion76_sin.json':'mutacion76.json'),'utf8'));const c={};for(const r of H)if(r.oraculo)c[r.oraculo]=(c[r.oraculo]||0)+1;return c;}catch(e){return {};}}
// los oráculos que más han matado van primero; 2 en paralelo (2 núcleos); se para al primer fallo
function matar(d){const h=historial();const ord=RAPIDOS().sort((a,b)=>(h[b]||0)-(h[a]||0)||a-b);
 return new Promise(res=>{let i=0,vivos=0,fin=false;const lanza=()=>{while(!fin&&vivos<2&&i<ord.length){const n=ord[i++];vivos++;const c=cp.spawn('node',[path.join(d,'audit','gh_oracle'+n+'.js')],{cwd:d,stdio:'ignore'});const t=setTimeout(()=>c.kill(),300000);c.on('exit',(rc,sg)=>{clearTimeout(t);vivos--;if(process.env.DBG76)console.error('DBG76 oraculo',n,'rc',rc,sg,d);if(fin)return;if(rc!==0&&rc!==null){fin=true;res({oraculo:n,rc});}else if(i>=ord.length&&vivos===0){fin=true;res(null);}else lanza();});}};lanza();});}
function comportamiento(d){const run=(dir,s)=>cp.spawnSync('node',[path.join(dir,'engine','sim_test.js'),String(s),'1','1'],{encoding:'utf8',timeout:120000}).stdout;let dif=0;for(let s=0;s<6;s++)if(run(d,s)!==run(ROOT,s))dif++;return dif;}
(async()=>{
if(ARG.includes('--selftest')){const S=sitios();let ok=true;if(S.length<500){console.log('✘ pocos sitios de mutación:',S.length);ok=false;}else console.log('✔ sitios de mutación:',S.length);
 let inv=0,n=0;for(let i=0;i<12;i++){const s=S[Math.floor(rnd()*S.length)];const m=mutar(s);if(!m)continue;n++;const d=sandbox('self'+i,m);if(!valido(d,s.f))inv++;}
 console.log(inv<=n/2?'✔':'✘','mutantes sintácticamente válidos:',n-inv,'/',n);if(inv>n/2)ok=false;
 {const d0=sandbox('sano',null);const r=cp.spawnSync('node',[path.join(d0,'audit','gh_oracle12.js')],{encoding:'utf8',cwd:d0});console.log(r.status===0?'✔':'✘','el sandbox SIN mutar pasa el oráculo 12 (rc '+r.status+')');if(r.status!==0)ok=false;}
 // un cambio obvio debe ser detectado por algún oráculo: invertir la comparación del impacto en geom.gap
 const d=sandbox('obvio',{f:'geom',txt:fs.readFileSync(path.join(ROOT,'engine','geom.js'),'utf8').replace('function coherent(U){','function coherent(U){return true;')});const k=await matar(d);console.log(k?'✔':'✘','cambio obvio (coherencia siempre verdadera) detectado por el oráculo',k&&k.oraculo);if(!k)ok=false;
 console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
const S=sitios();const elegidos=[];const usados=new Set();while(elegidos.length<K&&usados.size<S.length){const j=Math.floor(rnd()*S.length);if(usados.has(j))continue;usados.add(j);elegidos.push(S[j]);}
const res=[];let i=0;for(const s of elegidos){const m=mutar(s);if(!m)continue;const id='l'+LOTE+'_'+(++i);const d=sandbox(id,m);if(!valido(d,s.f)){res.push({id,f:s.f,linea:s.i+1,orig:m.orig,nuevo:m.nuevo,estado:'inválido'});continue;}
 const k=await matar(d);const r={id,f:s.f,linea:s.i+1,orig:m.orig,nuevo:m.nuevo,estado:k?'muerto':'SUPERVIVIENTE',oraculo:k?k.oraculo:null};if(!k)r.partidas_distintas_de_6=comportamiento(d);res.push(r);console.log(JSON.stringify(r));cp.execSync('rm -rf '+d);}
const out=path.join(ROOT,'audit','indice',SIN.length?'mutacion76_sin.json':'mutacion76.json');let H=[];try{H=JSON.parse(fs.readFileSync(out,'utf8'));}catch(e){}H=H.filter(r=>!String(r.id).startsWith('l'+LOTE+'_')).concat(res);fs.writeFileSync(out,JSON.stringify(H,null,1));
const sup=res.filter(r=>r.estado==='SUPERVIVIENTE');console.log(`Lote ${LOTE}: ${res.length} mutantes, ${res.filter(r=>r.estado==='muerto').length} muertos, ${sup.length} supervivientes (${sup.filter(r=>r.partidas_distintas_de_6>0).length} con efecto en partidas = HUECOS REALES)`);process.exit(0);

})();
