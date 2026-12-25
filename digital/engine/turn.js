'use strict';const OD=require('./geom.js').objDist;
const {Game,makeUnit}=require('./game.js');require('./events.js');require('./abilities.js');require('./dispatch.js');require('./cards.js');require('./commands.js');require('./cp.js');require('./twists.js');require('./relics.js');require('./prebattle.js');require('./gh.js');require('./reinforce.js');require('./split.js');require('./terrain.js');require('./paths.js');const G=require('./geom.js');
const OBJ_R=2; // Spearhead 6.0/6.1: el objetivo es todo el círculo impreso (radio 2"); un modelo sobre él (total o parcialmente) lo disputa
const P=Game.prototype;
const tk=(g)=>g.round*10+g.turn;
// ---------- movimiento ----------
P.maxMove=function(u){let m=u.mv;if(typeof m==='object')m=this.rng.d6()+m.add;m+=this.fx(u,'move',{}).sum;return u.mv===0?0:Math.max(1,m);}; // Core 27.0: una característica no baja de 1
P._chargeDice=function(u,target,n){ // fx chargeLow: «change the highest D6 to match the lowest D6»
 if(!this.fx(u,'chargeLow',{target}).has)return this.roll(u.owner,'charge',n);
 const had=this._rec;if(!had)this._rec=[];const k=this._rec.length;let r=this.roll(u.owner,'charge',n);const rc=this._rec[k];
 if(rc&&rc.vals&&rc.vals.length>=2){const v=rc.vals.slice();const i=v.indexOf(Math.max(...v));v[i]=Math.min(...v);r=v.reduce((a,b)=>a+b,0);rc.vals=v;rc.v=r;}
 if(!had)this._rec=null;return r;};
P.overlapAny=function(u,models){if(this.markers)for(const m of models)for(const k of this.markers)if(G.overlap(m,k))return true; // marcadores (Blot Toad): no se puede acabar un movimiento sobre ellos
 for(const m of models)for(const o of this.units){if(o===u||o.destroyed||o.reserve)continue;for(const b of o.models)if(G.overlap(m,b))return true;}return false;};
P.inBoard=function(models){return models.every(m=>{const e=G.ext(m);return m.x-e[0]>=-1e-6&&m.y-e[1]>=-1e-6&&m.x+e[0]<=this.W+1e-6&&m.y+e[1]<=this.H+1e-6;});};
// traslada rígidamente la unidad hacia dest hasta maxD; devuelve distancia realmente movida (0 si imposible)
P.retreatDest=function(u,dest,max){const c=this.centroid(u),keep=u.models;const base=Math.atan2(dest.y-c.y,dest.x-c.x);const L=Math.hypot(dest.x-c.x,dest.y-c.y);
 const cand=[dest];for(let k=1;k<=8;k++)for(const sg of [1,-1]){const a=base+sg*k*Math.PI/8;cand.push({x:c.x+Math.cos(a)*Math.max(L,Math.min(max,6)),y:c.y+Math.sin(a)*Math.max(L,Math.min(max,6))});}
 const foes=this.live(1-u.owner);for(const q of cand){const d=this.translate(u,q,max,'retreat');const ok=d>0&&!foes.some(e=>G.withinC(u,e));u.models=keep;if(ok)return q;}return null;};
// la unidad con peanas ovaladas primero intenta acabar «mirando» hacia donde se mueve (como en la mesa); si así no cabe, conserva su orientación
P._translate0=function(u,dest,maxD,rule){if(u.models.some(G.isOval)){const r=this._translate(u,dest,maxD,rule,true);if(r>0)return r;return this._translate(u,dest,maxD,rule,false);}return this._translate(u,dest,maxD,rule,true);};
// Core 15.0: cada modelo elige su propio trayecto (puede rodear modelos y terreno) mientras ninguna parte de su peana recorra más que el máximo. El desplazamiento rígido de la unidad es un caso particular;
// si choca antes de alcanzar el destino, se prueban trayectos rectos alternativos (rodeos) con el mismo recorrido máximo y se elige el que acaba más cerca del destino pedido.
P.translate=function(u,dest,maxD,rule){this._ann(`${u.name} (J${u.owner+1}) se mueve hasta ${maxD}"`);
 const c0=this.centroid(u),L=Math.hypot(dest.x-c0.x,dest.y-c0.y);const want=Math.min(maxD,L);
 const orig=u.models.map(m=>({...m}));const r0=this._translate0(u,dest,maxD,rule);
 if(r0>=want-1||L<1e-6||this._noDetour)return r0;
 const fin0=u.models.map(m=>({...m})),ps0=u._paths,sc=(ms)=>{const c={x:ms.reduce((a,m)=>a+m.x,0)/ms.length,y:ms.reduce((a,m)=>a+m.y,0)/ms.length};return Math.hypot(dest.x-c.x,dest.y-c.y);};
 let best={r:r0,ms:fin0,ps:ps0,sc:r0>0?sc(fin0):1e9};const ang=Math.atan2(dest.y-c0.y,dest.x-c0.x);
 for(const da of [0.5,-0.5,1.0,-1.0]){u.models=orig.map(m=>({...m}));const d2={x:c0.x+L*Math.cos(ang+da),y:c0.y+L*Math.sin(ang+da)};const r=this._translate0(u,d2,maxD,rule);if(r<=0)continue;const s2=sc(u.models);if(s2<best.sc-1e-6||(r0<=0&&best.r<=0)){best={r,ms:u.models.map(m=>({...m})),ps:u._paths,sc:s2};}}
 if(best.r>0&&best.r!==r0||best.ms!==fin0){u.models=best.ms;}else u.models=best.r>0?best.ms:orig;u._paths=best.r>0?best.ps:null;
 return best.r;};
P._translate=function(u,dest,maxD,rule,face){
 const c=this.centroid(u);let dx=dest.x-c.x,dy=dest.y-c.y;const L=Math.hypot(dx,dy);if(L<1e-6||maxD<=0)return 0;const FA=Math.atan2(dx,dy),TH=m=>face?FA:undefined;const ovU=u.models.some(G.isOval),selfOK=nm=>{for(let i=0;i<nm.length;i++)for(let j=i+1;j<nm.length;j++)if(G.overlap(nm[i],nm[j]))return false;return G.coherent({models:nm,coh:u.coh});}; // girar las peanas ovaladas sobre su sitio cambia su huella: solo vale si la unidad sigue coherente y sin solapes
 let exSet=null;if(rule==='noCombatExcept'){exSet=u._ptEx||[];rule='noCombat';} // Power Through: se puede atravesar y acabar en el combat range de las unidades que estaban en combate con ella al empezar, pero no en el de otras
 const fly=u.kw.includes('FLY')||this.fx(u,'flyMove',{}).has;const enemies=this.live(1-u.owner).filter(e=>!exSet||!exSet.includes(e));
 // Core 14.0/Spearhead p59: Normal Move/Run «cannot move into combat during any part of that move» → no vale ninguna posición a lo largo del trayecto que esté en combate
 let dEnter=1e9;if(rule==='noCombat'&&enemies.length&&!fly){ // FAQ 15.4 / Core 29.0: FLY cruza combat ranges enemigos aunque Normal Move diga que no puede entrar en combate (sí sigue sin poder acabar en combate)
 for(let s=0.25;s<=Math.min(maxD,L)+1e-9;s+=0.25){const pm={models:u.models.map(m=>G.mv(m,m.x+dx/L*s,m.y+dy/L*s,TH(m))),name:u.name,id:u.id,kw:u.kw,fx:u.fx,owner:u.owner};if(enemies.some(e=>G.withinC(pm,e)&&this.visible(pm,e,true)&&this.visible(e,pm,true))){dEnter=s;break;}}}
 for(let d=Math.min(maxD,L);d>0.05;d-=0.25){
  const nm=u.models.map(m=>G.mv(m,m.x+dx/L*d,m.y+dy/L*d,TH(m)));
  {const te=u.fx.find(f=>f.k==='moveTowardEdge'&&(!f.cond||f.cond({},this)));if(te){const de=(p,e)=>e==='top'?p.y:e==='bottom'?this.H-p.y:e==='left'?p.x:this.W-p.x;const c1={x:c.x+dx/L*d,y:c.y+dy/L*d};if(de(c1,te.edge)>=de(c,te.edge))continue;}}
  if(!this.inBoard(nm))continue;if(face&&ovU&&!selfOK(nm))continue;if(this.overlapAny(u,nm))continue;if(this.unstableHit&&this.unstableHit(nm))continue; // UNSTABLE: no se puede acabar un movimiento sobre el terreno inestable
  let pcT=null;if(!u.kw.includes('FLY')){pcT=this.movePaths(u,dx/L*d,dy/L*d,TH,maxD);if(!pcT)continue;} // Core 15.0: no se atraviesa ningún modelo (propio o enemigo): cada modelo rodea por su camino más corto, recorrido ≤ máximo
  if(!(pcT&&pcT.detour)&&d>=dEnter-1e-9)continue; // trayecto recto: no entrar en combate en ninguna parte del movimiento
  if(pcT&&pcT.detour&&rule==='noCombat'&&!fly&&enemies.length){let hitC=false;const Lm=pcT.maxLen;for(let s=0.25;s<=Lm+1e-9&&!hitC;s+=0.25){const pm={models:u.models.map((m,i)=>{const q=this.pathPos(pcT.paths[i],Math.min(s,pcT.paths[i].len));return G.mv(m,q[0],q[1],TH(m));}),name:u.name,id:u.id,kw:u.kw,fx:u.fx,owner:u.owner};if(enemies.some(e=>G.withinC(pm,e)&&this.visible(pm,e,true)&&this.visible(e,pm,true)))hitC=true;}if(hitC)continue;}
  if(this.moveCost(u,dx/L*d,dy/L*d)+(pcT&&pcT.detour?Math.max(0,pcT.maxLen-d):0)>maxD+1e-9&&!fly)continue; // Core 15.2: subir/bajar terreno >1" cuenta la distancia vertical dentro del movimiento
  const tmp={models:nm,name:u.name,id:u.id,kw:u.kw,fx:u.fx,owner:u.owner};
  if((rule==='noCombat'||rule==='noCombatEnd')&&enemies.some(e=>G.withinC(tmp,e)&&this.visible(tmp,e,true)))continue;     // no acabar en combate ('noCombat' además no puede entrar en combate en ningún punto del trayecto: ver dEnter)
  if(rule==='retreat'&&enemies.some(e=>G.withinC(tmp,e)))continue;                                  // Retreat: no acabar en combat range
  if(rule==='mustCombat'&&!enemies.some(e=>G.withinC(tmp,e)&&this.visible(tmp,e,true)&&this.visible(e,tmp,true)))continue;
  if(rule==='charge'&&!enemies.some(e=>G.unitGap(tmp,e)<=0.5+1e-6))continue;                         // Charge: acabar a ≤½"
  u.models=nm;u._mvT=this._tick;u._paths=pcT?pcT.paths:null;return d;}
 return 0;};
// Core 15.0: los modelos no pueden moverse a través de otros modelos. Devuelve true si el desplazamiento (ex,ey) de algún modelo de u choca con un modelo de otra unidad (propia o enemiga);
// excepción de habilidades que permiten atravesar enemigos (flyMove con blockers: p. ej. Riders of Ruin).
P.pathBlocked=function(u,ex,ey,TH){
 const bl=new Set(),fr=new Set();
 for(const o of this.units){if(o===u||o.destroyed||o.reserve)continue;for(const b of o.models)for(const m of u.models){const t=Math.max(0,Math.min(1,((b.x-m.x)*ex+(b.y-m.y)*ey)/(ex*ex+ey*ey||1)));if(Math.hypot(b.x-(m.x+ex*t),b.y-(m.y+ey*t))>Math.max(...G.ext(m))+Math.max(...G.ext(b))+0.05)continue;if(G.overlap(G.mv(m,m.x+ex*t,m.y+ey*t,TH(m)),b)){(o.owner===u.owner?fr:bl).add(o);}}}
 // los modelos propios se esquivan individualmente (el desplazamiento rígido de la unidad es una simplificación): solo bloquean los enemigos
 return bl.size>0&&!this.fx(u,'flyMove',{blockers:[...bl]}).has;};
// unidades ENEMIGAS cuyos modelos corta la trayectoria recta rígida (para la excepción flyMove con blockers: p. ej. Riders of Ruin)
P.enemyCross=function(u,ex,ey,TH){const bl=new Set();for(const o of this.units){if(o===u||o.destroyed||o.reserve||o.owner===u.owner)continue;for(const b of o.models)for(const m of u.models){const t=Math.max(0,Math.min(1,((b.x-m.x)*ex+(b.y-m.y)*ey)/(ex*ex+ey*ey||1)));if(Math.hypot(b.x-(m.x+ex*t),b.y-(m.y+ey*t))>Math.max(...G.ext(m))+Math.max(...G.ext(b))+0.05)continue;if(G.overlap(G.mv(m,m.x+ex*t,m.y+ey*t,TH(m)),b))bl.add(o);}}return bl;};
// Core 15.0: cada modelo rodea por el camino más corto los modelos de otras unidades (propias y enemigas); devuelve el resultado de pathCheck o null si no se puede
P.movePaths=function(u,ex,ey,TH,limit){const bl=this.enemyCross(u,ex,ey,TH);const skip=bl.size&&this.fx(u,'flyMove',{blockers:[...bl]}).has?bl:null;const pc=this.pathCheck(u,ex,ey,limit,{skip,TH});return pc.ok?pc:null;};
P.ctlOf=function(u){const x=this.fx(u,'ctl',{}).sum;let v=u.ctl+(this.fx(u,'ignoreNegCtl',{}).has?Math.max(0,x):x);const cm=this.fx(u,'ctlMax',{});if(cm.set!==null&&cm.set!==undefined)v=Math.min(v,cm.set);return u.ctl>0?Math.max(1,v):Math.max(0,v);};
P.doMove=function(u,kind,dest){
 if(this.fx(u,'noAbilities',{}).has)return; // «cannot use abilities» (Scroll of Petrification): tampoco Move
 if(u.placedTurn===tk(this)&&kind!=='none')return false;
 const inC=this.inCombat(u);
 if((kind==='normal'||kind==='run')&&inC)return false;if(kind==='retreat'&&!inC)return false;
 const bm={unit:u,kind};this.emit('beforeMove',bm);if(bm.cancel)return false;
 let max=this.maxMove(u);
 if(kind==='run'){let r;if(u._atd){u._atd=false;r=6;}else{let r0=this.roll(u.owner,'run');let repR=this._rep;if(!repR&&r0<4&&this.rerollHook('run',u,r0)){r0=this.roll(u.owner,'run');repR=this._rep;}if(!repR&&r0<4&&this.fx(u,'runFloor',{}).has)r0=4;r=Math.max(1,r0+(repR?0:this.fx(u,'run',{}).sum));}max+=r;u.ranTurn=tk(this);if(!this.fx(u,'runThenShoot',{}).has)u.noShootT=tk(this);if(!this.fx(u,'runThenCharge',{}).has){if(u.noChargeT!==tk(this))u.noChargeBy='run';u.noChargeT=tk(this);}}
 if(kind==='retreat'){const nd=this.retreatDest(u,dest,max);if(!nd)return false;dest=nd;} // Retreat (Core 14.0): no puede terminar en combat range enemigo; si no hay destino legal, la habilidad no puede usarse (ni sufre mortales)
 if(kind==='retreat'){if(!this.fx(u,'noRetreatMortal',{}).has)this.mortal(u,Math.max(0,this.rng.d3()+this.fx(u,'retreatMortalMod',{}).sum),u);if(!this.fx(u,'retreatThenCharge',{}).has)u.noChargeT=tk(this);if(!this.fx(u,'retreatThenShoot',{}).has)u.noShootT=tk(this);}
 if(u.destroyed)return false;
 const rule=kind==='retreat'?'retreat':'noCombat';
 const from=u.models.map(m=>G.mv(m,m.x,m.y));const d=this.translate(u,dest,max,rule);u.movedTurn=tk(this);this.emit('moved',{unit:u,from,kind});this.say(`  ${u.name} J${u.owner+1} ${kind} ${d.toFixed(1)}"`);return d>0;};
P.chargeLocked=function(u){return u.noChargeT===tk(this)&&!(u.noChargeBy==='run'&&this.fx(u,'roadCharge',{}).has);};
P.doCharge=function(u,target){
 if(this.inCombat(u)||this.chargeLocked(u)||this.fx(u,'noCharge',{}).has)return false;
 {const bc={unit:u,kind:'charge'};this.emit('beforeMove',bc);if(bc.cancel)return false;}
 const _fc=this.centroid(u);
 const _hv=this.human(u.owner)||this.human(target.owner);let _b0=null;if(_hv){for(const a of u.models)for(const b of target.models){const g=G.gap(a,b);if(_b0===null||g<_b0)_b0=g;}}
 const xd=this.fx(u,'chargeDice',{target}).sum;const nd=Math.max(1,2+(xd>0?Math.min(1,xd):xd));let raw;if(_hv){this._rec=[];this.note('table2',{title:`${u.name} carga a ${target.name}`,rows:[['Dados de carga',nd+'D6'+(this.fx(u,'chargeKeep',{target}).has?' (se descarta el menor)':'')],['Distancia al objetivo',_b0.toFixed(1)+'"'],['Necesitas sacar al menos',Math.max(0,_b0-0.5).toFixed(1)]]},[u.owner,target.owner]);}if(this.fx(u,'chargeKeep',{target}).has){const d=[this.rng.d6(),this.rng.d6(),this.rng.d6()].sort((a,b)=>a-b);raw=this.fx(u,'chargeLow',{target}).has?2*d[1]:d[1]+d[2];}else raw=this._chargeDice(u,target,nd);const repC=this._rep===true;let r=Math.max(1,raw+(repC?0:this.fx(u,'charge',{}).sum));if(xd>0)u._mustQuarry=target;if(_hv&&this._rec){const rec=this._rec;this._rec=null;this.note('dice',{rec,att:u.name,tgt:target.name,w:'Carga'},[u.owner,target.owner]);}this.emit('chargeRoll',{unit:u,raw,target});
 // par de modelos más cercano (unidad cargadora / objetivo)
 let best=null;for(const a of u.models)for(const b of target.models){const g=G.gap(a,b);if(!best||g<best.g)best={a,b,g};}
 const need=best.g-0.5; // Core 14.3: debe acabar a ≤½" de una unidad enemiga visible → basta con recorrer (distancia - ½")
 if(need>r+1e-9&&!repC&&this.fx(u,'rerollCharge',{}).has){raw=this._chargeDice(u,target,2);r=Math.max(1,raw+this.fx(u,'charge',{}).sum);u.fx=u.fx.filter(f=>!(f.k==='rerollCharge'&&f.once));this.emit('chargeRoll',{unit:u,raw,target,reroll:true});}
 if(need>r+1e-9){this.say(`  ${u.name} J${u.owner+1} falla la carga a ${target.name} (tirada ${r}, necesita ${need.toFixed(1)})`);return false;}
 const L=Math.hypot(best.b.x-best.a.x,best.b.y-best.a.y);const dx=(best.b.x-best.a.x)/L,dy=(best.b.y-best.a.y)/L;
 let moved=false;
 for(const fm of (u.models.some(G.isOval)?[true,false]:[true])){if(moved)break;
 for(let d=Math.max(0,need);d>=0;d-=0.1){
  const nm=u.models.map(m=>G.mv(m,m.x+dx*d,m.y+dy*d,fm?Math.atan2(dx,dy):undefined));
  if(!this.inBoard(nm)||this.overlapAny(u,nm)||this.unstableHit(nm))continue;if(fm&&u.models.some(G.isOval)&&!(()=>{for(let i=0;i<nm.length;i++)for(let j=i+1;j<nm.length;j++)if(G.overlap(nm[i],nm[j]))return false;return G.coherent({models:nm,coh:u.coh});})())continue;
  let pcC=null;if(!u.kw.includes('FLY')&&!target.pseudo){pcC=this.movePaths(u,dx*d,dy*d,m=>fm?Math.atan2(dx,dy):undefined,r);if(!pcC)continue;} // la carga tampoco atraviesa modelos sin FLY (rodeo por el camino más corto ≤ tirada de carga)
  if(!u.kw.includes('FLY')&&this.moveCost(u,dx*d,dy*d)+(pcC&&pcC.detour?Math.max(0,pcC.maxLen-d):0)>r+1e-9)continue; // la distancia vertical también cuenta en la carga (Core 15.2)
  const tmp={models:nm};if(!(target.pseudo?[target]:this.live(1-u.owner)).some(e=>G.unitGap(tmp,e)<=0.5+1e-6))continue;if(raw<5&&this.live(1-u.owner).some(e=>this.fx(e,'noChargeEndNear',{}).has&&G.unitGap(tmp,e)<=0.5+1e-6))continue;
  u.models=nm;u._mvT=this._tick;u._paths=pcC?pcC.paths:null;moved=true;break;}}
 if(moved){u.chargedTurn=tk(this);this.emit('charged',{unit:u,from:_fc,target});this.say(`  ${u.name} J${u.owner+1} CARGA a ${target.name} (tirada ${r})`);return true;}
 this.say(`  ${u.name} J${u.owner+1} falla la carga: sitio bloqueado`);return false;};
P.pileIn=function(u){
 // Core 15.3 Pile-in (unidad en combate): se elige una unidad enemiga con la que está en combate como objetivo; cada modelo puede moverse hasta 3" (puede atravesar combat ranges enemigos), pero debe acabar
 // no más lejos de la unidad objetivo; al final la unidad debe seguir en combate con TODAS las unidades con las que lo estaba al empezar, ser coherente y no solapar. (Sin combate: 3" en cualquier dirección: el motor no lo usa.)
 let en=this.enemiesInCombat(u);const free=!en.length; // sin combate (p. ej. cargó pero no ve al enemigo): cada modelo 3" en cualquier dirección y puede acabar en combat range enemigo (Core 15.3)
 if(free){const near=this.live(1-u.owner).sort((a,b)=>G.unitGap(u,a)-G.unitGap(u,b))[0];if(!near||G.unitGap(u,near)>6.5)return;en=[near];}
 const t=en.slice().sort((a,b)=>G.unitGap(u,a)-G.unitGap(u,b))[0];
 const dTo=m=>{let d=1e9;for(const b of t.models)d=Math.min(d,G.gap(m,b));return d;};
 const nearest=m=>{let bb=null,bd=1e9;for(const b of t.models){const d=G.gap(m,b);if(d<bd){bd=d;bb=b;}}return bb;};
 const fly=u.kw.includes('FLY')||this.fx(u,'flyMove',{}).has;
 const order=u.models.map((m,i)=>i).sort((i,j)=>dTo(u.models[i])-dTo(u.models[j]));
 const PX=this.fx(u,'pileExtra',{}).sum; // distancia extra de pile-in (p. ej. Twisted Grace)
 for(const sc of [1,0.75,0.5,0.25]){
  const nm=u.models.map(m=>G.mv(m,m.x,m.y));let ok=true;const pps=u.models.map(()=>null);
  for(const i of order){const m=nm[i],b=nearest(u.models[i]);const g0=dTo(u.models[i]);if(g0<=1e-3)continue;
   const L=Math.hypot(b.x-m.x,b.y-m.y)||1,ux=(b.x-m.x)/L,uy=(b.y-m.y)/L;let step=Math.min((3+PX)*sc,g0);
   for(;step>0.01;step-=0.1){const c=G.mv(m,u.models[i].x+ux*step,u.models[i].y+uy*step,Math.atan2(ux,uy));
    if(!this.inBoard([c])||this.unstableHit([c]))continue;
    let clash=false;for(const o of this.units){if(o.destroyed||o.reserve)continue;const list=o===u?nm.filter((q,k)=>k!==i):o.models;for(const q of list)if(G.overlap(c,q)){clash=true;break;}if(clash)break;}
    if(clash)continue;let sp=null;if(!fly){sp=this.modelPath(u,u.models[i],c.x-u.models[i].x,c.y-u.models[i].y,3+PX);if(!sp)continue;} // Core 15.0/15.3: no se atraviesan modelos en el pile-in: el modelo recorre el camino MÁS CORTO que rodea modelos (≤3"), expuesto en u._paths
    pps[i]=sp;m.x=c.x;m.y=c.y;m.th=c.th;break;}}
  if(!free&&nm.some((m,i)=>dTo(m)>dTo(u.models[i])+1e-6))continue;                         // «no further from the target unit»
  const tmp={models:nm,name:u.name,id:u.id,kw:u.kw,fx:u.fx,owner:u.owner,coh:u.coh};if(!G.coherent(tmp))continue;                  // coherencia al final
  if(!free&&!en.every(e=>G.withinC(tmp,e)&&this.visible(tmp,e,true)&&this.visible(e,tmp,true)))continue;               // sigue en combate con todas las unidades con las que estaba
  u.models=nm;u._mvT=this._tick;u._paths=pps;return;}
};
// ---------- disparo ----------
P.shootTargets=function(u){
 if(this.fx(u,'noAbilities',{}).has)return [];
 if(u.noShootT===tk(this))return [];
 const inC=this.inCombat(u);
 return this.live(1-u.owner).filter(e=>{
  let rw=u.weapons.filter(w=>w.k==='ranged');if(inC&&!this.fx(u,'shootInCombat',{}).has)rw=rw.filter(w=>this.hasAb(w,'Shoot in Combat')); // Core 16.0/20.0: en combate solo disparan las armas con Shoot in Combat
  if(!rw.length)return false;if(this.fx(e,'noShootTarget',{att:u}).has||this.oaBlocked(u,e)||this.barricadeBlocks(u,e))return false;
  const maxr=Math.max(...rw.map(w=>this.wRange(u,w)));
  if(u.general&&this.curvedShots&&this.curvedShots[u.owner]&&this.leeward&&this.leeward[u.owner]&&!inC){const v={models:[this.edgePt(u.owner,e)],kw:[],fx:[]};if(this.visible(v,e)&&G.unitGap(v,e)<=maxr)return true;}
  if(!this.visible(u,e))return false;
  if(inC&&!this.enemiesInCombat(u).includes(e))return false;
  if(this.guardFar(e)&&!u.models.some(m=>e.models.some(t=>G.gap(m,t)<=12+1e-9)))return false; // Core 25.0
  return G.unitGap(u,e)<=maxr;});};
P.doShoot=function(u,t){
 if(u.noShootT===tk(this))return;
 this.emit('shot',{unit:u,target:t});const r=this.resolveAttacks(u,t,this.shootTargets(u),'ranged',false);
 this.say(`  ${u.name} J${u.owner+1} dispara a ${t.name}: ${r.dealt} daño, ${r.slain} bajas`);this.emit('afterShoot',{unit:u,target:t,dealt:r.dealt,slain:r.slain});};
// ---------- combate ----------
P.canFight=function(u){return !u.destroyed&&!u.reserve&&!u.fought&&!this.fx(u,'noAbilities',{}).has&&(this.inCombat(u)||u.chargedTurn===tk(this));};
P.doFight=function(u){
 u.fought=true;this.emit('startFight',{unit:u});this.emit('fought',{unit:u});this.pileIn(u);
 const tg=this.enemiesInCombat(u).filter(e=>!this.oaBlocked(u,e));if(!tg.length)return;
 // todos los ataques melee: reparto simple — el agente elige objetivos; aquí todo al elegido por agente
 let forced=false;const ag=this.agents[u.owner];let t=ag.fightTarget?ag.fightTarget(this,u,tg):tg[0];if(u._forceTarget&&tg.includes(u._forceTarget)&&u._forceTurn===this.round*10+this.turn){t=u._forceTarget;forced=true;}
 if(this.cfg.gh&&this.ghEruption)this.ghEruption(u,t,tg);
 this._inFight=u;let r;try{r=this.resolveAttacks(u,t,tg,'melee',forced);}finally{this._inFight=null;}
 this.say(`  ${u.name} J${u.owner+1} lucha vs ${t.name}: ${r.dealt} daño, ${r.slain} bajas`);this.emit('afterFight',{unit:u,dealt:r.dealt,slain:r.slain});this._twoFights(u);};
P._twoFights=function(u){const k=this.round*10+this.turn;if(u.destroyed||!this.fx(u,'twoFights',{}).has||u._tf===k)return;u._tf=k;u.fought=false;this.addFx(u,{k:'slast',flag:true,until:'phase'});};
function allowed2(elig){return (x)=>true;}
P.fightPhase=function(){
 const act=this.active;let pickP=act;
 for(const u of this.units)u.fought=false;
 const elig=(p)=>this.live(p).filter(u=>this.canFight(u));
 // Core 19.0 (barra lateral): Strike-first/Strike-last no tienen efecto sobre una unidad que NO estaba en combate al empezar la fase y es «arrastrada» después por un pile-in
 const inC0=new Set([...elig(0),...elig(1)]);
 const sf=(u)=>inC0.has(u)&&(this.fx(u,'sfirst',{}).has||false), sl=(u)=>inC0.has(u)&&(this.fx(u,'slast',{}).has||false);
 const eff=(u)=>{const a=sf(u),b=sl(u);return a&&b?0:a?1:b?-1:0;};
 // Core 19.0 + FAQ abril 2026 19.0: con unidades Strike-first sin luchar solo pueden elegirse ellas (también para un Fight inmediato); con unidades normales sin luchar no pueden elegirse las Strike-last
 const allowed=(u)=>{const all=[...elig(0),...elig(1)];if(all.some(x=>eff(x)===1))return eff(u)===1;if(all.some(x=>eff(x)===0))return eff(u)===0;return true;};
 let lastNonSL=null;
 for(let guard=0;guard<200;guard++){
  const all=[...elig(0),...elig(1)];if(!all.length)break;
  let mine=elig(pickP).filter(allowed);
  if(!mine.length){pickP=1-pickP;mine=elig(pickP).filter(allowed);if(!mine.length)break;}
  const ag=this.agents[pickP];const u=ag.pickFighter?ag.pickFighter(this,mine):mine[0];
  const e0=eff(u);this.doFight(u);
  for(const f of (this.fightReactions||[])){const u2=f(u,pickP);if(u2&&this.canFight(u2)&&allowed(u2))this.doFight(u2);}
  if(this.fightDouble&&this.fightDouble[pickP]&&this.fightDouble[pickP]()){const m2=elig(pickP).filter(x=>x!==u).filter(allowed);const ag2=this.agents[pickP];if(m2.length&&(!ag2.decide||ag2.decide(this,'Lightning Reactions',{m2}))){const u2=ag2.pickFighter?ag2.pickFighter(this,m2):m2[0];this.emit('lightning',{unit:u2});this.doFight(u2);}}
  if(e0>=0)lastNonSL=pickP;
  // siguiente: alterna; si se agotaron las unidades que no son Strike-last, elige primero quien NO eligió la última de ellas (FAQ 19.0)
  const rem=[...elig(0),...elig(1)];const remNonSL=rem.some(x=>eff(x)>=0);
  pickP=1-pickP;
  if(!remNonSL&&lastNonSL!==null){pickP=1-lastNonSL;lastNonSL=null;}
 }};
// ---------- objetivos y VP ----------
P.contested=function(o){const res={};for(const u of this.live()){if(this.fx(u,'noContest',{}).has)continue;let sc=0;for(const m of u.models){if(G.objGapM(o,m)<=0)sc+=this.ctlOf(u);}if(sc>0){sc=Math.max(1,sc);res[u.owner]=(res[u.owner]||0)+sc;}}return res;};
P.updateControl=function(){
 // Core 32.2: «cada unidad cuenta como disputando UN solo objetivo; si disputa 2 o más, el jugador activo elige uno para cada una de sus unidades, luego el rival»
 const assign=new Map();const multi=[];
 for(const u of this.live()){const near=this.objectives.filter(o=>u.models.some(m=>G.objGapM(o,m)<=0));if(near.length===1)assign.set(u,near[0]);else if(near.length>1)multi.push({u,near});}
 const tally=()=>{const r=new Map();for(const o of this.objectives)r.set(o,[0,0]);for(const [u,ob] of assign){if(this.fx(u,'noContest',{}).has)continue;let s=0;for(const m of u.models)if(G.objGapM(ob,m)<=0)s+=this.ctlOf(u);r.get(ob)[u.owner]+=Math.max(1,s);}return r;};
 for(const pl of [this.active,1-this.active])for(const {u,near} of multi.filter(x=>x.u.owner===pl)){const ag=this.agents[pl];let pick=null;
  if(ag&&ag.choose)pick=ag.choose(this,'Objetivo que disputa '+u.name+' para el control',near,{u});
  if(!pick||!near.includes(pick)){ // sin decisión del agente: el objetivo donde su ejército obtiene más objetivos ganados/empatados (a igualdad, el más cercano)
   let bestV=-1e9;for(const o of near){assign.set(u,o);const t=tally();let v=0;for(const [ob,sc] of t){const d=sc[pl]-sc[1-pl];v+=d>0?2:d===0?1:0;}v-=Math.hypot(this.centroid(u).x-o.x,this.centroid(u).y-o.y)*1e-3;if(v>bestV){bestV=v;pick=o;}}}
  assign.set(u,pick);}
 for(const o of this.objectives){if(o.lockRound===this.round){o.ctrl=null;continue;}const sc=[0,0];for(const [u,ob] of assign){if(ob!==o)continue;if(this.fx(u,'noContest',{}).has)continue;let s=0;for(const m of u.models)if(G.objGapM(o,m)<=0)s+=this.ctlOf(u);sc[u.owner]+=Math.max(1,s);}
  if(o.phantom&&o.phantom.round===this.round)sc[o.phantom.p]+=1; // Darkened Skies: unidad amiga ficticia con control score 1 no modificable
  if(sc[0]>sc[1])o.ctrl=0;else if(sc[1]>sc[0])o.ctrl=1;}};
P.scoreTurn=function(){
 if(this.cfg.gh)return this.ghScore();
 this.updateControl();const p=this.active;const mine=this.objectives.filter(o=>o.ctrl===p).length,theirs=this.objectives.filter(o=>o.ctrl===1-p).length;
 let s=0;if(mine>=1)s++;if(mine>=2)s++;if(mine>theirs)s++;const so=s;let st=0,sc=0;if(this.twistScore){st=this.twistScore(p);s+=st;}if(this.scoreTactics){sc=this.scoreTactics(p);s+=sc;}this._vpParts={obj:so,twist:st,tact:sc};
 this.vp[p]+=s;this.say(`  VP J${p+1}: +${s} (obj ${mine} vs ${theirs}) → ${this.vp.join('-')}`);return s;};
// ---------- turno ----------
// Core 12.0: en cada fase el jugador activo usa sus habilidades y DESPUÉS el rival usa las «Enemy …» (comandos incluidos): ventana de cierre de fase
P.windowEnd=function(ph){if(this.useCommands)this.useCommands({phase:ph,stage:'end'},{});if(this.cpUse)this.cpUse({phase:ph,stage:'end'},{});};
P.runTurn=function(p){
 this.active=p;this.turn=p===this.firstPlayer?1:2;const ag=this.agents[p];
 for(const u of this.units)u.fx=u.fx.filter(f=>!(f.until==='nextturn'&&f.src===p));
 this.say(`— Turno de J${p+1} (ronda ${this.round}) —`);this.emit('startTurn',{player:p});this.phase='start';this.useAbilities('start');if(this.cfg.gh)for(const o of this.objectives)o._startCtrl=o.ctrl;if(this.cfg.gh){this.ghTacticsTurnStart(p);this.ghActivate(p);this.ghActivate(1-p);}
 this.phase='hero';if(this.hooks.phase)this.hooks.phase(this,'hero');this.useAbilities('hero');if(this.cfg.gh)this.ghHero(p);this.windowEnd('hero');
 this.phase='movement';this.useAbilities('movement');if(this.cfg.gh)this.ghMovement(p);
 for(const u of this.live(p).slice()){if(u.destroyed)continue;const a=ag.moveOrder?ag.moveOrder(this,u):{kind:'normal',dest:this.centroid(u)};if(a.kind!=='none')this.doMove(u,a.kind,a.dest);}
 this.windowEnd('movement');this.expire('phase');this.phase='shooting';this.useAbilities('shooting');
 for(const u of this.live(p).slice()){if(u.destroyed)continue;const ts=this.shootTargets(u);if(!ts.length)continue;const t=ag.shootTarget?ag.shootTarget(this,u,ts):ts[0];if(t)this.doShoot(u,t);}
 this.useAbilities('shooting','post'); // habilidades de la fase de disparo que dependen de los disparos ya resueltos (objetivo de TODOS sus disparos, daño asignado este turno…)
 this.windowEnd('shooting');this.expire('phase');this.phase='charge';this.useAbilities('charge','pre');
 for(const u of this.live(p).slice()){if(u.destroyed)continue;if(this.inCombat(u)||this.chargeLocked(u)||this.fx(u,'noCharge',{}).has||this.fx(u,'noAbilities',{}).has)continue;const ts=this.live(1-p);let t=ag.chargeTarget?ag.chargeTarget(this,u,ts):null;if(!t&&this.fx(u,'mustCharge',{}).has){const es=ts.filter(e=>G.unitGap(u,e)<=12).sort((x,y)=>G.unitGap(u,x)-G.unitGap(u,y));if(es.length){t=es[0];this.note('auto',{owner:p,name:'Charge obligatoria',text:`${u.name} debe usar la habilidad de carga contra ${t.name}`});}} // fx mustCharge (p. ej. Bestial Hunger): carga obligatoria
  if(t)this.doCharge(u,t);else if(u.models.length&&this.raceLoot&&this.raceLoot.p===p&&this.raceLoot.k===tk(this)&&this.relics.includes(this.raceLoot.r)&&(!ag.decide||ag.decide(this,'Race for the Loot: cargar a la reliquia',{owner:p,unit:u})))this.doCharge(u,this.relicAsTarget(this.raceLoot.r,p));}
 this.useAbilities('charge','post');this.windowEnd('charge');this.expire('phase');this.phase='combat';this.useAbilities('combat');if(this.cfg.gh)this.ghCombatStart(p);this.windowEnd('combat');this.fightPhase();
 this.expire('phase');this.phase='end';this.useAbilities('end');this.emit('endTurn',{player:p});if(this.cfg.gh)this.ghEndTurn(p);this.scoreTurn();if(this.twistAfter)this.twistAfter(p);this.objectives=this.objectives.filter(o=>!o.temp); // habilidades de 'End of Your/Any Turn' antes de puntuar (orden fijo; TODO: dejar elegir al jugador activo)
 for(const u of this.units){u.fx=u.fx.filter(f=>!(f.until==='turn'));}
};
P.deploy=function(order){ // order: lista de [unit,x,y] ya validada por el agente
 for(const [u,x,y] of order){this.place(u,x,y);this.units.push(u);}};
P.runBattle=function(){
 if(!this.cfg.gh){this.initCards(this.cfg);this.initTwists(this.cfg);}this.initReinforce();
 this.units.forEach(u=>{if(!u.models.length&&!u.reserve)u.destroyed=false;});
 this.updateControl();
 if(this.cfg.gh)this.ghStart();const NR=this.cfg.gh?5:4;this._seized=null;this._udLock=null;for(this.round=1;this.round<=NR&&!this.over;this.round++){
  if(this.round===1)for(const u of this.units)u._w0=u.weapons.map(w=>({...w}));
  this.say(`===== RONDA ${this.round} =====`);this.underdogP=this.vp[0]===this.vp[1]?-1:(this.vp[0]<this.vp[1]?0:1);if(this.cfg.gh&&this._udLock!=null)this.underdogP=this._udLock; // GH 2026-27: tras una iniciativa tomada, el rival del que la tomó cuenta SIEMPRE como underdog hasta que él la tome
  // priority roll (ronda 1: el atacante decide)
  if(this.round===1){const at=this.cfg.attacker,ga=this.agents[at].goFirst;this.firstPlayer=this.cfg.attackerFirst===true||!ga?at:(ga.call(this.agents[at],this)?at:1-at);}
  else{const prevFirst=this.firstPlayer;const a=this.rng.d6raw(),b=this.rng.d6raw();const w=a===b?prevFirst:(a>b?0:1); // Core 12.0: si empata, decide quien jugó primero la ronda anterior
   this.note('table2',{title:'Tirada de prioridad (ronda '+this.round+')',rows:[['J1',a],['J2',b],[a===b?'Empate: decide quien jugó primero':'Gana','Jugador '+(w+1)]]},[0,1]);this.note('dice',{rec:[{k:'prioridad',v:a},{k:'prioridad',v:b}],att:'',tgt:'',w:'Prioridad'},[0,1]);this.firstPlayer=this.agents[w].goFirst?(this.agents[w].goFirst(this)?w:1-w):w;
   // Seizing the initiative: quien fue segundo en la ronda anterior y gana la tirada y elige ir primero no roba cartas, salvo que sea el underdog con diferencia de VP >= 5
   if(this.cfg.gh){this._seized=(w!==prevFirst&&this.firstPlayer===w&&!(this.vp[1-w]-this.vp[w]>=11))?w:null;if(this._seized!==null){this.underdogP=1-w;this._udLock=1-w;}}
   this.noDraw=[false,false];if(w!==prevFirst&&this.firstPlayer===w){const ud=this.vp[0]===this.vp[1]?-1:(this.vp[0]<this.vp[1]?0:1);this.noDraw[w]=!(ud===w&&Math.abs(this.vp[0]-this.vp[1])>=5);}}
  this.underdog=this.vp[0]===this.vp[1]?null:(this.vp[0]<this.vp[1]?0:1);this.active=this.firstPlayer;
  this.emit('startRound',{round:this.round});if(this.cfg.gh){this.ghStartRound();this.ghTwistStartRound();this.ghTerrainStartRound();}
  for(const p of [this.firstPlayer,1-this.firstPlayer])this.runTurn(p); // Core 33.0: la batalla dura todas las rondas del battleplan (el superviviente sigue puntuando)
  this.emit('endRound',{round:this.round});if(this.cfg.gh)this.ghEndRound();if(this.hooks.endRound)this.hooks.endRound(this);this.expire('round');
 }
 this.round=NR;this.over=true;this.say(`FIN: VP ${this.vp.join(' - ')}`);if(this.cfg.gh&&this.vp[0]===this.vp[1]&&this.gh.tcount&&this.gh.tcount[0]!==this.gh.tcount[1])return this.gh.tcount[0]>this.gh.tcount[1]?0:1;return this.vp[0]===this.vp[1]?-1:(this.vp[0]>this.vp[1]?0:1);};
module.exports={Game,makeUnit,OBJ_R};
