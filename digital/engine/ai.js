'use strict';const OD=require('./geom.js').objDist;
// IA con autoaprendizaje (REINFORCE sobre decisiones opcionales). Una sola política compartida por ambos jugadores en self-play.
// Todas las decisiones opcionales pasan por Brain.select(nombre, opciones[features]): movimiento, ataque, retirada, objetivos, despliegue,
// sacrificar/arriesgar unidades, comandos, tácticas, descartes, terreno, ir primero… Los pesos se aprenden jugando contra sí misma.
// Niveles: fácil / medio / difícil = distinta cantidad de entrenamiento y temperatura de juego (ver LEVELS).
const G=require('./geom.js');const fs=require('fs'),path=require('path');
const NF=11; // índice 10 = 'recomendación heurística' (prior inicial; el aprendizaje la ajusta)
// Los tres niveles comparten la política aprendida (mejor checkpoint de self-play/vs heurística); se diferencian en la temperatura de juego (cuánto se desvía de su mejor decisión).
const LEVELS={easy:{games:40,T:10,eps:0.45,src:'hard'},medium:{games:400,T:1.6,eps:0.12,src:'hard'},hard:{games:2000,T:0.15,eps:0,src:'hard'}};
class Brain{
 constructor(w){this.w=w||{};this.base={};this.T=1;this.train=false;this.rec=[[],[]];this.rng=Math.random;}
 W(name,k){const key=name+'#'+k;if(!this.w[key]){const a=Z();a[10]=3;if(name==='moveC'&&k>=2&&this.w['moveC#1'])for(let j=0;j<NF;j++)a[j]=this.w['moveC#1'][j]; /* destinos de retirada nuevos: parten de los pesos de «retirarse» */ this.w[key]=a;}return this.w[key];}
 // opts: array de vectores de features; devuelve índice
 select(p,name,opts,rng){
  const sc=opts.map((f,i)=>{const w=this.W(name,opts.length>8?0:i);let s=0;for(let j=0;j<NF;j++)s+=w[j]*(f[j]||0);return s;});
  const mx=Math.max(...sc),e=sc.map(s=>Math.exp((s-mx)/this.T)),Z=e.reduce((a,b)=>a+b,0),pr=e.map(x=>x/Z);
  let r=rng(),c=0;if(this.eps&&!this.train&&rng()<this.eps){r=rng();for(;c<pr.length-1&&r>(c+1)/pr.length;c++);const _c=c;if(this.train)this.rec[p].push({name,opts,pr,c:_c,vpd:0});return _c;}
  for(;c<pr.length-1;c++){r-=pr[c];if(r<=0)break;}
  if(this.train)this.rec[p].push({name,opts,pr,c,vpd:this.cg?this.cg.vp[p]-this.cg.vp[1-p]:0});
  return c;}
 end(p,R,finalDiff){ // R en [-1,1]; retorno de cada decisión = mezcla del resultado final y de los VP ganados desde la decisión
  const cnt={};for(const d of this.rec[p])cnt[d.name]=(cnt[d.name]||0)+1;
  const lr0=0.08;for(const d of this.rec[p]){const Rd=0.4*R+0.6*Math.tanh((finalDiff-d.vpd)/4);const b=this.base[d.name]||0;const adv=Rd-b;this.base[d.name]=b+0.01*(Rd-b);
   const lr=lr0/Math.sqrt(cnt[d.name]);
   const fe=Z();for(let i=0;i<d.opts.length;i++)for(let j=0;j<NF;j++)fe[j]+=d.pr[i]*(d.opts[i][j]||0);
   const w=this.W(d.name,d.opts.length>8?0:d.c);for(let j=0;j<NF;j++)w[j]+=lr*adv*((d.opts[d.c][j]||0)-fe[j]);}
  this.rec[p]=[];}
}
const Z=()=>new Array(NF).fill(0);
const clamp=x=>Math.max(-1,Math.min(1,x));
const cent=(g,u)=>g.centroid(u);
function unitF(g,me,u){ // features de una unidad (propia o enemiga) vista desde el jugador me
 const c=cent(g,u);const own=u.owner===me;const mine=g.live(me),foes=g.live(1-me);
 const near=(own?foes:mine).reduce((m,e)=>Math.min(m,G.unitGap(u,e)),30);
 const onObj=g.objectives.some(o=>u.models.some(m=>G.objGapM(o,m)<=0));
 return [1,clamp(near/24),u.models.length/Math.max(1,u.n0),clamp(u.dmg/Math.max(1,u.hp)),u.kw.includes('HERO')?1:0,u.general?1:0,onObj?1:0,g.inCombat(u)?1:0,clamp(u.models.length/10),g.round/4];}
function ctxF(g,me,extra){const vd=g.vp[me]-g.vp[1-me];return [1,g.round/4,clamp(vd/10),clamp(g.live(me).length/6),clamp(g.live(1-me).length/6),g.isUnderdog&&g.isUnderdog(me)?1:0,extra||0,0,0,0];}
function hash(s){let h=0;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))>>>0;return h;}
function itemF(g,me,it){
 if(it&&it.models)return unitF(g,me,it);
 if(it&&typeof it.x==='number'){const d=Math.hypot(it.x-G.BOARD.W/2,it.y-G.BOARD.H/2)*(30/G.BOARD.W);return [1,clamp(d/20),it.ctrl===me?1:it.ctrl===null?0:-1,clamp(it.x/G.BOARD.W),clamp(it.y/G.BOARD.H),it.stable===false?-1:it.stable?1:0,(g.gh&&((g.gh.plan===5&&it.type===g.gh.coveted)||(g.gh.plan===12&&it===g.gh.primary)))?1:0,0,0,0];}
 if(typeof it==='string'){const f=Z();f[0]=1;f[1+(hash(it)%8)]=1;return f;}
 return Z();}
// ---- agente ----
function makeAgent(brain,base,me){
 const rng=()=>brain.rng();
 const A=Object.create(base||{});
 const sel=(name,opts)=>brain.select(me,name,opts,rng);
 A.decide=(g,name,ctx)=>{const f=ctxF(g,me,ctx&&ctx.unit?1:0);f[10]=/^Command|^Completar/.test(String(name))?(/^Completar/.test(String(name))?1:0):1;const key=String(name).replace(/\d+/g,'');return sel('dec:'+key,[Z(),f])===1;};
 A.choose=(g,name,list,ctx)=>{if(!list.length)return null;const opts=list.map(it=>itemF(g,me,it));const i=sel('cho:'+String(name).slice(0,24),opts);return list[i];};
 A.pickUnits=(g,o,list,n,name)=>{const out=[];let l=g.pickable(list,o).slice();for(let k=0;k<Math.max(1,n)&&l.length;k++){const i=sel('pu:'+String(name||'').slice(0,24),l.map(u=>unitF(g,me,u)));out.push(l[i]);l.splice(i,1);}return out;};
 A.pickCasualty=(g,u,reason)=>{const n=u.models.length;if(n<=1||n>40)return 'auto';const c=g.centroid(u),auto=g.autoCasualty(u);const foes=g.live(1-me);
  const opts=u.models.map((m,i)=>{const t=u.models.slice();t.splice(i,1);const coh=n>2?(G.coherent({models:t,coh:u.coh})?1:0):1;const ne=foes.reduce((a,e)=>e.models.reduce((b,x)=>Math.min(b,G.gap(m,x)),a),30);const onObj=g.objectives.some(o=>G.objGapM(o,m)<=0)?1:0;
   return [1,clamp(G.dist(m,c)/6),clamp(ne/12),onObj,m.role?1:0,coh,reason==='coherencia'?1:0,n/Math.max(1,u.n0),0,0,i===auto?1:0];});
  return sel('cas',opts);};
 // colocación de reliquias / icono: el agente genera candidatos legales y elige uno por autoaprendizaje (features: cercanía a objetivos, profundidad en su territorio, distancia al enemigo, centralidad)
 A.relicPoint=(g,p,name,i,opt)=>{const d=opt&&opt.d;if(!d||i>0||!g.relicSpotOk)return {x:g.rng.next()*g.W,y:g.rng.next()*g.H};
  const cands=[];for(let k=0;k<400&&cands.length<10;k++){const x=1+brain.rng()*(g.W-2),y=1+brain.rng()*(g.H-2);const R={x,y,x0:x-d.w/2,x1:x+d.w/2,y0:y-d.h/2,y1:y+d.h/2};if(g.relicSpotOk(R,{...opt,p}))cands.push(R);}
  if(!cands.length)return {x:g.rng.next()*g.W,y:g.rng.next()*g.H};
  const foes=g.live(1-me);const opts=cands.map(R=>{const od=g.objectives.reduce((m,o)=>Math.min(m,OD(o,R.x,R.y)),30);const ne=foes.reduce((m,e)=>e.models.reduce((b,x)=>Math.min(b,Math.hypot(x.x-R.x,x.y-R.y)),m),40);const own=g.cfg.territory(me)({x:R.x,y:R.y})?1:-1;
   return [1,clamp(od/12),clamp(ne/20),clamp(Math.hypot(R.x-G.BOARD.W/2,R.y-G.BOARD.H/2)*(30/G.BOARD.W)/18),own,clamp(R.x/G.BOARD.W),clamp(R.y/G.BOARD.H),0,0,0,0];});
  const c=cands[sel('relicpos:'+String(name).slice(0,16),opts)];return {x:c.x,y:c.y};};
 A.pickTarget=(g,u,list0,name)=>{const list=u?g.pickable(list0,u.owner):list0;const NF=list.some(e=>!e.models)?unitF(g,me,(g.live(me)[0]||g.live(1-me)[0])).length:0;const i=sel('pt:'+String(name||'').slice(0,24),list.map(e=>e.models?unitF(g,me,e).map((x,j)=>j===1?clamp((u?G.unitGap(u,e):0)/24):x):Array.from({length:NF},(_,j)=>j===1&&u&&e.x!==undefined?clamp(Math.hypot(g.centroid(u).x-e.x,g.centroid(u).y-e.y)/24):0))); /* marcadores sin modelos (Blot Toad): solo cuenta la distancia */ return list[i];};
 const pri=(f,on)=>{f[10]=on?1:0;return f;};
 A.shootTarget=(g,u,ts)=>{const best=ts.slice().sort((a,b)=>a.models.length-b.models.length)[0];const i=sel('shoot',ts.map(e=>pri(unitF(g,me,e).map((x,j)=>j===1?clamp(G.unitGap(u,e)/24):x),e===best)));return ts[i];};
 // Reparto de ataques (Core 16.0): la IA decide por autoaprendizaje si reparte, con qué segundo objetivo y qué fracción de ataques le da
 A.splitTargets=(g,u,mode,t,cand)=>{const opts=[Z()].concat(cand.map(e=>{const f=unitF(g,me,e).map((x,j)=>j===1?clamp(G.unitGap(u,e)/24):x);f[10]=0;return f;}));opts[0][0]=0.001;const i=sel('split1:'+mode,opts);return i===0?[]:[cand[i-1]];};
 A.splitCounts=(g,u,mode,t,i,n,rows)=>rows.map(r=>{if(r.max<=r.min)return r.min;const fr=[0,0.25,0.5,0.75,1];const k=sel('splitfrac:'+mode,fr.map(f=>{const x=Z();x[0]=1;x[1]=f;x[2]=clamp(t.models.length/10);x[3]=clamp(t.hp*t.models.length/30);x[4]=i===0?1:0;x[5]=clamp(r.max/20);return x;}));return Math.round(r.min+(r.max-r.min)*fr[k]);});
 A.fightTarget=(g,u,ts)=>{const best=ts.slice().sort((a,b)=>a.models.length-b.models.length)[0];const i=sel('fight',ts.map(e=>pri(unitF(g,me,e),e===best)));return ts[i];};
 A.pickFighter=(g,list)=>{const i=sel('fighter',list.map(u=>unitF(g,me,u)));return list[i];};
 A.chargeTarget=(g,u,ts)=>{const c=ts.filter(e=>G.unitGap(u,e)<=12);if(!c.length)return null;const near=c.slice().sort((a,b)=>G.unitGap(u,a)-G.unitGap(u,b))[0];const opts=[Z()].concat(c.map(e=>pri(unitF(g,me,e).map((x,j)=>j===1?clamp(G.unitGap(u,e)/12):x),e===near)));const i=sel('charge',opts);return i===0?null:c[i-1];};
 // movimiento: macro-acciones
 A.moveOrder=(g,u)=>{
  const c=cent(g,u),foes=g.live(1-me);const inC=g.inCombat(u);
  const objs=g.objectives;const nearest=(l,f)=>l.slice().sort((a,b)=>Math.hypot(f(a).x-c.x,f(a).y-c.y)-Math.hypot(f(b).x-c.x,f(b).y-c.y))[0];
  const toObj=nearest(objs.filter(o=>o.ctrl!==me).length?objs.filter(o=>o.ctrl!==me):objs,o=>o);
  const mineObj=nearest(objs.filter(o=>o.ctrl===me).length?objs.filter(o=>o.ctrl===me):objs,o=>o);
  const en=foes.length?nearest(foes,e=>cent(g,e)):null;const enc=en?cent(g,en):{x:G.BOARD.W/2,y:G.BOARD.H/2};
  const f=unitF(g,me,u);
  let acts;
  if(inC){const away={x:c.x+(c.x-enc.x)*3,y:c.y+(c.y-enc.y)*3};const cl=(p)=>({x:Math.max(1,Math.min(G.BOARD.W-1,p.x)),y:Math.max(1,Math.min(G.BOARD.H-1,p.y))});acts=[{n:'hold',r:{kind:'none'}},{n:'retreat',r:{kind:'retreat',dest:{x:Math.max(1,Math.min(29,away.x)),y:Math.max(1,Math.min(21,away.y))}}},
   // destinos de retirada alternativos (aprendidos): hacia un objetivo propio y hacia su zona de despliegue
   {n:'retreatObj',r:{kind:'retreat',dest:cl(mineObj)}},{n:'retreatHome',r:{kind:'retreat',dest:cl({x:c.x,y:me===0?1:G.BOARD.H-1})}}];}
  else acts=[{n:'toObj',r:{kind:'normal',dest:toObj}},{n:'toObjRun',r:{kind:'run',dest:toObj}},{n:'toEnemy',r:{kind:'normal',dest:enc}},{n:'toEnemyRun',r:{kind:'run',dest:enc}},{n:'defend',r:{kind:'normal',dest:mineObj}},{n:'hold',r:{kind:'none'}}];
  const nearE=en?G.unitGap(u,en):99;const hp=inC?'hold':(nearE<14?(nearE<18?'toEnemyRun':'toEnemy'):(u.weapons.some(w=>w.k==='ranged')&&Math.hypot(toObj.x-c.x,toObj.y-c.y)<8?'toObj':'toObjRun'));
  const gx=acts.map(a=>{const d=a.r.dest?Math.hypot(a.r.dest.x-c.x,a.r.dest.y-c.y):0;return pri(f.map((x,j)=>j===0?1:j===1?clamp(d/24):x),a.n===hp);});
  const i=sel('move'+(inC?'C':'F'),gx);const r=acts[i].r;
  return r.dest&&r.kind!=='retreat'?{kind:r.kind,dest:{x:r.dest.x+(g.ord(u)%5-2)*0.8,y:r.dest.y+(g.ord(u)%3-1)*0.8}}:r;};
 A.moveDest=(g,u,d)=>{const c=cent(g,u);const objs=g.objectives.filter(o=>o.ctrl!==me);const o=(objs.length?objs:g.objectives)[sel('moveDestObj',(objs.length?objs:g.objectives).map(x=>itemF(g,me,x)))];return o||c;};
 A.retreatDest=(g,u)=>{const c=cent(g,u);const e=g.enemiesInCombat(u)[0];const ec=e?cent(g,e):c;return{x:Math.max(1,Math.min(29,c.x+(c.x-ec.x)*3)),y:Math.max(1,Math.min(21,c.y+(c.y-ec.y)*3))};};
 // despliegue / terreno: zona (columna x fila) elegida por aprendizaje, jitter por intento
 const ZONES=[[5,0.25],[15,0.25],[25,0.25],[5,0.7],[15,0.7],[25,0.7]];
 A.deployPoint=(g,u,i)=>{if(!u.models)return{x:1+g.rng.next()*(g.W-2),y:1+g.rng.next()*(g.H-2)}; /* marcador sin modelos (p. ej. Blot Toad, ejército 51): punto al azar, como sin agente */ if(i>300)return g.zonePoint(me,1+g.rng.next()*(g.W-2),g.depthGrid(me).mx*g.rng.next(),30);if(i===0||u._dz===undefined){const opts=ZONES.map((z,k)=>{const f=unitF(g,me,u);f[1]=z[0]/30;f[2]=z[1];f[3]=u.weapons.some(w=>w.k==='ranged')?1:0;f[4]=u.kw.includes('HERO')?1:0;return f;});u._dz=sel('deploy',opts);}
  const z=ZONES[u._dz];const jitter=Math.min(1+i*0.05,8);return g.zonePoint(me,z[0]*g.W/30,g.depthGrid(me).mx*(1-z[1]),jitter*g.W/30);};
 A.terrainPoint=(g,p,kind,i)=>{if(i===0)A._tz=sel('terrain'+kind,ZONES.map(z=>[1,z[0]/30,z[1],0,0,0,0,0,0,0]));const z=ZONES[A._tz||0];const j=Math.min(1+i*0.01,10);return g.zonePoint(p,z[0]*g.W/30,Math.max(3.5,8-9*z[1])*g.W/30,j*g.W/30);};
 // perfil de arma (Core 16.0: «elige uno de los perfiles del grupo»): decisión aprendida; prior = el primero (comportamiento anterior)
 A.chooseProfile=(g,att,opts,tgt)=>{const f0=tgt&&tgt.models?unitF(g,me,tgt):Z();const fs_=opts.map((n,i)=>{const f=f0.slice();f[0]=1;f[10]=i===0?1:0;return f;});return opts[sel('profile',fs_)];};
 // dados de Destino (u otras reservas): usar los n más altos o no usar ninguno; prior = usarlos solo si todos son ≥4 (comportamiento anterior)
 A.useDestiny=(g,kind,n,D)=>{const s_=D.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]).slice(0,n);const vals=s_.map(x=>x[0]);const f=ctxF(g,me,0);f[0]=1;f[1]=vals.reduce((a,b)=>a+b,0)/Math.max(1,vals.length)/6;f[2]=Math.min(...vals)/6;f[3]=n/3;f[4]=D.length/9;f[10]=vals.every(v=>v>=4)?1:0;const no=Z();no[0]=1;no[10]=f[10]?0:1;return sel('destiny:'+String(kind).slice(0,12),[no,f])===1?s_.map(x=>x[1]):null;};
 // punto elegido entre los mejores candidatos (colocación libre de marcadores); cands[0] = mejor según la heurística anterior
 A.pickPoint=(g,cands,name)=>{const opts=cands.map((R,i)=>{const od=g.objectives.reduce((m,o)=>Math.min(m,OD(o,R.x,R.y)),30);const ne=g.live(1-me).reduce((m,e)=>e.models.reduce((b,x)=>Math.min(b,Math.hypot(x.x-R.x,x.y-R.y)),m),40);return [1,clamp(od/12),clamp(ne/20),clamp(R.x/G.BOARD.W),clamp(R.y/G.BOARD.H),0,0,0,0,0,i===0?1:0];});return sel('point:'+String(name).slice(0,16),opts);};
 A.goFirst=(g)=>sel('goFirst',[Z(),(()=>{const f=ctxF(g,me,0);f[10]=1;return f;})()])===1;
 A.discardCards=(g,p,hand)=>hand.filter(c=>sel('discard:'+c,[Z(),ctxF(g,me,0)])===1);
 return A;}
function loadBrain(level,gh){let nm=(LEVELS[level].src||level);if(gh&&fs.existsSync(path.join(__dirname,'..','ai_weights_gh_'+nm+'.json')))nm='gh_'+nm;const f=path.join(__dirname,'..','ai_weights_'+nm+'.json');let w={},base={};try{const j=JSON.parse(fs.readFileSync(f));w=j.w;base=j.base||{};}catch(e){}const b=new Brain(w);b.base=base;b.T=LEVELS[level].T;b.eps=LEVELS[level].eps||0;return b;}
function saveBrain(level,b){fs.writeFileSync(path.join(__dirname,'..','ai_weights_'+level+'.json'),JSON.stringify({level,w:b.w,base:b.base,trainedGames:(b.trained||0)}));}
module.exports={Brain,makeAgent,LEVELS,loadBrain,saveBrain};
