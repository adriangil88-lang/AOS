'use strict';
// ORÁCULO 77 — TÁCTICAS DE CARTAS (engine/cards.js), modelo independiente escrito SOLO desde el texto de cada carta (cards.json).
// Método: se generan escenas aleatorias (posiciones, objetivos, reliquias, terreno grande, eventos del turno) y se compara tacticMet(nombre, p) del motor
// con un modelo propio (geometría propia con peanas redondas, sin usar G.*, whollyIn ni helpers de cards.js). El estado del turno (g.tt) se alimenta SOLO
// emitiendo eventos reales (startTurn, destroyed, fought, modelSlain, attackDeclared), así también se prueba el seguimiento.
// Las escenas inestables (el modelo cambia al mover todo ±0,02") se descartan (frontera de medida cero) y se prueban aparte con casos deterministas EXACTOS en el borde de 3".
// Cubre: WAR OF ATTRITION, RAID, TAKE THE FLANKS, TAKE WITHOUT WARNING, HOLD GROUND, CUT OFF THE HEAD, RAZE, ATTACK ON TWO FRONTS, DO NOT WAVER, DIG TWO GRAVES,
//   MORBID CONSECRATION, DESOLATE LANDSCAPES, THE GRIP OF DEATH, PITILESS MURDER, HOLD THE CENTRE, COMB THE AREA, TAKE WHAT'S THEIRS, MATERIAL GAINS, PROTECT THE LOOT y los 5 objetivos con nombre (Daises).
// EQUIVALENTE (autoprueba): cards.js:56 WAR OF ATTRITION `length>0`→`>=0`: «más destruidas enemigas que propias» ya implica «alguna enemiga destruida» (A>B≥0 ⇒ A>0).
// Uso: node audit/gh_oracle77.js [escenas] | --selftest | --limites
// LIMITES (también con --limites): el territorio (g.cfg.territory), el control de unidad (ctlOf), el control de reliquias (relicCtrl) y el objetivo de nombre (objNames) se usan como CAJA NEGRA (los prueban otros oráculos);
//   solo peanas redondas (los óvalos los cubre el oráculo 75 G1); el texto de las cartas deja ambiguos «within 3" of the long edge in enemy territory» (el modelo usa el punto del borde dentro del territorio enemigo; el motor usa el centro del modelo, ver DIVERGENCIAS conocidas),
//   «on the battlefield» (DESOLATE: el modelo exige solo no destruida; en el motor una unidad en reserva es una sin desplegar y NO puede haber combatido este turno, divergencia inalcanzable) y COMB THE AREA sin unidades (vacuo: no se prueba); los Daises solo se prueban por nombre y control; PITILESS MURDER solo cuenta ataques de melee (el motor solo registra melee).
const path=require('path');const AUD=__dirname;process.chdir(path.join(AUD,'..','engine'));
const fs=require('fs');const cp=require('child_process');
const S=require('../engine/sim_test.js');const {run,files}=S;const {Game}=require('../engine/game.js');const P=Game.prototype;
if(process.argv.includes('--limites')){console.log(fs.readFileSync(__filename,'utf8').split('\n').filter(l=>/^\/\/ LIMITES|^\/\/   /.test(l)).join('\n'));process.exit(0);}
const viols=[];const viol=(id,msg)=>{if(viols.length<60)viols.push(id+': '+msg);else if(viols.length===60)viols.push('…');};
let seed=0x9e3779b9;const rnd=()=>{seed^=seed<<13;seed>>>=0;seed^=seed>>>17;seed^=seed<<5;seed>>>=0;return seed/4294967296;};
const ri=(a,b)=>a+Math.floor(rnd()*(b-a+1)),pick=a=>a[ri(0,a.length-1)];
const mkArena=()=>{let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};try{run(1,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'}});}finally{P.runBattle=o;}
 g.terrain=[];g.round=2;g.turn=1;g.active=0;g.initCards(g.cfg);for(const u of g.units){u.fx=[];u.destroyed=false;u.reserve=false;for(const m of u.models){delete m.bx;delete m.bz;delete m.poly;m.r=0.5;}}return g;};
// ---- modelo propio (peanas redondas)
const edge=(m,x,y)=>Math.max(0,Math.hypot(m.x-x,m.y-y)-m.r); // distancia del borde de la peana a un punto
const circ=m=>{const L=[[m.x,m.y]];for(let k=0;k<64;k++){const a=2*Math.PI*k/64;L.push([m.x+m.r*Math.cos(a),m.y+m.r*Math.sin(a)]);}return L;};
const TERR=(g,p)=>{const t=g.cfg.territory(p);return(x,y)=>t({x,y});};
const modelWholly=(g,m,p)=>{const t=TERR(g,p);return circ(m).every(q=>t(q[0],q[1]));},modelAny=(g,m,p)=>{const t=TERR(g,p);return circ(m).some(q=>t(q[0],q[1]));};
const unitWholly=(g,u,p)=>u.models.every(m=>modelWholly(g,m,p)),unitAny=(g,u,p)=>u.models.some(m=>modelAny(g,m,p));
const live=(g,p)=>g.units.filter(u=>u.owner===p&&!u.destroyed&&!u.reserve&&u.models.length>0);
const contests=(o,u)=>u.models.some(m=>Math.hypot(m.x-o.x,m.y-o.y)-m.r-(o.r||2)<=0);
const objWholly=(g,o,p)=>{const t=TERR(g,p);for(let k=0;k<64;k++){const a=2*Math.PI*k/64;if(!t(o.x+(o.r||2)*Math.cos(a),o.y+(o.r||2)*Math.sin(a)))return false;}return t(o.x,o.y);};
const RELIC=(x,y,c=-1)=>({x,y,x0:x-0.75,x1:x+0.75,y0:y-0.75,y1:y+0.75,c});
const rectGap=(m,R)=>Math.max(0,Math.hypot(Math.max(R.x0-m.x,0,m.x-R.x1),Math.max(R.y0-m.y,0,m.y-R.y1))-m.r);
const W=30,H=22;
function modelo(g,E,name,p){const q=1-p,us=live(g,p),all=[...live(g,0),...live(g,1)];
 switch(name){
 case 'WAR OF ATTRITION':return E.destroyed[q].length>0&&E.destroyed[q].length>E.destroyed[p].length;
 case 'RAID':return us.some(u=>unitWholly(g,u,q)&&!g.inCombat(u));
 case 'TAKE THE FLANKS':return us.some(u=>u.models.some(m=>m.x-m.r<=3))&&us.some(u=>u.models.some(m=>W-m.x-m.r<=3));
 case 'TAKE WITHOUT WARNING':return g.objectives.some((o,i)=>o.ctrl===p&&E.ctrl0[i]===q&&!all.filter(u=>contests(o,u)).some(u=>E.fought[u.owner].includes(u)));
 case 'HOLD GROUND':{const t=g.terrain.find(t=>t.large&&TERR(g,p)((t.x0+t.x1)/2,(t.y0+t.y1)/2));if(!t)return false;const sc=[0,0];for(const u of all)if(u.models.some(m=>rectGap(m,t)<=3))sc[u.owner]+=g.ctlOf(u);return sc[p]>sc[q];}
 case 'CUT OFF THE HEAD':return E.slainGen[q]||(E.generalEarlier[p]&&E.destroyed[q].length>0);
 case 'RAZE':return us.some(u=>u.models.some(m=>{for(const ey of [0,H])for(let x=0;x<=W;x+=0.25)if(TERR(g,q)(x,ey)&&edge(m,x,ey)<=3)return true;return false;}));
 case 'ATTACK ON TWO FRONTS':return g.objectives.filter((o,i)=>o.ctrl===p&&E.ctrl0[i]===q).length>=2;
 case 'DO NOT WAVER':return E.fought[p].length>0&&E.destroyed[p].length===0;
 case 'DIG TWO GRAVES':return E.slainIn[p]>0&&E.slainIn[q]>0;
 case 'MORBID CONSECRATION':return g.objectives.some(o=>o.ctrl===p&&!objWholly(g,o,p)&&!/Dais of Blood|Dais of the Necropolis/.test(o.name||''));
 case 'DESOLATE LANDSCAPES':return E.fought[p].some(u=>!u.destroyed&&!g.objectives.some(o=>contests(o,u)));
 case 'THE GRIP OF DEATH':return g.objectives.filter(o=>o.ctrl===p&&!objWholly(g,o,p)).length>=2;
 case 'PITILESS MURDER':{const by=new Map();for(const [u,tg] of E.atk){if(u.owner!==p||tg.size!==1)continue;const t=[...tg][0];if(t.owner!==q)continue;by.set(t,(by.get(t)||0)+1);}return [...by.values()].some(n=>n>=2);}
 case 'HOLD THE CENTRE':return us.filter(u=>u.models.some(m=>edge(m,W/2,H/2)<=3)).length>=2;
 case 'COMB THE AREA':return g.relics.length>0&&us.length>0&&us.every(u=>g.relics.some(r=>u.models.some(m=>rectGap(m,r)<=3)));
 case "TAKE WHAT'S THEIRS":return g.relics.some(r=>{if(r.c!==p)return false;const t=TERR(g,q);for(let i=0;i<=12;i++)for(let k=0;k<=12;k++)if(t(r.x0+(r.x1-r.x0)*i/12,r.y0+(r.y1-r.y0)*k/12))return true;return false;});
 case 'MATERIAL GAINS':return g.relics.filter(r=>r.c===p).length>g.relics.filter(r=>r.c===q).length;
 case 'PROTECT THE LOOT':return E.kills[p].some(k=>k);
 default:return null;}}
const NOMBRES=['WAR OF ATTRITION','RAID','TAKE THE FLANKS','TAKE WITHOUT WARNING','HOLD GROUND','CUT OFF THE HEAD','RAZE','ATTACK ON TWO FRONTS','DO NOT WAVER','DIG TWO GRAVES','MORBID CONSECRATION','DESOLATE LANDSCAPES','THE GRIP OF DEATH','PITILESS MURDER','HOLD THE CENTRE','COMB THE AREA',"TAKE WHAT'S THEIRS",'MATERIAL GAINS','PROTECT THE LOOT'];
const DAIS={'THE IGNAX DAIS':'Ignax','THE BEHEMAT DAIS':'Behemat','THE DRACOTHION DAIS':'Dracothion','THE DAIS OF BLOOD':'Dais of Blood','THE DAIS OF THE NECROPOLIS':'Dais of the Necropolis','DAIS OF THE COMET':null,'DAIS OF THE HAMMER':null};
// ---- generador de escenas
const spots=g=>{const L=[[W/2,H/2],[1,1],[W-1,H-1],[1,H/2],[W-1,H/2],[W/2,1],[W/2,H-1],[W/4,H/4],[3*W/4,3*H/4]];for(const o of g.objectives)L.push([o.x,o.y]);for(const r of g.relics||[])L.push([r.x,r.y]);return L;};
function escena(g){
 g.objectives=Array.from({length:ri(0,4)},()=>({x:1+rnd()*(W-2),y:1+rnd()*(H-2),r:2,ctrl:pick([-1,0,1]),type:'T',name:'x'}));{const NM=['Dais of Blood','Dais of the Necropolis','Ignax','Behemat','Dracothion'].sort(()=>rnd()-0.5);g.objectives.forEach((o,i)=>{if(rnd()<0.6&&NM.length)o.name=NM.pop();});}
 g.relics=Array.from({length:ri(0,3)},()=>{const x=1+rnd()*(W-2),y=1+rnd()*(H-2);return {x,y,x0:x-0.75,x1:x+0.75,y0:y-0.75,y1:y+0.75,c:pick([-1,0,1])};});g.relicCtrl=r=>r.c;g.relicCount=p=>g.relics.filter(r=>r.c===p).length;g.objNames=o=>o.name;
 g.terrain=[];if(rnd()<0.8){const cx=pick([[W/4,H/2],[3*W/4,H/2],[W/4,H/4],[3*W/4,3*H/4],[W/2,H/4]]);g.terrain.push({large:true,x0:cx[0]-2,x1:cx[0]+2,y0:cx[1]-1.5,y1:cx[1]+1.5});}
 const sp=spots(g);for(const u of g.units){u.destroyed=rnd()<0.12;u.reserve=!u.destroyed&&rnd()<0.08;u.general=false;u.ctl=ri(0,3);for(const m of u.models){m.r=pick([0.5,0.8,1.2]);const s=rnd()<0.6?pick(sp):[rnd()*W,rnd()*H];const j=rnd()<0.5?0:rnd()*3;m.x=Math.max(0.1,Math.min(W-0.1,s[0]+(rnd()-0.5)*j));m.y=Math.max(0.1,Math.min(H-0.1,s[1]+(rnd()-0.5)*j));}}
 // estado de turno por eventos
 const p0=pick([0,1]);g.active=p0;g.tt=null;if(rnd()<0.4)for(const o of g.objectives)o.ctrl=pick([0,1]);const ctrlAntes=g.objectives.map(o=>o.ctrl);
 g.emit('startTurn',{player:p0});
 if(rnd()<0.7)for(let i=0;i<g.objectives.length;i++)g.objectives[i].ctrl=pick([-1,p0,p0,1-p0]);
 const E={ctrl0:ctrlAntes.slice(),destroyed:[[],[]],fought:[[],[]],slainGen:[false,false],generalEarlier:[false,false],slainIn:[0,0],atk:new Map(),kills:[[],[]]};
 const todos=g.units;
 g.enemyGeneralDead=[false,false];if(rnd()<0.3){const p=pick([0,1]);g.enemyGeneralDead[p]=true;E.generalEarlier[p]=true;}
 for(const u of todos){ if(rnd()<0.2){const src=pick(todos);const antes=u.destroyed;u.general=rnd()<0.3;
   // la unidad se destruye este turno; src la destruye (o nadie)
   const s=(rnd()<0.7&&src.owner!==u.owner)?src:null;
   if(s&&rnd()<0.5){const m=s.models[0];if(g.relics.length&&rnd()<0.6){const r=pick(g.relics);m.x=Math.max(0.1,Math.min(W-0.1,r.x+(rnd()-0.5)*5));m.y=Math.max(0.1,Math.min(H-0.1,r.y+(rnd()-0.5)*5));}}
   g.emit('destroyed',{unit:u,src:s});E.destroyed[u.owner].push(u);if(u.general)E.slainGen[u.owner]=true;
   if(s&&g.relics.length){const near=g.relics.some(r=>s.models.some(m=>rectGap(m,r)<=3));E.kills[s.owner].push(near);} else if(s)E.kills[s.owner].push(false);}
  if(rnd()<0.25){g.emit('fought',{unit:u});E.fought[u.owner].push(u);}
  if(rnd()<0.2){const m=pick(u.models);const t=g.cfg.territory(0)({x:m.x,y:m.y})?0:1;g.emit('modelSlain',{unit:u,model:m});E.slainIn[t]++;}
  if(rnd()<0.3){const k=ri(1,2);const tg=pick(todos.filter(x=>x.owner!==u.owner));for(let i=0;i<k;i++){const t2=i===0?tg:pick(todos.filter(x=>x.owner!==u.owner));g.emit('attackDeclared',{att:u,tgt:t2,mode:'melee'});let s=E.atk.get(u);if(!s){s=new Set();E.atk.set(u,s);}s.add(t2);}}
  if(rnd()<0.05){const t2=pick(todos.filter(x=>x.owner!==u.owner));g.emit('attackDeclared',{att:u,tgt:t2,mode:'ranged'});}}
 // los modelos pueden moverse tras los eventos (la comprobación es al final del turno): se deja como está
 return {E,ctrlAntes};}
// perturba todas las posiciones para detectar escenas en el borde (el modelo debe ser estable)
function estable(g,E,name,p,v0){const sv=[];for(const u of g.units)for(const m of u.models)sv.push([m,m.x,m.y,m.r]);const so=g.objectives.map(o=>[o,o.x,o.y]);let ok=true;
 try{for(const [dx,dy,dr] of [[0.02,0,0],[-0.02,0,0],[0,0.02,0],[0,-0.02,0],[0,0,0.02],[0,0,-0.02]]){for(const [m,x,y,r] of sv){m.x=x+dx;m.y=y+dy;m.r=r+dr;}for(const [o,x,y] of so){o.x=x+dx;o.y=y+dy;}if(modelo(g,E,name,p)!==v0){ok=false;break;}}}finally{for(const [m,x,y,r] of sv){m.x=x;m.y=y;m.r=r;}for(const [o,x,y] of so){o.x=x;o.y=y;}}return ok;}
const stats={};
function escenas(N){const g=mkArena();
 for(let i=0;i<N;i++){const {E}=escena(g);
  for(const name of NOMBRES)for(const p of [0,1]){const esp=modelo(g,E,name,p);if(!estable(g,E,name,p,esp)){(stats[name]=stats[name]||{ok:0,skip:0,t:0,f:0}).skip++;continue;}
   let got;try{got=!!g.tacticMet(name,p);}catch(e){viol('EXC','tacticMet('+name+','+p+') lanza: '+e.message);continue;}
   const st=(stats[name]=stats[name]||{ok:0,skip:0,t:0,f:0});st.ok++;if(esp)st.t++;else st.f++;
   if(got!==esp)viol(name.replace(/ /g,'_'),`escena ${i}, J${p+1}: motor=${got}, modelo(texto de la carta)=${esp}`);}
  for(const [name,obj] of Object.entries(DAIS))if(obj){for(const p of [0,1]){const esp=g.objectives.some(o=>o.name===obj&&o.ctrl===p);const got=!!g.tacticMet(name,p);if(got!==esp)viol('DAIS','escena '+i+' '+name+' J'+(p+1)+': motor='+got+' esperado='+esp);}}}
 for(const name of NOMBRES){const s=stats[name]||{ok:0,t:0,f:0};if(s.ok<200||s.t<10||s.f<10)viol('COBERTURA',name+': escenas estables '+s.ok+' (verdadero '+s.t+' / falso '+s.f+'): muestra insuficiente en alguna rama');}}
// ---- casos deterministas EXACTOS en el borde (3" justos, empate, igualdad)
function exactos(){const g=mkArena();const base=()=>{g.objectives=[];g.relics=[];g.relicCtrl=r=>r.c;g.relicCount=p=>g.relics.filter(r=>r.c===p).length;g.objNames=o=>o.name;g.terrain=[];for(const u of g.units){u.destroyed=false;u.reserve=true;}g.emit('startTurn',{player:0});};
 const only=(u,x,y,r=0.5)=>{u.reserve=false;u.models.forEach((m,i)=>{m.r=r;m.x=x;m.y=y;});u.models.length=1;};
 const u0=g.units.filter(u=>u.owner===0),u1=g.units.filter(u=>u.owner===1);
 const chk=(id,got,esp,msg)=>{if(got!==esp)viol(id,'exacto: '+msg+' → motor='+got+' esperado='+esp);};
 // HOLD THE CENTRE: borde a 3" justos cuenta; 3,001 no
 base();only(u0[0],W/2+3.5,H/2);only(u0[1],W/2,H/2);chk('HOLD_THE_CENTRE',!!g.tacticMet('HOLD THE CENTRE',0),true,'una en el centro y otra con el borde a 3" justos');
 base();only(u0[0],W/2+3.5+0.001,H/2);only(u0[1],W/2,H/2);chk('HOLD_THE_CENTRE',!!g.tacticMet('HOLD THE CENTRE',0),false,'borde a 3,001"');
 base();only(u0[0],W/2,H/2);chk('HOLD_THE_CENTRE',!!g.tacticMet('HOLD THE CENTRE',0),false,'solo una unidad');
 // TAKE THE FLANKS: borde a 3" justos de cada borde corto
 base();only(u0[0],3.5,10);only(u0[1],W-3.5,10);chk('TAKE_THE_FLANKS',!!g.tacticMet('TAKE THE FLANKS',0),true,'a 3" justos de ambos bordes cortos');
 base();only(u0[0],3.501,10);only(u0[1],W-3.5,10);chk('TAKE_THE_FLANKS',!!g.tacticMet('TAKE THE FLANKS',0),false,'a 3,001" del borde izquierdo');
 base();only(u0[0],3.5,10);only(u0[1],W-3.501,10);chk('TAKE_THE_FLANKS',!!g.tacticMet('TAKE THE FLANKS',0),false,'a 3,001" del borde derecho');
 base();only(u0[0],1,10);u0[1].reserve=true;chk('TAKE_THE_FLANKS',!!g.tacticMet('TAKE THE FLANKS',0),false,'un solo flanco');
 // COMB THE AREA: 3" justos de la reliquia
 base();g.relics=[RELIC(10,10)];only(u0[0],14.25,10);chk('COMB_THE_AREA',!!g.tacticMet('COMB THE AREA',0),true,'3" justos de la reliquia (borde del rectángulo)');
 base();g.relics=[RELIC(10,10)];only(u0[0],14.251,10);chk('COMB_THE_AREA',!!g.tacticMet('COMB THE AREA',0),false,'3,001" de la reliquia');
 base();g.relics=[RELIC(10,10)];only(u0[0],10,10);only(u0[1],20,10);chk('COMB_THE_AREA',!!g.tacticMet('COMB THE AREA',0),false,'una unidad lejos de toda reliquia');
 base();g.relics=[RELIC(10,10),RELIC(20,10)];only(u0[0],10,10);only(u0[1],20,10);chk('COMB_THE_AREA',!!g.tacticMet('COMB THE AREA',0),true,'cada una cerca de una reliquia distinta');
 // MATERIAL GAINS: igualdad no cuenta
 base();g.relics=[RELIC(5,5,0),RELIC(6,6,1)];chk('MATERIAL_GAINS',!!g.tacticMet('MATERIAL GAINS',0),false,'empate de reliquias');
 base();g.relics=[RELIC(5,5,0),RELIC(6,6,1),RELIC(7,7,0)];chk('MATERIAL_GAINS',!!g.tacticMet('MATERIAL GAINS',0),true,'2 contra 1');
 // WAR OF ATTRITION: 1 vs 1 no; 2 vs 1 sí; 1 vs 0 sí
 for(const [e,m,esp] of [[0,0,false],[1,0,true],[1,1,false],[2,1,true],[1,2,false],[3,3,false]]){base();for(const u of g.units){u.reserve=false;}const A=u1.slice(0,e),B=u0.slice(0,m);for(const u of A)g.emit('destroyed',{unit:u,src:null});for(const u of B)g.emit('destroyed',{unit:u,src:null});chk('WAR_OF_ATTRITION',!!g.tacticMet('WAR OF ATTRITION',0),esp,e+' enemigas / '+m+' propias destruidas');}
 // DO NOT WAVER
 base();for(const u of g.units)u.reserve=false;g.emit('fought',{unit:u0[0]});chk('DO_NOT_WAVER',!!g.tacticMet('DO NOT WAVER',0),true,'combatió y ninguna propia destruida');
 g.emit('destroyed',{unit:u0[1],src:null});chk('DO_NOT_WAVER',!!g.tacticMet('DO NOT WAVER',0),false,'combatió pero perdió una unidad');
 // CUT OFF THE HEAD
 base();for(const u of g.units)u.reserve=false;g.enemyGeneralDead=[false,false];chk('CUT_OFF_THE_HEAD',!!g.tacticMet('CUT OFF THE HEAD',0),false,'sin general muerto');
 u1[0].general=true;g.emit('destroyed',{unit:u1[0],src:null});chk('CUT_OFF_THE_HEAD',!!g.tacticMet('CUT OFF THE HEAD',0),true,'general enemigo muerto este turno');
 base();for(const u of g.units)u.reserve=false;g.enemyGeneralDead=[true,false];chk('CUT_OFF_THE_HEAD',!!g.tacticMet('CUT OFF THE HEAD',0),false,'general muerto en turno anterior y nada destruido este turno');
 g.emit('destroyed',{unit:u1[1],src:null});chk('CUT_OFF_THE_HEAD',!!g.tacticMet('CUT OFF THE HEAD',0),true,'general muerto antes y una enemiga destruida ahora');
 // objetivos: ATTACK ON TWO FRONTS / TAKE WITHOUT WARNING
 base();g.objectives=[{x:5,y:5,r:2,ctrl:1,type:'T',name:'x'},{x:25,y:15,r:2,ctrl:1,type:'T',name:'x'}];g.emit('startTurn',{player:0});g.objectives[0].ctrl=0;chk('ATTACK_ON_TWO_FRONTS',!!g.tacticMet('ATTACK ON TWO FRONTS',0),false,'solo gana 1 objetivo');g.objectives[1].ctrl=0;chk('ATTACK_ON_TWO_FRONTS',!!g.tacticMet('ATTACK ON TWO FRONTS',0),true,'gana 2 objetivos al rival');
 base();g.objectives=[{x:5,y:5,r:2,ctrl:-1,type:'T',name:'x'},{x:25,y:15,r:2,ctrl:-1,type:'T',name:'x'}];g.emit('startTurn',{player:0});g.objectives[0].ctrl=0;g.objectives[1].ctrl=0;chk('ATTACK_ON_TWO_FRONTS',!!g.tacticMet('ATTACK ON TWO FRONTS',0),false,'2 objetivos ganados pero no eran del rival al empezar');
 base();g.objectives=[{x:5,y:5,r:2,ctrl:1,type:'T',name:'x'}];g.emit('startTurn',{player:0});g.objectives[0].ctrl=0;only(u1[0],5,5);g.emit('fought',{unit:u1[0]});chk('TAKE_WITHOUT_WARNING',!!g.tacticMet('TAKE WITHOUT WARNING',0),false,'una unidad enemiga que disputa el objetivo usó FIGHT');
 base();g.objectives=[{x:5,y:5,r:2,ctrl:1,type:'T',name:'x'}];g.emit('startTurn',{player:0});g.objectives[0].ctrl=0;only(u0[0],5,5);g.emit('fought',{unit:u0[1]});chk('TAKE_WITHOUT_WARNING',!!g.tacticMet('TAKE WITHOUT WARNING',0),true,'combate de una unidad que no disputa el objetivo');
 // PITILESS MURDER: 2 unidades sobre el mismo enemigo (solo ese enemigo)
 base();for(const u of g.units)u.reserve=false;g.emit('attackDeclared',{att:u0[0],tgt:u1[0],mode:'melee'});chk('PITILESS_MURDER',!!g.tacticMet('PITILESS MURDER',0),false,'solo una unidad ataca');
 g.emit('attackDeclared',{att:u0[1],tgt:u1[0],mode:'melee'});chk('PITILESS_MURDER',!!g.tacticMet('PITILESS MURDER',0),true,'dos unidades distintas atacan solo al mismo enemigo');
 g.emit('attackDeclared',{att:u0[1],tgt:u1[1],mode:'melee'});chk('PITILESS_MURDER',!!g.tacticMet('PITILESS MURDER',0),false,'la segunda unidad ataca también a otro enemigo (ya no es «todos sus ataques»)');
 // DIG TWO GRAVES: bajas en territorio propio y en el enemigo
 base();for(const u of g.units)u.reserve=false;{const t0=g.cfg.territory(0);const m0=u0[0].models[0],m1=u1[0].models[0];let a=null,b=null;for(let x=1;x<W&&!(a&&b);x+=1)for(let y=1;y<H;y+=1){if(t0({x,y})&&!a)a=[x,y];if(!t0({x,y})&&g.cfg.territory(1)({x,y})&&!b)b=[x,y];}
  m0.x=a[0];m0.y=a[1];m1.x=b[0];m1.y=b[1];g.emit('modelSlain',{unit:u0[0],model:m0});chk('DIG_TWO_GRAVES',!!g.tacticMet('DIG TWO GRAVES',0),false,'solo una baja en un territorio');g.emit('modelSlain',{unit:u1[0],model:m1});chk('DIG_TWO_GRAVES',!!g.tacticMet('DIG TWO GRAVES',0),true,'bajas en ambos territorios');}
 // PROTECT THE LOOT: la baja la causa una unidad a 3" justos de la reliquia
 base();for(const u of g.units)u.reserve=false;g.relics=[RELIC(10,10)];only(u0[0],14.25,10);g.emit('destroyed',{unit:u1[0],src:u0[0]});chk('PROTECT_THE_LOOT',!!g.tacticMet('PROTECT THE LOOT',0),true,'matadora a 3" justos de la reliquia');
 base();for(const u of g.units)u.reserve=false;g.relics=[RELIC(10,10)];only(u0[0],14.251,10);g.emit('destroyed',{unit:u1[0],src:u0[0]});chk('PROTECT_THE_LOOT',!!g.tacticMet('PROTECT THE LOOT',0),false,'matadora a 3,001" de la reliquia');
 // RAZE: a 3" justos del borde largo dentro del territorio enemigo cuenta; a 3,001" no (para ambos jugadores: el enemigo de J1 está en un borde largo y el de J2 en el otro)
 for(const pl of [0,1]){const uu=pl?u1:u0,T=q=>g.cfg.territory(q);const enemigo=T(1-pl),propio=T(pl);const tramo=(t,y)=>{for(let x=2;x<W-2;x+=1)if(t({x,y})&&t({x:x-1,y})&&t({x:x+1,y}))return x;return null;};
  const xb=tramo(enemigo,0.25),xt=tramo(enemigo,H-0.25);if(xb===null&&xt===null)viol('RAZE','no se halló un tramo del borde largo en el territorio enemigo de J'+(pl+1));
  for(const [xx,yy,esp,nom] of [[xb,3.5,true,'borde inferior a 3" justos'],[xb,3.501,false,'borde inferior a 3,001"'],[xt,H-3.5,true,'borde superior a 3" justos'],[xt,H-3.501,false,'borde superior a 3,001"']]){if(xx===null)continue;base();only(uu[0],xx,yy);chk('RAZE',!!g.tacticMet('RAZE',pl),esp,'J'+(pl+1)+' '+nom+' del borde largo en territorio enemigo');}
  const xo=tramo(propio,0.25)!==null?[tramo(propio,0.25),3.5]:tramo(propio,H-0.25)!==null?[tramo(propio,H-0.25),H-3.5]:null;if(xo){base();only(uu[0],xo[0],xo[1]);chk('RAZE',!!g.tacticMet('RAZE',pl),false,'J'+(pl+1)+' a 3" del borde largo pero en territorio propio');}}
 // HOLD GROUND: a 3" justos del terreno cuenta como disputarlo; a 3,001" no
 base();{const t0=g.cfg.territory(0);let c=null;for(let x=6;x<W-6&&!c;x+=1)for(let y=4;y<H-4;y+=1){if([[x-2,y-1.5],[x+2,y-1.5],[x-2,y+1.5],[x+2,y+1.5]].every(([a,b])=>t0({x:a,y:b}))){c=[x,y];break;}}
  if(c){g.terrain=[{large:true,x0:c[0]-2,x1:c[0]+2,y0:c[1]-1.5,y1:c[1]+1.5}];g.ctlOf=u=>u.ctl;u0[0].ctl=2;only(u0[0],c[0]+2+3.5,c[1]);chk('HOLD_GROUND',!!g.tacticMet('HOLD GROUND',0),true,'mi unidad a 3" justos del terreno y el rival sin disputar');only(u0[0],c[0]+2+3.501,c[1]);chk('HOLD_GROUND',!!g.tacticMet('HOLD GROUND',0),false,'mi unidad a 3,001" del terreno');delete g.ctlOf;}}
 // HOLD GROUND: empate de control no vale
 base();{const t0=g.cfg.territory(0);let c=null;for(let x=4;x<W-4&&!c;x+=1)for(let y=3;y<H-3;y+=1){if([[x-2,y-1.5],[x+2,y-1.5],[x-2,y+1.5],[x+2,y+1.5]].every(([a,b])=>t0({x:a,y:b}))){c=[x,y];break;}}
  if(!c)viol('HOLD_GROUND','no se halló zona para el terreno grande en el territorio de J1');else{g.terrain=[{large:true,x0:c[0]-2,x1:c[0]+2,y0:c[1]-1.5,y1:c[1]+1.5}];g.ctlOf=u=>u.ctl;u0[0].ctl=2;u1[0].ctl=2;only(u0[0],c[0],c[1]);only(u1[0],c[0]+1,c[1]);chk('HOLD_GROUND',!!g.tacticMet('HOLD GROUND',0),false,'empate de control en el terreno');u0[1].ctl=1;only(u0[1],c[0]-1,c[1]);chk('HOLD_GROUND',!!g.tacticMet('HOLD GROUND',0),true,'mayor control (3 contra 2)');delete g.ctlOf;}}
}
function todo(N){viols.length=0;for(const k in stats)delete stats[k];seed=0x9e3779b9;escenas(N);exactos();return viols.slice();}
if(process.argv.includes('--selftest')){
 // autoprueba: se estropea cada línea de la tabla T de cards.js con los operadores del oráculo 76 y se exige que el oráculo 77 lo detecte
 const ROOT=path.join(AUD,'..');const src=fs.readFileSync(path.join(ROOT,'engine','cards.js'),'utf8').split('\n');
 const OPS=[[/(?<![=!<>])>=(?!=)/,'>'],[/(?<![=!<>-])<=(?!=)/,'<'],[/(?<![=!<>-])>(?![=>])/,'>='],[/(?<![=!<>-])<(?![=<])/,'<='],[/&&/,'||'],[/\|\|/,'&&'],[/===/,'!==']];
 const ini=src.findIndex(l=>/^const T=\{/.test(l)),fin=src.findIndex((l,i)=>i>ini&&/^};/.test(l));const jobs=[];
 for(let i=ini+1;i<fin;i++){const l=src[i];const code=l.replace(/\/\/.*$/,'');for(const [re,to] of OPS){const m=re.exec(code);if(m)jobs.push({i,re,to,m});}}
 if(process.env.LINEAS){const ls=process.env.LINEAS.split(',').map(Number);for(let k=jobs.length-1;k>=0;k--)if(!ls.includes(jobs[k].i+1))jobs.splice(k,1);}const nodes=cp.spawnSync('sh',['-c','nproc']).stdout.toString().trim()|0||2;let done=0,vivos=[];const N=+process.argv.find(a=>/^\d+$/.test(a))||600;
 const run1=(j,k)=>new Promise(res=>{const d='/tmp/s77/'+k;cp.execSync(`rm -rf ${d} && mkdir -p ${d} && cd ${ROOT} && for f in *; do [ "$f" = ui ] && continue; cp -r "$f" ${d}/; done; ln -s ${ROOT}/ui ${d}/ui`,{shell:'/bin/bash'});
  const L=src.slice();const l=L[j.i];L[j.i]=l.slice(0,j.m.index)+j.to+l.slice(j.m.index+j.m[0].length);fs.writeFileSync(d+'/engine/cards.js',L.join('\n'));
  const c=cp.spawn('node',[d+'/audit/gh_oracle77.js',String(N)],{timeout:600000});let out='';c.stdout.on('data',x=>out+=x);c.on('close',rc=>{cp.execSync('rm -rf '+d);res({j,rc,out});});});
 (async()=>{const base=cp.spawnSync('node',[__filename,String(N)],{encoding:'utf8'});if(base.status!==0){console.log('✘ el motor sano no pasa:\n'+base.stdout);process.exit(1);}console.log('✔ sano sin violaciones');
  const cola=jobs.slice();const W2=Math.max(2,Math.min(4,nodes));await Promise.all(Array.from({length:W2},async(_,w)=>{while(cola.length){const j=cola.shift();const r=await run1(j,w+'_'+(done++));const lin=j.i+1,txt=src[j.i].trim().slice(0,70);if(r.rc===0){vivos.push(lin+' '+j.re+'→'+j.to+': '+txt);console.log('✘ SUPERVIVIENTE línea '+lin+' ('+j.to+'): '+txt);}else console.log('✔ muerto línea '+lin+' ('+j.to+')');}}));
  console.log(vivos.length?'Supervivientes: '+vivos.length+' de '+jobs.length:'Autoprueba OK ('+jobs.length+' mutantes, todos detectados)');process.exit(vivos.length?1:0);})();
}else{
 const N=+process.argv.find(a=>/^\d+$/.test(a))||1500;const v=todo(N);
 if(v.length){console.log('VIOLACIONES ('+v.length+'):');for(const x of v)console.log('  '+x);process.exit(1);}
 console.log('Oráculo 77: '+NOMBRES.length+' tácticas + '+Object.keys(DAIS).length+' Daises, '+N+' escenas aleatorias por seguimiento de eventos + casos exactos en el borde. Sin violaciones.');
 console.log('Escenas estables por táctica (verdadero/falso): '+NOMBRES.map(n=>n.slice(0,10)+' '+(stats[n]?stats[n].t+'/'+stats[n].f:'-')).join(' · '));}
