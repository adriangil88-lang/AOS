'use strict';
// ORÁCULO 51 — CONTROL DE OBJETIVOS CON PEANAS OVALADAS (cierra el límite del oráculo 2: «se omiten los objetivos con alguna unidad de peana ovalada a ≤4"»).
// Escenas dirigidas sobre partidas reales del General's Handbook (objetivos de 40 mm, rango 3" desde el borde): una unidad con óvalos se coloca con su modelo más cercano a 2,5–4,9" (centro del objetivo, tolerando la peana real) alrededor del
// umbral de 3" del reglamento (Core 32.2); a veces un enemigo se coloca al otro lado. Se llama al g.updateControl() real y se compara con un recálculo independiente (audit/lib_oval.js, contorno a 360 puntos; auditado en el 47):
//   K1 modelo en rango del objetivo = distancia real del contorno al marcador ≤ 3" + radio (3,7874" desde el centro);  K2 control de la unidad = Σ control de los modelos en rango (mín. 1), cada unidad disputa un solo objetivo;
//   K3 gana el mayor total; empate: se conserva el controlador anterior;  K4 bloqueo de ronda (lockRound) → sin controlador;  K5 la unidad ovalada no cuenta si ningún modelo está en rango.
//   node audit/gh_oracle51.js [partidas=10] | --selftest
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const G=require('../engine/geom.js');const L=require('./lib_oval.js');const {files}=S;const {Game}=require('../engine/game.js');const P=Game.prototype;
const LIMITS=['Escenas dirigidas sobre un despliegue real: la unidad ovalada y un enemigo se colocan en posiciones sintéticas alrededor del umbral; no se prueban situaciones de control que solo surgen en partidas completas.','Solo objetivos circulares (los de las 12 cartografías del General\'s Handbook); los objetivos rectangulares (temporales de comandos) no tienen unidades ovaladas en los datos y no se prueban.','El valor de control de cada unidad (ctl + modificadores) se toma de g.ctlOf del motor (oráculos 2 y 12); aquí solo se audita QUÉ modelos cuentan y la suma/ganador.','Las unidades que disputan 2 o más objetivos a la vez (elección del jugador) se descartan: el oráculo 2 audita esa elección; aquí se exige que cada unidad esté en rango de un único objetivo.','Frontera: si la distancia independiente cae a menos de 2e-3" del umbral (3,7874"), la escena se descarta. Solo elipses; no hay peanas poligonales en los datos.','Habilidades que anulan la disputa (noContest) y el objetivo fantasma (phantom) se toman de g.fx/ob.phantom del motor, no se reconstruyen.'];
const V=[];const viol=(r,m)=>{if(V.length<60&&!V.includes(r+': '+m))V.push(r+': '+m);};
let RS=5151;const rnd=()=>{RS=(RS*1103515245+12345)&0x7fffffff;return RS/0x7fffffff;};
const isOvU=u=>u.models.some(L.isOv);const clone=m=>({...m});
function mk(seed,fa,fb,plan){let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};try{S.run(seed,fa,fb,false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=plan;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}return g;}
const rng=o=>o.cr||o.r||2;
function dMod(m,o){if(Math.hypot(m.x-o.x,m.y-o.y)-m.r>rng(o)+3)return 1e9;return L.ptGapI(m,o.x,o.y);}
function esperado(g){const objs=g.objectives;const near=new Map();let amb=false,front=false;
 for(const u of g.live()){const ns=[];for(const o of objs){if(o.w)return null;let any=false;for(const m of u.models){const d=dMod(m,o);if(Math.abs(d-rng(o))<2e-3)front=true;if(d<=rng(o)+1e-9)any=true;}if(any)ns.push(o);}if(ns.length>1)amb=true;if(ns.length===1)near.set(u,ns[0]);}
 if(amb||front)return null;
 return objs.map(o=>{if(o.lockRound===g.round)return {ctrl:null};const sc=[0,0];for(const [u,ob] of near){if(ob!==o||g.fx(u,'noContest',{}).has)continue;let s=0;for(const m of u.models)if(dMod(m,o)<=rng(o)+1e-9)s+=g.ctlOf(u);sc[u.owner]+=Math.max(1,s);}
  if(o.phantom&&o.phantom.round===g.round)sc[o.phantom.p]+=1;return {ctrl:sc[0]>sc[1]?0:sc[1]>sc[0]?1:o.ctrl,sc};});}
function colocar(u,o,tg,ang){const orig=u.models.map(clone);const cu={x:u.models.reduce((s,m)=>s+m.x,0)/u.models.length,y:u.models.reduce((s,m)=>s+m.y,0)/u.models.length};
 const at=d=>{const tx=o.x+Math.cos(ang)*d-cu.x,ty=o.y+Math.sin(ang)*d-cu.y;u.models.forEach((m,i)=>{m.x=orig[i].x+tx;m.y=orig[i].y+ty;});return Math.min(...u.models.map(m=>dMod(m,o)));};
 let lo=0,hi=20;for(let i=0;i<14;i++){const mid=(lo+hi)/2;if(at(mid)>tg)hi=mid;else lo=mid;}at((lo+hi)/2);return orig;}
function una(g,hook,st){const live=g.live().filter(u=>u.models.length);const ovs=live.filter(isOvU);if(!ovs.length)return;
 const objs=g.objectives.filter(o=>!o.w&&!o.temp);
 for(const u of ovs){const o=objs[Math.floor(rnd()*objs.length)];if(!o)continue;const enemies=live.filter(e=>e.owner!==u.owner&&!isOvU(e));
  const sAll=live.map(x=>({x,m:x.models.map(clone)}));const sc0=g.objectives.map(ob=>({ob,ctrl:ob.ctrl,lock:ob.lockRound}));
  try{const tg=rng(o)-1.3+rnd()*2.6;colocar(u,o,tg,rnd()*2*Math.PI);
   if(enemies.length&&rnd()<0.7){const e=enemies[Math.floor(rnd()*enemies.length)];colocar(e,o,rng(o)-1.3+rnd()*2.6,rnd()*2*Math.PI);}
   if(rnd()<0.3)o.ctrl=rnd()<0.5?0:1;
   const ex=esperado(g);if(!ex){st.skip++;continue;}
   g.updateControl();st.esc++;if(hook)hook(g,o,u);
   g.objectives.forEach((ob,i)=>{st.cmp++;if(ob.ctrl!==ex[i].ctrl)viol('K',`objetivo ${ob.name||ob.id}: motor ${ob.ctrl}, independiente ${ex[i].ctrl} (totales ${ex[i].sc||'bloqueo'}; unidad ovalada ${u.name})`);});
  }finally{for(const s of sAll)s.m.forEach((q,i)=>Object.assign(s.x.models[i],q));for(const s of sc0){s.ob.ctrl=s.ctrl;s.ob.lockRound=s.lock;}}}}
function suite(partidas,hook){const st={esc:0,skip:0,cmp:0};const n=files.length;
 for(let k=0;k<partidas;k++){const g=mk(500+k,files[(k*3)%n],files[(k*3+13)%n],1+(k%12));if(!g)continue;for(let r=0;r<4;r++)una(g,hook,st);}
 return st;}
function selftest(){const out=[];V.length=0;let st=suite(10);out.push(['sano: sin violaciones ('+st.esc+' escenas, '+st.cmp+' comparaciones)',V.length===0&&st.esc>5]);if(V.length)console.log(V.slice(0,4).join('\n'));V.length=0;
 const orig=G.objGapM;
 const m=(name,patch,hook)=>{V.length=0;if(patch)G.objGapM=patch;try{suite(10,hook);}finally{G.objGapM=orig;}out.push(['detecta '+name,V.some(v=>v.startsWith('K'))]);V.length=0;};
 m('un rango de control de 0,6" más corto',(o,mm)=>orig(o,mm)+0.6);
 m('un rango de control de 0,6" más largo',(o,mm)=>orig(o,mm)-0.6);
 m('una peana ovalada tratada como círculo',(o,mm)=>{const c={x:mm.x,y:mm.y,r:mm.r};return Math.max(0,Math.hypot(o.x-c.x,o.y-c.y)-(o.cr||o.r))-c.r;});
 m('un control invertido en el resultado',null,(g,o)=>{o.ctrl=o.ctrl===0?1:o.ctrl===1?0:0;});
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||12);const t0=Date.now();const st=suite(N);
 console.log(`Oráculo 51: ${N} partidas, ${st.esc} escenas, ${st.skip} descartadas (ambiguas o frontera), ${st.cmp} comparaciones de objetivo; ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
