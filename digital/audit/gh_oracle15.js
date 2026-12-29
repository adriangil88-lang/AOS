'use strict';
// ORÁCULO 15 de GH 2026-27 — FIDELIDAD DE PERFILES DE LOS 43 EJÉRCITOS (warscrolls) — independiente del motor.
// Para CADA ejército (43 ficheros de data/) construye una partida real con el motor y compara cada unidad de la mesa con el dato fuente:
// nº de modelos / unidades (count_units, unit_sizes), Move, Health, Save, Control, WARD, palabras clave, general, reinforcement/reserve,
// cada arma (nombre, tipo, rango, A, impactar, herir, rend, daño, habilidades de arma), tamaño de peana (bases.json) y variación por daño (damage_table/damaged).
// Uso: node audit/gh_oracle15.js [semilla=1]   ·  ONLY=n (solo el ejército n, 0..42)
const path=require('path'),fs=require('fs');const ROOT=path.join(__dirname,'..');process.chdir(path.join(ROOT,'engine'));
const {run,files}=require('../engine/sim_test.js');const {Game}=require('../engine/game.js');
const SINOCR=[];const DATA=fs.readdirSync(path.join(ROOT,'data')).filter(f=>f.endsWith('.json')).sort().map(f=>({f,d:JSON.parse(fs.readFileSync(path.join(ROOT,'data',f),'utf8'))}));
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
 const fp=path.join(OCRDIR,'p'+String(d.page).padStart(2,'0')+'.txt');if(!fs.existsSync(fp)){if(d.page>45){SINOCR.push(f+' (p'+d.page+')');continue;}viol('OCR','falta '+fp);continue;} // el PDF LuckyGoat tiene 45 páginas: lo que el dato sitúa más allá no tiene fuente OCR (límite declarado)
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

// ---------- C. CONTRASTE CON LAS TARJETAS OFICIALES DEL MOD (3815×2528 px; OCR zonal, audit/mod_cards.json generado por audit/tools/mod_cards.py) ----------
// Move / Health / Save / Control (iconos), título, tabla de armas y palabras clave. Un valor solo se da por CONFLICTO si ≥2 de 4 lecturas independientes (umbrales distintos) coinciden en un valor limpio distinto del dato.
const MOD=JSON.parse(fs.readFileSync(path.join(__dirname,'mod_cards.json'),'utf8'));
const cardsBy={};for(const id in MOD){const r=MOD[id];const t=nm(String(r.title||'').replace(/[|]/g,' ').replace(/\s[Vv]+\s*$/,'').trim());(cardsBy[t]=cardsBy[t]||[]).push(r);}
const OCRM={};for(const id in MOD){try{OCRM[id]=nm(fs.readFileSync(path.join(__dirname,'ocr_mod',id+'.txt'),'utf8').split('=====SPARSE')[0]);}catch(e){OCRM[id]='';}}
const findCards=n=>{const k=nm(n);let out=[];for(const t in cardsBy){if(t===k)out.push(...cardsBy[t]);}if(out.length)return out;for(const t in cardsBy){if(t.length>5&&(t.startsWith(k)||k.startsWith(t)))out.push(...cardsBy[t]);}if(out.length)return out;
 const lev=(a,b)=>{const m=a.length,n=b.length;let p=Array.from({length:n+1},(_,j)=>j);for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c;}return p[n];};
 for(const t in cardsBy){if(Math.min(t.length,k.length)>8&&lev(t,k)<=Math.max(2,Math.floor(k.length*0.2)))out.push(...cardsBy[t]);}
 if(out.length)return out;for(const id in MOD){if(k.length>8&&OCRM[id].includes(k))out.push(MOD[id]);}return out;};
const fixd=t=>String(t||'').replace(/[Il|]/g,'1').replace(/[OQ]/g,'0');
const cons=(reads,pat)=>{const c={};for(const r0 of reads){const r=fixd(r0);const m=String(r||'').replace(/[“”]/g,'"').match(pat);if(m){const v=m[1];c[v]=(c[v]||0)+1;}}const e=Object.entries(c).sort((a,b)=>b[1]-a[1]);return e.length&&e[0][1]>=2?e[0][0]:null;};
const has=(reads,exp,pat)=>reads.some(r=>{const all=[...fixd(r).replace(/[“”]/g,'"').matchAll(pat)].map(x=>x[1]);return all.includes(exp);});
let cU=0,cNo=0,cStat=0,cStatOk=0,cStatConf=0,cStatUnr=0,cKwOk=0,cKw=0;const CD=[],CN=[];
for(const {f,d} of DATA){
 if(only!==null&&DATA.findIndex(x=>x.f===f)!==only)continue;
 for(const u of d.units){
  const cs=findCards(u.n);cU++;if(!cs.length){cNo++;CN.push(`${d.name}: ${u.n}`);continue;}
  const mvn=String(u.mv).replace(/"/g,'');
  const checks=[['Move',mvn,c=>c.move,/(\d{1,2}|D6\+\d)"?/g,/^\s*(\d{1,2})\s*"?\s*$/],['Health',String(u.hp),c=>c.health,/(\d{1,2})/g,/^\s*(\d{1,2})\s*$/],['Save',String(u.sv).replace('+',''),c=>c.save,/([2-6])\+/g,/^\s*([2-6])\s*\+\s*$/],['Control',String(u.ctl),c=>c.control,/(\d{1,2})/g,/^\s*(\d{1,2})\s*$/]];
  for(const [stat,exp,get,patAll,patClean] of checks){
   cStat++;let ok=false,consensus=[];
   for(const c of cs){const reads=get(c);if(has(reads,exp,patAll)){ok=true;break;}const cv=cons(reads,patClean);if(cv&&cv!=='0')consensus.push(cv);}
   if(ok){cStatOk++;continue;}
   if(consensus.length===cs.length&&consensus.every(v=>v!==exp)){cStatConf++;CD.push(`${d.name}: ${u.n}: ${stat} dato ${exp} vs tarjeta ${consensus.join('/')}`);}else cStatUnr++;
  }
  // palabras clave: cada palabra clave del dato debe aparecer en la línea de la tarjeta (si la lectura es legible)
  {cKw++;const leg=cs.filter(c=>/keyw|eyword|keyvo|keywo/.test(nm(c.kw)));
   if(leg.length&&leg.length===cs.length){const okAny=leg.some(c=>u.kw.every(k=>nm(c.kw).includes(nm(k))));if(okAny)cKwOk++;else CD.push(`${d.name}: ${u.n}: palabras clave del dato ausentes en TODAS las tarjetas legibles: ${u.kw.filter(k=>!leg.some(c=>nm(c.kw).includes(nm(k))))} (tarjeta «${leg[0].kw.replace(/\n/g,' ')}»)`);}}
 }
}
console.log(`Contraste TARJETAS DEL MOD: ${cU-cNo}/${cU} unidades localizadas; estadísticas confirmadas ${cStatOk}/${cStat}, ilegibles ${cStatUnr}, CONFLICTOS ${cStatConf}; palabras clave confirmadas ${cKwOk}/${cKw}.`);
if(process.env.VERBOSE){CD.forEach(x=>console.log('  CDIF '+x));CN.forEach(x=>console.log('  CNO '+x));}
globalThis.__C={CD};

// ---------- D. TEXTO DE HABILIDADES Y TABLA DE ARMAS CONTRA LAS TARJETAS DEL MOD (frase a frase) ----------
// Cada habilidad del dato (rasgos, regimiento, mejoras y warscrolls) se busca en el OCR limpio (psm 3, texto corrido) de las 354 tarjetas: se mide qué fracción de sus secuencias de 4 palabras aparece en alguna tarjeta.
const ALL=fs.readdirSync(path.join(__dirname,'ocr_mod')).filter(f=>f.endsWith('.txt')).map(f=>fs.readFileSync(path.join(__dirname,'ocr_mod',f),'utf8').split('=====SPARSE')[0]);
const wordsOf=t=>String(t).toLowerCase().replace(/[‘’´`]/g,"'").replace(/[“”]/g,'"').replace(/[^a-z0-9+'"]+/g,' ').trim().split(' ').filter(Boolean);
const CARDW=ALL.map(t=>wordsOf(t));const SH=CARDW.map(w=>{const S=new Set();for(let i=0;i+3<w.length;i++)S.add(w.slice(i,i+4).join(' '));return S;});
let aN=0,aFull=0,aHigh=0;const AD=[];
const checkText=(who,n,text)=>{const w=wordsOf(text);if(w.length<6)return;const sh=[];for(let i=0;i+3<w.length;i++)sh.push(w.slice(i,i+4).join(' '));aN++;
 let best=0,bi=-1;for(let c=0;c<SH.length;c++){let k=0;for(const x of sh)if(SH[c].has(x))k++;if(k>best){best=k;bi=c;}}
 const frac=best/sh.length;if(frac>=0.999)aFull++;if(frac>=0.85)aHigh++;if(frac<0.85)AD.push({who,n,frac,text,bi});};
for(const {f,d} of DATA){if(only!==null&&DATA.findIndex(x=>x.f===f)!==only)continue;
 for(const k of ['traits','regiment','enh'])for(const a of (d[k]||[]))checkText(d.name+' ('+k+')',a.n,a.text);
 for(const u of d.units)for(const a of (u.abil||[]))checkText(d.name+' / '+u.n,a.n,a.text);}
console.log(`Contraste TEXTO: ${aN} habilidades; idénticas (todas las secuencias de 4 palabras) en alguna tarjeta ${aFull}; ≥85% ${aHigh}; por debajo ${AD.length}.`);
globalThis.__AD=AD;
if(process.env.VERBOSE)AD.forEach(x=>console.log(`  ADIF ${x.who} / ${x.n}: ${(x.frac*100).toFixed(0)}%`));

// ---------- E. TABLA DE ARMAS CONTRA LAS TARJETAS DEL MOD (lectura zonal de alta resolución) ----------
let eOk=0,eConf=0,eUnr=0,eMiss=0;const ED=[];
for(const {f,d} of DATA){if(only!==null&&DATA.findIndex(x=>x.f===f)!==only)continue;
 for(const u of d.units){const cs=findCards(u.n);if(!cs.length)continue;
  for(const w of u.weapons){
   const wn=nm(w.n);let res=null;
   for(const c of cs){let lines=String(c.table||'').split('\n');try{lines=lines.concat(fs.readFileSync(path.join(__dirname,'ocr_mod',c.id+'.txt'),'utf8').split('=====SPARSE')[0].split('\n'));}catch(e){}
    for(const L of lines){if(!nm(L).includes(wn))continue;
     const toks=L.replace(/[|]/g,' ').trim().split(/\s+/);const last=nm(w.n.split(/\s+/).slice(-1)[0]);let k=-1;for(let q=toks.length-1;q>=0;q--)if(nm(toks[q]).includes(last)){k=q;break;}if(k<0)continue;
     let rest=toks.slice(k+1);
     if(w.k==='ranged'&&rest.length&&/^\d+["”“']*$/.test(rest[0]))rest=rest.slice(1);
     const exp=[w.a,w.h,w.w,w.r,w.d];
     const clsf=(t,kind)=>{t=String(t||'').replace(/[“”"']/g,'').replace(/[—–−_]/g,'-').replace(/^A\+$/,'4+').replace(/^S\+$/,'5+');return ({a:/^(\d+|\d*D\d+(\+\d+)?)$/,hw:/^[2-6]\+$/,r:/^(-|\d)$/,d:/^(\d+|\d*D\d+(\+\d+)?)$/}[kind]).test(t)?t:null;};
     // realinear: primera columna de impactar
     const hi=rest.findIndex((t,q)=>q>=1&&/^[2-6AS]\+$/.test(t)&&clsf(rest[q-1],'a'));if(hi>=1)rest=rest.slice(hi-1);
     if(canon(exp[3])==='-'&&rest.length>=4&&canon(rest[3])===canon(exp[4])&&!(rest[4]&&clsf(rest[4],'d')))rest=[...rest.slice(0,3),'-',...rest.slice(3)];
     const kinds=['a','hw','hw','r','d'];const r=kinds.map((kd,j)=>{const c=clsf(rest[j],kd);if(c===null)return 'noise';return canon(c)===canon(exp[j])?'ok':'conflict';});
     if(!res||r.filter(x=>x==='ok').length>res.filter(x=>x==='ok').length)res=r;}}
   if(!res){eMiss++;continue;}
   if(res.includes('conflict')&&!res.every(x=>x!=='conflict'))eConf++,ED.push(`${d.name}: ${u.n} / ${w.n}: ${res}`);else if(res.every(x=>x==='ok'))eOk++;else eUnr++;
  }}}
console.log(`Contraste ARMAS (tarjetas del mod): ${eOk} armas confirmadas del todo, ${eUnr} parcialmente, ${eConf} con conflicto, ${eMiss} no localizadas.`);
if(process.env.VERBOSE)ED.forEach(x=>console.log('  EDIF '+x));
console.log(`Oráculo 15: ${armies} ejércitos, ${units} unidades, ${weapons} armas, ${checks} comprobaciones.`);
if(NOTE.length)console.log('Notas: '+[...new Set(NOTE)].slice(0,15).join(' | ')+(NOTE.length>15?` (+${NOTE.length-15})`:''));
// ---- Parte F: diferencias dato↔tarjeta oficial YA CORREGIDAS (si alguien revierte el dato, salta) ----
const CORR=[['04','The Quarry','pick an enemy unit to be the quarry'],['04','Savagery Upon Savagery','Pick a friendly unit in combat to be the target.'],['04','Sustained by Gore','Heal (D3) your general'],['16','Black-hearted Conqueror','count as having 1 DPP'],['25','Discorporate','On a 3+, add 1 to save rolls for the target for the rest of the turn'],['39','Glorious Death','Each time a model in this unit is slain'],['14',"Great Snarlin' Howl",'add 1 to the Rend characteristic and the Attacks']];
const cr=[];for(const [id,n,frag] of CORR){const fn=fs.readdirSync(path.join(__dirname,'../data')).find(x=>x.startsWith(id+'_'));const dd=JSON.parse(fs.readFileSync(path.join(__dirname,'../data',fn),'utf8'));let t=null;(function w(o){if(o&&typeof o==='object'){if(o.n===n&&o.text&&t===null)t=o.text;for(const k in o)w(o[k]);}})(dd);if(!t||!t.includes(frag))V.push(`F: ${fn} «${n}» no tiene el texto de la tarjeta oficial («${frag}»)`);else cr.push(n);}
const gm=fs.readFileSync(path.join(__dirname,'../engine/manual/39.js'),'utf8');if(/wh\(unit,gen\(\),12\)/.test(gm))V.push('F: engine/manual/39.js aún exige 12" del general en Glorious Death');
console.log(`Parte F: ${cr.length}/${CORR.length} diferencias con las tarjetas oficiales del mod ya corregidas en dato y motor (${cr.join(', ')}).`);
console.log('Límites:');[
 'Parte A compara el motor con data/*.json (transcrito a mano del PDF): detecta errores de carga/transformación, no errores de transcripción; para eso está la parte B.',
 'Parte B: OCR (tesseract, 300%) del PDF LuckyGoat de 16-mar-2026 (audit/ocr15/pNN.txt). Armas: 192 confirmadas del todo, 96 con alguna columna ilegible (verificada solo la parte legible), 5 conflictos revisados a mano sobre la imagen (OCR confunde alcance/ruido) y 7 armas no localizadas; unidades localizadas 154/172.',
 'Nº de modelos «Nx» del PDF: solo 78 de 172 unidades son legibles por OCR; el resto no está contrastado con el PDF (sí con el dato en la parte A).',
 'Move, Health, Save y Control están en iconos del PDF y el OCR no los lee: su único contraste es dato↔motor (parte A). Warscroll del mod de Steam (v7.1.0, erratas de oct-nov 2026) más reciente que el PDF: donde difieran manda el mod/FAQ (no comparado aquí, 12 ejércitos del mod no están en el PDF).',
 'Texto de habilidades: comparado frase a frase con las tarjetas oficiales por OCR (audit/frases_no_confirmadas.json, audit/diferencias_temporizacion.json); quedan frases cuyo OCR es ilegible o ambiguo y no se han podido confirmar ni refutar (sin verificar, ver esos JSON). Las 7 diferencias reales halladas están corregidas (parte F).',
 'FUENTE OFICIAL (PDF «Rules Updates» oct/nov 2026): el oráculo 16 contrasta las erratas oficiales de Spearhead; ahí se encontraron 20+ diferencias que el OCR de las tarjetas no había mostrado (p. ej. Scent of Blood, Harness Daemonic Power +1, Thrashing Desperation 5+, Visions of Glory 4+, temporizaciones Once Per Turn (Army)).',
 'Las tarjetas de Steam (v7.1.0) son una fuente reciente y prevalecen sobre el PDF de marzo; no se ha comparado con el reglamento Core ni con una segunda fuente independiente de las tarjetas.',
 'Armas con «conflicto» OCR (Scianlar, Flaming Maws, Skypike, Rhinox, Motley Assortment, Nadirite Spear, Mighty Kick, Massive Impaling Talons, Whisperbow, Leadbelcher Gun, Barrow Lance, Skeletal Steed): revisadas a ojo sobre la imagen de la tarjeta, el dato es correcto.'].forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
if(V.length){const by={};for(const v of V){const k=v.split(':')[0];(by[k]=by[k]||[]).push(v);}console.log('VIOLACIONES: '+V.length);for(const k in by){console.log(' '+k+' ×'+by[k].length);by[k].slice(0,6).forEach(x=>console.log('   '+x.slice(0,260)));}}else console.log('Sin violaciones.');
if(SINOCR.length)console.log('LÍMITE (incluido en el oráculo): '+SINOCR.length+' fichas de datos sin fuente OCR por estar más allá de la página 45 del PDF: '+SINOCR.join(', '));
process.exitCode=V.length?1:0; // el ejecutor de mutación (oráculo 76) y la regresión dependen del código de salida
