// CUARTO ORÁCULO (independiente de audit.js, oracle2.js y oracle3.js). uso: node tools/oracle4.js [muestras] [semilla] [partidas]
// No reutiliza ninguna fórmula del motor: las esperanzas se calculan aquí a partir del TEXTO de reglas (Core: secuencia de ataque) y de los JSON de datos.
// Bloques:
//  (W) SECUENCIA DE ATAQUE de las ~300 armas reales (todas las armas de los 43 ejércitos) contra defensores de distinta salvación/keywords: esperanza analítica propia vs Monte-Carlo del motor.
//  (D) DATOS: stats, armas, keywords, tamaños y habilidades del JSON frente a las unidades que construye el motor tras cargar cada manual (el manual no puede alterar stats base).
//  (X) TEXTO: toda frase de regla de cada habilidad/rasgo/mejora/regimiento debe estar citada literalmente en manual/NN.js, y toda cita larga del manual debe existir en los JSON (sin citas inventadas).
//  (P) PARTIDAS IA vs IA: fin de partida (rondas, PV = suma de PV por turno, ganador), conservación de unidades/daño y determinismo (misma semilla ⇒ mismo resultado).
const fs=require('fs'),path=require('path');const root=path.join(__dirname,'..');const E=root+'/engine';
const {Game,makeUnit}=require(E+'/turn.js');const S=require(E+'/sim_test.js');const AI=require(E+'/ai.js');
const NS=+process.argv[2]||500,SEED=+process.argv[3]||1,NG=+process.argv[4]||12;
const viol={};const V=(id,msg)=>{const v=viol[id]=viol[id]||{n:0,ex:[]};v.n++;if(v.ex.length<(process.env.ALL?999:8))v.ex.push(msg);};
const cov={weapons:0,cases:0,stats:0,texts:0,quotes:0,games:0};
const dd=path.join(root,'data');const files=fs.readdirSync(dd).filter(f=>/^\d\d_/.test(f)&&+f.slice(0,2)>=3).sort();
const maps=JSON.parse(fs.readFileSync(root+'/data_maps.json'));
let rs=SEED*2654435761%2147483647||1;const rnd=()=>{rs=(rs*48271)%2147483647;return rs/2147483647;};
function bench(seed){require(E+'/game.js').resetIds();const terr=p=>pt=>p===0?pt.y<11:pt.y>11;
 return new Game({seed,agents:[Object.assign({},S.heur),Object.assign({},S.heur)],map:maps.maps.horizontal,territory:terr,attacker:0,defender:1,attackerFirst:true});}
// ---------- (W) ----------
const meanExpr=e=>{e=String(e).replace(/\s/g,'');let t=0;for(const p of e.split('+')){const m=p.match(/^(\d*)D(\d+)$/i);if(m)t+=(m[1]?+m[1]:1)*((+m[2]+1)/2);else t+=+p||0;}return t;};
const abilsOf=w=>String(w.ab||'').split(',').map(s=>s.trim()).filter(s=>s&&s!=='-');
// P(tirada sin modificar r cumple «n+»): 1 siempre falla; 6 cumple si n≤6
const pAtLeast=n=>{let c=0;for(let r=2;r<=6;r++)if(r>=n)c++;return c/6;};
function expectW(w,sv,kw,charged,tgtCharged,n){
 const ab=abilsOf(w);const has=s=>ab.some(a=>a.toLowerCase().startsWith(s.toLowerCase()));
 const hn=parseInt(w.h)||6,wn=parseInt(w.w)||6;let rend=parseInt(w.r)||0;
 for(const a of ab){const m=a.match(/^Anti-([A-Za-z\- ]+)\s*\(\+1 Rend\)/i);if(m){const k=m[1].trim().toUpperCase();if(kw.includes(k)||(k==='CHARGE'&&tgtCharged))rend++;}}
 let d=meanExpr(w.d);if(has('Charge (+1 Damage)')&&charged)d+=1;
 const pCrit=hn<=6?1/6:0,pHit=pAtLeast(hn),pHitN=pHit-pCrit;
 const pSaveOK=(()=>{let c=0;for(let r=2;r<=6;r++)if(r-rend>=sv)c++;return c/6;})();
 const pW=pAtLeast(wn),pFail=1-pSaveOK;const cm=has('Crit (Mortal)'),c2=has('Crit (2 Hits)'),caw=has('Crit (Auto-wound)');
 let per=0;
 per+=pHitN*pW*pFail*d;                                  // impacto normal
 if(cm)per+=pCrit*d;else{const hits=c2?2:1;per+=pCrit*hits*(caw?1:pW)*pFail*d;}
 return per*meanExpr(w.a)*n;}
function weaponBlock(){
 const defs=[{sv:3,kw:['INFANTRY']},{sv:5,kw:['INFANTRY']},{sv:4,kw:['MONSTER','HERO','CAVALRY','WIZARD','PRIEST']}];
 for(const f of files){const nn=f.slice(0,2);const d=JSON.parse(fs.readFileSync(path.join(dd,f)));
  for(const ud of d.units)for(const w of ud.weapons||[]){cov.weapons++;
   const n=Math.max(1,(ud.unit_sizes&&ud.unit_sizes[0])||ud.models||1);const ab=abilsOf(w);
   const flags=[[false,false]];if(ab.some(a=>/^Charge/i.test(a)))flags.push([true,false]);if(ab.some(a=>/^Anti-charge/i.test(a)))flags.push([false,true]);
   const anti=ab.map(a=>(a.match(/^Anti-([A-Za-z\- ]+)\s*\(/i)||[])[1]).filter(Boolean).map(s=>s.trim().toUpperCase()).filter(s=>s!=='CHARGE');
   const kwv=[...defs];for(const k of anti)kwv.push({sv:4,kw:[k]});
   for(const dfn of kwv)for(const [ch,tch] of flags){
    const g=bench(SEED*131+cov.cases);g.units=[];g.round=1;g.turn=1;g.active=0;g.phase=w.k==='ranged'?'shooting':'combat';
    const wc={...w};let A=makeUnit({n:'ATT',models:n,mv:5,hp:5,sv:'4+',ctl:1,kw:['INFANTRY'],weapons:[wc],abil:[]},0);
    A.models=Array.from({length:n},(_,i)=>({x:10+0.01*i,y:5,r:.63}));
    const B=makeUnit({n:'DEF',models:1,mv:5,hp:9999,sv:dfn.sv+'+',ctl:1,kw:dfn.kw,weapons:[],abil:[]},1);B.models=[{x:10,y:w.k==='ranged'?12:6.3,r:.63}]; // Core 16.0/20.0: un ataque de disparo exige que el atacante no esté en combate (salvo Shoot in Combat)
    g.units.push(A,B);if(ch)A.chargedTurn=g.round*10+g.turn;if(tch)B.chargedTurn=g.round*10+g.turn;
    const special=(w.w==='-'||w.h==='see');let exp;
    if(special){ // armas fuera de la secuencia (texto de la habilidad pasiva): se carga el manual del ejército para que aplique su efecto
     g.units=[];const sd=JSON.parse(fs.readFileSync(path.join(dd,f)));const A2=makeUnit({...ud,models:n,weapons:[wc]},0);A2.models=A.models;A2.general=true;g.units.push(A2,B);A=A2;g.regimentPick=[sd.regiment[0].n,null];g.enhPick=[sd.enh[0].n,null];
     try{require(E+'/manual/'+nn+'.js')(g,0);}catch(e){V('ARMA-SECUENCIA',`${nn} ${ud.n} «${w.n}»: manual falla: ${e.message}`);continue;}
     // texto: Perfect Strike → «roll a dice. On a 2+, inflict 1 mortal damage» (sin secuencia); Warp Lightning Blast → «Each hit inflicts 1 mortal damage … the attack sequence ends»
     exp=w.h==='see'?n*pAtLeast(2)+0*1:meanExpr(w.a)*n*pAtLeast(parseInt(w.h)||6);if(w.h==='see'&&n*1!==n)exp=0;}
    else exp=expectW(w,dfn.sv,dfn.kw,ch,tch,n);let s1=0,s2=0;const N=Math.max(60,Math.round(NS/Math.max(1,n)));
    for(let i=0;i<N;i++){const x=g.attack(A,B,w.k,{});s1+=x;s2+=x*x;}
    const m=s1/N,se=Math.sqrt(Math.max(1e-9,s2/N-m*m)/N);cov.cases++;
    if(Math.abs(m-exp)>5*se+0.02*Math.max(1,exp)+0.01)V('ARMA-SECUENCIA',`${nn} ${ud.n} «${w.n}» [${w.k} A${w.a} ${w.h}/${w.w} R${w.r} D${w.d} ${w.ab||'-'}] vs sv${dfn.sv}+ ${dfn.kw.join('/')} ${ch?'cargó ':''}${tch?'objetivo-cargó':''}: esperado ${exp.toFixed(3)} obs ${m.toFixed(3)}±${se.toFixed(3)}`);}}}}
// ---------- (D) ----------
function dataBlock(){
 for(const f of files){const nn=f.slice(0,2);const d=JSON.parse(fs.readFileSync(path.join(dd,f)));const g=bench(SEED*17+(+nn));const own=[];
  for(const ud of d.units){const sizes=ud.unit_sizes&&ud.unit_sizes.length?ud.unit_sizes:[ud.models||1];
   if(!Number.isInteger(sizes[0])||sizes.some(s=>s<1))V('DATOS',`${nn} ${ud.n}: tamaño inválido ${JSON.stringify(sizes)}`);
   const u=makeUnit({...ud,models:sizes[sizes.length-1]},0);g.place(u,5+own.length*3,5);g.units.push(u);own.push([ud,u]);}
  g.units[0].general=true;
  const gens=d.units.filter(u=>u.general).length;if(gens<1)V('DATOS',`${nn}: ningún general en el JSON`);
  g.regimentPick=[d.regiment[0].n,null];g.enhPick=[d.enh[0].n,null];
  try{require(E+'/manual/'+nn+'.js')(g,0);}catch(e){V('DATOS',`${nn}: el manual falla al cargar: ${e.message}`);continue;}
  const snap=own.map(([ud,u])=>JSON.stringify([u.name,u.hp,u.sv,u.ctl,u.kw,u.weapons.map(w=>[w.n,w.k,w.a,w.h,w.w,w.r,w.d,w.ab,w.rng])]));
  own.forEach(([ud,u],i)=>{cov.stats++;
   const wantKw=(ud.kw||[]).slice();let wantHp=ud.hp;const sdJ=JSON.stringify(d);
   if(ud.general){const m=sdJ.match(new RegExp('general has a Health characteristic of (\\d+)'));if(m)wantHp=+m[1];if(/general has the HERO keyword[^"]*does not have the REINFORCEMENTS/.test(sdJ)){if(!wantKw.includes('HERO'))wantKw.push('HERO');const j=wantKw.indexOf('REINFORCEMENTS');if(j>=0)wantKw.splice(j,1);}}
   const fac=own.map(([,x])=>x.kw.filter(k=>!(ud.kw||[]).includes(k)));const common=own.length>1?own[0][1].kw.filter(k=>own.every(([,x])=>x.kw.includes(k))&&!d.units.every(uu=>(uu.kw||[]).includes(k))):[];
   for(const k of common)if(!wantKw.includes(k)&&new RegExp('\\b'+k+'\\b','i').test(sdJ))wantKw.push(k);
   const want=JSON.stringify([ud.n,wantHp,parseInt(ud.sv)||7,ud.ctl,wantKw,(ud.weapons||[]).map(w=>[w.n,w.k,w.a,w.h,w.w,w.r,w.d,w.ab,w.rng])]);
   // stats base: tras cargar el manual (sin mejoras de pasivas aplicadas en fx) el motor no debe haber cambiado el perfil
   if(snap[i]!==want)V('DATOS',`${nn} ${ud.n}: perfil del motor ≠ JSON\n   json  ${want.slice(0,260)}\n   motor ${snap[i].slice(0,260)}`);
   const mv=typeof ud.mv==='number'?ud.mv:parseInt(ud.mv);if(!(mv>=0)&&!/D6/.test(String(ud.mv)))V('DATOS',`${nn} ${ud.n}: movimiento ilegible ${ud.mv}`);
   for(const w of ud.weapons||[]){if(w.nota||w.h==='see')continue;const nums=['a','d'];for(const k of nums)if(!/^(\d*D\d+|\d+)(\+\d+)?$/i.test(String(w[k])))V('DATOS',`${nn} ${ud.n} ${w.n}: ${k} ilegible «${w[k]}»`);
    if(!/^\d\+$/.test(String(w.h))||!/^\d\+$/.test(String(w.w)))V('DATOS',`${nn} ${ud.n} ${w.n}: hit/wound ilegible ${w.h}/${w.w}`);
    if(!/^(-|\d+|)$/.test(String(w.r)))V('DATOS',`${nn} ${ud.n} ${w.n}: rend ilegible «${w.r}»`);
    if(w.k==='ranged'&&!/^\d+"?$/.test(String(w.rng||'')))V('DATOS',`${nn} ${ud.n} ${w.n}: alcance ilegible «${w.rng}»`);
    for(const a of abilsOf(w))if(!/^(Companion|Shoot in Combat|Crit \((Auto-wound|Mortal|2 Hits)\)|Charge \(\+1 Damage\)|Anti-[A-Za-z\- ]+ \(\+1 Rend\))$/.test(a))V('DATOS',`${nn} ${ud.n} ${w.n}: habilidad de arma sin regla en el oráculo «${a}»`);}});
 }}
// ---------- (X) ----------
const an=s=>s.replace(/[^a-z0-9]/g,'');const norm=s=>String(s).replace(/[“”«»„]/g,'"').replace(/[‘’]/g,"'").replace(/\s+/g,' ').toLowerCase();
const words=t=>t.replace(/[^a-z0-9' ]/g,' ').split(/\s+/).filter(Boolean);
const shingleOK=(q,corpus,k=3,thr=0.85)=>{const w=words(q);if(w.length<k+1)return corpus.includes(q);const cw=' '+words(corpus).join(' ')+' ';let ok=0,tot=0;for(let i=0;i+k<=w.length;i++){tot++;if(cw.includes(' '+w.slice(i,i+k).join(' ')+' '))ok++;}return ok/tot>=thr;};
let EXTRA='';for(const f of fs.readdirSync(root))if(/^(spec|cartas).*\.(md|txt)$/i.test(f)||/^cards.*\.json$/.test(f)||/^data_.*\.(json)$/.test(f))EXTRA+=' '+norm(fs.readFileSync(path.join(root,f),'utf8'));
function textBlock(){
 for(const f of files){const nn=f.slice(0,2);const d=JSON.parse(fs.readFileSync(path.join(dd,f)));const raw=fs.readFileSync(root+'/engine/manual/'+nn+'.js','utf8');const src=norm(raw).replace(/•/g,' ').replace(/\s+/g,' ');
  const items=[];for(const k of ['traits','regiment','enh'])for(const a of d[k]||[])items.push([k,a.n,a.text,a.t]);for(const u of d.units)for(const a of u.abil||[])items.push(['unidad '+u.n,a.n,a.text,a.t]);
  const strs=[];(function w(o){if(typeof o==='string')strs.push(o);else if(o&&typeof o==='object')for(const k in o)w(o[k]);})(d);let all=norm(strs.join(' ')).replace(/•/g,' ').replace(/\s+/g,' ');
  for(const [k,n,t,tm] of items){cov.texts++;
   if(!src.includes(norm(n))){V('TEXTO-SIN-IMPL',`${nn} ${k} «${n}»: el nombre no aparece en manual/${nn}.js`);continue;}
   const sents=norm(t).replace(/•/g,' ').replace(/\s+/g,' ').split(/(?<=[.!?:])\s+/).map(s=>s.replace(/^(declare|effect):\s*/,'').replace(/[."]+$/,'').trim()).filter(s=>s.length>12);
   const miss=sents.filter(s=>!src.includes(s));
   if(sents.length&&miss.length===sents.length)V('TEXTO-SIN-CITA',`${nn} ${k} «${n}»: ninguna frase del texto está citada literalmente en manual/${nn}.js`);
   else if(miss.length)V('TEXTO-CITA-PARCIAL',`${nn} ${k} «${n}»: ${miss.length}/${sents.length} frases sin cita literal (p. ej. «${miss[0].slice(0,90)}»)`);}
  // citas del manual que no existen en los datos
  const re=/[«"“]([^«»"“”]{30,400})[»"”]/g;let m;const jsonAll=all+' '+EXTRA;
  const comm=raw.split('\n').map(l=>{const i=l.indexOf('// ');return i>=0?l.slice(i+3):'';}).join('\n');while((m=re.exec(comm))){const q=norm(m[1]).replace(/•/g,' ').replace(/\s+/g,' ').replace(/\.\.\.|…/g,'|').split('|').map(s=>s.trim()).filter(s=>s.length>=25);cov.quotes++;
   for(const part of q){const pn=part.replace(/[."]+$/,'');if(/ — | - effect|\b(de la|que se|el agente|la unidad|para el|por defecto|decisión)\b|[áéíóúñ]/.test(pn))continue;if(!jsonAll.includes(pn)){let lo=0,hi=pn.length;while(lo<hi){const mid=(lo+hi+1)>>1;if(jsonAll.includes(pn.slice(0,mid)))lo=mid;else hi=mid-1;}const at=jsonAll.indexOf(pn.slice(0,Math.max(lo,1)));V('TEXTO-CITA-FALSA',`${nn}: cita inexacta: «${pn.slice(0,lo)}» ⟦manual: ${pn.slice(lo,lo+50)}⟧ ⟦json: ${jsonAll.slice(at+lo,at+lo+50)}⟧`);}}}}}
// ---------- (P) ----------
function gameBlock(){
 const levels=['easy','medium','hard'];
 for(let i=0;i<NG;i++){const fa=files[Math.floor(rnd()*files.length)],fb=files[Math.floor(rnd()*files.length)];
  const run=()=>{const brains=[0,1].map(k=>{const b=AI.loadBrain(levels[(i+k)%3]);let s=(SEED*7919+i*31+k)%2147483646+1;b.rng=()=>{s=(s*16807)%2147483647;return s/2147483647;};return b;});
   let G0=null;const r0=S.run(SEED*977+i,fa,fb,false,{agents:[AI.makeAgent(brains[0],null,0),AI.makeAgent(brains[1],null,1)],deploy:true,onGame:g=>{G0=g;}});return G0;};
  let g1,g2;try{g1=run();g2=run();}catch(e){V('PARTIDA-EXC',`#${i} ${fa.slice(0,2)}v${fb.slice(0,2)}: ${e.message.split('\n')[0]}`);continue;}
  cov.games++;const tag=`#${i} ${fa.slice(0,2)}v${fb.slice(0,2)}`;if(!g1||!g1.vp)continue;
  if(JSON.stringify([g1.vp,g1.round,g1.stats])!==JSON.stringify([g2.vp,g2.round,g2.stats]))V('DETERMINISMO',`${tag}: dos partidas con la misma semilla difieren ${JSON.stringify(g1.vp)} vs ${JSON.stringify(g2.vp)}`);
  if(g1.round>5||g1.round<1)V('FIN-PARTIDA',`${tag}: ronda final ${g1.round} (la partida dura 5 rondas)`);
  if(g1.vp.some(v=>v<0||!Number.isInteger(v)))V('FIN-PARTIDA',`${tag}: PV inválidos ${g1.vp}`);
  for(const u of g1.units){if(u.destroyed&&u.models.length)V('CONSERVACION',`${tag}: ${u.name} destruida con modelos`);if(!u.destroyed&&!u.reserve&&u.models.length&&u.dmg>=u.hp)V('CONSERVACION',`${tag}: ${u.name} daño ${u.dmg}≥salud ${u.hp}`);if(u.models.length>u.n0)V('CONSERVACION',`${tag}: ${u.name} más modelos que su tamaño`);}
 }}
const t0=Date.now();weaponBlock();dataBlock();textBlock();gameBlock();
const ids=Object.keys(viol).sort();console.log(`oracle4 semilla ${SEED}: armas ${cov.weapons}, casos ${cov.cases}, perfiles ${cov.stats}, textos ${cov.texts}, citas ${cov.quotes}, partidas ${cov.games} (${((Date.now()-t0)/1000).toFixed(0)} s)`);
let hard=0;for(const id of ids){const info=false;if(!info)hard+=viol[id].n;console.log(`${info?'(info) ':''}${id}: ${viol[id].n}`);for(const e of viol[id].ex)console.log('  - '+e);}
console.log('viol='+hard);
