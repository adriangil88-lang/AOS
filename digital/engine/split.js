'use strict';
// Reparto de ataques entre objetivos. Core 16.0 PICKING TARGETS: «If a model has more than one attack, you can split the attacks between
// eligible targets as you wish»; combate: el objetivo debe estar en el combat range DEL MODELO atacante; disparo: dentro del Range del arma
// de ese modelo. 17.0: «resolve all the attacks made against one unit before moving on to the next, in an order of your choosing».
const {Game}=require('./game.js');const G=require('./geom.js');const P=Game.prototype;
P.reach=function(att,m,w,t,mode){
 if(att.id&&this.units.includes(att)&&!this._modelSeesC(att,m,t,mode))return false; // visibilidad por modelo (Core 6.0 / FAQ 16.0)
 if(mode==='ranged'){const r2=(parseInt(w.rng)||0)+this.fx(att,'range',{w}).sum;if(this.guardFar(t)&&!t.models.some(x=>Math.max(0,G.dist(m,x)-m.r-x.r)<=12+1e-9))return false;return t.models.some(x=>Math.max(0,G.dist(m,x)-m.r-x.r)<=r2);}
 return t.models.some(x=>Math.max(0,G.dist(m,x)-m.r-x.r)<3-1e-6);};
// plan: perfil de armas elegido una vez + Ataques generados una vez por modelo y arma (se generan al declarar la habilidad)
P.prepPlan=function(att,mode,tgts){
 const ws=this.profileWeapons(att,mode,tgts[0]);const entries=[];
 for(const w of ws){if(w.damagedOnly&&!att.dmg)continue;
  for(const m of att.models){const R=[];tgts.forEach((t,i)=>{if(this.reach(att,m,w,t,mode))R.push(i);});if(!R.length)continue;
   let A=this.rng.expr(w.a);const fa=this.fx(att,'atk',{att,tgt:tgts[0],mode,w});
   A=fa.set!==null?(typeof fa.set==='string'?this.rng.expr(fa.set):fa.set)+fa.sum:Math.max(1,A+fa.sum);
   entries.push({w,m,R,left:A,take:0});}}
 return {ws,entries};};
P.attackSplit=function(att,tgts,mode){
 const plan=this.prepPlan(att,mode,tgts);const ag=this.agents[att.owner];let dealt=0,slain=0;
 for(let i=0;i<tgts.length;i++){
  const t=tgts[i];if(t.destroyed||t.reserve)continue;
  const rows=[];
  for(const w of plan.ws){const es=plan.entries.filter(e=>e.w===w&&e.left>0&&e.R.includes(i));if(!es.length)continue;
   const cap=es.reduce((a,e)=>a+e.left,0);
   // los ataques que solo pueden ir a este objetivo (ya no alcanzan a ninguno posterior) son obligatorios
   const min=es.filter(e=>e.R.filter(j=>j>=i).length===1).reduce((a,e)=>a+e.left,0);
   rows.push({w,es,cap,min});}
  if(!rows.length)continue;
  const counts=ag.splitCounts?ag.splitCounts(this,att,mode,t,i,tgts.length,rows.map(r=>({w:r.w,min:r.min,max:r.cap}))):null;
  rows.forEach((r,k)=>{let n=counts&&Number.isInteger(counts[k])?counts[k]:(i===0?r.cap:r.min);n=Math.max(r.min,Math.min(r.cap,n));
   const order=r.es.slice().sort((a,b)=>a.R.filter(j=>j>i).length-b.R.filter(j=>j>i).length);
   for(const e of order){if(n<=0)break;const x=Math.min(e.left,n);e.take+=x;e.left-=x;n-=x;}});
  if(plan.entries.some(e=>e.take>0)){const pool=this.attack(att,t,mode,{plan});const r=this.applyDamage(t,pool,att);dealt+=r.dealt;slain+=r.slain;}
  plan.entries.forEach(e=>{e.take=0;});
 }
 const lost=plan.entries.reduce((a,e)=>a+e.left,0);if(lost>0&&this.stats)this.stats.splitLost=(this.stats.splitLost||0)+lost;
 return {dealt,slain};};
P.resolveAttacks=function(att,t,elig,mode,forced){
 const ag=this.agents[att.owner];
 const curved=mode==='ranged'&&att.general&&this.curvedShots&&this.curvedShots[att.owner]&&this.leeward&&this.leeward[att.owner];
 let tgts=[t];
 if(!forced&&!curved&&ag.splitTargets&&(att.models.length>1||att.weapons.some(w=>w.k===mode&&String(w.a)!=='1'))){
  const cand=(elig||[]).filter(e=>e!==t&&!e.destroyed&&!e.reserve&&att.weapons.some(w=>w.k===mode&&att.models.some(m=>this.reach(att,m,w,e,mode))));
  if(cand.length){const extra=ag.splitTargets(this,att,mode,t,cand);
   if(extra&&extra.length)tgts=[t].concat(extra.filter((e,k,a)=>cand.includes(e)&&a.indexOf(e)===k));}}
 if(tgts.length===1){const pool=this.attack(att,t,mode);return this.applyDamage(t,pool,att);}
 return this.attackSplit(att,tgts,mode);};
