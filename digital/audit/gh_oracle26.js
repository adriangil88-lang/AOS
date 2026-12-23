// ORÁCULO 26 — ANCLA NUMÉRICA POR HABILIDAD (estático, independiente de las partidas y del motor en ejecución).
// Para CADA habilidad del PDF (rasgos, regimientos, mejoras y habilidades de unidad de los 55 ejércitos) localiza su BLOQUE en engine/manual/NN.js
// (desde el comentario «// Nombre — …» hasta el siguiente comentario de cabecera, sin comentarios) más las definiciones auxiliares que ese bloque usa,
// y exige que cada cantidad normativa del texto aparezca como literal en ese bloque: distancias N", umbrales N+, daños mortales «N mortal»,
// tiradas D3/D6/2D6 y bonificadores «add/subtract N». Es más estricto que la ancla débil del oráculo 18 (que mira el manual entero y sólo 46–55).
//   node audit/gh_oracle26.js            (informe)     node audit/gh_oracle26.js --selftest (cambia literales en los manuales y exige detección)
const fs=require('fs'),path=require('path');
const D=path.join(__dirname,'../data'),M=path.join(__dirname,'../engine/manual');
const LIMITS=[
 'ANCLA, no prueba de lógica: comprueba que cada número normativo del texto aparece como literal en el bloque (o en una definición auxiliar que el bloque usa), no que se aplique donde corresponde; la lógica la vigilan los oráculos 19–25.',
 'El bloque se delimita por los comentarios de cabecera «// Nombre — …» que llevan los manuales; si una habilidad se implementa en otro sitio (motor, dispatch, otra regla) el oráculo lo ve como «sin bloque» o con la cantidad ausente; esos casos están en EXENCIONES con su motivo y su comprobación dirigida.',
 'Cantidades que el texto da en palabras («one», «double»), «add 1» sin distancia y tiradas «D6» que el manual obtiene por helpers (g.chant, g.rng.d6 con otro nombre) no se anclan: sólo se anclan N", N+, «N mortal», «add/subtract N» y D3/D6/2D6 cuando el bloque llama a un d3/d6.',
 'Autoprueba: hasta 6 habilidades por ejército (312 mutaciones en total) cambian su literal por 97 en el fichero del manual y deben detectarse; las 19 cuyo literal (casi siempre un «1») también está en una definición auxiliar del bloque son EQUIVALENTES declarados.',
 'Sólo cubre cantidades escritas con dígitos; las 21 exentas llevan su ancla dirigida en el motor (si el código cambia y la ancla deja de coincidir, vuelven a ser violación).',
 'No se compara con partidas físicas reales (no hay registros de mesa).'
];
// Exenciones revisadas una a una (clave «NN Nombre → cantidad»): la cantidad está implementada FUERA del bloque, por el motivo indicado.
const EXEN={};
// ex(clave, archivo del motor (relativo a engine/), expresión que DEBE aparecer en él, motivo). La exención es una ancla dirigida: si la expresión desaparece, vuelve a ser violación.
const ex=(k,file,re,why)=>{EXEN[k]={file,re,why};};
ex('10 Ulguan Cloak → 12','game.js',/cloak&&G\.gap\(a,b\)>12/,'la invisibilidad a >12" la aplica el cálculo de visibilidad del motor (fx «cloak»)');
ex('30 Covered in Mud → 12','game.js',/cloak&&G\.gap\(a,b\)>12/,'ídem: fx «cloak» en el cálculo de visibilidad');
ex('11 Crypt Horrors:Holy Blades of Bone → 1','manual/11.js',/if\(g\.rng\.d6\(\)>=5\)k\+\+;?[^]*?g\.mortal\(t,k,u\)/,'1 daño mortal por cada 5+: k++ por tirada y g.mortal(t,k)');
ex('23 Putrid Blightkings:Relentless Attackers → 1','manual/23.js',/g\.rng\.d6\(\)>t\.hp\)k\+\+/,'1 daño mortal por tirada que supera la Health: k++');
ex('47 Lady of the Wheel → 1','manual/47.js',/g\.rng\.d6\(\)>=5\)n\+\+/,'1 daño mortal por cada 5+: n++');
ex('12 Awaken the Runes → D6','manual/12.js',/let roll=g\.rng\.d6\(\)[^]*?if\(roll===6\)RUNES\[r\]\[1\]/,'tirada de activación D6; 6 = efecto mejorado');
ex('15 Temptations of Slaanesh → 5','manual/15.js',/OBLIVIOUS INDULGENCE[^]*?ward/i,'OBLIVIOUS INDULGENCE: WARD (5+) a 24+ PD; el 5+ está en la tabla de PD del manual');
ex('16 War Despot:Black-hearted Conqueror → 6','manual/16.js',/wh\(u,d,6\+3\*raw\(d\)\)/,'«wholly within 6" … add 3" por cada DPP» implementado en boosted()');
ex('16 War Despot:Black-hearted Conqueror → 3','manual/16.js',/wh\(u,d,6\+3\*raw\(d\)\)/,'ídem');
ex('22 Scattered to the Winds → 1','manual/22.js',/v:\(\)=>gen\(\)&&G\.unitGap\(e,gen\(\)\)<=6\?-g\.rideCount\[owner\]:0/,'«1 por cada habilidad RIDE THE HURRICANE»: -rideCount');
ex('28 Longstrider → 6','manual/28.js',/gen\(\)\.mv=8/,'el «6"» del texto es el valor que se sustituye; se fija Move 8');
ex('30 Egomaniak → 4','game.js',/egomaniak[^]*?d6\(\)>=4/,'tirada 4+ en la asignación de daño del motor');
ex('35 Venomite Swarm → 2','manual/35.js',/const r=g\.rng\.d3\(\);if\(r===1\)gen\(\)\.tokens\.venom=0;else g\.mortal\(t,r,gen\(\)\)/,'D3: 1 retira la ficha; 2+ = daño mortal igual a la tirada');
ex('37 Warp Lightning Cannon:Warp Lightning Blast → 1','game.js',/hitMortal',ctx\)\.has\)\{pool\+=1/,'cada impacto = 1 daño mortal (pool+=1)');
ex('40 Lanky Git → 2D6','turn.js',/nd=Math\.max\(1,2\+\(xd>0\?Math\.min\(1,xd\):xd\)\)/,'chargeDice +1 ⇒ 3 dados en lugar de 2');
ex('41 Death\'s Descent → 6','manual/41.js',/spot\(u,u\.n0,6,false\)/,'«más de 6" de todas las unidades enemigas» en la llegada Swoop Down');
ex('42 The Unquiet Dead → 3','manual/42.js',/<=3\)&&f\.every\(e=>G\.unitGap\(t,e\)>6\)/,'The Rising Dead: borde ≤3" y >6" de enemigos');
ex('42 The Unquiet Dead → 6','manual/42.js',/<=3\)&&f\.every\(e=>G\.unitGap\(t,e\)>6\)/,'ídem');
ex('44 Scions of the Storm → 6','manual/44.js',/unitGap\(t,e\)>6/,'Lightning-Strike Arrival: >6" de enemigos');
ex('45 Walkers of the Hidden Paths → 6','manual/45.js',/f\.every\(e=>G\.unitGap\(t,e\)>6\)/,'recolocación a >6" de enemigos');
ex('47 Step to It! → 6','turn.js',/if\(u\._atd\)\{u\._atd=false;r=6;\}/,'sin tirada de carrera: +6" (r=6)');
const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
function analiza(nn,srcText,d){
  const out=[];const src=srcText.split('\n');
  const isHead=l=>/^\s*\/\/ (.+?) — /.test(l);
  const defs={};src.forEach(l=>{const m=/^\s*(?:const|let|function)\s+([A-Za-z_$][\w$]*)/.exec(l);if(m&&!isHead(l))defs[m[1]]=l.replace(/\/\/.*$/,'');});
  const heads=[];src.forEach((l,i)=>{if(isHead(l))heads.push({i,h:norm(/^\s*\/\/ (.+?) — /.exec(l)[1]+' '+l)});});
  const blockLines=h=>{let j=h.i+1,seen=false,r=[];for(;j<src.length;j++){const l=src[j];if(/^\s*\/\//.test(l)){if(seen&&isHead(l))break;continue;}if(l.trim())seen=true;r.push(j);}return r;};
  const blockOf=h=>blockLines(h).map(j=>src[j].replace(/\/\/.*$/,'')).join('\n');
  const abil=[];for(const a of [].concat(d.traits||[],d.regiment||[],d.enh||[]))abil.push([a.n,a.text||'']);for(const u of d.units)for(const a of u.abil||[])abil.push([u.n+':'+a.n,a.text||'']);
  let n=0,sinBloque=[],fallos=[],muta=[];
  for(const [nom,T] of abil){n++;const nm=norm(nom.split(':').pop());
    const hs=heads.filter(h=>h.h.includes(nm));
    if(!hs.length){sinBloque.push(nn+' '+nom);continue;}
    let code=hs.map(blockOf).join('\n');
    // definiciones auxiliares usadas (2 niveles)
    let defsAdd='';
    for(let r=0;r<2;r++){const ids=new Set(code.match(/[A-Za-z_$][\w$]*/g)||[]);for(const k of Object.keys(defs))if(ids.has(k)&&!code.includes(defs[k])){code+='\n'+defs[k];defsAdd+='\n'+defs[k];}}
    const need=new Set();let m;const re=/(\d+)"|\b(\d)\+|(\d+) mortal|\b(?:add|subtract|Add|Subtract) (\d+)\b(?!")|\b(2?D[36])\b/g;
    while((m=re.exec(T))){need.add(m[1]||m[2]||m[3]||m[4]||m[5]);}
    for(const v of need){let ok;if(/D[36]/.test(v)){const dd=v.slice(-2).toLowerCase();ok=new RegExp(dd+'\\b|\\b'+dd[1]+'\\b|d6\\(\\)|chant|cast|roll','i').test(code);}else ok=new RegExp('(?<![\\d.])'+v+'(?![\\d])').test(code);
      if(!ok)fallos.push(`${nn} ${nom} → ${v}`);else if(!/D[36]/.test(v)){const L=hs.flatMap(blockLines).filter(j=>new RegExp('(?<![\\d.])'+v+'(?![\\d])').test(src[j].replace(/\/\/.*$/,'')));if(L.length)muta.push({nom,v,L,viaDef:new RegExp('(?<![\\d.])'+v+'(?![\\d])').test(defsAdd)});}}
  }
  return {n,sinBloque,fallos,muta};
}
function suite(){let tot=0,sb=[],fl=[];for(const f of fs.readdirSync(D).filter(f=>/^\d\d_/.test(f))){const nn=f.slice(0,2);const r=analiza(nn,fs.readFileSync(path.join(M,nn+'.js'),'utf8'),JSON.parse(fs.readFileSync(path.join(D,f),'utf8')));tot+=r.n;sb.push(...r.sinBloque);fl.push(...r.fallos);}return {tot,sb,fl};}
module.exports={analiza,suite};
if(require.main===module){
 const r=suite();const chk=x=>{const e=EXEN[x];if(!e)return false;try{return e.re.test(fs.readFileSync(path.join(__dirname,'..','engine',e.file),'utf8'));}catch(_){return false;}};
 const ex1=r.fl.filter(chk),V=r.fl.filter(x=>!chk(x));
 const huerf=Object.keys(EXEN).filter(k=>!r.fl.includes(k));
 console.log(`Oráculo 26: ${r.tot} habilidades del PDF (55 ejércitos); ${r.tot-r.sb.length} con bloque en el manual; ${r.sb.length} sin bloque; ${r.fl.length} cantidades no ancladas (${ex1.length} exentas, ${V.length} sin explicar).`);
 let selfFail=0;
 if(process.argv.includes('--selftest')){
  // AUTOPRUEBA EXHAUSTIVA: para cada ejército se estropea, en el FICHERO del manual, el literal anclado de hasta 6 habilidades (cambia N por 97 en la línea del bloque
  // que lo contiene) y se exige que esa habilidad pase a incumplir. Se cuentan las mutaciones aplicadas y las detectadas.
  const files=fs.readdirSync(D).filter(f=>/^\d\d_/.test(f));let apl=0,det=0;const nodet=[],equiv=[];
  for(const f of files){const nn=f.slice(0,2);const orig=fs.readFileSync(path.join(M,nn+'.js'),'utf8');const d=JSON.parse(fs.readFileSync(path.join(D,f),'utf8'));
   const base=analiza(nn,orig,d);const seen=new Set();let k=0;
   for(const mu of base.muta){if(k>=6)break;if(seen.has(mu.nom))continue;seen.add(mu.nom);if(mu.viaDef){equiv.push(`${nn} ${mu.nom} (${mu.v})`);continue;}const lines=orig.split('\n');const re=new RegExp('(?<![\\d.])'+mu.v+'(?![\\d])','g');
    for(const L of mu.L){const [c,cm]=lines[L].split(/(?=\/\/)/,2);lines[L]=c.replace(re,'97')+(cm||'');}const res=analiza(nn,lines.join('\n'),d);k++;apl++;
    if(res.fallos.some(x=>x.startsWith(nn+' '+mu.nom+' → '))||res.fallos.length>base.fallos.length)det++;else nodet.push(`${nn} ${mu.nom} (${mu.v})`);}}
  console.log(`  autoprueba exhaustiva: ${apl} mutaciones en ficheros de manual, ${det} detectadas`+(nodet.length?` · NO detectadas: ${nodet.join('; ')}`:''));
  console.log(`  mutantes equivalentes declarados (el literal también está en una definición auxiliar que usa el bloque, p. ej. un «1» de otra comprobación): ${equiv.length}`);
  if(!apl||det<apl){selfFail+= (apl-det)||1;}
 }
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(r.sb.length)console.log('Sin bloque en el manual (no ancladas): '+r.sb.join('; '));
 if(ex1.length){console.log('Exenciones revisadas (cada una con su ancla en el motor, comprobada):');ex1.forEach(x=>console.log('  '+x+' — '+EXEN[x].why+' ['+EXEN[x].file+']'));}
 if(huerf.length){console.log('EXENCIONES OBSOLETAS (ya no hacen falta): '+huerf.join('; '));selfFail++;}
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));}else console.log('Sin violaciones.');
 process.exit((V.length||selfFail)?1:0);
}
