'use strict';
// CALL FOR REINFORCEMENTS (Spearhead 7.0 / Core 24.2): "Once Per Turn, Your Movement Phase. Elegir unidad amiga REINFORCEMENTS destruida; colocar una unidad de reemplazo idéntica wholly en territorio propio, wholly a ≤6" del borde del campo y no en combate. Cada una solo puede reemplazarse una vez; los reemplazos no se reemplazan."
const {Game,makeUnit}=require('./game.js');const G=require('./geom.js');const P=Game.prototype;
const edgeFar=(m,W,H)=>{let mx=0;const N=16,b=G.isOval(m)?null:m.r;for(let k=0;k<N;k++){const a=2*Math.PI*k/N;const p=G.sup(m,Math.cos(a),Math.sin(a));mx=Math.max(mx,Math.min(p[0],p[1],W-p[0],H-p[1]));}return mx;}; // punto de la peana más alejado del borde del campo (wholly within 6" ⇒ ≤6)
P.reinfCandidates=function(p){return this.units.filter(u=>u.owner===p&&u.destroyed&&u.reinf&&!u.replaced&&!u.replacement);};
P.reinfSpot=function(p,u,n,ag){
 const alt=this.reinfAlt&&this.reinfAlt[p];const f=this.live(1-p);
 for(let i=0;i<4000;i++){
  const pt=ag.deployPoint?ag.deployPoint(this,u,i):{x:this.rng.next()*this.W,y:this.rng.next()*this.H};
  const ms=G.formation(n,u.shape||u.r,pt.x,pt.y),t={models:ms};
  if(!ms.every(m=>this.inBoard([m])))continue;
  if(f.some(e=>G.withinC(t,e)))continue; // no en combate (combat range estricto <3")
  if(this.overlapAny(u,ms)||this.unstableHit(ms))continue;
  if(alt){const c=alt.from();if(!c||!ms.every(m=>c.models.some(mm=>G.gap(m,mm)<=alt.r)))continue;}
  else{/* GH: «wholly within friendly territory» = ninguna parte de la peana fuera de las casillas propias (también respecto de las neutrales) */const dt=this.cfg.distTo(1-p);if(!ms.every(m=>this.cfg.territory(p)({x:m.x,y:m.y})&&(this.cfg.distOut?this.cfg.distOut(p)(m)>=Math.max(...G.ext(m))-1e-9:dt({x:m.x,y:m.y})>=Math.max(...G.ext(m))-1e-9)))continue;if(!ms.every(m=>edgeFar(m,this.W,this.H)<=6+1e-9))continue;} // wholly en territorio propio y wholly a ≤6" del borde (Spearhead 7.0)
  return ms;}
 return null;};
// Core 24.2: la unidad de reemplazo es NUEVA con la misma warscroll: recibe lo que warscroll, regimiento, rasgos y mejoras dan a las unidades al inicio de la batalla,
// y nada de lo ganado durante ella. Se re-ejecuta el instalador del ejército con la selección de unidades limitada a la nueva (sin volver a registrar eventos ni habilidades).
P.replayInstall=function(nu,old){
 const g=this;const inst=g._installs&&g._installs[nu.owner];
 if(old&&old._w0)nu.weapons=old._w0.map(w=>({...w}));
 if(!inst)return;
 const st={models:nu.models,reserve:nu.reserve,destroyed:nu.destroyed};let active=true;const dA=[[],[]],dU={};
 const prox=new Proxy(g,{
  get(t,k){
   if(active){
    if(k==='_replay')return true;if(k==='units')return [nu];if(k==='live')return p=>(p===nu.owner&&!nu.destroyed&&!nu.reserve)?[nu]:[];
    if(k==='on'||k==='off')return ()=>{};if(k==='abilities')return dA;if(k==='unitAbilities')return dU;if(k==='agents')return [{},{}];if(k==='humanSeats')return [];}
   const v=t[k];return typeof v==='function'?v.bind(k==='on'?t:prox):v;},
  set(t,k,v){if(active&&(k==='abilities'||k==='unitAbilities'))return true;t[k]=v;return true;}});
 const co=g._curOwner;g._curOwner=nu.owner;
 try{inst(prox,nu.owner);}catch(e){if(e&&e.d&&e.message==='need')throw e;g.say('  (aviso) repetición de instalación del reemplazo: '+e.message);}
 active=false;g._curOwner=co;
 nu.models=st.models;nu.reserve=st.reserve;nu.destroyed=st.destroyed;};
P.initReinforce=function(){
 this.abilities=this.abilities||[[],[]];
 for(const p of [0,1])this.abilities[p].push({name:'Call for Reinforcements',phase:'movement',who:'own',oncePerTurn:true,can:()=>this.reinfCandidates(p).length>0,run:(ag)=>{
  const l=this.reinfCandidates(p);const old=ag.pickUnits?ag.pickUnits(this,p,l,1,'Call for Reinforcements')[0]:l[0];
  let n=old.n0;if(old.flags&&old.flags.talesOfHorror)n=Math.ceil(n/2);
  const ms=this.reinfSpot(p,old,n,ag);if(!ms)return;
  const nu=makeUnit(old.def,p,{replacement:true});nu.general=false;nu.models=ms;nu.n0=ms.length;/* FAQ abril 2026 (24.2): una unidad de reemplazo es una unidad nueva con tamaño nuevo (no se puede devolver modelos hasta el tamaño de la original) */nu.placedTurn=this.round*10+this.turn;this.units.push(nu);old.replaced=true;nu.isReplacement=true;
  this.replayInstall(nu,old);
  this.say(`  J${p+1} pide refuerzos: ${old.name} (${n} modelos)`);this.emit('reinforced',{player:p,old,unit:nu});}});
};
