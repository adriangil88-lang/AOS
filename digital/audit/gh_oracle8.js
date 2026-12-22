'use strict';
// ORÁCULO 8 de GH 2026-27 — PREPARACIÓN DE LA BATALLA: terreno, objetivos, despliegue, atacante/defensor y Season Rules iniciales.
// Independiente del motor: recalcula desde el TEXTO (Core 10.0/10.1, Matched Play Battlepack GH 2026-27, battleplans_GH2026-27.md) y desde gh_maps.json (cuadrícula del libro).
//  - Core 10.0 paso 2: los jugadores se ALTERNAN usando Deploy abilities empezando por quien empieza el despliegue (atacante, "The attacker begins deployment"); cuando uno no tiene más, el otro sigue.
//  - Core 10.1 DEPLOY UNIT: «Set up the target unit wholly within friendly territory and more than 9" from enemy territory».
//  - GH terreno: cada elemento a >3" del borde y >6" de los demás; plan 7: cada no-FACTION a ≤12" de otro no-FACTION.
//  - Raising the Heat: atacante fury 1, defensor fury 2.
// Uso: node audit/gh_oracle8.js [semillas=3]
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const {run,files}=require('../engine/sim_test.js');const {Game}=require('../engine/game.js');const MAPS=require('../engine/gh_maps.json').plans;const P=Game.prototype;
const S=+process.argv[2]||3;
const LIMITS=[
 'El terreno GH sale del mod (cajas envolventes alineadas a ejes de piezas giradas): la comprobación >3" del borde / >6" entre elementos usa esas cajas y NO el polígono real girado; una violación marginal se informa como AVISO de datos del mod, no como fallo del motor.',
 'No se verifica la orientación del terreno (fx/fy/r180) respecto a las fotos de cada plan: el oráculo no tiene una segunda fuente independiente de esa orientación.',
 'Peanas ovaladas/rectangulares (u.shape): no se comprueba territorio ni 9" porque el oráculo solo mide círculos; se excluyen (como en los oráculos 2-6).',
 'Despliegue: el motor elige huecos con búsqueda; no se verifica que la formación sea la que elegiría un humano ni la coherencia de 2 vecinos (ver oráculo 2). Sí se verifica territorio, >9" del territorio enemigo, no solape y orden alternado.',
 'Unidades que no se despliegan por rasgos (On the Mawpath, Squigalanche…): el motor las coloca al final y el manual las retira; el oráculo las excluye de la comprobación de >9" pero no de la alternancia.',
 'Deploy Terrain / Deploy Regiment / Deploy faction terrain: no existen en Spearhead (ejércitos fijos sin regimientos ni terreno de facción en el motor); no se verifican.',
 'Quién empieza el despliegue lo da el battlepack (atacante); la elección atacante/defensor (tirada, plan por tabla) no se modela en el oráculo: se prueba con ambos valores de cfg.attacker.'];
const V=[],CHK={},W=[];const hit=id=>{CHK[id]=(CHK[id]||0)+1;};const viol=(id,m,c)=>V.push(id+': '+m+(c?' ['+c+']':''));
const gapBox=(a,b)=>Math.hypot(Math.max(a.x0-b.x1,0,b.x0-a.x1),Math.max(a.y0-b.y1,0,b.y0-a.y1));
const terrCh=(M,x,y)=>M.territory[Math.max(0,Math.min(3,Math.floor(y/11)))][Math.max(0,Math.min(3,Math.floor(x/15)))];
// distancia de un punto al territorio de letra L (unión de celdas)
const distTerr=(M,L,x,y)=>{let b=1e9;for(let cx=0;cx<4;cx++)for(let cy=0;cy<4;cy++){if(M.territory[cy][cx]!==L)continue;const dx=Math.max(cx*15-x,0,x-(cx+1)*15),dy=Math.max(cy*11-y,0,y-(cy+1)*11);b=Math.min(b,Math.hypot(dx,dy));}return b;};
const inTerr=(M,L,x,y)=>terrCh(M,x,y)===L; // centro en celda; "wholly" se comprueba con el borde: se exige distancia al borde de las otras letras ≥ r
const whollyIn=(M,L,m)=>{ // base redonda wholly: ningún punto a distancia ≤ r de una celda de otra letra
 for(let cx=0;cx<4;cx++)for(let cy=0;cy<4;cy++){if(M.territory[cy][cx]===L)continue;const dx=Math.max(cx*15-m.x,0,m.x-(cx+1)*15),dy=Math.max(cy*11-m.y,0,m.y-(cy+1)*11);if(Math.hypot(dx,dy)<m.r-1e-6)return false;}
 return m.x-m.r>=-1e-6&&m.x+m.r<=60+1e-6&&m.y-m.r>=-1e-6&&m.y+m.r<=44+1e-6;};
const NOSETUP=/^(Tzaangor Enlightened|Squig Hoppers|Pusgoyle Blightlord|Plaguebearers|Bladegheist Revenants|Dreadscythe Harridans|Ironguts|Ironblaster|Mournfang Pack|Ogor Gluttons|Brutes|Morghast Archai|Mortek Guard|Chaos Knights|Hunters of Huanchi|Spawn of Chotec|Vargheists|Yndrasta.*|Annihilators)$/;
let games=0,relaxed=0;
// ---- TERRENO Y OBJETIVOS por plan (datos del juego, no dependen de la semilla) ----
for(let plan=1;plan<=12;plan++){
 let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return {};};
 try{run(1,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=plan;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}
 const ctx='plan '+plan;const M=MAPS[plan];
 // objetivos = cuadrícula del libro
 hit('OBJ');const ob=g.objectives.filter(x=>!x.temp).map(x=>`${x.type}@${x.x},${x.y}`).sort().join('|');const eo=M.objectives.map(x=>`${x.type}@${x.x},${x.y}`).sort().join('|');
 if(ob!==eo)viol('OBJ',`objetivos del motor ${ob} ≠ libro ${eo}`,ctx);
 for(const x of g.objectives){hit('OBJ-borde');if(x.x<=3||x.x>=57||x.y<=3||x.y>=41)W.push(`AVISO ${ctx}: objetivo ${x.type}@${x.x},${x.y} a ≤3" del borde (dato del libro)`);}
 // terreno
 const T=g.terrain.filter(t=>!t.pop&&!t.faction);
 for(const t of g.terrain){hit('TER-dentro');if(t.x0<-0.05||t.y0<-0.05||t.x1>60.05||t.y1>44.05)W.push(`AVISO ${ctx}: pieza ${t.kind} fuera del tablero (${t.x0.toFixed(1)},${t.y0.toFixed(1)})-(${t.x1.toFixed(1)},${t.y1.toFixed(1)})`);}
 for(const t of T){hit('TER-borde3');const e=Math.min(t.x0,t.y0,60-t.x1,44-t.y1);if(e<=3)W.push(`AVISO ${ctx}: ${t.kind} a ${e.toFixed(2)}" del borde (caja del mod)`);}
 for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){hit('TER-sep6');const d=gapBox(T[i],T[j]);if(d<=6)W.push(`AVISO ${ctx}: ${T[i].kind}/${T[j].kind} separados ${d.toFixed(2)}" (caja del mod)`);}
 if(plan===7){hit('P7-12');for(const t of T){if(!T.some(u=>u!==t&&gapBox(t,u)<=12+1e-9))viol('P7-12',`pieza ${t.kind} sin otro elemento a ≤12"`,ctx);}}
 // objetivos no dentro de terreno grande/obscuring? (solo informativo)
 hit('TER-n');if(T.length<2)viol('TER-n',`solo ${T.length} elementos de terreno`,ctx);
 // territorio: A y D deben tener igual nº de celdas
 hit('TERR-sim');const cnt=L=>M.territory.join('').split(L).length-1;if(cnt('A')!==cnt('D'))W.push(`AVISO ${ctx}: territorios del libro de distinto tamaño A=${cnt('A')} D=${cnt('D')} celdas (dato de la foto)`);
}
// ---- DESPLIEGUE por plan, semilla y atacante ----
for(let seed=1;seed<=S;seed++)for(let plan=1;plan<=12;plan++)for(const att of [0,1]){
 let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return {};};
 const ctx=`plan ${plan} semilla ${seed} atacante J${att+1}`;
 try{run(seed,files[0],files[1],false,{deploy:true,pre:{attacker:att,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=plan;x.cfg.W=60;x.cfg.H=44;x.cfg.attacker=att;x.cfg.defender=1-att;}});}catch(e){viol('CRASH',e.message,ctx);continue;}finally{P.runBattle=o;}
 games++;const M=MAPS[plan];const A=g.cfg.attacker;
 // atacante/defensor
 hit('ATT');if(A!==att)viol('ATT','cfg.attacker '+A,ctx);
 // alternancia
 const ord=g._depOrder||[];hit('ALT');
 if(!ord.length)viol('ALT','el motor no registró el orden de despliegue',ctx);else{
  if(ord[0][0]!==A)viol('ALT','no empezó el atacante',ctx);
  const n=[0,0];g.units.forEach(u=>n[u.owner]++);const cnt=[ord.filter(x=>x[0]===0).length,ord.filter(x=>x[0]===1).length];
  let k=0,done=[0,0],tot=cnt;let exp=A;
  for(const [p] of ord){ if(done[exp]>=tot[exp])exp=1-exp; if(p!==exp){viol('ALT',`paso ${k}: desplegó J${p+1}, tocaba J${exp+1} (cuentas ${tot})`,ctx);break;} done[p]++;exp=1-exp;k++;}
  const ids=new Set(ord.map(x=>x[1]));hit('ALT-unica');if(ids.size!==ord.length)viol('ALT','una unidad se despliega 2 veces',ctx);}
 // cada unidad del ejército desplegada una vez
 hit('TODAS');const pl=g.units.filter(u=>u.models&&u.models.length);if(ord.length&&ord.length!==pl.length)viol('TODAS',`desplegadas ${ord.length} y en mesa ${pl.length}`,ctx);
 // territorio, 9", solape
 const meta=g.cfg.attacker;const Lof=p=>p===A?'A':'D';
 for(const u of g.units){if(!u.models||!u.models.length||u.reserve||u.shape)continue;const L=Lof(u.owner),E=Lof(1-u.owner);
  for(const m of u.models){hit('DEPL-T');if(!whollyIn(M,L,m)){const late=NOSETUP.test(u.name);if(late)relaxed++;else viol('DEPL-T',`${u.name} J${u.owner+1} modelo (${m.x.toFixed(1)},${m.y.toFixed(1)}) no wholly en su territorio`,ctx);}
   if(!NOSETUP.test(u.name)){hit('DEPL-9');const d=distTerr(M,E,m.x,m.y)-m.r;if(d<=9-1e-6){relaxed++;viol('DEPL-9',`${u.name} J${u.owner+1} a ${d.toFixed(2)}" del territorio enemigo (>9" exigido)`,ctx);}}}}
 // solape
 const ms=[];for(const u of g.units)if(u.models&&u.models.length&&!u.reserve)for(const m of u.models)ms.push([u,m]);
 hit('SOLAPE');outer:for(let i=0;i<ms.length;i++)for(let j=i+1;j<ms.length;j++){if(ms[i][0]===ms[j][0]&&false)continue;if(ms[i][0].shape||ms[j][0].shape)continue;if(Math.hypot(ms[i][1].x-ms[j][1].x,ms[i][1].y-ms[j][1].y)<ms[i][1].r+ms[j][1].r-1e-3){viol('SOLAPE',`${ms[i][0].name} y ${ms[j][0].name} se solapan`,ctx);break outer;}}
 // Raising the Heat se aplica en ghStart (el stub no lo ejecuta): se prueba aparte abajo
}
// ---- Banda 6"-9": un agente que intenta desplegar siempre en la franja >6" y ≤9" del territorio enemigo; el motor debe rechazarla (Core 10.1: más de 9") ----
for(const plan of [1,4,9]){for(const att of [0,1]){
 let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return {};};const M=MAPS[plan];const ctx=`banda plan ${plan} atacante J${att+1}`;
 try{run(2,files[0],files[1],false,{deploy:true,pre:{attacker:att,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=plan;x.cfg.W=60;x.cfg.H=44;x.cfg.attacker=att;x.cfg.defender=1-att;
  for(const p of [0,1]){const ag=x.agents[p];const L=p===att?'A':'D',E=p===att?'D':'A';const pts=[];for(let xx=1;xx<60;xx+=1)for(let yy=1;yy<44;yy+=1){if(terrCh(M,xx,yy)!==L)continue;const d=distTerr(M,E,xx,yy);if(d>6.5&&d<8.5)pts.push({x:xx,y:yy});}
   ag.deployPoint=(gm,u,i)=>pts.length?pts[(i*7+u.id)%pts.length]:{x:30,y:22};}}});}finally{P.runBattle=o;}
 const A=g.cfg.attacker;let n=0;for(const u of g.units){if(!u.models||!u.models.length||u.shape||NOSETUP.test(u.name))continue;const E=u.owner===A?'D':'A';for(const m of u.models){n++;hit('BANDA-9');const d=distTerr(M,E,m.x,m.y)-m.r;if(d<=9-1e-6){viol('BANDA-9',`${u.name} J${u.owner+1} desplegada a ${d.toFixed(2)}" del territorio enemigo con un agente que lo pide`,ctx);break;}}}
}}
// ---- Raising the Heat: atacante fury 1, defensor fury 2 ----
for(const att of [0,1]){let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return {};};
 try{run(1,files[0],files[1],false,{deploy:true,pre:{attacker:att,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=1;x.cfg.W=60;x.cfg.H=44;x.cfg.attacker=att;x.cfg.defender=1-att;}});}finally{P.runBattle=o;}
 g.ghStart();hit('FURY0');const f=g.gh.fury;if(f[att]!==1||f[1-att]!==2)viol('FURY0',`fury inicial ${JSON.stringify(f)} con atacante J${att+1} (debe ser atacante 1, defensor 2)`);}
console.log(`Oráculo 8: ${games} despliegues GH (12 planes × ${S} semillas × 2 atacantes) y terreno/objetivos de los 12 planes.`);
console.log('Comprobaciones:',JSON.stringify(CHK));
if(W.length){console.log('AVISOS de datos del mod ('+W.length+'):');W.slice(0,30).forEach(w=>console.log(' '+w));}
console.log('Límites:');LIMITS.forEach(l=>console.log(' - '+l));
if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.slice(0,40).forEach(v=>console.log(' '+v));process.exitCode=1;}else console.log('Sin violaciones');
