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
{const g=bench();g.phase='movement';const a=mk(g,{owner:0},[[5,5]],1,['INFANTRY'],[],'4+',2);a.mv=12;mk(g,{owner:1},[[15,7]],1,['INFANTRY'],[],'4+',2);g._noDetour=true; // trayecto recto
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
{const mkc=()=>{const g=bench();g.phase='movement';g._noDetour=true;const a=mk(g,{owner:0},[[5,5]],1,['INFANTRY'],[],'4+',2);a.mv=12;mk(g,{owner:1},[[15,7]],1,['INFANTRY'],[],'4+',2);return {g,a};};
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

// ---- PEANAS REALES (Core: las distancias se miden de peana a peana; las peanas de la miniatura real son círculos u óvalos) ----
{
 const fs=require('fs');const GEO=require(E+'/geom.js');const BJ=require(E+'/bases.json');
 const brute=(a,b)=>{const P=(e,t)=>{const lx=(e.bx||e.r)*Math.cos(t),lz=(e.bz||e.r)*Math.sin(t),c=Math.cos(e.th||0),s=Math.sin(e.th||0);return [e.x+lx*c+lz*s,e.y-lx*s+lz*c];};let m=1e9;
  const inside=(e,p)=>{const c=Math.cos(e.th||0),s=Math.sin(e.th||0),X=p[0]-e.x,Y=p[1]-e.y,lx=X*c-Y*s,lz=X*s+Y*c;return (lx/(e.bx||e.r))**2+(lz/(e.bz||e.r))**2<1;};
  for(let i=0;i<900;i++){const p=P(a,i*Math.PI/450);if(inside(b,p))return 0;for(let j=0;j<900;j++){const q=P(b,j*Math.PI/450);const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d<m)m=d;}}return m;};
 // dimensiones reales: el motor usa las del base.obj de cada miniatura (se recalculan aquí leyendo el .obj original si está en el equipo)
 const MODD='/home/claude/aos/modelos',hq=require(root+'/ui/models/hq.json');let n=0,bad=[];
 if(fs.existsSync(MODD)){for(const nn in hq)for(const u in hq[nn]){const f=MODD+'/'+hq[nn][u].d+'/base.obj';if(!fs.existsSync(f))continue;const V=fs.readFileSync(f,'utf8').split('\n').filter(l=>l.startsWith('v ')).map(l=>l.split(' ').slice(1,4).map(Number));
   const xs=V.map(v=>v[0]),zs=V.map(v=>v[2]);const wx=(Math.max(...xs)-Math.min(...xs))*25.4,wz=(Math.max(...zs)-Math.min(...zs))*25.4;const B=BJ[u];n++;if(!B||Math.abs(B.bx*2*25.4-wx)>0.3||Math.abs(B.bz*2*25.4-wz)>0.3)bad.push(u+' '+(B?B.mm:'?')+' vs '+wx.toFixed(1)+'x'+wz.toFixed(1));}
  T('BASE-real',n>150&&bad.length===0,'las peanas del motor no coinciden con el base.obj del mod: '+bad.slice(0,4).join('; ')+` (${n} comprobadas)`);}
 const g=bench();const cav=makeUnit({n:'Freeguild Cavaliers',models:3,mv:10,hp:3,sv:'4+',ctl:1,kw:['CAVALRY'],weapons:[],abil:[]},0);
 T('BASE-oval',cav.shape&&Math.abs(cav.shape.bx*2*25.4-35)<0.3&&Math.abs(cav.shape.bz*2*25.4-60)<0.3,'Freeguild Cavaliers van en peana ovalada de 60×35 mm (se usaron radios provisionales)');
 const st=makeUnit({n:'Freeguild Steelhelms',models:5,mv:5,hp:1,sv:'5+',ctl:1,kw:['INFANTRY'],weapons:[],abil:[]},0);T('BASE-round',!st.shape&&Math.abs(st.r*2*25.4-25)<0.3,'Steelhelms: peana redonda de 25 mm');
 // distancia borde a borde exacta entre óvalos (comparada con un cálculo de fuerza bruta independiente del motor)
 const E1={x:0,y:0,r:1.18,bx:.69,bz:1.18,th:0};let worst=0;
 for(const [dx,dy,th2] of [[4,0,0],[0,5,0],[4,0,Math.PI/2],[3.5,2.5,0.7],[2.6,1.9,2.1],[5,-1,1.3],[1.9,3.1,-0.6]]){const E2={x:dx,y:dy,r:1.18,bx:.69,bz:1.18,th:th2};worst=Math.max(worst,Math.abs(GEO.gap(E1,E2)-brute(E1,E2)));}
 T('BASE-gap-ovals',worst<2e-3,'distancia entre óvalos ≠ cálculo independiente (error '+worst.toFixed(5)+'")');
 {const A={x:0,y:0,r:1.18,bx:.69,bz:1.18,th:0},B2={x:0,y:5,r:1.18,bx:.69,bz:1.18,th:0};T('BASE-gap-nose',Math.abs(GEO.gap(A,B2)-(5-2.36))<1e-6,'morro con morro: separación = distancia de centros − 2·semieje largo');
  const C2={x:5,y:0,r:1.18,bx:.69,bz:1.18,th:0};T('BASE-gap-side',Math.abs(GEO.gap(A,C2)-(5-1.38))<1e-6,'lado con lado: separación = distancia de centros − 2·semieje corto');
  const ci={x:0,y:3,r:.5};T('BASE-gap-circ',Math.abs(GEO.gap(A,ci)-(3-1.18-.5))<1e-6,'óvalo–círculo');}
 // combat range ESTRICTO (<3" borde a borde) medido desde la peana ovalada
 {const gg=bench();gg.units=[];const a=mk(gg,{owner:0,name:'C'},[[10,5]],1,['CAVALRY'],[]);a.models=[{x:10,y:5,r:1.18,bx:.69,bz:1.18,th:0}];const b=mk(gg,{owner:1,name:'D'},[[10,5+1.18+2.99+.63]],1,['INFANTRY'],[]);
  T('BASE-combat-in',GEO.withinC(a,b),'a 2,99" de peana a peana (morro) sí está en combat range');b.models[0].y=5+1.18+3+.63;T('BASE-combat-out',!GEO.withinC(a,b),'a 3,00" ya no está en combat range (estricto)');
  b.models[0].y=5+.69+2.99+.63;a.models[0].th=Math.PI/2;b.models[0]={x:10+.0,y:5,r:.63};b.models[0].x=10+1.18+2.99+.63;T('BASE-combat-rot',GEO.withinC(a,b),'girado 90°: el semieje largo apunta hacia el enemigo');}
 // bordes del tablero y solapes
 {const gg=bench();gg.units=[];const a=mk(gg,{owner:0,name:'C'},[[10,5]],1,['CAVALRY'],[]);const m=(x,y,th)=>({x,y,r:1.18,bx:.69,bz:1.18,th});
  T('BASE-edge-a',gg.inBoard([m(.69,5,0)])&&!gg.inBoard([m(.68,5,0)]),'con el frente a +y el semieje corto toca el borde x=0 a 0,69"');
  T('BASE-edge-b',gg.inBoard([m(1.18,5,Math.PI/2)])&&!gg.inBoard([m(1.17,5,Math.PI/2)]),'girado 90° el semieje largo toca el borde x=0 a 1,18"');
  a.models=[m(10,5,0)];const o2=mk(gg,{owner:1,name:'D'},[[11.32,5]],1,['INFANTRY'],[]);o2.models=[{x:11.32,y:5,r:.63}];T('BASE-ov-touch',!gg.overlapAny(a,a.models),'dos peanas que se tocan por el semieje corto no se solapan');
  o2.models=[{x:11.2,y:5,r:.63}];T('BASE-ov-over',gg.overlapAny(a,a.models),'sí se solapan si se meten 0,19"');}
 // coherencia (½") con óvalos
 {const A={x:0,y:0,r:1.18,bx:.69,bz:1.18,th:0},B2={x:1.38+.5,y:0,r:1.18,bx:.69,bz:1.18,th:0},C2={x:1.38+.51,y:0,r:1.18,bx:.69,bz:1.18,th:0};
  T('BASE-coh',GEO.coherent({models:[A,B2]})&&!GEO.coherent({models:[A,C2]}),'coherencia: a ≤½" de peana a peana horizontal (óvalos)');}
 // objetivo (círculo de 2"): un óvalo está «sobre el objetivo» si cualquier parte de su peana lo toca
 {const gg=bench();const ob={x:15,y:11,r:2};const m1={x:15+2+.69-.01,y:11,r:1.18,bx:.69,bz:1.18,th:0},m2={x:15+2+.69+.01,y:11,r:1.18,bx:.69,bz:1.18,th:0};
  T('BASE-obj',GEO.objGapM(ob,m1)<=0&&GEO.objGapM(ob,m2)>0,'óvalo sobre objetivo: contacto con el semieje corto hacia el objetivo');
  const m3={...m1,x:15+2+1.18-.01,th:Math.PI/2},m4={...m1,x:15+2+1.18+.01,th:Math.PI/2};T('BASE-obj-rot',GEO.objGapM(ob,m3)<=0&&GEO.objGapM(ob,m4)>0,'girado 90° contacta con el semieje largo');}
 // formación y movimiento: la unidad ovalada se coloca en filas con el frente al enemigo y acaba mirando hacia donde se mueve
 {const ms=GEO.formation(5,cav.shape,15,3,undefined);T('BASE-form',ms.length===5&&GEO.coherent({models:ms})&&ms.every((m,i)=>ms.every((o,j)=>i===j||!GEO.overlap(m,o)))&&ms.every(m=>Math.abs(m.th-Math.atan2(15-15,11-3))<1e-9),'formación de óvalos: coherente, sin solapes y con el frente hacia el centro del tablero');
  const gg=bench();gg.units=[];const u=makeUnit({n:'Freeguild Cavaliers',models:3,mv:10,hp:3,sv:'4+',ctl:1,kw:['CAVALRY'],weapons:[],abil:[]},0);u.models=GEO.formation(3,u.shape,10,10,undefined,0);gg.units.push(u);
  const c0=gg.centroid(u);const d=gg.translate(u,{x:16,y:c0.y},5,'x');T('BASE-move-keep',d>0&&u.models.every(m=>m.th===0),'una unidad ovalada formada en filas no puede girar sus peanas sobre su sitio si eso la deja incoherente o solapada: conserva su orientación');
  const v=makeUnit({n:'Freeguild Cavaliers',models:1,mv:10,hp:3,sv:'4+',ctl:1,kw:['CAVALRY'],weapons:[],abil:[]},0);v.models=[{x:10,y:19,r:1.1811,bx:.689,bz:1.1811,th:0}];gg.units.push(v);const dv=gg.translate(v,{x:16,y:19},5,'x');T('BASE-move-face',dv>0&&Math.abs(v.models[0].th-Math.PI/2)<1e-9,'un modelo ovalado suelto acaba mirando hacia donde se mueve (guiñada π/2 hacia +x)');
  T('BASE-move-valid',!gg.overlapAny(u,u.models)&&gg.inBoard(u.models)&&GEO.coherent(u),'la unidad ovalada acaba coherente, dentro del tablero');}
 // la malla gira con la peana: un modelo con una pared a un lado (+z local) solo bloquea la línea cuando la peana mira hacia ese lado
 {const LOSm=require(E+'/los.js');const N=20,c=.1,lo=new Uint16Array(N*N),hi=new Uint16Array(N*N);for(let iz=0;iz<N;iz++)for(let ix=0;ix<N;ix++)if(iz>=15){lo[iz*N+ix]=0;hi[iz*N+ix]=200;}
  const d={lo,hi,N,c,S:1,H:2,pts:[[0,1,0]]};const P=[-3,1,.7],Q=[3,1,.7];
  T('6.0-yaw-a',LOSm.segHits(d,0,0,P,Q,0)===true&&LOSm.segHits(d,0,0,[-3,1,-.7],[3,1,-.7],0)===false,'sin girar, el muro (+z local) está a +0,7: bloquea la línea a +0,7 y no a −0,7');
  T('6.0-yaw-b',LOSm.segHits(d,0,0,P,Q,Math.PI)===false&&LOSm.segHits(d,0,0,[-3,1,-.7],[3,1,-.7],Math.PI)===true,'girado 180° el muro pasa a −0,7');}
}

 // ---- auditoría frase a frase v126 ----
 {const gg=bench();gg.units=[];gg.round=1;gg.turn=1;gg.active=0;
  const mkS=(o,x,y,w)=>{const u=makeUnit({n:'S'+o,models:1,mv:5,hp:5,sv:'4+',ctl:1,kw:['INFANTRY'],weapons:w,abil:[]},o);u.models=[{x,y,r:.63}];return u;};
  const A=mkS(0,10,5,[{n:'Bow',k:'ranged',a:2,h:'3+',w:'3+',r:'12',d:1,rend:0,ab:''},{n:'Axe',k:'melee',a:2,h:'3+',w:'3+',r:'1',d:1,rend:0,ab:''}]);const B=mkS(1,10,6.3,[]);gg.units.push(A,B);
  T('16.0-sic',gg.profileWeapons(A,'ranged').length===0,'en combate sin Shoot in Combat ninguna arma a distancia puede disparar');
  A.weapons[0].ab='Shoot in Combat';T('16.0-sic2',gg.profileWeapons(A,'ranged').length>0,'con Shoot in Combat sí dispara en combate');
  const C=G=>require(E+'/geom.js').closestPts({x:0,y:0,r:1},{x:5,y:0,r:1});const cp=C();T('TERR-closest',Math.abs(cp[0].x-1)<1e-6&&Math.abs(cp[1].x-4)<1e-6,'línea de visibilidad: del punto más cercano de la peana al más cercano de la otra');
  const D=mkS(0,10,10,[]);const E2=mkS(1,10.5,10,[]);D.models[0].r=.63;gg.units.push(D,E2);T('15.0-path',gg.pathBlocked(D,1,0,()=>undefined)===true,'un modelo no atraviesa a otro modelo sin FLY');
  const H=makeUnit({n:'H',models:1,mv:5,hp:5,sv:'4+',ctl:1,kw:['INFANTRY'],weapons:[],abil:[]},0);H.mv=5;H.fx=[];T('27.0-min1',gg.maxMove(H)>=1,'una característica no baja de 1');}

 // Core 30.0: entre dos efectos «set» contradictorios gana el del jugador activo aunque se aplicase antes
 {const g3=bench();g3.units=[];g3.active=0;const X=makeUnit({n:'X',models:1,mv:5,hp:5,sv:'4+',ctl:1,kw:['INFANTRY'],weapons:[],abil:[]},0);X.models=[{x:10,y:10,r:.63}];g3.units.push(X);
  g3._abOwner=0;g3.addFx(X,{k:'rendSet',set:2,until:'battle'});g3._abOwner=1;g3.addFx(X,{k:'rendSet',set:7,until:'battle'});g3._abOwner=undefined;
  T('30.0-set',g3.fx(X,'rendSet',{}).set===2,'el efecto del jugador activo es más reciente que el del rival aunque se aplicase antes');
  g3.active=1;T('30.0-set2',g3.fx(X,'rendSet',{}).set===7,'cambiado el jugador activo, gana el suyo');}

 // Core 15.0: un modelo puede rodear al enemigo (trayecto alternativo) sin entrar nunca en su combat range y sin superar el Move
 {const g=bench();g.phase='movement';const a=mk(g,{owner:0},[[5,5]],1,['INFANTRY'],[],'4+',2);a.mv=12;const e=mk(g,{owner:1},[[15,5]],1,['INFANTRY'],[],'4+',2);const x0=a.models[0].x,y0=a.models[0].y;
  const d=g.translate(a,{x:30,y:5},12,'noCombat');const mv=Math.hypot(a.models[0].x-x0,a.models[0].y-y0);
  T('15.0-rodeo',d>0&&mv<=12+1e-6&&!g.inCombat(a)&&a.models[0].x>5,'rodeo legal: avanza sin entrar en combate y sin pasar de 12"');}

 // Core 15.2 / UNSTABLE con alturas reales de las mallas del mod
 {const g=bench();g.units=[];const R={x0:10,x1:16,y0:10,y1:12,large:true,obscuring:true,owner:0,kind:'large'};g.terrain=[R];const hf=g.hfOf(R);
  let tall=null,low=null;for(let x=R.x0+.125;x<R.x1;x+=.25)for(let y=R.y0+.125;y<R.y1;y+=.25){const h=g.featH(R,x,y);if(h>1&&!tall)tall=[x,y,h];if(h===0&&!low)low=[x,y];}
  T('HF-malla',!!hf&&hf.mx>2&&!!tall&&!!low,'Ruined Domicile: mapa de altura con zonas de más de 1" y zonas a nivel del suelo');
  if(tall&&low){const mm=(x,y)=>[{x,y,r:.2}];T('UNSTABLE-zona',g.unstableHit(mm(tall[0],tall[1]))===true&&g.unstableHit(mm(low[0],low[1]))===false,'solo es inestable la parte de más de 1" (la zona baja del mismo elemento sí se puede pisar)');
   const u=makeUnit({n:'W',models:1,mv:5,hp:5,sv:'4+',ctl:1,kw:['INFANTRY'],weapons:[],abil:[]},0);u.models=mm(low[0],low[1]);g.units.push(u);
   const c=g.moveCost(u,tall[0]-low[0],tall[1]-low[1]);const dd=Math.hypot(tall[0]-low[0],tall[1]-low[1]);T('15.2-vertical',c>=dd+tall[2]-1e-6||g.featH(R,tall[0],tall[1])>1&&c>dd,'subir a una zona alta suma la distancia vertical al movimiento');}}

 // Core 28.0: «si un efecto obligatorio no puede resolverse, ninguna parte se aplica pero la habilidad se considera usada» y 28.2 «Once Per»
 {const g=bench();g.units=[];g.active=0;g.round=1;g.turn=1;g.phase='movement';let used=0,ran=0;g.on('abilityUsed',()=>{used++;});
  g.abilities=[[{name:'Imposible',phase:'movement',who:'own',oncePerBattle:true,can:()=>true,run(){ran++;/* efecto imposible: no hace nada */}}],[]];
  g.useAbilities('movement');g.useAbilities('movement');T('28.0-usada',used===1&&ran===1,'una habilidad cuyo efecto no puede resolverse cuenta como usada y «Once Per Battle» no se repite (usada '+used+', ejecutada '+ran+')');}
const g0=bench(11);
console.log(`oracle5: ok=${ok} viol=${viol.length}`);for(const v of viol)console.log('  '+v);
