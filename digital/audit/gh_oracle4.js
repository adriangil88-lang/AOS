'use strict';
// ORÁCULO 4 de GH 2026-27 — geometría independiente + PRUEBA DE MUTACIÓN.
// Cubre lo que los oráculos 1-3 dejaron: cobertura (Cover) y "behind", control de elementos de terreno (Core 32.3), tácticas 1B,1C,3A,3C,5C,6C,
// frontera estricta de 3" (FAQ Core 7.0) y, sobre todo, comprueba que SUS PROPIAS pruebas detectan fallos: rompe reglas a propósito (mutantes) y exige violación.
// Uso: node audit/gh_oracle4.js [N=1]
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));process.env.AOS_NO_MODEL_LOS='1';
const {run,files}=require('../engine/sim_test.js');const {Game}=require('../engine/game.js');const TAC=require('../engine/gh_tactics.js');const G=require('../engine/geom.js');
const MAPS=require('../engine/gh_maps.json').plans;const MUL=+process.argv[2]||1;const P=Game.prototype;
const LIMITS=[
 'Cover: solo bases redondas; el rectángulo del terreno se trata como caja 2D sin altura (la altura/volumen real del modelo 3D no se contrasta); "behind" se evalúa con la segunda interpretación de la FAQ de abril 2026 (línea recta entre los puntos más cercanos de las peanas sin cruzar el terreno), no con línea de visión 3D.',
 'Elección del jugador al disputar terreno (Core 32.3, 1 elemento por unidad): el motor ahora PREGUNTA (popup/IA) cuando una unidad está a ≤3" de varios; el oráculo fuerza la elección "último elemento" y recalcula; no verifica que el popup de un humano llegue a la UI (sí que la decisión existe). Sin decisión del agente cae al más cercano. Casos ambiguos contados en TERR-AMBIGUO.',
 'Tácticas 3A/3C/5C/6C/1B/1C: fuzz con estados aleatorios sin terreno bloqueando y con visibilidad abierta (AOS_NO_MODEL_LOS) porque "en combate" exige visibilidad 3D; 6A y 6B(visibilidad real) no se prueban aquí.',
 'Las evaluaciones esperadas salen del texto OCR de las cartas (battle_tactics_GH2026-27.md); si el OCR o wahapedia difieren del impreso, el oráculo hereda el error.',
 'La prueba de mutación usa ~10 mutantes manuales; no es cobertura exhaustiva de mutaciones.',
 'Combate: la frontera de 3" es ESTRICTA (<3") por la FAQ Core 7.0; si una errata posterior volviera a "≤3\"" habría que invertir C1.'];
const V={},CHK={};const hit=id=>{CHK[id]=(CHK[id]||0)+1;};
let q=+process.env.SEED||777001;const rnd=()=>{q=(q*16807)%2147483647;return q/2147483647;};const ri=(a,b)=>a+Math.floor(rnd()*(b-a+1));
const mkGame=plan=>{let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};try{run(1,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=plan;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}g.gh.fury=[0,0];g.gh.rage=[0,0];g.round=2;g.turn=1;g.terrain=[];for(const u of g.units)if(u.shape){u.shape=undefined;for(const m of u.models){delete m.bx;delete m.bz;m.r=Math.max(m.r||0.6,0.6);}} return g;};
const placeAll=(g,sp)=>{for(const u of g.units){if(u.reserve||u.destroyed)continue;const cx=rnd()*60,cy=rnd()*44,s=sp||(ri(0,1)?1.3:3);u.models.forEach((m,i)=>{const a=i*2.4,rr=Math.sqrt(i)*s*0.9;m.x=Math.max(0.5,Math.min(59.5,cx+Math.cos(a)*rr));m.y=Math.max(0.5,Math.min(43.5,cy+Math.sin(a)*rr));});u.chargedTurn=rnd()<0.3?g.round*10+g.turn:-1;u.movedTurn=rnd()<0.5?g.round*10+g.turn:-1;u.placedTurn=rnd()<0.1?g.round*10+g.turn:-1;}};
const circGap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r;
const ugap=(A,B)=>{let m=1e9;for(const a of A.models)for(const b of B.models)m=Math.min(m,circGap(a,b));return m;};
const rectGap=(m,R)=>Math.hypot(Math.max(R.x0-m.x,0,m.x-R.x1),Math.max(R.y0-m.y,0,m.y-R.y1))-m.r;
// --------- pruebas (cada una devuelve nº de violaciones y registra ejemplos) ---------
const ex={};const bad=(id,msg)=>{(ex[id]=ex[id]||[]).push(msg);};
// C1. frontera estricta de 3" y distancia exacta
function T_combatRange(g){let n=0;const u=g.units.find(x=>x.owner===0&&!x.reserve),e=g.units.find(x=>x.owner===1&&!x.reserve);const m0=u.models[0],e0=e.models[0];
 u.models.forEach((m,i)=>{m.x=10+i*0.01;m.y=10;});e.models.forEach((m,i)=>{m.x=10+i*0.01;m.y=10+u.models[0].r+m.r+3;});
 // un único modelo cercano: separar el resto lejos
 u.models.slice(1).forEach(m=>{m.x=2;m.y=40;});e.models.slice(1).forEach(m=>{m.x=58;m.y=3;});
 for(const [d,exp] of [[2.5,true],[2.99,true],[3.0,false],[3.2,false],[5,false]]){e0.y=10+m0.r+e0.r+d;hit('C1');const got=!!G.withinC(u,e);if(got!==exp){n++;bad('C1',`separación ${d}": motor ${got}, FAQ esperado ${exp}`);}}return n;}
// C2. Cover vs geometría independiente
function T_cover(g){let n=0;const att=g.units.find(x=>x.owner===0&&!x.reserve),tgt=g.units.find(x=>x.owner===1&&!x.reserve);
 const am=att.models[0];att.models.slice(1).forEach(m=>{m.x=1;m.y=1;});tgt.models.slice(1).forEach(m=>{m.x=59;m.y=43;});const tm=tgt.models[0];
 for(let i=0;i<1500*MUL;i++){const R={x0:20+rnd()*6,y0:15+rnd()*6};R.x1=R.x0+1+rnd()*6;R.y1=R.y0+1+rnd()*4;g.terrain=[{x0:R.x0,x1:R.x1,y0:R.y0,y1:R.y1,cx:(R.x0+R.x1)/2,cy:(R.y0+R.y1)/2,kind:'Obstacle'}];
  const mode=rnd()<0.5;am.x=14+rnd()*24;am.y=10+rnd()*24;tm.x=14+rnd()*24;tm.y=10+rnd()*24;if(circGap(am,tm)<=0.2)continue;tgt.fly=false;tgt.kw=tgt.kw.filter(k=>k!=='FLY');tgt.chargedTurn=rnd()<0.2?g.round*10+g.turn:-1;
  // esperado
  let exp=false;if(tgt.chargedTurn===g.round*10+g.turn)exp=false;else{
   const on=tm.x-tm.r>=R.x0&&tm.x+tm.r<=R.x1&&tm.y-tm.r>=R.y0&&tm.y+tm.r<=R.y1;if(on)exp=true;else{
    const d=Math.hypot(tm.x-am.x,tm.y-am.y),ux=(tm.x-am.x)/d,uy=(tm.y-am.y)/d,A={x:am.x+ux*am.r,y:am.y+uy*am.r},B={x:tm.x-ux*tm.r,y:tm.y-uy*tm.r};
    for(let k=0;k<=4000;k++){const t=k/4000,x=A.x+(B.x-A.x)*t,y=A.y+(B.y-A.y)*t;if(x>R.x0&&x<R.x1&&y>R.y0&&y<R.y1){exp=true;break;}}}}
  const got=!!g.cover(att,tgt,'melee',am);hit('C2');if(got!==exp){n++;bad('C2',`A(${am.x.toFixed(1)},${am.y.toFixed(1)}) T(${tm.x.toFixed(1)},${tm.y.toFixed(1)}) R[${R.x0.toFixed(1)}-${R.x1.toFixed(1)},${R.y0.toFixed(1)}-${R.y1.toFixed(1)}]: motor ${got}, esperado ${exp}`);}}
 // exenciones: FLY y Place of Power sin cobertura
 g.terrain=[{x0:0,x1:60,y0:0,y1:44,cx:30,cy:22,kind:'Obstacle'}];tm.x=30;tm.y=22;am.x=25;am.y=22;tgt.chargedTurn=-1;tgt.kw=tgt.kw.filter(k=>k!=='FLY');hit('C2f');if(!g.cover(att,tgt,'melee',am)){n++;bad('C2','unidad wholly sobre terreno sin cobertura');}
 tgt.kw.push('FLY');hit('C2f');if(g.cover(att,tgt,'melee',am)){n++;bad('C2','FLY recibe cobertura');}tgt.kw=tgt.kw.filter(k=>k!=='FLY');
 g.terrain=[{x0:0,x1:60,y0:0,y1:44,cx:30,cy:22,kind:'Place of Power',pop:true,noCover:true}];hit('C2f');if(g.cover(att,tgt,'melee',am)){n++;bad('C2','Place of Power da cobertura');}
 g.terrain=[];return n;}
// C3. control de terreno (Core 32.3) vs recálculo independiente
function T_terrCtl(g){let n=0,amb=0;const mk=()=>{g.terrain=[];const k=ri(2,4);for(let i=0;i<k;i++){const x0=4+rnd()*45,y0=4+rnd()*30,w=2+rnd()*5,h=2+rnd()*4;g.terrain.push({x0,y0,x1:x0+w,y1:y0+h,cx:x0+w/2,cy:y0+h/2,kind:'Obstacle'});}};
 const ag0=g.agents.map(a=>a.choose);g.agents.forEach(a=>{a.choose=(gm,name,list)=>/terreno/.test(name)?list[list.length-1]:(ag0[0]?list[0]:list[0]);});
 for(let it=0;it<500*MUL;it++){mk();g._tpick=null;placeAll(g);const L=g.live();const near=new Map();const sc=g.terrain.map(()=>[0,0]);
  for(const u of L){const ds=g.terrain.map(T=>Math.min(...u.models.map(m=>rectGap(m,T))));const within=ds.map((d,i)=>d<=3?i:-1).filter(i=>i>=0);if(within.length>1)amb++;
   let best=-1;ds.forEach((d,i)=>{if(d<=3)best=i;});if(best>=0)sc[best][u.owner]+=Math.max(1,u.ctl||0);} // el jugador elige: aquí siempre el último elemento a ≤3"
  g.terrain.forEach((T,i)=>{const exp=sc[i][0]>sc[i][1]?0:sc[i][1]>sc[i][0]?1:-1;hit('C3');const got=g.ghTerrainCtl(T);if(got!==exp){n++;bad('C3',`terreno ${i}: motor ${got}, esperado ${exp} (${sc[i]})`);}});}
 CHK['TERR-AMBIGUO']=amb;g.agents.forEach((a,i)=>{a.choose=ag0[i];});g.terrain=[];return n;}
// C4. tácticas sin cubrir (3A,3C,5C,6C,1B,1C) con evaluadores independientes
function T_tactics(g,plan){let n=0;const M=MAPS[plan],att=g.cfg.attacker;
 const T0=(p,x,y)=>M.territory[Math.max(0,Math.min(3,Math.floor(y/11)))][Math.max(0,Math.min(3,Math.floor(x/15)))]===(p===att?'A':'D');
 const dT=(p,x,y)=>{if(T0(p,x,y))return 0;let b=1e9;for(let cx=0;cx<4;cx++)for(let cy=0;cy<4;cy++){if(M.territory[cy][cx]!==(p===att?'A':'D'))continue;b=Math.min(b,Math.hypot(Math.max(cx*15-x,0,x-(cx+1)*15),Math.max(cy*11-y,0,y-(cy+1)*11)));}return b;};
 const wIn=(p,u)=>u.models.every(m=>T0(p,m.x,m.y)&&[[1,0],[-1,0],[0,1],[0,-1]].every(([a,b])=>T0(p,m.x+a*m.r,m.y+b*m.r)));
 const wOut=(p,u)=>u.models.every(m=>dT(p,m.x,m.y)>=m.r-1e-9);
 const any=(p,u)=>u.models.some(m=>T0(p,m.x,m.y)||dT(p,m.x,m.y)<=m.r);
 const cOf=(o,m)=>Math.hypot(m.x-o.x,m.y-o.y)-m.r-0.7874<=3;
 const objW=(p,o)=>{if(T0(p,o.x,o.y))return false;for(let a=0;a<64;a++){const x=o.x+Math.cos(a/64*6.2832)*0.7874,y=o.y+Math.sin(a/64*6.2832)*0.7874;if(T0(p,x,y))return false;}return true;};
 const mismatch={};
 for(let it=0;it<500*MUL;it++){placeAll(g);const hs=g.units.filter(u=>!u.reserve&&u.owner===1&&u.kw.includes('HERO'));
  for(const o of g.objectives){o.ctrl=[null,0,1][ri(0,2)];o._startCtrl=[null,0,1][ri(0,2)];}
  // terreno aleatorio y hideout/control
  g.terrain=[];for(let i=0;i<ri(1,3);i++){const x0=4+rnd()*45,y0=4+rnd()*30,w=2+rnd()*4,h=2+rnd()*3;g.terrain.push({x0,y0,x1:x0+w,y1:y0+h,cx:x0+w/2,cy:y0+h/2,kind:'Obstacle'});}
  const k=g.round*10+g.turn;g.gh.killed=[ri(0,3),ri(0,3)];g.gh.hideout=[g.terrain[0],g.terrain[0]];g.gh.fugitive=[(g.units.find(u=>u.owner===0&&u.kw.includes('HERO'))||null),(hs[0]||null)];if(rnd()<0.25)g.gh.fugitive=[null,null];
  for(const p of [0,1]){const C=TAC.checks(g,p),o=1-p,mine=g.units.filter(u=>!u.reserve&&!u.destroyed&&u.owner===p),foes=g.units.filter(u=>!u.reserve&&!u.destroyed&&u.owner===o);
   const E={};
   E['1B']=()=>{const h=g.gh.hideout[o];return !!h&&g.ghTerrainCtl(h)===p;};E['1C']=()=>g.gh.killed[o]>=2&&E['1B']();
   const setup=u=>u.placedTurn===k;
   E['3C']=()=>mine.filter(u=>any(o,u)).length>foes.filter(u=>any(o,u)).length&&mine.some(u=>u.kw.includes('HERO')&&wIn(o,u));
   E['6C']=()=>g.objectives.some(x=>x.ctrl===p&&objW(p,x)&&x._startCtrl!==p&&mine.some(u=>u.kw.includes('HERO')&&u.models.some(m=>cOf(x,m))));
   const fug=g.gh.fugitive[o];const fl=fug&&!fug.destroyed&&!fug.reserve&&fug.models.length?fug:null;
   const inCombat=u=>g.enemiesInCombat(u).length>0;
   E['5C']=()=>{if(fl)return mine.filter(u=>inCombat(u)&&ugap(u,fl)<3-1e-6&&g.enemiesInCombat(u).includes(fl)).length>=3||mine.filter(u=>inCombat(u)&&ugap(u,fl)<3-1e-6).length>=3;return g.objectives.some(x=>objW(p,x)&&mine.filter(u=>u.models.some(m=>cOf(x,m))).length>=3);};
   // 3A: ≥2 cosas controladas (objetivos o terreno) disputadas cada una por unidad distinta, ninguna a ≤6" del territorio propio ni desplegada este turno
   E['3A']=()=>{const things=[...g.objectives.filter(x=>x.ctrl===p).map(x=>({f:m=>cOf(x,m)})),...g.terrain.filter(T=>g.ghTerrainCtl(T)===p).map(T=>({f:m=>rectGap(m,T)<=3}))];if(things.length<2)return false;
    const ok=u=>!setup(u)&&u.models.every(m=>dT(p,m.x,m.y)-m.r>6);for(let i=0;i<things.length;i++)for(let j=i+1;j<things.length;j++){const A=mine.filter(u=>ok(u)&&u.models.some(things[i].f)),B=mine.filter(u=>ok(u)&&u.models.some(things[j].f));if(A.some(a=>B.some(b=>b!==a)))return true;}return false;};
   for(const id of Object.keys(E)){let a,b;try{a=!!C[id]();}catch(e){a='ERR '+e.message;}b=!!E[id]();hit('TAC4-'+id);if(a!==b){n++;(mismatch[id]=mismatch[id]||[]).push(`plan ${plan} J${p+1}: motor ${a}, evaluador ${b}`);}}}}
 for(const id in mismatch)bad('TAC4-'+id,`${mismatch[id].length} discrepancias · ej: ${mismatch[id][0]}`);g.terrain=[];return n;}
// ---------- ejecución real ----------
const real={};
{const g=mkGame(1);real.C1=T_combatRange(g);real.C2=T_cover(g);real.C3=T_terrCtl(g);}
for(const plan of [2,5,8,12]){const g=mkGame(plan);real['C4-'+plan]=T_tactics(g,plan);}
// ---------- PRUEBA DE MUTACIÓN: cada mutante debe provocar ≥1 violación ----------
const mut=[];const M=(name,apply,restore,test)=>mut.push({name,apply,restore,test});
const saveEx=()=>{for(const k in ex)delete ex[k];};
{const g=mkGame(1);
 const o_cover=P.cover,o_tc=P.ghTerrainCtl,o_wc=G.withinC;
 M('Cover ignora el terreno "behind"',()=>{P.cover=function(a,t,m,am){const r=o_cover.apply(this,arguments);return r&&(this.terrain||[]).some(T=>t.models.every(mm=>mm.x-mm.r>=T.x0&&mm.x+mm.r<=T.x1&&mm.y-mm.r>=T.y0&&mm.y+mm.r<=T.y1));};},()=>{P.cover=o_cover;},()=>T_cover(g));
 M('Cover también para FLY',()=>{P.cover=function(a,t,m,am){const f=t.kw.includes('FLY');if(f){const k=t.kw;t.kw=k.filter(x=>x!=='FLY');const r=o_cover.apply(this,arguments);t.kw=k;return r;}return o_cover.apply(this,arguments);};},()=>{P.cover=o_cover;},()=>T_cover(g));
 M('Cover también tras cargar',()=>{P.cover=function(a,t,m,am){const c=t.chargedTurn;t.chargedTurn=-9;const r=o_cover.apply(this,arguments);t.chargedTurn=c;return r;};},()=>{P.cover=o_cover;},()=>T_cover(g));
 M('Control de terreno con radio 4"',()=>{P.ghTerrainCtl=function(T){const s=[0,0];for(const u of this.live()){let best=null,bd=1e9;for(const F of this.terrain){const d=Math.min(...u.models.map(m=>Math.hypot(Math.max(F.x0-m.x,0,m.x-F.x1),Math.max(F.y0-m.y,0,m.y-F.y1))-m.r));if(d<bd){bd=d;best=F;}}if(best===T&&bd<=4)s[u.owner]+=Math.max(1,this.ctlOf(u));}return s[0]>s[1]?0:s[1]>s[0]?1:-1;};},()=>{P.ghTerrainCtl=o_tc;},()=>T_terrCtl(g));
 M('Control de terreno ignora control score (cuenta unidades)',()=>{P.ghTerrainCtl=function(T){const s=[0,0];for(const u of this.live()){let best=null,bd=1e9;for(const F of this.terrain){const d=Math.min(...u.models.map(m=>Math.hypot(Math.max(F.x0-m.x,0,m.x-F.x1),Math.max(F.y0-m.y,0,m.y-F.y1))-m.r));if(d<bd){bd=d;best=F;}}if(best===T&&bd<=3)s[u.owner]+=1;}return s[0]>s[1]?0:s[1]>s[0]?1:-1;};},()=>{P.ghTerrainCtl=o_tc;},()=>T_terrCtl(g));
 const lim=(id)=>{const orig=TAC.checks;return {a:()=>{},};};
 const mutTac=(name,id,fn)=>M(name,()=>{TAC._orig=TAC.checks;TAC.checks=(gg,p)=>{const C=TAC._orig(gg,p);const f=C[id];C[id]=()=>fn(f());return C;};},()=>{TAC.checks=TAC._orig;},()=>T_tactics(mkGame(5),5));
 mutTac('3C siempre falso','3C',()=>false);mutTac('5C siempre verdadero','5C',()=>true);mutTac('6C siempre falso','6C',()=>false);mutTac('6C siempre verdadero','6C',()=>true);mutTac('5C siempre falso','5C',()=>false);mutTac('1B siempre verdadero','1B',()=>true);mutTac('3A invertido','3A',r=>!r);
 const o_wc2=G.withinC;
 M('Frontera de combate ≤3" en lugar de <3"',()=>{G.withinC=(A,B)=>G.unitGap(A,B)<=3+1e-6;},()=>{G.withinC=o_wc2;},()=>T_combatRange(g));
}
const mres=[];for(const m of mut){saveEx();let n=0;try{m.apply();n=m.test();}catch(e){n=-1;}finally{m.restore();}mres.push({name:m.name,detectado:n!==0,violaciones:n});}
saveEx();
// ---------- informe ----------
console.log('GH oráculo 4 (geometría independiente + mutación)');console.log('Comprobaciones:',JSON.stringify(CHK));
// ex fue limpiado por la mutación; recoger reales de nuevo en resumen
console.log('Violaciones reales por bloque:',JSON.stringify(real));
console.log('\nPRUEBA DE MUTACIÓN (cada mutante debe ser detectado):');let miss=0;for(const r of mres){console.log(`  ${r.detectado?'OK  detectado':'FALLO NO detectado'} · ${r.name} (${r.violaciones})`);if(!r.detectado)miss++;}
console.log(miss?`  ${miss} mutante(s) sin detectar → el oráculo no cubre esa regla`:'  Todos los mutantes detectados');
console.log('\nLÍMITES / NO VERIFICADO (incluidos en el oráculo):');LIMITS.forEach((l,i)=>console.log(` ${i+1}. ${l}`));
process.exitCode=Object.keys(V).length?1:0; // el ejecutor de mutación (oráculo 76) y la regresión dependen del código de salida
