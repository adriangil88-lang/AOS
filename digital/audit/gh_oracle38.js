'use strict';
// ORÁCULO 38 — DEPENDENCIAS MUERTAS Y LIBERTADES DE ELECCIÓN SIN DECISIÓN (estático, independiente de las partidas).
// B1 dependencias muertas: cada miembro de `g` que usa un manual (g.x, g.x.y) debe estar DEFINIDO en el motor o en algún manual. Una habilidad protegida por
//    `g.cards&&g.cards.predict` que apunta a algo que no existe NO falla nunca: simplemente no funciona (así estaban muertas Predict the Future, Cheat Destiny,
//    The Officar's Order e Infernal Gateway con el contador de descartes).
// B2 libertades de elección: cada habilidad del PDF cuyo texto da una elección al jugador («pick», «choose», «you can», «you may», «if you wish») debe tener en su
//    bloque del manual (o en lo que el bloque usa) una llamada de decisión al agente (pickUnits/pickTarget/decide/choose/…); si no la tiene, o es una exención
//    revisada con su ANCLA en el motor (la decisión se toma allí, o no hay elección real porque es siempre ventajosa), o es violación.
//   node audit/gh_oracle38.js        node audit/gh_oracle38.js --selftest
const fs=require('fs'),path=require('path');const ROOT=path.join(__dirname,'..');
const V=[];const viol=(r,m)=>{if(V.length<200)V.push(`${r}: ${m}`);};
const LIMITS=[
 'B1 es léxico: acepta que un nombre esté «definido» si aparece en una posición de definición (asignación, clave de objeto, método) en cualquier fichero del motor o manual; no sabe si la definición llega a ejecutarse ni si es de otro objeto con el mismo nombre. Detecta miembros que no existen en ninguna parte, no definiciones inertes.',
 'B2 mira palabras clave del texto en inglés y llamadas de decisión del bloque del manual: una habilidad con elección que el bloque resuelve por otra vía (motor, evento) necesita exención con ancla; las exenciones son una revisión humana (el motivo está escrito), no una prueba de comportamiento.',
 'B2 no mide si la decisión ofrecida al jugador tiene TODAS las opciones legales que da el texto; solo que existe una decisión. Las opciones concretas las verifican los oráculos 19-25 y 30.',
 'Las exenciones «siempre ventajoso» (p. ej. repetir una tirada de 1-3 y usar 4) asumen que no hay ninguna razón para no usarlo; si el diseño del juego dijera lo contrario habría que convertirlas en decisión.'];
const rd=f=>fs.readFileSync(f,'utf8');
function cargaFuentes(root){const E=root+'/engine';const eng={},man={};for(const f of fs.readdirSync(E))if(f.endsWith('.js')&&!/^(sim_test|gh_test|test_manual)/.test(f))eng[f]=rd(E+'/'+f);for(const f of fs.readdirSync(E+'/manual'))man[f]=rd(E+'/manual/'+f);return {eng,man};}
// B1
const NATIVO=new Set(Object.getOwnPropertyNames(Array.prototype).concat(Object.getOwnPropertyNames(Object.prototype),Object.getOwnPropertyNames(Map.prototype),Object.getOwnPropertyNames(Set.prototype),Object.getOwnPropertyNames(String.prototype),Object.getOwnPropertyNames(Function.prototype),['length','size','x','y','r']));
function b1(src){const all=Object.values(src.eng).join('\n')+'\n'+Object.values(src.man).join('\n');const defd=new Set();
 for(const rx of [/\b([A-Za-z_]\w*)\s*:/g,/\b([A-Za-z_]\w*)\s*=[^=>]/g,/\b([A-Za-z_]\w*)\s*\([^()]*\)\s*\{/g,/\b([A-Za-z_]\w*)\s*=>/g,/\b(?:const|let|var|function)\s+([A-Za-z_]\w*)/g]){let m;while((m=rx.exec(all)))defd.add(m[1]);}
 const used={};for(const [f,s] of Object.entries(src.man)){const rx=/\bg\.([A-Za-z_]\w*)(?:\.([A-Za-z_]\w*))?/g;let m;while((m=rx.exec(s))){for(const n of [m[1],m[2]]){if(!n||NATIVO.has(n))continue;(used[n]=used[n]||new Set()).add(f);}}}
 const muertos=Object.keys(used).filter(n=>!defd.has(n)&&!EXENTOS_B1[n]);for(const n of muertos)viol('B1',`g.${n} (usado en ${[...used[n]].slice(0,4).join(', ')}) no está definido en ningún sitio: la habilidad que depende de él no funciona`);return Object.keys(used).length;}
const EXENTOS_B1={_replay:'bandera interna que fija el motor al reejecutar',territory:'g.cfg.territory (configuración del mapa)'};
// B2
const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const CUE=/\b(pick|choose|chosen|you can|you may|if you wish)\b/i;
const AG=/\b(pickUnits|pickTarget|decide|choose|pickCasualty|moveDest|deployPoint|retreatDest|moveOrder|useDestiny|pickPoint|hopPoint|shootTarget|chooseProfile|relicPoint|pickFighter|terrainPoint)\b|\bpickU\b|\bask\(/;
const EXEN={};const ex=(k,file,re,why)=>{EXEN[k]={file,re,why};};
const SIEMPRE='siempre ventajoso: no hay razón para no usarlo, se aplica automáticamente (y se anuncia al jugador)';
ex('04 Killing Pounce','manual/04.js',/Killing Pounce[^]*?(quarry|chargeDice)/,'se declara la habilidad (decisión de usarla) y el dado extra es el efecto');
ex("05 The Officar's Order",'cards.js',/officar:p=>[^]*?ag\.choose/,'la elección de carta se hace en g.cards.officar con ag.choose');
ex('05 Glimmering','game.js',/rerollOne[^]*?ag\.decide/,'rerollHook pregunta con decide cada vez');
ex('08 Glimpse the Future','manual/08.js',/name:'Glimpse the Future'/,'declarar la habilidad ES la decisión de usarla (la tirada 7+ añade un dado)');
ex('09 Predict the Future','cards.js',/predict:\(p,n,ag\)=>[^]*?ag\.choose[^]*?ag\.choose/,'orden y arriba/abajo de cada carta se deciden en g.cards.predict con ag.choose');
ex('12 Awaken the Runes','manual/12.js',/ag\.choose\?ag\.choose\(g,'Awaken the Runes'/,'la runa se elige con ag.choose');
ex('12 Horn of Grimnir','manual/12.js',/name:'Horn of Grimnir'/,'«pick your general»: una sola opción posible');
ex('15 Slickblade Seekers:Unrivalled Velocity','manual/15.js',/rerollCharge/,'repetir tirada de carga: '+SIEMPRE);
ex('16 Infernal Cohort with Hashutite Spears:Strike the Gongs','manual/16.js',/Strike the Gongs'\]=\{phase:'hero'[^]*?can:/,'usar la habilidad (declarada) es la decisión');
ex('21 Vanari Bladelords:Swordmasters','game.js',/ag\.chooseProfile\?ag\.chooseProfile/,'el perfil lo elige chooseProfile del agente (popup al humano, aprendizaje a la IA)');
ex('22 Curved Shots','manual/22.js',/curvedShots/,'medir desde el mejor punto del borde: '+SIEMPRE);
ex('39 Fell Ritualist','cards.js',/Fell Ritualist'[^]*?ag\.decide/,'robar la carta extra se pregunta con decide');
ex('41 Ruinous Chargers','manual/41.js',/name:'Ruinous Chargers'/,'«pick your Blood Knights unit»: una sola unidad posible; usar la habilidad es la decisión');
ex('42 Barrow Knights:Cursed to Rise Once More','manual/42.js',/Barrow Knights'\?\(g\.active===owner\?1:0\)/,'devolver 1 modelo: '+SIEMPRE);
ex('42 Deathrattle Skeletons:Skeleton Legion','manual/42.js',/Deathrattle Skeletons'\?g\.rng\.d3\(\)/,'devolver D3 modelos: '+SIEMPRE);
ex('44 Dazzling Radiance','manual/44.js',/name:'Dazzling Radiance'/,'«pick your general»: una sola opción posible');
ex('52 Lungburster','manual/52.js',/runFloor/,'usar 4 si sale 1-3: '+SIEMPRE);
ex('52 Gristlegobbler','manual/52.js',/name:'Gristlegobbler'/,'«pick each enemy unit in combat»: son todas, sin elección');
ex('55 Seekers:Quicksilver Speed','manual/55.js',/runFloor/,'usar 4 si sale 1-3: '+SIEMPRE);
function b2(src,data){let tot=0,cue=0,usadas=new Set();
 for(const [nn,d] of Object.entries(data)){const text=src.man[nn+'.js'];if(!text)continue;const L=text.split('\n');const isHead=l=>/^\s*\/\/ (.+?) — /.test(l);const heads=[];L.forEach((l,i)=>{if(isHead(l))heads.push({i,h:norm(/^\s*\/\/ (.+?) — /.exec(l)[1]+' '+l)});});
  const defs={};L.forEach(l=>{const m=/^\s*(?:const|let|function)\s+([A-Za-z_$][\w$]*)/.exec(l);if(m&&!isHead(l))defs[m[1]]=l.replace(/\/\/.*$/,'');});
  const block=h=>{let j=h.i+1,seen=false,r=[];for(;j<L.length;j++){const l=L[j];if(/^\s*\/\//.test(l)){if(seen&&isHead(l))break;continue;}if(l.trim())seen=true;r.push(l.replace(/\/\/.*$/,''));}return r.join('\n');};
  const abil=[];for(const a of [].concat(d.traits||[],d.regiment||[],d.enh||[]))abil.push([a.n,a.text||'']);for(const u of d.units||[])for(const a of u.abil||[])abil.push([u.n+':'+a.n,a.text||'']);
  for(const [nom,T] of abil){tot++;if(!CUE.test(T))continue;cue++;const hs=heads.filter(h=>h.h.includes(norm(nom.split(':').pop())));
   if(!hs.length){viol('B2',`${nn} ${nom}: la habilidad con elección no tiene bloque en el manual`);continue;}
   let code=hs.map(block).join('\n');for(let r=0;r<2;r++){const ids=new Set(code.match(/[A-Za-z_$][\w$]*/g)||[]);for(const k of Object.keys(defs))if(ids.has(k)&&!code.includes(defs[k]))code+='\n'+defs[k];}
   if(AG.test(code))continue;const key=nn+' '+nom;const e=EXEN[key];
   if(!e){viol('B2',`${key}: el texto da una elección («${(T.match(/[^.]*\b(pick|choose|chosen|you can|you may|if you wish)\b[^.]*/i)||[''])[0].trim().slice(0,90)}») y el manual no consulta al agente`);continue;}
   usadas.add(key);const f=e.file.startsWith('manual/')?src.man[e.file.slice(7)]:src.eng[e.file];if(!f||!e.re.test(f))viol('B2',`${key}: la ancla de la exención ya no se cumple en ${e.file} (${e.why})`);}}
 for(const k of Object.keys(EXEN))if(!usadas.has(k))viol('B2',`exención obsoleta (ya no hace falta o la habilidad ya llama al agente): ${k}`);
 return {tot,cue,exentas:usadas.size};}
const cargaData=root=>{const o={};for(const f of fs.readdirSync(root+'/data').filter(f=>/^\d\d_/.test(f)))o[f.slice(0,2)]=JSON.parse(rd(root+'/data/'+f));return o;};
function selftest(){const out=[];const T=(n,c)=>out.push([n,c]);const data=cargaData(ROOT);
 const base=()=>{const s=cargaFuentes(ROOT);return s;};
 V.length=0;{const s=base();b1(s);b2(s,data);T('estado real sin violaciones',V.length===0);}
 V.length=0;{const s=base();s.eng['cards.js']=s.eng['cards.js'].replace('officar:p=>','officarX:p=>').replace(/predict:\(p,n,ag\)=>/,'predictX:(p,n,ag)=>');b1(s);T('dependencia muerta detectada (B1: officar/predict sin definir)',V.some(v=>/B1.*g\.(officar|predict)/.test(v)));}
 V.length=0;{const s=base();s.man['12.js']=s.man['12.js'].replace("ag.choose?ag.choose(g,'Awaken the Runes'","firstOf(g,'Awaken the Runes'");b2(s,data);T('elección sin decisión detectada (B2: Awaken the Runes sin ag.choose)',V.some(v=>/B2.*Awaken the Runes/.test(v)));}
 V.length=0;{const s=base();s.eng['game.js']=s.eng['game.js'].replace('ag.chooseProfile?ag.chooseProfile','ag.xProfile?ag.xProfile');b2(s,data);T('ancla de exención rota detectada (chooseProfile)',V.some(v=>/B2.*Swordmasters.*ancla/.test(v)));}
 V.length=0;{const s=base();s.man['08.js']=s.man['08.js'].replace("ag.pickTarget?ag.pickTarget(g,gen(),l,'Timeslip Pendant'):l[0]",'l[0]');b2(s,data);T('pickTarget eliminado de una habilidad con elección detectado (B2)',V.some(v=>/B2.*Timeslip Pendant/.test(v)));}
 V.length=0;{const s=base();s.man['21.js']+="\n// Nueva — Passive: x\n";const d2=JSON.parse(JSON.stringify(data));d2['21'].enh.push({n:'Nueva',t:'Passive',text:'Effect: You can pick a unit and heal it.'});b2(s,d2);T('habilidad nueva con elección y sin decisión detectada (B2)',V.some(v=>/B2.*21 Nueva/.test(v)));}
 V.length=0;let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const s=cargaFuentes(ROOT);const nU=b1(s);const r=b2(s,cargaData(ROOT));
 console.log(`Oráculo 38: B1 ${nU} miembros de g usados por los manuales comprobados; B2 ${r.tot} habilidades, ${r.cue} con elección en el texto, ${r.exentas} con exención revisada (ancla comprobada)`);
 console.log('Exenciones revisadas:');for(const k of Object.keys(EXEN))console.log(`  ${k} — ${EXEN[k].why} [${EXEN[k].file}]`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(` ${i+1}. ${l}`));
 if(V.length){console.log(`VIOLACIONES (${V.length}):`);V.forEach(v=>console.log('  '+v));process.exit(1);}console.log('Sin violaciones.');}
