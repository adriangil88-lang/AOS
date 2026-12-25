'use strict';
// ORÁCULO 72 — ÍNDICE FRASE A FRASE DE LAS TRES FUENTES QUE EL ORÁCULO 66 NO CUBRÍA: FAQ/erratas de abril 2026 (283 frases), Spearhead Reference (108) y Spearhead Doubles (93).
// Como el 66: re-extrae cada PDF, compara huellas con indice/indice_extra.json (frase nueva o distinta ⇒ error), valida estados, comprueba que cada oráculo citado existe, y se autoprueba con 8 corrupciones. Estados: cubierta / no_normativa / fuera_alcance (con nota).
//   node audit/gh_oracle72.js | --selftest
const fs=require('fs'),path=require('path'),cp=require('child_process');
const IDX=path.join(__dirname,'indice','indice_extra.json'),EX=path.join(__dirname,'indice','extraer.py'),DIR='/home/claude/aos/documentos/reglas/';
const ESTADOS=new Set(['cubierta','no_normativa','fuera_alcance']);
const LIMITS=['La asignación a oráculos es por sección/página (FAQ) o por bloque de reglas (Reference), no por frase: una frase «cubierta» está vigilada por los oráculos de su sección, no necesariamente por una aserción propia.',
 'Las 118 frases de erratas por ejército (págs. 1–5 de abril) se vigilan con los oráculos 16 (texto/tiempos/keywords/composición contra data/*.json) y 26 (anclas numéricas); las erratas de ejércitos o habilidades sin implementación en Spearhead (Aurelias, Shroudcage Fragment, Cloying Quagmire, Knightly Exemplar, Step Into the Storm, Quenching the Flames, Sniper-master, Prophecy of Shelter, Endless Dance, Deploy Regiment, mid-climb) están declaradas en el oráculo 70 (estado N).',
 'Spearhead Doubles (2 contra 2, 93 frases) NO está implementado: fuera de alcance por decisión de diseño (producto 1 contra 1 contra la IA); si se pidiera, habría que añadir prioridades por equipo, despliegue 2v2 y condiciones de victoria propias.',
 'Las frases de la Reference que repiten el Core se vigilan por los oráculos del Core (2, 7, 8, 9, 10, 11, 55–58, 64, 67, 69, 70); el texto de las cartas de táctica y de los battleplans no está en estos PDFs (oráculos 6, 61–65).',
 'El estado «no_normativa» (22 de la Reference, 2 de la FAQ) son encabezados, palabras clave, nombres de fase y copyright; no cambian reglas.'];
const FUENTES=[['AoS_Actualizaciones_Reglas_Abril_2026.pdf',283],['Spearhead_Reference_2pags.pdf',108],['Spearhead_Doubles_rules.pdf',93]];
function reextraer(){const out=[];for(const [pdf] of FUENTES){const tmp='/tmp/frases_x72.json';const r=cp.spawnSync('python3',['-I',EX,DIR+pdf,tmp],{encoding:'utf8'});if(r.status!==0)throw new Error('extracción falló '+pdf+': '+(r.stderr||'').slice(-200));for(const x of JSON.parse(fs.readFileSync(tmp,'utf8')))out.push({...x,pdf});}return out;}
function auditar(idx,nuevo,ex){const v=[];ex=ex||(n=>fs.existsSync(path.join(__dirname,'gh_oracle'+n+'.js')));
 const cnt=(a)=>{const m=new Map();for(const x of a){const k=x.pdf+'|'+x.p+':'+x.h;m.set(k,(m.get(k)||0)+1);}return m;};const hs=cnt(idx),hn=cnt(nuevo);
 for(const [k,n] of hn)if((hs.get(k)||0)!==n)v.push('FRASE nueva o distinta en el PDF: '+k+' ('+(nuevo.find(x=>x.pdf+'|'+x.p+':'+x.h===k)||{}).ini+')');
 for(const [k,n] of hs)if((hn.get(k)||0)!==n)v.push('FRASE del índice que ya no está en el PDF: '+k);
 for(const x of idx){if(!ESTADOS.has(x.estado))v.push('estado inválido '+x.pdf+' '+x.p+':'+x.h+' = '+x.estado);
  if(x.estado==='cubierta'){if(!x.orac||!x.orac.length)v.push('cubierta sin oráculo: '+x.p+':'+x.h);else for(const o of x.orac)if(!ex(o))v.push('oráculo citado inexistente '+o+' ('+x.p+':'+x.h+')');}
  if((x.estado==='fuera_alcance'||x.estado==='no_normativa')&&!x.nota)v.push('sin nota: '+x.p+':'+x.h);}
 for(const [pdf,n] of FUENTES){const c=idx.filter(x=>x.pdf===pdf).length;if(c!==n)v.push(`${pdf}: ${c} frases en el índice, se esperaban ${n}`);}
 return v;}
function main(){const idx=JSON.parse(fs.readFileSync(IDX,'utf8'));const v=auditar(idx,reextraer());const c={};for(const x of idx){const k=x.pdf.slice(0,16)+' · '+x.estado;c[k]=(c[k]||0)+1;}
 console.log('Oráculo 72: '+idx.length+' frases indexadas de 3 PDFs.');for(const k in c)console.log('  '+k+': '+c[k]);
 {const cit=new Map();for(const x of idx)if(x.estado==='cubierta')for(const o of x.orac)cit.set(o,(cit.get(o)||0)+1);const amplio=o=>cit.get(o)>6;let propias=0,soloAmplias=0,c=0;for(const x of idx)if(x.estado==='cubierta'){c++;if(x.orac.some(o=>!amplio(o)))propias++;else soloAmplias++;}
  console.log(`Medida de anclaje: de ${c} frases «cubiertas», ${propias} tienen al menos un oráculo específico (citado por ≤6 frases) y ${soloAmplias} dependen SOLO de oráculos amplios (citados por >6 frases). Ninguna frase tiene aún una aserción propia registrada (ancla prueba#etiqueta): límite declarado.`);}
console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(v.length){console.log('VIOLACIONES ('+v.length+'):');v.slice(0,20).forEach(x=>console.log('  '+x));process.exit(1);}console.log('Sin violaciones.');}
function selftest(){const idx=JSON.parse(fs.readFileSync(IDX,'utf8'));const nuevo=idx.map(x=>({...x}));let ok=true;
 const base=auditar(idx,nuevo);if(base.length){console.log('✘ base no limpia: '+base[0]);ok=false;}
 const cl=a=>a.map(x=>({...x}));const T=[
  ['frase nueva en el PDF',()=>auditar(idx,nuevo.concat([{...nuevo[0],h:'deadbeef0000'}]))],
  ['frase del índice que desaparece',()=>auditar(idx,nuevo.slice(1))],
  ['frase modificada',()=>{const n=cl(nuevo);n[5].h='0badc0de0000';return auditar(idx,n);}],
  ['estado inválido',()=>{const i=cl(idx);i[3].estado='quizá';return auditar(i,nuevo);}],
  ['cubierta sin oráculo',()=>{const i=cl(idx);const k=i.findIndex(x=>x.estado==='cubierta');i[k].orac=[];return auditar(i,nuevo);}],
  ['oráculo citado inexistente',()=>{const i=cl(idx);const k=i.findIndex(x=>x.estado==='cubierta');i[k].orac=['999'];return auditar(i,nuevo);}],
  ['fuera de alcance sin nota',()=>{const i=cl(idx);const k=i.findIndex(x=>x.estado==='fuera_alcance');delete i[k].nota;return auditar(i,nuevo);}],
  ['un PDF pierde frases en el índice',()=>{const i=cl(idx).filter((x,k)=>!(x.pdf.startsWith('Spearhead_Ref')&&k%9===0));return auditar(i,nuevo.filter(x=>idx.indexOf(x)<0||true).filter((x,k)=>!(x.pdf.startsWith('Spearhead_Ref')&&k%9===0)));}]];
 for(const [n,f] of T){const d=f().length>0;console.log((d?'✔ ':'✘ ')+'detecta '+n);if(!d)ok=false;}
 // además: la extracción real coincide con el índice
 const real=auditar(idx,reextraer());console.log((real.length===0?'✔ ':'✘ ')+'extracción real = índice'+(real.length?' '+real[0]:''));if(real.length)ok=false;
 console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();else main();
