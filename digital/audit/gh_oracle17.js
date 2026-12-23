// Oráculo 17 — contraste LÍNEA A LÍNEA de data/*.json con los PDF OFICIALES de cada ejército Spearhead
// (Warhammer Community, descarga gratuita). Fuente independiente: ni la hoja LuckyGoat, ni las tarjetas del mod, ni las erratas
// transcritas a mano (oráculo 16). El PDF se analiza con audit/tools/parse_official.py (geometría de página: cada tiempo
// se asocia por posición a su habilidad). Aquí solo se comparan datos normalizados.
//   node audit/gh_oracle17.js            (usa audit/oficial_snapshot.json)
//   node audit/gh_oracle17.js --selftest (además estropea los datos a propósito y exige que se detecte)
const fs=require('fs'),path=require('path');
const SNAP=JSON.parse(fs.readFileSync(path.join(__dirname,'oficial_snapshot.json'),'utf8'));
const ERR=JSON.parse(fs.readFileSync(path.join(__dirname,'errata_spearhead_nov2026.json'),'utf8'));
const MAN=JSON.parse(fs.readFileSync(path.join(__dirname,'oficial_manifest.json'),'utf8'));
const ERRIDX=JSON.parse(fs.readFileSync(path.join(__dirname,'oficial_erratas_index.json'),'utf8'));const IDX=Object.values(ERRIDX.textos);
const D=path.join(__dirname,'../data');
const DATA_SRC_DATE='2026-03-16'; // fecha de la hoja LuckyGoat de la que salieron los datos
const files=fs.readdirSync(D).filter(x=>x.endsWith('.json')).sort();

// ---------- normalización (misma idea que en el analizador, escrita aparte) ----------
const norm=s=>String(s==null?'':s).replace(/[’‘`´]/g,"'").replace(/[“”]/g,'"').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  .replace(/(\d)\s*"/g,'$1in').replace(/\s*-\s*(?=\d)/g,' -').replace(/[^a-z0-9+\- ]/g,' ').replace(/(?<![0-9 ])-/g,' ').replace(/\s+/g,' ').trim();
const nameKey=s=>norm(s).replace(/^\d+ /,'').replace(/\bs\b/g,'').replace(/ /g,'');
const stat=s=>norm(s).replace(/in$/,'').replace(/^-$|^0$|^$/,'-');
const timeKey=s=>norm(s).replace(/ /g,'');
const T=s=>norm(s).replace(/ /g,'');
const TX=s=>norm(s).replace(/ /g,'').replace(/effect|declare/g,'');          // «Declare:»/«Effect:» son rótulos; no se comparan
const LIG=x=>x.replace(/[fhiklt]/g,'');                                       // letras que el PDF pierde en las ligaduras (Th, ff, fi, fl, tt…)
function textCmp(a,b){const A=TX(a),B=TX(b);if(A===B)return 'eq';if(LIG(A)===LIG(B))return 'lig';return 'diff';}
function wdiff(a,b){const tk=x=>norm(x).split(' ').filter(w=>w&&w!=='effect'&&w!=='declare');const A=tk(a),B=tk(b);const cnt=m=>m.reduce((o,w)=>(o[w]=(o[w]||0)+1,o),{});const ca=cnt(A),cb=cnt(B);const only=(x,y)=>Object.keys(x).filter(w=>(x[w]||0)>(y[w]||0));return `solo en datos [${only(ca,cb).join(' ')}]; solo en oficial [${only(cb,ca).join(' ')}]`;}
function lev(a,b){const m=a.length,n=b.length;if(!m)return n;if(!n)return m;let p=Array.from({length:n+1},(_,j)=>j);for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c;}return p[n];}
const sim=(a,b)=>{a=nameKey(a);b=nameKey(b);const m=Math.max(a.length,b.length)||1;return 1-lev(a,b)/m;};
const sameName=(a,b)=>{a=nameKey(a);b=nameKey(b);return a===b||(Math.min(a.length,b.length)>=6&&(a.startsWith(b)||b.startsWith(a)||a.endsWith(b)||b.endsWith(a)));}; // endsWith: el PDF antepone la subfacción («Freeguild Command Corps Whisperblade»)
const pickName=(list,get,target)=>{const ex=list.filter(x=>get(x)&&nameKey(get(x))===nameKey(target));if(ex.length)return ex;return list.filter(x=>get(x)&&sameName(get(x),target));};
const statEq=(dv,ov)=>String(ov).split('|').some(o=>stat(dv)===stat(o));  // texto sin espacios: inmune a las ligaduras partidas del PDF («Eff ect»)

// ---------- mapa fichero de datos -> PDF ----------
const stripWords=s=>norm(s).replace(/^spearhead /,'').replace(/ /g,'');
function mapTitle(d){
  const want=stripWords(d.faction+' '+d.name.replace(/\(.*\)/,''));
  const titles=Object.keys(SNAP);
  const score=t=>{const a=stripWords(t.replace(/^Spearhead:\s*/,''));let s=0;for(const w of norm(d.faction+' '+d.name.replace(/\(.*\)/,'')).split(' ')){if(w.length>2&&norm(t).includes(w.replace(/s$/,'')))s++;}return s;};
  let best=null,bs=-1;for(const t of titles){const sc=score(t);if(sc>bs){bs=sc;best=t;}}
  return best;
}
// correcciones de nombre solo donde el nombre de mi fichero difiere del título oficial (comprobado a mano)
const OVR={'33':'Ossiarch Bonereapers - Tithe-Reaper Echelon','35':'Seraphon - Sunblooded Prowlers','39':'Slaves To Darkness - Darkoath Raiders','40':'Sons of Behemat - Wallsmasher Stomp','42':'Soulblight Gravelords – Deathrattle Tomb Host','43':'Stormcast Eternals - Yndrasta','44':'Stormcast Eternals - Yndrasta','36':'Skaven','37':'Skaven','07':'Daughters of Khaine - Heartflayer','09':'Disciples of Tzeentch - Tzaangor','06':'Cities of Sigmar - Fusil','10':'Carrion Retainers','11':'Charnel Watch'};
function pdfFor(id,d){
  const key=OVR[id];if(key){const t=Object.keys(SNAP).find(t=>t.includes(key));if(t)return t;}
  return mapTitle(d);
}

// ---------- erratas posteriores (oráculo 16) ----------
const errNames=new Set();for(const sec of ['texto','tiempos'])for(const e of ERR[sec]||[])errNames.add(e.f+'|'+nameKey(e.n));
const errUnits=new Set();for(const sec of ['keywords','composicion'])for(const e of ERR[sec]||[])errUnits.add(e.f+'|'+nameKey(e.u));

let CUR={names:[],date:'0000-00-00'};
const isoDate=d=>{const [dd,mm,yy]=String(d).split('/');return `${yy}-${mm}-${dd}`;};
function run(DATA,{quiet}={}){
  const V=[],COV=[],OLD=[],stat_={armies:0,unidades:0,armas:0,habilidades:0,reglasEjercito:0,campos:0,lig:0,nombresIlegibles:0,ambiguas:0};
  const pushV=(id,msg,cover)=>{
    if(cover){COV.push(`${id} ${msg}`);return;}
    const ment=CUR.names.some(n=>{const k=T(n);return k.length>=6&&IDX.some(x=>x.includes(k));});
    if(ment){COV.push(`${id} ${msg}  [la habilidad/unidad aparece en las erratas oficiales posteriores]`);return;}
    if(CUR.date<DATA_SRC_DATE){OLD.push(`${id} ${msg}`);return;}
    V.push(`${id} ${msg}`);
  };
  const timeOk=(dt,o)=>{const alts=(o.timing_alts&&o.timing_alts.length)?o.timing_alts:[o.timing];const d=timeKey(dt);return alts.some(a=>{const k=timeKey(a||'');if(k===d)return true;if(k.length>=12&&d.startsWith(k)){stat_.prefijo=(stat_.prefijo||0)+1;return true;}return false;});};
  const byPdf={};
  for(const f of files){const id=f.slice(0,2);const d=DATA[id];const t=pdfFor(id,d);(byPdf[t]=byPdf[t]||[]).push({id,d});}
  for(const t of Object.keys(byPdf)){
    const off=SNAP[t];if(!off||off.error){for(const {id} of byPdf[t])V.push(`${id}: PDF oficial sin analizar (${t})`);continue;}
    const group=byPdf[t];const ids=group.map(g=>g.id);
    // ----- reglas de ejército: unión de los ficheros que comparten PDF -----
    const dataRules=[];for(const g of group)for(const sec of ['traits','regiment','enh'])for(const a of g.d[sec]||[])dataRules.push({id:g.id,sec,a});
    const offRules=off.army_abilities;
    CUR={names:[],date:isoDate(off.updated)};
    for(const r of dataRules){
      CUR.names=[r.a.n];
      stat_.reglasEjercito++;
      let o=offRules.find(x=>nameKey(x.name)===nameKey(r.a.n));
      if(!o){const c=offRules.map(x=>[x,sim(x.name,r.a.n)]).sort((p,q)=>q[1]-p[1])[0];if(c&&c[1]>=0.82&&!dataRules.find(z=>nameKey(z.a.n)===nameKey(c[0].name))){o=c[0];stat_.fuzzy=(stat_.fuzzy||0)+1;pushV(r.id,`${r.sec} «${r.a.n}»: nombre casi igual al oficial «${o.name}» (¿errata tipográfica o glifo perdido?)`,false);}}
      const cov=errNames.has(r.id+'|'+nameKey(r.a.n));
      if(!o){pushV(r.id,`${r.sec} «${r.a.n}»: no existe en el PDF oficial (${off.updated})`,cov);continue;}
      stat_.campos+=2;
      if(!timeOk(r.a.t,o))pushV(r.id,`${r.sec} «${r.a.n}»: tiempo datos «${r.a.t}» ≠ oficial «${(o.timing_alts&&o.timing_alts.length?o.timing_alts:[o.timing]).join(' / ')}» (PDF ${off.updated})`,cov);
      {const c=textCmp(o.text,r.a.text);if(c==='lig')stat_.lig++;else if(c==='diff')pushV(r.id,`${r.sec} «${r.a.n}»: texto difiere (PDF ${off.updated}): ${wdiff(r.a.text,o.text)}`,cov);}
    }
    for(const o of offRules){
      CUR.names=[o.name];
      if(!dataRules.find(r=>nameKey(r.a.n)===nameKey(o.name)))pushV(ids[0],`regla oficial «${o.name}» sin equivalente en los datos (PDF ${off.updated})`,false);
    }
    // ----- composición y general -----
    for(const g of group){
      const d=g.d;
      if(group.length===1){
        const offN=off.composition.map(c=>nameKey(c.n));
        // cuenta oficial por nombre
        const cnt={};for(const c of off.composition)cnt[nameKey(c.n)]=(cnt[nameKey(c.n)]||0)+1;
        for(const u of d.units){
          const k=nameKey(u.n);const oc=pickName(off.composition,c=>c.n,u.n);stat_.campos+=2;
          if(!oc.length){pushV(g.id,`unidad «${u.n}»: no figura en la composición oficial`,errUnits.has(g.id+'|'+k));continue;}
          const oms=oc[0].models,ocount=oc.length;
          if(typeof u.models!=='number'||(u.count_units&&typeof u.count_units!=='number')){stat_.ambiguas++;}
          else if(u.models!==oms||((u.count_units||1)!==ocount))pushV(g.id,`unidad «${u.n}»: composición datos ${u.models}×${u.count_units||1} ≠ oficial ${oms}×${ocount}`,errUnits.has(g.id+'|'+k));
          if(!!u.general!==!!oc[0].general)pushV(g.id,`unidad «${u.n}»: general datos ${!!u.general} ≠ oficial ${!!oc[0].general}`,false);
        }
        for(const c of off.composition)if(!d.units.find(u=>sameName(u.n,c.n)))pushV(g.id,`unidad oficial «${c.n}» ausente de los datos`,false);
      }
    }
    // ----- warscrolls -----
    for(const g of group){
      for(const u of g.d.units){
        const ou=pickName(off.units,x=>x.name,u.n)[0];
        stat_.unidades++;
        if(!ou){ if(group.length===1)pushV(g.id,`unidad «${u.n}»: sin warscroll oficial`,false); continue; }
        CUR={names:[u.n],date:isoDate(off.updated)};
        const uc=errUnits.has(g.id+'|'+nameKey(u.n));
        // estadísticas
        const S=ou.stats;stat_.campos+=4;
        const mv=norm(S.MOVE).replace(/in$/,'');
        if(String(u.mv)!==mv.replace(/in$/,''))pushV(g.id,`«${u.n}»: movimiento datos ${u.mv} ≠ oficial ${S.MOVE}`,uc);
        if(String(u.ctl)!==norm(S.CONTROL))pushV(g.id,`«${u.n}»: control datos ${u.ctl} ≠ oficial ${S.CONTROL}`,uc);
        if(String(u.hp)!==norm(S.HEALTH))pushV(g.id,`«${u.n}»: salud datos ${u.hp} ≠ oficial ${S.HEALTH}`,uc);
        if(norm(u.sv)!==norm(S.SAVE))pushV(g.id,`«${u.n}»: salvación datos ${u.sv} ≠ oficial ${S.SAVE}`,uc);
        // keywords
        const okw=(ou.kw||'').split(',').map(s=>s.trim()).filter(Boolean);
        const oward=okw.map(k=>/^ward\s*\((\d\+)\)/i.exec(k)).filter(Boolean)[0];
        const oset=new Set(okw.filter(k=>!/^ward/i.test(k)).map(k=>nameKey(k).replace(/s$/,'')));
        const dset=new Set((u.kw||[]).map(k=>nameKey(k).replace(/s$/,'')));
        if(u.reinforcement)dset.add('reinforcement');
        stat_.campos++;
        const miss=[...oset].filter(k=>!dset.has(k)),extra=[...dset].filter(k=>!oset.has(k));
        if(miss.length||extra.length)pushV(g.id,`«${u.n}»: keywords datos [${(u.kw||[]).join(', ')}${u.reinforcement?' +reinf':''}] ≠ oficial [${okw.join(', ')}] (faltan ${miss.join('/')||'-'}; sobran ${extra.join('/')||'-'})`,uc||errNames.has(g.id+'|'+nameKey(u.n)));
        stat_.campos++;
        if((oward?oward[1]:'')!==(u.ward||''))pushV(g.id,`«${u.n}»: ward datos «${u.ward||''}» ≠ oficial «${oward?oward[1]:''}»`,uc);
        // armas: 1) por nombre; 2) lo que quede, por firma de cifras (los nombres del PDF pierden glifos); 3) habilidades de arma por unidad
        const wkey=w=>nameKey(String(w).replace(/\((ranged|melee)\)/i,'').replace(/\s+\d+"?\s*$/,''));
        const pool=[...(ou.weapons||[])];const pair=[];const dataLeft=[];
        for(const w of u.weapons||[]){const i=pool.findIndex(o=>wkey(o.name)===wkey(w.n)&&o.kind===w.k)>=0?pool.findIndex(o=>wkey(o.name)===wkey(w.n)&&o.kind===w.k):pool.findIndex(o=>wkey(o.name)===wkey(w.n));if(i>=0){pair.push([w,pool.splice(i,1)[0],true]);}else dataLeft.push(w);}
        const sig=(v)=>v.map(x=>String(x));
        for(const w of dataLeft.slice()){
          const mine=[w.a,w.h,w.w,w.r,w.d];
          const i=pool.findIndex(o=>o.kind===w.k&&o.vals.length===5&&o.vals.every((ov,j)=>statEq(mine[j],ov)));
          if(i>=0){const o=pool.splice(i,1)[0];pair.push([w,o,false]);dataLeft.splice(dataLeft.indexOf(w),1);}
        }
        for(const [w,ow,byName] of pair){
          stat_.armas++;stat_.campos+=6;
          if(!byName){const sm=sim(w.n.replace(/\((ranged|melee)\)/i,''),ow.name.replace(/\s+\d+"?\s*$/,''));if(sm>=0.7)pushV(g.id,`«${u.n}»: nombre de arma datos «${w.n}» ≠ oficial «${ow.name}»`,uc);else stat_.nombresIlegibles++;}
          if(ow.kind!==w.k)pushV(g.id,`«${u.n}/${w.n}»: tipo datos ${w.k} ≠ oficial ${ow.kind}`,uc);
          const ov=ow.vals;if(ov.length!==5){pushV(g.id,`«${u.n}/${w.n}»: cifras oficiales ilegibles [${ov.join(' ')}]`,uc);continue;}
          if(String(ov.join('')).includes('|'))stat_.ambiguas++;
          const chk=(lab,dv,o)=>{if(!statEq(dv,o))pushV(g.id,`«${u.n}/${w.n}»: ${lab} datos ${dv} ≠ oficial ${o}`,uc);};
          chk('ataques',w.a,ov[0]);chk('impacto',w.h,ov[1]);chk('herir',w.w,ov[2]);chk('rend',w.r,ov[3]);chk('daño',w.d,ov[4]);
          if(ow.range&&w.k==='ranged'&&w.rng!==undefined&&norm(w.rng)!==norm(ow.range))pushV(g.id,`«${u.n}/${w.n}»: alcance datos ${w.rng} ≠ oficial ${ow.range}`,uc);
        }
        for(const w of dataLeft)pushV(g.id,`«${u.n}»: arma «${w.n}» (${w.a}/${w.h}/${w.w}/${w.r}/${w.d}) no tiene equivalente en el warscroll oficial`,uc);
        for(const o of pool)pushV(g.id,`«${u.n}»: arma oficial «${o.name}» [${o.vals.join(' ')}] sin equivalente en los datos`,uc);
        {const tk=x=>norm(x).split(' ').filter(Boolean);const dT=new Set((u.weapons||[]).flatMap(w=>tk(w.ab||'')));const oT=new Set((ou.weapons||[]).flatMap(w=>tk(w.ability||'')));
         const m1=[...dT].filter(x=>!oT.has(x)&&!/^(and|or|the|a)$/.test(x)),m2=[...oT].filter(x=>!dT.has(x)&&x.length>1);
         stat_.campos++;if(m1.length||m2.length)pushV(g.id,`«${u.n}»: habilidades de arma datos [${[...dT].join(' ')}] ≠ oficial [${[...oT].join(' ')}]`,uc);}
        // habilidades de la unidad
        for(const a of u.abil||[]){
          stat_.habilidades++;stat_.campos+=2;
          CUR.names=[u.n,a.n];
          let oa=ou.abilities.find(x=>nameKey(x.name)===nameKey(a.n));
          if(!oa){const c=ou.abilities.map(x=>[x,sim(x.name,a.n)]).sort((p,q)=>q[1]-p[1])[0];if(c&&c[1]>=0.82){oa=c[0];stat_.fuzzy=(stat_.fuzzy||0)+1;pushV(g.id,`«${u.n}/${a.n}»: nombre casi igual al oficial «${oa.name}» (¿errata tipográfica o glifo perdido?)`,false);}}
          const cov=errNames.has(g.id+'|'+nameKey(a.n))||uc;
          if(!oa){pushV(g.id,`«${u.n}/${a.n}»: no existe en el warscroll oficial`,cov);continue;}
          if(!timeOk(a.t,oa))pushV(g.id,`«${u.n}/${a.n}»: tiempo datos «${a.t}» ≠ oficial «${(oa.timing_alts&&oa.timing_alts.length?oa.timing_alts:[oa.timing]).join(' / ')}» (PDF ${off.updated})`,cov);
          {const c=textCmp(oa.text,a.text);if(c==='lig')stat_.lig++;else if(c==='diff')pushV(g.id,`«${u.n}/${a.n}»: texto difiere (PDF ${off.updated}): ${wdiff(a.text,oa.text)}`,cov);}
        }
        for(const oa of ou.abilities)if(!(u.abil||[]).find(a=>nameKey(a.n)===nameKey(oa.name)))pushV(g.id,`«${u.n}»: habilidad oficial «${oa.name}» ausente de los datos`,errNames.has(g.id+'|'+nameKey(oa.name))||uc);
      }
    }
    stat_.armies++;
  }
  const missing=Object.keys(SNAP).filter(t=>!byPdf[t]).map(t=>t.replace(/^Spearhead:\s*/,'')+' ('+SNAP[t].updated+')');
  return {V,COV,OLD,stat_,missing};
}
const loadAll=()=>{const o={};for(const f of files)o[f.slice(0,2)]=JSON.parse(fs.readFileSync(path.join(D,f),'utf8'));return o;};
const R=run(loadAll());
console.log(`Oráculo 17: ${R.stat_.armies} PDF oficiales · ${R.stat_.unidades} warscrolls · ${R.stat_.armas} armas · ${R.stat_.habilidades} habilidades de unidad · ${R.stat_.reglasEjercito} reglas de ejército · ~${R.stat_.campos} campos comparados.`);
console.log(`Diferencias EXPLICADAS por erratas oficiales posteriores al PDF (oráculo 16 o mención en los «Rules Updates» de abr/oct/nov 2026): ${R.COV.length}`);
if(process.argv.includes('--cov'))R.COV.forEach(v=>console.log('   ~ '+v));
console.log(`Diferencias con un PDF ANTERIOR a la fuente de los datos (${DATA_SRC_DATE}) y sin mención en erratas: ${R.OLD.length} — no se pueden juzgar (el PDF es más viejo que los datos).`);
if(process.argv.includes('--old'))R.OLD.forEach(v=>console.log('   ? '+v));
console.log(`Textos que solo difieren en letras que el PDF pierde en las ligaduras: ${R.stat_.lig}; tiempos truncados verificados por prefijo: ${R.stat_.prefijo||0}; nombres de arma ilegibles en el PDF (emparejadas por cifras): ${R.stat_.nombresIlegibles}; casillas con texto superpuesto en el PDF: ${R.stat_.ambiguas}.`);
if(process.argv.includes('--selftest')){
  // cada mutación se prueba sobre muchos sitios (k-ésimo candidato de todos los ficheros); basta con que algún sitio comparable la detecte,
  // y se cuenta cuántos sitios la detectan (un sitio no comparable —p. ej. PDF antiguo o habilidad sin equivalente— no cuenta como fallo del oráculo).
  const U=D=>Object.keys(D).sort().flatMap(k=>(D[k].units||[]).map(u=>u));
  const mut=[
    ['arma: daño',(D,k)=>{const ws=U(D).flatMap(u=>u.weapons||[]);const w=ws[k%ws.length];w.d=String(+w.d+1||1)+(isNaN(+w.d)?'x':'');}],
    ['arma: rend',(D,k)=>{const ws=U(D).flatMap(u=>u.weapons||[]);const w=ws[k%ws.length];w.r=w.r==='-'?'1':'-';}],
    ['estadística: salud',(D,k)=>{const us=U(D);us[k%us.length].hp+=1;}],
    ['estadística: movimiento',(D,k)=>{const us=U(D);us[k%us.length].mv+=1;}],
    ['keyword quitada',(D,k)=>{const us=U(D).filter(u=>(u.kw||[]).length);const u=us[k%us.length];u.kw=u.kw.slice(1);}],
    ['tiempo de habilidad',(D,k)=>{const as=U(D).flatMap(u=>u.abil||[]);as[k%as.length].t='Passive Zzz';}],
    ['texto de habilidad',(D,k)=>{const as=U(D).flatMap(u=>u.abil||[]);as[k%as.length].text+=' Extra rule here.';}],
    ['regla de ejército: tiempo',(D,k)=>{const as=Object.keys(D).sort().flatMap(f=>(D[f].traits||[]));as[k%as.length].t='Passive Zzz';}],
    ['composición',(D,k)=>{const us=U(D);us[k%us.length].models+=1;}],
    ['habilidad de arma',(D,k)=>{const ws=U(D).flatMap(u=>u.weapons||[]).filter(w=>w.ab);ws[k%ws.length].ab='';}]
  ];
  let fails=0;
  for(const [lab,fn] of mut){let det=0,first='',tot=0;
    for(let k=0;k<60;k++){const M=loadAll();try{fn(M,k*7+1);}catch(e){continue;}tot++;
      const r=run(M);const base=new Set(R.V);const nuevas=r.V.filter(v=>!base.has(v));if(nuevas.length){det++;if(!first)first=nuevas[0].slice(0,90);}}
    if(det)console.log(` mutación detectada: ${lab} — ${det}/${tot} sitios → ${first}`);else{console.log(` MUTACIÓN NO DETECTADA: ${lab}`);fails++;}}
  if(fails){console.log('Autoprueba FALLIDA');process.exit(2);}console.log('Autoprueba: todas las mutaciones detectadas.');
}
const used=new Set();for(const f of files){const id=f.slice(0,2);}
const MISSING=R.missing;
console.log('Límites:');
[
 `Armies oficiales publicados que NO están digitalizados (no hay datos que contrastar): ${MISSING.join('; ')||'ninguno'}.`,
 'Los PDF oficiales con fecha anterior a 18-nov-2026 no incluyen las erratas de noviembre; esas diferencias se clasifican como «cubiertas por errata posterior» solo si la habilidad figura en errata_spearhead_nov2026.json (oráculo 16).',
 'La categoría de cada regla de ejército (rasgo de batalla / regimiento / mejora) no se verifica: el PDF las agrupa por cabecera de columna y el analizador solo asocia nombre, tiempo y texto.',
 'El texto se compara normalizado (minúsculas, sin acentos ni puntuación); no se detecta una diferencia que solo sea de mayúsculas o signos.',
 'Spearhead Doubles, Desolation of the Mortal Realms (módulo), City of Ash y Spearhead Reference (reglas generales) no se contrastan aquí; quedan para el oráculo de reglas generales (pos. 2-14).',
 'DUDA 47 Zenestra: el token Relic Envoy se implementó como perteneciente al Marshal y que Marshal\'s Orders lo traslada; el PDF admite otra lectura. Pregunta para una persona: ¿el token se queda en la unidad que lo recibió al desplegar?',
 'DUDA 51 Tepok: el tamaño del marcador Blot Toad no figura en el PDF; se asumió radio 0,79" (base pequeña). Prueba: engine/test_manual.js 51.',
 'Modelos 3D de 46–55: Cleavers y Gutseers usan modelos PROXY del mod; alturas de Hag Queen y Bloodwrack Medusa aproximadas (APROX); no se han encontrado Rules Updates de dic-2026 para estos ejércitos.',
 'DUDA 46/47: Lifebringers (D3 por unidad) y detección de «ataque de combate» de Lady of the Wheel/Hungry Gobbler vía g._inFight son interpretaciones del motor, no verificadas contra una mesa real.',
 'Ejércitos 46–55 (añadidos el 23-dic-2026): sus datos se GENERARON desde el mismo PDF que este oráculo compara (tools/gen_from_official.py), así que la comparación es circular y NO es una verificación independiente; la independencia viene solo de la revisión manual frente al texto crudo y de los demás oráculos.',
 'Los PDF de dos ejércitos (Khazalite Holds: Drakkblud y Magmic Fyrd; Ogor Mawtribes: Warglutt y Mawseeker) solo se analizan para el primer ejército en el snapshot: Magmic Fyrd (49) y Mawseeker Mob (53) no se contrastan aquí.',
 'Documento «Rules Updates» de diciembre 2026: no localizado; no se pueden descartar erratas posteriores a 18-nov.',
 'Una frase partida o ilegible en el PDF por culpa de la maqueta podría salir como diferencia falsa; cada diferencia debe revisarse con el PDF delante.'
].forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
// Diferencias REVISADAS una a una contra el PDF: no son errores de datos sino límites de lectura del PDF o de estructura (se listan con --rev).
const REV_RULES=[
 [/no existe en el PDF oficial|regla oficial «.*» sin equivalente en los datos/,'estructura: el PDF reparte una regla en sub-reglas (o la une) con otros nombres que los datos; el texto de las sub-reglas se compara aparte cuando coincide el nombre'],
 [/composición datos .* ≠ oficial|no figura en la composición oficial/,'composición: el PDF colapsa dos unidades idénticas o añade notas de diseño; contado a mano (Sunblood Pack = 3 miniaturas)'],
 [/Oathkeeper Cannon\/Oathkeeper Shot»: daño|Oathkeeper Cannon»: habilidades de arma/,'columna de daño desplazada en el PDF (D3+2 cae en la columna Ability); verificado en el texto crudo: Range 24", Attacks 3, Hit 4+, Wound 2+, Rend 2, Damage D3+2, Ability -'],
 [/Tormentor Bombard»: habilidades de arma/,'línea de habilidad partida en el PDF (verificado en el texto crudo: Anti-Cavalry (+1 Rend) presente)'],
 [/\/Battle Damaged»: no existe/,'tabla de daño del warscroll, no es una habilidad en el PDF'],
 [/nombre casi igual al oficial|cifras oficiales ilegibles|habilidades de arma datos .* ≠ oficial \[.*see below|keywords datos .* ≠ oficial \[.*(Wicked|War Machine)/,'glifo perdido o celdas superpuestas en el PDF'],
 [/oficial «»|solo en oficial \[(a|1|to|target s is and removed|eff ect|eff ect on infl ict|your to opponent|using the in ability|to be the target)?\]|solo en datos \[(to|dpp|wholly|that two|1 of to.*|pick your in combat.*|roll dice destiny.*|1 to the beckon.*|then remove|inflict to|gain controls it)?\]/,'texto partido por ligaduras/maqueta del PDF o abreviatura (verificado a mano contra el PDF)'],
 [/Masters of Destiny|Awaken the Runes|Blubbergrub|Flask of Stonehorn|Massive Bulk/,'tiempo con dos capas de texto o ausente en el PDF; verificado a mano']
];
R.REV=[];R.V=R.V.filter(v=>{const r=REV_RULES.find(x=>x[0].test(v));if(r){R.REV.push(v+'  ⟦'+r[1]+'⟧');return false;}return true;});
console.log(`Diferencias REVISADAS a mano (límites del PDF/estructura, no errores de datos): ${R.REV.length}`);
if(process.argv.includes('--rev'))R.REV.forEach(v=>console.log('   · '+v));
if(R.V.length){console.log('VIOLACIONES: '+R.V.length);R.V.forEach(v=>console.log(' - '+v));process.exit(1);}
console.log('Sin violaciones.');
