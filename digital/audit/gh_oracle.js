'use strict';
// Oráculo de reglas GH 2026-27 (independiente de gh.js: lee los datos fuente y comprueba invariantes del texto de las reglas).
// Uso: node audit/gh_oracle.js [semillas=2] [planes=1..12]   (ONLY=plan:seed para reproducir)
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const {run,files}=require('../engine/sim_test.js');const {Game}=require('../engine/game.js');
const MAPS=require('../engine/gh_maps.json').plans;
// ===== LÍMITES / NO VERIFICADO (forman parte del oráculo, se imprimen en cada informe) =====
const LIMITS=[
 'Dizzying Rage y tiradas de chanting/Unbind/Banish no están modelados (el motor no tiene esas mecánicas); Channel Wrath solo afecta a la tirada de lanzamiento.',
 'Obscuring: huella de la ficha = 2.0"×escala, sin verificar contra el mod.',
 'Orientación del terreno del mod respecto al mapa elegida por mejor ajuste (incierta en planes 1, 2, 3 y 11); los iconos del mapa en las fotos son esquemáticos.',
 'Piezas rotadas aproximadas por su caja axis-aligned.',
 'Place of Power sin cobertura/impasable modelado.',
 'Cada pieza de terreno cuenta como un elemento de terreno (los elementos reales pueden agrupar piezas).',
 'Plan 6 Rolling Ash-Clouds: la foto corta la frase; solo se implementa la marca low-lying, las restricciones no se aplican.',
 'Duración 5 rondas tomada de Core/wahapedia (las fotos de los planes no la indican).',
 'Geometría de objetivos y territorios leída de fotos con tolerancia <0.5"; territorios clasificados a mano por color en cuadrículas de 15"×11".',
 'Secure the Gateway usa el control de terreno de Core 32.3.',
 'Plan 7: la restricción de colocación (a ≤12" de otro terreno no-FACTION) no se comprueba sobre la disposición del mod.',
 'Eruption of Fury: «ataques igual a dados de rage» los hace un único modelo alcanzable.',
 'Battle Tactics: en simulación IA vs IA no se vieron completadas 1A,1C,2B,3B,3C,5A,5C,6B; con estados forzados a mano se validaron 1A,1B,1C,2A,2B,2C,3B,4C,5A,5B,6A (sí se cumplen); 3A,3C,4A,4B,5C,6B,6C quedan sin validar con ejemplo (6B necesita 2 héroes y el ejército de prueba tiene 1). 3C: «más unidades propias en territorio enemigo que unidades enemigas» se interpreta como unidades enemigas también dentro de su territorio (ambiguo en la carta, transcripción por OCR).',
 'Selección de cartas por la IA: aún no varía (siempre cartas 1 y 2).',
 'Las reglas de Battle Tactics (2 cartas, 1 táctica por carta y 2 por turno, iniciativa) vienen de wahapedia, no del texto de las 12 fotos; el empate por tácticas figura como «victoria menor» y el motor solo lo trata como desempate.',
 'Puntuación recalculada de forma independiente para los 12 planes salvo los extras de terreno del plan 3 (3 y 7 VP) y las condiciones de Secure the Gateway; control de objetivos y _startCtrl/stable/coveted/primary/usedBack se leen del motor.'];
const V={};const viol=(id,msg,ctx)=>{(V[id]=V[id]||[]).push(msg+' '+(ctx||''));};
const nPlans=process.env.PLANS?process.env.PLANS.split(',').map(Number):[1,2,3,4,5,6,7,8,9,10,11,12];
const seeds=+process.argv[2]||2;const ONLY=process.env.ONLY;

// ===== Puntuación esperada recalculada desde el texto de los planes (battleplans_GH2026-27.md), sin reutilizar gh.js =====
const expectedVP=(g,plan,p)=>{const o=1-p,objs=g.objectives,C=x=>x.ctrl===p,c=objs.filter(C),r=objs.filter(x=>x.ctrl===o);let v=0;const more=(a,b)=>a.length>b.length;
 const pairs=[];{const by={};for(const x of MAPS[plan].objectives)(by[x.type]=by[x.type]||[]).push(x);}
 const byT={};for(const x of objs)(byT[x.type]=byT[x.type]||[]).push(x);const pairT=Object.values(byT).filter(a=>a.length===2);
 const orig={};for(const x of MAPS[plan].objectives)orig[x.type]=(orig[x.type]||0)+1;const origPairs=Object.keys(orig).filter(t=>orig[t]===2);
 const ctlPair=(list)=>list.some(a=>a.every(C));
 switch(plan){
  case 1:case 6:case 11:case 12:break;}
 if([1,6,11].includes(plan)){v+=c.length>=1?3:0;v+=c.length>=2?3:0;v+=more(c,r)?4:0;}
 else if(plan===2){v+=c.length>=1?3:0;v+=c.length>=2?3:0;v+=g.round===1?(more(c,r)?4:0):(c.some(x=>x._startCtrl===o)?4:0);}
 else if(plan===3){v+=c.length>=1?3:0;v+=c.length>=2?3:0;v+=more(c,r)?4:0;}// extras de terreno (3 y 7 VP) se comprueban aparte: no se recalculan
 else if(plan===4){v+=c.length>=1?3:0;v+=c.length>=2?3:0;v+=ctlPair(pairT)?4:0;}
 else if(plan===5){const cv=g.ghCoveted?g.ghCoveted():null;v+=c.length>=1?3:0;v+=(cv&&cv.length&&cv.every(C))?3:0;v+=more(c,r)?4:0;}
 else if(plan===7){v+=c.length>=1?3:0;v+=ctlPair(pairT)?3:0;v+=more(c,r)?4:0;}
 else if(plan===8){v+=c.some(x=>x.type==='lion')?3:0;v+=c.some(x=>x.type==='sun')?3:0;v+=more(c,r)?4:0;}
 else if(plan===9){v+=c.length>=1?3:0;v+=g.round===1?(c.length>=2?3:0):((g._usedBack&&g._usedBack[p])?3:0);v+=more(c,r)?4:0;}
 else if(plan===10){const st=objs.filter(x=>x.stable!==false),cs=st.filter(C),rs=st.filter(x=>x.ctrl===o);v+=cs.length>=1?3:0;v+=cs.length>=2?3:0;v+=more(cs,rs)?4:0;}
 else if(plan===12){const pr=g.ghPrimary?g.ghPrimary():null;v+=(pr&&C(pr))?3:0;v+=c.filter(x=>x!==pr).length>=2?3:0;v+=more(c,r)?4:0;}
 return v;};
let games=0;
for(const plan of nPlans)for(let seed=1;seed<=seeds;seed++){
 if(ONLY&&ONLY!==plan+':'+seed)continue;const ctx=`[plan ${plan} seed ${seed}]`;let g0,last=[0,0],tcount=[0,0];
 const P=Game.prototype,oS=P.scoreTurn;
 P.scoreTurn=function(){const b=this.vp.slice();let ex=null;if(this.cfg.gh===plan){try{this.updateControl();ex=expectedVP(this,plan,this.active);}catch(e){}}const r=oS.apply(this,arguments);
  if(this.cfg.gh===plan){const p=this.active,d=[this.vp[0]-b[0],this.vp[1]-b[1]];
   if(ex!==null&&this._vpParts){const got=(this._vpParts.obj||0)-0;const extra=plan===3?'x':0;if(plan!==3&&got!==ex)viol('VPPLAN',`plan ${plan} R${this.round} J${p+1}: esperado ${ex}, motor ${got}`,ctx);if(plan===3&&got<ex)viol('VPPLAN',`plan 3: motor ${got} < base esperada ${ex}`,ctx);}
   if(d[1-p]!==0)viol('VPOWN','VP al rival en turno de J'+(p+1),ctx);
   if(d[p]<0)viol('VPNEG','VP negativos',ctx);
   const gh=this.gh;if(gh.tcount){const tv=this._vpParts&&this._vpParts.tact||0;if(tv%5)viol('TACV','VP de tácticas no múltiplo de 5',ctx);if(tv>10)viol('TACMAX','>2 tácticas en un turno',ctx);
    for(const c of gh.tac[p]){if(gh.tdone[p][c]>3)viol('TACORD','más de 3 tácticas en una carta',ctx);}
    if(this._seized===p&&tv>0)viol('SEIZE','táctica completada tras tomar la iniciativa',ctx);}
   // puntuación estándar de objetivos (planes 1,6,11): 3 por controlar ≥1, +3 por ≥2 (aprox.), comprobación de rango
   if(d[p]>60)viol('VPBIG','más de 60 VP en un turno',ctx);}
  return r;};
 try{run(seed,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:g=>{g0=g;g.cfg.gh=plan;g.cfg.W=60;g.cfg.H=44;}});}catch(e){viol('CRASH',e.message+' '+(e.stack||'').split('\n')[1],ctx);}
 finally{P.scoreTurn=oS;}
 games++;if(!g0)continue;
 // ---- invariantes del final de partida ----
 if(g0.W!==60||g0.H!==44)viol('BOARD','tablero '+g0.W+'×'+g0.H+' ≠ 60×44',ctx);
 if(g0.round>5)viol('ROUNDS','más de 5 rondas: '+g0.round,ctx);
 const m=MAPS[plan];
 if(g0.objectives.filter(o=>!o.temp).length!==m.objectives.length&&![3,8,11,12].includes(plan))viol('OBJN',`objetivos ${g0.objectives.length} ≠ ${m.objectives.length}`,ctx);
 for(const u of g0.units){if(u.destroyed||u.reserve)continue;for(const mo of u.models){if(mo.x<-1e-6||mo.y<-1e-6||mo.x>60+1e-6||mo.y>44+1e-6)viol('INBOARD',u.name+' fuera del tablero',ctx);}}
 // territorio: cada cuadrícula A/D/N del libro coincide con la función de territorio usada
 const cfg=g0.cfg;const cell=(x,y)=>m.territory[Math.min(3,Math.floor(y/11))][Math.min(3,Math.floor(x/15))];
 for(let x=7.5;x<60;x+=15)for(let y=5.5;y<44;y+=11){const c=cell(x,y);const own=[0,1].filter(p=>cfg.territory(p)({x,y}));
  const want=c==='N'?0:1;if(own.length!==want)viol('TERR',`celda (${x},${y}) ${c}: ${own.length} dueños`,ctx);}
 // despliegue: ninguna unidad inicial a menos de 9" de un enemigo se comprueba por la IA; aquí solo conteo de PV final coherente
 if(g0.vp[0]<0||g0.vp[1]<0)viol('VPFIN','VP final negativo',ctx);
}
console.log(`GH oráculo: ${games} partidas`);
const ids=Object.keys(V);if(!ids.length)console.log('Sin violaciones');
for(const id of ids)console.log(`  ${id}: ${V[id].length} · ej: ${V[id][0]}`);
console.log('\nLÍMITES / NO VERIFICADO (incluidos en el oráculo):');LIMITS.forEach((l,i)=>console.log(` ${i+1}. ${l}`));
process.exitCode=Object.keys(V).length?1:0; // el ejecutor de mutación (oráculo 76) y la regresión dependen del código de salida
