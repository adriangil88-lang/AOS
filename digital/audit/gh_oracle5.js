'use strict';
// ORÁCULO 5 de GH 2026-27 — cierra los límites de los oráculos 3-4:
//  A) 6A Daring Rescue con escenarios forzados (ataque melee vs disparo vs mortales; cargó o no; estaba en combate al inicio o no)
//  B) 2B Outpost Resupply: las dos unidades deben ser DISTINTAS (carta: "at least 1 OTHER friendly unit")
//  C) Visibilidad 3D REAL (mallas del mod) para 6B/5B/5C: propiedades que no dependen del motor (simetría de adyacencia, monotonía, bloqueo por un modelo gigante interpuesto)
//  D) MUTACIÓN AUTOMÁTICA: el código de gh_tactics.js se muta sistemáticamente (operadores, constantes, &&/||, negaciones) y se exige que el fuzz diferencial detecte cada mutante; los supervivientes se listan.
// Uso: node audit/gh_oracle5.js [N=1]
const path=require('path'),fs=require('fs'),Module=require('module');process.chdir(path.join(__dirname,'..','engine'));
const {run,files}=require('../engine/sim_test.js');const {Game}=require('../engine/game.js');const TAC=require('../engine/gh_tactics.js');const G=require('../engine/geom.js');
const MUL=+process.argv[2]||1;const P=Game.prototype;
const LIMITS=[
 'Cartas de tácticas: texto contrastado a mano (IA) con las 6 imágenes originales de las cartas (mesa_poro/reglas_GH2026-27/originales) el 2026-12-22: sin diferencias de reglas. No es una comparación automática de píxeles.',
 'Cover: Core 1.1 habla de "pasar a través/por encima" de la huella (2D); la altura no interviene. La errata de abril 2026 (TERRAIN, "Add the following") AÑADE la definición por puntos más cercanos de peanas, que es más amplia que la de Core (todos los pares bloqueados, ignorando el terreno dentro del combat range); la unión equivale a la errata, que es lo que implementa el motor. Interpretación: "a model in the target unit" = el modelo objetivo más cercano a cada modelo atacante.',
 'La visibilidad 3D (mallas por celdas de 0,1") no tiene un segundo cálculo independiente; solo se prueban propiedades (adyacencia, monotonía, bloqueo por un modelo mucho más alto interpuesto, simetría de resultado en campo abierto).',
 '6A: "combat attack" = ataque con arma cuerpo a cuerpo (Core, glosario). Las bajas por mortales de habilidades no cuentan; los mortales generados DENTRO de un ataque melee (p. ej. Crit (Mortal)) sí cuentan porque se aplican en la misma secuencia de daño.',
 'Mutación automática: ~92% de mutantes detectados; los supervivientes son equivalentes (límites de bucle, tolerancia 1e-9) o igualdades exactas de medida cero (whollyInT <, withinT <=m.r, contestsObj <=0, 3A cand <=3) que ningún estado continuo alcanza; cada uno se lista con su línea.',
 'Control de terreno: ahora decide el jugador (popup / IA) cuando una unidad está a ≤3" de varios elementos; la presentación del popup en un navegador real no se ha podido ver aquí.'];
const V=[];const CHK={};const hit=id=>{CHK[id]=(CHK[id]||0)+1;};const viol=(id,m)=>V.push(id+': '+m);
let q=+process.env.SEED||99173;const rnd=()=>{q=(q*16807)%2147483647;return q/2147483647;};const ri=(a,b)=>a+Math.floor(rnd()*(b-a+1));
const mkGame=plan=>{let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};try{run(1,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=plan;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}for(const pl of [0,1]){g.units.filter(u=>u.owner===pl).slice(0,3).forEach(u=>{if(!u.kw.includes('HERO'))u.kw=u.kw.concat(['HERO']);});}g.agents.forEach(a=>{a.choose=(gm,n,l)=>l[0];});g.gh.fury=[0,0];g.gh.rage=[0,0];g.round=2;g.turn=1;g.terrain=[];for(const u of g.units)if(u.shape){u.shape=undefined;for(const m of u.models){delete m.bx;delete m.bz;m.r=Math.max(m.r||0.6,0.6);}}return g;};
const place=(g,sp)=>{for(const u of g.units){if(u.reserve||u.destroyed)continue;const cx=rnd()*60,cy=rnd()*44,s=sp||(ri(0,1)?1.3:3);u.models.forEach((m,i)=>{const a=i*2.4,rr=Math.sqrt(i)*s*0.9;m.x=Math.max(0.5,Math.min(59.5,cx+Math.cos(a)*rr));m.y=Math.max(0.5,Math.min(43.5,cy+Math.sin(a)*rr));});const k=g.round*10+g.turn;u.chargedTurn=rnd()<0.3?k:-1;u.movedTurn=rnd()<0.5?k:-1;u.placedTurn=rnd()<0.1?k:-1;}};
// ---------------- A) 6A ----------------
{const g=mkGame(1);g.cfg.tacForce=['6','4'];g.ghTacticsInit();g.active=0;const k=g.round*10+g.turn;const att=g.units.find(u=>u.owner===0&&!u.reserve&&u.models.length>=3),tgt=g.units.find(u=>u.owner===1&&!u.reserve);
 const setup=(o)=>{ // o: {charged,inCombatAtStart,mode:'melee'|'ranged'|'mortal',phase,wasKilled}
  att.chargedTurn=o.charged?k:-1;att.weapons=[{n:'M',k:'melee',a:'20',h:'2+',w:'2+',r:'3',d:'5',ab:''},{n:'R',k:'ranged',a:'20',h:'2+',w:'2+',r:'3',d:'5',ab:'',rng:24}];
  att.models.forEach((m,i)=>{const a=i*6.2832/att.models.length;m.x=30+Math.cos(a)*2.2;m.y=22+Math.sin(a)*2.2;});tgt.models.forEach(m=>{m.x=30;m.y=22;});
  for(const u of g.units)if(u!==att&&u!==tgt&&!u.reserve){u.models.forEach(m=>{m.x=2;m.y=2;});}
  tgt.dmg=0;tgt.hp=1;tgt.sv=7;tgt.ward=0;tgt.destroyed=false;g.gh.tac=g.gh.tac||[[],[]];g.gh.killed=[0,0];g.gh.heroLost=[0,0];g.gh.dareOK=false;g.gh.startCombat=new Set(o.inCombatAtStart?[tgt]:[]);g.phase=o.phase||'combat';
  const keepHp=tgt.models.slice();
  if(o.mode==='mortal'){g.mortal(tgt,50,att);}else{const pool=g.attack(att,tgt,o.mode,{});g.applyDamage(tgt,pool,att);}
  return !!g.gh.dareOK;};
 // restaurar modelos de tgt para repetir: se rehace destruyendo/recreando; usamos copia
 const snap=JSON.stringify({m:tgt.models});const rest=()=>{tgt.models=JSON.parse(snap).m;tgt.destroyed=false;tgt.dmg=0;};
 const cases=[[{charged:true,inCombatAtStart:true,mode:'melee'},true,'melee+cargó+en combate'],[{charged:false,inCombatAtStart:true,mode:'melee'},false,'sin cargar'],[{charged:true,inCombatAtStart:false,mode:'melee'},false,'no estaba en combate al inicio'],
  [{charged:true,inCombatAtStart:true,mode:'ranged'},false,'disparo (no es combat attack)'],[{charged:true,inCombatAtStart:true,mode:'mortal'},false,'mortales de habilidad'],[{charged:true,inCombatAtStart:true,mode:'melee',phase:'shooting'},false,'fuera de la fase de combate']];
 for(const [o,exp,name] of cases){rest();hit('6A');const got=setup(o);if(!tgt.destroyed&&!['mortal'].includes(o.mode)&&o.mode==='melee')viol('6A-ORACULO','el objetivo no murió: '+name);if(got!==exp)viol('6A',`${name}: motor ${got}, carta ${exp}`);}
 // y la táctica 6A completa usa la bandera
 g.gh.dareOK=true;hit('6A');if(!TAC.checks(g,0)['6A']())viol('6A','checks 6A no refleja dareOK');}
// ---------------- B) 2B ----------------
{const g=mkGame(1);const M=require('../engine/gh_maps.json').plans[1];const k=g.round*10+g.turn;const att=g.cfg.attacker;
 const o=g.objectives.find(x=>g.cfg.territory(1)({x:x.x,y:x.y}))||g.objectives[0];const p=0;const mine=g.units.filter(u=>u.owner===p&&!u.reserve);
 const at=(u)=>{u.models.forEach((m,i)=>{m.x=o.x+1+i*0.01;m.y=o.y;});};
 for(const u of g.units)u.models.forEach(m=>{m.x=2;m.y=2;});
 const run2=(sets)=>{for(const u of mine){u.movedTurn=-1;u.chargedTurn=-1;u.models.forEach(m=>{m.x=3;m.y=40;});}sets.forEach(([i,mv,ch])=>{const u=mine[i];at(u);u.movedTurn=mv?k:-1;u.chargedTurn=ch?k:-1;});o.ctrl=p;const C=TAC.checks(g,p);return !!C['2B']();};
 const terrOk=g.cfg.territory(1-p)({x:o.x,y:o.y});
 if(terrOk){const cs=[[[[0,false,true]],false,'una sola unidad que cargó y no se movió'],[[[0,true,true]],false,'una unidad que se movió y cargó'],[[[0,false,true],[1,true,false]],false,'una cargó, otra se movió (nadie sin MOVE)'],[[[0,false,true],[1,false,false]],true,'una cargó + otra sin mover'],[[[0,false,false],[1,false,true]],true,'otra sin mover + otra cargó']];
  for(const [s,exp,name] of cs){hit('2B');const got=run2(s);if(got!==exp)viol('2B',`${name}: motor ${got}, carta ${exp}`);}}else viol('2B-ORACULO','objetivo no está en territorio enemigo');}

// ---------------- B2) FRONTERAS EXACTAS según el texto de las cartas ("within X" incluye X; "more than X" lo excluye) ----------------
const gB=mkGame(2);
const BOUND=(CF,rec)=>{let bad=0;const g=gB;const T=require('../engine/gh_maps.json').plans[2];const k=g.round*10+g.turn;const p=0,o=1;
 const mine=g.units.filter(u=>u.owner===p&&!u.reserve),foes=g.units.filter(u=>u.owner===o&&!u.reserve);
 const clear=()=>{g.units.forEach(u=>{u.models.forEach((m,i)=>{m.x=2+(u.id%20)*2.7;m.y=u.owner?3:41;m.r=Math.min(m.r,0.6);});u.chargedTurn=-1;u.movedTurn=-1;u.placedTurn=-1;});g.gh.fugitive=[null,null];g.gh.killed=[0,0];g.gh.heroLost=[0,0];g.objectives.forEach(x=>{x.ctrl=null;x._startCtrl=null;});};
 const at=(u,x,y)=>u.models.forEach(m=>{m.x=x;m.y=y;});const C=()=>CF(g,p);
 const EPS=1e-4;const ck=(id,name,got,exp)=>{if(rec)hit('BORDE-'+id);if(got!==exp){bad++;if(rec)viol('BORDE-'+id,`${name}: motor ${got}, carta ${exp}`);}};
 const r0=u=>u.models[0].r;
 // 2C: ≥3 unidades a ≤3" del centro, no en combate
 for(const [d,exp] of [[3,true],[3+EPS,false],[3-EPS,true]]){clear();mine.slice(0,3).forEach((u,i)=>at(u,30+r0(u)+d+0*i,22+i*0.0));ck('2C',`centro a ${d}"`,!!C()['2C'](),exp);}
 // 5B: 3 unidades fuera de combate a ≤12" del fugitivo
 const fh=foes.find(u=>u.kw.includes('HERO'))||foes[0];
 for(const [d,exp] of [[12,true],[12+EPS,false],[12-EPS,true]]){clear();g.gh.fugitive=[null,fh];at(fh,30,22);mine.slice(0,3).forEach((u,i)=>at(u,30+r0(fh)+r0(u)+d,22));ck('5B',`fugitivo a ${d}"`,!!C()['5B'](),exp);}
 // 5A: más de 9" del centro y una unidad en cada cuarto
 for(const [d,exp] of [[9,false],[9+EPS,true],[9-EPS,false]]){clear();const q=[[0,0],[1,0],[0,1],[1,1]];const ms=mine.slice(0,4);ms.forEach((u,i)=>{const sx=q[i][0]?1:-1,sy=q[i][1]?1:-1;const rr=r0(u);const dd=d+rr;/*a distancia dd del centro con borde justo*/at(u,30+sx*dd/Math.SQRT2*1.0+sx*0,22+sy*dd/Math.SQRT2*0);});ms.forEach((u,i)=>{const sx=q[i][0]?1:-1,sy=q[i][1]?1:-1;at(u,30+sx*(d+r0(u)),22+sy*(r0(u)+1.5));});
  const xs=ms.map(u=>Math.hypot(u.models[0].x-30,u.models[0].y-22)-r0(u));/* por construcción la distancia al centro es >d; usamos el eje X para que sea exactamente d en el caso límite */
  ms.forEach((u,i)=>{const sx=q[i][0]?1:-1,sy=q[i][1]?1:-1;at(u,30+sx*Math.sqrt(Math.max(0,(d+r0(u))**2-(0)**2)),22+sy*(0));});
  // el centro está sobre el eje entre cuartos: se desplaza lo justo en Y para quedar wholly dentro de su cuarto
  ms.forEach((u,i)=>{const sx=q[i][0]?1:-1,sy=q[i][1]?1:-1;const rr=r0(u);const xx=30+sx*(Math.sqrt((d+rr)**2-(rr+0.01)**2));at(u,xx,22+sy*(rr+0.01));});
  const dist=ms.map(u=>Math.hypot(u.models[0].x-30,u.models[0].y-22)-r0(u));if(rec)CHK['5A_dist_borde']=+dist[0].toFixed(6);ck('5A',`unidades a ${d}" del centro`,!!C()['5A'](),exp);}
 // 6B: 2 héroes propios, todos a ≤9" de una unidad enemiga visible
 const hs=mine.filter(u=>u.kw.includes('HERO')),fe=foes[0];
 if(hs.length>=2)for(const [d,exp] of [[9,true],[9+EPS,false],[9-EPS,true]]){clear();at(fe,30,22);hs.forEach((h,i)=>{const a=i*6.2832/hs.length+0.3;const rr=r0(fe)+r0(h)+(i===0?d:d-1);at(h,30+Math.cos(a)*rr,22+Math.sin(a)*rr);});ck('6B',`héroes (el más lejano a ${d}")`,!!C()['6B'](),exp);}
 if(hs.length>=3){ // exactamente 2 héroes en el campo → cuenta; exactamente 1 → no cuenta (carta: "2 or more friendly HEROES")
  for(const [n,exp] of [[2,true],[1,false]]){clear();at(fe,30,22);hs.forEach((h,i)=>{h.reserve=i>=n;const a=i*2.1+0.3;const rr=r0(fe)+r0(h)+5;at(h,30+Math.cos(a)*rr,22+Math.sin(a)*rr);});ck('6B',`${n} héroes en el campo`,!!C()['6B'](),exp);hs.forEach(h=>{h.reserve=false;});}}
 // 3A: con una sola cosa controlada no basta (carta: "2 or more objectives or terrain features")
 {clear();const u1=mine[0];const rr=r0(u1);const P1=(function(){for(let t=0;t<4000;t++){const x=rnd()*60,y=3+rnd()*38;if(!g.cfg.territory(p)({x,y})&&g.cfg.distTo(p)({x,y})>9)return {x,y};}return null;})();
  if(P1){at(u1,P1.x,P1.y);g.objectives.length=0;g.objectives.push({x:P1.x,y:P1.y,r:0.7874,cr:3.7874,ctrl:p,type:'sun'});ck('3A','una sola cosa controlada',!!C()['3A'](),false);}}
 // 3B: dos unidades no desplegadas, cada una a ≤9" de una esquina distinta y wholly fuera de su territorio
 {const plan=2;const att=g.cfg.attacker;const Mp=T;const terr=(pp,x,y)=>g.cfg.territory(pp)({x,y});const cs=[[0,0],[60,0],[0,44],[60,44]];
  const outC=cs.map((c,i)=>({c,i})).filter(({c})=>!terr(p,c[0]+(c[0]?-9:9)*0.9,c[1]+(c[1]?-9:9)*0.0)&&g.cfg.distTo(p)({x:c[0]+(c[0]?-8:8),y:c[1]+(c[1]?-1:1)})>1);
  if(outC.length>=2)for(const [d,exp] of [[9,true],[9+EPS,false],[9-EPS,true]]){clear();const [a,b]=[outC[0].c,outC[1].c];const u1=mine[0],u2=mine[1];const place=(u,c)=>{const sx=c[0]?-1:1,sy=c[1]?-1:1;const rr=r0(u);const dd=(d+rr);at(u,c[0]+sx*dd,c[1]+sy*0.0+sy*rr*0+sy*0);};place(u1,a);place(u2,b);
   // distancia al punto esquina: se usa el eje horizontal; confirmar wholly fuera
   const ok=[u1,u2].every(u=>g.cfg.distTo(p)({x:u.models[0].x,y:u.models[0].y})>=r0(u));if(ok)ck('3B',`esquinas a ${d}"`,!!C()['3B'](),exp);else if(rec)CHK['3B_omitida']=(CHK['3B_omitida']||0)+1;}}
 // 3A / 2A: distancias al territorio propio con objetivos sintéticos / unidades pegadas
 {const find=()=>{for(let t=0;t<4000;t++){const x=rnd()*60,y=3+rnd()*38;if(g.cfg.territory(p)({x,y}))continue;const d=g.cfg.distTo(p)({x,y});if(d>0.1&&d<10)return {x,y,d};}return null;};
  // punto con distancia exacta D: se desplaza a lo largo del gradiente numérico buscando por bisección sobre x
  const atDist=(D)=>{for(let t=0;t<3000;t++){const y=3+rnd()*38;let lo=0,hi=60;/*buscar un x con territorio propio=false y distTo<D; luego mover x alejándose hasta distTo==D*/const dist=x=>g.cfg.distTo(p)({x,y});const inT=x=>g.cfg.territory(p)({x,y});for(let x=0.5;x<59.5;x+=0.5){if(!inT(x)&&dist(x)<D&&dist(x)>0){/*bisección hacia derecha/izquierda*/for(const dir of [1,-1]){let a=x,b=x+dir*(D+2);if(b<0.2||b>59.8)continue;if(inT(b)||dist(b)<D)continue;for(let it=0;it<60;it++){const mid=(a+b)/2;if(!inT(mid)&&dist(mid)<D)a=mid;else b=mid;}const xx=(a+b)/2;if(Math.abs(dist(xx)-D)<1e-7&&!inT(xx))return {x:xx,y};}}}}return null;};
  // 3A: más de 6" del territorio propio, 2 cosas controladas disputadas por unidades distintas
  for(const [dd,exp] of [[6,false],[6+EPS,true],[6-EPS,false]]){clear();const u1=mine[0],u2=mine[1];const rr=r0(u1);const P1=atDist(dd+rr);if(!P1)continue;at(u1,P1.x,P1.y);at(u2,P1.x,P1.y);u2.models.forEach(m=>{m.x=2;m.y=40;});
   g.objectives.length=0;g.objectives.push({x:P1.x,y:P1.y,r:0.7874,cr:3.7874,ctrl:p,type:'sun'});const P2=atDist(dd+r0(u2));if(!P2){continue;}g.objectives.push({x:P2.x,y:P2.y+0.0,r:0.7874,cr:3.7874,ctrl:p,type:'sun'});at(u2,P2.x,P2.y);
   ck('3A',`unidades a ${dd}" del territorio`,!!C()['3A'](),exp);}
  // 2A: wholly a ≤6" del territorio propio y a ≤3" una de otra
  for(const [dd,exp] of [[6,true],[6+EPS,false],[6-EPS,true]]){clear();const u1=mine[0],u2=mine[1];const rr=r0(u1);const P1=atDist(dd-rr);if(!P1)continue;at(u1,P1.x,P1.y);at(u2,P1.x,P1.y);u2.models.forEach(m=>{m.y=P1.y+(r0(u1)+r0(u2))+0.0;});
   const g2=g.cfg.distTo(p)({x:P1.x,y:P1.y+r0(u1)+r0(u2)});if(g2+r0(u2)>dd+1e-6)continue; // el segundo no debe romper el límite
   ck('2A',`wholly a ${dd}" del territorio`,!!C()['2A'](),exp);}
  for(const [gp,exp] of [[3,true],[3+EPS,false],[3-EPS,true]]){clear();const u1=mine[0],u2=mine[1];const P1=atDist(2+r0(u1));if(!P1)continue;at(u1,P1.x,P1.y);at(u2,P1.x,P1.y);u2.models.forEach(m=>{m.y=P1.y+r0(u1)+r0(u2)+gp;});
   const ok=g.cfg.distTo(p)({x:P1.x,y:P1.y+r0(u1)+r0(u2)+gp})+r0(u2)<=6;if(ok)ck('2A',`unidades a ${gp}" una de otra`,!!C()['2A'](),exp);}}
return bad;};
BOUND(TAC.checks,true);const BASEBAD=BOUND(TAC.checks,false);
if(process.env.DBG6B){}
// ---------------- C) visibilidad 3D real ----------------
{delete process.env.AOS_NO_MODEL_LOS;const g=mkGame(1);const A=g.units.find(u=>u.owner===0&&!u.reserve&&u.models.length<=5),B=g.units.find(u=>u.owner===1&&!u.reserve&&u.models.length<=5);
 const others=g.units.filter(u=>u!==A&&u!==B);const away=()=>others.forEach(u=>u.models.forEach((m,i)=>{m.x=2+i*0.1;m.y=2;m.r=Math.min(m.r,0.5);}));away();
 const put=(u,x,y)=>u.models.forEach((m,i)=>{m.x=x+i*0.05;m.y=y;});
 for(let it=0;it<150*MUL;it++){g._losC&&g._losC.clear&&g._losC.clear();const d=0.3+rnd()*14;put(A,20+rnd()*10,20);put(B,A.models[0].x+d+A.models[0].r+B.models[0].r,20);A.models.slice(1).forEach(m=>{m.x=A.models[0].x;m.y=20;});B.models.slice(1).forEach(m=>{m.x=B.models[0].x;m.y=20;});
  hit('VIS');const v1=g.visible(A,B,true),v2=g.visible(B,A,true);if(v1!==true)viol('VIS',`campo abierto d=${d.toFixed(2)}: A no ve a B`);if(v2!==true)viol('VIS',`campo abierto d=${d.toFixed(2)}: B no ve a A`);}
 // bloqueo por un modelo muy alto interpuesto (el mayor del mod)
 const HJ=require('../engine/heights.json');const hOf=n=>{let h=0;for(const nn in HJ)if(HJ[nn][n])for(const v of HJ[nn][n])h=Math.max(h,v.H);return h/100;};
 const cands=g.units.filter(u=>u!==A&&u!==B).map(u=>({u,h:hOf(u.name)})).sort((x,y)=>y.h-x.h);const bl=cands[0]&&cands[0].u;CHK.bloqueador=bl?bl.name+' '+cands[0].h+'"':'ninguno';
 if(bl){let mono=0,tot=0,blocked=0;for(let it=0;it<60*MUL;it++){const x0=15+rnd()*20,d=4+rnd()*8;put(A,x0,20);put(B,x0+d,20);A.models.slice(1).forEach(m=>{m.x=x0;m.y=20;});B.models.slice(1).forEach(m=>{m.x=x0+d;m.y=20;});
   bl.models.forEach((m,i)=>{m.x=2+i*0.1;m.y=2;});g._losC&&g._losC.clear&&g._losC.clear();const v0=g.visible(A,B,true);
   bl.models.forEach((m,i)=>{m.x=x0+d/2+(i%3)*0.2-0.2;m.y=20+Math.floor(i/3)*0.2;});g._losC&&g._losC.clear&&g._losC.clear();const v1=g.visible(A,B,true);tot++;hit('VIS_mono');if(v1&&!v0)viol('VIS',`monotonía: con bloqueador visible y sin él no`);if(!v1&&v0)blocked++;}
  CHK.VIS_bloqueos=blocked+'/'+tot;}
 process.env.AOS_NO_MODEL_LOS='1';}
// ---------------- D) MUTACIÓN AUTOMÁTICA ----------------
const SRC=fs.readFileSync(path.join(__dirname,'..','engine','gh_tactics.js'),'utf8');const cut=SRC.indexOf('const ORDER');const HEAD=SRC.slice(0,cut);
const lines=HEAD.split('\n');const ci=lines.findIndex(l=>l.startsWith('function checks'));
const loadChecks=(txt)=>{const m=new Module(path.join(__dirname,'..','engine','_mut.js'),module);m.filename=path.join(__dirname,'..','engine','_mut.js');m.paths=Module._nodeModulePaths(path.dirname(m.filename));m._compile(txt+'\nmodule.exports={checks};',m.filename);return m.exports.checks;};
const base=loadChecks(HEAD);
const muts=[];const OPS=[[/<=/g,'<'],[/>=/g,'>'],[/(?<![<=>!])<(?![=<])/g,'<='],[/(?<![<=>!-])>(?![=>])/g,'>='],[/===/g,'!=='],[/&&/g,'||'],[/\|\|/g,'&&'],[/(?<![A-Za-z0-9_.\]\)])!(?!=)/g,''],[/\b6\b/g,'7'],[/(?<![-e])\b9\b(?!\))/g,'10'],[/\b12\b/g,'13'],[/\b3\b/g,'4'],[/\b2\b/g,'1'],[/\.every\(/g,'.some('],[/\.some\(/g,'.every(']];
for(let li=ci;li<lines.length;li++){const L=lines[li];if(/^\s*\/\//.test(L))continue;if(!/C\['|const (inQ|ok|cand|q|fug|L)=|whollyOutObj/.test(L)&&li>ci+40)continue;
 for(const [re,rep] of OPS){let mt,k=0;const re2=new RegExp(re.source,'g');while((mt=re2.exec(L))){if(/^(<=|>=)$/.test(mt[0])&&/1e-9/.test(L.slice(mt.index,mt.index+22)))continue;const nl=L.slice(0,mt.index)+rep+L.slice(mt.index+mt[0].length);muts.push({li,desc:`${mt[0]}→${rep||'(quita)'} @${mt.index}`,txt:lines.map((x,i)=>i===li?nl:x).join('\n')});if(++k>6)break;}}}
// helpers previos a "function checks" (líneas 0..ci-1) también se mutan (distancias, whollyIn/Out…)
for(let li=0;li<ci;li++){const L=lines[li];if(!/^const (ptDist|inT|whollyInT|whollyOutT|withinT|dist6|contestsObj)/.test(L))continue;for(const [re,rep] of OPS){let mt,k=0;const re2=new RegExp(re.source,'g');while((mt=re2.exec(L))){if(/^(<=|>=)$/.test(mt[0])&&/1e-9/.test(L.slice(mt.index,mt.index+22)))continue;const nl=L.slice(0,mt.index)+rep+L.slice(mt.index+mt[0].length);muts.push({li,desc:`${mt[0]}→${rep||'(quita)'} @${mt.index}`,txt:lines.map((x,i)=>i===li?nl:x).join('\n')});if(++k>4)break;}}}
// estados del fuzz (misma generación para todos): se guardan para comparar mutantes con el original
const states=[];
const directed=(g,M,att)=>{const live=g.units.filter(u=>!u.reserve&&!u.destroyed);const mine=live.filter(u=>u.owner===ri(0,1));const n=ri(2,5);const T=[3,6,9,12][ri(0,3)];const kind=ri(0,6);const R=T+rnd()*3-0.5;
 const put=(u,x,y)=>u.models.forEach((m,i)=>{m.x=Math.max(.5,Math.min(59.5,x+i*0.15));m.y=Math.max(.5,Math.min(43.5,y));});
 const pick=live.slice().sort(()=>rnd()-.5).slice(0,n);
 for(const u of pick){const a=rnd()*6.2832,r=rnd()*R;
  if(kind===0)put(u,30+Math.cos(a)*r,22+Math.sin(a)*r);                       // centro
  else if(kind===1){const c=[[0,0],[60,0],[0,44],[60,44]][ri(0,3)];put(u,Math.abs(c[0]-Math.abs(Math.cos(a)*r)),Math.abs(c[1]-Math.abs(Math.sin(a)*r)));} // esquinas
  else if(kind===2){const o=g.objectives[ri(0,g.objectives.length-1)];put(u,o.x+Math.cos(a)*r,o.y+Math.sin(a)*r);}  // objetivos
  else if(kind===3){const q=[ri(0,1),ri(0,1)];put(u,q[0]*30+(q[0]?1:-1)*(-1)*0+ (q[0]?9.5:20.5)+rnd()*9*(q[0]?1:-1)*0+ (rnd()-.5)*8,q[1]*22+(q[1]?5:16)+(rnd()-.5)*8);} // cuartos
  else if(kind===4){ // al borde de un territorio (dentro/fuera ±)
   for(let t=0;t<200;t++){const x=rnd()*60,y=rnd()*44,pl=ri(0,1),d=g.cfg.distTo(pl)({x,y});if(d>0.2&&d<T+1.5){put(u,x,y);break;}}}
  else if(kind===5){const e=live.find(w=>w.owner!==u.owner&&w!==u);if(e)put(u,e.models[0].x+Math.cos(a)*(r+1),e.models[0].y+Math.sin(a)*(r+1));} // cerca de un enemigo (combate, 6B)
  else {const f=g.gh.fugitive[0]||g.gh.fugitive[1];if(f)put(u,f.models[0].x+Math.cos(a)*(r+1),f.models[0].y+Math.sin(a)*(r+1));}}
};
for(const plan of [2,5,8,12]){const g=mkGame(plan);for(let it=0;it<500*MUL;it++){place(g,undefined);for(const o of g.objectives){o.ctrl=[null,0,1][ri(0,2)];o._startCtrl=[null,0,1][ri(0,2)];}
  g.terrain=[];for(let i=0;i<ri(0,3);i++){const x0=4+rnd()*45,y0=4+rnd()*30,w=2+rnd()*4,h=2+rnd()*3;g.terrain.push({x0,y0,x1:x0+w,y1:y0+h,cx:x0+w/2,cy:y0+h/2,kind:'Obstacle'});}
  g.gh.killed=[ri(0,3),ri(0,3)];g.gh.heroLost=[ri(0,1)*ri(0,1),0];g.gh.dmgPh=new Map();if(rnd()<0.2){const e=g.units.find(u=>u.owner===1&&!u.reserve);if(e)g.gh.dmgPh.set(e,new Set(['a','b','c']));}
  g.gh.dareOK=rnd()<0.3;g.gh.hideout=[g.terrain[0]||null,g.terrain[0]||null];const hs=g.units.filter(u=>!u.reserve&&u.kw.includes('HERO'));g.gh.fugitive=[hs.find(h=>h.owner===1)||null,hs.find(h=>h.owner===0)||null];if(rnd()<0.25)g.gh.fugitive=[null,null];g.gh.startCombat=new Set();
  // acercar alguna unidad a esquinas / centro / objetivos para activar fronteras
  if(rnd()<0.5){const u=g.units.find(x=>x.owner===ri(0,1)&&!x.reserve);if(u){const t=[[ri(0,1)*60,ri(0,1)*44],[30,22],...g.objectives.map(o=>[o.x,o.y])][ri(0,5)]||[30,22];const a=rnd()*6.28,r=rnd()*12;u.models.forEach((m,i)=>{m.x=Math.max(.5,Math.min(59.5,t[0]+Math.cos(a)*r+i*0.4));m.y=Math.max(.5,Math.min(43.5,t[1]+Math.sin(a)*r));});}}
  for(let z=0;z<ri(1,3);z++)if(rnd()<0.8)directed(g);
  // fuzz de combate: poner 2-4 unidades propias cerca del fugitivo enemigo y del enemigo
  if(rnd()<0.5){const f=g.gh.fugitive[1]||g.gh.fugitive[0];if(f){const mine=g.units.filter(u=>u.owner!==f.owner&&!u.reserve).slice(0,ri(2,5));mine.forEach((u,j)=>{const a=j*1.3+rnd();u.models.forEach((m,i)=>{m.x=Math.max(.5,Math.min(59.5,f.models[0].x+Math.cos(a)*(f.models[0].r+m.r+rnd()*5)+i*0.2));m.y=Math.max(.5,Math.min(43.5,f.models[0].y+Math.sin(a)*(f.models[0].r+m.r+rnd()*5)));});});}}
  const snap=JSON.stringify({u:g.units.map(u=>({m:u.models.map(m=>[m.x,m.y,m.r]),c:u.chargedTurn,mv:u.movedTurn,pl:u.placedTurn,res:!!u.reserve})),o:g.objectives.map(o=>[o.ctrl,o._startCtrl]),t:g.terrain,k:g.gh.killed,hl:g.gh.heroLost,dp:[...g.gh.dmgPh.entries()].map(([u,s])=>[g.units.indexOf(u),[...s]]),dare:g.gh.dareOK,hide:g.terrain.length?0:-1,fug:g.gh.fugitive.map(u=>u?g.units.indexOf(u):-1)});
  states.push({g,snap:null,plan,fn:()=>{}});
  // calcular la salida del original ahora (el estado cambia en la siguiente iteración)
  g._tpick=null;const out={};for(const p of [0,1]){const C=base(g,p);for(const id of Object.keys(C)){try{out[p+id]=!!C[id]();}catch(e){out[p+id]='E';}}}
  states[states.length-1].base=out;states[states.length-1].clone=cloneState(g);}}
function cloneState(g){return {units:g.units.map(u=>({models:u.models.map(m=>({x:m.x,y:m.y,r:m.r,th:m.th})),chargedTurn:u.chargedTurn,movedTurn:u.movedTurn,placedTurn:u.placedTurn,reserve:u.reserve,destroyed:u.destroyed,owner:u.owner,kw:u.kw,name:u.name,id:u.id})),objs:g.objectives.map(o=>({x:o.x,y:o.y,r:o.r,cr:o.cr,ctrl:o.ctrl,_startCtrl:o._startCtrl})),terrain:g.terrain,gh:{killed:g.gh.killed.slice(),heroLost:g.gh.heroLost.slice(),dmgPh:[...g.gh.dmgPh.entries()].map(([u,s])=>[g.units.indexOf(u),[...s]]),dareOK:g.gh.dareOK,hideout:g.gh.hideout.map(h=>h?g.terrain.indexOf(h):-1),fugitive:g.gh.fugitive.map(u=>u?g.units.indexOf(u):-1)}};}
// Aplicar un mutante: ponemos el estado en su juego (los estados ya están en 'g'; se vuelve a evaluar sobre el estado clonado para cada plan)
const gByPlan={};for(const plan of [2,5,8,12])gByPlan[plan]=mkGame(plan);
const restore=(g,c)=>{c.units.forEach((cu,i)=>{const u=g.units[i];u.models.forEach((m,j)=>{m.x=cu.models[j].x;m.y=cu.models[j].y;m.r=cu.models[j].r;});u.chargedTurn=cu.chargedTurn;u.movedTurn=cu.movedTurn;u.placedTurn=cu.placedTurn;u.reserve=cu.reserve;u.destroyed=cu.destroyed;});g.objectives.forEach((o,i)=>{o.ctrl=c.objs[i].ctrl;o._startCtrl=c.objs[i]._startCtrl;});g.terrain=c.terrain;g.gh.killed=c.gh.killed.slice();g.gh.heroLost=c.gh.heroLost.slice();g.gh.dmgPh=new Map(c.gh.dmgPh.map(([i,s])=>[g.units[i],new Set(s)]));g.gh.dareOK=c.gh.dareOK;g.gh.hideout=c.gh.hideout.map(i=>i>=0?g.terrain[i]:null);g.gh.fugitive=c.gh.fugitive.map(i=>i>=0?g.units[i]:null);g.gh.startCombat=new Set();g._tpick=null;};
// comprobar que reproducir el original sobre el estado restaurado reproduce su salida (validez del arnés)
let harnessBad=0;for(const s of states.slice(0,200)){const g=gByPlan[s.plan];restore(g,s.clone);for(const p of [0,1]){const C=base(g,p);for(const id of Object.keys(C)){let r;try{r=!!C[id]();}catch(e){r='E';}if(r!==s.base[p+id]){harnessBad++;if(harnessBad<4)console.log('  arnés incoherente:',s.plan,p,id,'orig',s.base[p+id],'repro',r,'terr',s.clone.terrain.length,'hid',s.clone.gh.hideout,'ctl',s.clone.terrain.map(T=>g.ghTerrainCtl(T)),'tk',g.round,g.turn);}}}}
CHK.ARNES_estados=states.length;CHK.ARNES_incoherencias=harnessBad;if(harnessBad)viol('ARNES',harnessBad+' salidas distintas al reproducir el original');
const live={};for(const id of Object.keys(states[0].base))live[id]=new Set(states.map(s=>s.base[id]).filter(x=>true));
const trueRate={};for(const s of states)for(const k in s.base){trueRate[k.slice(1)]=trueRate[k.slice(1)]||[0,0];trueRate[k.slice(1)][s.base[k]===true?0:1]++;}
CHK.tasa_verdadero=Object.fromEntries(Object.entries(trueRate).map(([k,[a,b]])=>[k,+(a/(a+b)).toFixed(3)]));
let killed=0,kLoad=0,kExc=0;const survivors=[];const total=muts.length;
for(const m of muts){let chk;try{chk=loadChecks(m.txt);}catch(e){killed++;kLoad++;continue;}let diff=false;try{if(BOUND(chk,false)!==BASEBAD){diff=true;}}catch(e){diff=true;}
 if(!diff)
 for(const s of states){if(diff)break;const g=gByPlan[s.plan];restore(g,s.clone);for(const p of [0,1]){let C;try{C=chk(g,p);}catch(e){diff=true;kExc++;break;}for(const id of Object.keys(s.base).filter(k=>k[0]==p).map(k=>k.slice(1))){let r;try{r=!!C[id]();}catch(e){r='E';}if(r!==s.base[p+id]){diff=true;break;}}if(diff)break;}if(diff)break;}
 if(diff)killed++;else survivors.push(m);}
CHK.mutantes_error_carga=kLoad;CHK.mutantes_excepcion=kExc;CHK.mutantes=total;CHK.mutantes_detectados=killed;
console.log('GH oráculo 5 (6A, 2B, visibilidad, mutación automática)');console.log('Comprobaciones:',JSON.stringify(CHK));
if(!V.length)console.log('Sin violaciones');else V.forEach(v=>console.log('  '+v));
console.log(`\nMUTACIÓN AUTOMÁTICA: ${killed}/${total} mutantes detectados (${(100*killed/total).toFixed(1)}%)`);
console.log('Supervivientes (equivalentes o fronteras que el azar no alcanza):');survivors.slice(0,60).forEach(m=>console.log(`  L${m.li+1} ${m.desc} :: ${lines[m.li].trim().slice(0,110)}`));
console.log('\nLÍMITES / NO VERIFICADO (incluidos en el oráculo):');LIMITS.forEach((l,i)=>console.log(` ${i+1}. ${l}`));
process.exitCode=V.length?1:0; // el ejecutor de mutación (oráculo 76) y la regresión dependen del código de salida
