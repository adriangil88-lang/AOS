// Auditoría por auto-juego (oráculo de reglas). uso: node tools/audit.js [partidas] [semilla]
// Los invariantes se recalculan desde los números del reglamento/FAQ (spec_*.md), no reutilizan funciones de reglas del motor (solo leen el estado).
const fs=require('fs'),path=require('path');const root=path.join(__dirname,'..');const E=root+'/engine';

// ---- Geometría INDEPENDIENTE del motor para peanas ovaladas (contornos muestreados; el motor usa GJK) ----
const _ov=m=>m.bx!==undefined&&Math.abs(m.bx-m.bz)>1e-9;
const _bpts=(m,K=288)=>{const o=[];for(let i=0;i<K;i++){const t=i*2*Math.PI/K;if(!_ov(m)){o.push([m.x+m.r*Math.cos(t),m.y+m.r*Math.sin(t)]);continue;}const lx=m.bx*Math.cos(t),lz=m.bz*Math.sin(t),c=Math.cos(m.th||0),s=Math.sin(m.th||0);o.push([m.x+lx*c+lz*s,m.y-lx*s+lz*c]);}return o;};
const _in=(m,p,k=1)=>{if(!_ov(m))return Math.hypot(p[0]-m.x,p[1]-m.y)<m.r*k;const c=Math.cos(m.th||0),s=Math.sin(m.th||0),X=p[0]-m.x,Y=p[1]-m.y,lx=X*c-Y*s,lz=X*s+Y*c;return (lx/m.bx)**2+(lz/m.bz)**2<k*k;};
// profundidad de penetración aproximada entre dos peanas (0 si no se solapan)
function penet(a,b){if(!_ov(a)&&!_ov(b))return Math.max(0,a.r+b.r-Math.hypot(a.x-b.x,a.y-b.y));if(Math.hypot(a.x-b.x,a.y-b.y)>=a.r+b.r)return 0;
 const A=_bpts(a),B=_bpts(b);let mx=0;for(const [P,Q,M] of [[A,B,b],[B,A,a]])for(const p of P)if(_in(M,p)){let d=1e9;for(const q of (M===b?B:A))d=Math.min(d,Math.hypot(p[0]-q[0],p[1]-q[1]));if(d>mx)mx=d;}return mx;}
// ¿el modelo está sobre el objetivo (total o parcialmente)? (oDist = distancia punto-objetivo del auditor)
function onObj(o,m){if(!_ov(m))return oDist(o,m.x,m.y)-m.r<=0;if(oDist(o,m.x,m.y)<=1e-9||_in(m,[o.x,o.y]))return true;if(_bpts(m,720).some(p=>oDist(o,p[0],p[1])<=1e-6))return true;
 if(o.w){const c=Math.cos(o.rot||0),s=Math.sin(o.rot||0);return [[-1,-1],[1,-1],[1,1],[-1,1]].some(([a,b])=>_in(m,[o.x+a*o.w/2*c-b*o.h/2*s,o.y+a*o.w/2*s+b*o.h/2*c]));}return false;}
// ¿el modelo se solapa (interior) con el rectángulo R?
function ovRect(m,R){if(!_ov(m)){const dx=Math.max(R.x0-m.x,0,m.x-R.x1),dy=Math.max(R.y0-m.y,0,m.y-R.y1);return Math.hypot(dx,dy)<m.r-1e-6;}
 const inR=p=>p[0]>R.x0+1e-6&&p[0]<R.x1-1e-6&&p[1]>R.y0+1e-6&&p[1]<R.y1-1e-6;if(m.x>R.x0&&m.x<R.x1&&m.y>R.y0&&m.y<R.y1)return true;if(_bpts(m).some(inR))return true;
 return [[R.x0,R.y0],[R.x1,R.y0],[R.x1,R.y1],[R.x0,R.y1]].some(p=>_in(m,p,1-1e-6));}

// ---- alturas reales (oráculo independiente): lectura directa de los mapas de altura generados desde las mallas del mod ----
const HFD=require(E+'/terrain_hf.js');
function hfKey(R){if(R.kind==='large'&&R.manor)return ['Ruined_Manor',R.manor==='Ruined Manor 1'?1:0];if(R.kind==='large')return ['Ruined_Domicile',R.owner===1?1:0];if(R.kind==='small')return ['Ravaged_Shrine',R.owner===1?1:0];if(R.kind==='crypt')return ['Crypt_of',0];return null;}
function hAt(R,px,py){const k=hfKey(R);if(!k)return 99;const m=HFD[k[0]][k[1]];const W=R.x1-R.x0,D=R.y1-R.y0;const rot=Math.abs(W-m.w)+Math.abs(D-m.d)>Math.abs(W-m.d)+Math.abs(D-m.w);
 let u=px-(R.x0+R.x1)/2,v=py-(R.y0+R.y1)/2;if(rot){const t=u;u=v;v=-t;}const i=Math.floor((u+m.w/2)/0.25),j=Math.floor((v+m.d/2)/0.25);if(i<0||j<0||i>=m.nx||j>=m.nz)return 0;
 const b=Buffer.from(m.h,'base64');let mx=0;for(const q of b)mx=Math.max(mx,q);if(mx*0.05<=1)return 0;return b[j*m.nx+i]*0.05;}
// true si alguna parte de la peana de m está sobre una zona de más de 1" de R
function unstableZone(m,R){if(!hfKey(R))return true;const x0=m.x-Math.max(m.r,m.bx||0,m.bz||0),x1=m.x+Math.max(m.r,m.bx||0,m.bz||0);for(let x=x0;x<=x1;x+=0.08)for(let y=m.y-(x1-x0)/2;y<=m.y+(x1-x0)/2;y+=0.08){if(!_in(m,[x,y]))continue;if(x<R.x0||x>R.x1||y<R.y0||y>R.y1)continue;if(hAt(R,x,y)>1)return true;}return false;}
const S=require(E+'/sim_test.js');const T=require(E+'/turn.js');const AI=require(E+'/ai.js');const geom=require(E+'/geom.js');
const N=+process.argv[2]||60,SEED=+process.argv[3]||1;
const viol={};const V=(id,msg,ctx)=>{const v=viol[id]=viol[id]||{n:0,ex:[]};v.n++;if(v.ex.length<3)v.ex.push(msg+' ['+ctx+']');};
const dd=path.join(root,'data');const files=fs.readdirSync(dd).filter(f=>/^\d\d_/.test(f)&&+f.slice(0,2)>=3).sort();
let cur=null;
const origRun=T.Game.prototype.runBattle;
T.Game.prototype.runBattle=function(){
 const c=cur;this.regimentPick=[c.regs[0],c.regs[1]];this.enhPick=[c.enhs[0],c.enhs[1]];
 for(const p of [0,1]){this._curOwner=p;require(E+'/manual/'+c.nn[p]+'.js')(this,p);}this._curOwner=undefined;
 hooks(this,c);return origRun.call(this);};
function hooks(g,c){
 const ctx=()=>`${c.tag} R${g.round}T${g.turn}${g.phase||''}`;
 const live=()=>g.units.filter(u=>!u.destroyed&&!u.reserve&&u.models.length);
 const check=(where)=>{
  const L=live();
  for(const u of L){
   if(u.models.length>u.n0)V('INV-MODELS',`${u.name} tiene ${u.models.length}>${u.n0} modelos`,ctx());
   if(u.dmg<0||u.dmg>=u.hp&&u.models.length)V('INV-HP',`${u.name} daño ${u.dmg} >= salud ${u.hp}`,ctx());
   for(const m of u.models){if(_bpts(m).some(p=>p[0]<-0.01||p[1]<-0.01||p[0]>30.01||p[1]>22.01))V('INV-BOARD',`${u.name} modelo fuera del tablero (${m.x.toFixed(1)},${m.y.toFixed(1)})`,ctx());}
  }
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j];let bad=false;for(const m of a.models){for(const n of b.models)if(penet(m,n)>0.06){bad=true;break;}if(bad)break;}if(bad)V('INV-OVERLAP',`${a.name}(J${a.owner+1}) solapa con ${b.name}(J${b.owner+1})`,ctx());}
  for(const p of [0,1])if(g.hand&&g.hand[p].length>3)V('INV-HAND',`J${p+1} tiene ${g.hand[p].length} cartas`,ctx());
 };
 const uA=g.useAbilities;g.useAbilities=function(ph,tag){check('phase');return uA.call(this,ph,tag);};
 // reglas de una vez por batalla (según flags de las definiciones)
 const used={};g.on('abilityUsed',(gg,e)=>{const k=e.owner+':'+e.name+(e.unit?':'+(e.unit.id||e.unit.name):'');used[k]=(used[k]||0)+1;
  const a=(g.abilities[e.owner]||[]).find(x=>x.name===e.name);const ua=g.unitAbilities&&g.unitAbilities[e.name];const flag=(a&&(a.oncePerBattle||a.oncePerBattleArmy))||(ua&&(ua.oncePerBattle||ua.oncePerBattleArmy));
  if(flag&&used[k]>1)V('INV-ONCE',`${e.name} usada ${used[k]} veces (una vez por batalla)`,ctx());});
 const ovU=(u,kind)=>{if(!u||u.destroyed||u.reserve)return;for(const o of g.units){if(o===u||o.destroyed||o.reserve)continue;for(const m of u.models)for(const n of o.models)if(penet(m,n)>0.06){V('INV-OVERLAP-'+kind,`${u.name} solapa con ${o.name} tras ${kind}`,ctx());return;}}};
 for(const ev of ['moved','charged','afterFight','reinforced','shot'])g.on(ev,(gg,e)=>ovU(e&&(e.unit||e.att),ev));
 const rm=g.returnModels;g.returnModels=function(u,n){const r=rm.apply(this,arguments);ovU(u,'returnModels');return r;};
 // INV-UNSTABLE (oráculo): tras un movimiento normal/run/retreat/carga ningún modelo acaba sobre un terrain feature inestable (Core Terrain: UNSTABLE); se recalcula a partir de las huellas, sin reutilizar unstableHit
 g.on('moved',(gg,{unit,kind,from})=>{if(kind==='teleport')return;const U=[...(g.terrain||[]),...(g.extraTF||[]),...(g.icons||[]),...(g.relics||[]).filter(r=>r.name==='Battered Barricade')];
  const was=m0=>(from||[]).some(f=>Math.abs(f.x-m0.x)<1e-6&&Math.abs(f.y-m0.y)<1e-6);
  for(const m of unit.models)if(!was(m))for(const R of U){if(ovRect(m,R)&&unstableZone(m,R))V('INV-UNSTABLE',`${unit.name} acabó un movimiento (${kind}) sobre terreno inestable`,ctx());}});
 // INV-RELIC (oráculo, City of Ash): «wholly on the battlefield, more than 3" from all enemy units and more than 6" from all other relics»
 g.on('relicPlaced',(gg,{relic,owner})=>{const rg=(m,R)=>require('../engine/geom.js').rectGapM(m,R);
  if(relic.x0<0||relic.x1>30||relic.y0<0||relic.y1>22)V('INV-RELIC',`${relic.name} fuera del tablero`,ctx());
  for(const u of g.units)if(!u.destroyed&&!u.reserve&&u.owner!==owner&&u.models.some(m=>rg(m,relic)<=3))V('INV-RELIC',`${relic.name} colocada a ≤3" de una unidad enemiga`,ctx());
  for(const r of g.relics||[])if(r!==relic&&Math.hypot(Math.max(relic.x0-r.x1,0,r.x0-relic.x1),Math.max(relic.y0-r.y1,0,r.y0-relic.y1))<=6)V('INV-RELIC',`${relic.name} a ≤6" de ${r.name}`,ctx());});
 // INV-BARRICADE (oráculo): «Units wholly within 3" of this relic cannot be targeted by shooting attacks unless the attacking model is within their combat range»
 g.on('attackDeclared',(gg,{att,tgt,mode})=>{if(mode!=='ranged')return;const b=(g.relics||[]).find(r=>r.name==='Battered Barricade');if(!b)return;
  const gapR=m=>Math.max(0,Math.hypot(Math.max(b.x0-m.x,0,m.x-b.x1),Math.max(b.y0-m.y,0,m.y-b.y1))-m.r);
  if(tgt.models.length&&tgt.models.every(m=>gapR(m)<=3)&&!att.models.some(m=>tgt.models.some(t=>Math.max(0,Math.hypot(m.x-t.x,m.y-t.y)-m.r-t.r)<=3)))V('INV-BARRICADE',`${att.name} disparó a ${tgt.name} protegida por Battered Barricade`,ctx());});
 g.on('charged',(gg,{unit,target})=>{const gap=target&&target.pseudo?geom.unitGap(unit,target):Math.min(...g.live(1-unit.owner).map(e=>geom.unitGap(unit,e)));if(gap>0.5+0.05)V('INV-CHARGE',`${unit.name} acabó la carga a ${gap.toFixed(2)}" (>½")`,ctx());});
 g.on('moved',(gg,{unit,kind})=>{if((kind==='normal'||kind==='run')&&g.live(1-unit.owner).some(e=>geom.unitGap(unit,e)<=3-0.01&&!unit.flags.allowCombat))V('INV-MOVE-COMBAT',`${unit.name} acabó un movimiento ${kind} en combate`,ctx());});
 g.on('reinforced',(gg,{old,unit})=>{if(old.replacement)V('INV-REINF',`se reemplazó un reemplazo`,ctx());const alt=g.reinfAlt&&g.reinfAlt[unit.owner];if(!alt&&unit.models.some(m=>Math.min(m.x,m.y,30-m.x,22-m.y)-m.r>6.01))V('INV-REINF',`reemplazo a más de 6" del borde`,ctx());if(!alt&&!unit.models.every(m=>g.cfg.territory(unit.owner)({x:m.x,y:m.y})))V('INV-REINF',`reemplazo fuera del territorio propio`,ctx());});
 g.on('startTurn',()=>{ if(g.hand&&g.round===1&&g.turn===1){for(const p of [0,1])if(g.hand[p].length!==3&&g.deck[p].length>=3)V('INV-HAND',`J${p+1} debería tener 3 cartas en la ronda 1 (tiene ${g.hand[p].length})`,ctx());}});
 // VP: recalcular control de objetivos con números base (solo si no hay modificadores de control activos ni objetivos bloqueados)
 g.on('endTurn',()=>{check('end');});
 const sT=g.scoreTurn;g.scoreTurn=function(){
  const vp0=this.vp.slice(),p=this.active;const noMods=!this.units.some(u=>u.fx.some(f=>f.k==='ctl'||f.k==='ctlMax'||f.k==='noContest'||f.k==='ignoreNegCtl'))&&!this.objectives.some(o=>o.lockRound===this.round||(o.phantom&&o.phantom.round===this.round));
  const r=sT.call(this);
  const d=this.vp[p]-vp0[p];if(d<0)V('INV-VP',`VP negativos (${d})`,ctx());
  if(this._vpParts&&(this._vpParts.obj>3||this._vpParts.tact>3||this._vpParts.twist>7))V('INV-VP',`ganó ${d} PV en un turno (máx. esperado 3 objetivos + 3 tácticas + giro) ${JSON.stringify(this._vpParts)}`,ctx());
  if(this.vp[1-p]!==vp0[1-p])V('INV-VP',`el rival cambió de VP en mi puntuación`,ctx());
  if(noMods){ // control esperado: cada unidad disputa UN objetivo (el más cercano); control base; modelo sobre el círculo (radio 2") la disputa
   const sc=this.objectives.map(()=>[0,0]);const L=this.units.filter(u=>!u.destroyed&&!u.reserve&&u.models.length);
   let multi=false;for(const u of L){if(this.objectives.filter(o=>u.models.some(m=>onObj(o,m))).length>1)multi=true;}
   for(const u of L){let best=-1,bd=1e9;this.objectives.forEach((o,i)=>{if(u.models.some(m=>onObj(o,m))){const c=this.centroid(u),dd=Math.hypot(c.x-o.x,c.y-o.y);if(dd<bd){bd=dd;best=i;}}});if(best<0)continue;
    let s=0;for(const m of u.models)if(onObj(this.objectives[best],m))s+=u.ctl;sc[best][u.owner]+=Math.max(1,s);}
   this.objectives.forEach((o,i)=>{const exp=sc[i][0]>sc[i][1]?0:sc[i][1]>sc[i][0]?1:o.prevCtrl;if(!multi&&sc[i][0]!==sc[i][1]&&o.ctrl!==exp)V('INV-CONTROL',`objetivo ${i}: control motor ${o.ctrl} vs esperado ${exp} (${sc[i]})`,ctx());});}
  return r;};
}
// verificaciones de pre-batalla/despliegue tras el despliegue: se hacen al inicio de la ronda 1
function chkDeploy(g,c,when){
  for(const u of g.units){if(u.reserve||u.destroyed||!u.models.length)continue;const p=u.owner;
   if(!u.models.every(m=>g.cfg.territory(p)({x:m.x,y:m.y})))V('INV-DEPLOY',`${u.name} desplegada fuera del territorio propio`,c.tag+' '+when);
   if(u.models.some(m=>{const R=6+m.r+0.3;for(let dx=-R;dx<=R;dx+=0.25)for(let dy=-R;dy<=R;dy+=0.25){if(Math.hypot(dx,dy)>=6+m.r-0.3)continue;if(g.cfg.territory(1-p)({x:m.x+dx,y:m.y+dy}))return true;}return false;}))V('INV-DEPLOY',`${u.name} a menos de 6" del territorio enemigo`,c.tag+' '+when);}
}
function preBattle(g,c){
 const dep=g.deployUnits;g.deployUnits=function(){const r=dep.apply(this,arguments);chkDeploy(g,c,'trasDespliegue');return r;};
 g.on('startRound',()=>{if(g.round!==1)return;
  // (a la ronda 1 algunas habilidades —Magmic Tunnels, Flankin' Force— recolocan unidades en cualquier parte: no se vuelve a comprobar)
  const Ts=g.terrain||[];const coa=g.cfg.twist==='Shattered Crossroads'||g.cfg.twist==='Ashen Bastion';
  if(coa){ // City of Ash: 2 terrenos grandes (1 por jugador), wholly en su territorio y sobre una esquina de un objetivo rectangular
   if(Ts.length!==2)V('INV-TERRAIN',`City of Ash: terrenos colocados ${Ts.length} (deben ser 2)`,c.tag);
   for(const t of Ts){const cs=[{x:t.x0,y:t.y0},{x:t.x1,y:t.y0},{x:t.x0,y:t.y1},{x:t.x1,y:t.y1}];if(!cs.every(q=>g.cfg.territory(t.owner)(q)))V('INV-TERRAIN',`City of Ash: terreno de J${t.owner+1} no wholly en su territorio`,c.tag);
    const hit=g.objectives.filter(o=>o.w).some(o=>{const cr=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{const cc=Math.cos(o.rot||0),ss=Math.sin(o.rot||0);return {x:o.x+a*o.w/2*cc-b*o.h/2*ss,y:o.y+a*o.w/2*ss+b*o.h/2*cc};});return cr.some(k=>k.x>=t.x0-1e-9&&k.x<=t.x1+1e-9&&k.y>=t.y0-1e-9&&k.y<=t.y1+1e-9);});
    if(!hit)V('INV-TERRAIN',`City of Ash: terreno de J${t.owner+1} no cubre ninguna esquina de un objetivo rectangular`,c.tag);}
   if(Ts.length===2&&Math.hypot(Math.max(Ts[0].x0-Ts[1].x1,0,Ts[1].x0-Ts[0].x1),Math.max(Ts[0].y0-Ts[1].y1,0,Ts[1].y0-Ts[0].y1))<=0)V('INV-TERRAIN','City of Ash: los dos terrenos se solapan',c.tag);
  }else{
  if(Ts.length!==4)V('INV-TERRAIN',`terrenos colocados: ${Ts.length} (deben ser 4: 1 grande+1 pequeño por jugador) ${g.cfg.twist} ${g.cfg.mapName} own${g.cfg.terrOwner}`,c.tag);
  for(let i=0;i<Ts.length;i++)for(let j=i+1;j<Ts.length;j++){const a=Ts[i],b=Ts[j];const dx=Math.max(a.x0-b.x1,0,b.x0-a.x1),dy=Math.max(a.y0-b.y1,0,b.y0-a.y1);if(Math.hypot(dx,dy)<=6)V('INV-TERRAIN',`terrenos a ${Math.hypot(dx,dy).toFixed(1)}" (<6")`,c.tag);}
  for(const t of Ts){if(t.y0<=3||t.y1>=19)V('INV-TERRAIN',`terreno a <=3" de un borde largo`,c.tag);for(const o of g.objectives){if(require('../engine/geom.js').rectObjDist(t,o)<=0)V("INV-TERRAIN",`terreno sobre un objetivo (${JSON.stringify(t)} obj ${o.x},${o.y} r${o.r} ${g.cfg.twist})`,c.tag);}}}
 });}
const origEmitInit=T.Game.prototype.initCards;
T.Game.prototype.initCards=function(cfg){origEmitInit.call(this,cfg);preBattle(this,cur);};
// bucle de partidas
const oDist=(o,px,py)=>{if(!o.w)return Math.hypot(px-o.x,py-o.y)-(o.r||2);const c=Math.cos(o.rot||0),s=Math.sin(o.rot||0),dx=px-o.x,dy=py-o.y,lx=dx*c+dy*s,ly=-dx*s+dy*c;const ex=Math.abs(lx)-o.w/2,ey=Math.abs(ly)-o.h/2;return ex>0||ey>0?Math.hypot(Math.max(ex,0),Math.max(ey,0)):Math.max(ex,ey);}; // oráculo: distancia con signo a la forma del objetivo (independiente del motor)
const levels=['easy','medium','hard'];const twists=['Aqshy','Ghyran','Ossia','Dolorum','Shattered Crossroads','Ashen Bastion'];const decks=['Fire and Jade','Sand and Bone','City of Ash'];
let rs=SEED;const rnd=()=>{rs=(rs*16807)%2147483647;return rs/2147483647;};const pick=a=>a[Math.floor(rnd()*a.length)];
let exc=0,games=0,t0=Date.now(),slow=0;
for(let i=0;i<N;i++){
 const fa=pick(files),fb=pick(files);const da=JSON.parse(fs.readFileSync(path.join(dd,fa))),db=JSON.parse(fs.readFileSync(path.join(dd,fb)));
 const lv=[pick(levels),pick(levels)];const brains=lv.map((l,k)=>{const b=AI.loadBrain(l);let s=(SEED*7919+i*31+k)%2147483646+1;b.rng=()=>{s=(s*16807)%2147483647;return s/2147483647;};return b;});
 cur={tag:`#${i} ${fa.slice(0,2)}v${fb.slice(0,2)} ${lv.join('/')}`,nn:[fa.slice(0,2),fb.slice(0,2)],regs:[pick(da.regiment).n,pick(db.regiment).n],enhs:[pick(da.enh).n,pick(db.enh).n]};
 process.env.TWIST=pick(twists);process.env.DECKS=pick(decks)+'|'+pick(decks);
 const t1=Date.now();
 try{S.run(SEED*1000+i,fa,fb,false,{agents:[AI.makeAgent(brains[0],null,0),AI.makeAgent(brains[1],null,1)],deploy:true});games++;}
 catch(e){exc++;if(process.env.STACK)console.log(e.stack);V('EXC',e.message.split('\n')[0],cur.tag+' '+(e.stack.split('\n')[1]||'').trim().slice(0,80));}
 if(Date.now()-t1>5000){slow++;V('SLOW',`partida lenta ${(Date.now()-t1)/1000}s`,cur.tag);}
}
const ids=Object.keys(viol).sort();let md=`# AUDITORÍA (auto-juego IA vs IA)\n\nPartidas: ${games} completadas, ${exc} con excepción, semilla ${SEED}, ${((Date.now()-t0)/1000).toFixed(0)} s.\n\n`;
if(!ids.length)md+='Sin violaciones de invariantes.\n';
for(const id of ids)md+=`## ${id} — ${viol[id].n} violaciones\n${viol[id].ex.map(e=>'- '+e).join('\n')}\n\n`;
fs.writeFileSync(root+'/AUDITORIA.md',md);console.log(md);
