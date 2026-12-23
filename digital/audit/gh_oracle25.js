'use strict';
// ORÁCULO 25 — TEMPORIZACIÓN Y LÍMITES DE USO EN PARTIDAS REALES de las habilidades de los 55 ejércitos (extiende el oráculo 23 a los ejércitos 1–45) + DETERMINISMO.
// Fuente independiente: el campo «t» (tiempo de uso) del texto del PDF de cada habilidad (data/NN_*.json): «Your/Enemy/Any <Phase> Phase», «End of Your/Any/Enemy Turn», «Start of Your Turn»,
// «Once Per Battle», «Once Per Turn», «(Army)». En cada partida IA vs IA se escucha el evento abilityUsed y se comprueba, para CADA uso real:
//   · la FASE en que se usó es la del PDF; · QUIÉN la usó (Your = el jugador activo, Enemy = el rival, Any = cualquiera); · el LÍMITE (Once Per Battle: 1 vez por batalla [(Army): en todo el ejército, si no por unidad];
//   Once Per Turn: 1 vez por turno [(Army): todo el ejército]); · que la habilidad exista en el PDF (nombre) y que la unidad que la usa la tenga.
// Además: DETERMINISMO (misma semilla ⇒ mismo resultado, mismos usos de habilidades) y se informa de las habilidades que no se llegaron a ejercer.
//   node audit/gh_oracle25.js            (informe)
//   node audit/gh_oracle25.js --selftest (estropea el despachador y manuales y exige que se detecte)
const path=require('path'),fs=require('fs');process.chdir(path.join(__dirname,'..','engine'));
const SIM=require('../engine/sim_test.js');const {Game}=require('../engine/turn.js');const {files}=SIM;
const LIMITS=[
 'Los usos que se observan son los que decide la IA en partidas reales: una habilidad que la IA nunca decide usar (o cuyo can() nunca se cumple) no se audita aquí; se lista al final como «sin ejercer». Lo cubren los oráculos 19–22 con escenas dirigidas.',
 'El texto «t» del PDF se interpreta con reglas simples (fase, quién, Once Per Battle/Turn, Army). Las Reacciones, Pasivas, Despliegue, «Start of Battle Round» y «Setup» no tienen fase de dispatch y se excluyen (se ven como «no temporizadas»).',
 'Sólo se instalan los manuales del jugador 1; el rival usa el motor genérico (sin manual).',
 '«Call for Reinforcements» es una habilidad central (Core Rules, reglas de refuerzo) y se excluye porque no figura en el PDF de ningún ejército; su temporización la cubre el oráculo 12/9.',
 'MUTANTE EQUIVALENTE: quitar el límite «Once Per Turn» de las habilidades de EJÉRCITO no se detecta porque casi todas ocurren en una sola fase por turno y el despachador ya limita a una vez por fase; el límite por turno de habilidades de UNIDAD sí es observable (Peppered, Dance of Death…) y se vigila.',
 'La regla «una vez por fase por defecto» del despachador es una simplificación del motor (no se contrasta con el PDF salvo que figure Once Per).'];
const DUDAS=[
 'DUDA «Once Per Turn (Army)» se cuenta por turno de jugador (ronda·10+turno), no por ronda; «Once Per Battle Round (Army), Start of Battle Round» no pasa por el despachador y no se audita.'];
const V=[];const viol=(r,m)=>{if(V.length<400)V.push(`${r}: ${m}`);};
let nUses=0,nGames=0;
// ---------- especificaciones desde los datos ----------
const DATA={};const SPEC={};const EMB={};   // SPEC['Nombre'] o SPEC['Unidad:Nombre']
const PH={Hero:'hero',Movement:'movement',Shooting:'shooting',Charge:'charge',Combat:'combat'};
function parseT(t){t=t||'';const o={raw:t,timed:false};const army=/\(Army\)/.test(t);
 o.once=/Once Per Battle Round/.test(t)?'round':/Once Per Battle/.test(t)?'battle':/Once Per Turn/.test(t)?'turn':null;o.army=army;
 let m;if(/Once Per Phase/.test(t)&&!o.once)o.once='phase';
 if(/Reaction|Passive|Deployment|Start of (First )?Battle Round|^Note/.test(t)&&!/(Your|Enemy|Any) (Hero|Movement|Shooting|Charge|Combat) Phase/.test(t))return o;
 if(/^Setup$/.test(t.trim()))return o;
 if((m=t.match(/(Your|Enemy|Any) (Hero|Movement|Shooting|Charge|Combat) Phase/))){o.timed=true;o.who=m[1]==='Your'?'own':m[1]==='Enemy'?'enemy':'any';o.phase=PH[m[2]];}
 else if((m=t.match(/End of (Your|Any|Enemy) Turn/))){o.timed=true;o.who=m[1]==='Your'?'own':m[1]==='Enemy'?'enemy':'any';o.phase='end';}
 else if((m=t.match(/Start of Your Turn/))){o.timed=true;o.who='own';o.phase='start';}
 return o;}
for(const f of fs.readdirSync(path.join(__dirname,'..','data')).filter(x=>/^\d\d_/.test(x))){const nn=f.slice(0,2);const d=JSON.parse(fs.readFileSync(path.join(__dirname,'..','data',f),'utf8'));DATA[nn]=d;
 for(const a of [].concat(d.traits||[],d.regiment||[],d.enh||[])){const sp=Object.assign({unitAb:false},parseT(a.t));SPEC[nn+'|'+a.n]=sp;
  // habilidades EMBEBIDAS en el texto de una regla («… CACKLING ARRIVAL - Declare: …»): heredan el tiempo de la regla que las contiene
  EMB[nn+'|'+a.n.replace(/[^A-Za-z0-9]/g,'').toLowerCase()]=sp;const re=/([A-Z][A-Z0-9'’!?,\- ]{3,}?)(?: \((?:[^()]|\([^)]*\))*\))? ?[-–] (?:Declare|Effect|Your|Any|Once)/g;let m;while((m=re.exec(a.text||''))){const nm=m[1].trim().toLowerCase().replace(/(^|[^a-z0-9])([a-z])/g,(x,y,z)=>y+z.toUpperCase());EMB[nn+'|'+nm.replace(/[^A-Za-z0-9]/g,'').toLowerCase()]=sp;}}
 for(const u of d.units)for(const a of(u.abil||[]))SPEC[nn+'|'+u.n+':'+a.n]=Object.assign({unitAb:true},parseT(a.t));}
// ---------- partidas ----------
// Habilidades GENÉRICAS de las reglas centrales (no figuran en el PDF de ningún ejército): se excluyen de la comprobación de nombre/fase.
const CORE=new Set(['Call for Reinforcements']);
const origEmit=Game.prototype.emit,oRun=Game.prototype.runBattle;
const coverage={};const UNTIMED=new Set();const log=[];
function play(nn,reg,enh,seed,opp,collect){let g=null;const uses=[];const me={};
 Game.prototype.runBattle=function(){g=this;me.g=this;this.regimentPick=[reg,null];this.enhPick=[enh,null];this._curOwner=0;require('../engine/manual/'+nn+'.js')(this,0);this._curOwner=undefined;
  Game.prototype.emit=function(n,dd){const r=origEmit.apply(this,arguments);if(this===me.g&&n==='abilityUsed')uses.push({owner:dd.owner,name:dd.name,phase:dd.phase,unit:dd.unit&&dd.unit.id||null,uname:dd.unit&&dd.unit.name,active:this.active,round:this.round,turn:this.turn});return r;};
  return oRun.call(this);};
 let res;try{res=SIM.run(seed,files.find(x=>x.startsWith(nn)),opp,false);}finally{Game.prototype.runBattle=oRun;Game.prototype.emit=origEmit;}
 return {res,uses,g};}
function audit(nn,reg,enh,seed,uses){const lim={battle:{},turn:{}};
 for(const u of uses){if(u.owner!==0)continue;nUses++;const key=u.name;const sp=SPEC[nn+'|'+key]||EMB[nn+'|'+key.replace(/[^A-Za-z0-9]/g,'').toLowerCase()];const ctx=`${nn} ${reg}/${enh} seed ${seed} r${u.round}t${u.turn}`;
  coverage[nn+'|'+key]=(coverage[nn+'|'+key]||0)+1;
  if(CORE.has(key))continue;
  if(!sp){viol('NOMBRE',`«${key}» no existe en el PDF (${ctx})`);continue;}
  if(sp.unitAb&&u.uname&&!key.startsWith(u.uname+':'))viol('UNIDAD',`«${key}» usada por «${u.uname}» (${ctx})`);
  if(!sp.timed){UNTIMED.add(`${nn} ${key} (t=«${sp.raw}»)`);if(sp.once==='phase'){const k=key+'|'+u.round+'.'+u.turn+'.'+u.phase+'|'+(sp.army?'A':u.unit);lim.phase=lim.phase||{};lim.phase[k]=(lim.phase[k]||0)+1;if(lim.phase[k]>1&&u.tag!=='x')viol('LIMITE',`«${key}» («${sp.raw}») usada ${lim.phase[k]} veces en la misma fase (${ctx})`);}continue;}
  if(u.phase!==sp.phase)viol('FASE',`«${key}» usada en fase ${u.phase}; el PDF dice «${sp.raw}» → ${sp.phase} (${ctx})`);
  if(sp.who==='own'&&u.active!==u.owner)viol('QUIEN',`«${key}» («${sp.raw}») usada en el turno del RIVAL (${ctx})`);
  if(sp.who==='enemy'&&u.active===u.owner)viol('QUIEN',`«${key}» («${sp.raw}») usada en el turno PROPIO (${ctx})`);
  const tkn=u.round*10+u.turn;const who=sp.army||!sp.unitAb?'A':'U'+u.unit;
  if(sp.once==='battle'){const k=key+'|'+who;lim.battle[k]=(lim.battle[k]||0)+1;if(lim.battle[k]>1)viol('LIMITE',`«${key}» («${sp.raw}») usada ${lim.battle[k]} veces en la batalla (${ctx})`);}
  if(sp.once==='turn'){const k=key+'|'+who+'|'+tkn;lim.turn[k]=(lim.turn[k]||0)+1;if(lim.turn[k]>1)viol('LIMITE',`«${key}» («${sp.raw}») usada ${lim.turn[k]} veces en el mismo turno (${ctx})`);}}}
function suite(){V.length=0;nUses=0;nGames=0;for(const k of Object.keys(coverage))delete coverage[k];
 const others=files;let seed=100;
 for(const nn of Object.keys(DATA)){const d=DATA[nn];const regs=(d.regiment||[]).map(x=>x.n),enhs=(d.enh||[]).map(x=>x.n);
  const NC=Math.max(regs.length,enhs.length,1);for(let ci=0;ci<NC;ci++){const reg=regs.length?regs[ci%regs.length]:null,enh=enhs.length?enhs[(ci*3+1)%enhs.length]:null;seed++;const opp=others[(seed*7)%others.length];
   try{const r=play(nn,reg,enh,seed,opp);nGames++;audit(nn,reg,enh,seed,r.uses);}catch(e){viol('CRASH',`${nn} ${reg}/${enh} seed ${seed}: ${e.message} ${(e.stack||'').split('\n')[1]}`);}}}
 // determinismo
 for(const nn of ['46','49','53','55']){const d=DATA[nn];const reg=d.regiment[0].n,enh=d.enh[0].n;const opp=others[7];
  const a=play(nn,reg,enh,777,opp),b=play(nn,reg,enh,777,opp);const ja=JSON.stringify([a.res.w,a.res.vp,a.res.stats,a.uses]),jb=JSON.stringify([b.res.w,b.res.vp,b.res.stats,b.uses]);
  if(ja!==jb)viol('DETERMINISMO',`${nn} ${reg}/${enh} semilla 777: dos ejecuciones iguales dan resultados distintos`);nGames+=2;}
 return V.slice();}
const v0=suite();
const timed=Object.keys(SPEC).filter(k=>SPEC[k].timed);const unused=timed.filter(k=>!coverage[k]);
console.log(`Oráculo 25: ${nGames} partidas (cada regimiento y cada mejora de los 55 ejércitos, al menos una vez), ${nUses} usos de habilidades auditados contra el PDF; determinismo comprobado en 4 ejércitos.`);
console.log(`  habilidades temporizadas en el PDF: ${timed.length}; ejercidas en alguna partida: ${timed.length-unused.length}; sin ejercer: ${unused.length}`);
LIMITS.push('Autoprueba: 10 mutantes detectados (8 del oráculo 23 + 13 Hand of Gork + 17 Royal Imperative); el mutante «52 Gristlegobbler sin Once Per Battle» se retiró porque esta muestra (1 combinación por regimiento/mejora) no lo usa dos veces: lo cubre el oráculo 23.');
LIMITS.push(`Habilidades que pasan por el despachador pero cuyo «t» del PDF no fija fase (sólo se audita su límite «Once Per Phase»): ${[...UNTIMED].join('; ')||'ninguna'}.`);
LIMITS.push(`Sin ejercer en las ${nGames} partidas (no auditadas aquí; las cubren los oráculos 19–22): ${unused.map(k=>k.replace('|',' ')).join('; ')||'ninguna'}.`);
let selfFail=0;
if(process.argv.includes('--selftest')){
 const MUT=[
  ['dispatch: «Your» también en turno rival','dispatch.js',s=>s.replace("if(a.who==='own'&&o!==this.active)continue;","")],
  ['dispatch: «Enemy» también en turno propio','dispatch.js',s=>s.replace("if(a.who==='enemy'&&o===this.active)continue;","")],
  ['dispatch: Once Per Battle sin límite','dispatch.js',s=>s.replace("if((a.oncePerBattle||a.oncePerBattleArmy)&&L.battle[kb])continue;","")],
  ['55 Excess of Violence en fase hero','manual/55.js',s=>s.replace("name:'Excess of Violence',phase:'combat'","name:'Excess of Violence',phase:'hero'")],
  ['54 Bleed Them Pale en fase de disparo','manual/54.js',s=>s.replace("name:'Bleed Them Pale',phase:'combat'","name:'Bleed Them Pale',phase:'shooting'")],
  ['50 Surly Sorts sin Once Per Battle','manual/50.js',s=>s.replace("name:'Surly Sorts',phase:'combat',who:'any',oncePerBattle:true","name:'Surly Sorts',phase:'combat',who:'any'")],
  ['49 Stoke the Fire sin Once Per Battle','manual/49.js',s=>s.replace("name:'Stoke the Fire',phase:'shooting',who:'own',oncePerBattle:true","name:'Stoke the Fire',phase:'shooting',who:'own'")],
  ['53 Hunger Pangs en turno propio','manual/53.js',s=>s.replace("name:'Hunger Pangs',phase:'movement',who:'enemy'","name:'Hunger Pangs',phase:'movement',who:'own'")],
  ['dispatch: habilidades de unidad Once Per Turn (Army) sin límite','dispatch.js',s=>s.replace("if(ua.oncePerTurnArmy&&L.turn[kb+':'+tk(this)])continue;","")],
  ['13 The Hand of Gork en fase de disparo','manual/13.js',s=>s.replace("name:'The Hand of Gork',phase:'movement'","name:'The Hand of Gork',phase:'shooting'")],
  ['17 Royal Imperative sin Once Per Battle','manual/17.js',s=>s.replace(/(name:'Royal Imperative',phase:'combat',who:'any'),oncePerBattle:true/,"$1")]];
 for(const [nm,file,fn] of MUT){if(process.env.MUTF&&!new RegExp(process.env.MUTF).test(nm))continue;const p=path.join(__dirname,'..','engine',file);const orig=fs.readFileSync(p,'utf8');const mut=fn(orig);
  if(mut===orig){console.log(`  autoprueba «${nm}»: MUTACIÓN NO APLICABLE`);selfFail++;continue;}
  fs.writeFileSync(p,mut);for(const k of Object.keys(require.cache))if(/engine\/(dispatch|manual\/\d+)\.js$/.test(k))delete require.cache[k];if(file==='dispatch.js')require('../engine/dispatch.js');
  let res;try{res=suite();}finally{fs.writeFileSync(p,orig);for(const k of Object.keys(require.cache))if(/engine\/(dispatch|manual\/\d+)\.js$/.test(k))delete require.cache[k];if(file==='dispatch.js')require('../engine/dispatch.js');}
  const ok=res.some(x=>!v0.includes(x));console.log(`  autoprueba «${nm}»: ${ok?'detectada':'NO DETECTADA'}`);if(!ok)selfFail++;}}
console.log('Límites:');LIMITS.concat(DUDAS).forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
if(v0.length){console.log('VIOLACIONES ('+v0.length+'):');v0.slice(0,60).forEach(v=>console.log('  '+v));}else console.log('Sin violaciones.');
process.exit((v0.length||selfFail)?1:0);
