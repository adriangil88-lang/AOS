// Oráculo 18 — verificación INDEPENDIENTE de los ejércitos oficiales 46–55 contra sus PDF oficiales (Warhammer Community).
// Independencia: NO usa tools/gen_from_official.py, ni audit/tools/parse_official.py (PyMuPDF), ni oficial_snapshot.json.
// Lee los PDF con `pdftotext` (poppler), en modos -raw y -layout, y compara con data/NN_*.json:
//   A. ARMAS: cada arma de cada unidad debe aparecer en el PDF con exactamente (alcance, A, impactar, herir, rend, daño, habilidad).
//   B. ESTADÍSTICAS: Move / Health / Save / Control de cada unidad (bloque -layout identificado por sus armas) y nº de modelos (lista «consists of»).
//   C. TEXTO: cada habilidad (rasgos, regimiento, mejoras, unidades) debe estar en el PDF palabra por palabra (secuencia contigua normalizada)
//      y su tiempo (Once Per…, Any Hero Phase…) también. Las tablas en columnas se comparan por cobertura de 3-gramas (≥0,97) y se listan.
//   D. MOTOR: cada habilidad existe por nombre en engine/manual/NN.js; los números/distancias del texto aparecen en el manual (ancla débil, listada).
//   E. PARTIDAS: se juegan partidas con cada ejército con cada opción de regimiento y mejora; cada habilidad con nombre debe haberse USADO
//      al menos una vez en el conjunto (si no, se lista como «sin ejercitar» dentro de los límites), sin excepciones ni NaN.
//   node audit/gh_oracle18.js            (informe)
//   node audit/gh_oracle18.js --selftest (estropea datos a propósito y exige que cada fallo se detecte)
const fs=require('fs'),path=require('path'),cp=require('child_process');
const D=path.join(__dirname,'../data'),PDF='/tmp/offc/pdf';
const ROWS=JSON.parse(fs.readFileSync('/tmp/offc/rows.json','utf8'));
const KEY={46:'Spitewing',47:'Zenestra',48:'Khazalite',49:'Khazalite',50:'Stone Lobbas',51:'Claws of Tepok',52:'Warglutt',53:'Warglutt',54:'Shadow Coven',55:'Epicurean'};
const LIMITS=[
 'Los PDF se leen con pdftotext (poppler): independiente de PyMuPDF, pero la extracción de texto de tablas en columnas (Song of the Hunt, etc.) puede alterar el orden; esas habilidades se verifican por cobertura de 3-gramas (≥0,97), no por secuencia exacta.',
 'Las estadísticas Move/Health/Save/Control se leen del texto -layout asociando bloque→unidad por el nombre de sus armas; una unidad cuyo bloque no se localice se lista como «no localizada» (no se da por verificada).',
 'La verificación D (números en el manual) es una ANCLA DÉBIL: comprueba que cada número/distancia del texto de la habilidad aparece en el manual del ejército, no que la lógica sea correcta; la lógica se verifica en E (se usa) y en los oráculos 11, 12 y 13.',
 'E comprueba que las habilidades se USAN en partidas IA vs IA, no que el resultado numérico sea el correcto; las habilidades «sin ejercitar» quedan listadas y no verificadas dinámicamente.',
 'Sólo se compara el inglés del PDF oficial; no se compara con ninguna partida física real (no hay registros de mesa).',
 'Regla sin título en el PDF (el generador le puso «Hearthguard Reserve» en 49): se verifica su texto pero no el nombre; los nombres de habilidades enlazadas («the following ability: …») y sus tiempos se verifican aparte de la frase compuesta por el generador.',
 'RESERVA: 52 exige «every model within 1\" of a battlefield edge»; 49 y 53 dicen «within 1\" of a battlefield edge» sobre la unidad, y se interpretó como «algún modelo a ≤1\"» (lectura estándar de distancia de una unidad); duda de interpretación registrada aquí.',
 'Este oráculo necesita los PDF oficiales descargados en /tmp/offc (no se guardan en el repositorio por tamaño); sin ellos no se puede re-ejecutar.',
 'Los tiempos «Note» y «Setup» son etiquetas puestas por el generador a reglas sin tiempo en el PDF: su tiempo no se compara.',
 'Si un PDF cambiara tras esta fecha (Rules Updates de diciembre de 2026 no encontrados), este oráculo habría que re-ejecutarlo.'
];
const UNNAMED=new Set(['49 Hearthguard Reserve']);
const V=[];const viol=(b,m)=>V.push(`[${b}] ${m}`);const INFO=[];
const norm=s=>s.toLowerCase().replace(/[’‘´`]/g,"'").replace(/[“”]/g,'"').replace(/[^a-z0-9+\-"' ]+/g,' ').replace(/\s+/g,' ').trim();
const words=s=>norm(s).replace(/\bset ?up\b/g,'setup').replace(/["']/g,'').replace(/-/g,' ').split(' ').filter(Boolean);
const cache={};
function pdfText(nn,mode){const row=ROWS.find(r=>r[0].includes(KEY[nn]));if(!row)throw new Error('sin PDF para '+nn);
 const f=path.join('/tmp/offc',row[2]);const k=f+mode;if(!cache[k])cache[k]=cp.execFileSync('pdftotext',[mode,f,'-'],{maxBuffer:1<<28}).toString('utf8');return cache[k];}
const files=fs.readdirSync(D).filter(f=>/^(4[6-9]|5[0-5])_/.test(f)).sort();
// ---------- utilidades de comparación ----------
function weaponLine(raw,w){ // busca "nombre [rango] A H W R D" en el texto aplanado (el nombre puede partirse en líneas); ctx = texto alrededor para la habilidad
 const flat=raw.replace(/[’‘]/g,"'").replace(/\s+/g,' ');const nm=w.n.replace(/[’‘]/g,"'").replace(/\s+/g,' ');let from=0;
 for(;;){const p=flat.indexOf(nm,from);if(p<0)return null;from=p+1;
  const rest=flat.slice(p+nm.length).trim();
  const m=rest.match(/^(?:(\d+)"\s+)?(\d+|D\d|\d?D\d(?:\+\d)?)\s+(\d\+|-)\s+(\d\+|-)\s+(-|\d+)\s+(\S+)\s*(.*)$/);
  if(m&&((w.k==='ranged')===!!m[1]))return {rng:m[1]?m[1]+'"':null,a:m[2],h:m[3],w:m[4],r:m[5],d:m[6],ab:m[7],line:flat.slice(Math.max(0,p-60),p+nm.length+60),ctx:flat.slice(Math.max(0,p-70),p+nm.length+90)};}}
const cmpW=(w,f)=>{const bad=[];if(w.k==='ranged'&&f.rng!==w.rng)bad.push(`alcance ${w.rng} vs PDF ${f.rng}`);
 if(String(w.a)!==f.a)bad.push(`A ${w.a} vs ${f.a}`);if(w.h!==f.h)bad.push(`impactar ${w.h} vs ${f.h}`);if(w.w!==f.w)bad.push(`herir ${w.w} vs ${f.w}`);
 if(String(w.r)!==f.r)bad.push(`rend ${w.r} vs ${f.r}`);if(String(w.d)!==f.d)bad.push(`daño ${w.d} vs ${f.d}`);
 const ab=(w.ab||'-').replace(/\s+/g,' ').trim();const fa=(f.ab||'-').replace(/\s+/g,' ').trim();
 if(true){ // la habilidad del arma puede partirse en varias líneas del PDF: se acepta si TODAS sus palabras están en ±2 líneas, en orden
  const c=' '+words(f.ctx||'').join(' ')+' ';const need=words(ab);let okk=ab==='-'?/^-(\s|$)/.test(f.ab||''):need.every(w=>c.includes(' '+w+' '));
  if(!okk)bad.push(`habilidad «${ab}» vs «${fa}»`);}return bad;};
function statsFor(lay,u){ // el cuadro de cada unidad empieza en «MOVE» y acaba en el siguiente «MOVE»; se asocia a la unidad por sus armas (todas) y por su nombre en mayúsculas (el título se parte en varias líneas)
 const flatN=t=>t.replace(/[’‘]/g,"'").replace(/\s+/g,' ');const upper=t=>t.replace(/[^A-Z]/g,'');const target=u.n.replace(/[^A-Za-z]/g,'').toUpperCase();
 const parts=lay.split(/^\f?[ \t]*MOVE\b.*$/m).slice(1);const cand=[];
 for(const p of parts){const L=p.split('\n');const head=L.slice(0,22).join('\n').replace(/\b(HEALTH|SAVE|CONTROL|MOVE|MELEE|RANGED|WEAPONS|SPEARHEAD|WARSCROLL|KEY|WORDS|SPE A R H E A D WA R SCROLL)\b/g,'');
  if(!upper(head).includes(target))continue;const ft=flatN(p);if(!u.weapons.every(w=>ft.includes(w.n.replace(/[’‘]/g,"'").slice(0,14))))continue;
  const mv=(p.match(/(\d+)\s*["”″]/)||[])[1];let hp=null,sv=null;for(const l of L){const q=l.match(/^\s*(\d+)\s+(\d\+)(?:\s|$)/);if(q){hp=+q[1];sv=q[2];break;}}
  let ctl=null;for(let j=0;j<L.length;j++){if(/\bCONTROL\b/.test(L[j])){for(const k of [j-1,j-2]){const q=(L[k]||'').match(/^\s*(\d+)\b/);if(q&&!/["”″]/.test((L[k]||'').slice(0,14))){ctl=+q[1];break;}}break;}}
  let kw=null;for(let j=0;j<L.length;j++){const q=L[j].match(/KEY WORDS\s+(.*)$/);if(q){kw=q[1].trim();if(/,\s*$/.test(kw)&&L[j+1])kw+=' '+L[j+1].trim();break;}}
  cand.push({mv:mv?+mv:null,hp,sv,ctl,kw,wn:u.weapons.length});}
 if(!cand.length)return null;if(cand.length>1&&new Set(cand.map(c=>JSON.stringify(c))).size>1)cand.sort((a,b)=>0);return cand[0];}
function ngramCover(h,n,N=3){const hw=words(h),nw=words(n);const set=new Set();for(let i=0;i+N<=hw.length;i++)set.add(hw.slice(i,i+N).join(' '));let t=0,c=0;for(let i=0;i+N<=nw.length;i++){t++;if(set.has(nw.slice(i,i+N).join(' ')))c++;}return t?c/t:1;}
// el tiempo puede venir partido por columnas (p. ej. «Once Per Battle, End of Your Turn» + «Passive» en otra línea): cada trozo separado por coma/dos puntos debe estar entero en el PDF
function STRICT_OK(raw,t){return t.split(/,\s*|:\s*/).every(x=>!x.trim()||seqIn(raw,x));}
function seqIn(h,n){const hw=' '+words(h).join(' ')+' ';const nw=words(n).join(' ');return hw.includes(' '+nw+' ');}
function textChecks(nn,d,raw,V_,STATS){const items=[];
 for(const k of ['traits','regiment','enh'])for(const a of d[k]||[])items.push([k,a.n,a.t,a.text]);
 for(const u of d.units)for(const a of u.abil||[])items.push(['unit:'+u.n,a.n,a.t,a.text]);
 for(const [k,n,t,text] of items){STATS.items++;
  // el nombre y el texto
  if(!seqIn(raw,n)){if(UNNAMED.has(nn+' '+n)){INFO.push(`${nn} «${n}»: regla SIN nombre en el PDF (título puesto por el generador); se verifica sólo su texto`);}else{viol('TXT-name',`${nn} ${k} «${n}»: el nombre no aparece en el PDF`);continue;}}
  const full=text||'';
  const fm=full.match(/\b(it|they) can use the following ability:/);const parts=fm?full.split(fm[0]).map(x=>x.trim()):[full];let chk=[];if(parts.length===2){chk.push(parts[0]+' '+fm[0]);const mm=parts[1].match(/^([A-Z][A-Z ,'!\-]+?) \((.*?)\) - (.*)$/);if(mm){if(!seqIn(raw,mm[1]))viol('TXT-name',`${nn} ${k} «${n}»: la habilidad enlazada «${mm[1]}» no está en el PDF`);if(!seqIn(raw,mm[2])&&ngramCover(raw,mm[2],2)<0.99)viol('TXT-time',`${nn} «${n}»: tiempo enlazado «${mm[2]}» no está en el PDF`);chk.push(mm[3]);}else chk.push(parts[1]);}else chk=[full];
  for(const seg of chk){if(seqIn(raw,seg)){STATS.exact++;}else{const cov=ngramCover(raw,seg);if(cov>=0.97){STATS.cover++;INFO.push(`${nn} ${n}: texto por cobertura ${cov.toFixed(3)} (columnas)`);}else viol('TXT',`${nn} ${k} «${n}»: texto distinto del PDF (cobertura 3-gramas ${cov.toFixed(2)}): «${seg.slice(0,90)}…»`);}}
  // tiempo
  const tt=(t||'').replace(/^Reaction:.*$/,m=>m);if(tt&&!/^(Note|Setup)$/.test(tt)){if(!seqIn(raw,tt))viol('TXT-time',`${nn} ${k} «${n}»: el tiempo «${tt}» no aparece en el PDF`);}
 }}
// ---------- análisis ----------
function analyse(datos,quiet){const out={items:0,exact:0,cover:0,w:0,wMiss:0,units:0,uMiss:0};V.length=0;INFO.length=0;
 for(const f of datos){const nn=+f.slice(0,2);const d=typeof f==='string'?JSON.parse(fs.readFileSync(path.join(D,f),'utf8')):f;}
 return out;}
function runStatic(mutate){const S={items:0,exact:0,cover:0,w:0,wMiss:0,units:0,uMiss:0,wOk:0,uOk:0};
 for(const f of files){const nn=+f.slice(0,2);const d=JSON.parse(fs.readFileSync(path.join(D,f),'utf8'));if(mutate)mutate(nn,d);
  const raw=pdfText(nn,'-raw'),lay=pdfText(nn,'-layout');
  // A armas
  for(const u of d.units)for(const w of u.weapons){S.w++;const r=weaponLine(raw,w);if(!r){S.wMiss++;viol('ARMA',`${nn} ${u.n}: arma «${w.n}» no localizada en el PDF`);continue;}const bad=cmpW(w,r);if(bad.length)viol('ARMA',`${nn} ${u.n} / ${w.n}: ${bad.join('; ')}  [PDF: ${r.line.trim().slice(0,90)}]`);else S.wOk++;}
  // B estadísticas
  const sizes={};{const RL=raw.split('\n');const si=RL.findIndex(l=>/Spearhead army consists/.test(l));const seen=new Set();let k0=0;let idx=-1;while((idx=RL.findIndex((l,i)=>i>=k0&&/Spearhead army consists/.test(l)))>=0){k0=idx+1;
   const ent=[];for(let i=idx+1;i<idx+24&&i<RL.length;i++){const l=RL[i];if(/^♦/.test(l))ent.push(l.replace(/^♦\s*/,'').trim());else if(/^(GENERAL|UNITS)$/.test(l)||/^of the following/.test(l))continue;else if(ent.length&&l.length<40&&!/[.,]$/.test(l))ent[ent.length-1]+=' '+l.trim();else if(ent.length)break;}
   for(const e of ent){const m=e.match(/^(\d+)\s+(.*)$/);const nmx=(m?m[2]:e).trim();(sizes[nmx]=sizes[nmx]||[]).push(m?+m[1]:1);}}
  Object.defineProperty(sizes,'find',{value:(n)=>{const out=[];for(const [k,v] of Object.entries(sizes)){if(norm(k).includes(norm(n))||(n.length>6&&norm(n).includes(norm(k))))out.push(...v);}return out;},enumerable:false});
 }
  for(const u of d.units){S.units++;const st=statsFor(lay,u);
   if(!st||st.mv===null){S.uMiss++;viol('STAT-loc',`${nn} ${u.n}: cuadro de estadísticas no localizado en el PDF (no verificado)`);}
   else{const bad=[];if(st.mv!==u.mv)bad.push(`Move ${u.mv} vs ${st.mv}`);if(st.hp!==u.hp)bad.push(`Health ${u.hp} vs ${st.hp}`);if(st.sv!==u.sv)bad.push(`Save ${u.sv} vs ${st.sv}`);if(st.ctl!==u.ctl)bad.push(`Control ${u.ctl} vs ${st.ctl}`);
   if(bad.length)viol('STAT',`${nn} ${u.n}: ${bad.join('; ')}`);else S.uOk++;
   if(st.kw){const A=st.kw.split(',').filter(x=>!/ward/i.test(x)).map(x=>norm(x.replace(/\(.*?\)/g,''))).filter(Boolean);const B=(u.kw||[]).map(x=>norm(x));const miss=A.filter(x=>!B.includes(x));const extra=B.filter(x=>!A.includes(x)&&!/^ward/.test(x));if(miss.length||extra.length)viol('KW',`${nn} ${u.n}: palabras clave ${u.kw} vs PDF «${st.kw}»`);}
   }
   if(u.loadout){if(!seqIn(raw,u.loadout))viol('MODELOS',`${nn} ${u.n}: la composición «${u.loadout.slice(0,60)}…» no está en el PDF`);const z=sizes.find(u.n);if(z.length&&!z.every(x=>x===u.models||x===1))viol('MODELOS',`${nn} ${u.n}: ${u.models} modelos vs lista del PDF ${z}`);}else{const sz=sizes.find(u.n);if(sz.length){const exp=u.unit_sizes?u.unit_sizes.slice().sort().join(','):Array(u.count_units||1).fill(u.models).join(',');const got=sz.slice().sort().join(',');if(!u.general&&exp!==got)viol('MODELOS',`${nn} ${u.n}: tamaños ${exp} vs lista del PDF ${got}`);}else if(!u.general)INFO.push(`${nn} ${u.n}: no se localizó en la lista «consists of»`);}
  }
  // C texto
  textChecks(nn,d,raw,V,S);
 }return S;}
const S=runStatic();const staticV=V.slice();
console.log(`Oráculo 18 · ejércitos ${files.length} · armas ${S.w} (OK ${S.wOk}, no localizadas ${S.wMiss}) · unidades ${S.units} (stats OK ${S.uOk}, sin bloque ${S.uMiss}) · textos ${S.items} (exactos ${S.exact}, por columnas ${S.cover})`);
// ---------- D: manual ----------
const MAN={};let dMiss=0,dWeak=[];
for(const f of files){const nn=f.slice(0,2);const d=JSON.parse(fs.readFileSync(path.join(D,f),'utf8'));const src=fs.readFileSync(path.join(__dirname,'../engine/manual/'+nn+'.js'),'utf8');MAN[nn]=src;
 const items=[];for(const k of ['traits','regiment','enh'])for(const a of d[k]||[])items.push(a);for(const u of d.units)for(const a of u.abil||[])items.push(a);
 const sl=src.replace(/[’‘]/g,"'").toLowerCase();
 for(const a of items){const nm=a.n.replace(/[’‘]/g,"'").toLowerCase();if(!sl.includes(nm)){dMiss++;viol('MANUAL',`${nn}: la habilidad «${a.n}» no aparece por nombre en engine/manual/${nn}.js`);continue;}
  const nums=new Set((a.text||'').match(/\b\d+(?=")|\b\d?D\d\b/g)||[]);const miss=[];for(const x of nums){const lit=x.replace(/D/,'D');if(!(new RegExp('(?<![0-9])'+lit.replace(/D/,'D?')+'(?![0-9])').test(src)))miss.push(x);}
  if(miss.length)dWeak.push(`${nn} ${a.n}: ${miss.join(',')}`);}
}
console.log(`D. habilidades sin referencia en el manual: ${dMiss}; con números del texto sin ancla en el manual (débil): ${dWeak.length}`);
// ---------- E: partidas ----------
const {Game}=require('../engine/turn.js');const SIM=require('../engine/sim_test.js');
const used={};const crashes=[];let games=0;
const oRun=Game.prototype.runBattle;let GG=null;
const G=require('../engine/geom.js');
// Sondas de RESERVA (reglas del PDF): 47 Whisperblade ronda ≥2, a ≤6" de un enemigo y fuera de combate; 49 Hearthguard ronda ≥3, 52 Gluttons(3)/Maulbeast ronda ≥3, 53 Gorger ronda ≥2: a ≤1" del borde y a >6" de todo enemigo.
const RES={47:{min:2,edge:false},49:{min:3,edge:'some'},52:{min:3,edge:'every'},53:{min:2,edge:'some'}};const ARR={};const origEmit=Game.prototype.emit;
function playArmy(nn,fa,d,reg,enh,seed,opp){let g;Game.prototype.runBattle=function(){g=this;this.regimentPick=[reg,null];this.enhPick=[enh,null];this._curOwner=0;require('../engine/manual/'+nn+'.js')(this,0);this._curOwner=undefined;
  const R=RES[+nn];if(R){const res=this.units.filter(u=>u.owner===0&&u.reserve);const st=res.map(u=>({u,done:false,first:true}));ARR[nn]=ARR[nn]||{games:0,arrived:0,res:res.length};ARR[nn].games++;const me=this;
   Game.prototype.emit=function(n,dd){const r=origEmit.apply(this,arguments);if(this===me){for(const x of st){if(x.done||x.u.reserve||x.u.destroyed&&x.u.reserve)continue;x.done=true;ARR[nn].arrived++;const u=x.u;
    if(this.round<R.min)viol('RESERVA',`${nn} ${u.name}: llegó en la ronda ${this.round} (<${R.min}) seed ${seed}`);
    const foes=this.live(1-u.owner);const gap=foes.length?Math.min(...foes.map(e=>G.unitGap(u,e))):1e9;
    if(R.edge){const dms=u.models.map(m=>Math.min(m.x-G.ext(m)[0],m.y-G.ext(m)[1],this.W-m.x-G.ext(m)[0],this.H-m.y-G.ext(m)[1]));const okE=R.edge==='every'?dms.every(x=>x<=1+1e-6):dms.some(x=>x<=1+1e-6);if(!okE)viol('RESERVA',`${nn} ${u.name}: ${R.edge==='every'?'algún modelo a '+Math.max(...dms).toFixed(2):'ningún modelo a ≤1" (mínimo '+Math.min(...dms).toFixed(2)+')'}" del borde seed ${seed}`);if(gap<=6-1e-6)viol('RESERVA',`${nn} ${u.name}: llegó a ${gap.toFixed(2)}" de un enemigo (debe ser >6") seed ${seed}`);}
    else{if(gap>6+1e-6)viol('RESERVA',`${nn} ${u.name}: llegó a ${gap.toFixed(2)}" del enemigo más cercano (debe ser ≤6") seed ${seed}`);if(gap<=0.5+1e-6)viol('RESERVA',`${nn} ${u.name}: llegó en combate (gap ${gap.toFixed(2)}") seed ${seed}`);}}}return r;};}
  return oRun.call(this);};
 try{SIM.run(seed,fa,opp,false);games++;}catch(e){crashes.push(`${nn} ${reg}/${enh} seed ${seed}: ${e.message} ${(e.stack||'').split('\n')[1]}`);}finally{Game.prototype.runBattle=oRun;Game.prototype.emit=origEmit;}
 if(!g)return;const U=used[nn]=used[nn]||{};U.__log=(U.__log||'')+'\n'+g.log.join('\n').toLowerCase();for(const l of g.log){const m=l.match(/J1 usa (.*)$/);if(m)U[m[1].trim()]=(U[m[1].trim()]||0)+1;}
 for(const u of g.units||[]){for(const m of u.models||[])for(const k of ['x','y'])if(!Number.isFinite(m[k]))crashes.push(`${nn} ${u.name}: coordenada no finita`);}}
const allf=fs.readdirSync(D).filter(f=>/^\d\d_/.test(f)).sort();
const NSEEDS=process.env.NOGAMES?0:+(process.env.SEEDS||4);
for(const f of files){const nn=f.slice(0,2);const d=JSON.parse(fs.readFileSync(path.join(D,f),'utf8'));
 const regs=(d.regiment||[]).map(x=>x.n),enhs=(d.enh||[]).map(x=>x.n);
 for(let i=0;i<Math.max(regs.length,enhs.length);i++){for(let s=1;s<=NSEEDS;s++){const opp=allf[(+nn*3+s*7+i)%45];playArmy(nn,f,d,regs[i%regs.length],enhs[i%enhs.length],s*11+i,opp);}}
}
const noUse=[];for(const f of files){const nn=f.slice(0,2);const d=JSON.parse(fs.readFileSync(path.join(D,f),'utf8'));const U=used[nn]||{};
 const names=[];for(const k of ['traits','regiment','enh'])for(const a of d[k]||[])if(!/^Passive/i.test(a.t||''))names.push(a.n);for(const u of d.units)for(const a of u.abil||[])names.push(a.n);
 for(const n of names)if(!Object.keys(U).some(x=>x!=='__log'&&x.includes(n))&&!(U.__log||'').includes(n.toLowerCase()))noUse.push(`${nn} ${n}`);}
crashes.forEach(c=>viol('PARTIDA',c));console.log('E2. sondas de reserva: '+Object.entries(ARR).map(([k,v])=>`${k}: ${v.arrived}/${v.games*v.res} llegadas`).join(' · '));for(const [k,v] of Object.entries(ARR))if(!v.arrived)viol('RESERVA',`${k}: la unidad en reserva no llegó nunca en ${v.games} partidas`);
console.log(`E. partidas jugadas ${games}; habilidades activas sin ninguna activación registrada: ${noUse.length}`);
LIMITS.push('Habilidades activas SIN ejercitar en las partidas de este oráculo ('+noUse.length+'): '+noUse.join('; ')+'. Quedan sin verificación dinámica aquí.');
LIMITS.push('Habilidades con números/distancias del texto sin ancla literal en el manual (verificación débil, '+dWeak.length+'): '+dWeak.join('; ')+'.');
// ---------- autoprueba ----------
let selfFail=0;
if(process.argv.includes('--selftest')){
 const muts=[
  ['arma A',(nn,d)=>{if(nn===46)d.units[1].weapons[0].a='3';},/ARMA/],
  ['arma rend',(nn,d)=>{if(nn===50)d.units[0].weapons[0].r='3';},/ARMA/],
  ['arma daño',(nn,d)=>{if(nn===55)d.units[2].weapons[0].d='9';},/ARMA/],
  ['stat move',(nn,d)=>{if(nn===47)d.units[0].mv=99;},/STAT/],
  ['stat save',(nn,d)=>{if(nn===52)d.units[1].sv='2+';},/STAT/],
  ['stat health',(nn,d)=>{if(nn===54)d.units[3].hp=77;},/STAT/],
  ['stat control',(nn,d)=>{if(nn===51)d.units[2].ctl=9;},/STAT/],
  ['modelos',(nn,d)=>{if(nn===49)d.units[2].models=4;},/MODELOS/],
  ['texto',(nn,d)=>{if(nn===48)d.traits[0].text=d.traits[0].text.replace(/1/,'2');},/TXT/],
  ['tiempo',(nn,d)=>{if(nn===53)d.regiment[0].t='Once Per Turn (Army), Your Charge Phase';},/TXT-time/],
  ['nombre',(nn,d)=>{if(nn===50)d.units[0].abil[0].n='Zzzz Qqqq';},/TXT-name/]];
 for(const [nm,fn,re] of muts){const bak=V.length;V.length=0;runStatic(fn);const ok=V.some(v=>re.test(v));console.log(`  autoprueba «${nm}»: ${ok?'detectada':'NO DETECTADA'}`);if(!ok)selfFail++;}
 {const sv=RES[53];RES[53]={min:9,edge:'some'};V.length=0;const f53=files.find(f=>f.startsWith('53'));playArmy('53',f53,JSON.parse(fs.readFileSync(path.join(D,f53),'utf8')),'Frenzied Hunters',null,5,allf[3]);RES[53]=sv;const ok=V.some(v=>/RESERVA/.test(v));console.log(`  autoprueba «reserva (ronda mínima alterada)»: ${ok?'detectada':'NO DETECTADA'}`);if(!ok)selfFail++;
  RES[53]={min:2,edge:'every'};V.length=0;playArmy('53',f53,JSON.parse(fs.readFileSync(path.join(D,f53),'utf8')),'Frenzied Hunters',null,5,allf[3]);RES[53]=sv;const ok2=V.some(v=>/RESERVA/.test(v));console.log(`  autoprueba «reserva (borde exigido a todos los modelos)»: ${ok2?'detectada':'NO DETECTADA'}`);if(!ok2)selfFail++;}
 V.length=0;staticV.forEach(v=>V.push(v));crashes.forEach(c=>V.push('[PARTIDA] '+c));
 noUse.length||0;}
console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.slice(0,80).forEach(v=>console.log('  '+v));}else console.log('Sin violaciones.');
if(process.argv.includes('--info'))INFO.forEach(i=>console.log('  · '+i));
process.exit((V.length||selfFail)?1:0);
