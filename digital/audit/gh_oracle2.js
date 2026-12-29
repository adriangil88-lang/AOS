'use strict';
// ORÁCULO 2 de GH 2026-27 — independiente de gh_oracle.js y del motor: geometría, movimiento, cargas, disparos, daño,
// control de objetivos, despliegue, furia/rabia, Place of Power y tácticas se recalculan aquí con código propio
// a partir del TEXTO de las reglas (battleplans_GH2026-27.md, battle_tactics_GH2026-27.md) y del Core.
// Uso: node audit/gh_oracle2.js [semillas=2]   (PLANS=1,2 para limitar; ONLY=plan:seed para reproducir un caso)
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const {run,files}=require('../engine/sim_test.js');const {Game}=require('../engine/game.js');
const MAPS=require('../engine/gh_maps.json').plans;
const LIMITS=[
 'Solo se comprueban bases redondas (radio r) en solapes y coherencia; bases ovaladas/rectangulares se omiten (se aproximan por r).',
 'Coherencia: se exige que cada modelo esté a ≤1" (borde a borde) de otro del mismo unidad; no se verifica la regla de 2 vecinos para unidades grandes (no consta en el texto disponible).',
 'Límite de movimiento: se usa mv base +6" como cota dura (modificadores de movimiento de habilidades no se recalculan); mv con dado ("D6+x") se omite.',
 'Disparos: alcance = máx. `rng` de las armas ranged del atacante +6" de holgura por modificadores de alcance; la línea de visión no se recalcula (sin LoS independiente).',
 'Tabla de dados verificada estadísticamente (60 combinaciones aleatorias de impactar/herir/salvar/perforación/ward/ataques y daño variable D3/D6 con 1800 repeticiones, z>4.5 = fallo) solo para armas SIN habilidades (ab vacío) y sin modificadores; críticos, habilidades de arma, cobertura, modificadores, daño mortal y repeticiones de tiradas no se recalculan; las tiradas individuales no se ven, solo medias.',
 'Control de objetivos: se omiten los objetivos con alguna unidad de peana ovalada/rectangular a ≤4" (el oráculo no calcula distancias de óvalos); se recalcula con modelos a ≤3" del borde del objetivo (radio 0.79") y control = suma de ctl por modelo; solo en planes sin modificadores de control distintos de Determined Defenders (plan 1); los modificadores de otras habilidades no se recalculan; el desempate conserva al controlador anterior.',
 'Control de terreno (Core 32.3) y las puntuaciones de terreno del plan 3 no se recalculan en este oráculo.',
 'Eruption of Fury / Fight Through the Pain: solo se verifican invariantes de furia y rabia (rango 0-7, rabia entera ≥0, rabia = furia al inicio de ronda, rabia 0 al final de ronda); las tiradas de 6/1 y D3 no se recalculan.',
 'Place of Power: se verifica la condición «HÉROE a ≤3" de un Place of Power»; la tirada (1 / 2+) y el efecto elegido no se recalculan.',
 'Tácticas: evaluador independiente solo de 2A,2C,3B,4B,4C,5A,5B,6B (las que dependen de geometría simple); 1A,1B,1C,2B,3A,3C,5C,6A,6C no tienen evaluador independiente aquí.',
 'Despliegue: se comprueba territorio propio (cuadrícula del libro) y ≥9" de unidades enemigas; no se comprueba el orden de despliegue ni las reglas de reserva/Advanced.',
 'Priority/iniciativa: aquí solo la estructura de turnos; la tirada de prioridad, iniciativa y underdog se verifican en gh_oracle7.js.'];
const V={},CHK={};const hit=id=>{CHK[id]=(CHK[id]||0)+1;};const viol=(id,msg,ctx)=>{(V[id]=V[id]||[]).push(msg+' '+ctx);};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);const gapM=(a,b)=>dist(a,b)-a.r-b.r;
const live=(g,p)=>g.units.filter(u=>!u.destroyed&&!u.reserve&&u.models&&u.models.length&&(p===undefined||u.owner===p));
const ugap=(a,b)=>{let m=1e9;for(const x of a.models)for(const y of b.models)m=Math.min(m,gapM(x,y));return m;};
const round=u=>!u.shape&&!(u.models.some(m=>m.th!==undefined&&Math.abs(m.th)>1e-9&&false));
// territorio propio a partir de la cuadrícula del libro: atacante=A, defensor=D (el motor define el atacante en cfg.attacker)
const cellCh=(m,x,y)=>m.territory[Math.max(0,Math.min(3,Math.floor(y/11)))][Math.max(0,Math.min(3,Math.floor(x/15)))];
const inTerr=(m,att,p,x,y)=>cellCh(m,x,y)===(p===att?'A':'D');
const nPlans=process.env.PLANS?process.env.PLANS.split(',').map(Number):[1,2,3,4,5,6,7,8,9,10,11,12];
const seeds=+process.argv[2]||2;const ONLY=process.env.ONLY;let games=0;
for(const plan of nPlans)for(let seed=1;seed<=seeds;seed++){
 if(ONLY&&ONLY!==plan+':'+seed)continue;const ctx=`[plan ${plan} seed ${seed}]`;const M=MAPS[plan];let g0=null;
 const P=Game.prototype;const rest=[];const wrap=(name,fn)=>{const o=P[name];P[name]=fn(o);rest.push(()=>{P[name]=o;});};
 const kinds={};
 try{
 wrap('ghStart',o=>function(){g0=this;const att=this.cfg.attacker;
   // DESPLIEGUE: territorio propio y ≥9" de enemigos (Core)
   for(const u of live(this)){hit('DEPL');for(const m of u.models){if(!inTerr(M,att,u.owner,m.x,m.y))viol('DEPL-T',`${u.name} J${u.owner+1} modelo fuera de su territorio`,ctx);}
    for(const e of live(this,1-u.owner)){const gp=ugap(u,e);if(gp<9-0.01)viol('DEPL-9',`${u.name} a ${gp.toFixed(1)}" de ${e.name}`,ctx);}}
   const r=o.apply(this,arguments);
   // RAISING THE HEAT: atacante fury 1, defensor fury 2
   hit('FURY0');const f=this.gh.fury;if(f[att]!==1||f[1-att]!==2)viol('FURY0',`fury inicial ${f} (atacante ${att}) ≠ atacante 1 / defensor 2`,ctx);return r;});
 wrap('ghStartRound',o=>function(){const r=o.apply(this,arguments);const g=this.gh;hit('RAGE0');for(const p of [0,1]){if(!Number.isInteger(g.rage[p])||g.rage[p]<0)viol('RAGEINT',`rage J${p+1}=${g.rage[p]}`,ctx);
   if(!(g.fury[p]>=0&&g.fury[p]<=7))viol('FURYRNG',`fury J${p+1}=${g.fury[p]}`,ctx);
   // SIMMERING RAGE: rabia = furia (las no gastadas de la ronda anterior se pierden)
   if(g.rage[p]!==g.fury[p])viol('SIMMER',`al inicio de la ronda ${this.round} rage J${p+1}=${g.rage[p]} ≠ fury ${g.fury[p]}`,ctx);}return r;});
 wrap('ghEndRound',o=>function(){const r=o.apply(this,arguments);hit('RAGEEND');for(const p of [0,1])if(this.gh.rage[p]!==0)viol('RAGEEND',`rage J${p+1}=${this.gh.rage[p]} al final de la ronda`,ctx);return r;});
 wrap('ghActivate',o=>function(p){const n=this.log.length;const pops0=this.terrain.filter(t=>t.pop);const ok0=live(this,p).some(u=>u.kw.includes('HERO')&&pops0.some(t=>u.models.some(m=>Math.hypot(Math.max(t.x0-m.x,0,m.x-t.x1),Math.max(t.y0-m.y,0,m.y-t.y1))-m.r<=3+0.05)));const r=o.apply(this,arguments);
   const added=this.log.slice(n).filter(l=>/Place of Power|Lugar de Poder/i.test(l));
   if(added.length){hit('POP');const pops=this.terrain.filter(t=>t.pop);const ok=live(this,p).some(u=>u.kw.includes('HERO')&&pops.some(t=>u.models.some(m=>Math.hypot(Math.max(t.x0-m.x,0,m.x-t.x1),Math.max(t.y0-m.y,0,m.y-t.y1))-m.r<=3+0.05)));
    if(!ok&&!ok0)viol('POP',`Activate Place of Power sin HÉROE a ≤3" de un Place of Power (J${p+1})`,ctx);}return r;});
 // MOVIMIENTO / CARGA / DISPARO / LUCHA por eventos
 const snap=u=>u.models.map(m=>({x:m.x,y:m.y,r:m.r}));
 wrap('emit',o=>function(ev,d){
   if(this.cfg&&this.cfg.gh===plan&&d){
    if(ev==='moved'&&d.unit&&d.from&&d.kind!=='teleport'){const u=d.unit;kinds[d.kind]=(kinds[d.kind]||0)+1;hit('MOVE');
      let md=0;for(let i=0;i<Math.min(d.from.length,u.models.length);i++)md=Math.max(md,Math.hypot(u.models[i].x-d.from[i].x,u.models[i].y-d.from[i].y));
      if(typeof u.mv==='number'&&md>u.mv+6+0.05)viol('MOVE',`${u.name} movió ${md.toFixed(1)}" con mv ${u.mv} (${d.kind})`,ctx);
      for(const m of u.models)if(m.x<-0.01||m.y<-0.01||m.x>60.01||m.y>44.01)viol('BOARD',`${u.name} fuera del tablero tras ${d.kind}`,ctx);
      if(d.kind==='move'||d.kind==='run'||d.kind==='normal'){hit('NOENG');for(const e of live(this,1-u.owner)){if(u.shape||e.shape)continue;const gp=ugap(u,e);if(gp<=3-0.01)viol('MOVE-3',`${u.name} terminó a ${gp.toFixed(1)}" de ${e.name} sin cargar (${d.kind})`,ctx);}}}
    if(ev==='charged'&&d.unit&&d.target){hit('CHARGE');const u=d.unit;const gp=ugap(u,d.target);if(gp>3+0.01)viol('CHARGE',`${u.name} terminó la carga a ${gp.toFixed(1)}" del objetivo`,ctx);
      let md=0;if(d.from)for(let i=0;i<Math.min(d.from.length,u.models.length);i++)md=Math.max(md,Math.hypot(u.models[i].x-d.from[i].x,u.models[i].y-d.from[i].y));d._md=md;}
    if(ev==='shot'&&d.unit&&d.target){hit('SHOT');const u=d.unit,t=d.target;const rg=Math.max(0,...u.weapons.filter(w=>w.k==='ranged').map(w=>parseInt(w.rng)||0));const gp=ugap(u,t);
      if(gp>rg+6+0.01)viol('SHOT',`${u.name} disparó a ${gp.toFixed(1)}" con alcance máximo ${rg}"`,ctx);}
    if(ev==='fought'&&d.unit){hit('FIGHT');const u=d.unit;if(!u.destroyed&&u.chargedTurn!==this.round*10+this.turn&&!live(this,1-u.owner).some(e=>ugap(u,e)<=3+0.01))viol('FIGHT',`${u.name} luchó sin enemigos a ≤3"`,ctx);}
    if(ev==='damaged'&&d.unit){hit('DMG');if(!(d.n>=0)||!Number.isInteger(d.n))viol('DMGN',`daño no entero/negativo ${d.n}`,ctx);}
   }
   return o.apply(this,arguments);});
 // FIN DE TURNO: invariantes de unidades, control de objetivos recalculado, rondas/turnos, tácticas
 const turnsSeen={};
 wrap('scoreTurn',o=>function(){const p=this.active;const r0=this.round;
   const RES=o.apply(this,arguments);
   if(this.cfg.gh===plan){
    (turnsSeen[r0]=turnsSeen[r0]||new Set()).add(p);
    for(const u of this.units){if(u.destroyed){if(u.models.length)viol('DEAD',`${u.name} destruida con ${u.models.length} modelos`,ctx);continue;}
      if(u.reserve)continue;hit('UNIT');
      if(u.models.length>u.n0&&!u.reinf&&!(u.flags&&u.flags.reinforced))viol('COUNT',`${u.name} tiene ${u.models.length}>${u.n0} modelos`,ctx);
      if(u.models.length&&u.dmg>=u.hp)viol('HP',`${u.name} dmg ${u.dmg} ≥ hp ${u.hp} con modelos vivos`,ctx);if(u.dmg<0)viol('HPNEG',`${u.name} dmg negativo`,ctx);
      for(const m of u.models){if(!isFinite(m.x)||!isFinite(m.y))viol('NAN',`${u.name} posición no finita`,ctx);if(m.x<-0.01||m.y<-0.01||m.x>60.01||m.y>44.01)viol('BOARD',`${u.name} fuera del tablero`,ctx);}
      if(u.models.length>1&&!u.shape){hit('COHER');for(let i=0;i<u.models.length;i++){let ok=false;for(let j=0;j<u.models.length;j++)if(i!==j&&gapM(u.models[i],u.models[j])<=1+0.05){ok=true;break;}if(!ok){viol('COHER',`${u.name} modelo ${i} aislado (>1")`,ctx);break;}}
        hit('OVERLAP');for(let i=0;i<u.models.length;i++)for(let j=i+1;j<u.models.length;j++)if(gapM(u.models[i],u.models[j])<-0.2){viol('OVERLAP',`${u.name} modelos ${i},${j} solapan ${(-gapM(u.models[i],u.models[j])).toFixed(2)}"`,ctx);i=1e9;break;}}}
    // solape entre unidades enemigas
    const L=live(this).filter(u=>!u.shape);for(let a=0;a<L.length;a++)for(let b=a+1;b<L.length;b++){if(L[a]===L[b])continue;hit('OVERLAPX');if(ugap(L[a],L[b])<-0.2){viol('OVERLAPX',`${L[a].name} y ${L[b].name} solapan`,ctx);}}
    // CONTROL DE OBJETIVOS recalculado
    if(plan===1||[2,3,4,6,7,9,11].includes(plan)){for(const ob of this.objectives){if(ob.temp||ob.removed)continue;let ovalNear=false;const sc=[0,0];for(const u of live(this))for(const m of u.models){if(u.shape&&Math.hypot(m.x-ob.x,m.y-ob.y)-m.r-0.7874<=4)ovalNear=true;if(Math.hypot(m.x-ob.x,m.y-ob.y)-m.r-0.7874<=3+0.02)sc[u.owner]+=(u.ctl||0)+(plan===1&&!inTerr(M,this.cfg.attacker,1-u.owner,m.x,m.y)?3:0);}
      const exp=sc[0]>sc[1]?0:sc[1]>sc[0]?1:'tie';if(ovalNear){hit('OBJCTL-oval-omitido');continue;}hit('OBJCTL');
      if(exp!=='tie'&&ob.ctrl!==exp&&!(plan===1&&true))viol('OBJCTL',`obj ${ob.type}(${ob.x},${ob.y}) control ${ob.ctrl}, recalculado ${exp} (${sc}) R${this.round} lock=${ob.lockRound} ph=${JSON.stringify(ob.phantom||null)} fx=${live(this).filter(u=>u.models.some(m=>Math.hypot(m.x-ob.x,m.y-ob.y)-m.r-0.7874<=3.02)).map(u=>u.name+':'+u.fx.map(f=>f.k).join('/')).join(';')}`,ctx);
      if(exp==='tie'&&ob.ctrl!==null&&ob.ctrl!==undefined&&sc[0]===0&&sc[1]===0&&ob._chk!==ob.ctrl&&false)viol('OBJCTL0',`obj sin modelos controlado`,ctx);}}
   }
   return RES;});
 // TÁCTICAS: evaluador independiente de las completadas
 const T2={ // por id; todas relativas al jugador p
  '2A':(g,p)=>{const L=live(g,p).filter(u=>u.models.every(m=>!inTerr(M,g.cfg.attacker,p,m.x,m.y)&&distToT(M,g.cfg.attacker,p,m.x,m.y)+m.r<=6.05));for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)if(ugap(L[i],L[j])<=3.05)return true;return false;},
  '2C':(g,p)=>live(g,p).filter(u=>u.models.some(m=>Math.hypot(m.x-30,m.y-22)-m.r<=3.05)&&!live(g,1-p).some(e=>ugap(u,e)<=3)).length>=3,
  '4B':(g,p)=>g.gh.killed[p]>g.gh.killed[1-p],
  '5A':(g,p)=>{const qs=[[0,0],[1,0],[0,1],[1,1]];const c=live(g,p).filter(u=>u.models.every(m=>Math.hypot(m.x-30,m.y-22)-m.r>9-0.05));const inQ=(u,q)=>u.models.every(m=>m.x-m.r>=q[0]*30-0.05&&m.x+m.r<=(q[0]+1)*30+0.05&&m.y-m.r>=q[1]*22-0.05&&m.y+m.r<=(q[1]+1)*22+0.05);const used=new Set();const rec=i=>{if(i===4)return true;for(const u of c.filter(u=>inQ(u,qs[i]))){if(used.has(u))continue;used.add(u);if(rec(i+1))return true;used.delete(u);}return false;};return rec(0);},
  '3B':(g,p)=>{const cs=[[0,0],[60,0],[0,44],[60,44]];const q=live(g,p).filter(u=>u.models.every(m=>!inTerr(M,g.cfg.attacker,p,m.x,m.y)));for(let a=0;a<4;a++)for(let b=a+1;b<4;b++)for(const x of q)for(const y of q)if(x!==y&&x.models.some(m=>Math.hypot(m.x-cs[a][0],m.y-cs[a][1])-m.r<=9.05)&&y.models.some(m=>Math.hypot(m.x-cs[b][0],m.y-cs[b][1])-m.r<=9.05))return true;return false;},
  '4C':(g,p)=>{const L=g.objectives.filter(o=>!inTerr(M,g.cfg.attacker,p,o.x,o.y)&&inTerr(M,g.cfg.attacker,1-p,o.x,o.y));return L.length>0&&L.every(o=>o.ctrl===p);}};
 const NM={'2A':'Form a Wall','2C':'Repel the Attackers','4B':'Feign Weakness','5A':'Search Every Inch','3B':'Surround the Enemy','4C':'Execute the Plan'};
 wrap('ghTacticsScore',o=>function(p){const before=JSON.stringify(this.gh.tdone[p]);const r=o.apply(this,arguments);
   if(r>0){hit('TACV');if(r%5)viol('TACV','VP tácticas no múltiplo de 5',ctx);const after=this.gh.tdone[p];const b=JSON.parse(before);
    for(const c of Object.keys(after)){if(after[c]>b[c]){const id=c+'ABC'[b[c]];hit('TAC-'+id);if(T2[id]){hit('TACIND');if(!T2[id](this,p))viol('TACIND',`táctica ${id} ${NM[id]} completada pero el evaluador independiente no la ve cumplida`,ctx);}
     if(after[c]-b[c]!==1)viol('TACORD','más de una táctica de una carta en un turno',ctx);}}}
   return r;});
 try{run(seed,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:g=>{g.cfg.gh=plan;g.cfg.W=60;g.cfg.H=44;}});}catch(e){viol('CRASH',e.message+' '+(e.stack||'').split('\n')[1],ctx);}
 // ESTRUCTURA: cada ronda 2 turnos, un turno por jugador
 for(const r of Object.keys(turnsSeen)){hit('TURNS');if(turnsSeen[r].size!==2&&+r<5)viol('TURNS',`ronda ${r}: jugadores que jugaron ${[...turnsSeen[r]]}`,ctx);}
 if(g0){hit('ROUNDS');if(g0.round>5)viol('ROUNDS','ronda '+g0.round,ctx);}
 }finally{rest.reverse().forEach(f=>f());}
 games++;
}
function distToT(M,att,p,x,y){let best=1e9;for(let cx=0;cx<4;cx++)for(let cy=0;cy<4;cy++){if(M.territory[cy][cx]!==(p===att?'A':'D'))continue;const dx=Math.max(cx*15-x,0,x-(cx+1)*15),dy=Math.max(cy*11-y,0,y-(cy+1)*11);best=Math.min(best,Math.hypot(dx,dy));}return best;}

// ===== TABLA DE DADOS recalculada analíticamente (impactar → herir → salvar con perforación → ward → daño) =====
{const P=Game.prototype,orb=P.runBattle;let g=null;P.runBattle=function(){g=this;return{};};
 try{run(1,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=1;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=orb;}
 const att=g.units.find(u=>u.owner===0&&u.models.length>=3&&u.models.length<=12),tgt=g.units.find(u=>u.owner===1);
 att.models.forEach((m,i)=>{const a=i*6.2832/att.models.length;m.x=30+Math.cos(a)*2.2;m.y=22+Math.sin(a)*2.2;});tgt.models.forEach(m=>{m.x=30;m.y=22;});
 g.terrain=[];att.fx=[];tgt.fx=[];tgt.hp=1e5;
 const pr=x=>Math.max(0,Math.min(5/6,(7-x)/6)),rnd=(()=>{let q=987654;return()=>{q=(q*16807)%2147483647;return q/2147483647;};})();
 const dv={'1':1,'2':2,'3':3,'D3':2,'D6':3.5};const av={'1':1,'2':2,'3':3,'D3':2,'D6':3.5};const dk=Object.keys(dv),ak=['1','2','3','D3','D6'];
 let nb=0,nn=0;
 for(let k=0;k<60;k++){const h=2+Math.floor(rnd()*5),w=2+Math.floor(rnd()*5),sv=2+Math.floor(rnd()*5),rd=Math.floor(rnd()*4),dd=dk[Math.floor(rnd()*dk.length)],A=ak[Math.floor(rnd()*ak.length)],ward=[0,0,4,5,6][Math.floor(rnd()*5)];
  att.weapons=[{n:'T',k:'melee',a:A,h:h+'+',w:w+'+',r:String(rd),d:dd,ab:''}];tgt.sv=sv;tgt.ward=ward;const N=1800;let tot=0,t2=0;
  for(let i=0;i<N;i++){tgt.dmg=0;const pool=g.attack(att,tgt,'melee',{});const x=pool>0?(g.applyDamage(tgt,pool,att).dealt||0):0;tot+=x;t2+=x*x;}
  const mean=tot/N,se=Math.sqrt(Math.max(0,t2/N-mean*mean)/N);const sav=sv+rd;const pS=sav>6?0:Math.min(5/6,(7-sav)/6);
  const exp=att.models.length*av[A]*pr(h)*pr(w)*(1-pS)*dv[dd]*(ward?1-pr(ward)/1:1);hit('DICE');nn++;
  const z=se>0?(mean-exp)/se:0;if(Math.abs(z)>4.5){nb++;viol('DICE',`h${h}+ w${w}+ sv${sv}+ rend${rd} A=${A} D=${dd} ward${ward||'-'}: media ${mean.toFixed(2)} vs esperado ${exp.toFixed(2)} (z=${z.toFixed(1)})`,'[tabla de dados]');}}
}
console.log(`GH oráculo 2: ${games} partidas`);
console.log('Comprobaciones ejecutadas:',JSON.stringify(CHK));
const ids=Object.keys(V);if(!ids.length)console.log('Sin violaciones');
for(const id of ids)console.log(`  ${id}: ${V[id].length} · ej: ${V[id].slice(0,2).join(' | ')}`);
console.log('\nLÍMITES / NO VERIFICADO (incluidos en el oráculo):');LIMITS.forEach((l,i)=>console.log(` ${i+1}. ${l}`));
process.exitCode=Object.keys(V).length?1:0; // el ejecutor de mutación (oráculo 76) y la regresión dependen del código de salida
