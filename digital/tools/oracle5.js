// QUINTO ORÁCULO: escenarios construidos A MANO desde el TEXTO de las reglas (Core / FAQ abril 2026 / Spearhead) que ejecutan la API real del motor.
// uso: node tools/oracle5.js    (cada prueba cita la regla; viol=0 ⇒ el motor cumple todas las frases probadas). Libro de cuentas: tools/RULES_LEDGER.md
const path=require('path');const root=path.join(__dirname,'..');const E=root+'/engine';
const {Game,makeUnit}=require(E+'/turn.js');const S=require(E+'/sim_test.js');const maps=require(root+'/data_maps.json');
const viol=[];let ok=0;const T=(id,cond,msg)=>{if(cond)ok++;else viol.push(id+': '+msg);};
function bench(seed=1){require(E+'/game.js').resetIds();const terr=p=>pt=>p===0?pt.y<11:pt.y>11;
 const g=new Game({seed,agents:[Object.assign({},S.heur),Object.assign({},S.heur)],map:maps.maps.horizontal,territory:terr,attacker:0,defender:1,attackerFirst:true});g.units=[];g.round=1;g.turn=1;g.active=0;g.terrain=[];g.extraTF=[];return g;}
const W=(k,a,h,w,r,d,rng,ab)=>({n:'w',k,a,h,w,r,d,rng,ab:ab||''});
function mk(g,o,pos,n,kw,weapons,sv='4+',hp=2){const u=makeUnit({n:o.name||'U',models:n,mv:5,hp,sv,ctl:1,kw,weapons,abil:[]},o.owner);u.models=pos.map(p=>({x:p[0],y:p[1],r:.63}));g.units.push(u);return u;}
// ---- 25.0 GUARDED HERO ----
{ // héroe de infantería con unidad amiga no-HERO a ≤3": -1 a impactar en disparo y no objetivo desde modelos a >12"
 const g=bench();g.phase='shooting';
 const hero=mk(g,{owner:1,name:'H'},[[10,20]],1,['INFANTRY','HERO'],[],'4+',5);
 const guard=mk(g,{owner:1,name:'G'},[[12,20]],1,['INFANTRY'],[],'4+',5);
 const far=mk(g,{owner:0,name:'A'},[[10,5]],1,['INFANTRY'],[W('ranged','1','1+','1+','0','1','24')],'4+',5);
 T('25.0a',g.isGuarded(hero)===true,'HERO a ≤3" de unidad no-HERO debe estar guardado');
 T('25.0b',g.shootTargets(far).includes(hero)===false,'INFANTRY HERO guardado no objetivo desde >12"');
 far.models=[{x:10,y:9,r:.63}];
 T('25.0c',g.shootTargets(far).includes(hero)===true,'desde ≤12" sí es objetivo');
 g.units=g.units.filter(u=>u!==guard);
 T('25.0d',g.isGuarded(hero)===false,'sin unidad amiga no-HERO no está guardado');
 const g2=bench();const h2=mk(g2,{owner:1},[[10,20]],1,['INFANTRY','HERO'],[],'4+',5);const g2g=mk(g2,{owner:1},[[10,22]],1,['INFANTRY','HERO'],[],'4+',5);
 T('25.0e',g2.isGuarded(h2)===false,'otra unidad HERO no guarda');
 const g3=bench();const h3=mk(g3,{owner:1},[[10,20]],1,['MONSTER','HERO'],[],'4+',5);mk(g3,{owner:1},[[12,20]],1,['INFANTRY'],[],'4+',5);
 T('25.0f',g3.isGuarded(h3)===false,'MONSTER no se beneficia');
 const g4=bench();const h4=mk(g4,{owner:1},[[10,20]],1,['CAVALRY','HERO'],[],'4+',5);mk(g4,{owner:1},[[12,20]],1,['INFANTRY'],[],'4+',5);
 T('25.0g',g4.isGuarded(h4)&&!g4.guardFar(h4),'CAVALRY HERO: -1 pero sí objetivo desde lejos');
}
{ // el -1: con hit 3+ → 4+ (4/6 → 3/6): cociente de daño ≈ 0.75 (Core 25.0; FAQ: también cuando una habilidad ignora la restricción de objetivo)
 const N=6000;const dm=[0,0];for(const guarded of [false,true]){const g=bench(7);g.phase='shooting';
  const hero=mk(g,{owner:1},[[10,13]],1,['INFANTRY','HERO'],[],'6+',99999);if(guarded)mk(g,{owner:1},[[12,13]],1,['INFANTRY'],[],'6+',5);
  const a=mk(g,{owner:0},[[10,8]],1,['INFANTRY'],[W('ranged',String(N),'3+','1+','0','1','24')],'4+',5);
  dm[+guarded]=g.attack(a,hero,'ranged');}
 const r=dm[1]/dm[0];T('25.0h',Math.abs(r-0.75)<0.04,'cociente de daño con Guarded Hero = '+r.toFixed(3)+' (esperado 0.75)');
}
// ---- 14.0 NORMAL MOVE / RUN: «cannot move into combat during any part of that move» ----
{const g=bench();g.phase='movement';const a=mk(g,{owner:0},[[5,5]],1,['INFANTRY'],[],'4+',2);a.mv=12;mk(g,{owner:1},[[15,7]],1,['INFANTRY'],[],'4+',2);
 g.doMove(a,'normal',{x:30,y:5});const x=a.models[0].x;
 T('14.0a',x<15-2*0+1e-9&&!g.inCombat(a),'Normal Move atravesó el combat range enemigo (x='+x.toFixed(2)+')');
 // tras moverse no está en combate y nunca cruzó: la posición final queda antes de que el borde de la peana esté a 3" del enemigo
 const dEdge=Math.hypot(a.models[0].x-15,a.models[0].y-7)-1.26;T('14.0b',dEdge>3-1e-9,'distancia final al enemigo '+dEdge.toFixed(2)+' debe ser >3"');}
{const g=bench();g.phase='movement';const a=mk(g,{owner:0},[[5,5]],1,['INFANTRY'],[],'4+',2);a.mv=12;mk(g,{owner:1},[[15,12]],1,['INFANTRY'],[],'4+',2);
 g.doMove(a,'normal',{x:17,y:5});T('14.0c',Math.abs(a.models[0].x-17)<0.3,'Normal Move sin enemigo cerca debe llegar a su destino');}
// ---- 22.0 RETURNING AND ADDING MODELS ----
{const g=bench();g.phase='hero';const pos=[];for(let i=0;i<5;i++)pos.push([10+i*1.27,5]);const u=mk(g,{owner:0},pos,5,['INFANTRY'],[],'4+',2);u.n0=8;
 const e=mk(g,{owner:1},[[10+4*1.27+0.63+3.8+0.63,5]],1,['INFANTRY'],[],'4+',2); // a 3,8" del borde del último modelo: no en combate
 const orig=u.models.slice();g.returnModels(u,3);
 const G=require(E+'/geom.js');
 T('22.0a',u.models.length===8,'deben volver 3 modelos (hay '+u.models.length+')');
 const nw=u.models.filter(m=>!orig.includes(m));
 T('22.0b',nw.every(m=>orig.filter(o=>G.gap(m,o)<=0.5+1e-6).length>=(u.models.indexOf(m)+1>=7?2:1)),'cada modelo devuelto a ≤½" de ≥1 (≥2 si la unidad llega a 7+) modelo no devuelto en la fase');
 T('22.0c',G.coherent(u),'la unidad debe quedar coherente');
 T('22.0d',!u.models.some(m=>G.gap(m,e.models[0])<=3&&!orig.includes(m)),'un modelo devuelto no puede quedar en combate con una unidad enemiga con la que su unidad no estaba en combate');}
{const g=bench();g.phase='hero';const u=mk(g,{owner:0},[[10,5],[11.3,5]],2,['INFANTRY'],[],'4+',2);u.n0=9;const o=u.models.slice();g.returnModels(u,7);
 const G=require(E+'/geom.js');T('22.0e',u.models.length===9?G.coherent(u):true,'unidad rellenada debe ser coherente');
 T('22.0f',u.models.slice(2).every((m,i)=>(2+i+1>=7?o.filter(x=>G.gap(m,x)<=0.5+1e-6).length>=2:o.filter(x=>G.gap(m,x)<=0.5+1e-6).length>=1)),'cada modelo devuelto cumple el nº de modelos originales a ½"');}
// ---- 15.3 PILE-IN ----
{const G=require(E+'/geom.js');const g=bench();g.phase='combat';const pos=[];for(let i=0;i<6;i++)pos.push([10+(i%3)*1.3,6+Math.floor(i/3)*1.3]);const u=mk(g,{owner:0},pos,6,['INFANTRY'],[],'4+',2);
 const e=mk(g,{owner:1},[[11.3,10.7],[12.6,10.7]],2,['INFANTRY'],[],'4+',2);const before=u.models.map(m=>({...m}));const dT=m=>Math.min(...e.models.map(b=>Math.max(0,G.dist(m,b)-m.r-b.r)));
 const inC0=g.inCombat(u);g.pileIn(u);
 T('15.3a',inC0,'la unidad de la prueba debe empezar en combate');
 T('15.3b',u.models.every((m,i)=>Math.hypot(m.x-before[i].x,m.y-before[i].y)<=3+1e-6),'ningún modelo se mueve más de 3"');
 T('15.3c',u.models.every((m,i)=>dT(m)<=dT(before[i])+1e-6),'ningún modelo acaba más lejos de la unidad objetivo');
 T('15.3d',G.coherent(u),'coherencia al terminar');
 T('15.3e',g.inCombat(u)&&g.enemiesInCombat(u).includes(e),'sigue en combate con la unidad con la que estaba');
 T('15.3f',!g.overlapAny(u,u.models)&&u.models.every((m,i)=>u.models.every((o,j)=>i===j||G.dist(m,o)>=m.r+o.r-1e-6)),'sin solapar peanas');
 T('15.3g',u.models.some((m,i)=>dT(m)<dT(before[i])-0.01),'el pile-in debe acercar a los modelos');}
// ---- habilidades con su propio texto de movimiento (no «entrar» vs «acabar» en combate) ----
{const mkc=()=>{const g=bench();g.phase='movement';const a=mk(g,{owner:0},[[5,5]],1,['INFANTRY'],[],'4+',2);a.mv=12;mk(g,{owner:1},[[15,7]],1,['INFANTRY'],[],'4+',2);return {g,a};};
 {const {g,a}=mkc();g.translate(a,{x:30,y:5},20,'noCombatEnd');const x=a.models[0].x;T('MOV-end',x>19,'una habilidad que solo prohíbe ACABAR en combate puede cruzar el combat range (x='+x.toFixed(1)+')');}
 {const {g,a}=mkc();g.translate(a,{x:30,y:5},20,'noCombat');T('MOV-path',a.models[0].x<15,'«cannot move into combat during any part» no puede cruzarlo');}
 {const {g,a}=mkc();g.translate(a,{x:30,y:5},12,'x');T('MOV-free',a.models[0].x>=16.9,'sin restricción (Murderlust, Grinding Advance) mueve libremente');}}
// ---- FAQ 7.0: modelo en contacto que retrocede 3" directamente ya no está en combate ----
{const g=bench();g.phase='movement';const a=mk(g,{owner:0},[[10,10]],1,['INFANTRY'],[],'4+',5);mk(g,{owner:1},[[10,11.26]],1,['INFANTRY'],[],'4+',5);
 T('7.0a',g.inCombat(a),'en contacto peana con peana está en combate');a.models=[{x:10,y:10-3,r:.63}];
 T('7.0b',!g.inCombat(a),'tras retroceder 3" directamente (hueco exacto 3") ya no está en combate (FAQ 7.0)');
 a.models=[{x:10,y:10-2.9,r:.63}];T('7.0c',g.inCombat(a),'a menos de 3" sigue en combate');}
// ---- FAQ 15.4 / Core 29.0: FLY cruza combat ranges durante el movimiento ----
{const g=bench();g.phase='movement';const a=mk(g,{owner:0},[[5,5]],1,['INFANTRY','FLY'],[],'4+',2);a.mv=20;mk(g,{owner:1},[[15,7]],1,['INFANTRY'],[],'4+',2);
 g.doMove(a,'normal',{x:30,y:5});T('15.4a',a.models[0].x>19.6&&!g.inCombat(a),'FLY cruza el combat range y no acaba en combate (x='+a.models[0].x.toFixed(1)+')');}
// ---- FAQ 17.0: críticos con 5+ cuando se necesita 6 para impactar ----
{const N=12000;const run=(ab,crit5)=>{const g=bench(21);g.phase='combat';const t=mk(g,{owner:1},[[10,6.3]],1,['INFANTRY'],[],'6+',99999);
  const a=mk(g,{owner:0},[[10,5]],1,['INFANTRY'],[W('melee',String(N),'6+','1+','0','1','1',ab)],'4+',5);if(crit5)g.addFx(a,{k:'crit5',flag:true,until:'battle'});return g.attack(a,t,'melee')/N;};
 // sin save efectivo (6+ y rend 0 no basta: P(fallar)=5/6)
 const base=run('',false),c2=run('Crit (2 Hits)',true),cm=run('Crit (Mortal)',true),cm0=run('Crit (Mortal)',false);
 T('17.0a',Math.abs(c2-2*base)<0.03,'Crit (2 Hits) con 5+ y hit 6+: solo duplican los 6 (los 5 son crítico pero no hit); base='+base.toFixed(3)+' c2='+c2.toFixed(3));
 T('17.0b',Math.abs(cm-(1/3+ (1/6)*0))<0.04||Math.abs(cm-0.333)<0.04,'Crit (Mortal) con 5+ se activa también con el 5: esperado ≈ 2/6, obs '+cm.toFixed(3));
 T('17.0c',Math.abs(cm0-1/6)<0.03,'Crit (Mortal) sin crit5: solo con 6 ≈ 1/6, obs '+cm0.toFixed(3));}
// ---- 20.0 / Spearhead p59: Anti-X ----
{const N=12000;const run=(ab,kw,chg)=>{const g=bench(31);g.phase='combat';const t=mk(g,{owner:1},[[10,6.3]],1,kw,[],'3+',99999);
  const a=mk(g,{owner:0},[[10,5]],1,['INFANTRY'],[W('melee',String(N),'1+','1+','0','1','1',ab)],'4+',5);if(chg)a.chargedTurn=g.round*10+g.turn;return g.attack(a,t,'melee')/N;};
 const one=run('Anti-INFANTRY (+1 Rend)',['INFANTRY'],false),dup=run('Anti-INFANTRY (+1 Rend), Anti-INFANTRY (+1 Rend)',['INFANTRY'],false),zero=run('',['INFANTRY'],false);
 T('20.0a',one>zero+0.05,'Anti-INFANTRY debe mejorar el Rend (one='+one.toFixed(3)+' zero='+zero.toFixed(3)+')');
 T('20.0b',Math.abs(dup-one)<0.04,'FAQ 20.0: varias instancias de la misma weapon ability no se acumulan (dup='+dup.toFixed(3)+' one='+one.toFixed(3)+')');
 const two=run('Anti-INFANTRY (+1 Rend), Anti-HERO (+1 Rend)',['INFANTRY','HERO'],false);
 T('20.0c',two>one+0.04,'Anti-X distintas sí son acumulativas (Spearhead p59): two='+two.toFixed(3)+' one='+one.toFixed(3));}
// ---- Core 6.0 VISIBILIDAD 3D con modelos reales (engine/heights.json) ----
{const mkN=(g,o,pos,name,n)=>{const u=makeUnit({n:name,models:n||pos.length,mv:5,hp:5,sv:'4+',ctl:1,kw:['INFANTRY'],weapons:[],abil:[]},o.owner);u.models=pos.map(p=>({x:p[0],y:p[1],r:.63}));g.units.push(u);return u;};
 const H=require(E+'/los.js');
 const hs=H.meshOf({name:'Freeguild Steelhelms'},0);T('6.0-mesh',hs&&Math.abs(hs.H-2.11)<0.02,'altura real de la malla del mod (Steelhelm 2,11"): '+(hs&&hs.H));
 // un modelo alto (Treelord ≈5,8") entre observador y objetivo bloquea; uno bajo no oculta a un modelo alto
 {const g=bench();g.units=[];const a=mkN(g,{owner:0},[[10,5]],'Freeguild Steelhelms');const b=mkN(g,{owner:1},[[10,15]],'Freeguild Steelhelms');
  T('6.0a',g.visible(a,b)===true,'sin nada en medio se ven');
  const t=mkN(g,{owner:1},[[10,10]],'Treelord');t.models[0].r=2;
  T('6.0b',g.visible(a,b)===false,'un Treelord (5,8") en medio bloquea la visibilidad de otro modelo (Core 6.0: «visibility can be blocked by enemy models»)');
  t.models=[{x:10,y:10,r:2}];t.owner=0;t.name='Treelord';T('6.0c',g.visible(a,b)===false,'un modelo amigo de OTRA unidad también bloquea («any objects except other models in the observing unit»)');
  g.units=g.units.filter(u=>u!==t);const a2=mkN(g,{owner:0},[[10,8]],'Freeguild Steelhelms');a2.models.push({x:10.1,y:7,r:.63});
 }
 {const g=bench();g.units=[];const a=mkN(g,{owner:0},[[10,5],[10,6.4]],'Freeguild Steelhelms');const b=mkN(g,{owner:1},[[10,15]],'Freeguild Steelhelms');
  T('6.0e',g.visible(a,b)===true,'los modelos de la propia unidad observadora no bloquean (el de atrás ve a través de sus compañeros)');
  T('6.0f',g.modelSees(a,0,b)&&g.modelSees(a,1,b),'ambos modelos de la unidad observadora ven el objetivo');}
 {const g=bench();g.units=[];const a=mkN(g,{owner:0},[[10,5]],'Freeguild Steelhelms');const b=mkN(g,{owner:1},[[10,15]],'Treelord');const w=mkN(g,{owner:1},[[10,10]],'Freeguild Steelhelms');
  T('6.0g',g.visible(a,b)===true,'un modelo bajo (2,1") delante de uno alto (5,8") no lo oculta: se ve la parte de arriba («if any part can be seen»)');}
}
const g0=bench(11);
console.log(`oracle5: ok=${ok} viol=${viol.length}`);for(const v of viol)console.log('  '+v);
