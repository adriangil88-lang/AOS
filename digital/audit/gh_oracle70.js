'use strict';
// ORÁCULO 70 — FAQ / ERRATAS DE ABRIL 2026 («Rules Updates April 2026», 10 págs.), que MANDAN sobre el libro. Independiente del motor: valores esperados escritos desde el texto de cada pregunta/respuesta.
// (1) Inventario: el PDF se re-extrae y debe contener EXACTAMENTE las 43 preguntas «Q:» de la tabla FAQ (una pregunta nueva o que falte da error); cada una tiene estado y razón.
// (2) Pruebas estadísticas/dirigidas de las respuestas que tocan al motor (Anti-X repetido, Companion, crítico a 5+ con 6 para impactar, Rend ≥0, bajas por coherencia, 3" de combat range, Guarded Hero con -1, reemplazos, Seed of Rebirth).
//   node audit/gh_oracle70.js [multiplicador] | --selftest
const path=require('path'),fs=require('fs'),cp=require('child_process');process.chdir(path.join(__dirname,'..','engine'));process.env.AOS_NO_MODEL_LOS='1';
const S=require('../engine/sim_test.js');const {run,files}=S;const {Game}=require('../engine/game.js');const P=Game.prototype;const G=require('../engine/geom.js');
const MUL=+process.argv[2]||1;const PDF='/home/claude/aos/documentos/reglas/AoS_Actualizaciones_Reglas_Abril_2026.pdf';
// ---- tabla de las 43 preguntas: [prefijo de la pregunta, estado, id/razón]. estado: T=probada aquí; O=la vigila otro oráculo; E=estructural (aserción sobre el código fuente); N=no aplica a Spearhead (la regla/habilidad no existe en los 55 ejércitos o no hay decisión del motor)
const FAQ=[
['If a rule requires more friendly models than enemy models','O','twists/tácticas con control scores: oráculos 46 y 64 (Hold Ground / Take the Land)'],
['If an ability allows me to re-roll one dice from an XD6','N','solo Blades of the Hollow King «Aurelias» (no hay re-tirada de XD6 completa en Spearhead)'],
['How should I resolve an ability that refers to an enemy','N','Control 0 de manifestaciones: no hay manifestaciones ni «Shroudcage Fragment» en Spearhead'],
['Some abilities (e.g. ‘All-out Attack’) have a red timing bar','N','el color de la barra no cambia reglas'],
['Some abilities have a green timing bar','N','el color de la barra no cambia reglas'],
['Are non-passive abilities such as ‘Burning Wyrdflame’','E','las habilidades no pasivas son opcionales: el motor las ofrece como decisión (oráculos 12/23/25); las pasivas se aplican siempre vía fx'],
['In ‘Pick a friendly non-Hero Legion of the First Prince','N','lectura de keywords múltiples: los datos de los 55 ejércitos ya están normalizados (oráculos 15–19, 26)'],
['Where an ability references multiple keywords but has ‘non-’','N','lectura de «non-»: datos normalizados (oráculos 15–19, 26)'],
['When resolving the effect of an ability that refers to a Save','N','«3+ o mejor»: sin hechizos de Save en Spearhead (no hay Cloying Quagmire)'],
['If an ability allows another friendly unit to be picked to use a Fight','O','Fight inmediato tras otro: Strike-first/last en oráculos 9, 19 y 67'],
['Are reaction abilities subject to the Rules of One','O','regla de uno para reacciones: oráculos 12 y 29'],
['If a non-Fly Infantry Hero (e.g. a Scinari Cathallar)','N','Shrine Guardian/Shrine Luminor: no existe en Spearhead'],
['If a model in base-to-base contact with an enemy model retreats 3"','T','E7: exactamente 3" ya NO es combat range'],
['If a battleplan instructs you to set up an objective on a corner','O','objetivos en coordenadas de centro: oráculos 8 y 69'],
['If a rule requires that a unit be ‘outside of friendly territory’','E','las unidades en reserva/destruidas no cuentan como «fuera del territorio»: las comprobaciones de territorio solo recorren g.live() (unidades en el campo)'],
['Can you choose to deploy units that are in a regiment using the','N','Deploy Unit/Regiment: el despliegue del motor coloca el ejército entero (oráculo 69)'],
['Is it mandatory for players to set up a faction terrain feature','N','terreno de facción: no existe en Spearhead'],
['When determining the active player, how do you determine when','N','«finished setting up»: el despliegue es por ejército completo'],
['When using the ‘Charge’ ability, does my unit need to end the charge move within','O','carga: debe acabar a ½" de un enemigo al terminar el movimiento; oráculo 9'],
['If an ability adds or subtracts to the number of dice that make up','N','sin habilidades que cambien el número de dados de carga en Spearhead'],
['The rules for moving across terrain state that a model cannot end a move mid-climb','O','sin «mid-climb» en el motor: los modelos terminan sobre suelo/plataformas definidas; oráculos 57 y 60'],
['If an ability that allows a unit to move states that the unit cannot m','O','FLY cruza combat range (Normal Move): oráculo 11 (15.4)'],
['When making shooting attacks, can all models in the attacking unit','E','solo disparan los modelos para los que el objetivo es visible: resolveAttacks filtra con _modelSeesC (FAQ 16.0)'],
['When a unit uses a Shoot ability, does it have to shoot with all of','E','el motor resuelve TODAS las armas de disparo de la unidad (resolveAttacks recorre todas las armas ranged)'],
['If an ability allows a unit to score critical hits on unmodified rolls of 5+','T','E4: un 5 cuenta como crítico pero no impacta; Crit (Mortal) se resuelve igualmente'],
['Do models removed as a result of a unit being out of coherency','T','E6: se emiten como bajas (modelSlain)'],
['Can I use an ability that allows a friendly unit that does not have St','O','oráculo 67 (S1: nadie sin Strike-first antes que los Strike-first)'],
['If a friendly unit is the only unit that has Strike-first on the battl','O','oráculos 9 y 19'],
['In the combat phase, if all eligible non-Strike-last units have used','O','alternancia de las Strike-last: oráculos 9, 19 y 67'],
['Can I combine multiple instances of the same weapon ability','T','E1/E2: dos Anti-X iguales no suman; Anti distintos sí'],
['If a weapon has the Companion weapon ability','T','E3: Companion no se ve afectada por modificadores de Ataques'],
['Can I make a shooting attack with a weapon with the Shoot in Combat','N','Prophecy of Shelter/Blood Ritual: no están en Spearhead'],
['If an ability (e.g. ‘Seed of Rebirth’) would allow a unit that would','T','E5: Seed of Rebirth no evita la destrucción si no se puede curar (noHeal)'],
['Can a unit use a Move ability and then be affected by an ability which','O','mover y luego ser recolocada: oráculo 67 (N1/N2: tras colocarse no puede mover; antes sí)'],
['If a destroyed unit had an enhancement, and an ability allows me to se','E','la unidad de reemplazo nace con general=false (reinforce.js): sin mejora'],
['If an ability allows a replacement unit to be set up with half the mod','N','proporciones de armas de la unidad original: ninguna regla del motor las exige'],
['If an ability allows a replacement unit to be set up with half the mod','T','E8: el tamaño de la unidad de reemplazo es el de los modelos colocados (no se devuelven modelos hasta el original)'],
['If an ability allows me to ignore the effects of the ‘Guarded Hero’','T','E9: el -1 al impacto sigue aplicándose'],
['Do you roll a random characteristic roll before or after declaring a R','N','la tirada de Run se hace tras declarar: sin reacciones que interrumpan el orden (oráculos 9 y 22)'],
['If a rule says to pick a number of units with one keyword or another','N','mezclar keywords: datos normalizados'],
['If a persisting effect applies to a unit that is destroyed, and anoth','E','Endless Legions: la unidad que vuelve pierde sus efectos temporales (manual/41.js)'],
['If a part of an ability’s effect does not state that you ‘can’ or','O','partes obligatorias/«si no se puede resolver una parte no se aplica nada»: oráculos 12, 23 y 25'],
['If an ability that is not on a unit’s warscroll has the ‘Once Per Turn’','O','Once Per Turn (Army) vs unidad: oráculos 29 y 64']];
const LIMITS=['Estado N («no aplica»): la pregunta se refiere a habilidades, reglas o decisiones que no existen en Spearhead o en el motor (Magia, manifestaciones, Command Models, Shrine Guardians, terreno de facción…); se declara aquí, no se prueba.',
 'Estado E («estructural»): se comprueba con una aserción sobre el texto del código fuente (que la salvaguarda existe), no con una partida; si el código se refactoriza sin cambiar la regla, la aserción habría que actualizarla.',
 'Estado O: otro oráculo vigila la regla; aquí solo se exige que ese oráculo exista.',
 'Las erratas por ejército del PDF (Fire and Jade, Sand and Bone) las vigilan el oráculo 16 (texto/tiempos/keywords/composición contra data/*.json) y el 26 (anclas numéricas); aquí no se duplican.',
 'Las respuestas «T» se prueban en una arena con un solo modelo por bando, sin terreno; las interacciones con terreno/visibilidad las cubren los oráculos 55–60.',
 'Spearhead Doubles (2 contra 2) NO está implementado: el producto es 1 contra 1 contra la IA (fuera de alcance por decisión de diseño).'];
const V=[];const viol=(r,m)=>{if(V.length<60&&!V.includes(r+': '+m))V.push(r+': '+m);};let mutant='';
const norm=t=>t.replace(/[\u00ad\ufb01\ufb02\ufb00]/g,m=>({'\ufb01':'fi','\ufb02':'fl','\ufb00':'ff'}[m]||'')).replace(/[’‘]/g,"'").replace(/\s+/g,' ').toLowerCase();
function inventario(){const r=cp.spawnSync('python3',['-I','-c',`
import fitz,re,sys,warnings
warnings.filterwarnings('ignore')
d=fitz.open('${PDF}')
for pn in range(len(d)):
    pg=d[pn];W=pg.rect.width;bl=[b for b in pg.get_text('blocks') if b[6]==0]
    L=sorted([b for b in bl if b[0]<W*0.5],key=lambda b:b[1]);R=sorted([b for b in bl if b[0]>=W*0.5],key=lambda b:b[1])
    t=' '.join(re.sub(r'\\s+',' ',b[4]) for b in L+R)
    for m in re.finditer(r'Q:\\s*(.{0,90})',t):print(m.group(1))
`],{encoding:'utf8'});if(r.status!==0)throw new Error('extracción falló '+(r.stderr||'').slice(-200));
 const qs=r.stdout.split('\n').filter(x=>x.trim());return qs.map(norm);}
function auditarInventario(qs,tabla){const v=[];if(qs.length!==tabla.length)v.push(`el PDF tiene ${qs.length} preguntas y la tabla ${tabla.length}`);
 const pre=t=>norm(t[0]).slice(0,40);
 qs.forEach((q,i)=>{const t=tabla[i];if(!t){v.push('pregunta sin entrada: '+q.slice(0,50));return;}if(!q.startsWith(pre(t)))v.push(`pregunta ${i} distinta: PDF «${q.slice(0,45)}» vs tabla «${pre(t)}»`);});
 for(const t of tabla){if(!['T','O','E','N'].includes(t[1]))v.push('estado inválido '+t[0]);if(!t[2]||t[2].length<8)v.push('sin razón '+t[0]);}return v;}
// ---- arena
const mkArena=()=>{let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};
 try{run(1,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=0;}});}finally{P.runBattle=o;}
 for(const u of g.units)if(u.shape){u.shape=undefined;for(const m of u.models){delete m.bx;delete m.bz;m.r=Math.max(m.r||0.6,0.6);}}
 g.terrain=[];g.objectives=[];g.round=2;g.turn=1;g.active=0;
 const A=g.units.find(u=>u.owner===0&&u.models.length===1),B=g.units.find(u=>u.owner===1&&u.models.length===1);
 for(const u of g.units)if(u!==A&&u!==B)u.models.forEach((m,i)=>{m.x=2+(u.id%20)*2.7+i*0.01;m.y=u.owner?3:41;});
 A.ward=null;B.ward=null;A.fx=[];B.fx=[];return {g,A,B};};
const place=(A,B,gap)=>{A.models[0].x=15;A.models[0].y=22;B.models[0].x=15+A.models[0].r+B.models[0].r+gap;B.models[0].y=22;};
const pr=need=>(7-need)/6; // sin modificadores, 1 siempre falla (need ≥2)
const zt=(id,m,e,sd,N,what)=>{const z=sd>0?(m-e)/(sd/Math.sqrt(N)):(Math.abs(m-e)<1e-9?0:99);if(Math.abs(z)>4.5)viol(id,`${what}: media ${m.toFixed(4)} vs esperada ${e.toFixed(4)} (z=${z.toFixed(1)})`);};
const sdBern=(p,d)=>Math.sqrt(p*(1-p))*d;
function pruebas(){const {g,A,B}=mkArena();A.hp=B.hp=1e6;const N=6000*MUL;place(A,B,1);
 const mean=(w,setup,sv=3)=>{A.weapons=[w];B.sv=sv;B.kw=B.kw.filter(k=>k!=='INFANTRY'&&k!=='HERO');setup&&setup();let s=0;for(let i=0;i<N;i++)s+=g.attack(A,B,'melee',{});return s/N;};
 // salvación 3+: P(fallar) con rend r: tirada < 3+r (1 siempre falla) → falla si d<3+r  → (2+r)/6 con tope 1 si 3+r>6 (d=6 también falla con r≥4)
 const pf=r=>Math.min(1,(2+r)/6);const base={n:'T',k:'melee',a:'1',h:'2+',w:'2+',r:'0',d:'1'};const ph=pr(2)*pr(2);
 // E1: dos «Anti-INFANTRY (+1 Rend)» iguales NO suman: rend 1 (no 2)
 {const rend=mutant==='anti'?2:1;const m=mean({...base,ab:'Anti-INFANTRY (+1 Rend), Anti-INFANTRY (+1 Rend)'},()=>{B.kw.push('INFANTRY');});zt('E1',m,ph*pf(rend),sdBern(ph*pf(rend),1),N,'Anti-INFANTRY repetido (FAQ 20.0: no suma) → rend 1');}
 // E2: Anti distintos SÍ se acumulan (Reference de Spearhead): INFANTRY + HERO contra INFANTRY HERO → rend 2
 {const m=mean({...base,ab:'Anti-INFANTRY (+1 Rend), Anti-HERO (+1 Rend)'},()=>{B.kw.push('INFANTRY');B.kw.push('HERO');});zt('E2',m,ph*pf(2),sdBern(ph*pf(2),1),N,'Anti-INFANTRY + Anti-HERO → rend 2');}
 // E3: Companion no se ve afectada por +2 Ataques de una habilidad (FAQ 20.0); una sin Companion sí
 {const set=()=>{A.fx=[];if(mutant!=='comp')g.addFx(A,{k:'atk',v:2,until:'battle'});else g.addFx(A,{k:'atk',v:2,until:'battle',comp:true});};
  const w3={...base,a:'3',w:'2+',ab:'Companion'};const m=mean(w3,set,7);zt('E3a',m,3*ph,Math.sqrt(3*ph*(1-ph)),N,'Companion con +2 Ataques: sigue siendo 3 ataques');
  const m2=mean({...base,a:'3',ab:''},set,7);zt('E3b',m2,5*ph,Math.sqrt(5*ph*(1-ph)),N,'sin Companion +2 Ataques = 5');A.fx=[];}
 // E4: FAQ 17.0: crit en 5+, necesita 6 para impactar (h=5+, -1 a impactar): un 5 es crítico pero NO impacta; Crit (Mortal) sí se resuelve (daño mortal = Daño del arma, termina la secuencia)
 {const w4={...base,a:'1',h:'5+',w:'6+',d:'3',ab:'Crit (Mortal)'};B.sv=7;const run4=()=>{A.fx=[];g.addFx(A,{k:'crit5',flag:true,until:'battle'});g.addFx(A,{k:'hit',v:-1,until:'battle'});};
  // críticos: dado 5 o 6 → 2/6 → mortal 3. Resto de impactos imposibles (necesita 6 y solo el 6 impacta, pero el 6 es crítico y termina).
  const exp=(mutant==='crit5'?1/6:2/6)*3;const m=mean(w4,run4,7);zt('E4',m,exp,sdBern(exp/3,3),N,'crit 5+ con 6 para impactar → Crit (Mortal) con 5 y 6');A.fx=[];}
 // E5b: Rend nunca baja de 0 aunque un modificador lo reste (Glosario errata: «Rend can be modified to 0»)
 {B.sv=3;const w={...base,r:'1',ab:''};const mm=mean(w,()=>{A.fx=[];g.addFx(A,{k:'rend',v:-5,until:'battle'});});zt('E5b',mm,ph*pf(0),sdBern(ph*pf(0),1),N,'Rend 1 −5 → 0 (nunca negativo)');A.fx=[];}
 // E7: exactamente 3" ya no es combat range (FAQ 7.0: retroceder 3" directamente)
 {const a=A.models[0],b=B.models[0];for(const [gap,esp] of [[0,true],[2.9,true],[2.999,true],[3,false],[3.001,false]]){B.models[0].x=a.x+a.r+b.r+gap;B.models[0].y=a.y;const got=g.inCombatRange(A,B);if(got!==esp)viol('E7',`a ${gap}" de distancia entre peanas inCombatRange=${got} (esperado ${esp})`);}}
 // E9: Guarded Hero: -1 al impacto a distancia aunque otra habilidad ignore la restricción de objetivo (FAQ 25.0)
 {place(A,B,5);const w9={...base,k:'ranged',rng:'12',a:'1',h:'4+',w:'2+',d:'1',ab:''};B.sv=7;const o=g.isGuarded;g.isGuarded=()=>mutant!=='guard';A.fx=[];g.addFx(A,{k:'ignoreGuardFar',flag:true,until:'battle'});
  A.weapons=[w9];let s=0;for(let i=0;i<N;i++)s+=g.attack(A,B,'ranged',{});g.isGuarded=o;const e=pr(5)*pr(2);zt('E9',s/N,e,sdBern(e,1),N,'Guarded Hero: -1 al impacto (4+ pasa a 5+)');A.fx=[];}
 // E6: bajas por coherencia se emiten como modelSlain
 {const u=g.units.find(x=>x.owner===0&&x.n0>=6&&x.models.length>=6&&x!==A);if(u){u.models.length=6;u.models.forEach((m,i)=>{m.x=20+i*(2*m.r+0.05);m.y=10;});let slain=0;const h=()=>slain++;g.on('modelSlain',h);u.hp=1;u.dmg=0;const before=u.models.length;
   // se elimina el 3.º modelo con un golpe: el hueco parte la fila en dos grupos → el propietario retira el grupo menor
   const mid=u.models[2];u.models.splice(2,1);u.models.forEach((m,i)=>{if(i>=2)m.x+=2.4;});const extra=mutant==='slain'?0:g.fixCoherence(u,null);
   if(u.models.length>1&&!G.coherent(u))viol('E6','la unidad no quedó coherente tras retirar modelos');if(extra<=0||slain!==extra)viol('E6',`bajas por coherencia: fixCoherence devolvió ${extra} y se emitieron ${slain} modelSlain (deben ser iguales y >0)`);}}
 return true;}
// ---- aserciones estructurales (E)
function estructurales(){const rd=f=>fs.readFileSync(path.join(__dirname,'..','engine',f),'utf8');
 const chk=(id,f,re,msg)=>{if(!re.test(rd(f)))viol(id,msg);};
 chk('X1','manual/45.js',/Seed of Rebirth[\s\S]{0,400}noHeal/,'Seed of Rebirth no consulta noHeal (FAQ 21.0)');
 chk('X2','reinforce.js',/nu\.n0=ms\.length/,'la unidad de reemplazo no toma su tamaño de los modelos colocados (FAQ 24.2)');
 chk('X3','reinforce.js',/nu\.general=false/,'la unidad de reemplazo conserva la condición de general/mejora (FAQ 24.2)');
 chk('X4','manual/41.js',/u\.fx=u\.fx\.filter\(f=>f\.until==='battle'\)/,'Endless Legions no retira los efectos persistentes de la unidad que vuelve (FAQ 28.0)');
 chk('X5','game.js',/_modelSeesC\(att,m0,tgt,mode\)/,'resolveAttacks no filtra los modelos por visibilidad del objetivo (FAQ 16.0)');
 chk('X6','game.js',/critMortal\)\{const d=this\.dmgVal/,'Crit (Mortal) no se resuelve antes de comprobar si el ataque impacta (FAQ 17.0)');
 chk('X7','turn.js',/underdogP=this\.vp\[0\]===this\.vp\[1\]\?-1/,'con PV iguales debe no haber underdog (Glosario errata)');
 {const n=(rd('game.js').match(/f\.k==='crit5'[^;]{0,120}hr>=5/g)||[]).length;if(n<2)viol('X8','la tirada de impactar y su repetición deben tratar crit5 igual ('+n+' sitios)');}}
function main(){const qs=inventario();const v=auditarInventario(qs,FAQ);v.forEach(x=>viol('INV',x));const cnt={};for(const t of FAQ)cnt[t[1]]=(cnt[t[1]]||0)+1;
 for(const t of FAQ.filter(t=>t[1]==='O')){const ids=(t[2].match(/\b\d{1,2}\b/g)||[]).map(Number).filter(n=>n>=3&&n<=70);for(const n of ids){if(n>=3&&!fs.existsSync(path.join(__dirname,'gh_oracle'+n+'.js')))viol('INV','oráculo citado inexistente: '+n+' ('+t[0].slice(0,30)+')');}}
 pruebas();estructurales();
 console.log(`Oráculo 70: ${qs.length} preguntas FAQ abril 2026 inventariadas; estados ${JSON.stringify(cnt)}`);console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(x=>console.log('  '+x));process.exit(1);}console.log('Sin violaciones.');}
function selftest(){let ok=true;const qs=inventario();
 const tests=[['una pregunta nueva en el PDF',()=>auditarInventario(qs.concat(['pregunta nueva ?']),FAQ).length>0],['una pregunta desaparece',()=>auditarInventario(qs.slice(1),FAQ).length>0],['una pregunta cambiada',()=>{const q=qs.slice();q[5]='otra cosa distinta';return auditarInventario(q,FAQ).length>0;}],['un estado inválido',()=>{const t=FAQ.map(x=>x.slice());t[3][1]='Z';return auditarInventario(qs,t).length>0;}],['una entrada sin razón',()=>{const t=FAQ.map(x=>x.slice());t[4][2]='';return auditarInventario(qs,t).length>0;}]];
 V.length=0;for(const [n,f] of tests){const d=f();console.log((d?'✔ ':'✘ ')+'detecta '+n);if(!d)ok=false;}
 for(const m of ['anti','comp','crit5','guard','slain']){V.length=0;mutant=m;pruebas();const d=V.length>0;console.log((d?'✔ ':'✘ ')+'mutante '+m+(d?' detectado: '+V[0].slice(0,80):' NO detectado'));if(!d)ok=false;}
 mutant='';V.length=0;pruebas();estructurales();const sano=V.length===0;console.log((sano?'✔ ':'✘ ')+'motor sano sin violaciones'+(sano?'':' '+V[0]));if(!sano)ok=false;console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();else main();
