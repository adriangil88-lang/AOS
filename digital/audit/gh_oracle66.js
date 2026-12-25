'use strict';
// ORÁCULO 66 — ÍNDICE FRASE A FRASE DEL REGLAMENTO OFICIAL (Core + Advanced + Spearhead, PDF de 67 págs.) — skill verificacion-exactitud-reglas, paso 1.
// Comprueba SIN intervención humana: (1) el PDF no ha cambiado (se re-extraen las frases y se comparan huellas con audit/indice/indice_reglas.json: una frase nueva o distinta da error);
// (2) toda frase tiene un estado válido (cubierta | no_normativa | revisar | fuera_alcance); (3) toda frase 'cubierta' cita oráculos que EXISTEN; (4) 'fuera_alcance' y 'revisar' quedan LISTADOS como límite (no se ocultan);
// (5) el propio índice detecta sus corrupciones (autoprueba con mutantes). El estado 'cubierta' es de SECCIÓN (el oráculo citado vigila la sección), no por frase: se declara como límite.
//   node audit/gh_oracle66.js | --selftest
const fs=require('fs'),path=require('path'),cp=require('child_process');
const IDX=path.join(__dirname,'indice','indice_reglas.json');const EX=path.join(__dirname,'indice','extraer.py');
const PDF='/home/claude/aos/documentos/reglas/AoS_Reglas_Core_Advanced_Spearhead_67pags.pdf';
const ESTADOS=new Set(['cubierta','no_normativa','revisar','fuera_alcance']);
function reextraer(){const tmp='/tmp/frases_reext.json';const r=cp.spawnSync('python3',['-I',EX,PDF,tmp],{encoding:'utf8'});if(r.status!==0)throw new Error('extracción falló: '+(r.stderr||'').slice(-200));return JSON.parse(fs.readFileSync(tmp,'utf8'));}
function auditar(idx,nuevo,oraculosExisten){const v=[];
 const ex=oraculosExisten||(n=>fs.existsSync(path.join(__dirname,'gh_oracle'+n+'.js')));
 const hs=new Map();for(const x of idx){const k=x.p+':'+x.h;hs.set(k,(hs.get(k)||0)+1);}
 const hn=new Map();for(const x of nuevo){const k=x.p+':'+x.h;hn.set(k,(hn.get(k)||0)+1);}
 for(const [k,n] of hn){if((hs.get(k)||0)!==n)v.push('FRASE NUEVA o distinta en el PDF: '+k+' ('+(nuevo.find(x=>x.p+':'+x.h===k)||{}).ini+')');}
 for(const [k,n] of hs){if((hn.get(k)||0)!==n)v.push('FRASE del índice que ya no está en el PDF: '+k);}
 for(const x of idx){if(!ESTADOS.has(x.estado))v.push('estado inválido en '+x.p+':'+x.h+' = '+x.estado);
  if(x.estado==='cubierta'){if(!x.orac||!x.orac.length)v.push('cubierta sin oráculo: '+x.p+':'+x.h);else for(const o of x.orac)if(!ex(o))v.push('oráculo citado inexistente: '+o+' ('+x.p+':'+x.h+')');}
  if((x.estado==='revisar'||x.estado==='fuera_alcance')&&!x.nota)v.push('sin nota: '+x.p+':'+x.h);}
 return v;}
function resumen(idx){const c={};for(const x of idx){c[x.estado]=(c[x.estado]||0)+1;}const rev={};for(const x of idx)if(x.estado==='revisar'||x.estado==='fuera_alcance'){const k=x.parte+' · '+x.nota;rev[x.estado+' | '+k]=(rev[x.estado+' | '+k]||0)+1;}return {c,rev};}
const LIMITS=['Las frases del glosario (págs. 60–65) heredan el estado de la sección que citan al final de cada entrada (Core x.y → estado de esa sección; Magic y Army Composition → fuera de alcance; Command Models → fuera de alcance), y las de Spearhead (págs. 52–58) se mapean por página; no hay una prueba por entrada del glosario.','Se declaran fuera de alcance (no implementados a propósito, Spearhead dice que no se usan, p.50): módulo de Magia (miscast, unbind, manifestaciones), Command Models, composición de ejército; los comandos avanzados se implementan como módulo opcional (cp.js). Una comprobación del oráculo vigila que el PDF siga diciéndolo.','El estado «cubierta» es POR SECCIÓN (el oráculo citado vigila esa sección del reglamento), no una prueba anclada a cada frase; el contraste frase a frase real se hace sección a sección y se anota en PROGRESO.md. Las frases «revisar» son la lista de trabajo pendiente y «fuera_alcance» lo no implementado por decisión (construcción de ejército).','La división en frases es heurística (puntuación y viñetas) sobre bloques de PyMuPDF ordenados por columnas: una frase puede partirse o unirse, pero cualquier cambio del PDF cambia las huellas y se detecta.','«no_normativa» se decide por heurística (frases cortas sin verbo normativo) y por sección (portada, flavor, listas de ejércitos); no hay revisión humana frase a frase de esas ~750.','El texto completo del reglamento no se guarda en el repositorio (solo huella y 9 primeras palabras).'];
function hechosPDF(){ // afirmaciones del PDF de las que depende una clasificación (si el PDF dejara de decirlo, falla)
 const r=cp.spawnSync('pdftotext',[PDF,'-'],{encoding:'utf8',maxBuffer:1<<26});const t=(r.stdout||'').replace(/\s+/g,' ').replace(/[\u00ad\ufb01\ufb02\ufb00]/g,m=>({'\ufb01':'fi','\ufb02':'fl','\ufb00':'ff'}[m]||''));const v=[];
 if(!/Magic module in the Advanced Rules is not used in Spearhead/.test(t))v.push('el PDF ya no dice que el módulo de Magia no se usa en Spearhead (p.50): revisar adv_magia');
 if(!/no unbinding rolls and no chance of miscasts/.test(t))v.push('el PDF ya no dice «no unbinding rolls and no chance of miscasts»');
 if(!/You don.t need the Advanced Rules to use this battlepack/.test(t))v.push('el PDF ya no dice que Spearhead no necesita las Reglas Avanzadas (p.50): revisar adv_*');
 return v;}
function main(){const idx=JSON.parse(fs.readFileSync(IDX,'utf8'));const nuevo=reextraer();const v=auditar(idx,nuevo).concat(hechosPDF());const r=resumen(idx);
 console.log(`Oráculo 66: ${idx.length} frases indexadas; estados ${JSON.stringify(r.c)}`);console.log('Trabajo pendiente / fuera de alcance (listado):');for(const [k,n] of Object.entries(r.rev).sort())console.log('  '+n+'  '+k);

 {const cit=new Map();for(const x of idx)if(x.estado==='cubierta')for(const o of x.orac)cit.set(o,(cit.get(o)||0)+1);const amplio=o=>cit.get(o)>6;let propias=0,soloAmplias=0,c=0;for(const x of idx)if(x.estado==='cubierta'){c++;if(x.orac.some(o=>!amplio(o)))propias++;else soloAmplias++;}
  console.log(`Medida de anclaje: de ${c} frases «cubiertas», ${propias} tienen al menos un oráculo específico (citado por ≤6 frases) y ${soloAmplias} dependen SOLO de oráculos amplios (citados por >6 frases). Ninguna frase tiene aún una aserción propia registrada (ancla prueba#etiqueta): límite declarado.`);}
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(v.length){console.log('VIOLACIONES ('+v.length+'):');v.slice(0,40).forEach(x=>console.log('  '+x));process.exit(1);}console.log('Sin violaciones.');}
function selftest(){const idx=JSON.parse(fs.readFileSync(IDX,'utf8'));const nuevo=idx.map(x=>({p:x.p,h:x.h,ini:x.ini}));const out=[];
 out.push(['índice sano sin violaciones',auditar(idx,nuevo).length===0]);
 const m=(n,f)=>{const i2=JSON.parse(JSON.stringify(idx));let n2=nuevo.map(x=>({...x}));const r=f(i2,n2)||{};out.push(['detecta '+n,auditar(r.idx||i2,r.nuevo||n2,r.ex).length>0]);};
 m('una frase nueva en el PDF',(i,n)=>{n.push({p:9,h:'deadbeef0000',ini:'frase nueva'});});
 m('una frase modificada en el PDF',(i,n)=>{n[100].h='000000000000';});
 m('una frase que desaparece del PDF',(i,n)=>{n.splice(200,1);});
 m('un estado inválido',(i)=>{i[10].estado='ok';});
 m('una frase cubierta sin oráculos',(i)=>{const j=i.findIndex(x=>x.estado==='cubierta');i[j].orac=[];});
 m('un oráculo citado que no existe',(i)=>{const j=i.findIndex(x=>x.estado==='cubierta');i[j].orac=[9999];});
 m('un «fuera_alcance» sin nota',(i)=>{const j=i.findIndex(x=>x.estado==='fuera_alcance');i[j].nota='';});
 m('una frase duplicada en el índice',(i)=>{i.push({...i[5]});});
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();else main();
