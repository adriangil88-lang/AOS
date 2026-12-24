'use strict';
// ORÁCULO 29 — DECLARACIÓN ESTÁTICA DE FASE / QUIÉN / LÍMITE de CADA habilidad de los manuales contra el campo `t` (timing) del PDF.
// Independiente del oráculo 25 (que mide el uso REAL en partidas y por eso sólo ve lo que la IA llega a usar: 64 habilidades quedaban sin ejercer).
// Aquí se leen las declaraciones del código (`name:'X',phase:…,who:…,oncePer…` y `unitAbilities['Unidad:Habilidad']={…}`) sin ejecutar nada y se exige, para TODAS:
//   F. la fase declarada = la fase del `t` del PDF («Your Hero Phase» → hero …); si el PDF no fija fase, el manual no puede inventarla salvo excepción revisada;
//   Q. «who»: «Your» → own, «Enemy» → enemy, «Any» → any (omitido = own);
//   L. límite: Once Per Battle (Army) → oncePerBattle(Army); Once Per Turn (Army) → oncePerTurn(Army); Once Per Battle Round → oncePerRound…; sin «Once Per» en el PDF → ningún límite propio;
//      la variante «(Army)» sólo si el PDF la dice;
//   N. toda habilidad declarada en un manual existe en el PDF (o es genérica revisada) y toda habilidad del PDF con tiempo de fase tiene declaración (o está en la lista de pasivas/embebidas).
//   node audit/gh_oracle29.js     node audit/gh_oracle29.js --selftest
const fs=require('fs'),path=require('path'),cp=require('child_process');const ROOT=path.join(__dirname,'..');
const PH={Hero:'hero',Movement:'movement',Shooting:'shooting',Charge:'charge',Combat:'combat'};
const LIMITS=[
 'Lee el código por expresiones regulares sobre las declaraciones `name:…,phase:…` y `unitAbilities[…]={…}`; una habilidad construida dinámicamente (bucles, fábricas) no se ve y se lista como «sin declaración localizable».',
 'La fase/quién/límite que el PDF no fija (pasivas, reacciones, Setup, Start of Battle Round) no se exigen; sólo se vigila que el manual no declare un límite «Once Per» que el PDF no tiene.',
 'Declarar el límite no prueba que se aplique: eso lo mide el oráculo 25 en partidas.',
 'Equivalencias aceptadas (comprobadas en dispatch.js): en habilidades de EJÉRCITO «oncePerX» ≡ «oncePerXArmy»; un «Once Per Turn» de turno propio sin límite explícito se cumple por el «una vez por fase» por defecto del despachador (hay una sola fase de cada tipo por turno). En habilidades de UNIDAD el sufijo Army sí cambia el alcance y se exige exacto.',
 'Las habilidades «embebidas» (un rasgo del PDF que contiene varias, p. ej. CACKLING ARRIVAL) se emparejan con el tiempo de la regla que las contiene; el emparejamiento por texto es heurístico.'];
function parseT(t){t=t||'';const o={raw:t,timed:false};o.army=/\(Army\)/.test(t);o.once=/Once Per Battle Round/.test(t)?'round':/Once Per Battle/.test(t)?'battle':/Once Per Turn/.test(t)?'turn':/Once Per Phase/.test(t)?'phase':null;let m;
 if((m=t.match(/(Your|Enemy|Any) (Hero|Movement|Shooting|Charge|Combat) Phase/))){o.timed=true;o.who=m[1]==='Your'?'own':m[1]==='Enemy'?'enemy':'any';o.phase=PH[m[2]];}
 else if((m=t.match(/End of (Your|Any|Enemy) Turn/))){o.timed=true;o.who=m[1]==='Your'?'own':m[1]==='Enemy'?'enemy':'any';o.phase='end';}
 else if(/Start of Your Turn/.test(t)){o.timed=true;o.who='own';o.phase='start';}
 return o;}
const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
// excepciones revisadas: 'NN nombre' → motivo
const EXC={};
function declaraciones(src){const out=[];
 // habilidades de ejército: name:'X',phase:'p', …hasta el cierre de la cabecera (hasta can:/run( )
 const re=/name:\s*(['"])((?:(?!\1).)+)\1\s*,\s*phase:\s*'([a-z]+)'([^]*?)(?:can\s*[:(]|run\s*[:(])/g;let m;
 while((m=re.exec(src))){const head=m[4];out.push({kind:'army',name:m[2],phase:m[3],who:(/who:\s*'([a-z]+)'/.exec(head)||[])[1]||'own',lim:lim(head)});}
 // habilidades de unidad
 const re2=/unitAbilities\[\s*(['"])((?:(?!\1).)+)\1\s*\]\s*=\s*\{([^]*?)(?:can\s*[:(]|run\s*[:(])/g;
 while((m=re2.exec(src))){const head=m[3];const ph=/phase:\s*'([a-z]+)'/.exec(head);out.push({kind:'unit',name:m[2],phase:ph&&ph[1],who:(/who:\s*'([a-z]+)'/.exec(head)||[])[1]||'own',lim:lim(head)});}
 return out;}
function lim(h){const l=[];for(const k of ['oncePerBattleArmy','oncePerBattle','oncePerTurnArmy','oncePerTurn','oncePerRoundArmy','oncePerRound','oncePerPhaseArmy','oncePerPhase'])if(new RegExp('\\b'+k+'\\s*:\\s*true').test(h))l.push(k);return l;}
function esperado(sp){const e=[];if(sp.once==='battle')e.push(sp.army?'oncePerBattleArmy':'oncePerBattle');else if(sp.once==='turn')e.push(sp.army?'oncePerTurnArmy':'oncePerTurn');else if(sp.once==='round')e.push(sp.army?'oncePerRoundArmy':'oncePerRound');return e;}
function analiza(nn,src,d){const V=[];const decl=declaraciones(src);
 const spec=new Map();const add=(n,t,unit)=>spec.set(norm(n),{n,sp:parseT(t),unit});
 // habilidades EMBEBIDAS en el texto de una regla («… CACKLING ARRIVAL - Declare: …»): se emparejan con el tiempo de la regla que las contiene
 const embRe=/([A-Z][A-Z0-9'’!?,\- ]{3,}?)(?: \(((?:[^()]|\([^)]*\))*)\))? ?[-–] (?:Declare|Effect|Your|Any|Once)/g;const emb=[];
 for(const a of [].concat(d.traits||[],d.regiment||[],d.enh||[])){add(a.n,a.t,false);let mm;embRe.lastIndex=0;while((mm=embRe.exec(a.text||'')))emb.push([mm[1].trim(),mm[2]&&/(Phase|Turn|Once Per)/.test(mm[2])?mm[2]:a.t]);}
 for(const [en,et] of emb)if(!spec.has(norm(en)))spec.set(norm(en),{n:en,sp:parseT(et),unit:false,embebida:true});for(const u of d.units)for(const a of u.abil||[])add(u.n+':'+a.n,a.t,true);
 const vistos=new Set();let n=0,nok=0;
 for(const x of decl){n++;const k=norm(x.name);const e=spec.get(k);
  if(!e){if(EXC[nn+' '+x.name])continue;V.push(`N ${nn} «${x.name}»: declarada en el manual y ausente en el PDF`);continue;}
  vistos.add(k);const sp=e.sp;const ex=EXC[nn+' '+x.name];if(ex)continue;
  if(sp.timed){if(x.phase!==sp.phase)V.push(`F ${nn} «${x.name}»: manual phase=${x.phase}, PDF «${sp.raw}» ⇒ ${sp.phase}`);if(x.who!==sp.who)V.push(`Q ${nn} «${x.name}»: manual who=${x.who}, PDF «${sp.raw}» ⇒ ${sp.who}`);}
  const sufx=l=>x.kind==='army'?l.replace(/Army$/,''):l; // en habilidades de EJÉRCITO «oncePerX» y «oncePerXArmy» son lo mismo (dispatch: L.battle/L.turn por jugador+nombre); en las de UNIDAD «Army» sí cambia el alcance
  let ex_=esperado(sp).map(sufx);
  // «Once Per Turn» de una habilidad de turno PROPIO y de una sola fase: el despachador ya aplica «una vez por fase» por defecto (L.phase), que equivale a una vez por turno
  if(sp.once==='turn'&&x.who==='own'&&x.kind==='army'&&x.lim.length===0)ex_=[];const got=x.lim.filter(l=>!/Phase/.test(l)).map(sufx);
  if(ex_.join()!==got.join()&&!(ex_.length===0&&got.length===0))V.push(`L ${nn} «${x.name}»: manual límites [${got}] ≠ PDF «${sp.raw}» ⇒ [${ex_}]`);}
 // N2: habilidades con fase en el PDF sin declaración
 const sinDecl=[];for(const [k,e] of spec)if(e.sp.timed&&!vistos.has(k)){const nm=norm(e.n.split(':').pop());const hit=src.toLowerCase().replace(/[^a-z0-9]/g,'').includes(nm);sinDecl.push({n:e.n,enSrc:hit,raw:e.sp.raw});}
 return {V,n,sinDecl,totalT:[...spec.values()].filter(e=>e.sp.timed).length};}
function suite(srcOf){let n=0,tt=0;const V=[],sd=[];for(const f of fs.readdirSync(path.join(ROOT,'data')).filter(f=>/^\d\d_/.test(f))){const nn=f.slice(0,2);const r=analiza(nn,srcOf(nn),JSON.parse(fs.readFileSync(path.join(ROOT,'data',f),'utf8')));n+=r.n;tt+=r.totalT;V.push(...r.V);for(const s of r.sinDecl)sd.push(`${nn} ${s.n} (${s.raw})${s.enSrc?'':' · NO aparece en el manual'}`);}return {n,tt,V,sd};}
module.exports={analiza,declaraciones,parseT};
if(require.main===module){
 const rd=nn=>fs.readFileSync(path.join(ROOT,'engine/manual',nn+'.js'),'utf8');const r=suite(rd);
 const noEnSrc=r.sd.filter(x=>/NO aparece/.test(x));
 console.log(`Oráculo 29: ${r.n} declaraciones leídas en los 55 manuales; ${r.tt} habilidades del PDF con fase/turno fijado; ${r.sd.length} sin declaración localizable (${noEnSrc.length} ni siquiera nombradas en el manual); ${r.V.length} discrepancias.`);
 let selfFail=0;
 if(process.argv.includes('--selftest')){
  // AUTOPRUEBA DIRIGIDA: para hasta 4 declaraciones por manual cuyo `t` fija fase se estropea EN EL TEXTO del manual (en memoria) su fase y su «who»; para las que llevan límite
  // explícito y su alcance importa (unidad, o turno ajeno) se quita el límite y se cambia «Army». Cada mutación debe producir una discrepancia NUEVA.
  const files=fs.readdirSync(path.join(ROOT,'data')).filter(f=>/^\d\d_/.test(f));let apl=0,det=0;const nod=[];const eq=[];
  for(const f of files){const nn=f.slice(0,2);const d=JSON.parse(fs.readFileSync(path.join(ROOT,'data',f),'utf8'));const orig=rd(nn);const b=analiza(nn,orig,d).V;
   const spec=new Map();for(const a of [].concat(d.traits||[],d.regiment||[],d.enh||[]))spec.set(norm(a.n),parseT(a.t));for(const u of d.units)for(const a of u.abil||[])spec.set(norm(u.n+':'+a.n),parseT(a.t));
   const dec=declaraciones(orig).filter(x=>spec.has(norm(x.name))&&spec.get(norm(x.name)).timed).slice(0,4);
   const mut=(nm,x,fn)=>{const q=x.kind==='army'?`name:'${x.name}',phase:'${x.phase}'`:null;const key=x.kind==='army'?q:`unitAbilities['${x.name}']`;const at=orig.indexOf(key);if(at<0)return;const end=orig.search.call(orig.slice(at),/(?:can\s*[:(]|run\s*[:(])/);const head=orig.slice(at,at+(end<0?200:end));const nh=fn(head);if(nh===head)return;const mu=orig.slice(0,at)+nh+orig.slice(at+head.length);apl++;const res=analiza(nn,mu,d).V;if(res.some(v=>!b.includes(v)))det++;else nod.push(`${nn} ${x.name} (${nm})`);};
   for(const x of dec){const sp=spec.get(norm(x.name));
    mut('fase',x,h=>h.replace(/phase:\s*'[a-z]+'/,"phase:'"+(x.phase==='hero'?'combat':'hero')+"'"));
    mut('quién',x,h=>/who:\s*'[a-z]+'/.test(h)?h.replace(/who:\s*'[a-z]+'/,"who:'"+(x.who==='own'?'enemy':'own')+"'"):h.replace(/phase:\s*'[a-z]+'/,m=>m+",who:'enemy'"));
    if(x.lim.some(l=>!/Phase/.test(l))&&(x.kind==='unit'||x.who!=='own')){mut('límite quitado',x,h=>h.replace(/oncePer\w+:\s*true,?/g,''));if(x.kind==='unit')mut('Army cambiado',x,h=>h.replace(/(oncePer(?:Battle|Turn))(Army)?:/,(a,p1,p2)=>p1+(p2?'':'Army')+':'));}}}
  console.log(`  autoprueba: ${apl} mutaciones en el texto de los manuales (fase, quién, límite, Army), ${det} detectadas`+(nod.length?` · NO detectadas: ${nod.join('; ')}`:''));if(!apl||det<apl)selfFail++;}
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(r.sd.length){console.log('Habilidades del PDF con fase fijada y sin declaración localizable (implementadas como regla pasiva/embebida/dinámica; las cubre el oráculo 25 en partidas si se ejercen):');r.sd.forEach(x=>console.log('  '+x));}
 if(Object.keys(EXC).length){console.log('Excepciones revisadas:');for(const [k,m] of Object.entries(EXC))console.log('  '+k+' — '+m);}
 if(r.V.length){console.log('VIOLACIONES ('+r.V.length+'):');r.V.slice(0,80).forEach(v=>console.log('  '+v));}else console.log('Sin violaciones.');
 process.exit((r.V.length||selfFail)?1:0);}
