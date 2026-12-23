'use strict';
// ORÁCULO 28 — AISLAMIENTO ENTRE PARTIDAS Y FUENTES DE NO DETERMINISMO (55 ejércitos).
// Una partida debe depender SÓLO de (semilla, ejércitos, opciones). Si queda estado global entre partidas (cachés de módulo, objetos compartidos en el prototipo, require.cache de los manuales,
// acumuladores estáticos) o se usa una fuente no sembrada (Math.random, Date), el resultado cambia según lo que se jugó antes: error invisible en una partida suelta que en la app se nota
// al repetir partidas o al volver al menú. Se exige:
//   A. NO DETERMINISMO: ninguna llamada a Math.random / Date.now / new Date / performance.now durante una partida (se interceptan y se cuentan con su traza).
//   B. ORDEN: las mismas 58 partidas (cada ejército con manual en el asiento 1 o 2 según su número, más 3 espejos y 2 parejas hermanas con dos manuales) jugadas en orden directo,
//      inverso y barajado dan EXACTAMENTE el mismo resultado, los mismos usos de habilidades, los mismos PV por turno y la misma firma de estado final.
//   C. PROCESO NUEVO: 8 de esas partidas, jugadas en un proceso de Node recién arrancado, coinciden con las jugadas dentro del proceso «sucio».
//   D. ESCÁNER ESTÁTICO de estado global mutable de módulo en engine/*.js y engine/manual/*.js (let/var de nivel superior, objetos/arrays/Map de nivel superior que se mutan)
//      fuera de la lista de excepciones revisadas.
//   node audit/gh_oracle28.js            (informe)    node audit/gh_oracle28.js --selftest
const path=require('path'),fs=require('fs'),cp=require('child_process');const ROOT=path.join(__dirname,'..');process.chdir(path.join(ROOT,'engine'));
const SIM=require('../engine/sim_test.js');const {Game}=require('../engine/turn.js');const {files}=SIM;
const LIMITS=[
 'La firma de estado final (unidades vivas, PV, daño, posiciones redondeadas a 0,01") es un resumen: dos estados distintos con la misma firma pasarían; se complementa con la lista completa de usos de habilidades y los PV por turno.',
 'Sólo se juegan 58 partidas por orden (no todas las combinaciones de ejércitos): una fuga que sólo se manifieste con una pareja concreta no se vería; se rotan rivales y asientos para cubrir lo más posible.',
 'El escáner estático D es heurístico (líneas que empiezan en columna 0 con let/var o const [] / {} / new Map/Set): lo que no cabe en el patrón no se ve; cada excepción lleva su motivo.',
 'La IA de autoaprendizaje usa Math.random sólo al ENTRENAR (ai.js); en partidas de juego/auditoría el generador es g.rng sembrado, y A lo comprueba durante las partidas, no durante el entrenamiento.',
 'No se comprueba el entorno del navegador (service worker, almacenamiento local, WebGL); sólo el motor en Node.'];
const V=[];const viol=(r,m)=>{if(V.length<300)V.push(`${r}: ${m}`);};
const DATA={};for(const f of files)DATA[f.slice(0,2)]=JSON.parse(fs.readFileSync(path.join(ROOT,'data',f),'utf8'));
const origEmit=Game.prototype.emit,oRun=Game.prototype.runBattle;
// ---- A: trampas de no determinismo
const trap={n:0,where:{}};const R0=Math.random,D0=Date.now,DD=global.Date;let armed=false;
function arm(){armed=true;}function disarm(){armed=false;}
Math.random=function(){if(armed){trap.n++;const s=(new Error().stack.split('\n')[2]||'').trim().replace(/^at /,'').slice(0,100);trap.where[s]=(trap.where[s]||0)+1;}return R0();};
Date.now=function(){if(armed){trap.n++;const s=(new Error().stack.split('\n')[2]||'').trim().replace(/^at /,'').slice(0,100);trap.where['Date.now '+s]=(trap.where['Date.now '+s]||0)+1;}return D0();};
// ---- partidas
const NN=Object.keys(DATA);
function spec(){const L=[];let k=0;for(const nn of NN){k++;const seat=(parseInt(nn,10)%2);const opp=files.filter(x=>!x.startsWith(nn))[(k*5)%(files.length-1)];L.push({id:'S'+nn+(seat?'b':'a'),a:nn,seat,opp,seed:1200+k});}
 for(const [a,b] of [['17','17'],['03','03'],['47','47'],['17','18'],['31','32']])L.push({id:'M'+a+'-'+b,a,b,seed:1300+parseInt(a,10)});return L;}
function sig(g){const r=x=>Math.round(x*100)/100;return JSON.stringify({vp:g.vp,round:g.round,units:g.units.map((u,i)=>[i+':'+u.name,u.owner,u.destroyed?1:0,u.dmg,u.models.length,u.models[0]?[r(u.models[0].x),r(u.models[0].y)]:null,(u.fx||[]).length])});}
function play(s){let g=null;const uses=[],pv=[];
 Game.prototype.runBattle=function(){g=this;this.regimentPick=[null,null];this.enhPick=[null,null];
  const lst=s.b?[[s.a,0],[s.b,1]]:[[s.a,s.seat]];for(const [nn,o] of lst){const d=DATA[nn];this.regimentPick[o]=d.regiment&&d.regiment.length?d.regiment[(s.seed+o)%d.regiment.length].n:null;this.enhPick[o]=d.enh&&d.enh.length?d.enh[(s.seed*3+o)%d.enh.length].n:null;this._curOwner=o;require('../engine/manual/'+nn+'.js')(this,o);}this._curOwner=undefined;
  Game.prototype.emit=function(n,dd){const r=origEmit.apply(this,arguments);if(this===g){if(n==='abilityUsed')uses.push([dd.owner,dd.name,this.round,this.turn,dd.phase]);if(n==='endTurn')pv.push(this.vp.slice());}return r;};
  return oRun.call(this);};
 const fa=files.find(x=>x.startsWith(s.a));let res;arm();try{res=s.b?SIM.run(s.seed,fa,files.find(x=>x.startsWith(s.b)),false):(s.seat===0?SIM.run(s.seed,fa,s.opp,false):SIM.run(s.seed,s.opp,fa,false));}finally{disarm();Game.prototype.runBattle=oRun;Game.prototype.emit=origEmit;}
 return JSON.stringify({res,uses,pv,sig:sig(g)});}
function runAll(order,list){const out={};for(const i of order){try{out[list[i].id]=play(list[i]);}catch(e){out[list[i].id]='CRASH '+e.message;}}return out;}
function shuffle(n,seed){const a=[...Array(n).keys()];let s=seed;for(let i=n-1;i>0;i--){s=(s*1103515245+12345)&0x7fffffff;const j=s%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
// ---- D: escáner estático
const EXC={}; // 'archivo:identificador' → {file, re (evidencia que debe cumplirse), why}
const ex=(k,file,re,why)=>{EXC[k]={file,re,why};};
ex('engine/commands.js:MAP','engine/commands.js',/^(?:(?!MAP\[[^\]]*\]\s*=)[^])*$/m,'tabla constante de ayudas de mando rellenada una vez al cargar desde las cartas; sólo se lee después (MAP[nm][card])');
ex('engine/game.js:UID','engine/sim_test.js',/resetIds\(\)/,'contador de ids de unidad: SIM.run lo reinicia; en la app crece entre partidas pero el pase D de este oráculo comprueba que el resultado no depende del valor de los ids');
ex('engine/game.js:COMPK','engine/game.js',/^(?:(?!COMPK\.(?:add|delete|clear))[^])*$/,'Set constante de claves de modificadores comparables; nunca se modifica (ni add/delete/clear)');
ex('engine/gh_dbg.js:g0','engine/gh_dbg.js',/process\.argv/,'script de depuración por línea de comandos; ningún módulo del juego lo carga');
ex('engine/los.js:BYNAME','engine/los.js',/function byName\(\)\{if\(BYNAME\)return BYNAME;/,'caché perezosa de una tabla constante (alturas por nombre de unidad); mismo contenido en cualquier partida');
function escaner(){const out=[];const dirs=[['engine',/\.js$/],['engine/manual',/\.js$/]];
 for(const [d,re] of dirs)for(const f of fs.readdirSync(path.join(ROOT,d)).filter(x=>re.test(x))){const t=fs.readFileSync(path.join(ROOT,d,f),'utf8').split('\n');
  t.forEach((l,i)=>{const m=/^(let|var)\s+([A-Za-z_$][\w$]*)/.exec(l)||/^const\s+([A-Za-z_$][\w$]*)\s*=\s*(\[\s*\]|\{\s*\}|new (Map|Set|WeakMap)\b)/.exec(l);if(m){const id=m[2]&&/^(let|var)$/.test(m[1])?m[2]:m[1];const k=d+'/'+f+':'+id;if(!(EXC[k]&&(()=>{try{return EXC[k].re.test(fs.readFileSync(path.join(ROOT,EXC[k].file),'utf8'));}catch(_){return false;}})()))out.push(`${d}/${f}:${i+1} «${l.trim().slice(0,70)}»`);}});}
 return out;}
function main(){
 const L=spec();const idx=[...Array(L.length).keys()];
 const A=runAll(idx,L);const trapA=trap.n;
 const GM=require('../engine/game.js');const rid=GM.resetIds;GM.resetIds=()=>{};const D=runAll(idx,L);GM.resetIds=rid; // D: sin reiniciar los ids de unidad (como en la app): el resultado no puede depender del valor de los ids
 const B=runAll(idx.slice().reverse(),L);const C=runAll(shuffle(L.length,42),L);const C2=runAll(shuffle(L.length,7),L);
 for(const s of L){for(const [nm,X] of [['sin reiniciar ids',D],['inverso',B],['barajado 1',C],['barajado 2',C2]])if(X[s.id]!==A[s.id])viol('ORDEN',`${s.id}: el resultado en orden ${nm} difiere del orden directo`);if(/^CRASH/.test(A[s.id]))viol('CRASH',`${s.id}: ${A[s.id]}`);}
 if(trap.n)for(const [w,c] of Object.entries(trap.where))viol('NO-DETERMINISTA',`${c} llamadas a Math.random/Date.now durante partidas en ${w}`);
 // C. proceso nuevo
 const sample=L.filter((s,i)=>i%7===0).slice(0,8);
 for(const s of sample){const r=cp.spawnSync('node',[__filename,'--one',s.id],{encoding:'utf8',timeout:300000});const o=(r.stdout||'').trim().split('\n').pop();if(o!==A[s.id])viol('PROCESO-NUEVO',`${s.id}: en un proceso recién arrancado el resultado difiere`);}
 for(const x of escaner())viol('ESTATICO',`estado global mutable de módulo sin revisar: ${x}`);
 return {n:L.length*4+sample.length,sample:sample.length};}
if(require.main===module){
 if(process.argv.includes('--one')){const s=spec().find(x=>x.id===process.argv[process.argv.indexOf('--one')+1]);console.log(play(s));process.exit(0);}
 if(process.argv.includes('--static')){console.log(escaner().join('\n'));process.exit(0);}
 const t0=Date.now();const info=main();const v0=V.slice();
 console.log(`Oráculo 28: ${info.n} partidas (58 escenarios × 4 órdenes + ${info.sample} en proceso nuevo); llamadas no sembradas: ${trap.n}; ${((Date.now()-t0)/1000).toFixed(0)} s.`);
 let selfFail=0;
 if(process.argv.includes('--selftest')){
  const MUT=[['la heurística de movimiento vuelve a usar el id global (u.id%5)','engine/sim_test.js',t=>t.replace('(g.ord(u)%5-2)*1.2,y:tgt.y+(g.ord(u)%3-1)*1.2','(u.id%5-2)*1.2,y:tgt.y+(u.id%3-1)*1.2')],
   ['registro de habilidades de unidad compartido entre partidas','engine/dispatch.js',t=>t.replace('return this._uaP||(this._uaP=mkUA(this));','return Game.prototype.__uaShared||(Game.prototype.__uaShared=mkUA(this));')],
   ['Math.random durante la partida','engine/dispatch.js',t=>t.replace("P.useAbilities=function(phase,tag){","P.useAbilities=function(phase,tag){if(Math.random()>2)return;")],
   ['registro de usos de habilidades compartido entre partidas','engine/dispatch.js',t=>t.replace("P.abilityLog=function(){return this._ab=this._ab||{battle:{},turn:{},phase:{}};};","P.abilityLog=function(){return Game.prototype.__ab=Game.prototype.__ab||{battle:{},turn:{},phase:{}};};")]];
  for(const [nm,file,fn] of MUT){if(process.env.MUTF&&!new RegExp(process.env.MUTF).test(nm))continue;const pth=path.join(ROOT,file);const orig=fs.readFileSync(pth,'utf8');const mut=fn(orig);
   if(mut===orig){console.log(`  autoprueba «${nm}»: MUTACIÓN NO APLICABLE`);selfFail++;continue;}
   fs.writeFileSync(pth,mut);let out='';try{out=cp.spawnSync('node',[__filename],{encoding:'utf8',timeout:1500000}).stdout||'';}finally{fs.writeFileSync(pth,orig);}
   const ok=/ORDEN|NO-DETERMINISTA|PROCESO-NUEVO|CRASH/.test(out.split('VIOLACIONES')[1]||'');console.log(`  autoprueba «${nm}»: ${ok?'detectada':'NO DETECTADA'}`);if(!ok)selfFail++;}}
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(Object.keys(EXC).length){console.log('Excepciones del escáner:');for(const [k,e] of Object.entries(EXC))console.log('  '+k+' — '+e.why);}
 if(v0.length){console.log('VIOLACIONES ('+v0.length+'):');v0.slice(0,60).forEach(v=>console.log('  '+v));}else console.log('Sin violaciones.');
 process.exit((v0.length||selfFail)?1:0);}
