'use strict';
// ORÁCULO 10 de GH 2026-27 — SECUENCIA DE ATAQUE, MODIFICADORES Y LÍMITES (+1/−1), SECUENCIA DE DAÑO, OBJETIVOS DE ATAQUE y GUARDED HEROES.
// Independiente del motor: las probabilidades/valores esperados se recalculan aquí con las fórmulas del TEXTO del Core Rules:
//  17.0 impactar/herir: «equals or exceeds»; unmodified 1 siempre falla; 6 sin modificar = crítico. Salvar: tirada − Rend; unmodified 1 siempre falla.
//  17.1 modificadores a impactar/herir: suma de todos y luego tope +1/−1; salvación: tope +1 máx., SIN tope inferior.
//  18.1 Ward: una tirada por punto de daño; ≥ ward elimina el punto. 18.2 Cada vez que el daño asignado iguala la Salud → 1 modelo muerto y contador a 0. 18.4 el exceso al destruir la unidad se pierde.
//  16.0 Disparo: objetivo visible y a distancia ≤ Rango; no si la unidad está en combate (salvo Shoot in Combat); en combate solo ataca a unidades con las que está en combate. Cuerpo a cuerpo: objetivo a ≤3".
//  25.0 Guarded Hero: −1 a impactar en disparos contra el héroe; si es INFANTERÍA no puede ser objetivo de disparos de modelos a >12".
// Uso: node audit/gh_oracle10.js [N=1] (N multiplica las repeticiones)
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));process.env.AOS_NO_MODEL_LOS='1';
const {run,files}=require('../engine/sim_test.js');const {Game}=require('../engine/game.js');const P=Game.prototype;const MUL=+process.argv[2]||1;
const LIMITS=[
 'Los modificadores se inyectan como fx {k:hit|wound|save|rend,v} del motor: se verifica que la SUMA se capa y que 1 sin modificar falla, no que cada habilidad concreta del juego aporte el modificador correcto (eso depende de cada texto de warscroll, 43 ejércitos).',
 'La cobertura (−1 a impactar) se verificó en el oráculo 4; aquí se prueba como un modificador más dentro del tope.',
 'Armas con habilidades (Crit Mortal, Crit 2 Hits, Anti-X, Charge…) las cubre el oráculo 3; aquí solo armas sin habilidades.',
 'Visibilidad: AOS_NO_MODEL_LOS=1 (campo abierto): no se verifica el bloqueo por malla 3D (ver oráculo 5).',
 'Las bajas se retiran según decide el propietario; aquí se verifica el NÚMERO de bajas y el daño residual, no qué modelo elige (autoCasualty) salvo la coherencia final (18.3).',
 'Devolver modelos (22.0): el límite superior exacto de modelos que caben con la regla de 2 vecinos originales depende de la geometría; se verifica cota inferior (6−supervivientes si hay <4; todos si ≥4) y superior (n0), coherencia y no solape.',
 'Daño aleatorio (D3/D6): se verifica la media (z) no la distribución completa; la distribución de dados la prueba el oráculo 3.'];
const V=[],CHK={};const hit=id=>{CHK[id]=(CHK[id]||0)+1;};const viol=(id,m,c)=>V.push(id+': '+m+(c?' ['+c+']':''));
let q=424242;const rnd=()=>{q=(q*16807)%2147483647;return q/2147483647;};const ri=(a,b)=>a+Math.floor(rnd()*(b-a+1));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const mkArena=()=>{let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};
 try{run(1,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=1;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}
 for(const u of g.units)if(u.shape){u.shape=undefined;for(const m of u.models){delete m.bx;delete m.bz;m.r=Math.max(m.r||0.6,0.6);}}
 g.terrain=[];g.objectives=[];g.round=2;g.turn=1;g.active=0;g.gh&&(g.gh.fury=[0,0],g.gh.rage=[0,0]);
 const A=g.units.find(u=>u.owner===0&&u.models.length===1),B=g.units.find(u=>u.owner===1&&u.models.length===1);
 for(const u of g.units)if(u!==A&&u!==B)u.models.forEach((m,i)=>{m.x=2+(u.id%20)*2.7+i*0.01;m.y=u.owner?3:41;});
 A.ward=null;B.ward=null;A.fx=[];B.fx=[];return {g,A,B};};
const place=(A,B,gap)=>{A.models[0].x=15;A.models[0].y=22;B.models[0].x=15+A.models[0].r+B.models[0].r+gap;B.models[0].y=22;};
const pr=(need,mod)=>{ // P(éxito) de un dado con unmodified 1 siempre falla: d≠1 y d+mod ≥ need
 let c=0;for(let d=2;d<=6;d++)if(d+mod>=need)c++;return c/6;};
const cap=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const zt=(id,m,e,sd,N,what)=>{hit(id);const z=sd>0?(m-e)/(sd/Math.sqrt(N)):(Math.abs(m-e)<1e-9?0:99);if(Math.abs(z)>4.5)viol(id,`${what}: media ${m.toFixed(4)} vs esperada ${e.toFixed(4)} (z=${z.toFixed(1)})`);};
// ===== E1-E3: MODIFICADORES Y TOPES =====
{const {g,A,B}=mkArena();A.hp=B.hp=1e6;const N=4000*MUL;
 const runPool=(w)=>{A.weapons=[w];place(A,B,1);let s=0;for(let i=0;i<N;i++)s+=g.attack(A,B,'melee',{});return s/N;};
 const mods=[[],[1],[2],[1,1],[1,1,1],[-1],[-2],[-1,-1],[1,-1],[2,-1],[-3],[3,-1],[1,1,-1]];
 // a) IMPACTAR: herir 2+ (sin modificar: 5/6), sin salvación posible (sv 7), daño 1
 for(const need of [2,3,4,5,6])for(const ms of mods){B.fx=[];A.fx=[];for(const v of ms)g.addFx(A,{k:'hit',v,until:'round'});B.sv=7;
  const m=runPool({n:'T',k:'melee',a:'1',h:need+'+',w:'2+',r:'0',d:'1',ab:''});const eff=cap(ms.reduce((a,b)=>a+b,0),-1,1);const e=pr(need,eff)*pr(2,0);
  zt('MOD-hit',m,e,Math.sqrt(e*(1-e)),N,`hit ${need}+ mods ${JSON.stringify(ms)} (tope→${eff})`);}
 // b) HERIR: impactar 2+
 for(const need of [2,3,4,5,6])for(const ms of mods){B.fx=[];A.fx=[];for(const v of ms)g.addFx(A,{k:'wound',v,until:'round'});B.sv=7;
  const m=runPool({n:'T',k:'melee',a:'1',h:'2+',w:need+'+',r:'0',d:'1',ab:''});const eff=cap(ms.reduce((a,b)=>a+b,0),-1,1);const e=pr(2,0)*pr(need,eff);
  zt('MOD-wound',m,e,Math.sqrt(e*(1-e)),N,`wound ${need}+ mods ${JSON.stringify(ms)} (tope→${eff})`);}
 // c) SALVAR: mods a la salvación: máx +1, sin mínimo; Rend resta; unmodified 1 falla. impactar 2+ herir 2+ → P(pasa)=(5/6)^2; daño = P(pasa)·(1−P(salva))
 const smods=[[],[1],[2],[3],[-1],[-2],[-3],[1,-1],[2,-3],[1,1,-1],[-1,-1,-1,-1]];
 for(const sv of [2,3,4,5,6])for(const rd of [0,1,2,3])for(const ms of smods){B.fx=[];A.fx=[];for(const v of ms)g.addFx(B,{k:'save',v,until:'round'});B.sv=sv;
  const m=runPool({n:'T',k:'melee',a:'1',h:'2+',w:'2+',r:String(rd),d:'1',ab:''});const eff=Math.min(1,ms.reduce((a,b)=>a+b,0));
  let ps=0;for(let d=2;d<=6;d++)if(d+eff-rd>=sv)ps++;ps/=6;const e=(5/6)*(5/6)*(1-ps);
  zt('MOD-save',m,e,Math.sqrt(e*(1-e)),N,`sv ${sv}+ rend ${rd} mods ${JSON.stringify(ms)} (tope→${eff})`);}
 // d) modificadores combinados de fuente atacante y objetivo (hit_against) también suman antes del tope
 B.fx=[];A.fx=[];g.addFx(A,{k:'hit',v:1,until:'round'});g.addFx(B,{k:'hit_against',v:1,until:'round'});B.sv=7;
 {const m=runPool({n:'T',k:'melee',a:'1',h:'4+',w:'2+',r:'0',d:'1',ab:''});const e=pr(4,1)*pr(2,0);zt('MOD-hit',m,e,Math.sqrt(e*(1-e)),N,'hit +1 atacante y +1 hit_against (tope +1)');}
 B.fx=[];A.fx=[];
}
// ===== E4: SECUENCIA DE DAÑO (Core 18) =====
{const {g,A,B}=mkArena();
 for(let it=0;it<400*MUL;it++){const hp=ri(1,6),n=ri(2,8),pool=ri(1,30),d0=ri(0,hp-1);
  B.models=Array.from({length:n},(_,i)=>({x:30+i*1.6,y:22,r:0.6,th:0}));B.n0=n;B.hp=hp;B.dmg=d0;B.destroyed=false;B.ward=null;B.fx=[];B.sv=4;
  // el motor coloca los modelos a 1.6 → coherencia con coh 0.5 imposible; usamos coh grande para aislar la aritmética de daño
  B.coh=5;
  const r=g.applyDamage(B,pool,A);hit('DMG-alloc');
  const tot=d0+pool,slain=Math.min(n,Math.floor(tot/hp)),left=slain>=n?0:tot%hp;
  const eSlain=slain,eModels=n-slain;
  if(B.models.length!==eModels)viol('DMG-alloc',`hp ${hp}, ${n} modelos, daño previo ${d0}, pool ${pool}: quedan ${B.models.length} (esperado ${eModels})`);
  else if(eModels>0&&B.dmg!==left)viol('DMG-alloc',`hp ${hp}, ${n} modelos, daño previo ${d0}, pool ${pool}: daño acumulado ${B.dmg} (esperado ${left})`);
  if(slain>=n){hit('DMG-destroy');if(!B.destroyed)viol('DMG-destroy',`hp ${hp}: todas las bajas pero la unidad no consta destruida`);}
  else if(B.destroyed)viol('DMG-destroy',`hp ${hp}: unidad destruida con ${eModels} modelos`);}
 // WARD: una tirada por punto; media de puntos que pasan = pool·(1−P(ward))
 for(const ward of [3,4,5,6]){const N=2500*MUL;let sum=0;const pool=10;for(let i=0;i<N;i++){B.models=Array.from({length:50},(_,k)=>({x:30,y:22,r:0.6}));B.n0=50;B.hp=1e6;B.dmg=0;B.destroyed=false;B.ward=ward;B.fx=[];B.coh=1e3;const r=g.applyDamage(B,pool,A);sum+=B.dmg;}
  const p=(7-ward)/6;const e=pool*(1-p);zt('DMG-ward',sum/N,e,Math.sqrt(pool*p*(1-p)),N,`ward ${ward}+ sobre pool ${pool}`);}
 B.ward=null;
 // MORTAL: mismas reglas (daño al pool de la unidad; ward aplica; asignación igual)
 B.models=Array.from({length:5},(_,k)=>({x:30+k*0.2,y:22,r:0.6}));B.n0=5;B.hp=3;B.dmg=0;B.destroyed=false;B.ward=null;B.fx=[];B.coh=5;g.mortal(B,7,A);hit('DMG-mortal');
 if(B.models.length!==3||B.dmg!==1)viol('DMG-mortal',`7 mortales con Salud 3: quedan ${B.models.length} modelos y daño ${B.dmg} (esperado 3 y 1)`);
}
// ===== E5: OBJETIVOS DE ATAQUE =====
{const {g,A,B}=mkArena();A.hp=B.hp=1e6;
 // cuerpo a cuerpo: el objetivo debe estar a <3" (rango de combate); a ≥3" ningún ataque
 for(const gap of [0.2,1,2.5,2.99,3.0,3.01,4]){place(A,B,gap);A.weapons=[{n:'T',k:'melee',a:'6',h:'2+',w:'2+',r:'0',d:'1',ab:''}];B.sv=7;A.fx=[];B.fx=[];let any=0;for(let i=0;i<60;i++)any+=g.attack(A,B,'melee',{});hit('ATK-melee-range');
  const should=gap<3-1e-6;if(should&&any===0)viol('ATK-melee-range',`gap ${gap}": un ataque a distancia de combate no produjo ningún daño`);if(!should&&any>0)viol('ATK-melee-range',`gap ${gap}": atacó a ≥3"`);}
 // disparo: Rango del arma (≤ rango). La unidad no está en combate
 for(const rng of [6,12,24]){for(const dg of [-0.5,-0.01,0,0.01,0.5]){const gap=rng+dg;place(A,B,gap);A.weapons=[{n:'T',k:'ranged',a:'6',h:'2+',w:'2+',r:'0',d:'1',rng:String(rng),ab:''}];A.fx=[];B.fx=[];B.sv=7;let any=0;for(let i=0;i<60;i++)any+=g.attack(A,B,'ranged',{});hit('ATK-range');
   const should=gap<=rng+1e-9;if(should&&any===0)viol('ATK-range',`rango ${rng}": objetivo a ${gap.toFixed(2)}" (dentro) y no hubo ataques`);if(!should&&any>0)viol('ATK-range',`rango ${rng}": objetivo a ${gap.toFixed(2)}" (fuera) y hubo ataques`);}}
 // shootTargets: no puede disparar tras correr/retirarse ni en combate (sin Shoot in Combat); sí con campo abierto y en rango
 A.weapons=[{n:'T',k:'ranged',a:'2',h:'3+',w:'3+',r:'0',d:'1',rng:'12',ab:''}];
 const st=()=>g.shootTargets(A).includes(B);
 place(A,B,8);A.noShootT=undefined;hit('SHOOT');if(!st())viol('SHOOT','no puede disparar a 8" con rango 12 y campo abierto');
 place(A,B,13);if(st())viol('SHOOT','dispara a 13" con rango 12');
 place(A,B,2);if(st())viol('SHOOT','dispara estando en combate (sin Shoot in Combat)');
 place(A,B,8);A.noShootT=g.round*10+g.turn;if(st())viol('SHOOT','dispara tras correr/retirarse (noShootT)');A.noShootT=undefined;
 A.weapons=[{n:'T',k:'ranged',a:'2',h:'3+',w:'3+',r:'0',d:'1',rng:'12',ab:'Shoot in Combat'}];place(A,B,2);hit('SHOOT-sic');if(!st())viol('SHOOT-sic','con Shoot in Combat no puede disparar en combate');
 // en combate solo contra unidades con las que está en combate: un tercer enemigo cercano pero no en combate no es objetivo
 {const C=g.units.find(u=>u.owner===1&&u!==B&&u.models.length>=1);const savedC=C.models.map(m=>({x:m.x,y:m.y}));place(A,B,2);C.models.forEach((m,i)=>{m.x=15+8+i*0.01;m.y=22+i*1.3;});hit('SHOOT-combat-only');if(g.shootTargets(A).includes(C))viol('SHOOT-combat-only','en combate dispara a una unidad con la que no está en combate (a 8")');C.models.forEach((m,i)=>{m.x=savedC[i].x;m.y=savedC[i].y;});}
}
// ===== E6: GUARDED HEROES (Core 25.0) =====
{const {g,A,B}=mkArena();A.hp=B.hp=1e6;const N=4000*MUL;
 const H=B;H.kw=H.kw.filter(k=>k!=='MONSTER'&&k!=='WAR MACHINE'&&k!=='INFANTRY').concat(['HERO']);
 const G2=g.units.find(u=>u.owner===1&&u!==H&&!u.kw.includes('HERO')&&u.models.length>=1);
 const put=(gh)=>{G2.models.forEach((m,i)=>{m.x=H.models[0].x+(gh?1.5:30)+i*0.01;m.y=H.models[0].y+(gh?1.5:15)+i*1.3;});};
 const shoot=(infantry,gh,gap)=>{H.kw=H.kw.filter(k=>k!=='INFANTRY');if(infantry)H.kw.push('INFANTRY');place(A,H,gap);put(gh);A.weapons=[{n:'T',k:'ranged',a:'1',h:'4+',w:'2+',r:'0',d:'1',rng:'24',ab:''}];A.fx=[];H.fx=[];H.sv=7;let s=0;for(let i=0;i<N;i++)s+=g.attack(A,H,'ranged',{});return s/N;};
 // héroe con un guardián a ≤3": −1 a impactar en disparos: 4+ con −1 = 5+ → P(hit)=2/6
 {const m=shoot(false,true,10);const e=pr(4,-1)*pr(2,0);zt('GUARD-hit',m,e,Math.sqrt(e*(1-e)),N,'héroe guardado: −1 a impactar');}
 {const m=shoot(false,false,10);const e=pr(4,0)*pr(2,0);zt('GUARD-hit',m,e,Math.sqrt(e*(1-e)),N,'héroe sin guardián: sin penalización');}
 // INFANTERÍA guardada: no puede ser objetivo de disparos de modelos a >12"; a ≤12" sí
 {const m=shoot(true,true,15);hit('GUARD-12');if(m>0)viol('GUARD-12',`infantería guardada recibió disparos desde 15" (media ${m.toFixed(3)})`);}
 {const m=shoot(true,true,11);hit('GUARD-12');if(!(m>0))viol('GUARD-12','infantería guardada no recibió disparos desde 11"');}
 {const m=shoot(false,true,15);hit('GUARD-12');if(!(m>0))viol('GUARD-12','héroe NO infantería guardado debería poder recibir disparos a 15" (solo −1)');}
 {H.kw=H.kw.concat(['MONSTER']);const m=shoot(false,true,10);const e=pr(4,0)*pr(2,0);zt('GUARD-monster',m,e,Math.sqrt(e*(1-e)),N,'MONSTER no se beneficia de Guarded Hero (sin −1)');H.kw=H.kw.filter(k=>k!=='MONSTER');}
 {put(true);const G3=G2;G3.kw=G3.kw.concat(['HERO']);const m=shoot(false,true,10);const e=pr(4,0)*pr(2,0);zt('GUARD-nonhero',m,e,Math.sqrt(e*(1-e)),N,'un guardián que también es HERO no protege');G3.kw=G3.kw.filter(k=>k!=='HERO'||false);}
}
// ===== E7: COHERENCIA TRAS BAJAS (Core 18.3) =====
{const {g,A,B}=mkArena();let bad=0,n=0;
 for(let it=0;it<300*MUL;it++){const cnt=ri(3,10);B.n0=cnt;B.hp=1;B.dmg=0;B.destroyed=false;B.coh=0.5;B.ward=null;B.fx=[];
  // cadena/línea de modelos en coherencia: separación 1.2 (r 0.6 → borde a borde 0)
  B.models=Array.from({length:cnt},(_,i)=>({x:30+i*1.2,y:22,r:0.6,th:0}));const kill=ri(1,cnt-1);
  g.applyDamage(B,kill,A);hit('COH-after-slain');n++;
  const M=B.models;if(M.length>1){const need=M.length>=7?2:1;const ok=M.every((m,i)=>M.filter((o,j)=>j!==i&&dist(m,o)-m.r-o.r<=0.5+1e-6).length>=need);
   // coherencia final: reglas de 7+ modelos usan 2 vecinos; con una línea no siempre es posible → entonces deben quitarse más modelos hasta cumplir
   if(!ok){bad++;viol('COH-after-slain',`tras ${kill} bajas de ${cnt} modelos (línea) quedan ${M.length} modelos sin coherencia`);}}}
}
// ===== E8: DEVOLVER MODELOS (Core 22.0) =====
{const {g,A,B}=mkArena();let n=0;
 for(let it=0;it<250*MUL;it++){const cnt=ri(3,10),have=ri(1,cnt-1),k=ri(1,cnt);
  B.n0=cnt;B.hp=1;B.dmg=0;B.destroyed=false;B.coh=0.5;B.fx=[];B.kw=B.kw.filter(x=>x!=='XX');
  // modelos supervivientes en cuadrícula compacta (coherencia holgada); el enemigo A lejos
  B.models=Array.from({length:have},(_,i)=>({x:30+(i%4)*1.2,y:22+Math.floor(i/4)*1.2,r:0.6,th:0}));B.r=0.6;A.models[0].x=5;A.models[0].y=5;
  g.returnModels(B,k);hit('RET-models');const expN=Math.min(k,cnt-have);
  const lo=have>=4?expN:Math.min(expN,6-have);if(B.models.length>have+expN||B.models.length<have+lo)viol('RET-models',`devolver ${k} a ${have}/${cnt}: quedan ${B.models.length} (permitido entre ${have+lo} y ${have+expN}; con 7+ modelos cada nuevo necesita 2 vecinos de los que NO se devolvieron en la fase)`);
  const M=B.models;const need=M.length>=7?2:1;
  if(M.length>1&&!M.every((m,i)=>M.filter((o,j)=>j!==i&&dist(m,o)-m.r-o.r<=0.5+1e-6).length>=need))viol('RET-models',`tras devolver ${expN} modelos (${have}→${M.length}) la unidad no está en coherencia (${need} vecinos)`);
  let ov=false;for(let i=0;i<M.length;i++)for(let j=i+1;j<M.length;j++)if(dist(M[i],M[j])<M[i].r+M[j].r-1e-3)ov=true;if(ov)viol('RET-models','modelos devueltos solapados');
  if(M.some(m=>m.x<0||m.y<0||m.x>g.W||m.y>g.H))viol('RET-models','modelo devuelto fuera del tablero');}
 // sin poder devolver más que los muertos: n0 es el tope
 B.n0=4;B.models=Array.from({length:4},(_,i)=>({x:30+i*1.2,y:22,r:0.6,th:0}));g.returnModels(B,3);hit('RET-models');if(B.models.length!==4)viol('RET-models','se devolvieron modelos por encima del tamaño inicial');
}
console.log('Comprobaciones:',JSON.stringify(CHK));
console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.slice(0,40).forEach(v=>console.log(' '+v));process.exitCode=1;}else console.log('Sin violaciones');
