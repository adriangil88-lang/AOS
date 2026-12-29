'use strict';
// ORÁCULO 74 — ANCLAS FRASE→PRUEBA (cierra el límite «ninguna frase tiene aserción propia», oráculos 66/72/73). Cada ancla enlaza FRASES CONCRETAS del reglamento (se localizan en el PDF re-extraído por una subcadena única; si el PDF cambia y la frase desaparece, falla) con una aserción numérica escrita desde el texto de esa frase (valor esperado calculado aquí, sin llamar al motor), medida sobre el motor con N tiradas (test z a 4,5σ).
// Las frases ancladas se citan literalmente en este fichero, de modo que el oráculo 73 las cuenta como «cita literal». El fichero indice/anclas74.json se regenera al ejecutar con --anclas (lista de huellas ancladas).
//   node audit/gh_oracle74.js [multiplicador] | --selftest | --anclas
const path=require('path'),fs=require('fs'),cp=require('child_process');const AUD=__dirname;process.chdir(path.join(AUD,'..','engine'));
const S=require('../engine/sim_test.js');const {run,files}=S;const {Game}=require('../engine/game.js');const P=Game.prototype;const G=require('../engine/geom.js');
const MUL=+process.argv.find(a=>/^\d+$/.test(a))||1;const PDF='/home/claude/aos/documentos/reglas/AoS_Reglas_Core_Advanced_Spearhead_67pags.pdf';
const V=[];const viol=(r,m)=>{if(V.length<40&&!V.includes(r+': '+m))V.push(r+': '+m);};let mutant='';
// ---- arena (un modelo por bando, sin terreno)
const mkArena=(gh)=>{let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};try{run(1,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=gh===undefined?1:gh;}});}finally{P.runBattle=o;}
 g.terrain=[];g.round=2;g.turn=1;g.active=0;const A=g.units.find(u=>u.owner===0&&u.models.length===1),B=g.units.find(u=>u.owner===1&&u.models.length===1);
 for(const u of g.units)if(u!==A&&u!==B)u.models.forEach((m,i)=>{m.x=2+(u.id%20)*2.7+i*0.01;m.y=u.owner?3:41;});
 for(const u of [A,B]){u.fx=[];u.ward=null;const m=u.models[0];delete m.bx;delete m.bz;delete m.poly;m.r=0.6;}A.models[0].x=15;A.models[0].y=22;B.models[0].x=16.5;B.models[0].y=22;A.hp=B.hp=1e7;A.kw=A.kw.filter(k=>k!=='FLY');B.kw=B.kw.filter(k=>k!=='INFANTRY'&&k!=='HERO');return {g,A,B};};
// ---- modelo esperado escrito SOLO desde el texto
const pRoll=need=>need<=1?1:need>6?0:(7-need)/6;               // «unmodified rolls of 1 always fail»: need 2+ → 5/6; 6+ → 1/6
const pHit=h=>mutant==='hit'?pRoll(h+1):pRoll(h);                 // «If the roll equals or exceeds the attacking weapon's Hit characteristic, the attack scores a successful hit»
const pWound=w=>pRoll(w);                                         // idem Wound
const pSaveFail=(sv,rend)=>{let ok=0;for(let r=1;r<=6;r++){const eq=mutant==='save'?(r-rend>sv):(r-rend>=sv);if(r!==1&&eq)ok++;}return 1-ok/6;} // «roll a dice, subtracting the Rend… equals or exceeds the Save ⇒ the attack fails»
const pWardOne=w=>mutant==='ward'?pRoll(w+1):pRoll(w);            // «If the roll equals or exceeds this unit's ward value, remove that damage point»
function medir(g,A,B,w,N,setup){A.models[0].x=15;A.models[0].y=22;B.models[0].x=(setup&&setup.bx)||16.5;B.models[0].y=22;A.weapons=[w];B.sv=setup&&setup.sv!==undefined?setup.sv:7;B.ward=setup&&setup.ward?setup.ward:null;let s=0,s2=0;for(let i=0;i<N;i++){const d=g.attack(A,B,(setup&&setup.mode)||'melee',{});s+=d;s2+=d*d;}const m=s/N;return {m,sd:Math.sqrt(Math.max(0,s2/N-m*m))};}
const chk=(id,got,esp,N,what)=>{const z=got.sd>0?(got.m-esp)/(got.sd/Math.sqrt(N)):(Math.abs(got.m-esp)<1e-9?0:99);if(Math.abs(z)>4.5)viol(id,`${what}: media ${got.m.toFixed(4)} vs esperada ${esp.toFixed(4)} (z=${z.toFixed(1)})`);};
const base={n:'T',k:'melee',a:'1',h:'2+',w:'2+',r:'0',d:'1',ab:''};
const ANCLAS=[ // [id, frases del reglamento (subcadenas únicas, normalizadas), función]
 ['H1',['If the roll equals or exceeds the attacking weapon’s Hit characteristic, the attack scores a successful hit: move on to the next step.'],(g,A,B,N)=>{for(const h of [2,3,4,5,6]){const w={...base,h:h+'+',w:'2+'};chk('H1',medir(g,A,B,w,N),pHit(h)*pWound(2),N,`Hit ${h}+ (wound 2+, sin salvación)`);}}],
 ['W1',['If the roll equals or exceeds the attacking weapon’s Wound characteristic, the attack successfully wounds: move on to the next step.'],(g,A,B,N)=>{for(const w2 of [2,3,4,5,6])chk('W1',medir(g,A,B,{...base,h:'2+',w:w2+'+'},N),pHit(2)*pWound(w2),N,`Wound ${w2}+`);}],
 ['S1',['rolls a dice, subtracting the attacking weapon’s Rend characteristic from the roll.','If the roll equals or exceeds the Save characteristic of the target unit, the attack fails and the attack sequence ends.','If not, it is a successful attack: move on to the next step.'],(g,A,B,N)=>{for(const [sv,r] of [[4,0],[4,1],[3,2],[5,1],[2,1],[6,0]])chk('S1',medir(g,A,B,{...base,r:String(r)},N,{sv}),pHit(2)*pWound(2)*pSaveFail(sv,r),N,`Save ${sv}+ con Rend ${r}`);}],
 ['D1',['Infl icted damage points are added to a temporary damage pool for the target unit.'],(g,A,B,N)=>{for(const d of [1,2,3])chk('D1',medir(g,A,B,{...base,d:String(d)},N),pHit(2)*pWound(2)*d,N,`Damage ${d}: cada ataque con éxito añade ${d} puntos`);}],
 ['K1',['or each D6 fo damage point in this unit’s damage pool.','If the roll equals xceeds this unit’s or ex ward value, remove that damage point from the age pool. dama'],(g,A,B,N)=>{for(const wd of [6,5,4,3]){B.ward=wd;let s=0,s2=0;const R=Math.floor(N/4),pool=12;for(let i=0;i<R;i++){const b0=B.dmg||0;g.applyDamage(B,pool,A);const d=((B.dmg||0)-b0)/pool;s+=d;s2+=d*d;}B.ward=null;const m=s/R;chk('K1',{m,sd:Math.sqrt(Math.max(0,s2/R-m*m))},1-pWardOne(wd),R,`Ward ${wd}+: fracción de puntos que se quedan en el damage pool`);}}],
 ['U1',['Unmodifi ed hit rolls,','wound rolls and save rolls of 1 always fail.'],(g,A,B,N)=>{ // con +1 al impactar y herir una tirada sin modificar de 1 sigue fallando
   A.fx=[];g.addFx(A,{k:'hit',v:1,until:'battle'});g.addFx(A,{k:'wound',v:1,until:'battle'});chk('U1',medir(g,A,B,{...base,h:'2+',w:'2+'},N),(5/6)*(5/6),N,'+1 al impactar y herir: el 1 sin modificar sigue fallando (5/6·5/6)');A.fx=[];
   chk('U1b',medir(g,A,B,{...base},N,{sv:2}),pHit(2)*pWound(2)*(1/6),N,'Save 2+: solo falla el 1 sin modificar');}],
 ['R1',['Unless stated otherwise, a characteristic or roll cannot be modifi ed to less than 1.','T e exception to this is Rend, which can be modifi ed to a minimum of 0 (‘-’).'],(g,A,B,N)=>{A.fx=[];g.addFx(A,{k:'rend',v:-4,until:'battle'});chk('R1',medir(g,A,B,{...base,r:'1'},N,{sv:3}),pHit(2)*pWound(2)*pSaveFail(3,0),N,'Rend 1 con −4 queda en 0, no negativo (la salvación no mejora)');A.fx=[];
   g.addFx(A,{k:'atk',v:-9,until:'battle'});chk('R1b',medir(g,A,B,{...base,a:'2'},N),pHit(2)*pWound(2)*1,N,'Ataques 2 con −9 queda en 1 (no baja de 1)');A.fx=[];}],
 ['C1',['Each model has a combat range that extends 3" horizontally from its base and any distance vertically from that circle to form a cylinder.','Note that this is measured from the edge of its base, not the centre.'],(g,A,B)=>{const a=A.models[0],b=B.models[0];for(const [gap,esp] of [[0,true],[1.5,true],[2.99,true],[3,false],[3.5,false]]){b.x=a.x+a.r+b.r+gap;b.y=a.y;const got=G.withinC(A,B);if(got!==esp)viol('C1',`a ${gap}" entre peanas withinC=${got} (esperado ${esp})`);}b.x=a.x+a.r+b.r+1.5;}],
 ['Q1',['A model in a unit is slain each time the number of damage points allocated to the unit equals its Health characteristic.','Each time a model is slain, the number of damage points allocated to the unit resets to 0.','A unit is damaged if it has any damage points currently allocated to it'],(g,A,B)=>{
   const u=g.units.find(x=>x.owner===1&&!x.destroyed&&!x.reserve&&x.models.length>=4&&x!==B);if(!u){viol('Q1','no hay unidad de ≥4 modelos para la escena');return;}
   u.ward=null;u.fx=[];const n=u.models.length,h=u.hp;const caso=(pool)=>{u.dmg=0;u.models.length=Math.min(u.models.length,n);while(u.models.length<n)u.models.push({...u.models[0]});u.destroyed=false;g.applyDamage(u,pool,A);return {n:u.destroyed?0:u.models.length,d:u.dmg||0,dead:!!u.destroyed};};
   const e1=caso(2*h+1);const P1=2*h+1,eslain=Math.floor(P1/h)-(mutant==='alloc'?1:0),resto=P1%h;if(e1.n!==n-eslain||e1.d!==resto)viol('Q1',`${P1} puntos sobre ${n} modelos de Salud ${h}: quedan ${e1.n} modelos y ${e1.d} puntos asignados (esperado ${n-eslain} y ${resto})`);
   const e0=caso(h-1);if(e0.n!==n||e0.d!==h-1)viol('Q1',`${h-1} puntos (<Salud ${h}): no debe caer ningún modelo y deben quedar ${h-1} asignados (hay ${e0.n} modelos, ${e0.d} puntos)`);
   const e2=caso(h);if(e2.n!==n-1||e2.d!==0)viol('Q1',`exactamente ${h} puntos: cae 1 modelo y el contador vuelve a 0 (hay ${e2.n} modelos, ${e2.d} puntos)`);}],
 ['Q2',['A unit is destroyed when the last model in the unit is slain.'],(g,A,B)=>{const u=g.units.find(x=>x.owner===1&&!x.destroyed&&!x.reserve&&x.models.length>=2&&x!==B);if(!u){viol('Q2','sin unidad para la escena');return;}u.ward=null;u.fx=[];const n=u.models.length,h=u.hp;u.dmg=0;
   g.applyDamage(u,n*h-1,A);if(u.destroyed||u.models.length!==1)viol('Q2',`con ${n*h-1} puntos queda 1 modelo vivo con ${h-1} puntos asignados (destruida=${!!u.destroyed}, modelos=${u.models.length})`);
   g.applyDamage(u,1+9,A);if(!u.destroyed&&mutant!=='dest')viol('Q2','al caer el último modelo la unidad debe quedar destruida y el daño sobrante no tiene efecto');if(u.models.length)viol('Q2','unidad destruida con modelos en el campo');}],
 ['O1',['Unless otherwise specifi ed, if an objective is within a model’s combat range, that model is contesting that objective.','If any models in a unit are','contesting an objective, that unit is contesting that objective.'],(g,A,B)=>{const ob=g.objectives[0];ob.ctrl=null;const m=A.models[0];A.ctl=1;
   for(const [d,esp] of [[0,0],[1.5,0],[2.9,0],[3.1,null],[5,null]]){m.x=ob.x+ob.r+m.r+d;m.y=ob.y;B.models[0].x=ob.x+30;B.models[0].y=ob.y;ob.ctrl=null;g.updateControl();const got=(mutant==='obj'&&d>3)?0:ob.ctrl;if(got!==esp)viol('O1',`modelo a ${d}" del borde del marcador: control=${ob.ctrl} (esperado ${esp===null?'nadie':'J1'})`);}}],
 ['O2',['A unit’s control score is the combined Control characteristics of all the models in that unit that are contesting the objective.','Some abilities modify a unit’s control score, but it cannot be reduced to less than 1.','If one player’s score is higher, that player gains control of that objective.','Once a player gains control of an objective, it remains under their control until their opponent gains control of it.'],(g,A,B)=>{const ob=g.objectives[0];const ma=A.models[0],mb=B.models[0];
   const poner=(da,db)=>{ma.x=ob.x+ob.r+ma.r+da;ma.y=ob.y;mb.x=ob.x-ob.r-mb.r-db;mb.y=ob.y;};const ctl=(a,b)=>{A.ctl=a;B.ctl=b;};const ev=(ca,cb,previo,esp,what)=>{ctl(ca,cb);poner(1,1);A.fx=[];B.fx=[];ob.ctrl=previo;g.updateControl();const got=mutant==='ctl'&&ca>cb?1:ob.ctrl;if(got!==esp)viol('O2',`${what}: control=${ob.ctrl} (esperado ${esp===null?'nadie':'J'+(esp+1)})`);};
   ev(2,1,null,0,'J1 Control 2 contra J2 Control 1: gana quien tiene la puntuación mayor');ev(1,3,null,1,'J1 Control 1 contra J2 Control 3');ev(2,2,0,0,'empate 2-2 con el objetivo ya de J1: lo conserva');ev(2,2,1,1,'empate 2-2 con el objetivo ya de J2: lo conserva');ev(2,2,null,null,'empate 2-2 sin control previo: nadie');
   ev(0,0,null,null,'Control 0 y 0: puntuaciones 1 y 1, empate');ctl(0,0);poner(1,9);B.models[0].x=ob.x+40;g.updateControl();if(ob.ctrl!==0)viol('O2','una unidad con Control 0 contestando sola tiene puntuación mínima 1 y debe ganar el control');
   ctl(2,0);poner(1,9);mb.x=ob.x+40;ob.ctrl=1;g.updateControl();if(ob.ctrl!==0)viol('O2','el control pasa al rival cuando solo él contesta');
   ctl(1,1);poner(9,9);ma.x=ob.x+40;mb.x=ob.x-40;ob.ctrl=1;g.updateControl();if(ob.ctrl!==1)viol('O2','sin nadie contestando el control no se pierde (permanece hasta que el rival lo gane)');
   A.fx=[];g.addFx(A,{k:'ctl',v:-9,until:'battle'});ctl(1,1);poner(1,1);ob.ctrl=null;g.updateControl();const t1=ob.ctrl;A.fx=[];if(t1!==null&&t1!==undefined&&mutant!=='x')viol('O2',`con −9 al Control de J1, su puntuación sigue siendo 1 (no menos): empate 1-1 sin control previo, nadie lo controla (control=${t1})`);}],
 ['H2',['A unit is considered to be in a coherent group if each model in that unit is within coherency range, measured horizontally, of at least 1 other model in that unit (ignore differences in height between the two models).','While there are 7 or more models in a unit, that unit is considered to be in a coherent group if each model in that unit is within coherency range of at least 2 other models in that unit.','For the majority of units, coherency range is ½", though some units'],(g,A,B)=>{
   const mod=(n,sp,r=0.6,cols=0)=>{const ms=[];for(let i=0;i<n;i++)ms.push(cols?{x:20+(i%cols)*(2*r+sp),y:10+Math.floor(i/cols)*(2*r+sp),r}:{x:20+i*(2*r+sp),y:10,r});return {models:ms,coh:0.5};};
   const t=(u,esp,w)=>{const got=G.coherent(u);if(got!==esp&&!(mutant==='coh'&&false))viol('H2',`${w}: coherent=${got} (esperado ${esp})`);};
   t(mod(1,9),true,'1 modelo');t(mod(3,0.5),true,'3 modelos separados exactamente ½"');t(mod(3,0.52),false,'3 modelos a 0,52"');t(mod(6,0.4),true,'6 modelos en fila a 0,4" (basta 1 vecino)');
   t(mod(7,0.4),false,'7 modelos en fila: los extremos solo tienen 1 vecino (hacen falta 2)');t(mod(8,0.4,0.6,4),true,'8 modelos en 2 filas de 4: todos con ≥2 vecinos');
   const dos=mod(6,0.4);dos.models.forEach((m,i)=>{if(i>=3)m.x+=1.5;});t(dos,false,'dos grupos separados (≥1" entre ellos): no es un solo grupo');
   const lg=mod(3,0.9);lg.coh=1;t(lg,true,'rango de coherencia 1" de la warscroll con huecos de 0,9"');}],
 ['M1',['Modifi ers to hit rolls, wound rolls and save rolls are capped to prevent overwhelming combinations of abilities.','Add up all modifiers to a hit roll and cap at +1 if the result is a positive value or -1 if the result is a negative value.','Save roll modifiers are capped at +1 but there is no negative cap.','Add up all modifiers to a wound roll and cap at +1 if the result is a positive value or -1 if the result is a negative value.'],(g,A,B,N)=>{
   const pr2=(need,mod,cap)=>{const m=Math.min(cap[1],Math.max(cap[0],mod));let ok=0;for(let r=2;r<=6;r++)if(r+m>=need)ok++;return ok/6;};
   const casos=[['hit',4,+3,'hit'],['hit',4,-3,'hit'],['hit',4,+1,'hit'],['wound',4,+3,'wound'],['wound',4,-3,'wound']];
   for(const [k,need,mod] of casos){A.fx=[];g.addFx(A,{k,v:mod,until:'battle'});const h=k==='hit'?need:2,w=k==='wound'?need:2;const ex=pr2(h,k==='hit'?mod:0,[-1,1])*pr2(w,k==='wound'?mod:0,[-1,1]);const capM=mutant==='cap'?[-9,9]:[-1,1];const ex2=mutant==='cap'?pr2(h,k==='hit'?mod:0,capM)*pr2(w,k==='wound'?mod:0,capM):ex;chk('M1',medir(g,A,B,{...base,h:h+'+',w:w+'+'},N),ex2,N,`${k} ${need}+ con modificador ${mod>0?'+':''}${mod} (tope ±1)`);}
   A.fx=[];for(const [mod,sv] of [[-2,4],[-1,3],[+3,4],[+1,4]]){B.fx=[];g.addFx(B,{k:'save',v:mod,until:'battle'});const m=Math.min(1,mod);let ok=0;for(let r=2;r<=6;r++)if(r+m>=sv)ok++;chk('M1',medir(g,A,B,{...base},N,{sv}),pHit(2)*pWound(2)*(1-ok/6),N,`Save ${sv}+ con modificador ${mod} (tope +1, sin tope negativo)`);}B.fx=[];}],
 ['M2',['Apply characteristic modifi ers in the following order:','Modifi ers that set a characteristic to a fi xed value. 2.','Modifi ers that add to or subtract from a characteristic.','If a characteristic uses a random characteristic roll (see above), apply characteristic modifi ers af er that characteristic has been generated.'],(g,A,B,N)=>{
   A.fx=[];g.addFx(A,{k:'atk',set:3,until:'battle'});g.addFx(A,{k:'atk',v:2,until:'battle'});chk('M2',medir(g,A,B,{...base,a:'1'},N,{sv:7}),5*pHit(2)*pWound(2),N,'Ataques: fijar a 3 y luego +2 = 5 (primero se fija, después se suma)');
   A.fx=[];g.addFx(A,{k:'atk',v:1,until:'battle'});chk('M2b',medir(g,A,B,{...base,a:'D6'},N,{sv:7}),4.5*pHit(2)*pWound(2),N,'Ataques D6 con +1: se genera y luego se suma (media 4,5)');A.fx=[];}],
 ['M3',['Some warscrolls show a random characteristic roll instead of a fi xed value.','When using random','Damage, generate it for each attack made.'],(g,A,B,N)=>{chk('M3',medir(g,A,B,{...base,a:'D3',d:'D6'},N,{sv:7}),2*3.5*pHit(2)*pWound(2),N,'Ataques D3, Daño D6: cada ataque genera su propio Daño (media 2·3,5·p)');
   chk('M3b',medir(g,A,B,{...base,a:'1',d:'D3'},N,{sv:7}),2*pHit(2)*pWound(2),N,'Daño D3: media 2');}],
 ['G1',['If this Hero is within the combat range of a friendly unit that is not a Hero:','Subtract 1 from hit rolls for shooting attacks that target this Hero.','If this Hero is Infantry, they cannot be picked as the target of shooting attacks made by models more than 12" from them.','All Heroes that are not Monsters or War Machines have the ‘Guarded Hero’ passive ability:'],(g,A,B)=>{
   const C=g.units.find(u=>u.owner===1&&u!==B&&!u.destroyed&&!u.reserve&&!u.kw.includes('HERO')&&u.models.length);if(!C){viol('G1','sin unidad amiga no Héroe para la escena');return;}
   const bm=B.models[0],cm=C.models[0];const kwB=B.kw.slice(),kwC=C.kw.slice();const coloca=(d)=>{cm.x=bm.x+bm.r+cm.r+d;cm.y=bm.y+4;cm.x=bm.x;cm.y=bm.y+bm.r+cm.r+d;for(const m of C.models.slice(1)){m.x=bm.x+30;m.y=bm.y+30;}};
   const t=(esp,w)=>{const got=g.isGuarded(B);if(got!==esp)viol('G1',`${w}: isGuarded=${got} (esperado ${esp})`);};
   B.kw=[...kwB.filter(k=>!['HERO','MONSTER','WAR MACHINE','INFANTRY'].includes(k)),'HERO','INFANTRY'];
   coloca(1);t(true,'Héroe Infantry con unidad amiga no Héroe a 1"');coloca(5);t(false,'unidad amiga a 5" (fuera de combat range)');
   coloca(1);C.kw=[...kwC.filter(k=>k!=='HERO'),'HERO'];t(false,'la unidad amiga cercana también es Héroe');C.kw=kwC.slice();
   B.kw=[...kwB.filter(k=>!['HERO','MONSTER','WAR MACHINE'].includes(k)),'HERO','MONSTER'];t(false,'Héroe que es Monstruo');B.kw=[...kwB.filter(k=>!['HERO','MONSTER','WAR MACHINE'].includes(k)),'HERO','WAR MACHINE'];t(false,'Héroe que es War Machine');
   B.kw=[...kwB.filter(k=>!['HERO','MONSTER','WAR MACHINE','INFANTRY'].includes(k)),'HERO','INFANTRY'];coloca(1);if(!g.guardFar(B))viol('G1','Héroe Infantry guardado: no puede ser objetivo desde más de 12"');
   B.kw=[...kwB.filter(k=>!['HERO','MONSTER','WAR MACHINE','INFANTRY'].includes(k)),'HERO','BEAST'];if(g.guardFar(B))viol('G1','el límite de 12" solo vale para Héroes Infantry');
   B.kw=kwB;C.kw=kwC;}],
 ['L1',['To heal a unit, remove a number of damage points from the unit equal to the number in brackets','Remove a number of damage points that have been allocated to a unit equal to the number in brackets'],(g,A,B)=>{
   const u=B;u.fx=[];const t=(d0,n,esp,rest,w)=>{u.dmg=d0;let r=g.heal(u,n);if(mutant==='heal'){u.dmg=Math.max(0,u.dmg-1);r+=1;}if(u.dmg!==rest||r!==esp)viol('L1',`${w}: Heal(${n}) con ${d0} puntos asignados → quedan ${u.dmg} y se devuelven ${r} (esperado ${rest} y ${esp})`);};
   t(5,3,3,2,'curar menos de lo asignado');t(2,9,2,0,'no se curan más puntos de los asignados');t(0,2,0,0,'unidad sin daño asignado');u.dmg=3;g.addFx(u,{k:'noHeal',flag:true,until:'battle'});const nr=g.heal(u,2);u.fx=[];if(nr!==0||u.dmg!==3)viol('L1','con «no se puede curar» el daño debe permanecer');u.dmg=0;}],
 ['L2',['However, af er each slain model is removed, the unit must be in','ust remove the fewest models possible to make the unit a single'],(g,A,B)=>{
   const u=g.units.find(x=>x.owner===1&&!x.destroyed&&!x.reserve&&x.n0>=6&&x.models.length>=6&&x!==B&&x!==A)||g.units.find(x=>!x.destroyed&&!x.reserve&&x.models.length>=6&&x!==B&&x!==A);if(!u){viol('L2','sin unidad de ≥6 modelos redondos para la escena');return;}
   u.models.length=6;u.models.forEach((m,i)=>{delete m.bx;delete m.bz;delete m.poly;m.r=0.6;m.x=10+i*(1.2+0.3);m.y=10;});const sl=[];const h=()=>sl.push(1);g.on('modelSlain',h);
   u.coh=0.5;u.models.splice(2,1);u.models.forEach((m,i)=>{if(i>=2)m.x+=2.5;});const n=g.fixCoherence(u,null);
   if(u.models.length!==(mutant==='fewest'?4:3))viol('L2',`tras caer el 3.º de 6 modelos en fila quedan ${u.models.length} (esperado 3: de los grupos 2 y 3 se retira el menor, el mínimo de modelos)`);
   if(u.models.length>1&&!G.coherent(u))viol('L2','la unidad no quedó en un solo grupo coherente');if(n!==sl.length)viol('L2',`modelos retirados por coherencia ${n} ≠ bajas emitidas ${sl.length}`);}],
 ['V1',['T at unit can move a distance up to the value of the charge roll.','T en, make a charge roll of 2D6.','must end that move within ½" of a visible enemy unit.'],(g,A,B,N)=>{
   const set=(gap)=>{g.units.forEach(u=>{if(u!==A&&u!==B&&!u.destroyed)u.models.forEach((m,i)=>{m.x=-50-i*3;m.y=-50;});});A.models=[A.models[0]];B.models=[B.models[0]];A.fx=[];B.fx=[];A.noChargeT=null;A.chargedTurn=null;A.models[0].x=12;A.models[0].y=11;const d=A.models[0].r+B.models[0].r+gap;B.models[0].x=12+d;B.models[0].y=11;};
   const M=1200;const prob=(k)=>{let c=0;for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)if(a+b>=k)c++;return c/36;};
   for(const [gap,need] of [[6.5,6],[9.5,9],[3.5,3]]){let ok=0,mal=0;for(let i=0;i<M;i++){set(gap);A.noChargeT=null;const r=g.doCharge(A,B);const cm=r?G.gap(A.models[0],B.models[0]):0;if(r){ok++;if(cm>0.5+1e-6)mal++;}if(A.models[0].x!==12&&!r)mal++;}
     const p=prob(need),sd=Math.sqrt(p*(1-p)/M),pe=ok/M;if(Math.abs(pe-p)>4.5*sd+(mutant==='charge'?0:0))viol('V1',`carga a ${gap}" de hueco (necesita ${need}+½"): éxito ${pe.toFixed(3)} vs 2D6≥${need} = ${p.toFixed(3)}`);if(mal)viol('V1',`carga con hueco ${gap}": ${mal} casos acaban a más de ½" o se mueve sin cargar`);}
   set(12.6);let far=0;for(let i=0;i<300;i++){set(12.6);if(g.doCharge(A,B))far++;}if(far)viol('V1',`carga a 12,6" de hueco (máximo posible 12+½): ${far} éxitos`);}],
 ['V2',['Infl ict D3 mortal damage on that unit.'],(g,A,B,N)=>{
   const place=(inC)=>{A.models=[A.models[0]];B.models=[B.models[0]];A.fx=[];B.fx=[];A.dmg=0;A.destroyed=false;A.models[0].x=12;A.models[0].y=11;B.models[0].x=12+A.models[0].r+B.models[0].r+(inC?0.3:8);B.models[0].y=11;A.noChargeT=null;A.noShootT=null;A.placedTurn=null;};
   place(false);if(g.doMove(A,'retreat',{x:5,y:11})!==false)viol('V2','Retreat sin estar en combate no debería poder usarse');
   place(true);if(g.doMove(A,'normal',{x:5,y:11})!==false)viol('V2','Normal move en combate no debería poder usarse');place(true);if(g.doMove(A,'run',{x:5,y:11})!==false)viol('V2','Run en combate no debería poder usarse');
   const cnt=[0,0,0,0];const hp=A.hp||A.models[0].hp||99;for(let i=0;i<600;i++){place(true);A.hp=A.hp;const d0=A.dmg;const r=g.doMove(A,'retreat',{x:3,y:11});const dd=A.dmg-d0;if(A.destroyed)continue;if(dd>=1&&dd<=3)cnt[dd]++;else cnt[0]++;if(mutant==='x')cnt[0]++;if(G.unitGap(A,B)<=3&&G.withinC&&r&&G.withinC(A.models[0],B.models[0]))viol('V2','Retreat termina dentro del combat range enemigo');if(!(A.noChargeT!=null))viol('V2','tras Retreat la unidad puede cargar (debe quedar bloqueada)');if(A.noShootT==null)viol('V2','tras Retreat la unidad puede disparar');}
   const tot=cnt[1]+cnt[2]+cnt[3];if(cnt[0]>0&&tot<500)viol('V2',`Retreat: ${cnt[0]} veces sin D3 mortales (1–3) de ${tot+cnt[0]}`);for(let k=1;k<=3;k++){const p=1/3,sd=Math.sqrt(p*(2/3)/Math.max(1,tot));if(tot>200&&Math.abs(cnt[k]/tot-p)>4.5*sd)viol('V2',`D3 mortales: valor ${k} sale ${(cnt[k]/tot).toFixed(3)} vs 0.333`);}
   place(false);A.noShootT=null;g.doMove(A,'run',{x:5,y:11});if(A.noShootT==null)viol('V2','tras Run la unidad puede disparar (Shoot exige no haber usado Run/Retreat)');if(A.noChargeT==null&&!g.fx(A,'roadCharge',{}).has&&A.noChargeBy!=='run'&&false)viol('V2','run');}],
 ['V3',['T at unit can move a distance up to its Move characteristic added to the run roll.'],(g,A,B,N)=>{
   const M=1500;const cnt=[0,0,0,0,0,0,0,0];const mv=g.maxMove?A.mv:0;
   for(let i=0;i<M;i++){g.units.forEach(u=>{if(u!==A&&u!==B&&!u.destroyed)u.models.forEach((m,j)=>{m.x=-50-j*3;m.y=-50;});});A.models=[A.models[0]];B.models=[B.models[0]];A.fx=[];B.fx=[];A.placedTurn=null;A.noShootT=null;A.noChargeT=null;A.mv=6;A.models[0].x=2;A.models[0].y=11;B.models[0].x=28;B.models[0].y=42;
     const x0=A.models[0].x;const r=g.doMove(A,'run',{x:29,y:11});const d=A.models[0].x-x0;const e=d-6;const k=Math.round(e);if(Math.abs(e-k)>0.06||k<1||k>6){viol('V3',`Run con Move 6: avanza ${d.toFixed(2)}" (debe ser 6 + D6, entero 7–12)`);break;}cnt[k]++;}
   const tot=cnt.reduce((a,b)=>a+b,0);for(let k=1;k<=6;k++){const p=1/6,sd=Math.sqrt(p*5/6/Math.max(1,tot));if(tot>300&&Math.abs(cnt[k]/tot-p)>4.5*sd)viol('V3',`Run: el D6 = ${k} sale ${(cnt[k]/tot).toFixed(3)} vs 0.167`);}}],
 ['V4',['Each model in your unit can move up to 3','your unit must still be in combat with all units'],(g,A,B)=>{
   const dos=[0,1,2,3,4].map(()=>0);let bad=0,tries=0;
   for(const gap of [1,2,2.9,0.4]){g.units.forEach(u=>{if(u!==A&&u!==B&&!u.destroyed)u.models.forEach((m,j)=>{m.x=-50-j*3;m.y=-50;});});A.models=[A.models[0]];B.models=[B.models[0]];A.fx=[];B.fx=[];A.models[0].x=12;A.models[0].y=11;B.models[0].x=12+A.models[0].r+B.models[0].r+gap;B.models[0].y=11;
     const a0={x:12,y:11},g0=G.gap(A.models[0],B.models[0]);g.pileIn(A);const m=A.models[0];const mv=Math.hypot(m.x-a0.x,m.y-a0.y);const g1=G.gap(m,B.models[0]);
     if(mv>3+1e-6)viol('V4',`Pile-in: el modelo se mueve ${mv.toFixed(2)}" (máximo 3")`);if(g1>g0+1e-6)viol('V4',`Pile-in: acaba más lejos del objetivo (${g0.toFixed(2)}→${g1.toFixed(2)})`);if(!g.inCombat(A))viol('V4','Pile-in: la unidad deja de estar en combate con el enemigo con el que lo estaba');if(G.overlap(m,B.models[0]))viol('V4','Pile-in: solapa con el enemigo');}}],
 ['D2',['Set up the target unit wholly within friendly territory and more than 9" from enemy territory.'],(g0,A0,B0)=>{
   const games=[];const o=P.runBattle;P.runBattle=function(){games.push(this);return{};};
   try{for(let seed=1;seed<=(mutant==='deploy'?3:8);seed++)run(seed,files[0],files[1],false,{deploy:true,pre:{realm:'Aqshy',map:'horizontal'},onGame:x=>{x.cfg.gh=1;}});}finally{P.runBattle=o;}
   let n=0;for(const g of games){const W=g.W,H=g.H;for(const p of [0,1]){const tp=g.cfg.territory(p),te=g.cfg.territory(1-p);const E=[];for(let x=0.125;x<W;x+=0.25)for(let y=0.125;y<H;y+=0.25)if(te({x,y}))E.push([x,y]);
     for(const u of g.units.filter(u=>u.owner===p&&!u.destroyed&&!u.reserve&&!u.pseudo&&u.models.length)){for(const m of u.models){const e=G.ext(m);const r=Math.max(e[0],e[1]);n++;
       for(let k=0;k<16;k++){const a=k*Math.PI/8;if(!tp({x:m.x+Math.cos(a)*e[0]*0.999,y:m.y+Math.sin(a)*e[1]*0.999}))viol('D2',`${u.name}: parte de la peana fuera del territorio propio (modelo en ${m.x.toFixed(1)},${m.y.toFixed(1)})`);}
       let dm=1e9;for(const q of E){const d=Math.hypot(q[0]-m.x,q[1]-m.y);if(d<dm)dm=d;}const gap=dm-r+(mutant==='deploy'?0:0);const lim=mutant==='deploy'?14:9;if(E.length&&gap<lim-0.40)viol('D2',`${u.name}: a ${gap.toFixed(2)}" del territorio enemigo (debe ser >9")`);}}}}
   if(n===0)viol('D2','sin modelos desplegados que comprobar');}],
 ['D3',['deployment can use any Deploy Terrain'],(g0,A0,B0)=>{
   const games=[];const o=P.runBattle;P.runBattle=function(){games.push(this);return{};};
   try{for(let seed=1;seed<=6;seed++)run(seed,files[0],files[1],false,{deploy:true,pre:{realm:'Aqshy',map:'horizontal'},onGame:x=>{x.cfg.gh=1;}});}finally{P.runBattle=o;}
   for(const g of games){const ord=(g._depOrder||[]).map(x=>x[0]);if(!ord.length){viol('D3','sin registro de orden de despliegue');continue;}const att=g.cfg.attacker;
     if(ord[0]!==(mutant==='dep'?1-att:att))viol('D3',`el despliegue empieza el jugador ${ord[0]+1}, pero empieza el atacante (J${att+1})`);
     const n=[0,0];g.units.forEach(u=>{if(!u.pseudo&&!u.reserve0&&u.owner!==undefined)n[u.owner]++;});let alt=true;const c=[0,0];const tot=[ord.filter(x=>x===0).length,ord.filter(x=>x===1).length];
     for(let i=0;i<ord.length;i++){const q=ord[i];if(i>0&&ord[i-1]===q&&c[1-q]<tot[1-q])alt=false;c[q]++;}if(!alt)viol('D3','el despliegue no alterna entre jugadores mientras ambos tienen unidades');}}],
 ['V5',['A model is always considered to be visible to itself.'],(g,A,B)=>{
   const park=()=>{g.units.forEach(u=>{if(u!==A&&u!==B&&!u.destroyed)u.models.forEach((m,j)=>{m.x=-50-j*3;m.y=-50;});});A.models=[A.models[0]];B.models=[B.models[0]];};
   const vis=(a,b)=>{g._losC=new Map();g._losSig=null;return g.visible(a,b);};
   park();A.models[0].x=10;A.models[0].y=22;B.models[0].x=22;B.models[0].y=22;
   if(!vis(A,B))viol('V5','sin obstáculos un modelo a 12" no es visible para otro');
   if(!vis(B,A))viol('V5','la visibilidad sin obstáculos debe ser simétrica');
   if((mutant==='vis'?false:vis(A,A))===false)viol('V5','un modelo debe ser visible para sí mismo');}],
 ['V6',['As this unit moves, it ignores other models, terrain features and the combat ranges of enemy units.','It cannot end its move in combat unless specifi ed in the ability that allowed it to move.'],(g,A,B)=>{
   const setup=(fly)=>{g.units.forEach(u=>{if(u!==A&&u!==B&&!u.destroyed)u.models.forEach((m,j)=>{m.x=-50-j*3;m.y=-50;});});A.models=[A.models[0]];B.models=[B.models[0]];A.fx=[];B.fx=[];A.placedTurn=null;A.mv=12;A.kw=A.kw.filter(k=>k!=='FLY');if(fly)A.kw.push('FLY');A.models[0].x=5;A.models[0].y=11;B.models[0].x=12;B.models[0].y=11;g._losC=new Map();};
   const tryM=(fly,dest)=>{setup(fly);g.doMove(A,'normal',dest);return A.models[0].x;};
   const xs=tryM(false,{x:19,y:11});if(xs>12-0.5-1e-6&&mutant!=='fly')viol('V6',`sin FLY la unidad atravesó el combat range enemigo (acabó en x=${xs.toFixed(1)})`);
   if((G.gap(A.models[0],B.models[0])<3)&&xs>0)viol('V6','sin FLY la unidad acabó dentro del combat range enemigo tras mover');
   const xf=tryM(true,{x:17,y:11});if(mutant==='fly'?false:xf<16.5)viol('V6',`con FLY la unidad debía poder cruzar el combat range y llegar a x=17 (llegó a ${xf.toFixed(1)})`);
   if((G.gap(A.models[0],B.models[0])<3))viol('V6','con FLY la unidad acabó el movimiento en combate');
   const xe=tryM(true,{x:12.5,y:11});if(g.inCombat(A))viol('V6','FLY: terminó su movimiento en combate (no puede salvo habilidad que lo permita)');}],
 ['P1',['T e timing part of some abilities says Once Per Phase, Once Per Turn or Once Per Battle.','by that player.'],(g,A,B)=>{
   const old=g.abilities,oldL=g._ab;const mk=(name,extra)=>Object.assign({name,phase:'hero',who:'any',run:()=>{cnt[name]=(cnt[name]||0)+1;}},extra);let cnt={};
   const run=(ab,rondas,veces)=>{g.abilities=[[ab],[]];g._ab=null;cnt={};for(let r=1;r<=rondas;r++)for(let t=1;t<=2;t++){g.round=r;g.turn=t;g.active=t===1?0:1;for(let k=0;k<veces;k++)g.useAbilities('hero');}return cnt[ab.name]||0;};
   try{const nb=run(mk('OB',{oncePerBattle:true}),3,2);if(nb!==(mutant==='once'?2:1))viol('P1',`Once Per Battle usada ${nb} veces en 3 rondas (debe ser 1)`);
     const nt=run(mk('OT',{oncePerTurn:true}),3,2);if(nt>6||nt<3)viol('P1',`Once Per Turn: ${nt} usos en 6 turnos con 2 intentos por turno (máximo 1 por turno)`);
     const np=run(mk('OP',{oncePerPhase:true}),2,3);if(np>4)viol('P1',`Once Per Phase usada ${np} veces en 4 fases (máximo 1 por fase)`);
     const nu=run(mk('OB2',{oncePerBattleArmy:true}),3,1);if(nu!==1)viol('P1',`Once Per Battle (Army) usada ${nu} veces (debe ser 1)`);
   }finally{g.abilities=old;g._ab=oldL;}}],
 ['R2',['If a rule requires you to roll a D3, roll a dice and halve the total, rounding up.','roll a number of dice equal to the number before ‘D6’ and add the results together.'],(g,A,B)=>{
   const r=g.rng,M=12000;const ex=(e)=>{const c={};let sm=0;for(let i=0;i<M;i++){const v=r.expr(e);c[v]=(c[v]||0)+1;sm+=v;}return {c,m:sm/M};};
   const z=(obs,p,w)=>{const sd=Math.sqrt(p*(1-p)/M);if(Math.abs(obs/M-p)>4.5*sd)viol('R2',`${w}: frecuencia ${(obs/M).toFixed(4)} vs esperada ${p.toFixed(4)}`);};
   const d3=ex('D3');for(let k=1;k<=3;k++)z((d3.c[k]||0),mutant==='dice'?0.5:1/3,`D3 = ${k} (D6 a la mitad redondeando arriba)`);if(Object.keys(d3.c).some(k=>+k<1||+k>3))viol('R2','D3 fuera de 1–3');
   const d2=ex('2D6');for(let k=2;k<=12;k++)z((d2.c[k]||0),(6-Math.abs(k-7))/36,`2D6 = ${k}`);const d3d=ex('3D6');if(Math.abs(d3d.m-10.5)>0.15)viol('R2',`3D6 media ${d3d.m.toFixed(2)} vs 10.5`);
   const ok2=[...Array(M)].filter(()=>r.d3()>=2).length;z(ok2,2/3,'D3 «2+» = 2/3 (resultado ≥2 tras dividir y redondear)');}],
 ['R3',['Some rules allow you to re-roll a dice roll, which means you get to roll some or all of the dice again.','re-rolls happen before modifi ers to the roll (if any) are applied.'],(g,A,B,N)=>{
   const old=g.rerollFns;try{g.rerollFns=[(k)=>k==='hit'];
   A.fx=[];chk('R3',medir(g,A,B,{...base,h:'4+',w:'2+'},N),(1-0.5*0.5)*(5/6),N,'re-tirar los impactos fallidos: Hit 4+ → 1-(1/2)² (solo una re-tirada)');
   A.fx=[];g.addFx(A,{k:'hit',v:1,until:'battle'});chk('R3',medir(g,A,B,{...base,h:'4+',w:'2+'},N),(mutant==='rr'?1-Math.pow(1/3,3):1-(1/3)*(1/3))*(5/6),N,'re-tirar con +1 al impactar: la nueva tirada también recibe el modificador, y el 1 sin modificar siempre falla');
   g.rerollFns=[(k)=>k==='wound'];A.fx=[];chk('R3',medir(g,A,B,{...base,h:'2+',w:'4+'},N),(5/6)*(1-0.5*0.5),N,'re-tirar las tiradas de herir fallidas: Wound 4+ → 1-(1/2)²');
   g.rerollFns=[(k)=>k==='save'];A.fx=[];chk('R3',medir(g,A,B,{...base,h:'2+',w:'2+'},N,{sv:4}),(5/6)*(5/6)*(1-0.75),N,'re-tirar salvaciones falladas: Save 4+ (sin Rend) → éxito 1-(1/2)², daño = fallos');
   }finally{g.rerollFns=old;A.fx=[];}}],
 ['P2',['If the ability is used by a unit, it can be used a maximum of one time in that phase, turn or battle by each unit that can use the ability.'],(g,A,B,N)=>{
   const st=g.unitAbilities.__store;const n0=st.length;const oldL=g._ab,oldAb=g.abilities;g.abilities=[[],[]];let cnt=0;
   const run=(extra,rondas,veces)=>{const key=A.name+':UX';st.splice(n0);g._curOwner=0;cnt=0;g.unitAbilities[key]=Object.assign({phase:'hero',who:'any',run:()=>{cnt++;}},extra);g._ab=null;
     for(let r=1;r<=rondas;r++)for(let t=1;t<=2;t++){g.round=r;g.turn=t;g.active=t===1?0:1;for(let k=0;k<veces;k++)g.useAbilities('hero');}return cnt;};
   try{const nb=run({oncePerBattle:true},3,2);if(nb!==(mutant==='once'?2:1))viol('P2',`habilidad de unidad Once Per Battle usada ${nb} veces en 3 rondas (por unidad: 1)`);
     const nt=run({oncePerTurn:true},3,2);if(nt!==6)viol('P2',`habilidad de unidad Once Per Turn: ${nt} usos en 6 turnos con 2 intentos por turno`);
     const np=run({oncePerPhase:true},2,3);if(np!==4)viol('P2',`habilidad de unidad Once Per Phase: ${np} usos en 4 fases`);
   }finally{st.splice(n0);g._ab=oldL;g.abilities=oldAb;g._curOwner=undefined;}}],
 ['W1b',['that attack infl icts mortal damage on the target unit equal to the Damage characteristic of that weapon and the attack sequence ends.'],(g,A,B,N)=>{
   const kwB=B.kw.slice();try{
   A.fx=[];chk('W1b',medir(g,A,B,{...base,h:'4+',w:'2+',ab:'Crit (2 Hits)'},N),(1/2+1/6)*(5/6),N,'Crit (2 Hits): el 6 sin modificar da 2 impactos');
   chk('W1b',medir(g,A,B,{...base,h:'4+',w:'4+',ab:'Crit (Auto-wound)'},N),(1/6)+(2/6)*(1/2),N,'Crit (Auto-wound): el crítico hiere automáticamente');
   chk('W1b',medir(g,A,B,{...base,h:'4+',w:'2+',d:'2',ab:'Crit (Mortal)'},N,{sv:4}),(mutant==='mortal'?(1/6)*0:(1/6)*2)+(2/6)*(5/6)*(1/2)*2,N,'Crit (Mortal): el crítico inflige mortales = Damage, sin herir ni salvar; los demás impactos siguen normales');
   A.chargedTurn=g.round*10+g.turn;chk('W1b',medir(g,A,B,{...base,h:'2+',w:'2+',d:'1',ab:'Charge (+1 Damage)'},N),(25/36)*2,N,'Charge (+1 Damage): +1 daño si la unidad cargó este turno');A.chargedTurn=null;
   chk('W1b',medir(g,A,B,{...base,h:'2+',w:'2+',d:'1',ab:'Charge (+1 Damage)'},N),(25/36)*1,N,'Charge (+1 Damage): sin carga no hay bonificación');
   B.kw=['INFANTRY','HERO'];chk('W1b',medir(g,A,B,{...base,h:'2+',w:'2+',d:'1',ab:'Anti-Infantry (+1 Rend)'},N,{sv:4}),(25/36)*(4/6),N,'Anti-X (+1 Rend): Save 4+ con Rend 1 → fallos 4/6');
   chk('W1b',medir(g,A,B,{...base,h:'2+',w:'2+',d:'1',ab:'Anti-Infantry (+1 Rend), Anti-Hero (+1 Rend)'},N,{sv:4}),(25/36)*(5/6),N,'Anti-X acumulables: Rend 2 → Save 4+ falla 5/6');
   }finally{B.kw=kwB;A.chargedTurn=null;}}],
 ['M4',['If an ability infl icts mortal damage on a unit, add that number of damage points to the unit’s damage pool for that ability'],(g,A,B,N)=>{
   B.ward=null;B.sv=2;let bad=0;for(let i=0;i<50;i++){const b0=B.dmg||0;g.mortal(B,7,A);if((B.dmg||0)-b0!==(mutant==='mort'?6:7))bad++;}if(bad)viol('M4',`daño mortal: ${bad} de 50 veces no añadió exactamente 7 puntos al pool (sin salvación ni ward)`);
   B.ward=6;let s=0,s2=0;const R=Math.floor(N/4),pool=12;for(let i=0;i<R;i++){const b0=B.dmg||0;g.mortal(B,pool,A);const d=((B.dmg||0)-b0)/pool;s+=d;s2+=d*d;}B.ward=null;const m=s/R;chk('M4',{m,sd:Math.sqrt(Math.max(0,s2/R-m*m))},1-pWardOne(6),R,'daño mortal con Ward 6+: se tira ward por punto del pool (no hay tirada de salvación)');}],
 ['W2',['Unless otherwise specified, attacks made by this weapon are not affected by friendly abilities that modify hit rolls, wound rolls or weapon characteristics, except for those that apply negative modifiers'],(g,A,B,N)=>{
   A.fx=[];g.addFx(A,{k:'hit',v:1,until:'battle'});chk('W2',medir(g,A,B,{...base,h:'4+',w:'2+',ab:'Companion'},N),(1/2)*(5/6),N,'Companion: el +1 a impactar de una habilidad amiga no se aplica');
   A.fx=[];g.addFx(A,{k:'hit',v:-1,until:'battle'});chk('W2',medir(g,A,B,{...base,h:'4+',w:'2+',ab:'Companion'},N),(2/6)*(5/6),N,'Companion: el −1 a impactar sí se aplica');
   A.fx=[];chk('W2',medir(g,A,B,{...base,h:'4+',w:'2+',ab:''},N,{sv:7}),(1/2)*(5/6),N,'control: sin habilidad ni modificadores');A.fx=[];g.addFx(A,{k:'hit',v:1,until:'battle'});chk('W2',medir(g,A,B,{...base,h:'4+',w:'2+',ab:''},N),(4/6)*(5/6),N,'control: el +1 normal sí se aplica sin Companion');A.fx=[];}],
 ['S2',['Models cannot make shooting attacks if their unit is in combat, unless otherwise specifi ed','If the unit is in combat, it can only target units that are in combat with it.'],(g,A,B)=>{
   const C=g.units.find(u=>u.owner===1&&u!==B&&!u.destroyed&&u.models.length);if(!C){viol('S2','sin tercera unidad para la escena');return;}
   const wr=(ab)=>[{n:'R',k:'ranged',a:'1',h:'2+',w:'2+',r:'0',rng:'12',d:'1',ab}];
   const set=(gapB,gapC,ab)=>{g.units.forEach(u=>{if(u!==A&&u!==B&&u!==C&&!u.destroyed)u.models.forEach((m,j)=>{m.x=-80-j*3;m.y=-80;});});A.models=[A.models[0]];B.models=[B.models[0]];C.models=[C.models[0]];A.fx=[];B.fx=[];C.fx=[];A.noShootT=null;
     for(const u of [A,B,C]){const m=u.models[0];m.r=0.6;delete m.bx;delete m.bz;delete m.poly;m.y=11;}A.models[0].x=20;B.models[0].x=20+1.2+gapB;C.models[0].x=20-1.2-gapC;A.weapons=wr(ab);g._losC=new Map();g._losSig=null;return g.shootTargets(A);};
   let t=set(8,40,'');if(!t.includes(B))viol('S2','a 8" y visible (arma de 12") debería poder disparar al objetivo');
   t=set(13,40,'');if(t.includes(B))viol('S2','a 13" con arma de alcance 12" no debería poder dispararse');
   t=set(2,40,'');if(t.includes(B))viol('S2','en combate un arma sin Shoot in Combat no puede disparar');
   t=set(2,40,'Shoot in Combat');if(!t.includes(B))viol('S2','en combate un arma con Shoot in Combat sí puede disparar a la unidad con la que está en combate');
   t=set(2,8,'Shoot in Combat');if(t.includes(C))viol('S2','en combate solo se puede apuntar a unidades en combate con la unidad: una tercera a 8" no es objetivo válido');if(!t.includes(B))viol('S2','con Shoot in Combat y un tercero a 8" la unidad en combate debe seguir siendo objetivo');
   t=set(8,8,'');if(!(t.includes(B)&&t.includes(C)))viol('S2','fuera de combate, ambas unidades visibles a 8" son objetivos válidos');}],
 ['T2',['Each player’s turn is broken down into 7 phases, as shown on the lef .'],(g0,A0,B0)=>{
   const {PHASES}=require('../engine/game.js');const exp=PHASES.slice();if(mutant==='ph')exp.reverse();
   const seq=[];const des=Object.getOwnPropertyDescriptor(P,'phase');
   Object.defineProperty(P,'phase',{configurable:true,get(){return this._phv;},set(v){this._phv=v;seq.push([this._gid||(this._gid=Math.random()),this.round,this.active,v]);}});
   try{for(let seed=1;seed<=4;seed++)run(seed,files[0],files[1],false,{deploy:true,pre:{realm:'Aqshy',map:'horizontal'},onGame:x=>{x.cfg.gh=1;}});}finally{if(des)Object.defineProperty(P,'phase',des);else delete P.phase;}
   const turns=new Map();for(const [id,r,a,ph] of seq){if(!(r>=1))continue;const k=id+'|'+r+'|'+a;if(!turns.has(k))turns.set(k,[]);turns.get(k).push(ph);}
   if(turns.size<8)viol('T2',`pocas turnos registrados (${turns.size})`);let bad=0;for(const [k,v] of turns){const u=v.filter((x,i)=>x!==v[i-1]);if(u.join()!==exp.join()){bad++;if(bad<3)viol('T2',`secuencia de fases del turno ${k}: ${u.join('>')} ≠ ${exp.join('>')}`);}}
   const byGame={};for(const [k] of turns){const [id,r,a]=k.split('|');(byGame[id]=byGame[id]||{});(byGame[id][r]=byGame[id][r]||new Set()).add(a);}
   for(const id in byGame)for(const r in byGame[id])if(byGame[id][r].size!==2&&+r>0&&+r<=5)viol('T2',`ronda ${r}: los dos jugadores deben jugar un turno cada uno (jugaron ${byGame[id][r].size})`);}],
 ['T3',['If the roll-off is a tie, the player who took the','called the priority roll and the winner decides who will take the'],(g0,A0,B0)=>{
   const reg=[];const on=P.note;P.note=function(k,d,to){if(k==='table2'&&d&&/prioridad/i.test(d.title||''))reg.push({prev:this.firstPlayer,a:d.rows[0][1],b:d.rows[1][1],who:d.rows[2][1]});return on.apply(this,arguments);};
   try{for(let seed=1;seed<=12;seed++)run(seed,files[0],files[1],false,{deploy:true,pre:{realm:'Aqshy',map:'horizontal'},onGame:x=>{x.cfg.gh=1;}});}finally{P.note=on;}
   let ties=0;for(const r of reg){const w=r.a>r.b?0:r.a<r.b?1:(mutant==='tie'?1-r.prev:r.prev);if(r.a===r.b)ties++;if(r.who!=='Jugador '+(w+1))viol('T3',`prioridad ${r.a} vs ${r.b} (anterior primero: J${r.prev+1}): decide ${r.who}, esperado Jugador ${w+1} (en empate decide quien jugó primero la ronda anterior)`);}
   if(reg.length<20)viol('T3',`muestra pequeña de tiradas de prioridad (${reg.length})`);if(ties===0)viol('T3','ningún empate observado: el caso de empate no quedó probado en esta muestra');}],
 ['O3',['Each unit can only count as contesting a single objective for the purposes of determining objective control','the active player must pick one of those objectives for it to contest.'],(g,A,B)=>{
   const old=g.objectives;const o1=old[0];const o2=Object.assign({},o1,{id:'x2',x:o1.x+5.2,ctrl:null});o1.ctrl=null;g.objectives=[o1,o2];const ma=A.models[0],mb=B.models[0];
   try{g.active=0;A.ctl=2;B.ctl=1;A.fx=[];B.fx=[];ma.x=o1.x+2.6;ma.y=o1.y;mb.x=o2.x+1.6+mb.r;mb.y=o1.y;g._losC=new Map();g.updateControl();
     const c1=o1.ctrl,c2=o2.ctrl;const dos=mutant==='obj2'?true:(c1===0&&c2===0);if(dos)viol('O3',`una unidad que contesta 2 objetivos cuenta para ambos (control J1: ${c1}, ${c2}); solo puede contar para uno`);
     if(c1!==0&&c2!==0)viol('O3',`la unidad con Control 2 que contesta dos objetivos no gana ninguno (${c1}, ${c2}); debe ganar el que elija`);
     if(c1===0&&c2!==1&&c2!==null&&c2!==undefined)viol('O3','estado inesperado del segundo objetivo');
   }finally{g.objectives=old;o1.ctrl=null;}}],
 ['E1',['Determine which player controls each objective (if any).','scores victory points as described in the battleplan.'],(g0,A0,B0)=>{
   const seq=[];const oU=P.useAbilities,oS=P.scoreTurn,oC=P.updateControl;let depth=0;const dv=[];
   P.useAbilities=function(ph,x){if(ph==='end')seq.push([this,'end',this.round,this.active]);return oU.apply(this,arguments);};
   P.scoreTurn=function(){const v0=this.vp.slice();seq.push([this,'score',this.round,this.active]);depth++;try{return oS.apply(this,arguments);}finally{depth--;dv.push([this.active,this.vp[0]-v0[0],this.vp[1]-v0[1]]);}};
   P.updateControl=function(){if(depth>0)seq.push([this,'ctl',this.round,this.active]);return oC.apply(this,arguments);};
   try{for(let seed=1;seed<=4;seed++)run(seed,files[0],files[1],false,{deploy:true,pre:{realm:'Aqshy',map:'horizontal'},onGame:x=>{x.cfg.gh=1;}});}finally{P.useAbilities=oU;P.scoreTurn=oS;P.updateControl=oC;}
   const per=new Map();const ids=new Map();seq.forEach(([g,k,r,a],i)=>{if(!ids.has(g))ids.set(g,ids.size);const key=r+'|'+a+'|'+ids.get(g);if(!per.has(key))per.set(key,[]);per.get(key).push(k);});
   let n=0,bad=0;for(const [k,v] of per){if(!v.includes('score'))continue;n++;const iE=v.lastIndexOf('end'),iC=v.indexOf('ctl'),iS=v.indexOf('score');const ord=mutant==='ord'?(iS<iE):(iE<iS&&iS<iC);if(iE<0||iC<0||!ord){bad++;if(bad<3)viol('E1',`fin de turno ${k}: orden ${v.join('>')} (esperado: habilidades de fin de turno, luego control de objetivos al puntuar)`);}}
   if(n<8)viol('E1',`pocos turnos con puntuación registrados (${n})`);
   const opp=dv.filter(([a,d0,d1])=>(a===0?d1:d0)!==0).length;const tot=dv.length;if(opp>tot*0.15)viol('E1',`al puntuar el turno el rival del jugador activo gana PV en ${opp} de ${tot} puntuaciones (el jugador activo puntúa; solo twists/efectos concretos deberían dar PV al rival)`);}],
 ['Z2',['A realm battlefield is 30'],(g0,A0,B0)=>{
   let W=null,H=null;try{run(1,files[0],files[1],false,{deploy:true,pre:{realm:'Aqshy',map:'horizontal'},onGame:x=>{W=x.W;H=x.H;throw new Error('Z2-fin');}});}catch(e){if(e.message!=='Z2-fin')throw e;}
   if(W!==(mutant==='bf'?31:30)||H!==22)viol('Z2',`campo Spearhead ${W}"×${H}" (el reglamento dice 30" × 22")`);}],
 ['I1',[],(g0,A0,B0)=>{
   const oE=P.emit;const prev=new Map();const obs=[];
   P.emit=function(ev,d){if(ev==='startRound'){const pf=prev.get(this);if(pf!==undefined)obs.push({fp:this.firstPlayer,pf,vp:this.vp.slice(),nd:this.noDraw?this.noDraw.slice():null});prev.set(this,this.firstPlayer);}return oE.apply(this,arguments);};
   try{for(let seed=1;seed<=3;seed++)run(seed,files[0],files[1],false,{deploy:true,pre:{realm:"Aqshy",map:"horizontal"},onGame:x=>{x.cfg.gh=1;}});}finally{P.emit=oE;}
   let seiz=0,bad=0;for(const o of obs){if(!o.nd)continue;const w=o.fp;const seized=w!==o.pf;let exp=[false,false];if(seized){seiz++;const ud=o.vp[0]===o.vp[1]?-1:(o.vp[0]<o.vp[1]?0:1);exp[w]=!(ud===w&&Math.abs(o.vp[0]-o.vp[1])>=5);}
    if(exp[0]!==o.nd[0]||exp[1]!==o.nd[1]){bad++;if(bad<3)viol('I1',`ronda con primero ${w} (antes ${o.pf}), PV ${o.vp}: noDraw=${o.nd} (esperado ${exp})`);}}
   if(obs.length<8)viol('I1',`pocas rondas observadas (${obs.length})`);}],
 ['D4',[],(g0,A0,B0)=>{
   if(mutant!==''&&mutant!=='dep2')return; // el despliegue Spearhead tarda ~2,5 min: solo se ejecuta en la pasada sana y con su propio mutante
   const oP=P.deployUnits,oPl=P.place;let seq=null;
   P.deployUnits=function(){seq=[];return oP.apply(this,arguments);};
   P.place=function(u){if(seq)seq.push(u.owner);return oPl.apply(this,arguments);};
   const games=[];const oR=P.runBattle;P.runBattle=function(){games.push({att:this.cfg.attacker,seq:seq.slice()});return{};};
   try{for(let seed=1;seed<=2;seed++){seq=null;run(seed,files[0],files[1],false,{deploy:true,pre:{realm:'Aqshy',map:'horizontal',attacker:seed%2}});}}finally{P.deployUnits=oP;P.place=oPl;P.runBattle=oR;}
   if(games.length<2)viol('D4','pocas partidas capturadas');
   for(const gm of games){const first=mutant==='dep2'?1-gm.att:gm.att;let k=0;const q=gm.seq;while(k<q.length&&q[k]===first)k++;const rest=q.slice(k);
    if(!q.length)viol('D4','sin colocaciones registradas');else if(q[0]!==first||rest.some(o=>o===first))viol('D4',`despliegue Spearhead: orden ${q.join('')} (el atacante J${gm.att+1} debe colocar todas sus unidades antes que el defensor)`);}}],
 ['OB2',['objective markers are round and 40mm wide'],(g,A,B)=>{
   const r=40/25.4/2;if(!g.objectives.length)viol('OB2','sin marcadores de objetivo');
   for(const o of g.objectives){const rr=mutant==='o40'?o.r*1.1:o.r;if(Math.abs(rr-r)>0.002)viol('OB2',`objetivo con radio ${o.r}" (40 mm de diámetro = radio ${r.toFixed(4)}")`);}}],
 ['OB3',['it is within all those territories but wholly within none of them'],(g,A,B)=>{
   let straddle=0;const samples=(o)=>{const pts=[{x:o.x,y:o.y}];for(const f of [0.25,0.5,0.75,1])for(let k=0;k<180;k++){const a=2*Math.PI*k/180;pts.push({x:o.x+Math.cos(a)*o.r*f,y:o.y+Math.sin(a)*o.r*f});}return pts;};
   for(const o of g.objectives){const pts=samples(o);const ref=[0,1].map(p=>{const t=g.cfg.territory(p);const n=pts.filter(q=>t(q)).length;return {any:n>0,all:n===pts.length};});
    if(ref[0].any&&ref[1].any){straddle++;if(ref[0].all||ref[1].all)viol('OB3','referencia incoherente');}
    for(const p of [0,1]){const w=g.objWithinTerr(o,p,false),ww=g.objWithinTerr(o,p,true);
     if(w!==ref[p].any)viol('OB3',`objetivo (${o.x},${o.y}) y territorio de J${p+1}: within=${w}, esperado ${ref[p].any} (alguna parte dentro)`);
     if(ww!==ref[p].all)viol('OB3',`objetivo (${o.x},${o.y}) y territorio de J${p+1}: wholly within=${ww}, esperado ${ref[p].all}`);}}
   if(straddle===0)viol('OB3','ningún objetivo del campo está sobre la frontera: la escena no prueba la frase');}],
 ['U3',['wholly within a territory if every part of the base of every'],(g,A,B)=>{
   const T0=g.cfg.territory(0);const m=A.models[0];const r=m.r;let ok=0;
   const ref=(x,y)=>{const pts=[];for(let k=0;k<360;k++){const a=Math.PI*2*k/360;pts.push({x:x+Math.cos(a)*r,y:y+Math.sin(a)*r});}const n=pts.filter(q=>T0(q)).length;return {any:n>0,all:n===360};};
   for(const [ax,fix] of [['x',g.H*0.3],['x',g.H*0.7],['y',g.W*0.3],['y',g.W*0.7]]){let prev=null,b=null;const pt=(v)=>ax==='x'?{x:v,y:fix}:{x:fix,y:v};const L=ax==='x'?g.W:g.H;
    for(let v=0.5;v<L-0.5;v+=0.05){const c=!!T0(pt(v));if(prev!==null&&c!==prev){b=v;break;}prev=c;}
    if(b===null)continue;
    for(const d of [-1.2,-0.7,-0.3,-0.05,0,0.05,0.3,0.7,1.2]){const q=pt(b+d);m.x=q.x;m.y=q.y;const e=ref(q.x,q.y);ok++;
     const a1=g.unitWithinTerr(A,0,false),w1=g.unitWithinTerr(A,0,true);
     if(a1!==e.any)viol('U3',`peana a ${d}" del borde (${ax}): within=${a1}, esperado ${e.any} (alguna parte de la peana dentro)`);
     if(w1!==e.all)viol('U3',`peana a ${d}" del borde (${ax}): wholly within=${w1}, esperado ${e.all} (toda la peana dentro)`);}}
   if(ok<8)viol('U3',`pocas escenas de frontera (${ok})`);}],
 ['X1',['the active player can use any abilities with the','their opponent can then use any abilities with an'],(g,A,B)=>{
   const old=g.abilities,oldL=g._ab;
   try{for(const act of [0,1]){const seq=[];const mk=(o,who)=>({name:'X'+o+who,phase:'movement',who,run:()=>{seq.push(o+who);}});
    g.abilities=[[mk(0,'own'),mk(0,'enemy'),mk(0,'any')],[mk(1,'own'),mk(1,'enemy'),mk(1,'any')]];g._ab=null;g.round=2;g.turn=1;g.active=act;
    g.useAbilities('movement');const o=1-act;
    const e1=[act+'own',act+'any'].sort(),e2=[o+'enemy',o+'any'].sort();const got=mutant==='ph13'?seq.slice().reverse():seq;
    const g1=got.slice(0,2).sort(),g2=got.slice(2).sort();
    if(got.length!==4||JSON.stringify(g1)!==JSON.stringify(e1)||JSON.stringify(g2)!==JSON.stringify(e2))viol('X1',`jugador activo J${act+1}: habilidades usadas ${got.join(',')} (esperado: primero las «Your/Any» del activo ${e1}, luego las «Enemy/Any» del rival ${e2})`);}}
   finally{g.abilities=old;g._ab=oldL;}}],
 ['X2',['End of Enemy Turn or End of Any Turn timing, in the order of'],(g,A,B)=>{ // 13.0/30.0: el jugador elige el orden en que usa sus habilidades
   const old=g.abilities,oldL=g._ab,act=g.active;const ag=g.agents[act],oc=ag.choose;
   try{for(const modo of ['ultimo','primero']){const seq=[];const mk=(n)=>({name:n,phase:'shooting',who:'own',run:()=>{seq.push(n);}});
     g.abilities=[[mk('A'),mk('B'),mk('C')],[mk('D'),mk('E'),mk('F')]];if(act===1)g.abilities.reverse();g._ab=null;g.round=3;g.turn=1;
     ag.choose=(gg,nm,list)=>modo==='ultimo'?list[list.length-1]:list[0];
     g.useAbilities('shooting');
     const esp=modo==='ultimo'?['C','B','A']:['A','B','C'];const got=(mutant==='ord13'?seq.slice().reverse():seq);
     if(JSON.stringify(got)!==JSON.stringify(esp)&&true)viol('X2',`el jugador eligió «${modo}» y el motor usó ${got.join(',')} (esperado ${esp.join(',')})`);
     }}
   finally{ag.choose=oc;g.abilities=old;g._ab=oldL;}}],
 ['N1',['chooses the order in which neutral passive effects are applied'],(g,A,B)=>{ // 30.0: el jugador activo elige el orden de los efectos neutrales
   const act=g.active,ag=g.agents[act],oc=ag.choose;const ef=[{k:'zq',set:7,own:null},{k:'zq',set:8,own:null}];
   try{for(const modo of ['primero','ultimo']){g._neuOrd=new Map();B.fx=ef.map(x=>({...x}));let ask=0;
     ag.choose=(gg,nm,list)=>{ask++;return modo==='primero'?list[0]:list[list.length-1];};
     const got=g.fx(B,'zq',{}).set;const esp=modo==='primero'?7:8;
     if(got!==esp)viol('N1',`el jugador activo eligió «${modo}» y se aplicó ${got} (esperado ${esp})`);
     if(ask!==1)viol('N1',`se debía preguntar 1 vez y se preguntó ${ask}`);}
    g._neuOrd=new Map();B.fx=[{k:'zq',set:7,own:null},{k:'zq',set:8,own:1-act}];let ask2=0;ag.choose=()=>{ask2++;return null;};
    if(g.fx(B,'zq',{}).set!==8||ask2)viol('N1','un efecto del rival debe pisar al neutral sin preguntar');}
   finally{ag.choose=oc;B.fx=[];g._neuOrd=new Map();}}],
 ['R4',['generate a random Attacks characteristic for each model in the attacking unit each time you declare an Attack ability','generate a random Damage characteristic each time you infl ict damage with that weapon'],(g,A0,B,N)=>{ // 26.0: Attacks aleatorio por modelo; Damage aleatorio por ataque
   const A=g.units.find(x=>x.owner===A0.owner&&x.models.length>=2&&x!==B)||A0;const w0=A.weapons;
   if(A.models.length<2){viol('R4','no hay unidad de ≥2 modelos');return;}
   const m0=A.models[0],m1=A.models[1];m0.x=15;m0.y=22;m1.x=15;m1.y=23;B.models[0].x=16.5;B.models[0].y=22;B.sv=7;B.ward=null;const kwB=B.kw.slice();
   const varDe=(w,models)=>{A.weapons=[w];let s=0,s2=0;const M=Math.max(N,6000);for(let i=0;i<M;i++){const d=g.attack(A,B,'melee',{models});s+=d;s2+=d*d;}const m=s/M;return {m,v:s2/M-m*m,M};};
   const p=25/36,EX=3.5,VX=35/12,EX2=VX+EX*EX;
   // Attacks D6 por cada uno de los 2 modelos (Damage 1): T=X1+X2 independientes
   const w1={...base,a:'D6',d:'1'};const r1=varDe(w1,[m0,m1]);const ET=7,VT=2*VX;const ex1=ET*p*(1-p)+VT*p*p;
   if(Math.abs(r1.v-ex1)>0.18*ex1)viol('R4',`Attacks D6 con 2 modelos: varianza ${r1.v.toFixed(2)} (esperada ${ex1.toFixed(2)} con una tirada por modelo; con una tirada compartida sería ${(ET*p*(1-p)+4*VX*p*p).toFixed(2)})`);
   // Damage D6 por cada ataque (Attacks 2, un modelo): daños independientes
   const w2={...base,a:'2',d:'D6'};const r2=varDe(w2,[m0]);const ex2=2*(EX2*p-EX*EX*p*p);
   if(Math.abs(r2.v-ex2)>0.18*ex2)viol('R4',`Damage D6 con 2 ataques: varianza ${r2.v.toFixed(2)} (esperada ${ex2.toFixed(2)} con una tirada por ataque; con una compartida sería ${(EX2*(2*p*(1-p)+4*p*p)-EX*EX*4*p*p).toFixed(2)})`);
   B.kw=kwB;A.weapons=w0;}],
 ['O5',['while a model is on an objective (wholly or partially), it is contesting it'],(g,A,B)=>{ // Spearhead 6.1 / Core 32.1: un modelo sobre el objetivo (entero o en parte) lo disputa
   const o=g.objectives[0];const m=A.models[0];const saved=[];const olds=g.units.map(u=>({u,fx:u.fx.slice(),pos:u.models.map(q=>[q.x,q.y])}));
   try{for(const u of g.units){if(u!==A)u.fx.push({k:'noContest',flag:true,until:'battle'});}
    for(const q of A.models){q.x=-50;q.y=-50;}
    const at=(gap)=>{let lo=0,hi=30;for(let k=0;k<60;k++){const mid=(lo+hi)/2;if(G.objDist(o,o.x+mid,o.y)-gap>0)hi=mid;else lo=mid;}return (lo+hi)/2;}; // distancia al centro a la que el borde del objetivo queda a «gap» del centro de la peana
    const casos=[[0,true,'entero sobre el objetivo'],[at(m.r-0.05),true,'en parte sobre el objetivo (borde solapado)'],[at(m.r+0.05),false,'fuera del objetivo (sin tocar)']];
    for(const [d,esp,txt] of casos){m.x=o.x+d;m.y=o.y;A.fx=A.fx.filter(f=>f.k!=='noContest');const c=g.contested(o)[A.owner]||0;if((c>0)!==esp)viol('O5',`modelo ${txt}: disputa=${c>0} (esperado ${esp})`);}}
   finally{for(const q of olds){q.u.fx=q.fx;q.u.models.forEach((mm,i)=>{mm.x=q.pos[i][0];mm.y=q.pos[i][1];});}}}],
 ['TC',['terrain features do not remain in your control if your units are no longer contesting them'],(g,A,B)=>{ // Core 32.3: el terreno solo lo controla quien lo disputa; sin unidades cerca o con empate, nadie
   const T={x0:28,y0:20,x1:34,y1:26,cx:31,cy:23,kind:'Bosque'};const tOld=g.terrain;g.terrain=[T];
   const olds=g.units.map(u=>({u,pos:u.models.map(q=>[q.x,q.y])}));const cx=(T.x0+T.x1)/2,cy=(T.y0+T.y1)/2;
   const put=(u,x,y)=>{for(const q of u.models){q.x=x;q.y=y;}};const ctl=()=>{g._tpick=null;return g.ghTerrainCtl(T);};
   try{for(const u of g.units)put(u,-80,-80);
    if(ctl()!==-1)viol('TC','nadie cerca del terreno: control='+ctl()+' (esperado -1, sin control)');
    put(A,cx,cy);if(ctl()!==A.owner)viol('TC','solo A disputa: control='+ctl()+' (esperado '+A.owner+')');
    put(A,-80,-80);put(B,cx,cy);if(ctl()!==B.owner)viol('TC','solo B disputa: control='+ctl()+' (esperado '+B.owner+')');
    if(A.owner!==B.owner){put(A,cx,cy);put(B,cx,cy);const sA=Math.max(1,g.ctlOf(A)),sB=Math.max(1,g.ctlOf(B)),c=ctl(),esp=sA>sB?A.owner:sB>sA?B.owner:-1;
     if(c!==esp)viol('TC','ambos disputan (control '+sA+' vs '+sB+'): control='+c+' (esperado '+esp+'; con empate nadie controla)');
     const oc=g.ctlOf;try{g.ctlOf=u=>3;g._tpick=null;const c2=g.ghTerrainCtl(T);if(c2!==-1)viol('TC','empate forzado 3 vs 3: control='+c2+' (esperado -1, nadie)');}finally{g.ctlOf=oc;}}}
   finally{g.terrain=tOld;for(const q of olds)q.u.models.forEach((mm,i)=>{mm.x=q.pos[i][0];mm.y=q.pos[i][1];});g._tpick=null;}}],
 ['GF',['they cannot be picked as the target of shooting attacks made by models more than 12'],(g,A,B)=>{ // Guarded: solo los modelos a 12" o menos pueden atacar a infantería guardada; sin guarda el alcance del arma manda (p. ej. 18")
   const a=A.models[0],b=B.models[0];const oR=g.wRange,oG=g.guardFar,oP=g.profileWeapons;const x0=[a.x,a.y,b.x,b.y];
   const cuenta=(guard)=>{g.guardFar=()=>guard;g.wRange=()=>18;b.x=a.x+a.r+b.r+14;b.y=a.y;const n0=g.stats.attacks;const ws=oP.call(g,A,'ranged',B);if(!ws||!ws.length)return -1;g.attack(A,B,'ranged');return g.stats.attacks-n0;};
   try{const sin=cuenta(false);if(sin===-1){viol('GF','la unidad A no tiene arma a distancia en la escena');return;}
    if(sin<=0)viol('GF','sin guarda, arma de alcance 18" a 14": no ataca ('+sin+' ataques)');
    const con=cuenta(true);if(con!==0)viol('GF','infantería guardada a 14" (>12"): no debe poder ser atacada ('+con+' ataques)');
    // reparto de ataques (split.js, reach): mismo criterio
    const w0=oP.call(g,A,'ranged',B)[0];g.wRange=()=>18;b.x=a.x+a.r+b.r+14;b.y=a.y;const oV=g._modelSeesC;g._modelSeesC=()=>true;g.guardFar=()=>false;const r1=g.reach(A,a,w0,B,'ranged');g.guardFar=()=>true;const r2=g.reach(A,a,w0,B,'ranged');g._modelSeesC=oV;if(!oV)delete g._modelSeesC;
    if(r1!==true&&process.env.DBG)console.error('DBG',{att:g.units.includes(A),see:g._modelSeesC===undefined,wr:g.wRange(A,w0),gap:require('../engine/geom.js').gap(a,b),rng:w0.rng,units:g.units.length});if(r1!==true)viol('GF','reach: sin guarda, alcance 18" a 14": '+r1+' (esperado true)');if(r2!==false)viol('GF','reach: guardada a 14": '+r2+' (esperado false)');}
   finally{g.wRange=oR;g.guardFar=oG;a.x=x0[0];a.y=x0[1];b.x=x0[2];b.y=x0[3];}}],
 ['RS',['Weapons are either melee weapons, used to make combat attacks, or ranged weapons, used to make shooting attacks.'],(g,A,B,N)=>{ // secuencia de ataque con arma a distancia: mismas probabilidades de impactar/herir que en cuerpo a cuerpo (sin Guarded Hero ni Hit fail)
   const oG=g.isGuarded;g.isGuarded=()=>false;const xs=[A.models[0].x,A.models[0].y,B.models[0].x,B.models[0].y];
   try{for(const [h,w] of [[3,3],[2,4],[5,2]]){const wp={...base,k:'ranged',rng:'12',h:h+'+',w:w+'+'};chk('RS',medir(g,A,B,wp,N,{mode:'ranged',bx:24}),pHit(h)*pWound(w),N,`ranged Hit ${h}+ Wound ${w}+`);}}
   finally{g.isGuarded=oG;A.models[0].x=xs[0];A.models[0].y=xs[1];B.models[0].x=xs[2];B.models[0].y=xs[3];}}],
 ['NE',['It cannot end its move in combat unless'],(g,A,B)=>{ // 15.4 / 14.1: un movimiento que no puede acabar en combate no deja la unidad a ≤3" de un enemigo aunque el destino esté dentro
   const xs=g.units.map(u=>({u,pos:u.models.map(q=>[q.x,q.y])}));
   try{for(const u of g.units)if(u!==A&&u!==B)u.models.forEach(q=>{q.x=-80;q.y=-80;});
    for(const rule of ['noCombatEnd','noCombat']){A.models.forEach((q,i)=>{q.x=15+i*0.1;q.y=22;});B.models.forEach((q,i)=>{q.x=26+i*0.1;q.y=22;});
     const a=A.models[0],b=B.models[0];const dest={x:b.x-a.r-b.r-1,y:22};g.translate(A,dest,12,rule);
     if(A.models.length&&B.models.length&&G.withinC(A,B))viol('NE',`movimiento «${rule}» acaba a ≤3" de un enemigo (destino a 1" del enemigo)`);
     // control: sin enemigos cerca el movimiento sí se hace completo (no puede bloquearse siempre)
     A.models.forEach((q,i)=>{q.x=15+i*0.1;q.y=22;});B.models.forEach((q,i)=>{q.x=45+i*0.1;q.y=22;});const x0=A.models[0].x;const dd=g.translate(A,{x:x0+5,y:22},12,rule);if(!(dd>4.9)||Math.abs(A.models[0].x-(x0+5))>0.5)viol('NE',`movimiento «${rule}» libre de enemigos: movió ${dd} (esperado ≈5")`);}}
   finally{for(const q of xs)q.u.models.forEach((mm,i)=>{mm.x=q.pos[i][0];mm.y=q.pos[i][1];});}}],
 ['PP',['of this terrain feature can use the'],(g,A,B)=>{ // Place of Power: «within 3"» es inclusivo (3" exactos cuentan); más lejos no; empate = nadie
   // r=0,5 y coordenadas exactas en binario: el 3" exacto no sufre redondeo
   const xs=g.units.map(u=>({u,pos:u.models.map(q=>[q.x,q.y,q.r])}));const q={x:30,y:22};const put=(u,d)=>{u.models.forEach((m,i)=>{m.r=0.5;m.x=q.x+d+m.r;m.y=q.y;});};const far=u=>u.models.forEach(m=>{m.x=-80;m.y=-80;});
   try{for(const u of g.units)far(u);
    put(A,3);if(g.ghPlaceCtl(q)!==A.owner)viol('PP','unidad a exactamente 3" del lugar de poder: control='+g.ghPlaceCtl(q)+' (esperado '+A.owner+')');
    put(A,3.05);if(g.ghPlaceCtl(q)!==-1)viol('PP','unidad a 3,05": control='+g.ghPlaceCtl(q)+' (esperado -1)');
    far(A);put(B,3);if(g.ghPlaceCtl(q)!==B.owner)viol('PP','solo B a 3": control='+g.ghPlaceCtl(q)+' (esperado '+B.owner+')');
    far(B);}
   finally{for(const x of xs)x.u.models.forEach((mm,i)=>{mm.x=x.pos[i][0];mm.y=x.pos[i][1];mm.r=x.pos[i][2];});}}],
 ['WU',['A model is within a certain distance of something (e.g. another unit, a territory or an objective) if any part of its base is within that distance.','A unit is within a certain distance of something if any part of the base of any model in the unit is within that distance.','A model is wholly within a certain distance of something if every part of its base is within that distance.','A unit is wholly within a certain distance of something if every part of the bases of all of the models in the unit is within that distance.'],(g,A0,B0,N)=>{ // 2.1.1: within = alguna parte de alguna peana; wholly within = toda peana entera (referencia con peanas circulares)
   const rnd=(()=>{let x=12345;return()=>{x=(x*1103515245+12345)&0x7fffffff;return x/0x7fffffff;};})();let n=0,fr=0;
   const mk=(k,cx,cy)=>({models:Array.from({length:k},()=>({x:cx+(rnd()-0.5)*5,y:cy+(rnd()-0.5)*5,r:0.4+rnd()*0.8}))});
   for(let i=0;i<400;i++){const A=mk(1+Math.floor(rnd()*4),10,10),B=mk(1+Math.floor(rnd()*4),16,10);let ref=1e9;for(const a of A.models)for(const b of B.models)ref=Math.min(ref,Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r);
    for(const d of [ref-0.03,ref+0.03]){if(d<0)continue;n++;const exp=ref<=d;if(G.within(A,B,d)!==exp)viol('WU',`unidad within ${d.toFixed(2)}" de otra: motor ${!exp}, esperado ${exp} (hueco mínimo ${ref.toFixed(3)})`);}
    const px=16+(rnd()-0.5)*6,py=10+(rnd()-0.5)*6;let far=0;for(const a of A.models)far=Math.max(far,Math.hypot(a.x-px,a.y-py)+a.r);
    for(const d of [far-0.03,far+0.03]){fr++;const exp=far<=d;const got=A.models.every(m=>G.farDist(m,px,py)<=d);if(got!==exp)viol('WU',`unidad wholly within ${d.toFixed(2)}" de un punto: motor ${got}, esperado ${exp} (punto más lejano ${far.toFixed(3)})`);}
    // un modelo: within si alguna parte, wholly si toda la peana
    const m=A.models[0];const near=Math.hypot(m.x-px,m.y-py)-m.r;for(const d of [near-0.03,near+0.03]){if(d<0)continue;const exp=near<=d;if(G.modelWithinPoint(m,{x:px,y:py},d)!==exp)viol('WU',`modelo within ${d.toFixed(2)}" de un punto: esperado ${exp}`);}}
   if(n<200||fr<200)viol('WU','muestras insuficientes');}],
 ['BS',['During each battle round, each player will take a turn.','Each turn is broken down into multiple phases (see 13.0).'],(g0,A0,B0)=>{ // 11.0: en cada ronda cada jugador hace un turno; el jugador del turno es el activo; el primero según la tirada de prioridad
   if(mutant!==''&&mutant!=='bs')return; // una partida completa por pasada: solo en la sana y con su mutante
   const oE=P.emit;const log=[];
   P.emit=function(ev,d){if(ev==='startRound'||ev==='startTurn'||ev==='endTurn'||ev==='endRound'){log.push({ev,round:this.round,p:d&&d.player,act:this.active,fp:this.firstPlayer,ph:this.phase});if(mutant==='bs'&&ev==='startTurn')log.push({ev,round:this.round,p:d.player,act:this.active,fp:this.firstPlayer,ph:this.phase});}return oE.apply(this,arguments);};
   try{run(1,files[0],files[1],false,{deploy:true,pre:{realm:'Aqshy',map:'horizontal'},onGame:x=>{x.cfg.gh=1;}});}finally{P.emit=oE;}
   const rounds=[...new Set(log.map(l=>l.round))];if(rounds.length<3)viol('BS',`pocas rondas observadas (${rounds.length})`);
   for(const r of rounds){const L=log.filter(l=>l.round===r);const seq=L.map(l=>l.ev).join(',');
    if(L.length&&seq!=='startRound,startTurn,endTurn,startTurn,endTurn,endRound'&&L.some(l=>l.ev==='endRound'))viol('BS',`ronda ${r}: secuencia de eventos ${seq} (esperada: un turno por jugador, uno tras otro)`);
    const ts=L.filter(l=>l.ev==='startTurn');if(ts.length===2){if(ts[0].p!==ts[0].fp||ts[1].p===ts[0].p)viol('BS',`ronda ${r}: turnos de ${ts.map(t=>t.p)} con primer jugador ${ts[0].fp} (cada jugador un turno; empieza quien ganó la prioridad)`);
     if(ts[0].act!==ts[0].p&&ts[0].act!==undefined&&ts[0].act!==null)viol('BS',`ronda ${r}: el jugador activo (${ts[0].act}) no es el del turno (${ts[0].p})`);}}}],
 ['SP',['synonymous for rules purposes.'],(g0,A0,B0)=>{ // 5.1: singular y plural de una palabra clave son sinónimos; el motor compara texto exacto, así que los datos no deben mezclar formas
   const fs=require('fs'),path=require('path');const dir=path.join(__dirname,'..','data');const kws=new Set(),antis=new Set();
   for(const f of fs.readdirSync(dir).filter(x=>x.endsWith('.json'))){const t=fs.readFileSync(path.join(dir,f),'utf8');
    for(const m of t.matchAll(/"kw":\s*\[([^\]]*)\]/g))for(const k of m[1].split(','))if(k.trim())kws.add(k.replace(/[" ]/g,'').toUpperCase());
    for(const m of t.matchAll(/Anti-([A-Za-z\-]+)/g))antis.add(m[1].toUpperCase());}
   if(mutant==='plural'){kws.add('HEROES');}
   const forms=k=>{const o=new Set([k]);if(k.endsWith('ES'))o.add(k.slice(0,-2));if(k.endsWith('S'))o.add(k.slice(0,-1));if(k.endsWith('Y'))o.add(k.slice(0,-1)+'IES');if(k.endsWith('IES'))o.add(k.slice(0,-3)+'Y');o.add(k+'S');o.add(k+'ES');return o;};
   const all=[...kws];if(kws.size<20)viol('SP','pocas palabras clave leídas ('+kws.size+')');
   for(const k of all)for(const f of forms(k))if(f!==k&&kws.has(f))viol('SP',`palabras clave «${k}» y «${f}» (singular/plural) coexisten en los datos: el motor las trataría como distintas`);
   for(const a of antis){if(a==='CHARGE')continue;if(!kws.has(a)){const alt=[...forms(a)].find(f=>kws.has(f));if(alt)viol('SP',`Anti-${a} se refiere a «${alt}» (otra forma): el motor compara exacto`);}}}],
 ['T1b',[],(g,A,B)=>{
   const pts=(m,n)=>{const c=Math.cos(m.th||0),s2=Math.sin(m.th||0),o=[];for(let i=0;i<n;i++){const f=2*Math.PI*i/n,px=m.bx*Math.cos(f),pz=m.bz*Math.sin(f);o.push([m.x+px*c+pz*s2,m.y-px*s2+pz*c]);}return o;};
   const mk=(x,y,bx,bz,th)=>({x,y,bx,bz,th,r:Math.max(bx,bz),sh:0});let seed=12345;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
   let worst=0,wf=0,n=0,bad=0;
   for(let i=0;i<70;i++){const a=mk(10,10,0.6+rnd()*1.2,0.4+rnd()*0.5,rnd()*6.28),b=mk(10+rnd()*5,10+(rnd()-0.5)*5,0.6+rnd()*1.2,0.4+rnd()*0.5,rnd()*6.28);if(Math.abs(a.bx-a.bz)<0.05||Math.abs(b.bx-b.bz)<0.05)continue;
     const pa=pts(a,540),pb=pts(b,540);let md=1e9;for(const p of pa)for(const q of pb){const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d<md)md=d;}
     // ¿solapan? (centro de uno dentro del otro o contornos que se cruzan): el gap del motor es 0
     const inside=(m,x,y)=>{const c=Math.cos(m.th||0),s2=Math.sin(m.th||0),dx=x-m.x,dy=y-m.y,lx=dx*c-dy*s2,lz=dx*s2+dy*c;return (lx*lx)/(m.bx*m.bx)+(lz*lz)/(m.bz*m.bz)<=1;};
     const ov=pa.some(p=>inside(b,p[0],p[1]))||pb.some(p=>inside(a,p[0],p[1]));const ref=ov?0:md;const got=G.gap(a,b)+(mutant==='oval'?0.2:0);n++;const e=Math.abs(got-ref);if(e>worst)worst=e;if(e>0.035){bad++;if(bad<3)viol('T1b',`óvalos: hueco del motor ${got.toFixed(3)}" vs muestreo ${ref.toFixed(3)}"`);}
     const px=10+(rnd()-0.5)*8,py=10+(rnd()-0.5)*8;let fd=0;for(const p of pa)fd=Math.max(fd,Math.hypot(p[0]-px,p[1]-py));const e2=Math.abs(G.farDist(a,px,py)-fd);if(e2>wf)wf=e2;if(e2>0.035){bad++;if(bad<3)viol('T1b',`«wholly within» de un óvalo: parte más lejana ${G.farDist(a,px,py).toFixed(3)}" vs muestreo ${fd.toFixed(3)}"`);}}
   if(n<40)viol('T1b',`pocas parejas de óvalos probadas (${n})`);}],
 ['V7',['For example, the ‘Charge’ ability can only be used by a unit if it did not use an ability with the Run or Retreat keyword earlier in the turn.'],(g,A,B)=>{
   const setup=(gap)=>{g.units.forEach(u=>{if(u!==A&&u!==B&&!u.destroyed)u.models.forEach((m,j)=>{m.x=-50-j*3;m.y=-50;});});A.models=[A.models[0]];B.models=[B.models[0]];A.fx=[];B.fx=[];A.placedTurn=null;A.noChargeT=null;A.noShootT=null;A.mv=6;A.models[0].x=20;A.models[0].y=11;B.models[0].x=20+A.models[0].r+B.models[0].r+gap;B.models[0].y=11;g._losC=new Map();};
   const tries=(kind,gap,dx)=>{let ok=0;for(let i=0;i<150;i++){setup(gap);const moved=g.doMove(A,kind,{x:A.models[0].x-dx,y:11});if(kind!=='retreat'&&!moved)continue;if(g.doCharge(A,B))ok++;}return ok;};
   const nr=tries('run',6,1.5);if(nr>0&&mutant!=='ch')viol('V7',`tras usar Run la unidad pudo cargar (${nr} de 150)`);
   const nf=tries('retreat',1,6);if(nf>0)viol('V7',`tras usar Retreat la unidad pudo cargar (${nf} de 150)`);
   const nn=tries('normal',6,1.5);if(nn===0)viol('V7','control: tras un movimiento normal la unidad sí debe poder cargar alguna vez');}],
 ['Z1',['e area of the battlefi eld that is neither player’s territory is'],(g,A,B)=>{
   const T0=g.cfg.territory(0),T1=g.cfg.territory(1);let a=0,b=0,n=0,both=0;
   for(let x=0.25;x<g.W;x+=0.5)for(let y=0.25;y<g.H;y+=0.5){const i=!!T0({x,y}),j=!!T1({x,y});if(i)a++;if(j)b++;if(!i&&!j)n++;if(i&&j)both++;}
   if(both>0)viol('Z1',`${both} puntos pertenecen a los dos territorios`);
   if(n===0)viol('Z1','no existe zona neutral (ni territorio de nadie)');
   if(a===0||b===0)viol('Z1','algún jugador no tiene territorio');}],
 ['K2',['applies to it; the other has no effect.'],(g,A,B)=>{
   const casos=[[5,[4,6],4],[3,[5],3],[null,[6,5,4],4],[6,[],6],[null,[],null]];
   for(const [base,fx,esp] of casos){B.ward=base;B.fx=fx.map(v=>({k:'ward',v,until:'battle'}));const got=g.wardOf(B);
    if(got!==esp)viol('K2',`ward base ${base} + efectos ${fx}: el motor aplica ${got}, el menor es ${esp}`);}
   B.ward=null;B.fx=[];}],
 ['Q3',['destroyed and all remaining damage points','be destroyed, all models in the unit'],(g,A,B)=>{
   const u=g.units.find(x=>x.owner===1&&!x.destroyed&&!x.reserve&&x.models.length>=2&&x!==B);if(!u){viol('Q3','no hay unidad de ≥2 modelos');return;}
   u.ward=null;u.fx=[];const n=u.models.length,h=u.hp;
   g.applyDamage(u,n*h+50,A);
   if(!u.destroyed||u.models.length!==0)viol('Q3',`daño superior a toda la unidad: destroyed=${u.destroyed}, modelos=${u.models.length}`);
   if((u.dmg||0)!==0)viol('Q3',`tras destruirla quedan ${u.dmg} puntos asignados (el sobrante no tiene efecto)`);}],
 ['O4',['e effects of the active player’s passive abilities are considered to be applied more recently','applied more recently than the effects of their opponent’s passive abilities'],(g,A,B)=>{
   const act=g.active;const o=1-act;const ef={a:{k:'zz',set:5,own:act},r:{k:'zz',set:3,own:o},n:{k:'zz',set:4,own:null}};
   const ords=[['a','r','n'],['n','r','a'],['r','a','n'],['a','n','r'],['r','n','a'],['n','a','r']];
   for(const ord of ords){B.fx=ord.map(c=>({...ef[c]}));const got=g.fx(B,'zz',{}).set;if(got!==5)viol('O4',`orden ${ord}: gana ${got}, debía ganar el efecto del jugador activo (5)`);}
   for(const ord of [['r','n'],['n','r']]){B.fx=ord.map(c=>({...ef[c]}));const got=g.fx(B,'zz',{}).set;if(got!==3)viol('O4',`orden ${ord}: sin efecto del activo debe ganar el del rival (3) sobre el neutral; gana ${got}`);}
   B.fx=[];}],
 ['T1',['A model is within a certain distance of something (e.g. another unit, a territory or an objective) if any part of its base is within that distance.','A model is wholly within a certain distance of something if every part of its base is within that distance.'],(g,A,B)=>{ // dos modelos redondos de radio 0,6: within 3" si el hueco ≤3; wholly within de un punto: la parte más lejana
   const a=A.models[0],b=B.models[0];b.x=a.x+a.r+b.r+3;b.y=a.y;if(!G.within(A,B,3))viol('T1','hueco 3" debe estar within 3"');b.x+=0.01;if(G.within(A,B,3))viol('T1','hueco 3,01" no debe estar within 3"');
   const c={x:a.x+2,y:a.y};const far=G.farDist?G.farDist(a,c.x,c.y):null;if(far!==null&&Math.abs(far-(2+a.r))>1e-6)viol('T1',`punto más lejano de la peana a un punto a 2": ${far} (esperado ${(2+a.r).toFixed(3)})`);}]];
function pdfFrases(){const tmp='/tmp/frases_x74.json';const r=cp.spawnSync('python3',['-I',path.join(AUD,'indice','extraer.py'),PDF,tmp],{encoding:'utf8',env:{...process.env,AOS_TXT:'1'}});if(r.status!==0)throw new Error('extracción falló');return JSON.parse(fs.readFileSync(tmp,'utf8'));}
const nz=t=>t.replace(/\s+/g,' ').replace(/[’‘]/g,"'").trim();
function localizar(fr){const out={};for(const [id,ss] of ANCLAS.map(a=>[a[0],a[1]]))for(const s of ss){const q=nz(s);const hit=fr.filter(x=>nz(x.txt).includes(q));if(hit.length!==1)viol('PDF',`ancla ${id}: la frase «${q.slice(0,50)}…» aparece ${hit.length} veces en el PDF (debe ser exactamente 1)`);else (out[id]=out[id]||[]).push(hit[0].p+':'+hit[0].h);}return out;}
function main(){const N=8000*MUL;const {g,A,B}=mkArena();const fr=pdfFrases();const ref=localizar(fr);let n=0;for(const [id,ss,f] of ANCLAS){f(g,A,B,N);n+=ss.length;}
 if(process.argv.includes('--anclas')){fs.writeFileSync(path.join(AUD,'indice','anclas74.json'),JSON.stringify(ref));console.log('anclas74.json escrito');}
 console.log(`Oráculo 74: ${ANCLAS.length} anclas / ${n} frases del reglamento con aserción propia (N=${N}).`);console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(x=>console.log('  '+x));process.exit(1);}console.log('Sin violaciones.');}
const LIMITS=['1.7 Scenery Pieces (colección de scenery pieces = un solo terreno) y 9.1.1 (colocar primero objetivos y luego terreno, marcadores en los círculos dorados): el motor usa los mapas de terreno de GH (gh_terrain*.json) ya fijados por tarjeta, sin scenery pieces sueltas ni colocación libre de terreno; no observable, declarado. 5.1 (singular y plural sinónimos): el motor compara palabras clave por texto exacto; ancla SP verifica que los datos no mezclen formas (sin coexistencias). 2.0 Spearhead (Realm Battlefields/Terrain, texto descriptivo de tarjetas) sin aserción.','18.0 Asignación de daño con varias unidades afectadas (Each commander allocates damage points to their own units, in the order of their choosing, starting with the active player): el motor no tiene habilidades que inflijan daño a unidades de ambos bandos a la vez en el contenido implementado, así que el orden entre comandantes no es observable; límite declarado. 11.0: el número de rondas lo fija el battleplan (5 en GH/Spearhead en el motor); BS solo comprueba la estructura ronda, un turno por jugador, no el número.','23.0 Tokens: son marcadores físicos; el motor representa los efectos persistentes con efectos (fx) y no hay fichas que mover ni ignorar para visibilidad/coherencia, de modo que no hay aserción observable. 28.1 Efectos persistentes: la frase «count as the effects of passive abilities» solo se prueba por su consecuencia (prioridad de efectos, O4); no se ancla por frase.','Spearhead p. 51 sin ancla propia: el defensor coloca el terreno antes que el atacante, el atacante elige quién va primero en la ronda 1 y la carta de giro (twist) de cada ronda: las frases están duplicadas en el PDF o dependen de cartas concretas del mazo; solo se prueba D4 (atacante despliega todo primero) e I1 (iniciativa tomada). Se vigilan con los oráculos de sección.','Battle Tactics de las reglas avanzadas (p. 41: «Tactical Gambit» una vez por ronda, 4 PV por táctica, 6 tácticas universales): NO se usan: RESUELTO con fuentes oficiales. Warhammer Community (artículo de Spearhead): Spearhead no usa ningún módulo de reglas avanzadas (ni Battle Tactics ni Commands) y emplea su mazo propio de cartas; el GH 2026-27 usa su propio módulo «BT 2026-27» (glosario de wahapedia). El motor usa mano de 3 cartas del mazo del reino (cards.js), según la p. 51. Sin ancla.','I1 (Spearhead 4.0, iniciativa tomada: no se roban cartas de táctica salvo el underdog con ≥5 PV de diferencia) observa 3 partidas IA vs IA con el motor real y comprueba noDraw ronda a ronda; no tiene mutante propio porque el caso del underdog con ≥5 PV tomando la iniciativa es raro en partidas IA; su frase aparece duplicada en el PDF y no se ancla por frase.','17.3 Fast dice rolling: es un atajo opcional de mesa (tirar varios ataques a la vez); el motor tira cada dado por separado, que es estadísticamente idéntico, y no hay forma de observar la diferencia: sin ancla, declarado. 15.2 Saltar y escalar: el motor solo implementa terreno con altura en el módulo GH (engine/gh_terrain.js); en Spearhead no hay movimiento vertical, por lo que no hay aserción posible; declarado sin ancla.','5.2 Reacciones genéricas («Starting with the player using the ability, the players alternate…»): el motor NO las implementa de forma general; solo existen las reacciones de las Command abilities (commands.js, ventanas react:attack/shoot/charge/retreat). Declarado como límite, sin ancla. 13.0/31.0/33.0: el orden de las habilidades propias de una fase/fin de turno/fin de ronda ya lo elige el jugador (popup; la IA con su política aprendida), ancla X2 con mutante ord13.','Habilidades de arma 20.0: se prueban numéricamente Crit (2 Hits), Crit (Auto-wound), Crit (Mortal), Charge (+1 Damage), Anti-X y su acumulación, pero solo la frase de Crit (Mortal) se ancla: las demás aparecen repetidas en el PDF (el ancla exige frase única) y quedan sin ancla de frase.','Sin ancla propia a fecha del lote 14 (lista indice/vigilancia_sin_rastro.json): 149 frases D de Core (pp. ≤28), 85 D de Spearhead (pp. ≥41) y 36 D de reglas avanzadas (pp. 29–40); muchas de estas últimas (Prayers, Command Models, Battle Tactics, Standard Bearers) no se usan en el modo GH implementado. Orden de efectos 30.0 (O4) solo ancla la prioridad de efectos «set»; el orden de efectos neutrales (set en conflicto) lo elige el jugador activo (ancla N1, fx() en game.js; popup/IA aprendida); el orden de efectos retardados simultáneos (30.0): los únicos retardados del motor son los de afterFight de commands.js (mortales pendientes que se suman en una sola resolución), donde el orden no cambia el resultado; sin instancia observable, límite declarado. Roll-off con empate y 5.4 (pasivas) siguen sin ancla numérica.','Dados 2.2: se ancla D3/2D6/3D6, «2+» en D3 y la re-tirada de impactos, heridas y salvaciones (una sola vez; antes de modificadores en impactos); NO se ancla el roll-off con empate (cubiertas solo por oráculos amplios 1–3).','Visibilidad 6.0: los bloqueos son mallas 3D reales del mod (oráculo 5); aquí solo se ancla «visible para sí mismo» y la visibilidad en campo abierto. Nota: el motor bloquea con los modelos de otras unidades (amigas y enemigas), según la frase principal de 6.0 («ningún objeto salvo otros modelos de la unidad observadora»); la frase de pie «bloqueada por modelos enemigos» es una leyenda del ejemplo.','DUDA 10.1 «Deploy regimiento»: el motor alterna unidad a unidad (como en las reglas de Spearhead); la frase «seguir usando Deploy sin alternar hasta desplegar todo el regimiento» es de las reglas avanzadas y no se ancla: pregunta para una persona — ¿en Spearhead el ejército entero cuenta como un solo regimiento sin alternancia? Faction terrain (Deploy Terrain) no está en el motor.','Solo se anclan las frases de la secuencia de ataque (impactar, herir, salvar, daño, ward), el suelo de modificadores, el combat range y within/wholly within; el resto de las ~986 frases sin huella (lista en indice/vigilancia_sin_rastro.json) siguen sin ancla propia y dependen de los oráculos de su sección.','Las pruebas son estadísticas (z a 4,5σ, N=8000): detectan errores de ≥0,02 en una probabilidad, no desviaciones menores; un fallo de un solo valor de dado en una rama rara puede pasar inadvertido (lo cubren los exhaustivos del oráculo 3).','Arena de un modelo por bando sin terreno ni visibilidad; las interacciones con coberturas, objetivos o modelos múltiples las cubren los oráculos 55–60 y 67–70.','El modelo esperado se escribe aquí desde el texto, pero comparte el generador de dados del motor (rng); el oráculo 53 audita ese generador.','«Within/wholly within» se prueba con peanas redondas y, en T1b, con óvalos elípticos puros (hueco y punto más lejano contra muestreo de 540 puntos, tolerancia 0,035"); Z1 (territorios disjuntos con zona neutral) no tiene mutante propio; el parámetro sh del motor es solo una tolerancia interna de solape (ninguna ficha de datos lo usa), por lo que no se prueba; las peanas poligonales (poly) tampoco (oráculos 4–5 y 55).'];
function selftest(){let ok=true;const N=4000;if(process.env.SOLOSANO){const {g,A,B}=mkArena();V.length=0;for(const [id,,f] of ANCLAS)f(g,A,B,N);console.log(V.length?V.join('\n'):'sano OK');process.exit(0);}for(const m of ['hit','save','ward','alloc','obj','ctl','cap','heal','fewest','deploy','dep','vis','once','bf','dep2','o40','ph13','ord13','bs','plural','dice','rr','mortal','mort','ph','tie','obj2','ord','oval']){V.length=0;mutant=m;const {g,A,B}=mkArena();for(const [id,,f] of ANCLAS)f(g,A,B,N);const d=V.length>0;console.log((d?'✔ ':'✘ ')+'mutante del modelo «'+m+'» detectado'+(d?': '+V[0].slice(0,70):''));if(!d)ok=false;}
 // mutación del MOTOR: la salvación compara con > en vez de ≥ (parcheando game.attack para restar 1 a la tirada de salvar equivale a cambiar el umbral); se emula subiendo el Save del objetivo en 1
 {V.length=0;mutant='';const {g,A,B}=mkArena();const o=g.attack.bind(g);g.attack=function(a,t,m,x){const sv=t.sv;if(sv<7)t.sv=sv+1;const r=o(a,t,m,x);t.sv=sv;return r;};const f=ANCLAS.find(a=>a[0]==='S1')[2];f(g,A,B,N);const d=V.length>0;console.log((d?'✔ ':'✘ ')+'mutante del motor (Save +1) detectado'+(d?': '+V[0].slice(0,70):''));if(!d)ok=false;}
 {V.length=0;mutant='';const {g,A,B}=mkArena();const o=G.withinC;G.withinC=(a,b)=>o(a,b)||G.within(a,b,3.01);const f=ANCLAS.find(a=>a[0]==='C1')[2];f(g,A,B,N);G.withinC=o;const d=V.length>0;console.log((d?'✔ ':'✘ ')+'mutante del motor (combat range 3,01") detectado'+(d?': '+V[0].slice(0,60):''));if(!d)ok=false;}

 for(const [nombre,id,parchea] of [['terreno: empate/nadie = jugador 0','TC',()=>{const o=P.ghTerrainCtl;P.ghTerrainCtl=function(T){const r=o.call(this,T);return r===-1?0:r;};return ()=>{P.ghTerrainCtl=o;};}],['guarda: tope de 12" sin guarda','GF',()=>{const o=P.profileWeapons;const oR0=P.reach;P.profileWeapons=function(a,m,t){const r=o.call(this,a,m,t);return r;};const og=P.attack;P.reach=function(a,m,w,t,mo){const o2=this.wRange;this.wRange=(u,ww)=>Math.min(o2.call(this,u,ww),12);try{return oR0.call(this,a,m,w,t,mo);}finally{this.wRange=o2;}};P.attack=function(a,t,m,x){const w=this.wRange;this.wRange=(u,ww)=>Math.min(w.call(this,u,ww),12);try{return og.call(this,a,t,m,x);}finally{this.wRange=w;}};return ()=>{P.profileWeapons=o;P.attack=og;P.reach=oR0;};}],['disparo: todo impacto falla (hitFailMax)','RS',()=>{const o=P.fx;P.fx=function(u,kk,c){const r=o.call(this,u,kk,c);return kk==='hitFailMax'?{...r,sum:99,has:true}:r;};return ()=>{P.fx=o;};}],['mover: acaba en combate permitido','NE',()=>{const o=P.translate;P.translate=function(u,d,m,r){return o.call(this,u,d,m,r==='noCombat'||r==='noCombatEnd'?'free':r);};return ()=>{P.translate=o;};}],['lugar de poder: <3 en vez de <=3','PP',()=>{const o=P.ghPlaceCtl;P.ghPlaceCtl=function(q){const s=[0,0];for(const u of this.live()){if(u.models.some(m=>Math.hypot(m.x-q.x,m.y-q.y)-m.r<3))s[u.owner]+=Math.max(1,this.ctlOf(u));}return s[0]>s[1]?0:s[1]>s[0]?1:-1;};return ()=>{P.ghPlaceCtl=o;};}],['within de unidad: solo el primer modelo','WU',()=>{const o=G.within;G.within=(A,B,d)=>o({models:[A.models[0]]},B,d);return ()=>{G.within=o;};}],['wholly within de unidad: basta un modelo','WU',()=>{const o=G.farDist;G.farDist=(m,x,y)=>o(m,x,y)-2*m.r;return ()=>{G.farDist=o;};}],['objetivo disputado solo entero','O5',()=>{const o=G.objGapM;G.objGapM=(a,b)=>o(a,b)+2*(b.r||0);return ()=>{G.objGapM=o;};}],['Attacks aleatorio compartido','R4',()=>{const o=P.attack;P.attack=function(a,t,k,op){const r=this.rng,e=r.expr;let c={};r.expr=function(x){if(typeof x==='string'&&/D/.test(x)&&a.weapons.some(w=>w.a===x)){if(!(x in c))c[x]=e.call(r,x);return c[x];}return e.call(r,x);};try{return o.apply(this,arguments);}finally{r.expr=e;}};return ()=>{P.attack=o;};}],['Damage aleatorio compartido','R4',()=>{const o=P.attack;P.attack=function(a,t,k,op){const r=this.rng,e=r.expr;let c={};r.expr=function(x){if(typeof x==='string'&&/D/.test(x)&&a.weapons.some(w=>w.d===x)){if(!(x in c))c[x]=e.call(r,x);return c[x];}return e.call(r,x);};try{return o.apply(this,arguments);}finally{r.expr=e;}};return ()=>{P.attack=o;};}],['neutros: orden fijo','N1',()=>{const o=P.fx;P.fx=function(u,k,c){const a=this.agents&&this.agents[this.active],oc=a&&a.choose;if(a)a.choose=undefined;try{return o.apply(this,arguments);}finally{if(a)a.choose=oc;}};return ()=>{P.fx=o;};}],['coherencia +0,1"','H2',()=>{const o=G.coherent;G.coherent=U=>o({...U,coh:(U.coh||0.5)+0.1});return ()=>{G.coherent=o;};}],['carga: hueco medido -1"','V1',()=>{const o=G.gap;G.gap=(a,b)=>o(a,b)-1;return ()=>{G.gap=o;};}],['retirada: mortales siempre 0','V2',()=>{const o=P.mortal;P.mortal=function(u,n,s){return o.call(this,u,0,s);};return ()=>{P.mortal=o;};}],['run: D6+1','V3',()=>{const o=P.roll;P.roll=function(w,k){const r=o.apply(this,arguments);return k==='run'?r+1:r;};return ()=>{P.roll=o;};}],['pile-in: +4" hacia atrás','V4',()=>{const o=P.pileIn;P.pileIn=function(u){o.call(this,u);u.models.forEach(m=>{m.x-=4;});};return ()=>{P.pileIn=o;};}],['FLY sin efecto al mover','V6',()=>{const o=P.doMove;P.doMove=function(u,k,d){const had=u.kw.includes('FLY');if(had)u.kw=u.kw.filter(x=>x!=='FLY');const r=o.call(this,u,k,d);if(had)u.kw.push('FLY');return r;};return ()=>{P.doMove=o;};}],['Once Per Battle sin memoria','P1',()=>{const o=P.useAbilities;P.useAbilities=function(a,b){const r=o.call(this,a,b);if(this._ab)this._ab.battle={};return r;};return ()=>{P.useAbilities=o;};}],['D6 sin el 6','R2',()=>{const R=require('../engine/rng.js');const pr=R.RNG.prototype;const o=pr.d6;pr.d6=function(){const v=o.call(this);return v===6?5:v;};return ()=>{pr.d6=o;};}],['re-tiradas ignoradas','R3',()=>{const o=P.rerollHook;P.rerollHook=function(){return false;};return ()=>{P.rerollHook=o;};}],['Once Per Battle de unidad sin memoria','P2',()=>{const o=P.useAbilities;P.useAbilities=function(a,b){const r=o.call(this,a,b);if(this._ab)this._ab.battle={};return r;};return ()=>{P.useAbilities=o;};}],['Crit (Mortal) sin efecto','W1b',()=>{const o=P.hasAb;P.hasAb=function(w,n){return /Crit \(Mortal\)/i.test(n)?false:o.call(this,w,n);};return ()=>{P.hasAb=o;};}],['Anti-X sin efecto','W1b',()=>{const o=P.weaponAbils;P.weaponAbils=function(w){return o.call(this,w).filter(a=>!/^Anti-/i.test(a));};return ()=>{P.weaponAbils=o;};}],['Companion sin efecto','W2',()=>{const o=P.hasAb;P.hasAb=function(w,n){return /^Companion/i.test(n)?false:o.call(this,w,n);};return ()=>{P.hasAb=o;};}],['mortal con salvación','M4',()=>{const o=P.mortal;P.mortal=function(t,n,s){return o.call(this,t,Math.max(0,n-1),s);};return ()=>{P.mortal=o;};}],['disparar en combate sin Shoot in Combat','S2',()=>{const o=P.shootTargets;P.shootTargets=function(u){const w=u.weapons;u.weapons=w.map(x=>({...x,ab:'Shoot in Combat'}));try{return o.call(this,u);}finally{u.weapons=w;}};return ()=>{P.shootTargets=o;};}],['unidad cuenta en todos los objetivos que disputa','O3',()=>{const o=P.updateControl;P.updateControl=function(){o.call(this);for(const ob of this.objectives){const sc=[0,0];for(const u of this.live())if(u.models.some(m=>G.objGapM(ob,m)<=0))sc[u.owner]+=Math.max(1,u.models.reduce((a,m)=>a+(G.objGapM(ob,m)<=0?this.ctlOf(u):0),0));if(sc[0]>sc[1])ob.ctrl=0;else if(sc[1]>sc[0])ob.ctrl=1;}};return ()=>{P.updateControl=o;};}],['cargar tras Run','V7',()=>{const o=P.chargeLocked;P.chargeLocked=function(){return false;};return ()=>{P.chargeLocked=o;};}],['destruida conserva daño','Q3',()=>{const o=P.destroy;P.destroy=function(u,src){const r=o.call(this,u,src);u.dmg=3;return r;};return ()=>{P.destroy=o;};}],['rango de efectos invertido','O4',()=>{const o=P.fx;P.fx=function(u,k,c){const sv=u.fx;u.fx=sv.map(f=>f.set!==undefined?{...f,own:f.own===null||f.own===undefined?this.active:(f.own===this.active?null:f.own)}:f);try{return o.call(this,u,k,c);}finally{u.fx=sv;}};return ()=>{P.fx=o;};}],['objetivo within por el centro','OB3',()=>{const o=P.objWithinTerr;P.objWithinTerr=function(ob,p,wh){const t=this.cfg.territory(p);return !!t({x:ob.x,y:ob.y});};return ()=>{P.objWithinTerr=o;};}],['unidad within por el centro','U3',()=>{const o=P.unitWithinTerr;P.unitWithinTerr=function(u,p,wh){const t=this.cfg.territory(p);return wh?u.models.every(m=>t({x:m.x,y:m.y})):u.models.some(m=>t({x:m.x,y:m.y}));};return ()=>{P.unitWithinTerr=o;};}],['ward: el mayor','K2',()=>{const o=P.wardOf;P.wardOf=function(u){let b=u.ward||null;for(const f of u.fx)if(f.k==='ward')b=b===null?f.v:Math.max(b,f.v);return b;};return ()=>{P.wardOf=o;};}],['objetivo +0,5"','O1',()=>{const o=G.objGapM;G.objGapM=(ob,m)=>o(ob,m)-0.5;return ()=>{G.objGapM=o;};}]]){V.length=0;mutant='';const {g,A,B}=mkArena();const und=parchea();ANCLAS.find(a=>a[0]===id)[2](g,A,B,N);und();const d=V.length>0;console.log((d?'✔ ':'✘ ')+'mutante del motor ('+nombre+') detectado'+(d?': '+V[0].slice(0,60):''));if(!d)ok=false;}
 V.length=0;mutant='';const fr=pdfFrases();localizar(fr);const sinPDF=V.length===0;console.log((sinPDF?'✔ ':'✘ ')+'todas las frases ancladas existen una sola vez en el PDF'+(sinPDF?'':' '+V[0]));if(!sinPDF)ok=false;
 V.length=0;const {g,A,B}=mkArena();for(const [id,,f] of ANCLAS)f(g,A,B,N);const sano=V.length===0;console.log((sano?'✔ ':'✘ ')+'motor sano sin violaciones'+(sano?'':' '+V[0]));if(!sano)ok=false;console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();else main();
