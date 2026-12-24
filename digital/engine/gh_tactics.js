'use strict';
// Battle Tactics GH 2026-27 (texto: mesa_poro/reglas_GH2026-27/battle_tactics_GH2026-27.md)
const {Game}=require('./game.js');const G=require('./geom.js');const P=Game.prototype;
const CARDS=['1 Blazing Onslaught','2 Siege of Ashes','3 Flanking Firestorm','4 Smokescreen','5 Burning for Vengeance','6 Legend of the Parch','7 Scorched Earth'];
const key=g=>g.round*10+g.turn;
const ask=(g,p,name,list)=>{if(list.length<=1)return list[0];const ag=g.agents[p];const r=ag.choose?ag.choose(g,name,list,{}):null;return r&&list.includes(r)?r:list[0];};
const bd=(g)=>({cx:g.W/2,cy:g.H/2});
// geometría de unidad
const ptDist=(u,x,y)=>Math.min(...u.models.map(m=>Math.hypot(m.x-x,m.y-y)-m.r));
const inT=(g,q,m)=>g.cfg.territory(q)({x:m.x,y:m.y});
const whollyInT=(g,u,q)=>u.models.every(m=>{if(!inT(g,q,m))return false;for(let k=0;k<8;k++){const a=k*Math.PI/4;if(!g.cfg.territory(q)({x:m.x+Math.cos(a)*m.r,y:m.y+Math.sin(a)*m.r}))return false;}return true;});
const whollyOutT=(g,u,q)=>u.models.every(m=>g.cfg.distTo(q)({x:m.x,y:m.y})>=m.r-1e-9&&!inT(g,q,m));
const withinT=(g,u,q)=>u.models.some(m=>inT(g,q,m)||g.cfg.distTo(q)({x:m.x,y:m.y})<=m.r);
const dist6=(g,u,q)=>u.models.every(m=>g.cfg.distTo(q)({x:m.x,y:m.y})+m.r<=6+1e-9);
const contestsObj=(u,o)=>u.models.some(m=>G.objGapM(o,m)<=0);
const gapU=(a,b)=>G.unitGap(a,b);
// asignación de unidades distintas a elementos (emparejamiento bipartito simple)
const matchDistinct=(items,cands)=>{const used=new Set();const rec=i=>{if(i===items.length)return true;for(const u of cands(items[i])){if(used.has(u))continue;used.add(u);if(rec(i+1))return true;used.delete(u);}return false;};return rec(0);};
function checks(g,p){
 const T=g.gh.tac,o=1-p,k=key(g),mine=g.live(p),foes=g.live(o);const objs=g.objectives;const ctl=x=>x.ctrl===p;const bt=g.gh;
 const setup=u=>u.placedTurn===k;const terr=g.terrain.filter(t=>!t.faction);
 const tctl=t=>g.ghTerrainCtl(t)===p;
 const C={};
 // 1
 C['1A']=()=>[...(bt.dmgPh||new Map()).values()].some(s=>s.size>=3);
 C['1B']=()=>{const h=bt.hideout&&bt.hideout[o];return !!(h&&g.terrain.includes(h)&&tctl(h));};
 C['1C']=()=>bt.killed[o]>=2&&C['1B']();
 // 2
 C['2A']=()=>{const L=mine.filter(u=>whollyOutT(g,u,p)&&dist6(g,u,p));for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)if(gapU(L[i],L[j])<=3+1e-9)return true;return false;};
 C['2B']=()=>objs.some(x=>{if(!(ctl(x)&&g.cfg.territory(o)({x:x.x,y:x.y})))return false;const cs=mine.filter(u=>contestsObj(u,x));const A=cs.filter(u=>u.movedTurn!==k),B=cs.filter(u=>u.chargedTurn===k);return A.some(a=>B.some(b=>b!==a));});
 C['2C']=()=>{const c=bd(g);return mine.filter(u=>ptDist(u,c.cx,c.cy)<=3+1e-9&&!g.inCombat(u)).length>=3;};
 // 3
 C['3A']=()=>{const things=[...objs.filter(ctl).map(x=>({o:x})),...terr.filter(tctl).map(t=>({t}))];if(things.length<2)return false;
  const q=u=>!setup(u)&&u.models.every(m=>g.cfg.distTo(p)({x:m.x,y:m.y})-m.r>6+1e-9);
  const cand=th=>mine.filter(u=>q(u)&&(th.o?contestsObj(u,th.o):u.models.some(m=>Math.hypot(Math.max(th.t.x0-m.x,0,m.x-th.t.x1),Math.max(th.t.y0-m.y,0,m.y-th.t.y1))-m.r<=3)));
  for(let i=0;i<things.length;i++)for(let j=i+1;j<things.length;j++){if(matchDistinct([things[i],things[j]],cand))return true;}return false;};
 C['3B']=()=>{const cs=[[0,0],[g.W,0],[0,g.H],[g.W,g.H]];const q=mine.filter(u=>!setup(u)&&whollyOutT(g,u,p));return matchDistinct([0,1],(i)=>q.filter(u=>true)) && (()=>{const need=[];const ok=c=>q.filter(u=>ptDist(u,c[0],c[1])<=9+1e-9);for(let a=0;a<4;a++)for(let b=a+1;b<4;b++){const A=ok(cs[a]),B=ok(cs[b]);for(const x of A)for(const y of B)if(x!==y)return true;}return false;})();};
 C['3C']=()=>mine.filter(u=>withinT(g,u,o)).length>foes.filter(u=>withinT(g,u,o)).length&&mine.some(u=>u.kw.includes('HERO')&&whollyInT(g,u,o));
 // 4
 C['4A']=()=>objs.some(x=>ctl(x)&&foes.some(u=>contestsObj(u,x)));
 C['4B']=()=>bt.killed[p]>bt.killed[o];
 C['4C']=()=>{const L=objs.filter(x=>g.cfg.territory(o)({x:x.x,y:x.y}));return L.length>0&&L.every(ctl);};
 // 5
 const fug=()=>{const f=bt.fugitive&&bt.fugitive[o];return f&&!f.destroyed&&!f.reserve&&f.models.length?f:null;};
 C['5A']=()=>{const cx=g.W/2,cy=g.H/2,qs=[[0,0],[1,0],[0,1],[1,1]];const inQ=(u,q)=>u.models.every(m=>(m.x-m.r>=q[0]*cx-1e-9)&&(m.x+m.r<=(q[0]+1)*cx+1e-9)&&(m.y-m.r>=q[1]*cy-1e-9)&&(m.y+m.r<=(q[1]+1)*cy+1e-9));
  const c=mine.filter(u=>ptDist(u,cx,cy)>9+1e-9);return matchDistinct(qs,q=>c.filter(u=>inQ(u,q)))&&(()=>{const pick=[];const used=new Set();const rec=i=>{if(i===4)return pick.filter(setup).length<=1;for(const u of c.filter(u=>inQ(u,qs[i]))){if(used.has(u))continue;used.add(u);pick.push(u);if(rec(i+1))return true;pick.pop();used.delete(u);}return false;};return rec(0);})();};
 C['5B']=()=>{const f=fug();return !f||mine.filter(u=>!g.inCombat(u)&&gapU(u,f)<=12+1e-9).length>=3;};
 C['5C']=()=>{const f=fug();if(f)return mine.filter(u=>g.inCombat(u)&&G.withinC(u,f)).length>=3;return objs.some(x=>whollyOutObj(g,x,p)&&mine.filter(u=>contestsObj(u,x)).length>=3);};
 // 7 Scorched Earth (carta oficial de diciembre 2026, Warhammer Community): efecto de Set Ablaze = «durante el resto de la batalla has prendido fuego al objetivo»
 const inTerrOwn=x=>x.models?false:(x.cx!==undefined?g.cfg.territory(p)({x:x.cx,y:x.cy}):g.cfg.territory(p)({x:x.x,y:x.y}));
 C['7A']=()=>{const A=[...bt.ablaze[p]];return A.length>=3&&A.filter(x=>!inTerrOwn(x)).length>=2;};
 C['7B']=()=>{const pops=g.terrain.filter(t=>t.pop);return pops.length>0&&pops.every(tctl)&&!!(bt.used&&bt.used[k+':'+p]);};
 C['7C']=()=>{const need=[...objs,...terr].filter(x=>!inTerrOwn(x));return need.every(x=>bt.ablaze[p].has(x));};
 // 6
 C['6A']=()=>bt.dareOK===true;
 C['6B']=()=>{const H=mine.filter(u=>u.kw.includes('HERO'));return H.length>=2&&H.every(h=>foes.some(e=>gapU(h,e)<=9+1e-9&&g.visible(h,e,true)))&&bt.heroLost[p]===0;};
 C['6C']=()=>objs.some(x=>ctl(x)&&whollyOutObj(g,x,p)&&x._startCtrl!==p&&mine.some(u=>u.kw.includes('HERO')&&contestsObj(u,x)));
 return C;}
const whollyOutObj=(g,o,p)=>{const t=g.cfg.territory(p);for(const q of G.objOutline(o))if(t(q))return false;return !t({x:o.x,y:o.y});};
const ORDER=['A','B','C'];
const NAMES={'7A':'Smoulder','7B':'Ignite','7C':'Incinerate','1A':'Master of Arms','1B':'Break Their Defences','1C':'No Survivors','2A':'Form a Wall','2B':'Outpost Resupply','2C':'Repel the Attackers','3A':'Ambuscade','3B':'Surround the Enemy','3C':"Claim What's Yours",'4A':'Keep the Enemy Close','4B':'Feign Weakness','4C':'Execute the Plan','5A':'Search Every Inch','5B':'Quick Pursuit','5C':'Bring Them In','6A':'Daring Rescue','6B':'Command from the Front','6C':"Claim What's Yours"};
P.ghTacticsInit=function(){const g=this.gh;g.tac=[[],[]];g.ablaze=[new Set(),new Set()];g.tdone=[{},{}];g.tcount=[0,0];g.killed=[0,0];g.heroLost=[0,0];g.dmgPh=new Map();g.hideout=[null,null];g.fugitive=[null,null];
 for(const p of [this.cfg.attacker,this.cfg.defender]){const left=CARDS.slice();for(let i=0;i<2;i++){const c=(this.cfg.tacForce&&CARDS.find(x=>x[0]===this.cfg.tacForce[i]))||ask(this,p,'Battle Tactics: elige la carta '+(i+1)+' de 2',left);left.splice(left.indexOf(c),1);g.tac[p].push(c[0]);g.tdone[p][c[0]]=0;}
  this.note('table2',{title:'Battle Tactics reveladas de J'+(p+1),rows:g.tac[p].map(c=>['Carta',CARDS[+c-1]])},[0,1]);this.say(`  Battle Tactics J${p+1}: ${g.tac[p].map(c=>CARDS[+c-1]).join(' + ')}`);}
 // preparación de las cartas 1 (hideout) y 5 (fugitive)
 for(const p of [0,1]){const o=1-p;
  if(g.tac[p].includes('1')){const L=this.terrain.filter(t=>!t.faction&&this.cfg.territory(o)({x:t.cx,y:t.cy}));if(L.length){const nm=t=>t.kind+' ('+t.cx.toFixed(0)+','+t.cy.toFixed(0)+')';const c=ask(this,o,'Blazing Onslaught: elige tu hideout (terreno en tu territorio)',L.map(nm));g.hideout[p]=null;g.hideout[o]=L.find(t=>nm(t)===c)||L[0];this.note('table2',{title:'Hideout de J'+(o+1),rows:[['Terreno',c]]},[0,1]);}}
  if(g.tac[p].includes('5')){const H=this.units.filter(u=>u.owner===o&&u.kw.includes('HERO')&&!u.destroyed);if(H.length){const f=ask(this,p,'Burning for Vengeance: elige el fugitivo enemigo',H);g.fugitive[o]=f;this.note('table2',{title:'Fugitivo de J'+(o+1),rows:[['Héroe',f.name]]},[0,1]);}}}
 this.on('damaged',(gm,{unit,n})=>{if(!gm.gh||!gm.gh.dmgPh||!(n>0))return;const s=gm.gh.dmgPh.get(unit)||new Set();s.add(gm.phase);gm.gh.dmgPh.set(unit,s);});
 this.on('destroyed',(gm,{unit,src})=>{const t=gm.gh;if(!t||!t.killed)return;if(gm.active===undefined)return;t.killed[unit.owner]++;if(unit.kw.includes('HERO'))t.heroLost[unit.owner]++;
  if(src&&src.owner!==unit.owner&&gm.phase==='combat'&&gm._combatAtk&&gm._combatAtk.att===src&&gm._combatAtk.tgt===unit&&src.chargedTurn===gm.round*10+gm.turn&&t.startCombat&&t.startCombat.has(unit))t.dareOK=true;});};
P.ghTacticsTurnStart=function(p){const t=this.gh;if(!t.tac)return;t.killed=[0,0];t.heroLost=[0,0];t.dmgPh=new Map();t.dareOK=false;t.startCombat=new Set(this.live().filter(u=>this.inCombat(u)));};
// final del turno de p: completar tácticas (hasta 1 por carta, 2 por turno); devuelve VP
P.ghTacticsScore=function(p){const g=this.gh;if(g.tac)this.ghSetAblaze(p);if(!g.tac||this._seized===p)return 0;const C=checks(this,p);let vp=0;
 for(const c of g.tac[p]){const n=g.tdone[p][c];if(n>=3)continue;const id=c+ORDER[n];let ok=false;try{ok=!!C[id]();}catch(e){if(e&&e.d&&e.message==='need')throw e;ok=false;if(!P._tacErr){P._tacErr=1;console.error("TACERR",id,e.message,e.stack.split("\n").slice(1,9).join("|"));}}
  if(ok){g.tdone[p][c]=n+1;g.tcount[p]++;vp+=5;this.note('table2',{title:'Battle Tactic completada',rows:[['Jugador','J'+(p+1)],['Táctica',NAMES[id]],['VP','+5']]},[0,1]);this.say(`  Battle Tactic J${p+1}: ${NAMES[id]} (+5)`);}}
 return vp;};
// «combat attack» (Core: ataque hecho con armas cuerpo a cuerpo): se marca mientras se aplica el daño de un ataque melee (6A Daring Rescue)
// Scorched Earth · SET ABLAZE (Once Per Turn (Army), End of Your Turn). Declare: elige hasta 3 unidades amigas que no hayan usado una habilidad ATTACK este turno (como mucho 1 desplegada este turno); cada una elige como objetivo 1 elemento de terreno NO FACTION u objetivo que esté disputando. Effect: durante el resto de la batalla has prendido fuego a cada objetivo.
const terrC=(u,t)=>u.models.some(m=>Math.hypot(Math.max(t.x0-m.x,0,m.x-t.x1),Math.max(t.y0-m.y,0,m.y-t.y1))-m.r<=3);
P.ghSetAblaze=function(p){const g=this.gh;if(!g.tac||!g.ablaze||!g.tac[p].includes('7'))return;const k=key(this);if(g._ablK===k+':'+p)return;g._ablK=k+':'+p;
 const terr=this.terrain.filter(t=>!t.faction);const tl=t=>(t.kind||'Terreno')+' ('+t.cx.toFixed(0)+','+t.cy.toFixed(0)+')';const ol=o=>'Objetivo ('+o.x.toFixed(0)+','+o.y.toFixed(0)+')';
 const cand=this.live(p).filter(u=>u._atkTurn!==k).map(u=>({u,T:[...this.objectives.filter(o=>contestsObj(u,o)).map(o=>({o,l:ol(o)})),...terr.filter(t=>terrC(u,t)).map(t=>({o:t,l:tl(t)}))]})).filter(c=>c.T.length);if(!cand.length)return;
 const chosen=[];let setups=0;
 for(let i=0;i<3;i++){const opts=[];for(const c of cand){if(chosen.some(x=>x.u===c.u))continue;if(c.u.placedTurn===k&&setups>=1)continue;for(const t of c.T)opts.push({c,t,l:c.u.name+' → '+t.l});}
  if(!opts.length)break;const labels=opts.map(x=>x.l).concat(['Terminar: no prender más']);const ag=this.agents[p];const r=ag.choose?ag.choose(this,'Set Ablaze: elige unidad y objetivo ('+(i+1)+' de 3)',labels,{}):labels[0];const j=labels.indexOf(r);if(j<0||j>=opts.length)break;
  const x=opts[j];chosen.push({u:x.c.u,t:x.t});if(x.c.u.placedTurn===k)setups++;g.ablaze[p].add(x.t.o);}
 if(chosen.length){this.note('table2',{title:'Set Ablaze (Scorched Earth)',rows:chosen.map(x=>[x.u.name,x.t.l])},[0,1]);this.say(`  Set Ablaze J${p+1}: ${chosen.map(x=>x.u.name+' → '+x.t.l).join('; ')} (en llamas: ${g.ablaze[p].size})`);}};
{const oa=P.attack,od=P.applyDamage;P.attack=function(att,tgt,mode){if(att)att._atkTurn=key(this);this._lastAtk={att,tgt,mode};return oa.apply(this,arguments);};
 P.applyDamage=function(tgt,pool,src){const la=this._lastAtk;const prev=this._combatAtk;this._combatAtk=la&&la.tgt===tgt&&la.att===src&&la.mode==='melee'?la:null;try{return od.apply(this,arguments);}finally{this._combatAtk=prev;}};}
module.exports={CARDS,checks};
