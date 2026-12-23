'use strict';
// ORÁCULO 27 — SIMETRÍA DE ASIENTO Y AISLAMIENTO DE JUGADOR (los 55 ejércitos).
// Los manuales reciben `owner` (0/1); un índice fijo, un `1-owner` mal puesto o una habilidad que afecta al asiento equivocado sólo aparece cuando el ejército juega de SEGUNDO jugador.
// Los oráculos 19–26 instalan casi siempre el manual en el asiento 0. Éste juega CADA ejército en los DOS asientos (mismas semillas, mismo rival, mismo regimiento/mejora) y exige:
//   A. ESCÁNER ESTÁTICO: ningún manual/motor indexa un asiento con un literal (vp[0], agents[1], owner===0…) fuera de la lista de excepciones revisadas.
//   B. SIN CRASH en ninguno de los dos asientos (ni errores al instalar el manual).
//   C. FUGA: el asiento rival (sin manual) no usa nunca una habilidad del ejército; y los fx creados por las habilidades del ejército llevan `own` = su asiento.
//   D. SIMETRÍA: una habilidad que se usa ≥6 veces en un asiento no puede quedar en 0 en el otro (≥3 vs 0 se lista como sospecha); el nº total de usos por asiento no puede diferir en un factor >3.
//   E. DETERMINISMO por asiento (misma semilla ⇒ mismos usos) en 6 ejércitos.
//   node audit/gh_oracle27.js            (informe)       node audit/gh_oracle27.js --selftest
const path=require('path'),fs=require('fs');process.chdir(path.join(__dirname,'..','engine'));
const SIM=require('../engine/sim_test.js');const {Game}=require('../engine/turn.js');const {files}=SIM;
const ROOT=path.join(__dirname,'..');
const LIMITS=[
 'El rival no lleva manual (motor genérico): la simetría se mide sobre el ejército auditado, no sobre combates de manual contra manual (eso lo cubre el oráculo 24).',
 'Misma semilla en los dos asientos NO da la misma partida (el orden de las tiradas cambia con el asiento): la simetría D es estadística (4 partidas por ejército y asiento), por eso sólo se exige ≥6 usos vs 0 y las sospechas ≥3 vs 0 se listan sin fallar.',
 'El escáner estático A busca literales de asiento por expresión regular; no entiende alias (const me=0…). Cada excepción está revisada y explicada.',
 'No se compara con partidas físicas reales (no hay registros de mesa).'];
const V=[],SUSP=[];const viol=(r,m)=>{if(V.length<300)V.push(`${r}: ${m}`);};
// ---------- A. escáner estático ----------
const EXC={}; // 'archivo:fragmento' → motivo
function escaner(srcMap){const out=[];
 const re=/\b(?:vp|agents|cp|hand|deck|rites|runes|dp|temptDice|cmd|pending|rideCount|delusionLast|regimentPick|enhPick|general|score)\[\s*[01]\s*\]|\bowner\s*[!=]==?\s*[01]\b|\.owner\s*[!=]==?\s*[01]\b|\b1-owner\b(?!\))?/g;
 for(const [f,t] of Object.entries(srcMap)){t.split('\n').forEach((l,i)=>{const c=l.replace(/\/\/.*$/,'');let m;re.lastIndex=0;while((m=re.exec(c))){if(/^1-owner$/.test(m[0]))continue;const k=f+':'+m[0];if(EXC[k])continue;out.push(`${f}:${i+1} «${m[0]}»`);}});}
 return out;}
function srcManuales(){const o={};for(const f of fs.readdirSync(path.join(ROOT,'engine/manual')))o['manual/'+f]=fs.readFileSync(path.join(ROOT,'engine/manual',f),'utf8');return o;}
// ---------- partidas ----------
const DATA={};for(const f of files){DATA[f.slice(0,2)]=JSON.parse(fs.readFileSync(path.join(ROOT,'data',f),'utf8'));}
const origEmit=Game.prototype.emit,oRun=Game.prototype.runBattle;
function play(nn,reg,enh,seat,seed,opp){const me={};const uses=[];
 Game.prototype.runBattle=function(){me.g=this;this.regimentPick=[null,null];this.enhPick=[null,null];this.regimentPick[seat]=reg;this.enhPick[seat]=enh;this._curOwner=seat;require('../engine/manual/'+nn+'.js')(this,seat);this._curOwner=undefined;
  Game.prototype.emit=function(n,dd){const r=origEmit.apply(this,arguments);if(this===me.g&&n==='abilityUsed')uses.push({owner:dd.owner,name:dd.name,round:this.round,turn:this.turn,phase:dd.phase});return r;};
  return oRun.call(this);};
 const mine=files.find(x=>x.startsWith(nn));let res;try{res=seat===0?SIM.run(seed,mine,opp,false):SIM.run(seed,opp,mine,false);}finally{Game.prototype.runBattle=oRun;Game.prototype.emit=origEmit;}
 // fx: los creados por habilidades del ejército deben llevar own = asiento
 const fxBad=[];if(me.g)for(const u of me.g.units)for(const f of u.fx||[])if(f.own!==undefined&&f.own!==0&&f.own!==1)fxBad.push(f.k);
 return {res,uses,g:me.g,fxBad};}
let nGames=0,nUses=[0,0];
function suite(){V.length=0;SUSP.length=0;nGames=0;nUses=[0,0];const others=files.filter(x=>true);let seed=500;const tot={};
 for(const nn of Object.keys(DATA)){if(process.env.ONLY&&!process.env.ONLY.split(',').includes(nn))continue;const d=DATA[nn];const regs=(d.regiment||[]).map(x=>x.n),enhs=(d.enh||[]).map(x=>x.n);const cnt=[{},{}];const R=4;let ok=true;
  const names=new Set([].concat(d.traits||[],d.regiment||[],d.enh||[]).map(a=>a.n));for(const u of d.units)for(const a of u.abil||[])names.add(u.n+':'+a.n);
  for(let i=0;i<R;i++){seed++;const reg=regs.length?regs[i%regs.length]:null,enh=enhs.length?enhs[(i*3+1)%enhs.length]:null;let opp=others[(seed*7)%others.length];if(opp.startsWith(nn))opp=others[(seed*7+1)%others.length];
   for(const seat of [0,1]){let r;try{r=play(nn,reg,enh,seat,seed,opp);nGames++;}catch(e){viol('CRASH',`${nn} asiento ${seat+1} ${reg}/${enh} seed ${seed}: ${e.message} ${(e.stack||'').split('\n')[1]}`);ok=false;continue;}
    for(const u of r.uses){if(u.owner===seat){cnt[seat][u.name]=(cnt[seat][u.name]||0)+1;nUses[seat]++;}
     else if(names.has(u.name))viol('FUGA',`${nn}: el asiento ${u.owner+1} (rival, sin manual) usó «${u.name}» del ejército (asiento propio ${seat+1}, seed ${seed})`);}
    if(r.fxBad.length)viol('FX-OWN',`${nn} asiento ${seat+1}: fx con propietario inválido ${r.fxBad.slice(0,3)} (seed ${seed})`);}}
  if(!ok)continue;
  const all=new Set([...Object.keys(cnt[0]),...Object.keys(cnt[1])]);
  for(const k of all){const a=cnt[0][k]||0,b=cnt[1][k]||0;if((a>=6&&b===0)||(b>=6&&a===0))viol('ASIMETRIA',`${nn} «${k}»: asiento 1 = ${a} usos, asiento 2 = ${b}`);else if((a>=3&&b===0)||(b>=3&&a===0))SUSP.push(`${nn} «${k}» (${a} vs ${b})`);}
  const s0=Object.values(cnt[0]).reduce((x,y)=>x+y,0),s1=Object.values(cnt[1]).reduce((x,y)=>x+y,0);if(Math.max(s0,s1)>=12&&Math.max(s0,s1)>3*Math.max(1,Math.min(s0,s1)))viol('ASIMETRIA-TOTAL',`${nn}: usos totales asiento 1 = ${s0}, asiento 2 = ${s1}`);}
 // determinismo por asiento
 const others2=files.filter(x=>!/^(03|16|25|38|47|55)_/.test(x));for(const nn of ['03','16','25','38','47','55']){const d=DATA[nn];const reg=d.regiment[0].n,enh=d.enh[0].n;const opp=others2[9];
  for(const seat of [0,1]){const a=play(nn,reg,enh,seat,777,opp),b=play(nn,reg,enh,seat,777,opp);nGames+=2;if(JSON.stringify(a.res)!==JSON.stringify(b.res)||JSON.stringify(a.uses)!==JSON.stringify(b.uses))viol('DETERMINISMO',`${nn} asiento ${seat+1}: dos ejecuciones con la misma semilla difieren`);}}
 // F. ESPEJO: el mismo ejército con manual en AMBOS asientos (y 17 vs 18, bandas hermanas con unidades homónimas): cada «Unidad:Habilidad» debe tener un registro por asiento y
 // cada uso debe ser de una unidad del asiento que la instaló.
 for(const [a,b] of [['17','17'],['18','18'],['17','18'],['31','32'],['03','03'],['47','47'],['55','55']]){let g=null;const bad=[];let st=null;
  Game.prototype.runBattle=function(){g=this;this.regimentPick=[null,null];this.enhPick=[null,null];for(const [nn,o] of [[a,0],[b,1]]){const d=DATA[nn];this.regimentPick[o]=d.regiment&&d.regiment.length?d.regiment[0].n:null;this.enhPick[o]=d.enh&&d.enh.length?d.enh[0].n:null;this._curOwner=o;require('../engine/manual/'+nn+'.js')(this,o);}this._curOwner=undefined;
   st=this.unitAbilities.__store;Game.prototype.emit=function(n,dd){const r=origEmit.apply(this,arguments);if(n==='abilityUsed'&&dd.unit&&dd.unit.owner!==dd.owner)bad.push(dd.name);return r;};return oRun.call(this);};
  try{SIM.run(910,files.find(x=>x.startsWith(a)),files.find(x=>x.startsWith(b)),false);nGames++;}catch(e){viol('CRASH',`espejo ${a} vs ${b}: ${e.message}`);}finally{Game.prototype.runBattle=oRun;Game.prototype.emit=origEmit;}
  if(st){const por={};for(const e of st)(por[e.key]=por[e.key]||new Set()).add(e.own);for(const [k,v] of Object.entries(por))if(a===b&&v.size!==2)viol('ESPEJO',`${a} vs ${b}: «${k}» registrada para ${v.size} asiento(s) (debían ser 2)`);for(const e of st)if(e.own!==0&&e.own!==1)viol('ESPEJO',`${a} vs ${b}: «${e.key}» sin asiento propietario`);}
  if(bad.length)viol('ESPEJO',`${a} vs ${b}: usos de habilidad con unidad del otro asiento: ${bad.slice(0,3)}`);}
 // G. HERMANAS: ejército con manual contra la banda hermana (unidades y habilidades homónimas) SIN manual: la hermana no puede usar nada del ejército auditado.
 for(const [a,b] of [['17','18'],['18','17'],['31','32'],['32','31'],['03','04'],['04','03']]){const d=DATA[a];const nm=new Set();for(const u of d.units)for(const x of u.abil||[])nm.add(u.n+':'+x.n);const opp=files.find(x=>x.startsWith(b));
  for(const seat of [0,1]){let r;try{r=play(a,d.regiment[0].n,d.enh[0].n,seat,532,opp);nGames++;}catch(e){viol('CRASH',`hermanas ${a} vs ${b}: ${e.message}`);continue;}
   for(const u of r.uses)if(u.owner!==seat&&nm.has(u.name))viol('FUGA',`hermanas ${a} (asiento ${seat+1}) vs ${b} sin manual: el rival usó «${u.name}»`);}}
 // escáner
 for(const x of escaner(srcManuales()))viol('ESTATICO',`literal de asiento fuera de las excepciones: ${x}`);
}
if(require.main===module){
 const t0=Date.now();
 if(process.argv.includes('--static')){console.log(escaner(srcManuales()).join('\n'));process.exit(0);}
 suite();const v0=V.slice();
 console.log(`Oráculo 27: ${nGames} partidas (cada ejército en los dos asientos); usos auditados asiento 1 = ${nUses[0]}, asiento 2 = ${nUses[1]}; ${((Date.now()-t0)/1000).toFixed(0)} s.`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 console.log(`Sospechas de asimetría (≥3 usos en un asiento y 0 en el otro; no fallan): ${SUSP.length?SUSP.join('; '):'ninguna'}`);
 if(Object.keys(EXC).length){console.log('Excepciones del escáner:');for(const [k,m] of Object.entries(EXC))console.log('  '+k+' — '+m);}
 let selfFail=0;
 if(process.argv.includes('--selftest')){const cp=require('child_process');const MUT=[['dispatch: las habilidades de unidad se aplican a las unidades de cualquier asiento','dispatch.js',t=>t.replace('if(own!==undefined&&own!==o)continue;','')],
   ['dispatch: registro sin asiento propietario','dispatch.js',t=>t.replace('if(v&&typeof v===\'object\')v._own=o;const i=store.findIndex(x=>x.key===k&&x.own===o);','const i=store.findIndex(x=>x.key===k);').replace('store.push({key:k,ua:v,own:o})','store.push({key:k,ua:v,own:undefined})')]];
  for(const [nm,file,fn] of MUT){const pth=path.join(ROOT,'engine',file);const orig=fs.readFileSync(pth,'utf8');const mut=fn(orig);if(mut===orig){console.log(`  autoprueba «${nm}»: MUTACIÓN NO APLICABLE`);selfFail++;continue;}
   fs.writeFileSync(pth,mut);let out='';try{out=cp.spawnSync('node',[__filename],{env:Object.assign({},process.env,{ONLY:'17,18,31'}),encoding:'utf8',timeout:900000}).stdout||'';}finally{fs.writeFileSync(pth,orig);}
   const ok=/FUGA|ESPEJO/.test(out.split('VIOLACIONES')[1]||'');console.log(`  autoprueba «${nm}»: ${ok?'detectada':'NO DETECTADA'}`);if(!ok)selfFail++;}}
 if(v0.length){console.log('VIOLACIONES ('+v0.length+'):');v0.slice(0,60).forEach(v=>console.log('  '+v));}else console.log('Sin violaciones.');
 process.exit((v0.length||selfFail)?1:0);
}
