'use strict';
// ORÁCULO 73 — MATRIZ DE VIGILANCIA REGLA ↔ PRUEBA (método distinto a los oráculos 66 y 72). No ejecuta el motor ni usa el índice como verdad: lee el TEXTO de cada frase normativa del reglamento (re-extraído en memoria; no se guarda en el repo) y busca, en el código fuente de todas las pruebas (audit/*.js), huellas textuales de esa regla:
//   A «cita»: una secuencia de ≥6 palabras consecutivas de la frase aparece literal en alguna prueba (la prueba transcribe la regla).
//   B «términos»: ≥60 % de las palabras distintivas (≥5 letras, números, sin vocabulario común) de la frase aparecen en UNA misma prueba que además cita la sección (x.y) de la frase.
//   C «solo sección»: alguna prueba cita la sección x.y pero ningún contenido de la frase aparece.
//   D «sin rastro»: ninguna prueba cita ni la sección ni el contenido.
// Salida: tabla por sección y la lista de frases en C/D (audit/indice/vigilancia_sin_rastro.json, solo inicio+huella). El oráculo falla si una frase que antes tenía huella (A/B) pasa a C/D, o si cambia el nº de frases (trinquete: indice/base73.json). 
//   node audit/gh_oracle73.js [--actualizar] | --selftest
const fs=require('fs'),path=require('path'),cp=require('child_process');
const PDF='/home/claude/aos/documentos/reglas/AoS_Reglas_Core_Advanced_Spearhead_67pags.pdf',EX=path.join(__dirname,'indice','extraer.py'),IDX=path.join(__dirname,'indice','indice_reglas.json'),BASE=path.join(__dirname,'indice','base73.json'),OUT=path.join(__dirname,'indice','vigilancia_sin_rastro.json');
const STOP=new Set('which their there where would about other these those other being after before while under could should unit units model models than then that this with from have each also into only must when your they them been were will more most some such within make made used using using'.split(' '));
const norm=t=>t.toLowerCase().replace(/[\u00ad]/g,'').replace(/[’‘]/g,"'").replace(/[^a-z0-9+\-"']+/g,' ').trim();
function corpus(){const files=fs.readdirSync(__dirname).filter(f=>/^gh_oracle\d+\.js$/.test(f)&&f!=='gh_oracle73.js');const C=[];for(const f of files){const raw=fs.readFileSync(path.join(__dirname,f),'utf8');const t=norm(raw);const w=t.split(' ');C.push({f,t,w,secs:new Set((raw.match(/\b\d{1,2}\.\d(?:\.\d)?\b/g)||[]))});}return C;}
function indexar(C){const sh=new Set();for(const c of C)for(let i=0;i+6<=c.w.length;i++)sh.add(c.w.slice(i,i+6).join(' '));return sh;}
function clasificar(s,sec,C,SH){const w=norm(s.txt).split(' ').filter(x=>x);const num=(sec.match(/^\d{1,2}\.\d(?:\.\d)?/)||[''])[0];
 for(let i=0;i+6<=w.length;i++)if(SH.has(w.slice(i,i+6).join(' ')))return 'A';
 const dist=[...new Set(w.filter(x=>(x.length>=5&&!STOP.has(x))||/\d/.test(x)))];
 if(dist.length>=3&&num){for(const c of C){if(!c.secs.has(num))continue;let k=0;for(const d of dist)if(c.t.includes(d))k++;if(k/dist.length>=0.6)return 'B';}}
 if(num&&C.some(c=>c.secs.has(num)))return 'C';return 'D';}
function extraer(){const tmp='/tmp/frases_x73.json';const r=cp.spawnSync('python3',['-I',EX,PDF,tmp],{encoding:'utf8',env:{...process.env,AOS_TXT:'1'}});if(r.status!==0)throw new Error('extracción falló: '+(r.stderr||'').slice(-200));return JSON.parse(fs.readFileSync(tmp,'utf8'));}
const ANC=(()=>{try{return new Set([].concat(...Object.values(JSON.parse(fs.readFileSync(path.join(__dirname,'indice','anclas74.json'),'utf8')))));}catch(e){return new Set();}})();
function matriz(sent,idx,C,SH){const est=new Map(idx.map(x=>[x.p+':'+x.h,x.estado]));const res=[];for(const s of sent){const e=est.get(s.p+':'+s.h);if(e!=='cubierta')continue;res.push({k:s.p+':'+s.h,sec:s.sec,p:s.p,ini:s.ini,c:ANC.has(s.p+':'+s.h)?'A':clasificar(s,s.sec,C,SH),anc:ANC.has(s.p+':'+s.h)});}return res;}
function main(){const act=process.argv.includes('--actualizar');const C=corpus(),SH=indexar(C),idx=JSON.parse(fs.readFileSync(IDX,'utf8'));const M=matriz(extraer(),idx,C,SH);
 const tot={A:0,B:0,C:0,D:0};const sec={};for(const m of M){tot[m.c]++;const s=sec[m.sec]=sec[m.sec]||{A:0,B:0,C:0,D:0};s[m.c]++;}
 console.log(`Oráculo 73: ${M.length} frases normativas «cubiertas» cruzadas con ${C.length} pruebas.`);console.log(`  Con ANCLA propia (oráculo 74, aserción numérica): ${M.filter(m=>m.anc).length}`);console.log(`  A cita literal: ${tot.A} · B términos+sección: ${tot.B} · C solo sección: ${tot.C} · D sin rastro: ${tot.D}`);
 const peor=Object.entries(sec).map(([k,v])=>[k,v.C+v.D,v.A+v.B+v.C+v.D]).sort((a,b)=>b[1]-a[1]).slice(0,12);console.log('Secciones con más frases sin huella (C+D / total):');peor.forEach(([k,n,t])=>console.log(`  ${k}: ${n}/${t}`));
 const sin=M.filter(m=>m.c==='C'||m.c==='D');fs.writeFileSync(OUT,JSON.stringify(sin.map(m=>({k:m.k,sec:m.sec,p:m.p,ini:m.ini,c:m.c}))));
 const con=new Set(M.filter(m=>m.c==='A'||m.c==='B').map(m=>m.k));
 if(act||!fs.existsSync(BASE)){fs.writeFileSync(BASE,JSON.stringify({n:M.length,conHuella:[...con]}));console.log('Línea base escrita: '+con.size+' frases con huella.');}
 const base=JSON.parse(fs.readFileSync(BASE,'utf8'));const v=[];const ahora=new Map(M.map(m=>[m.k,m.c]));
 if(M.length!==base.n)v.push(`el nº de frases cubiertas cambió (${base.n} → ${M.length}): ejecutar con --actualizar tras revisarlo`);
 for(const k of base.conHuella){const c=ahora.get(k);if(!c)v.push('frase con huella ya no está cubierta: '+k);else if(c==='C'||c==='D')v.push('frase que tenía huella en alguna prueba ya no la tiene: '+k);}
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(v.length){console.log('VIOLACIONES ('+v.length+'):');v.slice(0,20).forEach(x=>console.log('  '+x));process.exit(1);}console.log('Sin violaciones (trinquete: ninguna frase vigilada ha perdido su huella).');}
const LIMITS=['La etiqueta de sección es la última cabecera numerada vista en el PDF: en la parte de Spearhead (págs. 52+) y en las listas de ejércitos la cabecera persiste (p. ej. «7.0 Reinforcements» agrupa 334 frases de varias páginas) y los números x.y chocan con los del Core, de modo que B y C allí son menos fiables; las erratas y composiciones de ejército se vigilan con los oráculos 16, 17 y 26 por datos, no por texto.','Es una medida de HUELLA TEXTUAL, no de verificación: que una prueba cite o contenga los términos de una frase no prueba que la compruebe correctamente (eso lo hacen sus mutantes y los oráculos 2–5, 10, 67–70); y una frase vigilada con otras palabras (paráfrasis, números en tablas) aparece como C/D (falsos negativos).','B puede dar falsos positivos: una prueba larga que cita la sección y repite por casualidad el 60 % de las palabras distintivas.','Las frases en C y D (lista en indice/vigilancia_sin_rastro.json) son el trabajo pendiente de anclaje: para cada una hay que escribir una aserción propia o justificar por qué es no normativa.','Solo se miran las pruebas audit/gh_oracle*.js (no las simulaciones sim_test ni los tests de la UI) y solo el reglamento principal; la FAQ de abril la cubre el oráculo 70 con su propia tabla.','El trinquete solo evita retrocesos: una frase nueva en C/D no falla hasta que se decida su tratamiento.'];
function selftest(){let ok=true;const C=corpus(),SH=indexar(C);const t=(n,c)=>{console.log((c?'✔ ':'✘ ')+n);if(!c)ok=false;};
 const f=(txt,sec)=>clasificar({txt},sec,C,SH);
 const lit=C[5].w.slice(200,215).join(' ');t('A: frase copiada de una prueba',f(lit+'.','19.0 Strike')==='A');
 t('D: frase sin relación y sección sin pruebas',f('Zorblax quuxification frobnicates grommets entirely unrelated nonsense words here.','99.9 Nada')==='D');
 t('C: sección citada pero contenido ajeno',f('Zorblax quuxification frobnicates grommets entirely unrelated nonsense words here.','19.0 X')==='C');
 const dist=['strike','alternate','players','picks','strike-first'];const c2={...C[0],t:'strike alternate players picks strike-first strike-last 19.0',secs:new Set(['77.7'])};
 t('B: términos y sección en una misma prueba',clasificar({txt:'Strike alternate players picks strike-first whatever happens.'},'77.7 X',[c2],new Set())==='B');
 t('quitar la prueba que citaba la frase la degrada',clasificar({txt:lit},'19.0 X',C.filter((_,i)=>i!==5),indexar(C.filter((_,i)=>i!==5)))!=='A'||C.filter((_,i)=>i!==5).some(c=>c.t.includes(lit)));
 const real=extraer();t('extracción real con texto ('+real.length+' frases con txt)',real.length>2000&&real.every(x=>x.txt));
 console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();else main();
