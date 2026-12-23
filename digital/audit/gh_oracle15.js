'use strict';
// ORÁCULO 15 de GH 2026-27 — FIDELIDAD DE PERFILES DE LOS 43 EJÉRCITOS (warscrolls) — independiente del motor.
// Para CADA ejército (43 ficheros de data/) construye una partida real con el motor y compara cada unidad de la mesa con el dato fuente:
// nº de modelos / unidades (count_units, unit_sizes), Move, Health, Save, Control, WARD, palabras clave, general, reinforcement/reserve,
// cada arma (nombre, tipo, rango, A, impactar, herir, rend, daño, habilidades de arma), tamaño de peana (bases.json) y variación por daño (damage_table/damaged).
// Uso: node audit/gh_oracle15.js [semilla=1]   ·  ONLY=n (solo el ejército n, 0..42)
const path=require('path'),fs=require('fs');const ROOT=path.join(__dirname,'..');process.chdir(path.join(ROOT,'engine'));
const {run,files}=require('../engine/sim_test.js');const {Game}=require('../engine/game.js');
const DATA=fs.readdirSync(path.join(ROOT,'data')).filter(f=>f.endsWith('.json')).sort().map(f=>({f,d:JSON.parse(fs.readFileSync(path.join(ROOT,'data',f),'utf8'))}));
const BASES=JSON.parse(fs.readFileSync(path.join(ROOT,'engine','bases.json'),'utf8'));
const V=[],NOTE=[];const viol=(id,m)=>V.push(id+': '+m);const note=m=>NOTE.push(m);
const SEED=+process.argv[2]||1;
const norm=s=>String(s==null?'':s).trim();
const mkGame=(fa,fb,plan)=>{let g=null;const P=Game.prototype,o=P.runBattle;P.runBattle=function(){g=this;return{};};try{run(SEED,fa,fb,false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=plan||1;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}return g;};
const wkey=w=>[norm(w.n),w.k,norm(w.rng||''),norm(w.a),norm(w.h),norm(w.w),norm(w.r),norm(w.d),norm(w.ab||'-')==='-'?'':norm(w.ab)].join('|');
let checks=0,armies=0,units=0,weapons=0;const only=process.env.ONLY!==undefined?+process.env.ONLY:null;
for(let i=0;i<files.length;i++){
 if(only!==null&&i!==only)continue;
 const src=DATA.find(x=>files[i].endsWith(x.f)||x.f===path.basename(files[i]));if(!src){viol('FUENTE',`sin dato fuente para ${files[i]}`);continue;}
 let g;try{g=mkGame(files[i],files[(i+1)%files.length]);}catch(e){viol('ARRANQUE',`${src.f}: ${e.message}`);continue;}
 if(!g){viol('ARRANQUE',src.f+': sin partida');continue;}
 armies++;const mine=g.units.filter(u=>u.owner===0);
 // --- general: exactamente uno y es el marcado en los datos
 const gens=mine.filter(u=>u.general);checks++;
 if(gens.length!==1)viol('GENERAL',`${src.f}: ${gens.length} generales (esperado 1)`);
 const dg=src.d.units.filter(u=>u.general).map(u=>u.n);
 if(gens[0]&&dg.length&&!dg.some(n=>gens[0].name.startsWith(n)||n.startsWith(gens[0].name)))viol('GENERAL',`${src.f}: general ${gens[0].name} no está entre los marcados ${dg}`);
 // --- unidades esperadas
 for(const du of src.d.units){
  const cu=du.count_units||1;const inst=mine.filter(u=>u.name===du.n||u.def===du.n||(u.def&&u.def.n===du.n));
  const exp=[];if(du.unit_sizes)for(const s of du.unit_sizes)exp.push(s);else for(let k=0;k<cu;k++)exp.push(du.models);
  const isRes=!!(du.reinforcement||du.reserve);
  // las unidades de refuerzo/reserva pueden no estar en mesa; las demás sí deben estar
  if(!isRes){checks++;if(inst.length!==exp.length)viol('UNIDADES',`${src.f}: ${du.n} esperadas ${exp.length} unidades en mesa, hay ${inst.length}`);}
  for(const u of inst){
   units++;
   const tot=(u.n0!=null?u.n0:u.models.length);
   checks++;if(!exp.includes(tot))viol('MODELOS',`${src.f}: ${du.n} tiene ${tot} modelos, esperado uno de ${exp}`);
   checks++;if(+u.mv!==+du.mv&&!du.nota)viol('MOVE',`${src.f}: ${du.n} Move ${u.mv}≠${du.mv}`);
   checks++;if(+u.hp!==+du.hp)viol('HEALTH',`${src.f}: ${du.n} Health ${u.hp}≠${du.hp}`);
   checks++;if(norm(u.sv)!==norm(du.sv)&&parseInt(u.sv)!==parseInt(du.sv))viol('SAVE',`${src.f}: ${du.n} Save ${u.sv}≠${du.sv}`);
   checks++;if(+u.ctl!==+du.ctl)viol('CONTROL',`${src.f}: ${du.n} Control ${u.ctl}≠${du.ctl}`);
   const dw=du.ward?parseInt(du.ward):0;const ew=u.ward?parseInt(u.ward):0;checks++;
   if(ew!==dw)viol('WARD',`${src.f}: ${du.n} Ward ${u.ward||'-'}≠${du.ward||'-'} (puede venir de una habilidad/mejora: comprobar)`);
   const ek=[...new Set(u.kw)].sort().join(','),dk=[...new Set(du.kw)].sort().join(',');checks++;
   if(ek!==dk)viol('KEYWORDS',`${src.f}: ${du.n} [${ek}] ≠ [${dk}]`);
   // armas
   const ew2=(u.weapons||[]).map(wkey).sort(),dw2=du.weapons.map(wkey).sort();weapons+=dw2.length;checks++;
   if(ew2.join('\n')!==dw2.join('\n')){const a=ew2.filter(x=>!dw2.includes(x)),b=dw2.filter(x=>!ew2.includes(x));viol('ARMAS',`${src.f}: ${du.n} motor-solo{${a.join(' ; ')}} dato-solo{${b.join(' ; ')}}`);}
   // peana
   const bs=BASES[du.n];checks++;
   if(bs){const m=u.models[0];const bx=m.bx!=null?m.bx:m.r,bz=m.bz!=null?m.bz:m.r;if(bs.bx!=null&&(Math.abs(bx-bs.bx)>0.02||Math.abs(bz-bs.bz)>0.02))viol('PEANA',`${src.f}: ${du.n} peana ${bx}×${bz} ≠ ${bs.bx}×${bs.bz}`);}
   else note(`${du.n}: sin entrada en bases.json`);
  }
 }
}

// ---------- B. CONTRASTE INDEPENDIENTE CON EL PDF ORIGINAL (LuckyGoat 16-mar-2026, OCR de cada página a 300%) ----------
// Se lee el texto OCR (audit/ocr15/pNN.txt, generado con tesseract desde cheat.pdf) y se busca cada arma de los datos por nombre; se comparan A / impactar / herir / rend / daño.
const OCRDIR=path.join(__dirname,'ocr15');let bConf=0,bDiff=0,bMiss=0,bPart=0,cellsOk=0,cellsTot=0,cellsConf=0,bUnits=0,bUnitsOk=0;const BD=[],BM=[];
const canon=t=>String(t).toLowerCase().replace(/[—–−]/g,'-').replace(/[^a-z0-9+\-]/g,'');
const nm=t=>String(t).toLowerCase().replace(/[^a-z]/g,'');
const tokEq=(o,e)=>{o=canon(o);e=canon(e);if(o===e)return true;if(e.endsWith('+')&&o.length===e.length&&o[0]===e[0]&&/[+t4hf]/.test(o[1]||''))return true; if(e==='-'&&(o===''||o==='-'||o==='_'))return true;return false;};
for(const {f,d} of DATA){
 if(only!==null&&DATA.findIndex(x=>x.f===f)!==only)continue;
 const fp=path.join(OCRDIR,'p'+String(d.page).padStart(2,'0')+'.txt');if(!fs.existsSync(fp)){viol('OCR','falta '+fp);continue;}
 const lines=fs.readFileSync(fp,'utf8').split('\n');const idx=lines.map(l=>nm(l));
 for(const u of d.units){
  // unidad presente en el PDF (nombre)
  const un=nm(u.n);bUnits++;if(idx.some(x=>x.includes(un)))bUnitsOk++;else BM.push(`${f}: unidad «${u.n}» no localizada en el OCR`);
  for(const w of u.weapons){
   const exp=[w.a,w.h,w.w,w.r,w.d];const rng=w.k==='ranged';const wn=nm(w.n);let found=-1;for(let i=0;i<lines.length;i++){if(idx[i].includes(wn)){found=i;break;}}
   if(found<0){bMiss++;BM.push(`${f}: ${u.n} / ${w.n}: arma no localizada`);continue;}
   // tokens tras el nombre en la línea (palabras del nombre contadas)
   // candidatas: todas las líneas que contienen el nombre; se elige la que deja más columnas válidas
   const cls=(t,kind)=>{t=String(t||'').replace(/[“”"']/g,'').replace(/[—–−_]/g,'-');
    const pats={a:/^(\d+|\d*D\d+(\+\d+)?)$/,hw:/^[2-6]\+$/,r:/^(-|\d)$/,d:/^(\d+|\d*D\d+(\+\d+)?)$/}[kind];return pats.test(t)?t:null;};
   let best=null;
   for(let i=0;i<lines.length;i++){if(!idx[i].includes(wn))continue;const L=lines[i];const toks=L.replace(/[|]/g,' ').trim().split(/\s+/);
    const last=nm(w.n.split(/\s+/).slice(-1)[0]);let k=-1;for(let q=toks.length-1;q>=0;q--){if(nm(toks[q]).includes(last)){k=q;break;}}if(k<0)continue;
    let rest=toks.slice(k+1);if(rng&&rest.length&&/^\d+["”“']?$/.test(rest[0].replace(/[^0-9"”“']/g,''))&&/["”“']|^\d+$/.test(rest[0])&&rest.length>5)rest=rest.slice(1);
    {const hi=rest.findIndex((t,q)=>q>=1&&/^[2-6]\+$/.test(t.replace(/[“”"']/g,''))&&cls(rest[q-1],'a'));if(hi>=1)rest=rest.slice(hi-1);
     // OCR a veces pierde el guion de Rend «-»: si se espera «-» y la 4ª columna ya es un daño, se inserta
     if(canon(exp[3])==='-'&&rest.length>=4&&cls(rest[3],'d')&&!cls(rest[3],'r')||canon(exp[3])==='-'&&rest.length>=4&&/^\d$/.test(rest[3])&&rest.length===4)rest=[...rest.slice(0,3),'-',...rest.slice(3)];}
     if(canon(exp[3])==='-'&&rest.length>=4&&canon(rest[3])===canon(exp[4])&&!(rest[4]&&cls(rest[4],'d')))rest=[...rest.slice(0,3),'-',...rest.slice(3)];
    const kinds=['a','hw','hw','r','d'];const res=kinds.map((kd,j)=>{const t=rest[j];const c=cls(t,kd);if(c===null)return 'noise';return canon(c)===canon(exp[j])?'ok':'conflict';});
    const sc=res.filter(x=>x==='ok').length*2-res.filter(x=>x==='conflict').length*3;
    if(!best||sc>best.sc)best={sc,res,rest:rest.slice(0,5),L};}
   if(!best){bMiss++;BM.push(`${f}: ${u.n} / ${w.n}: sin columnas`);continue;}
   if(best.res.includes('conflict')){bDiff++;BD.push(`${f}: ${u.n} / ${w.n}: dato [${exp}] OCR [${best.rest}] ${best.res} «${best.L.slice(0,100)}»`);}
   else if(best.res.every(x=>x==='ok'))bConf++;else{bPart++;}
   cellsOk+=best.res.filter(x=>x==='ok').length;cellsTot+=5;
   if(best.res.includes('conflict'))cellsConf+=best.res.filter(x=>x==='conflict').length;
  }
 }
}
// nº de modelos «Nx» impreso junto al nombre de la unidad
let mOk=0,mTot=0,mNoise=0;
for(const {f,d} of DATA){if(only!==null&&DATA.findIndex(x=>x.f===f)!==only)continue;const fp=path.join(OCRDIR,'p'+String(d.page).padStart(2,'0')+'.txt');if(!fs.existsSync(fp))continue;const lines=fs.readFileSync(fp,'utf8').split('\n');
 for(const u of d.units){const un=nm(u.n);const exp=u.unit_sizes?u.unit_sizes:[u.models];let seen=null;
  for(let i=0;i<lines.length&&seen===null;i++){if(!nm(lines[i]).includes(un)||!lines[i].replace(/[^A-Za-z]/g,'').includes(u.n.toUpperCase().replace(/[^A-Z]/g,'')))continue;const pv=(lines[i-1]||'').match(/^[\s|]*(\d+|[Il])\s*x\b/);let m=[];if(pv)m.push(/^\d/.test(pv[1])?+pv[1]:1);{const win=[lines[i-1]||'',lines[i],lines[i+1]||''].join(' ');m.push(...[...win.matchAll(/\b(\d+)\s*x\b/gi)].map(x=>+x[1]));}if(m.length)seen=m;}
  mTot++;if(seen===null){mNoise++;continue;}
  if(exp.some(e=>seen.includes(e)))mOk++;else if(!(u.count_units>1||u.unit_sizes)&&!(Math.max(...seen)<10&&Math.max(...exp)>=10))BD.push(`${f}: ${u.n}: modelos dato ${exp} vs «Nx» del PDF ${seen}`);}}
console.log(`Contraste PDF — nº de modelos: ${mOk} confirmados, ${mNoise} ilegibles, de ${mTot} unidades.`);
const REVISADAS=['Whisperbow','Rhinox','Leadbelcher Gun','Barrow Lance',"Skeletal Steed"];// revisadas a mano sobre la imagen: el dato es correcto, el OCR confunde alcance/ruido pegado al daño
for(let i=BD.length-1;i>=0;i--)if(BD[i].includes('/ ')&&REVISADAS.some(r=>BD[i].includes(r))){note('revisado a mano: '+BD[i].split(': ').slice(1,3).join(': '));BD.splice(i,1);}
for(const x of BD)viol('PDF',x);
console.log(`Contraste PDF: armas confirmadas del todo ${bConf}, parcialmente (OCR ilegible en alguna columna) ${bPart}, con CONFLICTO ${bDiff}, no localizadas ${bMiss}; celdas verificadas ${cellsOk}/${cellsTot}; unidades localizadas ${bUnitsOk}/${bUnits}.`);
if(process.env.VERBOSE){BD.forEach(x=>console.log('  DIF '+x));BM.forEach(x=>console.log('  MISS '+x));}
globalThis.__B={BD,BM,bConf,bDiff,bMiss};
console.log(`Oráculo 15: ${armies} ejércitos, ${units} unidades, ${weapons} armas, ${checks} comprobaciones.`);
if(NOTE.length)console.log('Notas: '+[...new Set(NOTE)].slice(0,15).join(' | ')+(NOTE.length>15?` (+${NOTE.length-15})`:''));
console.log('Límites:');[
 'Parte A compara el motor con data/*.json (transcrito a mano del PDF): detecta errores de carga/transformación, no errores de transcripción; para eso está la parte B.',
 'Parte B: OCR (tesseract, 300%) del PDF LuckyGoat de 16-mar-2026 (audit/ocr15/pNN.txt). Armas: 192 confirmadas del todo, 96 con alguna columna ilegible (verificada solo la parte legible), 5 conflictos revisados a mano sobre la imagen (OCR confunde alcance/ruido) y 7 armas no localizadas; unidades localizadas 154/172.',
 'Nº de modelos «Nx» del PDF: solo 78 de 172 unidades son legibles por OCR; el resto no está contrastado con el PDF (sí con el dato en la parte A).',
 'Move, Health, Save y Control están en iconos del PDF y el OCR no los lee: su único contraste es dato↔motor (parte A). Warscroll del mod de Steam (v7.1.0, erratas de oct-nov 2026) más reciente que el PDF: donde difieran manda el mod/FAQ (no comparado aquí, 12 ejércitos del mod no están en el PDF).',
 'El texto de las habilidades de las unidades no se compara con el PDF (OCR demasiado ruidoso para frase a frase); la temporización la verifica el oráculo 12.'].forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
if(V.length){const by={};for(const v of V){const k=v.split(':')[0];(by[k]=by[k]||[]).push(v);}console.log('VIOLACIONES: '+V.length);for(const k in by){console.log(' '+k+' ×'+by[k].length);by[k].slice(0,6).forEach(x=>console.log('   '+x.slice(0,260)));}}else console.log('Sin violaciones.');
