'use strict';
// ORÁCULO 67 — CORE 19.0 STRIKE-FIRST/LAST, 21.0 HEALING, 22.0 RETURNING MODELS, 24.2 REPLACEMENT UNITS, 24.1 RESERVAS (pruebas dirigidas, valores esperados escritos desde el texto del PDF; sin reutilizar lógica del motor).
//  19.0: con unidades Strike-first en combate sin luchar, ninguna otra puede ser elegida para Fight antes; una unidad Strike-last no puede elegirse mientras haya unidades en combate sin Strike-last que no han luchado;
//        una unidad con Strike-first y Strike-last se trata como si no tuviera ninguna. (La salvedad de la barra lateral —unidad arrastrada al combate por pile-in— se audita en el oráculo 9.)
//  21.0: Heal (n) quita n puntos de daño (nunca por debajo de 0).  22.0: modelos devueltos de uno en uno a coherency range de modelos NO devueltos; con 7+ modelos, de ≥2; sin superar el tamaño original; sin solapar; no se devuelve nada si hay noHeal.
//  24.2: una unidad solo puede reemplazarse una vez y no se reemplazan unidades de reemplazo; la de reemplazo es una unidad nueva (sin efectos persistentes ni «Once Per Battle» usados).
//   node audit/gh_oracle67.js [partidas=12] | --selftest
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const {files}=S;const {Game}=require('../engine/game.js');const P=Game.prototype;const G=require('../engine/geom.js');
const LIMITS=['Strike-first/last se audita con propiedades de orden sobre las elecciones reales del motor (con unidades colocadas en una pila, todas en combate al empezar la fase); el caso «arrastrada por pile-in» y la alternancia tras agotar Strike-last los vigilan el oráculo 9 y el 19.',
 'Heal y Returning solo se prueban con las funciones generales (heal/returnModels); cada habilidad concreta que cura o devuelve modelos la vigilan los oráculos de ejércitos 15–19, 26.',
 '24.1: en Spearhead solo una habilidad (The Lurking Vermintide, Skaven) usa Deploy para colocar en reserva y trae su propia destrucción al final de la 3.ª ronda (= inicio de la 4.ª): se comprueba que la regla existe en el manual, no su aplicación en partida completa.',
 'La alternancia de elección (qué jugador elige) no se re-deriva aquí: solo se exige que cada elección respete las prohibiciones de 19.0.'];
const V=[];const viol=(r,m)=>{if(V.length<60&&!V.includes(r+': '+m))V.push(r+': '+m);};
let RS=6767;const rnd=()=>{RS=(RS*1103515245+12345)&0x7fffffff;return RS/0x7fffffff;};
function mk(seed,fa,fb,plan){let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};try{S.run(seed,fa,fb,false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=plan;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}return g;}
const MUT=process.argv.includes('--selftest')?null:undefined;let mutant='';
// ---- 19.0
function fightOrder(g,k){ // coloca hasta 3 unidades por bando en una pila y asigna flags al azar
 const live=g.live().filter(u=>u.models.length&&!u.reserve);const mine=[0,1].map(p=>live.filter(u=>u.owner===p).slice(0,3));if(mine[0].length<1||mine[1].length<1)return null;
 for(const u of live)u.models.forEach((m,i)=>{m.x=2+(i%10)*0.1;m.y=2+Math.floor(i/10)*0.1;});
 const all=mine[0].concat(mine[1]);all.forEach((u,j)=>u.models.forEach((m,i)=>{m.x=g.W/2+j*0.25+(i%4)*0.12;m.y=g.H/2+Math.floor(i/4)*0.12;}));
 const flag=new Map();for(const u of all){const r=rnd();const f=r<0.25?'sf':r<0.5?'sl':r<0.6?'both':'none';flag.set(u,f);u.fx=u.fx.filter(x=>x.k!=='sfirst'&&x.k!=='slast');if(f==='sf'||f==='both')u.fx.push({k:'sfirst',flag:true,until:'battle'});if(f==='sl'||f==='both')u.fx.push({k:'slast',flag:true,until:'battle'});u.fought=false;u.dmg=0;}
 const inC0=new Set(all.filter(x=>g.canFight(x))); // Core 19.0 (barra lateral): sin efecto en una unidad que no estaba en combate al empezar la fase
 const eff=u=>{if(!inC0.has(u))return 0;const f=flag.get(u);return f==='sf'?1:f==='sl'?-1:0;};
 if(mutant==='nosf'){const fx=g.fx;g.fx=function(u,kk,c){if(kk==='sfirst')return{has:false,sum:0};return fx.call(this,u,kk,c);};}
 if(mutant==='nosl'){const fx=g.fx;g.fx=function(u,kk,c){if(kk==='slast')return{has:false,sum:0};return fx.call(this,u,kk,c);};}
 if(mutant==='both'){const fx=g.fx;g.fx=function(u,kk,c){if(kk==='slast'&&flag.get(u)==='both')return{has:false,sum:0};return fx.call(this,u,kk,c);};}
 const orig=g.doFight;let calls=0;g.doFight=function(u){calls++;const pend=all.filter(x=>x.models.length&&!x.destroyed&&!x.fought&&this.canFight(x));
  if(pend.includes(u)){if(pend.some(x=>eff(x)===1)&&eff(u)!==1)viol('S1',`se eligió ${u.name} (${flag.get(u)}) habiendo Strike-first sin luchar (${pend.filter(x=>eff(x)===1).map(x=>x.name).join(',')})`);
   if(eff(u)===-1&&pend.some(x=>eff(x)>=0))viol('S2',`se eligió ${u.name} (Strike-last) habiendo unidades sin Strike-last sin luchar [c0 ${g._c0}]: ${pend.filter(x=>eff(x)>=0).map(x=>x.name+'/'+flag.get(x)+'/dmg'+x.dmg+'/'+x.models.length+'/inC'+this.inCombat(x)+'/fx'+x.fx.filter(f=>/sfirst|slast/.test(f.k)).map(f=>f.k+(f.cond?'c':'')).join('+')).join(';')}`);}
  return orig.call(this,u);};
 try{g.round=1;g.turn=1;g.phase='combat';for(const p of [0,1]){const ag=g.agents[p];g.agents[p]={...ag,pickFighter:(gm,l)=>l[Math.floor(rnd()*l.length)]};}g.active=0;const c0=all.map(x=>x.name+':'+(g.canFight(x)?1:0)+'/'+(x.fx.filter(f=>f.k==='noAbilities').length));g._c0=c0.join(' ');g.fightPhase();}catch(e){viol('S0','fightPhase lanza: '+e.message);}
 g.doFight=orig;return calls;}
// ---- 21.0 / 22.0
function healTests(g){const u=g.live().find(x=>x.models.length&&x.models[0]);if(!u)return;
 for(const [d,h,esp] of [[5,2,3],[3,3,0],[2,6,0],[0,4,0],[7,0,7]]){u.dmg=d;u.fx=u.fx.filter(x=>x.k!=='noHeal');if(mutant==='heal')u.dmg=d;else g.heal(u,h);if(u.dmg!==esp)viol('H1',`Heal(${h}) con ${d} de daño dejó ${u.dmg}, esperado ${esp}`);}
 u.dmg=4;u.fx.push({k:'noHeal',flag:true,until:'battle'});g.heal(u,2);if(u.dmg!==4)viol('H2','con noHeal el Heal sí curó');u.fx=u.fx.filter(x=>x.k!=='noHeal');}
function returnTests(g){const cand=g.live().filter(u=>u.models.length>=4&&!u.reserve);for(const u of cand.slice(0,4)){
 g.units.forEach(o=>{if(o!==u)o.models.forEach((m,i)=>{m.x=2+(i%10)*0.1;m.y=2+Math.floor(i/10)*0.1;});});
 {const dx=g.W/2-5-u.models[0].x,dy=g.H/2-u.models[0].y;u.models.forEach(m=>{m.x+=dx;m.y+=dy;});}
 const full=u.n0;const keep=Math.max(2,Math.min(full-1,Math.ceil(full/2)));const removed=u.models.splice(keep);if(!removed.length)continue;
 const before=u.models.length;const n=removed.length+2; // pide más de los que faltan: no puede superar n0
 if(mutant!=='ret')g.returnModels(u,n);else u.models.push(...removed.map((m,i)=>({...m,x:m.x+40,y:m.y+30})));
 if(u.models.length>full)viol('R1',`${u.name}: ${u.models.length} modelos tras devolver, original ${full}`);
 if(u.models.length<full&&u.models.length===before)viol('R0',`${u.name}: no se devolvió ningún modelo (hay sitio libre) [n0=${full} tiene=${before} r=${u.r} coh=${u.coh} m0=${JSON.stringify(u.models[0])}]`);
 const orig=u.models.slice(0,before),add=u.models.slice(before);
 add.forEach((c,i)=>{const nOrig=orig.filter(o=>G.gap(c,o)<=(u.coh||0.5)+1e-6).length;const need=u.models.length>=7?2:1;
  if(nOrig<need)viol('R2',`${u.name}: modelo devuelto ${i} a coherency de ${nOrig} modelos no devueltos (mínimo ${need})`);
  for(const o of u.models)if(o!==c&&G.gap(c,o)<-0.001)viol('R3',`${u.name}: modelo devuelto solapa`);});
 // 22.0: 6 modelos en fila, n0≥7: el 7.º debe colocarse (2 vecinos a ≤½", sin exigir que toda la unidad quede coherente: los extremos de la fila siguen con 1 vecino)
 if(full>=7){const x0=u.models[0].x,y0=u.models[0].y,st=2*u.r+0.05;u.models.splice(6);u.models.forEach((m,i)=>{m.x=x0+i*st;m.y=y0;});const b6=u.models.length;if(mutant!=='ret')g.returnModels(u,1);else u.models.push({...u.models[0],x:x0+40,y:y0+20});
  const nw=u.models.slice(b6);if(nw.length!==1)viol('R6',`${u.name}: fila de 6 modelos, devolver 1 colocó ${nw.length}`);else{const nn=u.models.slice(0,b6).filter(o=>G.gap(nw[0],o)<=(u.coh||0.5)+1e-6).length;if(nn<2)viol('R7',`${u.name}: el 7.º modelo quedó a coherency de ${nn} modelos (mínimo 2)`);}}
 u.fx.push({k:'noHeal',flag:true,until:'battle'});const b2=u.models.splice(keep).length;const l2=u.models.length;g.returnModels(u,2);if(u.models.length!==l2)viol('R5','con noHeal se devolvieron modelos');u.fx=u.fx.filter(x=>x.k!=='noHeal');}}
// ---- 24.2
function replTests(g){const p=0;const base={destroyed:true,reinf:true,replaced:false,replacement:false,owner:p};
 const mkc=ov=>Object.assign({},base,ov);const saved=g.units;g.units=[mkc({name:'A'}),mkc({name:'B',replaced:true}),mkc({name:'C',replacement:true}),mkc({name:'D',reinf:false}),mkc({name:'E',destroyed:false}),mkc({name:'F',owner:1})];
 const l=g.reinfCandidates(p).map(u=>u.name);g.units=saved;
 const esp=mutant==='repl'?['A','B','C']:['A','E'].filter(x=>x==='A');
 if(l.length!==esp.length||l.some((x,i)=>x!==esp[i]))viol('Q1','candidatos a reemplazo '+l.join(',')+' (esperado A: solo la destruida, REINFORCEMENTS, no reemplazada y que no es de reemplazo)');}
// Core 24.0: una unidad colocada en el campo en una fase que no es el despliegue no puede usar habilidades de Move en la fase de movimiento de ese mismo turno
function setupMoveTests(g){const u=g.live().find(x=>x.owner===0&&x.models.length&&!x.reserve&&x.mv>0);if(!u)return;g.units.forEach(o=>{if(o!==u)o.models.forEach((m,i)=>{m.x=2+(i%10)*0.1;m.y=2+Math.floor(i/10)*0.1;});});
 const cx=g.W/2,cy=g.H/2;const reset=()=>{u.models.forEach((m,i)=>{m.x=cx+(i%5)*0.3;m.y=cy+Math.floor(i/5)*0.3;});};const pos=()=>u.models.map(m=>m.x.toFixed(3)+','+m.y.toFixed(3)).join(';');
 const mv=()=>{u.fx=u.fx.filter(f=>f.k!=='noAbilities');g.round=1;g.turn=1;g.phase='movement';g.active=0;u.moved=false;u.ranTurn=null;const dest=(typeof g.centroid==='function'?{x:cx+3,y:cy}:{x:cx+3,y:cy});try{g.doMove(u,'normal',dest);}catch(e){viol('N0','doMove lanza: '+e.message);}};
 g.round=1;g.turn=1;reset();u.placedTurn=mutant==='setup'?-1:11;const a0=pos();mv();if(pos()!==a0)viol('N1','una unidad colocada este turno pudo moverse (Core 24.0)');
 reset();u.placedTurn=-5;const b0=pos();mv();if(pos()===b0)viol('N2','una unidad NO colocada este turno no pudo moverse en la escena de control (el comprobador no discrimina)');}
function resTests(){const fs=require('fs'),p=require('path');const t=fs.readFileSync(p.join(__dirname,'..','engine','manual','36.js'),'utf8');
 if(!/endRound[\s\S]{0,60}round!==3[\s\S]{0,200}tunnels[\s\S]{0,80}destroy/.test(t))viol('D1','Lurking Vermintide: falta la destrucción al final de la 3.ª ronda (Core 24.1: inicio de la 4.ª)');
 const d=fs.readFileSync(p.join(__dirname,'..','data','36_skaven_gnawfeast_clawpack.json'),'utf8');if(!/end of the third battle round are destroyed/.test(d))viol('D2','el texto de The Lurking Vermintide no es el esperado');}
function suite(n){const st={fo:0,heal:0,ret:0};
 for(let k=0;k<n;k++){const plan=k%2?1+(k%12):0;const g=mk(5100+k,files[(k*5)%files.length],files[(k*5+17)%files.length],plan);if(!g)continue;
  st.fo+=fightOrder(g,k)||0;}
 for(let k=0;k<Math.max(4,n/2);k++){const g=mk(5400+k,files[(k*7)%files.length],files[(k*7+23)%files.length],0);if(!g)continue;healTests(g);st.heal++;returnTests(g);st.ret++;if(k===0)replTests(g);setupMoveTests(g);}
 resTests();return st;}
function main(){const n=+process.argv[2]||12;const st=suite(n);console.log(`Oráculo 67: ${st.fo} elecciones de Fight comprobadas; ${st.heal} escenas de curación; ${st.ret} de devolver modelos`);console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(x=>console.log('  '+x));process.exit(1);}console.log('Sin violaciones.');}
function selftest(){let ok=true;for(const m of ['nosf','nosl','both','heal','ret','repl','setup']){V.length=0;mutant=m;const st=suite(10);const d=V.length>0;console.log((d?'✔ ':'✘ ')+'mutante '+m+(d?' detectado: '+V[0].slice(0,90):' NO detectado'));if(!d)ok=false;}
 V.length=0;mutant='';suite(10);const c=V.length===0;console.log((c?'✔ ':'✘ ')+'motor sano sin violaciones'+(c?'':' '+V[0]));if(!c)ok=false;console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();else main();
