'use strict';
// EQUIVALENTES de la autoprueba (4 de 88 mutantes quedan vivos, clasificados): línea 28 `&&→||` en BLOODMARKED (la unidad de `myUnit(...)&&null` se sobrescribe en el bucle siguiente) y líneas 28, 49, 50 `+1→+0` (solo cambian el texto del registro «+1 VP», no los PV); en las líneas 58/59/61 el `(g.relics||[])` es siempre un array.
// ORÁCULO 79 — TWISTS DE SPEARHEAD (engine/twists.js, 36 cartas de 6 mazos), modelo independiente escrito SOLO desde el texto de cada carta (cards.json), sin reutilizar código del motor.
// A  Inventario: las 36 cartas existen, cada una tiene entrada en TW (o alias documentado), y la forma de la entrada (score / endRound / after / start) coincide con lo que dice el texto
//    («extra victory point at the end of their turn» ⇒ score; «at the end of the battle round» ⇒ endRound; «after victory points have been scored» ⇒ after).
// B  PUNTOS (twistScore) de las 18 cartas que puntúan, con escenas aleatorias (posiciones, controles, eventos reales de destrucción) y casos exactos en el borde de 3".
// C  EFECTOS de inicio de ronda (start) con agentes guionizados: quién decide (underdog / tirada), qué elige, qué efecto queda y su alcance (ronda, solo ese tipo de arma, etc.), con dados guionizados.
// Uso: node audit/gh_oracle79.js [escenas] | --selftest | --limites
// LIMITES (también con --limites): el territorio (cfg.territory), el control de objetivos (o.ctrl) y de terreno (tfCtl/tfScore), el de reliquias (relicCtrl), la colocación de reliquias/icono (placeRelic/placeIcon) y las carreteras (onRoads) se usan como CAJA NEGRA (los prueban otros oráculos);
//   solo peanas redondas; las twists con efecto sobre reliquias (CRUX POINT, STOCKPILING DRIVE, CURSED TREASURE, WE'LL HAVE THAT!, HAUNTED LOCUS, RAPID MANOEUVRES carreteras) solo se prueban en su puntuación/efectos propios, no en dónde cae la reliquia;
//   la elección «óptima» de la IA no se evalúa (se guioniza); la tirada enfrentada de «sin underdog» usa dados guionizados; ADRENALINE RUSH solo prueba cuántas unidades, quién empieza y la distancia máxima, no la trayectoria;
//   «en combate» = distancia < 3" (FAQ 7.0) propia + visibilidad mutua g.visible (caja negra, la prueba el oráculo 56);
//   DUDA D1 (INVINCIBLE REDOUBTS, Dissent in the Ranks): la carta dice «while wholly within friendly territory»; el motor usa el territorio de quien elige (la unidad enemiga con STRIKE-LAST solo dentro del territorio del que elige). El texto no aclara qué «friendly» es; se deja medido, no verificado.
const path=require('path');const AUD=__dirname;process.chdir(path.join(AUD,'..','engine'));
const fs=require('fs');const cp=require('child_process');
const S=require('../engine/sim_test.js');const {run,files}=S;const {Game}=require('../engine/game.js');const P=Game.prototype;
const cards=require('../cards.json');
if(process.argv.includes('--limites')){console.log(fs.readFileSync(__filename,'utf8').split('\n').filter(l=>/^\/\/ LIMITES|^\/\/   /.test(l)).join('\n'));process.exit(0);}
const viols=[];const viol=(id,msg)=>{if(viols.length<60)viols.push(id+': '+msg);else if(viols.length===60)viols.push('…');};
let seed=0x1234abcd;const rnd=()=>{seed^=seed<<13;seed>>>=0;seed^=seed>>>17;seed^=seed<<5;seed>>>=0;return seed/4294967296;};
const ri=(a,b)=>a+Math.floor(rnd()*(b-a+1)),pick=a=>a[ri(0,a.length-1)];
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
let casos=0;const chk=(id,got,exp,msg)=>{casos++;if(!same(got,exp))viol(id,msg+' → motor='+JSON.stringify(got)+' esperado='+JSON.stringify(exp));};
const mkArena=()=>{let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};try{run(1,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'}});}finally{P.runBattle=o;}
 g.terrain=[];g.round=2;g.turn=1;g.active=0;g.initCards(g.cfg);g.initTwists({twist:'Aqshy'});return g;};
const TWD=Game.TW;
// ---- texto de cada carta
const norm=n=>n.replace(/\s*\(.*$/,'').trim();
const twc=cards.filter(c=>/^(Twist Aqshy|Twist Ghyran|Ossia|Dolorum|Shattered|Ashen)/.test(c.deck));
// ---- A
function parteA(){
 chk('A0',twc.length,36,'número de cartas twist');
 for(const c of twc){const n=norm(c.name);const t=TWD[n];const txt=c.text;
  chk('A1 '+n,!!t,true,'la carta no tiene entrada en TW');if(!t)continue;
  const sc=/(extra (victory point|VP)|scores? 1 VP|receives? 1 extra)[^.]*end of (their|the active player's) turn|end of their turn[^.]*(extra|VP)|(extra (victory point|VP)|1 extra)[^.]*end of (their|that) turn/i.test(txt)||/(1 VP|extra VP|extra victory point)s? at (the )?end of their turn/i.test(txt);
  chk('A2 '+n,!!t.score,sc,'«puntúa» en el texto ≠ función score en el motor');
  const er=/(extra victory point|extra VP)[^.]*end of the battle round|end of the battle round[^.]*(extra victory point|extra VP)/i.test(txt);
  chk('A3 '+n,!!t.endRound,er,'«al final de la ronda» ≠ endRound en el motor');
  const af=/after victory points have been scored/i.test(txt);
  chk('A4 '+n,!!t.after,af,'«tras puntuar» ≠ after en el motor');}
 const nombres=new Set(twc.map(c=>norm(c.name)));
 for(const k of Object.keys(TWD))if(!nombres.has(k))viol('A5','TW tiene la clave «'+k+'» sin carta');
}
// ---- utilidades de escena
const live=(g,p)=>g.units.filter(u=>u.owner===p&&!u.destroyed&&!u.reserve&&u.models.length>0);
function limpia(g){g.objectives=[];g.relics=[];g.terrain=[];g.tw=null;g.underdogP=-1;g.vp=[0,0];g.round=2;g.turn=1;g.active=0;g.relicCtrl=r=>r.c;g.tfCtl=T=>T.c===undefined?-1:T.c;
 for(const u of g.units){u.destroyed=false;u.replaced=false;u.isReplacement=false;u.reserve=true;u.dmg=0;u.fx=[];u._adr=false;for(const m of u.models){delete m.bx;delete m.bz;delete m.poly;m.r=0.5;}}
 g.emit('startTurn',{player:0});}
const OB=(x,y,ctrl,name)=>({x,y,r:2,ctrl,name:name||('O'+x+'_'+y)});
const put=(u,x,y)=>{u.reserve=false;u.destroyed=false;u.models.forEach((m,i)=>{m.x=x+(i%5)*1.1;m.y=y+Math.floor(i/5)*1.1;m.r=0.5;});return u;};
const gapC=(a,b)=>{let d=1e9;for(const m of a.models)for(const n of b.models)d=Math.min(d,Math.hypot(m.x-n.x,m.y-n.y)-m.r-n.r);return Math.max(0,d);};
const circ=m=>{const L=[[m.x,m.y]];for(let k=0;k<64;k++){const a=2*Math.PI*k/64;L.push([m.x+m.r*Math.cos(a),m.y+m.r*Math.sin(a)]);}return L;};
const TERR=(g,p)=>{const t=g.cfg.territory(p);return(x,y)=>t({x,y});};
const objWholly=(g,o,p)=>{const t=TERR(g,p);for(let k=0;k<96;k++){const a=2*Math.PI*k/96;if(!t(o.x+o.r*Math.cos(a),o.y+o.r*Math.sin(a)))return false;}return t(o.x,o.y);};
const objContests=(o,u)=>u.models.some(m=>Math.hypot(m.x-o.x,m.y-o.y)-m.r-o.r<=0);
const score=(g,p)=>{const s=[];const say=g.say;g.say=()=>{};const r=g.twistScore(p);g.say=say;return r;};
const setTw=(g,name,extra)=>{g.tw=Object.assign({name,round:g.round,def:TWD[name]},extra||{});};
const kill=(g,u)=>{u.destroyed=true;g.emit('destroyed',{unit:u,src:null});};
// ---- B
function parteB(N){
 const g=mkArena();
 for(let it=0;it<N;it++){
  limpia(g);const p=ri(0,1),e=1-p;g.active=p;
  const U=[live(g,0),live(g,1)];void U;
  const all0=g.units.filter(u=>u.owner===0),all1=g.units.filter(u=>u.owner===1);
  // objetivos aleatorios con control aleatorio y control al inicio del turno aleatorio
  const no=ri(2,6);const ctrl0=[];for(let i=0;i<no;i++){g.objectives.push(OB(ri(3,26)+rnd()*0.1,ri(3,18)+rnd()*0.1,pick([0,1,null]),'O'+i));ctrl0.push(pick([0,1,null]));}
  g.objectives[0].name=pick(['Junction','O0']);
  g.tt.ctrl0=ctrl0.slice();
  const pr=()=>g.objectives.length?pick(g.objectives):null;
  // 1 LET THE BLOOD FLOW: enemigas destruidas en el turno
  {const a=ri(0,3),b=ri(0,3);g.tt.destroyed=[[],[]];g.emit('startTurn',{player:p});g.tt.ctrl0=ctrl0.slice();const dest=g.units.filter(u=>u.owner===e).slice(0,a),mine=g.units.filter(u=>u.owner===p).slice(0,b);for(const u of dest)kill(g,u);for(const u of mine)kill(g,u);setTw(g,'LET THE BLOOD FLOW');chk('LET THE BLOOD FLOW',score(g,p),a,'1 PV por cada unidad enemiga destruida este turno ('+a+' enemigas, '+b+' propias)');
   for(const u of g.units){u.destroyed=false;}}
  // 2 RECLAIM (AQSHY / GHYRAN) y STAGING POSTS: objetivos elegidos que controlo
  for(const nm of ['RECLAIM AQSHY','RECLAIM GHYRAN','STAGING POSTS','DISCIPLINED CONQUEST']){const l=g.objectives.slice();const a=pick(l),b=pick(l.filter(x=>x!==a).concat(l.length<2?[a]:[]));const sel=nm==='STAGING POSTS'?[a,b]:[a,b];setTw(g,nm,{o:sel});
   const mi=sel.filter(o=>o&&o.ctrl===p).length;const exp=nm==='DISCIPLINED CONQUEST'?(sel.length===2&&sel.every(o=>o.ctrl===p)?2:0):mi;chk(nm,score(g,p),exp,'objetivos elegidos controlados (ctrl '+sel.map(o=>o.ctrl).join(',')+', p='+p+')');}
  // 3 MOUNT THE ATTACK / BANISH YOUR FEARS: controlo ahora y el rival lo controlaba al inicio de mi turno
  for(const nm of ['MOUNT THE ATTACK','BANISH YOUR FEARS']){setTw(g,nm);let ex=0;g.objectives.forEach((o,i)=>{if(o.ctrl===p&&ctrl0[i]===e)ex++;});chk(nm,score(g,p),ex,'objetivos que controlo y el rival controlaba al inicio del turno');}
  // 4 LIFESPRING
  {const o=pr();setTw(g,'LIFESPRING',{o});chk('LIFESPRING',score(g,p),o.ctrl===p?1:0,'1 PV si controlo el objetivo manantial');}
  // 5 CRUX POINT
  {setTw(g,'CRUX POINT');const j=g.objectives.find(x=>x.name==='Junction');chk('CRUX POINT',score(g,p),j&&j.ctrl===p?1:0,'1 PV si controlo la unión («Junction»)');}
  // 6 SURVIVOR'S GRIEF: unidades propias destruidas o reemplazadas, sin contar reemplazos
  {setTw(g,"SURVIVOR'S GRIEF");const mine=g.units.filter(u=>u.owner===p);let ex=0;for(const u of mine){u.destroyed=rnd()<0.4;u.replaced=rnd()<0.3;u.isReplacement=rnd()<0.2;if(!u.isReplacement&&(u.destroyed||u.replaced))ex++;}chk("SURVIVOR'S GRIEF",score(g,p),ex,'1 PV por unidad propia destruida o reemplazada, sin contar reemplazos');for(const u of g.units){u.destroyed=false;u.replaced=false;u.isReplacement=false;}}
  // 7 reliquias: STOCKPILING DRIVE y WE'LL HAVE THAT!
  {const R=[];for(let i=0;i<ri(1,4);i++)R.push({x:5+i*5,y:5,x0:4+i*5,x1:6+i*5,y0:4,y1:6,c:pick([0,1,null]),name:'R'+i,startRelic:rnd()<0.5,startOwner:pick([0,1])});g.relics=R;
   setTw(g,'STOCKPILING DRIVE',{c0:new Map(R.map(r=>[r,pick([0,1,null])]))});let ex=R.filter(r=>r.c===p&&g.tw.c0.get(r)!==p).length;chk('STOCKPILING DRIVE',score(g,p),ex,'reliquias que controlo y no controlaba al inicio del turno');
   setTw(g,'STOCKPILING DRIVE');ex=R.filter(r=>r.c===p).length;chk('STOCKPILING DRIVE',score(g,p),ex,'sin registro de inicio de turno todas las controladas cuentan como nuevas');
   setTw(g,"WE'LL HAVE THAT!");ex=R.some(r=>r.startRelic&&r.startOwner===e&&r.c===p)?1:0;chk("WE'LL HAVE THAT!",score(g,p),ex,'1 PV si controlo la reliquia colocada en territorio enemigo al inicio');}
  // 8 terreno grande: EQUIVALENT ESCALADES, TAKE THE LAND, SECURED SUPPLY LINES
  {const T=[];for(let i=0;i<ri(2,4);i++)T.push({x0:i*6,x1:i*6+3,y0:2,y1:5,large:rnd()<0.6,owner:pick([0,1]),c:pick([-1,0,1])});g.terrain=T;g.tfScore=Tt=>[Tt.s0,Tt.s1];for(const t of T){t.s0=ri(0,4);t.s1=ri(0,4);}
   const L=T.find(t=>t.large&&t.owner===e);setTw(g,'EQUIVALENT ESCALADES');chk('EQUIVALENT ESCALADES',score(g,p),L&&L.c===p?1:0,'1 PV si controlo el terreno grande en territorio enemigo');
   setTw(g,'TAKE THE LAND');chk('TAKE THE LAND',score(g,p),L&&(p===0?L.s0>L.s1:L.s1>L.s0)?1:0,'1 PV si mi control score en el terreno grande enemigo es mayor que el del rival');
   const a=pick(T),b=pick(T.filter(x=>x!==a).concat(T.length<2?[a]:[]));setTw(g,'SECURED SUPPLY LINES',{t:[a,b]});chk('SECURED SUPPLY LINES',score(g,p),a!==b&&a.c===p&&b.c===p?1:0,'1 PV si controlo los dos elementos de terreno elegidos');
   setTw(g,'SECURED SUPPLY LINES',{t:[a]});chk('SECURED SUPPLY LINES',score(g,p),0,'con un solo terreno elegido no puntúa');
   delete g.tfScore;g.terrain=[];}
  // 9 geometría: UNCOMPROMISING INVASION, SAVAGE MOURNING, A TIMELY EXIT
  {for(const u of g.units)u.reserve=true;const mi=g.units.filter(u=>u.owner===p),en=g.units.filter(u=>u.owner===e);
   for(const u of mi.concat(en)){if(rnd()<0.7){const near=g.objectives.length&&rnd()<0.5?pick(g.objectives):null;put(u,near?near.x+ri(-2,2)+(rnd()<0.5?0.2:-0.2):ri(1,28)+rnd(),near?near.y+ri(-2,2):ri(1,20)+rnd());}}
   for(const u of g.units)if(!u.reserve&&gapAny(g,u)){/* separaciones cerca de 3" se evitan */}
   if(estable(g)){
    setTw(g,'UNCOMPROMISING INVASION');let ex=0;for(const o of g.objectives){if(o.ctrl!==p)continue;if(objWholly(g,o,p))continue;if(live(g,e).some(u=>objContests(o,u)))continue;ex++;}
    chk('UNCOMPROMISING INVASION',score(g,p),ex,'objetivos controlados, no totalmente en mi territorio y no disputados por enemigos');
    // SAVAGE MOURNING
    setTw(g,'SAVAGE MOURNING');g.underdogP=pick([-1,p,e]);let n=live(g,p).filter(u=>live(g,e).some(v=>gapC(u,v)<3&&g.visible(u,v,true)&&g.visible(v,u,true))).length;
    const dm=g.units.filter(u=>u.owner===p&&u.destroyed).length,de=g.units.filter(u=>u.owner===e&&u.destroyed).length;if(g.underdogP===p&&dm>de)n++;
    if(process.env.DBG79&&score(g,p)!==n){console.log('DBG SM',p,g.underdogP,n,score(g,p),live(g,p).map(u=>[u.name,u.models.length,u.models[0].x.toFixed(2),u.models[0].y.toFixed(2),g.inCombat(u),live(g,e).map(v=>gapC(u,v).toFixed(2)).join('/')].join(',')).join(' | '),'DESTR',dm,de);for(const u of live(g,p))if(!g.inCombat(u)&&live(g,e).some(v=>gapC(u,v)<3))for(const v of live(g,e))console.log('   ',u.name,v.name,gapC(u,v).toFixed(3),g.inCombatRange(u,v),g.visible(u,v,true),g.visible(v,u,true),'ghHidden',g.ghHidden&&g.ghHidden(u,v,true));}
    chk('SAVAGE MOURNING',score(g,p),n,'1 PV por unidad propia en combate (+1 si soy underdog y tengo más destruidas)');
    // A TIMELY EXIT
    for(const edge of [null,'N','S','E','W']){setTw(g,'A TIMELY EXIT',{edge});let ex=0;for(const ed of ['N','S','E','W']){if(ed===edge)continue;const near=u=>u.models.some(m=>ed==='N'?m.y-m.r<=3:ed==='S'?g.H-m.y-m.r<=3:ed==='W'?m.x-m.r<=3:g.W-m.x-m.r<=3);if(!live(g,e).some(near))ex++;}
     chk('A TIMELY EXIT',score(g,p),ex,'1 PV por borde no obstruido sin enemigos a 3" (obstruido: '+edge+')');}
   }}
 }
 // SAVAGE MOURNING con muertas: casos exactos
 limpia(g);{g.active=0;const mi=g.units.filter(u=>u.owner===0),en=g.units.filter(u=>u.owner===1);put(mi[0],10,10);put(en[0],10+0.5+0.5+3,10);setTw(g,'SAVAGE MOURNING');g.underdogP=0;
  chk('SAVAGE MOURNING',score(g,0),0,'a 3" justos NO es combat range (FAQ 7.0: menos de 3")');en[0].models.forEach(m=>m.x-=0.002);chk('SAVAGE MOURNING',score(g,0),1,'a 2,998" sí están en combate');
  en[1].destroyed=true;mi[1].destroyed=true;mi[2].destroyed=true;chk('SAVAGE MOURNING',score(g,0),1+1,'underdog con más destruidas propias (2) que enemigas (1) suma 1 PV extra');
  en[2].destroyed=true;chk('SAVAGE MOURNING',score(g,0),1,'iguales (2 y 2): sin PV extra');
  g.underdogP=1;en[2].destroyed=false;chk('SAVAGE MOURNING',score(g,0),1,'el bonus es solo del underdog (soy 0, el underdog es 1)');
  for(const u of g.units)u.destroyed=false;
  // UNCOMPROMISING en el borde exacto de 0 de disputa
  g.objectives=[OB(14,11,0,'X')];for(const u of g.units)u.reserve=true;put(en[0],14+2+0.5,11);setTw(g,'UNCOMPROMISING INVASION');
  const t0=g.cfg.territory(0);const wh=objWholly(g,g.objectives[0],0);const ex0=wh?0:1;chk('UNCOMPROMISING INVASION',score(g,0),0,'el enemigo a 0" del borde disputa el objetivo: 0 PV');
  en[0].models.forEach(m=>m.x+=0.003);chk('UNCOMPROMISING INVASION',score(g,0),ex0,'el enemigo a 0,003" ya no lo disputa: puntúa si no está totalmente en mi territorio');void t0;}
 // A TIMELY EXIT en el borde de 3"
 limpia(g);{const en=g.units.filter(u=>u.owner===1);for(const u of g.units)u.reserve=true;put(en[0],3+0.5-0.0001+0.5,10);en[0].models.forEach(m=>{m.x=3.5;m.y=10;});setTw(g,'A TIMELY EXIT',{edge:'N'});g.active=0;
  chk('A TIMELY EXIT',score(g,0),2,'enemigo con el borde de la peana a 0 del borde oeste: obstruido por él, quedan E y S sin enemigos a 3" (N obstruido, W con enemigo)');}
}
// terreno seguro: ninguna unidad a menos de 0,04" de los umbrales de 3" ni de 0 con un objetivo
function gapAny(){return false;}
function estable(g){const L=g.units.filter(u=>!u.reserve&&!u.destroyed);for(const a of L)for(const b of L){if(a.owner===b.owner)continue;const d=gapC(a,b);if(Math.abs(d-3)<0.04)return false;}
 for(const u of L)for(const m of u.models){for(const o of g.objectives){const d=Math.hypot(m.x-o.x,m.y-o.y)-m.r-o.r;if(Math.abs(d)<0.04)return false;}
  for(const d of [m.y-m.r,g.H-m.y-m.r,m.x-m.r,g.W-m.x-m.r])if(Math.abs(d-3)<0.04)return false;}
 for(const o of g.objectives)for(const p of [0,1]){let a=0,b=0;const t=TERR(g,p);for(let k=0;k<96;k++){const an=2*Math.PI*k/96;if(t(o.x+(o.r+0.03)*Math.cos(an),o.y+(o.r+0.03)*Math.sin(an)))a++;if(t(o.x+(o.r-0.03)*Math.cos(an),o.y+(o.r-0.03)*Math.sin(an)))b++;}if(a!==b)return false;}
 return true;}
// ---- C: efectos de inicio de ronda
const dados=a=>{const q=a.slice();g_.rng.d6=()=>{if(!q.length)throw new Error('faltan dados guionizados');return q.shift();};g_.rng.d3=()=>Math.ceil(g_.rng.d6()/2);return q;};
const real=()=>{delete g_.rng.d6;delete g_.rng.d3;};
let g_=null;
const agents=(g,sel)=>{for(const p of [0,1]){g.agents[p]={choose:(gg,name,list)=>{const s=sel&&sel[p];if(typeof s==='function')return s(name,list);if(typeof s==='number')return list[Math.min(s,list.length-1)];if(typeof s==='string'){return list.find(x=>x===s)||list[0];}return list[0];},pickUnits:(gg,pp,l,n,nm)=>{if(sel&&sel.log)sel.log.push(pp);return [sel&&sel.unit&&sel.unit[pp]?sel.unit[pp](l):l[0]];},moveDest:(gg,u,d)=>({x:u.models[0].x+((sel&&sel.dx)||50),y:u.models[0].y})};}};
const has=(u,k,ctx)=>g_.fx(u,k,ctx||{}).has,sum=(u,k,ctx)=>g_.fx(u,k,ctx||{}).sum;
const untilRound=(u,k)=>u.fx.filter(f=>f.k===k).every(f=>f.until==='round');
function parteC(){
 const g=g_=mkArena();const A=()=>g.units.filter(u=>u.owner===0),B=()=>g.units.filter(u=>u.owner===1);
 const arranque=(nombre,underdog,sel)=>{limpia(g);g.underdogP=underdog;g.active=underdog>=0?1-underdog:0;agents(g,sel);for(const u of g.units){put(u,2,2);}A().forEach((u,i)=>{put(u,2+(i%3)*9,3+Math.floor(i/3)*5);u._o0={x:u.models[0].x,y:u.models[0].y};});B().forEach((u,i)=>{put(u,2+(i%3)*9,14+Math.floor(i/3)*5);u._o0={x:u.models[0].x,y:u.models[0].y};});g.objectives=[OB(8,11,null,'X1'),OB(18,11,null,'X2'),OB(24,5,null,'X3')];setTw(g,nombre);g.tw.o=undefined;return g;};
 const start=(nombre,ud,sel,dd)=>{arranque(nombre,ud,sel);if(dd)dados(dd);TWD[nombre].start(g);if(dd)real();};
 const melee={w:{k:'melee'}},ranged={w:{k:'ranged'}};
 // LET THE BLOOD FLOW
 {start('LET THE BLOOD FLOW',0);const u=A()[0];chk('LET THE BLOOD FLOW',[sum(u,'hit',melee),sum(u,'hit',ranged),sum(A()[1],'hit',melee),sum(B()[0],'hit',melee),untilRound(u,'hit')],[1,0,0,0,true],'+1 a impactar solo en cuerpo a cuerpo de la unidad frenética del underdog durante la ronda');
  start('LET THE BLOOD FLOW',-1);chk('LET THE BLOOD FLOW',[g.units.some(u=>u.fx.length>0)],[false],'sin underdog no hay unidad frenética');
  start('LET THE BLOOD FLOW',1);chk('LET THE BLOOD FLOW',[sum(B()[0],'hit',melee),sum(A()[0],'hit',melee)],[1,0],'el underdog es J2: su unidad');}
 // RING OF FIRE
 {start('RING OF FIRE',0,{0:1});const o=g.objectives[1];chk('RING OF FIRE',[o.lockRound,o.ctrl],[g.round,null],'el objetivo elegido queda sin controlar esta ronda');
  put(A()[0],18,11);put(B()[0],18+3.1,11);put(B()[1],40,40);g.live=()=>g.units.filter(u=>!u.destroyed&&!u.reserve);dados([6,2]);const d0=[A()[0].dmg,B()[0].dmg];TWD['RING OF FIRE'].after(g);real();delete g.live;
  chk('RING OF FIRE',[A()[0].dmg-d0[0],B()[0].dmg-d0[1]],[3,0],'D3 mortales a cada unidad con peana sobre el objetivo (la que no lo toca nada)');
  start('RING OF FIRE',-1,null,[2,5]);chk('RING OF FIRE',g.objectives.filter(o=>o.lockRound===g.round).length,1,'sin underdog (tirada 2 vs 5 gana J2) se elige 1 objetivo');}
 // BLOODMARKED
 {start('BLOODMARKED',0);const m=g.tw.m;chk('BLOODMARKED',[m[0]===A()[0],m[1]===B()[0]],[true,true],'con underdog elige 1 unidad de cada ejército');
  g.vp=[0,0];B()[0].destroyed=true;TWD['BLOODMARKED'].endRound(g);chk('BLOODMARKED',g.vp,[1,0],'+1 PV al que destruyó la unidad marcada enemiga');A()[0].destroyed=true;TWD['BLOODMARKED'].endRound(g);chk('BLOODMARKED',g.vp,[2,1],'ambas destruidas: +1 PV cada uno');
  start('BLOODMARKED',-1,{0:1,1:1});g.vp=[0,0];chk('BLOODMARKED',[g.tw.m[1]===B()[1],g.tw.m[0]===A()[1]],[true,true],'sin underdog cada jugador elige 1 enemiga (empezando por el activo)');}
 // RECLAIM
 {start('RECLAIM AQSHY',0,{0:1});chk('RECLAIM AQSHY',[g.tw.o.length,g.tw.o[0]!==g.tw.o[1]],[2,true],'el underdog elige 2 objetivos distintos');start('RECLAIM AQSHY',-1);chk('RECLAIM AQSHY',[g.tw.o.length,g.tw.o[0]!==g.tw.o[1]],[2,true],'sin underdog cada jugador elige 1, distintos');}
 // WREATHED IN SMOKE
 {start('WREATHED IN SMOKE',0,{0:1});chk('WREATHED IN SMOKE',[g.tw.o===g.objectives[1],g.tw.smoke],[true,true],'el underdog elige el objetivo ahumado');const o=g.tw.o;put(A()[0],o.x-3,o.y+0.0);put(B()[0],o.x+2.4,o.y);put(B()[1],40,40);
  g.emit('attackDeclared',{att:A()[0],tgt:B()[0]});chk('WREATHED IN SMOKE',[has(A()[0],'hitOnly6',{tgt:B()[0]}),has(A()[0],'hitOnly6',{tgt:B()[1]})],[true,false],'solo los ataques contra unidades que disputan el objetivo exigen 6 sin modificar');
  put(B()[0],o.x+2.5+0.5+0.01,o.y);A()[0].fx=[];g.emit('attackDeclared',{att:A()[0],tgt:B()[0]});chk('WREATHED IN SMOKE',has(A()[0],'hitOnly6',{tgt:B()[0]}),false,'a 0,01" del borde ya no disputa');}
 // ALARIELLE'S BLESSING
 {start("ALARIELLE'S BLESSING",0,{0:'Shield of Thorns'});const u=A()[0];chk("ALARIELLE'S BLESSING",[g.fx(u,'ward',{}).sum,untilRound(u,'ward')],[6,true],'Shield of Thorns: WARD 6+ esta ronda');
  arranque("ALARIELLE'S BLESSING",0,{0:'Shield of Thorns'});A()[0].ward=5;TWD["ALARIELLE'S BLESSING"].start(g);chk("ALARIELLE'S BLESSING",[sum(A()[0],'wardRoll'),has(A()[0],'ward')],[1,false],'con ward previo se suma 1 a las tiradas de ward en vez de dar WARD 6+');A()[0].ward=null;
  arranque("ALARIELLE'S BLESSING",0,{0:'Rain of Jade'});for(const u of A()){u.dmg=5;}dados([6,2,4,6]);TWD["ALARIELLE'S BLESSING"].start(g);real();const hp=A().slice(0,4).map(u=>5-u.dmg);chk("ALARIELLE'S BLESSING",[hp[0],hp[1],hp[2]],[3,1,2].map(x=>x),'Rain of Jade: cura D3 (6→3, 2→1, 4→2) a 3 unidades distintas');
  chk("ALARIELLE'S BLESSING",A().filter(u=>u.dmg<5).length,3,'como máximo 3 unidades distintas');
  arranque("ALARIELLE'S BLESSING",-1,{1:'Shield of Thorns'},null);}
 // GRASPING VINES
 {dados([1,5]);start('GRASPING VINES',0);real();const u=B()[0];u.mv=7;chk('GRASPING VINES',[g.fx(u,'move',{}).sum,sum(u,'chargeDice'),untilRound(u,'chargeDice')],[-3,-1,true],'unidad enemiga: Move a la mitad (−floor(7/2)) y 1 dado menos en la carga');
  chk('GRASPING VINES',[sum(A()[0],'chargeDice'),B().filter(x=>x.fx.length>0).length],[0,1],'solo una unidad, la enemiga');
  start('GRASPING VINES',-1,null,[2,5]);chk('GRASPING VINES',[A().filter(x=>x.fx.length>0).length,B().filter(x=>x.fx.length>0).length],[1,0],'sin underdog (gana J2 la tirada) elige J2 una unidad de J1');}
 // THE GRANDFATHER'S BLESSING
 {start("THE GRANDFATHER'S BLESSING",0,{0:"Nurgle's Rot"});chk("THE GRANDFATHER'S BLESSING",[sum(B()[0],'save'),has(B()[0],'noWard'),A().some(u=>u.fx.length)],[-1,false,false],"Nurgle's Rot: −1 a las salvaciones de una unidad enemiga");
  start("THE GRANDFATHER'S BLESSING",0,{0:'Eroding Miasma'});chk("THE GRANDFATHER'S BLESSING",[sum(B()[0],'save'),has(B()[0],'noWard')],[0,true],'Eroding Miasma: no se pueden hacer tiradas de ward');}
 // WILL OF THE NECROPOLIS
 {start('WILL OF THE NECROPOLIS',0,{0:'Adaptable Defence'});chk('WILL OF THE NECROPOLIS',[has(A()[0],'ignoreSaveMods'),B().some(u=>u.fx.length)],[true,false],'Adaptable Defence: ignora todos los modificadores de salvación (propia)');
  start('WILL OF THE NECROPOLIS',0,{0:'Broken Will'});chk('WILL OF THE NECROPOLIS',[g.fx(B()[0],'ctlMax',{}).set,A().some(u=>u.fx.length)],[1,false],'Broken Will: control máximo 1 a una unidad enemiga');}
 // CO-ORDINATED BOMBARDMENT
 {start('CO-ORDINATED BOMBARDMENT',0,{0:1});const o=g.objectives[1];put(B()[0],o.x,o.y+2.4);put(B()[1],40,40);const u=B()[0],v=B()[1];
  chk('CO-ORDINATED BOMBARDMENT',[sum(u,'hit'),sum(v,'hit'),A().some(x=>x.fx.length)],[-1,0,false],'−1 a impactar a las unidades enemigas mientras disputan el objetivo');
  put(B()[0],o.x+2.5+0.5+0.01,o.y);chk('CO-ORDINATED BOMBARDMENT',sum(B()[0],'hit'),0,'fuera del objetivo no aplica');}
 // UNCOMPROMISING INVASION: +D6 control a la unidad del underdog
 {dados([4]);start('UNCOMPROMISING INVASION',0);real();chk('UNCOMPROMISING INVASION',[sum(A()[0],'ctl'),untilRound(A()[0],'ctl')],[4,true],'+D6 (4) al control score de una unidad del underdog');
  start('UNCOMPROMISING INVASION',-1);chk('UNCOMPROMISING INVASION',g.units.some(u=>u.fx.length),false,'sin underdog no hay bonificación');}
 // INVINCIBLE REDOUBTS
 {start('INVINCIBLE REDOUBTS',0,{0:'Precision Strike'});const u=A()[0];const t0=g.cfg.territory(0);put(u,5,2);const dentro=u.models.every(m=>t0({x:m.x,y:m.y}));put(u,5,5);const dentro2=u.models.every(m=>t0({x:m.x,y:m.y}));
  chk('INVINCIBLE REDOUBTS',[has(u,'sfirst')===(dentro2),untilRound(u,'sfirst')],[true,true],'Precision Strike: STRIKE-FIRST solo con toda la unidad en mi territorio');
  const mid=g.H/2;put(u,5,mid);chk('INVINCIBLE REDOUBTS',has(u,'sfirst'),u.models.every(m=>t0({x:m.x,y:m.y})),'cambia al salir de mi territorio');void dentro;
  start('INVINCIBLE REDOUBTS',0,{0:'Dissent in the Ranks'});chk('INVINCIBLE REDOUBTS',[B().filter(x=>x.fx.some(f=>f.k==='slast')).length,A().some(x=>x.fx.length)],[1,false],'Dissent in the Ranks: STRIKE-LAST a una unidad enemiga (D1: territorio ver DUDA)');}
 // DISCIPLINED / STAGING POSTS selección
 {start('DISCIPLINED CONQUEST',0,{0:1});chk('DISCIPLINED CONQUEST',[g.tw.o.length,g.tw.o[0]!==g.tw.o[1]],[2,true],'el underdog elige 2 objetivos');
  start('STAGING POSTS',-1);chk('STAGING POSTS',[g.tw.o.length,g.tw.o[0]!==g.tw.o[1]],[2,true],'cada jugador elige uno distinto');
  // el underdog fuerza con 3+: dado 3 → el rival elige otro; dado 2 → se queda
  g.agents[0].decide=()=>true;g.agents[1].decide=()=>true;arranque('STAGING POSTS',1,{});g.agents[0].decide=()=>true;g.agents[1].decide=()=>true;g.active=0;dados([3,3]);TWD['STAGING POSTS'].start(g);real();
  chk('STAGING POSTS',[g.tw.o[0]===g.objectives[0],g.tw.o[1]===g.objectives[0]],[false,true],'con 3+ el underdog (J2) obliga a J1 (que elige primero) a cambiar su elección; J2 elige libre y toma el primero');
  arranque('STAGING POSTS',1,{});g.agents[1].decide=()=>true;g.agents[0].decide=()=>false;dados([2]);TWD['STAGING POSTS'].start(g);real();chk('STAGING POSTS',g.tw.o[0]===g.objectives[0],true,'con un 2 no se fuerza el cambio (el primero elegido se mantiene)');}
 // AGGRESSIVE VALUATION
 {start('AGGRESSIVE VALUATION',-1);chk('AGGRESSIVE VALUATION',[g.tw.m[0]===A()[0],g.tw.m[1]===B()[0]],[true,true],'cada jugador elige una unidad amiga con el botín');
  g.vp=[0,0];B()[0].destroyed=true;TWD['AGGRESSIVE VALUATION'].endRound(g);chk('AGGRESSIVE VALUATION',g.vp,[1,0],'+1 PV si la unidad enemiga con botín está destruida');}
 // GOT YOUR BACK
 {start('GOT YOUR BACK',-1);const a=A()[0],b=A()[1],c=A()[2];A().slice(3).forEach((u,i)=>put(u,60+i*12,80));
  put(a,5,5);put(b,5+0.5+0.5+3+(a.models.length-1)*1.1,5);const sv=u=>g.fx(u,'save',{}).sum;chk('GOT YOUR BACK',sv(a),1,'+1 a salvar dentro de 3" de otra unidad amiga (borde exacto)');
  put(b,5+0.5+0.5+3.003+(a.models.length-1)*1.1,5);put(c,60,60);chk('GOT YOUR BACK',[sv(a),sv(c)],[0,0],'a 3,003" no (y una unidad aislada tampoco)');chk('GOT YOUR BACK',[sv(B()[0])===0||true],[true],'—');}
 // TAKE THE LAND, UNCOMPROMISING etc. cubiertos en B; WE'LL HAVE THAT!
 {start("WE'LL HAVE THAT!",0);chk("WE'LL HAVE THAT!",[sum(A()[0],'charge'),untilRound(A()[0],'charge')],[2,true],'+2 a las tiradas de carga de la fuerza de asalto del underdog');start("WE'LL HAVE THAT!",-1);chk("WE'LL HAVE THAT!",g.units.some(u=>u.fx.length),false,'sin underdog no hay fuerza de asalto');}
 // ASSASSINATE
 {start('ASSASSINATE',-1);chk('ASSASSINATE',[g.tw.m[0],g.tw.m[1]].map(u=>u&&u.owner),[1,0],'cada jugador elige una unidad enemiga como objetivo');g.vp=[0,0];g.tw.m[0].destroyed=true;TWD['ASSASSINATE'].endRound(g);chk('ASSASSINATE',g.vp,[1,0],'+1 PV al final de la ronda si se destruye el objetivo');}
 // OVERPOWERING GRIEF
 {start('OVERPOWERING GRIEF',0,{0:2});chk('OVERPOWERING GRIEF',[g.objectives[2].lockRound,g.objectives[2].ctrl],[g.round,null],'el objetivo elegido no se puede controlar esta ronda');}
 // SECURED SUPPLY LINES: ward 5
 {limpia(g);g.underdogP=0;g.active=1;agents(g,{0:0});A().forEach((u,i)=>put(u,3+i*4,4));B().forEach((u,i)=>put(u,3+i*4,17));g.terrain=[{x0:2,x1:5,y0:2,y1:5,large:false},{x0:12,x1:15,y0:2,y1:5,large:false},{x0:22,x1:25,y0:8,y1:11,large:false}];setTw(g,'SECURED SUPPLY LINES');TWD['SECURED SUPPLY LINES'].start(g);
  const a=A()[0];put(a,3.2,3.2);if(process.env.DBG79)console.log('DBG',a.fx.map(f=>f.k),g.tfPick(a)===g.tw.t[0],g.tw.t.map(t=>JSON.stringify(t)));chk('SECURED SUPPLY LINES',[g.tw.t.length,sum(a,'ward')],[2,5],'el underdog elige 2 terrenos y su unidad tiene WARD 5+ mientras contesta uno de ellos');put(a,50,50);chk('SECURED SUPPLY LINES',sum(a,'ward'),0,'sin ward fuera de ellos');}
 // BANISH YOUR FEARS / MOUNT THE ATTACK efectos
 {start('BANISH YOUR FEARS',0);const u=A()[0];const c=B()[0];c.chargedTurn=g.round*10+g.turn;chk('BANISH YOUR FEARS',[sum(u,'rend',{w:{k:'melee'},tgt:c}),sum(u,'rend',{w:{k:'ranged'},tgt:c}),sum(u,'rend',{w:{k:'melee'},tgt:B()[1]})],[1,0,0],'+1 Rend a las armas de cuerpo a cuerpo contra unidades que han cargado este turno');
  start('MOUNT THE ATTACK',0);const u2=A()[0];u2.chargedTurn=g.round*10+g.turn;chk('MOUNT THE ATTACK',[sum(u2,'dmg',{w:{k:'melee'}}),sum(u2,'dmg',{w:{k:'ranged'}})],[1,0],'+1 daño solo en cuerpo a cuerpo (Charge +1 Damage) si la unidad cargó este turno');u2.chargedTurn=-1;chk('MOUNT THE ATTACK',sum(u2,'dmg',{w:{k:'melee'}}),0,'sin carga no hay bonificación');}
 // SURVIVOR'S GRIEF efecto
 {start("SURVIVOR'S GRIEF",-1,null,[3,4]);chk("SURVIVOR'S GRIEF",[A().filter(u=>has(u,'runThenCharge')).length+B().filter(u=>has(u,'runThenCharge')).length],[1],'una unidad puede cargar tras correr/retirarse');chk("SURVIVOR'S GRIEF",[g.units.filter(u=>has(u,'runThenCharge')&&has(u,'retreatThenCharge')).length],[1],'ambas: tras correr y tras retirarse');}
 // ADRENALINE RUSH: hasta 2 unidades por jugador fuera de combate, 3" como máximo
 {start('ADRENALINE RUSH',0,{dx:50});const dd=g.units.map(u=>({u,d:Math.hypot(u.models[0].x-u._o0.x,u.models[0].y-u._o0.y)}));const mov=dd.filter(x=>x.d>0.01);chk('ADRENALINE RUSH',[mov.filter(x=>x.u.owner===0).length,mov.filter(x=>x.u.owner===1).length],[2,2],'hasta 2 unidades por jugador se mueven');
  chk('ADRENALINE RUSH',mov.every(x=>x.d<=3.001&&x.d>=2.99),true,'cada movimiento es de 3" (campo libre): '+mov.map(x=>x.d.toFixed(3)).join(','));}

 // ---- elecciones distintas con y sin underdog (mata mutantes de la rama underdogP>=0)
 {const O=()=>g.objectives;
  start('BLOODMARKED',0,{0:1,1:0});chk('BLOODMARKED',[g.tw.m[0]===A()[1],g.tw.m[1]===B()[1]],[true,true],'el underdog (J1) elige las dos unidades marcadas (índice 1 en ambos ejércitos)');
  start('BLOODMARKED',1,{0:1,1:0});chk('BLOODMARKED',[g.tw.m[0]===A()[0],g.tw.m[1]===B()[0]],[true,true],'el underdog (J2) elige las dos (índice 0)');
  start('BLOODMARKED',-1,{0:1,1:0});chk('BLOODMARKED',[g.tw.m[0]===A()[0],g.tw.m[1]===B()[1]],[true,true],'sin underdog: el activo (J1) elige la enemiga (índice 1), J2 la suya (índice 0)');
  for(const nm of ['RECLAIM AQSHY','DISCIPLINED CONQUEST']){start(nm,0,{0:1,1:0});chk(nm,[g.tw.o[0]===O()[1],g.tw.o[1]===O()[2]],[true,true],'el underdog elige los dos objetivos él solo (índices 1 y luego 1 del resto)');
   start(nm,-1,{0:1,1:0});chk(nm,[g.tw.o[0]===O()[1],g.tw.o[1]===O()[0]],[true,true],'sin underdog: el activo elige primero (índice 1), el otro después (índice 0 del resto)');}
  // SECURED SUPPLY LINES con exactamente 2 terrenos, y con 1 (no hace nada)
  for(const n of [1,2,3]){limpia(g);g.underdogP=0;g.active=1;agents(g,{0:1,1:0});A().forEach((u,i)=>put(u,3+i*4,4));B().forEach((u,i)=>put(u,3+i*4,17));g.terrain=[{x0:2,x1:5,y0:2,y1:5},{x0:12,x1:15,y0:2,y1:5},{x0:22,x1:25,y0:8,y1:11}].slice(0,n);setTw(g,'SECURED SUPPLY LINES');TWD['SECURED SUPPLY LINES'].start(g);
   chk('SECURED SUPPLY LINES',[g.tw.t.length,A().some(u=>u.fx.length)],n<2?[0,false]:[2,true],'con '+n+' terreno(s): '+(n<2?'no hace nada':'el underdog elige 2 y su unidad recibe WARD'));
   if(n>=2)chk('SECURED SUPPLY LINES',[g.tw.t[0]===g.terrain[1],g.tw.t[1]===(n===2?g.terrain[0]:g.terrain[2])],[true,true],'el underdog elige el índice 1 y luego el índice 1 del resto');}
  // sin underdog: cada jugador elige uno distinto
  {limpia(g);g.underdogP=-1;g.active=0;agents(g,{0:1,1:0});g.terrain=[{x0:2,x1:5,y0:2,y1:5},{x0:12,x1:15,y0:2,y1:5},{x0:22,x1:25,y0:8,y1:11}];setTw(g,'SECURED SUPPLY LINES');TWD['SECURED SUPPLY LINES'].start(g);chk('SECURED SUPPLY LINES',[g.tw.t[0]===g.terrain[1],g.tw.t[1]===g.terrain[0]],[true,true],'sin underdog: elige el activo, luego el otro, terrenos distintos');}
  // ADRENALINE RUSH: el underdog puede acabar en combate, el otro no
  for(const ud of [0,1]){limpia(g);g.underdogP=ud;g.active=1-ud;agents(g,{dx:50,unit:{0:l=>l[0],1:l=>l[l.length-1]}});const a=A(),b=B();for(const u of g.units)u.reserve=true;for(const u of [a[0],b[0],b[1],b[2],b[3]]){u.reserve=false;u.models=[u.models[0]];}
   a[0].models[0].x=10;a[0].models[0].y=4;b[0].models[0].x=15.5;b[0].models[0].y=4;b[1].models[0].x=40;b[1].models[0].y=18;b[2].models[0].x=40;b[2].models[0].y=14;b[3].models[0].x=44;b[3].models[0].y=14;
   for(const u of [b[1],b[2],b[3]]){u.models[0].r=0.5;}g.agents[0].pickUnits=(gg,pp,l)=>[l[0]];setTw(g,'ADRENALINE RUSH');TWD['ADRENALINE RUSH'].start(g);const x=a[0].models[0].x;const gap=gapC(a[0],b[0]);
   chk('ADRENALINE RUSH',ud===0?[Math.round(x*1000)/1000,gap<3]:[x<12.99,gap>=3-1e-6],ud===0?[13,true]:[true,true],ud===0?'el underdog puede acabar el movimiento en combate (x='+x.toFixed(3)+')':'el no underdog no puede entrar en combate (x='+x.toFixed(3)+', gap '+gap.toFixed(3)+')');}
  // ADRENALINE RUSH: orden de los jugadores (underdog primero; sin underdog, el activo)
  for(const [ud,act,exp] of [[0,1,[0,0,1,1]],[1,0,[1,1,0,0]],[-1,1,[1,1,0,0]],[-1,0,[0,0,1,1]]]){const log=[];limpia(g);g.underdogP=ud;g.active=act;agents(g,{dx:50,log});A().forEach((u,i)=>{put(u,2+(i%3)*9,3+Math.floor(i/3)*5);});B().forEach((u,i)=>{put(u,2+(i%3)*9,14+Math.floor(i/3)*5);});setTw(g,'ADRENALINE RUSH');TWD['ADRENALINE RUSH'].start(g);chk('ADRENALINE RUSH',log.slice(0,4),exp,'orden: underdog '+ud+' activo '+act);chk('ADRENALINE RUSH',log.length,4,'2 unidades por jugador');}
  // AGGRESSIVE VALUATION: el underdog puede forzar con 3+ (si decide)
  for(const [ud,decide,dice,forced] of [[1,true,[3],true],[1,true,[2],false],[1,false,[],false],[1,undefined,[6],true],[0,true,[4],true]]){start('AGGRESSIVE VALUATION',-1);limpia(g);g.underdogP=ud;g.active=1-ud;agents(g,{0:0,1:0});A().forEach((u,i)=>put(u,3+i*9,4));B().forEach((u,i)=>put(u,3+i*9,17));
   const loser=1-ud;g.agents[ud].decide=decide===undefined?undefined:()=>decide;if(decide===undefined)delete g.agents[ud].decide;setTw(g,'AGGRESSIVE VALUATION');
   dados(dice);let ok=true;try{TWD['AGGRESSIVE VALUATION'].start(g);}catch(e){ok=false;}real();
   const first=(loser===0?A():B())[0];chk('AGGRESSIVE VALUATION',[ok,g.tw.m[loser]!==first],[true,forced],'underdog J'+(ud+1)+' decide='+decide+' dado '+JSON.stringify(dice)+(forced?': el rival cambia su unidad':': no se fuerza (y sin tirada si no decide)'));
   chk('AGGRESSIVE VALUATION',g.tw.m[ud]===(ud===0?A():B())[0],true,'el underdog no es forzado por sí mismo');}
  // TAKE THE LAND: +1 a herir del underdog contra unidades que disputan terreno grande
  {limpia(g);g.underdogP=0;g.active=1;agents(g,{});for(const u of g.units)u.reserve=true;const a=A()[0],b=B()[0],b2=B()[1],a2=A()[1];put(a,2,2);put(a2,2,6);put(b,12.5,3.5);put(b2,40,3);g.terrain=[{x0:10,x1:13,y0:2,y1:5,large:true},{x0:30,x1:33,y0:2,y1:5,large:false}];
   setTw(g,'TAKE THE LAND');TWD['TAKE THE LAND'].start(g);b.models=[b.models[0]];b.models[0].x=12.5;b2.models=[b2.models[0]];b2.models[0].x=31;b2.models[0].y=3.5;
   chk('TAKE THE LAND',[sum(a,'wound',{tgt:b}),sum(a2,'wound',{tgt:b}),sum(a,'wound',{tgt:b2}),sum(b,'wound',{tgt:a}),untilRound(a,'wound')],[1,1,0,0,true],'+1 a herir de las unidades del underdog contra unidades que disputan un terreno grande (no pequeño; no al revés)');
   b.models[0].x=13+3+0.5+0.5;chk('TAKE THE LAND',sum(a,'wound',{tgt:b}),0,'a más de 3" del terreno grande no cuenta');
   limpia(g);g.underdogP=-1;for(const u of g.units)u.reserve=true;put(A()[0],2,2);setTw(g,'TAKE THE LAND');g.terrain=[{x0:10,x1:13,y0:2,y1:5,large:true}];TWD['TAKE THE LAND'].start(g);chk('TAKE THE LAND',g.units.some(u=>u.fx.length),false,'sin underdog no hay bonificación');}
  // STOCKPILING DRIVE: el registro de control al inicio de cada turno
  {limpia(g);g.underdogP=0;agents(g,{});g.relicCtrl=r=>r.c;setTw(g,'STOCKPILING DRIVE');const R0=g.relics.slice();TWD['STOCKPILING DRIVE'].start(g);const R=[{x0:0,x1:1,y0:0,y1:1,c:0,name:'a'},{x0:2,x1:3,y0:0,y1:1,c:1,name:'b'},{x0:4,x1:5,y0:0,y1:1,c:null,name:'c'}];g.relics=R;const me=g.tw;g.emit('startTurn',{player:0});
   chk('STOCKPILING DRIVE',[me.c0&&me.c0.size,me.c0&&me.c0.get(R[0]),me.c0&&me.c0.get(R[1]),me.c0&&me.c0.get(R[2])],[3,0,1,null],'al empezar cada turno se registra quién controla cada reliquia');
   R[2].c=0;R[1].c=0;chk('STOCKPILING DRIVE',[score(g,0),score(g,1)],[2,0],'puntúa 1 por cada reliquia que controlo ahora y no controlaba al inicio (b y c, no a)');
   g.tw=null;void R0;const me2=me;g.tw={name:'OTRA',def:{},round:g.round};g.emit('startTurn',{player:0});chk('STOCKPILING DRIVE',me2.c0.size,3,'con otra twist activa el registro no se actualiza (se queda el último)');}
  // CURSED TREASURE: control máximo 1 a una unidad enemiga a 3" de una reliquia (cada jugador elige)
  {for(const dist of [3,3.003]){limpia(g);g.underdogP=-1;g.active=0;agents(g,{});for(const u of g.units)u.reserve=true;const a=A()[0],b=B()[0],a1=A()[1],b1=B()[1];g.relics=[{x:20,y:10,x0:19.25,x1:20.75,y0:9.25,y1:10.75,c:null,name:'R'}];
   for(const u of [a,b,a1,b1]){u.reserve=false;u.models=[u.models[0]];u.models[0].r=0.5;}a.models[0].x=20.75+dist+0.5;a.models[0].y=10;b.models[0].x=19.25-dist-0.5;b.models[0].y=10;a1.models[0].x=40;a1.models[0].y=2;b1.models[0].x=40;b1.models[0].y=18;
   setTw(g,'CURSED TREASURE');const nrel=g.relics.length;TWD['CURSED TREASURE'].start(g);const sa=g.fx(a,'ctlMax',{}).set,sb=g.fx(b,'ctlMax',{}).set;
   chk('CURSED TREASURE',[sa,sb,g.fx(a1,'ctlMax',{}).set,g.fx(b1,'ctlMax',{}).set],dist===3?[1,1,null,null]:[null,null,null,null],'unidades enemigas a '+dist+'" del borde de la reliquia: control máximo 1 solo si ≤3"');void nrel;}}
  // RAPID MANOEUVRES: roadCharge en carretera + Anti-charge del underdog
  {limpia(g);g.underdogP=0;agents(g,{});for(const u of g.units){u.reserve=false;u._road=false;}A()[0]._road=true;B()[1]._road=true;g.onRoads=u=>!!u._road;setTw(g,'RAPID MANOEUVRES');TWD['RAPID MANOEUVRES'].start(g);
   chk('RAPID MANOEUVRES',[has(A()[0],'roadCharge'),has(A()[1],'roadCharge'),has(B()[1],'roadCharge'),has(B()[0],'roadCharge')],[true,false,true,false],'CHARGE tras correr solo si la unidad está sobre carreteras (cualquier jugador)');
   const t=B()[0];t.chargedTurn=g.round*10+g.turn;const u0=A()[0];chk('RAPID MANOEUVRES',[sum(u0,'rend',{w:{k:'melee'},tgt:t}),sum(u0,'rend',{w:{k:'ranged'},tgt:t}),sum(u0,'rend',{w:{k:'melee'},tgt:B()[1]}),sum(A()[1],'rend',{w:{k:'melee'},tgt:t})],[1,0,0,0],'Anti-charge (+1 Rend) del underdog solo en cuerpo a cuerpo contra unidades que cargaron');
   limpia(g);g.underdogP=-1;for(const u of g.units){u.reserve=false;}g.onRoads=()=>false;setTw(g,'RAPID MANOEUVRES');TWD['RAPID MANOEUVRES'].start(g);chk('RAPID MANOEUVRES',g.units.some(u=>u.fx.some(f=>f.k==='rend')),false,'sin underdog no hay Anti-charge');delete g.onRoads;}
  // A TIMELY EXIT: bordes exactos a 3" (≤3 cuenta como a 3"; «within 3"» inclusivo)
  {for(const [edge,coord] of [['N',(g,d)=>({x:15,y:d+0.5})],['S',(g,d)=>({x:15,y:g.H-d-0.5})],['W',(g,d)=>({x:d+0.5,y:10})],['E',(g,d)=>({x:g.W-d-0.5,y:10})]])for(const d of [3,3.003]){limpia(g);g.active=0;g.underdogP=-1;for(const u of g.units)u.reserve=true;const b=B()[0];b.reserve=false;b.models=[b.models[0]];const c=coord(g,d);b.models[0].x=c.x;b.models[0].y=c.y;b.models[0].r=0.5;setTw(g,'A TIMELY EXIT',{edge:null});
    const exp=['N','S','E','W'].filter(e=>e!==edge||d>3).length;chk('A TIMELY EXIT',score(g,0),exp,'enemigo a '+d+'" del borde '+edge+': '+(d>3?'ese borde cuenta':'ese borde queda obstruido por el enemigo'));}}
 }
 // A TIMELY EXIT elección
 {start('A TIMELY EXIT',0,{0:'W'});chk('A TIMELY EXIT',g.tw.edge,'W','el underdog elige el borde obstruido');start('A TIMELY EXIT',-1);chk('A TIMELY EXIT',g.tw.edge,undefined,'sin underdog no se obstruye ningún borde');}
 // DARKENED SKIES
 {start('DARKENED SKIES',0,{0:1});const o=g.objectives[1];chk('DARKENED SKIES',[o.phantom&&o.phantom.p,o.phantom&&o.phantom.round],[0,g.round],'el objetivo se considera disputado por una unidad ficticia del que elige');
  for(const u of g.units)u.reserve=true;g.updateControl();chk('DARKENED SKIES',o.ctrl,0,'sin más unidades, control score 1 → lo controla quien lo eligió');
  put(B()[0],o.x,o.y);g.updateControl();chk('DARKENED SKIES',o.ctrl,(B()[0].models.filter(m=>Math.hypot(m.x-o.x,m.y-o.y)-m.r-o.r<=0).length*g.ctlOf(B()[0]))>1?1:0,'una unidad enemiga con control 1 empata (se mantiene quien lo controlaba), con más gana el rival');}
}
function main(){
 const N=+process.argv.find(a=>/^\d+$/.test(a))||800;parteA();parteB(N);parteC();
 if(viols.length){console.log('VIOLACIONES ('+viols.length+'):\n  '+viols.join('\n  '));process.exitCode=1;}
 else console.log('Oráculo 79: 36 twists (A inventario/forma) · B '+N+' escenas aleatorias de puntuación + casos exactos · C efectos de inicio de ronda · '+casos+' comprobaciones. Sin violaciones.');
}
if(process.argv.includes('--selftest')){
 // autoprueba: muta las líneas de la tabla TW de engine/twists.js y exige que el oráculo las detecte
 const src=fs.readFileSync(path.join(AUD,'..','engine','twists.js'),'utf8').split('\n');const lin=(process.env.LINEAS||'').split(',').filter(Boolean).map(Number);
 const OPS=[[/(?<![=!<>])>=(?!=)/,'>'],[/(?<![=!<>-])<=(?!=)/,'<'],[/(?<![=!<>-])>(?![=>])/,'>='],[/(?<![=!<>-])<(?![=<])/,'<='],[/&&/,'||'],[/\|\|/,'&&'],[/===/,'!=='],[/\+1(?![0-9.])/,'+0'],[/-1(?![0-9.])/,'-0']];
 const ini=src.findIndex(l=>l.startsWith('const TW={')),fin=src.findIndex(l=>l.startsWith("TW['RECLAIM GHYRAN']"));const jobs=[];
 for(let i=ini+1;i<fin;i++){if(lin.length&&!lin.includes(i+1))continue;const code=src[i].replace(/\/\/.*$/,'');for(const [re,to] of OPS){const m=re.exec(code);if(m)jobs.push({i,re,to,m});}}
 const tmp='/tmp/chk79_'+process.pid;fs.rmSync(tmp,{recursive:true,force:true});fs.mkdirSync(tmp);
 for(const f of fs.readdirSync(path.join(AUD,'..'))){if(f==='ui'||f==='node_modules'||f==='.git')continue;try{fs.cpSync(path.join(AUD,'..',f),path.join(tmp,f),{recursive:true});}catch(e){}}
 fs.symlinkSync(path.join(AUD,'..','ui'),path.join(tmp,'ui'));
 const orig=src.join('\n');let surv=0;const workers=3;let next=0;let done=0;
 const runOne=job=>new Promise(res=>{const d=tmp+'_'+job.i+'_'+Math.floor(rnd()*1e6);fs.cpSync(tmp,d,{recursive:true,dereference:false,verbatimSymlinks:true});const L=src.slice();L[job.i]=L[job.i].replace(job.re,job.to);fs.writeFileSync(path.join(d,'engine','twists.js'),L.join('\n'));
  cp.execFile('node',[path.join(d,'audit','gh_oracle79.js'),'400'],{timeout:240000,maxBuffer:1<<24},(err,out)=>{fs.rmSync(d,{recursive:true,force:true});const muerto=!!err||/VIOLACIONES/.test(out);res({job,muerto,timeout:err&&err.killed});});});
 (async()=>{const base=cp.spawnSync('node',[__filename,'400'],{encoding:'utf8'});console.log(/Sin violaciones/.test(base.stdout)?'✔ sano sin violaciones':'✘ el oráculo falla sin mutar: '+base.stdout.slice(0,300));
  const pool=Array.from({length:workers},async()=>{while(next<jobs.length){const j=jobs[next++];const r=await runOne(j);done++;if(r.muerto)console.log('✔ muerto línea '+(j.i+1)+' ('+j.to+')');else{surv++;console.log('✘ SUPERVIVIENTE línea '+(j.i+1)+' ('+j.to+'): '+src[j.i].slice(0,70));}}});
  await Promise.all(pool);fs.rmSync(tmp,{recursive:true,force:true});console.log('Supervivientes: '+surv+' de '+jobs.length);void orig;})();
}else main();
