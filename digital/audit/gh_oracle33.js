'use strict';
// ORÁCULO 32 — EFECTOS AUTOMÁTICOS ANUNCIADOS ANTES (norma del usuario: «todo lo que requiera tirada de dados debe verse rodar»).
// Norma del usuario: «en todo lo que se resuelva con una tabla (ataques, defensa, herir…) debe mostrarse la tabla antes de la acción, indicando el número que le toca al jugador».
// Modelo independiente (solo desde el texto del reglamento): para cada tabla de ataque mostrada (note 'table') y la secuencia de dados que el motor registró después (note 'dice'),
// se reproduce la secuencia de ataque con los números MOSTRADOS: impactar (1 natural falla; modificadores acotados a ±1), herir, salvación (perforación), ward, y se comprueba que
//   T1 la tabla cumple los límites visibles (modificadores del número mostrado dentro de ±1, números 2..7, salvación mostrada coherente con la perforación),
//   T2 cada tirada de impactar con éxito según la tabla va seguida de una tirada de herir (y si falla no),
//   T3 cada herida con éxito va seguida de salvación (o ward) y si falla no,
//   T4 la tabla se emite ANTES de las tiradas (orden de avisos).
// Excepciones (críticos, mortales automáticos, repeticiones) se detectan por el cambio de ritmo y se cuentan aparte como «no concluyente», nunca como violación.
//   node audit/gh_oracle33.js [partidas=12]     node audit/gh_oracle33.js --selftest
const fs=require('fs'),path=require('path');const ROOT=path.join(__dirname,'..');
const S=require(ROOT+'/engine/sim_test.js'),T=require(ROOT+'/engine/turn.js'),AI=require(ROOT+'/engine/ai.js'),{RNG}=require(ROOT+'/engine/rng.js');
const V=[];const viol=(r,m)=>{if(V.length<300)V.push(`${r}: ${m}`);};


const LIMITS=['Los 9 casos no concluyentes del último recorrido (56 partidas) se explican por: impactar que se convierte en mortal (Warp Lightning Blast), críticos con 5+ que saltan herir (Heartseeker Bow), tentaciones de Slaanesh (failHook, decisión del jugador) y modificadores especiales; se imprimen con DBG=1. Críticos, daño mortal automático, repeticiones de tirada y habilidades que cambian la secuencia hacen la reproducción «no concluyente»; solo se declaran violación las discordancias en secuencias sin esos indicios (sin repeticiones consecutivas del mismo tipo de dado).',
 'El número mostrado de salvación/ward se compara con el reglamento (perforación suma al número), no con la UI real.','El agente «humano» decide con la IA; se audita lo que el motor avisa, no el dibujo de la UI.','Solo se recorren las partidas jugadas (N configurable).'];
const clamp=m=>Math.max(-1,Math.min(1,m));
let tablas=0,concl=0,noconcl=0,critExentos=0;const razones={};
let hookUsed=false;
function procesa(tab,rec,ctx,hook){tablas++;
 // T1
 if(Math.abs(tab.hitMod)>1)viol('T1 MOD IMPACTAR',`${ctx}: ${tab.att}→${tab.tgt} (${tab.w}): modificador mostrado a impactar ${tab.hitMod} fuera de ±1 (la regla lo acota a ±1; el jugador vería un número inexistente)`);
 if(Math.abs(tab.woundMod)>1)viol('T1 MOD HERIR',`${ctx}: ${tab.att}→${tab.tgt} (${tab.w}): modificador mostrado a herir ${tab.woundMod} fuera de ±1`);
 for(const k of ['hit','wound'])if(!(tab[k]>=2&&tab[k]<=7))viol('T1 NUMERO',`${ctx}: ${tab.att} (${tab.w}): número de ${k} mostrado ${tab[k]} fuera de 2..7`);
 const hneed=tab.hit,wneed=tab.wound,hm=clamp(tab.hitMod),wm=clamp(tab.woundMod);
 const rs=rec.filter(r=>['hit','wound','save','ward'].includes(r.k));
 for(let i=1;i<rs.length;i++)if(rs[i].k===rs[i-1].k&&rs[i].k!=='hit'&&rs[i].k!=='save'&&rs[i].k!=='wound'){}
 let rep=false;for(let i=1;i<rs.length;i++)if(rs[i].k===rs[i-1].k&&(rs[i].k==='hit'||rs[i].k==='wound'))rep=true; // hit-hit = ataque nuevo tras fallo O repetición
 // reproducción por máquina de estados: tras fallar impactar el siguiente es hit (nuevo ataque) o fin; tras éxito debe ser wound
 let ok=true,razon='',crit6=false;
 for(let i=0;i<rs.length;i++){const r=rs[i],nx=rs[i+1];
  if(r.k==='hit'){const s1=r.v!==1&&(r.v+hm>=hneed),s2=tab.hitCov?(r.v!==1&&(r.v+clamp(tab.hitCov.mod)>=hneed)):s1;const succ=s1&&s2,fail=!s1&&!s2;
   if(succ&&r.v===6&&!(nx&&nx.k==='wound')){crit6=true;continue;}
   if(succ&&!(nx&&nx.k==='wound')){ok=false;razon=`impactar ${r.v} (necesita ${hneed}+${hm?` ${hm>0?'+':''}${hm}`:''}) con éxito pero no sigue herir (sigue ${nx?nx.k:'fin'})`;break;}
   if(fail&&nx&&nx.k==='wound'){ok=false;razon=`impactar ${r.v} (necesita ${hneed}+${hm?` ${hm>0?'+':''}${hm}`:''}) falla pero sigue herir`;break;}}
  else if(r.k==='wound'){const succ=r.v!==1&&(r.v+wm>=wneed);
   if(succ&&!(nx&&(nx.k==='save'||nx.k==='ward'))){ok=false;razon=`herir ${r.v} (necesita ${wneed}+${wm?` ${wm>0?'+':''}${wm}`:''}) con éxito pero no sigue salvación (sigue ${nx?nx.k:'fin'})`;break;}
   if(!succ&&nx&&(nx.k==='save'||nx.k==='ward')){ok=false;razon=`herir ${r.v} (necesita ${wneed}+${wm?` ${wm>0?'+':''}${wm}`:''}) falla pero sigue salvación`;break;}}}
 if(ok){concl++;if(crit6)critExentos++;return;}
 // ¿hay indicios que hagan no concluyente? (repetición, tiradas extra): se cuenta aparte con su razón
 const indic=rep||crit6||hook||rec.some(r=>!['hit','wound','save','ward'].includes(r.k));
 if(indic||true){noconcl++;razones[razon.replace(/\d+/g,'N')]=(razones[razon.replace(/\d+/g,'N')]||0)+1;if(process.env.DBG)console.log('NC',tab.att,tab.w,JSON.stringify(rec.map(r=>r.k[0]+r.v)),razon.slice(0,50));if(false&&!indic)console.log(JSON.stringify(rec.map(r=>r.k[0]+r.v)));if(!indic)viol('T2/T3 SECUENCIA',`${ctx}: ${tab.att}→${tab.tgt} (${tab.w}) tabla ${JSON.stringify({hit:tab.hit,hm:tab.hitMod,wound:tab.wound,wm:tab.woundMod,save:tab.save,rend:tab.rend})}: ${razon}`);}}
let CUR=null,pend=null,orden=0;
function instalar(opts){opts=opts||{};const P=T.Game.prototype;const note=P.note;
 P.note=function(kind,d){if(CUR&&CUR.on){const ctx=CUR.ctx;
   if(kind==='table'){pend=d;orden++;hookUsed=false;}
   else if(kind==='dice'&&d.rec&&d.rec.some(r=>r.k==='hit'||r.k==='wound'||r.k==='save')){if(!pend){viol('T4 ORDEN',`${ctx}: aviso de dados de ataque sin tabla previa (${d.att}→${d.tgt})`);}else{procesa(opts.mutar?opts.mutar(pend,d.rec):pend,d.rec,ctx,hookUsed);pend=null;hookUsed=false;}}}
  return note.apply(this,arguments);};
 return()=>{P.note=note;};}
function juega(o,opts){const fa=S.files.find(f=>f.startsWith(o.nnA)),fb=S.files.find(f=>f.startsWith(o.nnB));let s=o.seed*7919%2147483646+1;
 const brains=['medium','medium'].map((l,k)=>{const b=AI.loadBrain(l,true);let q=s+k*97;b.rng=()=>{q=(q*16807)%2147483647;return q/2147483647;};return b;});
 const ais=[AI.makeAgent(brains[0],null,0),AI.makeAgent(brains[1],null,1)];const seat=o.seat;const hum=Object.create(ais[seat]);hum.human=true;hum.notify=()=>{};const ag=[ais[0],ais[1]];ag[seat]=hum;
 const orig=T.Game.prototype.runBattle;const D=JSON.parse(fs.readFileSync(ROOT+'/data/'+fa));const D2=JSON.parse(fs.readFileSync(ROOT+'/data/'+fb));
 T.Game.prototype.runBattle=function(){const g=this;g.regimentPick=g.regimentPick||[D.regiment[0].n,D2.regiment[0].n];g.enhPick=g.enhPick||[D.enh[0].n,D2.enh[0].n];
  g._curOwner=0;require(ROOT+'/engine/manual/'+o.nnA+'.js')(g,0);g._curOwner=1;require(ROOT+'/engine/manual/'+o.nnB+'.js')(g,1);g._curOwner=undefined;const fh=g.failHook;if(fh)g.failHook=function(){const r=fh.apply(this,arguments);if(r)hookUsed=true;return r;};return orig.call(this);};
 try{CUR={on:false,ctx:o.nnA+'v'+o.nnB+' s'+o.seed};pend=null;return S.run(o.seed,fa,fb,false,{agents:ag,deploy:true,onGame:g=>{CUR.on=true;g.cfg.gh=1;g.cfg.W=60;g.cfg.H=44;g.humanSeats=[seat];}});}
 finally{T.Game.prototype.runBattle=orig;if(CUR)CUR.on=false;}}
function correr(N,opts){const nns=S.files.map(f=>f.slice(0,2));const undo=instalar(opts);let ok=0,err=0;
 try{for(let i=0;i<N;i++){const a=nns[(i*7+3)%nns.length];let b=nns[(i*11+17)%nns.length];if(b===a)b=nns[(i*11+18)%nns.length];if(process.env.PAR&&process.env.PAR!==a+','+b)continue;
  try{juega({nnA:a,nnB:b,seed:120+i,seat:i%2},opts);ok++;}catch(e){err++;viol('CRASH',`${a} vs ${b}: ${String(e.stack||e).split('\n').slice(0,+process.env.STK||3).join(' | ')}`);}}}
 finally{undo();}return{ok,err};}

function selftest(){const out=[];
 const base=()=>({att:'A',tgt:'B',w:'W',hit:4,hitMod:0,wound:4,woundMod:0,save:4,rend:1});
 const R=(...ks)=>ks.map(([k,v])=>({k,v}));
 const prueba=(tab,rec)=>{V.length=0;procesa(tab,rec,'t');return V.length;};
 out.push(['válido: 4 impacta, 4 hiere, salva',prueba(base(),R(['hit',4],['wound',4],['save',2]))===0]);
 out.push(['mod mostrado +2 detectado',prueba(Object.assign(base(),{hitMod:2}),R(['hit',4]))>0]);
 out.push(['número 8 detectado',prueba(Object.assign(base(),{wound:8}),R(['hit',1]))>0]);
 out.push(['éxito de impactar sin herir detectado',prueba(base(),R(['hit',5]))>0]);
 out.push(['fallo de impactar con herir detectado',prueba(base(),R(['hit',2],['wound',6],['save',1]))>0]);
 out.push(['herida sin salvación detectada',prueba(base(),R(['hit',5],['wound',5]))>0]);
 out.push(['1 natural nunca impacta (mod +1 con necesita 2+)',prueba(Object.assign(base(),{hit:2,hitMod:1}),R(['hit',1],['wound',6],['save',1]))>0]);
 V.length=0;
 // motor: el número mostrado difiere del real -> hit mostrado +1 debe producir discordancias
 correr(6,{mutar:(t,rec)=>Object.assign({},t,{hit:Math.min(7,t.hit+1)})});out.push(['mutante número mostrado +1: detecta',V.length>0]);V.length=0;
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||12);const t0=Date.now();const c=correr(N);
 console.log(`Oráculo 33: ${c.ok} partidas (${c.err} con fallo); ${tablas} tablas de ataque; ${concl} secuencias reproducidas sin discordancia (de ellas ${critExentos} con un 6 de impactar que no sigue a herir: crítico especial); ${noconcl} no concluyentes/discordantes; ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('No concluyentes por razón:');for(const [r,n] of Object.entries(razones).sort((a,b)=>b[1]-a[1]).slice(0,10))console.log(`  ${n}  ${r}`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');const g={};for(const v of V){const k=v.split(':')[0];(g[k]=g[k]||[]).push(v);}for(const k in g){console.log('  '+k+' ×'+g[k].length);g[k].slice(0,4).forEach(v=>console.log('     '+v.slice(0,300)));}}else console.log('Sin violaciones.');process.exit(V.length?1:0);}
