'use strict';
// ORÁCULO 63 — TEMPORIZACIÓN y USO de ERUPTION OF FURY (tarjeta 792x645_x_967f4467.png): «Once Per Turn (Army), End of Any Turn», habilidad ATTACK/FIGHT propia.
// FALLO REAL del motor (corregido): se ofrecía al empezar la lucha de CADA unidad propia (sin límite de una vez por turno, y solo en el turno propio) y sumaba los ataques a los normales de la lucha.
// Verifica: (A) escenas dirigidas: disponible al final de cualquier turno para ambos ejércitos; una vez por turno y ejército; solo con enemigo en combate y arma cuerpo a cuerpo; no gasta dados si se declinan (0);
// la unidad cuenta como que ha usado una habilidad ATTACK; la lucha normal (doFight) no consume dados de rabia. (B) partidas completas: ghEruption solo se invoca con fase 'end', como mucho una vez por turno y ejército, y ghEruptionEnd se llama para AMBOS ejércitos en cada turno.
//   node audit/gh_oracle63.js [partidas=6] | --selftest
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const {files}=S;const {Game}=require('../engine/game.js');const P=Game.prototype;const L=require('./lib_oval.js');
const LIMITS=['La tarjeta es una foto transcrita (sin PDF oficial). Los números (≤3 dados, 6→D3 a cada enemigo en combate, 1→D3 a la propia sin ward) los audita el oráculo 61; aquí solo timing, límite de uso y condiciones de la declaración.','«End of Any Turn»: el orden entre las dos habilidades de fin de turno (la del jugador activo antes que la del rival) y frente a otras habilidades de fin de turno es de diseño (la regla no fija orden; lo normal es el jugador activo primero).','La decisión de usarla (cuántos dados) de la IA sale del agente (autoaprendizaje); aquí se inyectan decisiones fijas, no se evalúa si decide bien.','En las partidas completas solo se observa lo que ocurre en esas partidas (la IA puede no usarla nunca): por eso las escenas dirigidas (A) fuerzan los casos.'];
const V=[];const viol=(r,m)=>{if(V.length<60&&!V.includes(r+': '+m))V.push(r+': '+m);};
let RS=7171;const rnd=()=>{RS=(RS*1103515245+12345)&0x7fffffff;return RS/0x7fffffff;};
function mk(seed,fa,fb,plan){let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};try{S.run(seed,fa,fb,false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=plan;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}return g;}
// distancia independiente peana–rectángulo (0 si se tocan o se solapan)
const un0=R=>R.kind==='Area Terrain'?false:(R.h===undefined?true:R.h>1);
function gapRect(m,R){const dpt=(x,y)=>Math.hypot(Math.max(R.x0-x,0,x-R.x1),Math.max(R.y0-y,0,y-R.y1));
 const c=L.contorno(m);let best=1e18;for(const p of c){const d=dpt(p[0],p[1]);if(d<best)best=d;}
 if(best===0)return 0;for(const [x,y] of [[R.x0,R.y0],[R.x1,R.y0],[R.x0,R.y1],[R.x1,R.y1],[(R.x0+R.x1)/2,(R.y0+R.y1)/2]])if(L.inside(m,x,y))return 0;
 // aristas del contorno que atraviesan el rectángulo sin vértice dentro
 for(let i=0;i<c.length;i++){const a=c[i],b=c[(i+1)%c.length];if(segInRect(a,b,R))return 0;}return best;}
function segInRect(a,b,R){let t0=0,t1=1;const dx=b[0]-a[0],dy=b[1]-a[1];for(const [p,q] of [[-dx,a[0]-R.x0],[dx,R.x1-a[0]],[-dy,a[1]-R.y0],[dy,R.y1-a[1]]]){if(p===0){if(q<0)return false;}else{const r=q/p;if(p<0){if(r>t1)return false;if(r>t0)t0=r;}else{if(r<t0)return false;if(r<t1)t1=r;}}}return t0<=t1;}
function dirigida(g,st){const live=g.live().filter(u=>u.models.length&&!u.reserve);const saved=new Map(live.map(u=>[u,u.models.map(m=>({...m}))]));const terr=g.terrain;g.terrain=[];
 try{for(const p of [0,1]){const mine=live.find(u=>u.owner===p&&u.weapons.some(w=>w.k==='melee')),foe=live.find(u=>u.owner===1-p);if(!mine||!foe)continue;
  live.forEach((u,ix)=>u.models.forEach((m,i)=>{m.x=500+ix*100+(i%10)*0.1;m.y=500+Math.floor(i/10)*0.1;}));
  mine.models.forEach((m,i)=>{m.x=30+(i%5)*0.9;m.y=22+Math.floor(i/5)*0.9;});const c=g.centroid(mine);const w=Math.max(...mine.models.map(m=>m.r))+Math.max(...foe.models.map(m=>m.r))+Math.sqrt(mine.models.length)*0.6;const cf=g.centroid(foe);foe.models.forEach(m=>{m.x+=c.x+w+0.2-cf.x;m.y+=c.y-cf.y;});
  const k=()=>g.round*10+g.turn;const calls=[];const ag0=g.agents[p];let dados=2;g.agents[p]={...ag0,choose:(gm,n,l)=>/dados/i.test(n)?String(dados):l[0],pickUnits:(gm,pp,us)=>[us.includes(mine)?mine:us[0]]};
  const A=P.attack,D=P.applyDamage,M=P.mortal;g.attack=function(){calls.push('atk');return 0;};g.applyDamage=function(){return 0;};g.mortal=function(){return 0;};
  const rng=g.rng.d6;g.rng.d6=()=>3;let ger=0;const oge=g.ghEruption;g.ghEruption=function(){ger++;return oge.apply(this,arguments);};
  try{
   // (1) turno de OTRO jugador: debe poder usarse (End of ANY turn)
   g.gh.rage=[0,0];g.gh.rage[p]=3;g.gh.fury=[3,3];g.gh.eruptUsed={};mine._atkTurn=null;g.active=1-p;
   const near=g.enemiesInCombat(mine).length>0;g.ghEruptionEnd(p);if(near){if(g.gh.rage[p]!==1)viol('T1',`${mine.name}: tras usarla con 2 dados la rabia es ${g.gh.rage[p]} (esperado 1 de 3)`);}
   // gasto real: contamos llamadas a attack
   if(near&&calls.length!==1)viol('T2',`${mine.name}: ghEruptionEnd hizo ${calls.length} resoluciones de ataque (esperado 1)`);
   if(near&&mine._atkTurn!==k())viol('T3','usarla no marca a la unidad como que usó una habilidad ATTACK este turno (necesario para Set Ablaze)');
   // (2) segunda vez el mismo turno y ejército: nada
   const n1=calls.length;g.gh.rage[p]=3;g.ghEruptionEnd(p);if(near&&calls.length!==n1)viol('T4','una vez por turno y ejército: la segunda declaración en el mismo turno tuvo efecto');
   // (3) turno siguiente: de nuevo disponible
   g.turn++;g.gh.rage[p]=3;g.ghEruptionEnd(p);if(near&&calls.length!==n1+1)viol('T5','en el turno siguiente debería poder usarse otra vez');g.turn--;
   // (4) declinar (0 dados) no consume el uso
   g.gh.eruptUsed={};dados=0;g.gh.rage[p]=3;const n2=calls.length;g.ghEruptionEnd(p);dados=2;g.ghEruptionEnd(p);if(near&&calls.length!==n2+1)viol('T6','declinar con 0 dados no debe consumir el uso del turno');
   // (5) sin enemigo en combate: nada
   foe.models.forEach(m=>{m.x+=15;});g.gh.eruptUsed={};g.gh.rage[p]=3;const n3=ger;if(process.env.DBG)console.log(g.live(p).filter(u=>g.enemiesInCombat(u).length).map(u=>u.name+' vs '+g.enemiesInCombat(u).map(e=>e.name)));g.ghEruptionEnd(p);if(ger!==n3)viol('T7','se usó sin enemigo en combate');
   foe.models.forEach(m=>{m.x-=15;});
   // (6) sin dados de rabia: nada
   g.gh.eruptUsed={};g.gh.rage[p]=0;const n4=ger;g.ghEruptionEnd(p);if(ger!==n4)viol('T8','se usó sin dados de rabia');
   // (7) la lucha normal NO la dispara ni gasta rabia
   g.gh.eruptUsed={};g.gh.rage[p]=3;delete g.attack;g.attack=function(){calls.push('atk');return 0;};const n5=calls.length;mine.fought=false;try{g.doFight(mine);}catch(e){}
   if(g.gh.rage[p]!==3)viol('T9','doFight gastó dados de rabia (la erupción no forma parte de la lucha)');st.esc++;
  }finally{g.agents[p]=ag0;g.attack=A;g.applyDamage=D;g.mortal=M;delete g.attack;delete g.applyDamage;delete g.mortal;g.rng.d6=rng;g.ghEruption=oge;delete g.ghEruption;}}
 }finally{for(const [u,ms] of saved)u.models.forEach((m,i)=>Object.assign(m,ms[i]));g.terrain=terr;}}
function completas(partidas,st){const nF=files.length;
 for(let k=0;k<partidas;k++){const calls=new Map(),erup=new Map();const oE=P.ghEruptionEnd,oR=P.ghEruption;let bad=null;
  P.ghEruptionEnd=function(p){const key=this.round*10+this.turn;calls.set(key+':'+p,(calls.get(key+':'+p)||0)+1);return oE.apply(this,arguments);};
  P.ghEruption=function(u,t,tg){const key=this.round*10+this.turn+':'+u.owner;erup.set(key,(erup.get(key)||0)+1);if(this.phase!=='end')viol('G1',`Eruption of Fury ejecutada en fase «${this.phase}» (debe ser al final del turno)`);return oR.apply(this,arguments);};
  try{S.run(4400+k,files[(k*5)%nF],files[(k*5+17)%nF],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=1+(k%12);x.cfg.W=60;x.cfg.H=44;}});}catch(e){viol('G0','partida lanza: '+e.message);}finally{P.ghEruptionEnd=oE;P.ghEruption=oR;}
  st.part++;const turnos=new Set([...calls.keys()].map(x=>x.split(':')[0]));for(const t of turnos){for(const p of [0,1])if(!calls.get(t+':'+p))viol('G2',`turno ${t}: ghEruptionEnd no se llamó para el ejército ${p+1}`);}
  for(const [key,n] of erup){st.er+=1;if(n>1)viol('G3',`turno ${key}: Eruption of Fury usada ${n} veces por el mismo ejército`);}st.calls+=calls.size;}}
function suite(partidas){const st={esc:0,part:0,er:0,calls:0};const n=files.length;
 for(let k=0;k<Math.min(partidas,4);k++){const g=mk(5500+k,files[(k*3)%n],files[(k*3+29)%n],1+(k%12));if(!g)continue;g.round=1;g.turn=1;try{g.ghStart();}catch(e){viol('P0','ghStart: '+e.message);}dirigida(g,st);}
 completas(Math.max(2,Math.floor(partidas/2)),st);return st;}
function selftest(){const out=[];V.length=0;let st=suite(4);out.push(['sano ('+st.esc+' escenas, '+st.part+' partidas, '+st.calls+' llamadas fin de turno, '+st.er+' erupciones)',V.length===0&&st.esc>0&&st.calls>0]);if(V.length)console.log(V.slice(0,6).join('\n'));V.length=0;
 const mut=(name,fn)=>{V.length=0;const undo=fn();try{suite(4);}finally{undo();}out.push(['detecta '+name,V.length>0]);V.length=0;};
 mut('sin límite de una vez por turno',()=>{const o=P.ghEruptionEnd;P.ghEruptionEnd=function(p){if(this.gh)this.gh.eruptUsed={};return o.apply(this,arguments);};return()=>{P.ghEruptionEnd=o;};});
 mut('solo en el turno propio (End of YOUR turn)',()=>{const o=P.ghEruptionEnd;P.ghEruptionEnd=function(p){if(p!==this.active)return;return o.apply(this,arguments);};return()=>{P.ghEruptionEnd=o;};});
 mut('no marca la unidad como ATTACK usada',()=>{const o=P.ghEruptionEnd;P.ghEruptionEnd=function(p){const r=o.apply(this,arguments);this.live(p).forEach(u=>{if(u._atkTurn===this.round*10+this.turn&&!u._hadAtk)u._atkTurn=null;});return r;};return()=>{P.ghEruptionEnd=o;};});
 mut('declinar consume el uso',()=>{const o=P.ghEruptionEnd;P.ghEruptionEnd=function(p){const r=o.apply(this,arguments);if(this.gh){this.gh.eruptUsed=this.gh.eruptUsed||{};this.gh.eruptUsed[this.round*10+this.turn+':'+p]=1;}return r;};return()=>{P.ghEruptionEnd=o;};});
 mut('una erupción en cada lucha (el fallo original)',()=>{const o=P.doFight;P.doFight=function(u){if(this.cfg.gh&&this.ghEruption){const ph=this.phase;this.phase='fight';try{const tg=this.enemiesInCombat(u);if(tg.length)this.ghEruption(u,tg[0],tg);}finally{this.phase=ph;}}return o.apply(this,arguments);};return()=>{P.doFight=o;};});
 mut('uso sin enemigo en combate',()=>{const o=P.enemiesInCombat;let on=false;const oe=P.ghEruptionEnd;P.ghEruptionEnd=function(p){const w=this.enemiesInCombat;this.enemiesInCombat=function(u){const r=w.apply(this,arguments);return r.length?r:this.live(1-u.owner).slice(0,1);};try{return oe.apply(this,arguments);}finally{this.enemiesInCombat=w;}};return()=>{P.ghEruptionEnd=oe;};});
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||6);const t0=Date.now();const st=suite(N);
 console.log(`Oráculo 63: ${st.esc} escenas dirigidas, ${st.part} partidas completas, ${st.calls} llamadas de fin de turno, ${st.er} erupciones observadas; ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
