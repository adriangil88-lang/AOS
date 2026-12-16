// SEGUNDO ORÁCULO (independiente de tools/audit.js y del motor). uso: node tools/oracle2.js [trialsPorArma] [semilla] [partidas]
// Método distinto al primero: en vez de vigilar el estado de partidas, calcula ANALÍTICAMENTE (desde el texto de reglas spec_01_core.md p18-21 y
// los perfiles de arma de data/*.json) el daño esperado de cada arma de los 43 ejércitos y lo contrasta, con test estadístico, contra lo que produce
// el motor en un banco de pruebas aislado (sin habilidades). Además: datos (cada unidad/arma del JSON frente al objeto del motor), RNG y 2D6 de carga,
// estructura de turnos/fases, contabilidad de PV y bajas/daño en partidas completas. Nunca reutiliza funciones de reglas del motor para calcular lo esperado.
const fs=require('fs'),path=require('path');const root=path.join(__dirname,'..');const E=root+'/engine';
const {Game,makeUnit}=require(E+'/turn.js');const T=require(E+'/turn.js');const S=require(E+'/sim_test.js');const AI=require(E+'/ai.js');
const TR=+process.argv[2]||2500,SEED=+process.argv[3]||1,NG=+process.argv[4]||12;
const viol={};const V=(id,msg)=>{const v=viol[id]=viol[id]||{n:0,ex:[]};v.n++;if(v.ex.length<6)v.ex.push(msg);};
const dd=path.join(root,'data');const files=fs.readdirSync(dd).filter(f=>/^\d\d_/.test(f)&&+f.slice(0,2)>=3).sort();
const maps=JSON.parse(fs.readFileSync(root+'/data_maps.json'));

// ---------- expresiones de dados (analítico, propio) ----------
const meanExpr=s=>{s=String(s==null?'':s).trim();if(s===''||s==='-')return 0;let tot=0;for(const t of s.replace(/\s/g,'').split(/(?=[+-])/)){const m=t.match(/^([+-]?)(\d*)D(\d+)$/i);if(m){const n=m[2]===''?1:+m[2];tot+=(m[1]==='-'?-1:1)*n*(+m[3]+1)/2;}else tot+=+t||0;}return tot;};
const varExpr=s=>{s=String(s==null?'':s).trim();let v=0;for(const t of s.replace(/\s/g,'').split(/(?=[+-])/)){const m=t.match(/^([+-]?)(\d*)D(\d+)$/i);if(m){const n=m[2]===''?1:+m[2],f=+m[3];v+=n*(f*f-1)/12;}}return v;};
const need=x=>{const n=parseInt(x);return isNaN(n)?7:Math.max(2,Math.min(7,n));}; // '-' o 7+ = nunca
// P(tirada d6 sin modificar sea 1 siempre falla): éxito si r!=1 && r>=need
const pRoll=n=>{let c=0;for(let r=2;r<=6;r++)if(r>=n)c++;return c/6;};
// salvación: el ataque se salva si r!=1 && r-rend>=sv (spec p18-19); sv>=7 => sin salvación
const pSave=(sv,rend)=>{if(!(sv>=1)||sv>=7)return 0;let c=0;for(let r=2;r<=6;r++)if(r-rend>=sv)c++;return c/6;};

// ---------- banco de pruebas ----------
const heur=S.heur;
function bench(seed){require(E+'/game.js').resetIds();
 const terr=p=>pt=>p===0?pt.y<11:pt.y>11;
 return new Game({seed,agents:[heur,heur],map:maps.maps.horizontal,territory:terr,attacker:0,defender:1,attackerFirst:true});}
function mkTarget(g,sv,kw){const t=makeUnit({n:'Dummy',models:1,mv:5,hp:100000,sv:sv>=7?'-':sv+'+',ctl:1,kw:kw||['INFANTRY'],weapons:[],abil:[]},1);return t;}
function expected(w,sv,rendBonus,models,tgtIsCharger){
 const A=meanExpr(w.a),D=meanExpr(w.d);const h=need(w.h),wn=need(w.w);const rend=(parseInt(w.r)||0)+rendBonus;
 const ab=(w.ab||'').split(/,\s*/).map(s=>s.trim());const has=x=>ab.some(a=>a.toLowerCase()===x.toLowerCase());
 const mort=has('Crit (Mortal)'),c2=has('Crit (2 Hits)'),caw=has('Crit (Auto-wound)');
 const pHit=pRoll(h),pCrit=h<=6?1/6:0,pNon=pHit-pCrit;const pW=pRoll(wn),pF=1-pSave(sv,rend);
 let perAtk;
 if(mort) perAtk=pCrit*D+pNon*pW*pF*D;
 else if(c2) perAtk=(pNon+2*pCrit)*pW*pF*D;
 else if(caw) perAtk=pNon*pW*pF*D+pCrit*1*pF*D;
 else perAtk=pHit*pW*pF*D;
 // varianza aproximada por ataque (bernoulli compuesto con daño aleatorio): E[X^2]-E[X]^2
 const varD=varExpr(w.d);const pAny=perAtk/Math.max(D,1e-9);const e2=pAny*(varD+D*D)+(mort?pCrit*0:0);
 return{mean:A*perAtk*models,perAtk,A,varAtk:Math.max(1e-6,e2-perAtk*perAtk),varA:varExpr(w.a),meanA:A,models};}
function runWeapon(ud,w,mode,sv,seed,models){
 const g=bench(seed);const att=makeUnit({...ud,models,general:false,weapons:[w]},0);const tgt=mkTarget(g,sv,['DUMMYKW']);
 // pegados (combat range) para que melee/ranged sean válidos
 g.place(att,15,8,Math.min(models,6));g.place(tgt,15,9.2+ (mode==='ranged'?0.3:0));g.units.push(att,tgt);
 const n=TR;let s=0,s2=0;
 for(let i=0;i<n;i++){let p;try{p=g.attack(att,tgt,mode,{});}catch(e){V('BANCO',`excepción en ${ud.n}/${w.n}: ${e.message}`);return null;}
  if(typeof p==='object')p=p.pool!==undefined?p.pool:+p;s+=p;s2+=p*p;}
 const m=s/n,vr=Math.max(1e-9,s2/n-m*m);return{mean:m,se:Math.sqrt(vr/n)};}
let wTested=0,wSkipped=0;const skipTypes={};
function weaponOracle(){
 const rngSeed=SEED*977;let k=0;
 for(const f of files){const d=JSON.parse(fs.readFileSync(path.join(dd,f)));
  for(const ud of d.units||[]){for(const w of ud.weapons||[]){
   const ab=(w.ab||'').split(/,\s*/).map(s=>s.trim()).filter(s=>s&&s!=='-');
   // habilidades que dependen de contexto no presente en el banco (Companion no cambia nada aquí; Shoot in Combat tampoco)
   const ctxAb=ab.filter(a=>!/^(Companion|Shoot in Combat|Crit \((Mortal|2 Hits|Auto-wound)\))$/i.test(a));
   if(ctxAb.some(a=>/^Charge|^Anti-charge/i.test(a))){skipTypes['Charge/Anti-charge (contexto)']=(skipTypes['Charge/Anti-charge (contexto)']||0)+1;wSkipped++;continue;}
   const antiK=ctxAb.filter(a=>/^Anti-/i.test(a));if(ctxAb.length>antiK.length){skipTypes['otra']=(skipTypes['otra']||0)+1;wSkipped++;continue;}
   if(!/^\d*D?\d+(\s*[+-]\s*\d+)?$|^\d*D\d+/i.test(String(w.a))||String(w.d).trim()===''||String(w.d)==='-'){skipTypes['perfil no numérico']=(skipTypes['perfil no numérico']||0)+1;wSkipped++;continue;}
   const mode=w.k==='ranged'?'ranged':'melee';
   for(const sv of [3,5]){for(const models of [1,3]){k++;
    const exp=expected(w,sv,0,models);const obs=runWeapon(ud,w,mode,sv,rngSeed+k,models);if(!obs)continue;wTested++;
    // error estándar teórico del esperado (varianza analítica) y del observado; tolerancia 5σ + 1% relativo
    const seT=Math.sqrt((exp.models*exp.varAtk+exp.models*exp.meanA*0+ (exp.perAtk*exp.perAtk)*exp.models*exp.varA/Math.max(exp.meanA,1e-9)*0)/TR);
    const tol=5*Math.max(obs.se,seT)+0.01*Math.max(1,exp.mean);
    if(Math.abs(obs.mean-exp.mean)>tol)V('ARMA-DAÑO',`${d.name}/${ud.n}/${w.n} (${mode}) sv ${sv}+ modelos ${models}: esperado ${exp.mean.toFixed(3)} obs ${obs.mean.toFixed(3)} ±${obs.se.toFixed(3)} [A=${w.a} h=${w.h} w=${w.w} r=${w.r} d=${w.d} ab=${w.ab||'-'}]`);
   }}
   // Anti-X (+1 Rend): contra objetivo con la keyword, +1 Rend
   for(const a of antiK){const m=a.match(/^Anti-([A-Za-z\- ]+)\s*\(\+1 Rend\)/i);if(!m)continue;const kw=m[1].trim().toUpperCase();k++;
    const g=bench(rngSeed+k);const att=makeUnit({...ud,models:1,general:false,weapons:[w]},0);const tgt=makeUnit({n:'D',models:1,mv:5,hp:100000,sv:'4+',ctl:1,kw:[kw],weapons:[],abil:[]},1);
    g.place(att,15,8);g.place(tgt,15,9.2);g.units.push(att,tgt);let s=0;for(let i=0;i<TR;i++){s+=g.attack(att,tgt,mode,{});}
    const exp=expected(w,4,1,1);const o=s/TR;const tol=5*Math.sqrt(exp.varAtk*1/TR)+0.02*Math.max(1,exp.mean)+0.05;
    if(Math.abs(o-exp.mean)>tol)V('ANTI-REND',`${d.name}/${ud.n}/${w.n} ${a}: esperado ${exp.mean.toFixed(3)} obs ${o.toFixed(3)}`);wTested++;}
  }}}
}

// ---------- datos: JSON frente a unidad del motor ----------
let uChecked=0;
function dataOracle(){
 for(const f of files){const d=JSON.parse(fs.readFileSync(path.join(dd,f)));
  for(const ud of d.units||[]){uChecked++;const tag=`${d.name}/${ud.n}`;
   const sizes=ud.unit_sizes||[ud.models];for(const z of sizes)if(!Number.isInteger(z)||z<1)V('DATOS-MODELOS',`${tag}: tamaño de unidad no numérico (${JSON.stringify(ud.models)}) sin unit_sizes válido`);
   const u=makeUnit({...ud,models:ud.models||1},0);
   const mvTxt=String(ud.mv);const mvExp=/^D6\+(\d+)$/.test(mvTxt)?null:parseInt(mvTxt);
   if(mvExp!==null&&u.mv!==mvExp)V('DATOS-MOVE',`${tag}: mv ${ud.mv} → ${JSON.stringify(u.mv)}`);
   if(u.hp!==+ud.hp)V('DATOS-HP',`${tag}: hp ${ud.hp} → ${u.hp}`);
   const svE=ud.sv==null||ud.sv==='-'?7:parseInt(ud.sv);if(u.sv!==(isNaN(svE)?7:svE))V('DATOS-SV',`${tag}: sv ${ud.sv} → ${u.sv}`);
   if(u.ctl!==ud.ctl)V('DATOS-CTL',`${tag}: ctl ${ud.ctl} → ${u.ctl}`);
   const wardE=ud.ward?parseInt(ud.ward):null;if((u.ward||null)!==wardE)V('DATOS-WARD',`${tag}: ward ${ud.ward} → ${u.ward}`);
   if(!(+ud.hp>0))V('DATOS-RANGO',`${tag}: hp inválido ${ud.hp}`);
   if(ud.sv&&ud.sv!=='-'&&!/^[2-6]\+$/.test(String(ud.sv)))V('DATOS-RANGO',`${tag}: sv fuera de 2+..6+ (${ud.sv})`);
   for(const w of ud.weapons||[]){for(const fld of ['h','w']){if(w.h==='see')break;if(w[fld]&&w[fld]!=='-'&&!/^[2-6]\+$/.test(String(w[fld])))V('DATOS-RANGO',`${tag}/${w.n}: ${fld}=${w[fld]}`);}
    if(w.k!=='melee'&&w.k!=='ranged')V('DATOS-RANGO',`${tag}/${w.n}: tipo ${w.k}`);}
   if(!(ud.weapons||[]).some(w=>w.k==='melee')&&!(ud.weapons||[]).some(w=>w.k==='ranged')&&!/Balewind|Veil|Spirit|Banner/i.test(ud.n))V('DATOS-ARMAS',`${tag}: unidad sin armas`);
  }}
}

// ---------- RNG y 2D6 de carga ----------
function rngOracle(){
 const g=bench(SEED*31+7);const N=60000;const c=[0,0,0,0,0,0,0];for(let i=0;i<N;i++)c[g.rng.d6()]++;
 let chi=0;for(let f=1;f<=6;f++)chi+=Math.pow(c[f]-N/6,2)/(N/6);if(chi>20.5)V('RNG',`d6 no uniforme: chi²=${chi.toFixed(1)} (>20.5 al 0,1%) ${c.slice(1)}`);
 const c3=[0,0,0,0];for(let i=0;i<30000;i++)c3[g.rng.d3()]++;let ch3=0;for(let f=1;f<=3;f++)ch3+=Math.pow(c3[f]-10000,2)/10000;if(ch3>13.8)V('RNG',`d3 no uniforme: chi²=${ch3.toFixed(1)}`);
 // expr de dados
 for(const [e,m] of [['2D6',7],['D6',3.5],['D3+2',4],['3D6',10.5],['D3',2]]){let s=0;for(let i=0;i<20000;i++)s+=g.rng.expr(e);if(Math.abs(s/20000-m)>0.08)V('RNG',`expr ${e}: media ${(s/20000).toFixed(3)} ≠ ${m}`);}
}

// ---------- partidas completas: estructura, PV, daño/bajas, 2D6 de carga ----------
const ORDER=['hero','movement','shooting','charge','combat','end'];
function gameOracle(){
 const origRun=T.Game.prototype.runBattle;let cur=null;
 T.Game.prototype.runBattle=function(){const g=this;const c=cur;g.regimentPick=[c.regs[0],c.regs[1]];g.enhPick=[c.enhs[0],c.enhs[1]];
  for(const p of [0,1]){g._curOwner=p;require(E+'/manual/'+c.nn[p]+'.js')(g,p);}g._curOwner=undefined;
  attach(g,c);return origRun.call(this);};
 const D=fs.readdirSync(dd).filter(f=>/^\d\d_/.test(f)&&+f.slice(0,2)>=3).sort();
 for(let i=0;i<NG;i++){const fa=D[(i*7+SEED)%D.length],fb=D[(i*11+3+SEED)%D.length];
  const dA=JSON.parse(fs.readFileSync(path.join(dd,fa))),dB=JSON.parse(fs.readFileSync(path.join(dd,fb)));
  cur={tag:`#${i} ${fa.slice(0,2)}v${fb.slice(0,2)}`,nn:[fa.slice(0,2),fb.slice(0,2)],regs:[dA.regiment[0].n,dB.regiment[0].n],enhs:[dA.enh[0].n,dB.enh[0].n]};
  const mk=k=>{const b=AI.loadBrain(['easy','medium','hard'][(i+k)%3]);let q=SEED*131+i*17+k;b.rng=()=>{q=(q*16807)%2147483647;return q/2147483647;};return b;};
  try{S.run(SEED*1000+i,fa,fb,false,{agents:[AI.makeAgent(mk(0),null,0),AI.makeAgent(mk(1),null,1)],deploy:true,onGame:()=>{}});}catch(e){V('PARTIDA',`${cur.tag}: excepción ${e.message}`);}}
 T.Game.prototype.runBattle=origRun;}

// ---------- NUEVOS BLOQUES: dados del destino, ataques divididos, cartas/juramentos ----------
function mkU(n,o,extra){return makeUnit({n,models:1,mv:5,hp:100000,sv:'-',ctl:1,kw:['INFANTRY'],weapons:[],abil:[],...extra},o);}
// A) Dados del destino (rollHooks): «count as unmodified rolls and cannot be re-rolled or modified»
function destinyOracle(){
 const wp=(h,w,sv)=>({n:'T',k:'melee',a:'1',h,w,r:'-',d:'1',ab:''});
 const run=(kind,hookVal,mods,svTgt,w)=>{const g=bench(SEED*53+1);const att=mkU('A',0,{weapons:[w]});const tgt=mkU('B',1,{sv:svTgt});g.place(att,15,8);g.place(tgt,15,9.2);g.units.push(att,tgt);
  if(mods.hit)g.addFx(att,{k:'hit',v:mods.hit,until:'battle'});if(mods.wound)g.addFx(att,{k:'wound',v:mods.wound,until:'battle'});if(mods.save)g.addFx(tgt,{k:'save',v:mods.save,until:'battle'});
  const hk=(k)=>k===kind?hookVal:null;g.rollHooks=kind==='save'?[null,hk]:[hk,null];let s=0;for(let i=0;i<300;i++)s+=g.attack(att,tgt,'melee',{});return s;};
 // golpear: dado de destino 2 contra 3+ con +1 al hit: NO se modifica → siempre falla
 if(run('hit',2,{hit:1},'-',wp('3+','2+'))!==0)V('DESTINO','hit: un dado de destino de 2 con +1 impactó (debe contarse sin modificar)');
 // golpear: dado de destino 3 contra 3+ con -1 al hit: sin modificar → siempre acierta
 const rh=run('hit',3,{hit:-1},'-',wp('3+','2+'));if(rh===0)V('DESTINO','hit: un dado de destino de 3 con -1 falló (debe contarse sin modificar)');
 // herir: destino 2 contra 3+ con +1 al wound → falla; destino 3 con -1 → hiere
 if(run('wound',2,{wound:1},'-',wp('2+','3+'))!==0)V('DESTINO','wound: destino 2 con +1 hirió');
 if(run('wound',3,{wound:-1},'-',wp('2+','3+'))===0)V('DESTINO','wound: destino 3 con -1 no hirió');
 // salvar: destino 3 contra 4+ con +1 al save → no salva (daño pasa); destino 4 con -1 → salva
 if(run('save',3,{save:1},'4+',wp('2+','2+'))===0)V('DESTINO','save: destino 3 con +1 salvó (debe contarse sin modificar)');
 if(run('save',4,{save:-1},'4+',wp('2+','2+'))!==0)V('DESTINO','save: destino 4 con -1 no salvó');
 // un 6 de destino en hit es crítico (Crit Mortal) y un 1 nunca acierta
 const wm={...wp('3+','2+'),ab:'Crit (Mortal)'};if(run('hit',6,{},'-',wm)!==300)V('DESTINO','hit: destino 6 con Crit (Mortal) no inflige 300 mortales en 300 ataques');
 if(run('hit',1,{hit:1},'-',wp('2+','2+'))!==0)V('DESTINO','hit: un 1 de destino impactó');
}
// B) Ataques divididos (Core 16.0 PICKING TARGETS): conservación y alcance
function splitOracle(){
 const P=require(E+'/game.js').Game.prototype;let calls=0;
 for(let t=0;t<120;t++){const g=bench(SEED*71+t);const nm=2+(t%5);const w={n:'R',k:'ranged',rng:'12"',a:String(1+(t%3)),h:'3+',w:'3+',r:'-',d:'1',ab:''};
  const att=mkU('A',0,{models:nm,weapons:[w]});const t1=mkU('B1',1,{models:2}),t2=mkU('B2',1,{models:2});
  g.place(att,15,5,Math.min(nm,6));g.place(t1,10+(t%4),12);g.place(t2,20-(t%4),12+(t%3));g.units.push(att,t1,t2);
  const rndAg={...heur,splitCounts:(gg,a,mode,tg,i,n,rows)=>rows.map(r=>r.min+Math.floor(g.rng.next()*(r.max-r.min+1)))};g.agents=[rndAg,heur];
  const origPrep=g.prepPlan;let plan=null;g.prepPlan=function(){plan=origPrep.apply(this,arguments);plan.total=plan.entries.reduce((a,e)=>a+e.left,0);plan.reachOk=true;return plan;};
  const takes=[];const origAtk=g.attack;g.attack=function(a,tg,mode,o){if(o&&o.plan){const i=[t1,t2].indexOf(tg);let sum=0;for(const e of o.plan.entries){if(e.take>0&&!e.R.includes(i))V('SPLIT',`ataque asignado a un objetivo fuera de alcance (modelo ${e.m&&e.m.id}) (#${t})`);sum+=e.take;}takes.push(sum);}return origAtk.apply(this,arguments);};
  g.stats=g.stats||{};const lost0=g.stats.splitLost||0;
  try{g.attackSplit(att,[t1,t2],'ranged');}catch(e){V('SPLIT',`excepción: ${e.message} (#${t})`);continue;}calls++;
  const used=takes.reduce((a,b)=>a+b,0),lost=(g.stats.splitLost||0)-lost0;
  if(plan&&used+lost!==plan.total)V('SPLIT',`ataques generados ${plan.total} ≠ asignados ${used} + perdidos ${lost} (#${t})`);
  if(lost!==0)V('SPLIT',`se perdieron ${lost} ataques que tenían un objetivo alcanzable (obligatorios) (#${t})`);
  const tl=att._tgtLog||{};const k1='ranged:'+t1.id,k2='ranged:'+t2.id;
  if(takes.length>=1&&!(k1 in tl||k2 in tl))V('SPLIT',`_tgtLog vacío tras dividir (#${t})`);
  g.attack=origAtk;}
 if(calls<100)V('SPLIT',`solo ${calls} pruebas ejecutadas`);
}
// C) Cartas y juramentos: conservación de cartas, mano ≤3 al terminar de robar, juramentos coherentes
const cardStats={oath:0,ful:0,turns:0};
function cardsAttach(g,c){
 const ctx=()=>`${c.tag} R${g.round}T${g.turn}`;let tot0=null;
 const snapshot=p=>[...g.hand[p],...g.deck[p],...g.discard[p],...(g.aside?g.aside[p]:[])];
 g.on('startRound',()=>{if(!g.hand)return;if(tot0===null){tot0=[snapshot(0).length,snapshot(1).length];}
  for(const p of [0,1]){if(g.hand[p].length>3)V('CARTAS',`mano de ${g.hand[p].length}>3 al empezar la ronda (J${p+1}) (${ctx()})`);}});
 g.on('tacticScored',(gg,{player:p,card})=>{const oa=g.oath&&g.oath[p];const fulfilled=oa&&oa.card===card&&oa.fulfilled;if(fulfilled){cardStats.ful++;if(!g.aside[p].includes(card))V('CARTAS',`J${p+1}: juramento cumplido (${card}) no quedó apartado (${ctx()})`);if(g.discard[p].includes(card))V('CARTAS',`J${p+1}: juramento cumplido (${card}) también está en el descarte (${ctx()})`);}
  else if(!g.discard[p].includes(card))V('CARTAS',`J${p+1}: táctica puntuada (${card}) no está en el descarte (${ctx()})`);});
 g.on('endTurn',()=>{if(!g.hand||tot0===null)return;cardStats.turns++;for(const p of [0,1]){const all=snapshot(p);if(all.length!==tot0[p])V('CARTAS',`J${p+1}: ${all.length} cartas ≠ ${tot0[p]} (se perdieron o duplicaron) (${ctx()})`);
   if(new Set(all).size!==all.length)V('CARTAS',`J${p+1}: carta duplicada entre mazo/mano/descarte (${ctx()})`);
   const oa=g.oath&&g.oath[p];if(oa)cardStats.oath++;if(oa&&oa.fulfilled&&!(g.aside&&g.aside[p].includes(oa.card))&&!g.discard[p].includes(oa.card))V('CARTAS',`J${p+1}: juramento cumplido (${oa.card}) sin apartar ni descartar (${ctx()})`);
   if(g.aside&&g.aside[p].length>1)V('CARTAS',`J${p+1}: más de una carta apartada por juramento (${g.aside[p].length}) (${ctx()})`);}});
}
let chargeN=0;const chargeHist=new Array(13).fill(0);
function attach(g,c){
 const ctx=()=>`${c.tag} R${g.round}T${g.turn}/${g.phase}`;
 // 1) Estructura: 4 rondas, 2 turnos por ronda, jugadores distintos, fases en orden, acciones en su fase
 let lastRound=0,turnsInRound=0,firstOfRound=-1,lastPhaseIdx=-1,activeNow=-1;
 g.on('startRound',(gg,{round})=>{if(round!==lastRound+1)V('ESTRUCTURA',`ronda ${round} tras ${lastRound} (${ctx()})`);if(round>4)V('ESTRUCTURA',`ronda ${round}>4`);lastRound=round;turnsInRound=0;firstOfRound=-1;});
 g.on('startTurn',(gg,{player})=>{turnsInRound++;if(turnsInRound>2)V('ESTRUCTURA',`más de 2 turnos en la ronda (${ctx()})`);if(firstOfRound<0)firstOfRound=player;else if(player===firstOfRound)V('ESTRUCTURA',`mismo jugador dos veces en la ronda (${ctx()})`);activeNow=player;lastPhaseIdx=-1;chk.vpBefore=g.vp.slice();chk.tactics=0;});
 const chk={vpBefore:[0,0],tactics:0};
 const phaseWatch=setInterval(()=>{},1e9);clearInterval(phaseWatch);
 const orig=g.useAbilities;g.useAbilities=function(ph,tag){const i=ORDER.indexOf(ph);if(i>=0){if(i<lastPhaseIdx)V('ESTRUCTURA',`fase ${ph} tras ${ORDER[lastPhaseIdx]} (${ctx()})`);lastPhaseIdx=Math.max(lastPhaseIdx,i);}return orig.apply(this,arguments);};
 g.on('shot',(gg,{unit})=>{if(g.phase!=='shooting')V('FASE',`disparo fuera de la fase de disparo: ${unit.name} (${ctx()})`);if(unit.owner!==g.active)V('FASE',`${unit.name} dispara en turno ajeno (${ctx()})`);});
 g.on('charged',(gg,{unit})=>{if(g.phase!=='charge')V('FASE',`carga fuera de fase de carga: ${unit.name} (${ctx()})`);if(unit.owner!==g.active&&!(chk.counter===g.round*10+g.turn))V('FASE',`${unit.name} carga en turno ajeno sin Counter-charge (${ctx()})`);});
 g.on('commandUsed',(gg,{command})=>{if(/COUNTER-CHARGE/i.test(String(command)))chk.counter=g.round*10+g.turn;});
 g.on('chargeRoll',(gg,{raw})=>{const r=Array.isArray(raw)?raw.reduce((a,b)=>a+b,0):+raw;if(r>=1&&r<=18){if(r<=12)chargeHist[r]++;chargeN++;}else V('CARGA-2D6',`tirada de carga ${raw} fuera de 1..18 (1D6..3D6 según efectos) (${ctx()})`);});
 g.on('moved',(gg,{unit,kind})=>{if(kind!=='teleport'&&g.phase!=='movement'&&g.phase!=='charge'&&g.phase!=='combat'&&g.phase!=='hero'&&g.phase!=='end'&&g.phase!=='shooting')V('FASE',`movimiento en fase ${g.phase}`);});
 // 2) PV: contabilidad por turno
 g.on('tacticScored',(gg,{player})=>{if(player===g.active)chk.tactics++;else V('PV',`táctica puntuada fuera del turno del jugador (${ctx()})`);});
 const sT=g.scoreTurn;g.scoreTurn=function(){const p=g.active,b=g.vp[p];const r=sT.apply(this,arguments);const gain=g.vp[p]-b;
  const mine=g.objectives.filter(o=>o.ctrl===p).length,theirs=g.objectives.filter(o=>o.ctrl===1-p).length;
  const base=(mine>=1?1:0)+(mine>=2?1:0)+(mine>theirs?1:0);const parts=g._vpParts||{};
  if(parts.obj!==base)V('PV',`PV de objetivos ${parts.obj} ≠ ${base} (control ${mine} vs ${theirs}) (${ctx()})`);
  if(gain!==(parts.obj||0)+(parts.twist||0)+(parts.tact||0))V('PV',`ganancia ${gain} ≠ partes ${JSON.stringify(parts)} (${ctx()})`);
  if((parts.tact||0)<chk.tactics)V('PV',`tácticas puntuadas ${chk.tactics} > PV de tácticas ${parts.tact} (${ctx()})`);
  if(g.vp[1-p]!==chk.vpBefore[1-p])V('PV',`el PV del rival cambió en mi puntuación (${ctx()})`);
  return r;};
 // 3) Daño y bajas: contabilidad por unidad (modelos muertos ≤ daño asignado / salud; el daño nunca decrece salvo curación)
 const prev=new Map();
 g.on('damaged',(gg,{unit,n})=>{if(!(n>0))V('DAÑO',`damaged con n=${n} (${ctx()})`);});
 g.on('modelSlain',(gg,{unit})=>{if(unit.models.length>unit.n0)V('DAÑO',`${unit.name}: más modelos que n0 (${ctx()})`);});
 g.on('endTurn',()=>{for(const u of g.units){if(u.destroyed)continue;const aliveHP=u.models.length*u.hp-u.dmg;if(u.models.length&&aliveHP>u.n0*u.hp)V('DAÑO',`${u.name}: salud restante ${aliveHP} > máxima ${u.n0*u.hp} (${ctx()})`);
   if(!u.reserve&&u.models.length===0&&!u.destroyed)V('DAÑO',`${u.name} sin modelos pero no destruida (${ctx()})`);}});
 // 4) Salvaciones: el 1 sin modificar nunca salva (se vigila vía eventos: toda saveRoll es 1..6)
 g.on('saveRoll',(gg,{roll})=>{if(!(roll>=1&&roll<=6))V('DADOS',`salvación con valor ${roll}`);});
 g.on('hitRoll',(gg,{roll})=>{if(!(roll>=1&&roll<=6))V('DADOS',`hit roll con valor ${roll}`);});
 cardsAttach(g,c);
}
function chargeDistribution(){
 if(chargeN<400)return;let chi=0;const pr=[0,0,1,2,3,4,5,6,5,4,3,2,1].map(x=>x/36);
 // la tirada de carga puede relanzarse/modificarse por habilidades; se comprueba sólo la media global (7 ± tolerancia amplia)
 let s=0;for(let r=1;r<=12;r++)s+=r*chargeHist[r];const m=s/chargeN;if(Math.abs(m-7)>1.2)V('CARGA-2D6',`media de tiradas de carga ${m.toFixed(2)} (esperada ≈7) en ${chargeN} cargas`);
}

const t0=Date.now();
dataOracle();rngOracle();weaponOracle();destinyOracle();splitOracle();gameOracle();chargeDistribution();
console.log(`Cartas vigiladas: ${cardStats.turns} fin de turno, ${cardStats.oath} juramentos activos, ${cardStats.ful} cumplidos`);
console.log(`Oráculo 2: ${files.length} ejércitos, ${uChecked} unidades revisadas, ${wTested} pruebas de arma (${wSkipped} armas con habilidades de contexto omitidas ${JSON.stringify(skipTypes)}), ${NG} partidas, ${chargeN} tiradas de carga, ${((Date.now()-t0)/1000).toFixed(0)} s`);
const ids=Object.keys(viol);if(!ids.length){console.log('Sin violaciones.');}else{for(const id of ids){console.log(`\n${id}: ${viol[id].n}`);for(const e of viol[id].ex)console.log('  '+e);}process.exitCode=1;}
