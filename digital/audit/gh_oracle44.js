'use strict';
// ORÁCULO 44 — INFORMACIÓN OCULTA: LA IA NO HACE TRAMPAS.
// Una IA justa decide solo con lo que vería un jugador: no mira la mano, el mazo ni las cartas apartadas del rival, ni predice los dados leyendo el estado del generador.
//   H1 estático: engine/ai.js no nombra las zonas ocultas (hand, deck, aside) ni lee el estado interno del generador (rng.s); su única relación con el generador de la partida es consumir g.rng.next() para colocar puntos al azar (declarado)
//   H2 dinámico (metamórfico): en cada decisión de cada método del agente IA, tres veces con el mismo estado y el mismo generador de la IA: (control) la decisión se repite igual; (permutada) con la mano, el mazo y lo apartado del RIVAL permutados la decisión es IDÉNTICA; (dados) con el estado del generador de dados distinto la decisión es idéntica salvo los métodos de colocación aleatoria declarados
//   H3 el instrumento es transparente: la partida instrumentada termina igual que la no instrumentada (mismos PV)
//   node audit/gh_oracle44.js [partidas=24]     node audit/gh_oracle44.js --selftest
const path=require('path'),fs=require('fs');process.chdir(path.join(__dirname,'..','engine'));
const SIM=require('../engine/sim_test.js');const {Game}=require('../engine/turn.js');const AI=require('../engine/ai.js');const {files}=SIM;const P=Game.prototype;
const AZAR=new Set(['deployPoint','relicPoint','hopPoint']);// colocación libre con g.rng.next() como alternativa cuando no hay candidatos: no mira dados futuros, los consume
const LIMITS=['La prueba metamórfica comprueba que las decisiones no cambian al permutar la mano, el mazo y lo apartado del rival y al cambiar el estado de los dados; no detecta una fuga que dependa de una información oculta distinta (p. ej. el orden interno de las unidades en reserva, que sí es público en las reglas), ni una IA que use información oculta de forma que solo cambie en partidas que no se jueguen aquí.',
 'Solo hay información oculta de verdad en Spearhead (mano y mazo de cartas de mando); en General\'s Handbook las Battle Tactics están reveladas a ambos jugadores por regla (el motor las anuncia a los dos), así que allí solo se audita el estado de los dados.',
 'Los métodos de colocación libre (deployPoint, relicPoint, hopPoint) usan g.rng.next() como alternativa aleatoria: dependen del estado del generador POR DISEÑO (aleatoriedad, no predicción); se declaran como excepción revisada y se comprueba que solo ellos lo hacen.',
 'Los métodos cuyo control no se repite (la decisión cambia al repetirla sin permutar nada porque el método tiene efectos secundarios) quedan fuera de la comparación y se cuentan en el informe; si fueran muchos el oráculo lo señala (H3).',
 'Se mide a los niveles medio y difícil con sus pesos reales; el nivel fácil comparte política con otras temperaturas y no se repite.'];
const V=[];const viol=(r,m)=>{if(V.length<150&&!V.includes(`${r}: ${m}`))V.push(`${r}: ${m}`);};
const ser=v=>{try{return JSON.stringify(v,function(k,x){if(typeof x==='function')return 'fn';if(typeof x==='number'&&!isFinite(x))return String(x);if(x&&typeof x==='object'&&x.models&&x.id!==undefined&&x.owner!==undefined)return '#U'+x.id;if(x&&typeof x==='object'&&x.objectives&&x.units)return '#G';return x;});}catch(e){return 'ERR';}};
// ---- H1 ----
function estatico(src){src=src||fs.readFileSync(path.join(__dirname,'..','engine/ai.js'),'utf8');const out=[];
 src.split('\n').forEach((l,i)=>{const code=l.replace(/\/\/.*$/,'');for(const [re,que] of [[/\.hand\b|\bhand\[/,'mano'],[/\.deck\b|\bdeck\[/,'mazo'],[/\.aside\b|\baside\[/,'cartas apartadas'],[/\.rng\.s\b|rng\['s'\]/,'estado del generador'],[/\.rng\.state|\.rng\.peek/,'estado del generador']]){if(re.test(code)&&!/hand\.filter\(c=>sel\('discard/.test(code)&&!/discardCards/.test(code))out.push(`engine/ai.js:${i+1}: referencia a ${que}: ${code.trim().slice(0,90)}`);}});
 return out;}
// ---- H2 ----
function perturba(g,q){let n=0;const orig={};for(const z of ['hand','deck','aside']){const a=g[z];if(!a||!a[q])continue;orig[z]=a[q];}
 const h=orig.hand||[],d=orig.deck||[],s=orig.aside||[];if(!(h.length||d.length||s.length))return null;
 const nh=d.slice(0,h.length).concat(h.length>d.length?h.slice(d.length).reverse():[]);const nd=h.concat(d.slice(h.length)).reverse();const ns=s.slice().reverse();
 if(g.hand&&g.hand[q])g.hand[q]=nh;if(g.deck&&g.deck[q])g.deck[q]=nd;if(g.aside&&g.aside[q])g.aside[q]=ns;
 return{orig,distinto:ser(nh)!==ser(h)||ser(nd)!==ser(d)||ser(ns)!==ser(s)};}
function restaura(g,q,p){if(!p)return;for(const z in p.orig)g[z][q]=p.orig[z];}
function juega(a,b,seed,gh,stat,mut){let g=null;const origRun=P.runBattle;
 const lv=[seed%2?'medium':'hard',seed%3?'hard':'medium'];const brains=lv.map((l,k)=>{const br=AI.loadBrain(l,gh);const st={q:seed*7919%2147483646+1+k*97};br.rng=()=>{st.q=(st.q*16807)%2147483647;return st.q/2147483647;};br._st=st;return br;});
 const ags=[0,1].map(me=>{const A=AI.makeAgent(brains[me],null,me);if(mut)mut(A,me,()=>g);return A;});
 let busy=false;
 const wr=ags.map((A,me)=>{const W={};for(const k of Object.keys(A)){if(typeof A[k]!=='function'){W[k]=A[k];continue;}
   W[k]=function(...args){if(busy||!g||!stat.on)return A[k].apply(A,args);busy=true;try{
     const st=brains[me]._st,gr=g.rng;const q0=st.q,s0=gr.s,L=g.log.length;
     const logTrunc=l=>{g.log.length=Math.min(g.log.length,l);};
     const r1=A[k].apply(A,args);const q1=st.q,s1=gr.s,L1=g.log.length;
     st.q=q0;gr.s=s0;logTrunc(L);const r2=A[k].apply(A,args);logTrunc(L);
     stat.calls++;stat.porMetodo[k]=(stat.porMetodo[k]||0)+1;
     if(ser(r1)!==ser(r2)){stat.noRep++;stat.noRepM[k]=(stat.noRepM[k]||0)+1;}
     else{ // permutada
      st.q=q0;gr.s=s0;const pt=perturba(g,1-me);if(pt&&pt.distinto){stat.perm++;let r3;try{r3=A[k].apply(A,args);}finally{restaura(g,1-me,pt);}logTrunc(L);
       if(ser(r3)!==ser(r1))viol('H2 INFORMACIÓN OCULTA',`J${me+1} ${k}: la decisión cambia al permutar la mano/mazo/apartadas del rival (${ser(r1).slice(0,50)} → ${ser(r3).slice(0,50)})`);}
      else if(pt)restaura(g,1-me,pt);
      st.q=q0;gr.s=(s0+0x1234567)>>>0;stat.dados++;const r4=A[k].apply(A,args);logTrunc(L);
      if(ser(r4)!==ser(r1)){stat.dadosSens[k]=(stat.dadosSens[k]||0)+1;if(!AZAR.has(k))viol('H2 DADOS',`J${me+1} ${k}: la decisión depende del estado del generador de dados (¿predice los dados?)`);}}
     st.q=q1;gr.s=s1;g.log.length=Math.max(g.log.length,L1);return r1;}finally{busy=false;}};}
   return W;});
 P.runBattle=function(){g=this;for(const [nn,o] of [[a,0],[b,1]]){const f=files.find(x=>x.startsWith(nn));const d=JSON.parse(fs.readFileSync(path.join(__dirname,'..','data',f),'utf8'));
   const reg=d.regiment&&d.regiment.length?d.regiment[(seed+o)%d.regiment.length].n:null,enh=d.enh&&d.enh.length?d.enh[(seed*3+o)%d.enh.length].n:null;this.regimentPick=this.regimentPick||[null,null];this.enhPick=this.enhPick||[null,null];this.regimentPick[o]=reg;this.enhPick[o]=enh;this._curOwner=o;try{require('../engine/manual/'+nn+'.js')(this,o);}catch(e){viol('MANUAL',`${nn}: ${e.message}`);}this._curOwner=undefined;}
   return origRun.call(this);};
 let res;try{res=SIM.run(seed,files.find(x=>x.startsWith(a)),files.find(x=>x.startsWith(b)),false,{agents:wr,deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{if(gh){x.cfg.gh=1+(seed%12);x.cfg.W=60;x.cfg.H=44;}}});}finally{P.runBattle=origRun;}
 return res;}
function suite(N,mut){const stat={on:true,calls:0,noRep:0,noRepM:{},perm:0,dados:0,dadosSens:{},porMetodo:{}};const nums=files.map(f=>f.slice(0,2));let n=0;const hs=[];
 for(let i=0;n<N;i++){for(const gh of [false,true]){if(n>=N)break;const seed=5000+n;const a=nums[(i*3)%nums.length],b=nums[(i*7+11)%nums.length];
   try{const r=juega(a,b,seed,gh,stat,mut);hs.push([a,b,gh,r.vp.join('-')]);}catch(e){viol('CRASH',`${a} vs ${b} ${gh?'GH':'SH'}: ${e.message} ${(e.stack||'').split('\n')[1]}`);}n++;}}
 return{stat,hs};}
function selftest(){const out=[];
 out.push(['estático sano: sin referencias a zonas ocultas',estatico().length===0]);
 out.push(['estático detecta la mano del rival',estatico("A.x=(g)=>g.hand[1-me].length;\n").length>0]);
 out.push(['estático detecta el estado del generador',estatico("A.x=(g)=>g.rng.s%2;\n").length>0]);
 out.push(['estático detecta el mazo',estatico("A.x=(g)=>g.deck[0][0];\n").length>0]);
 const prueba=(nombre,esp,mut,n)=>{V.length=0;suite(n||6,mut);out.push([nombre,V.some(v=>v.startsWith(esp))]);V.length=0;};
 V.length=0;{const r=suite(4);out.push(['sano: sin violaciones en 4 partidas',V.length===0&&r.stat.calls>0]);if(V.length)console.log(V.slice(0,5).join('\n'));V.length=0;}
 prueba('IA que mira la mano del rival detectada (H2)','H2 INFORMACI',(W,me,G)=>{for(const k of ['decide','choose']){const o=W[k];if(!o)continue;W[k]=function(...a){const r=o.apply(this,a);const g=G();const h=g&&g.hand&&g.hand[1-me];if(h&&h.length&&typeof r==='boolean')return String(h[0]||'').length%2?!r:r;if(h&&h.length&&typeof r==='string'&&a[2]&&a[2].length>1)return a[2][String(h[0]||'').length%a[2].length];return r;};}},10);
 prueba('IA que predice los dados detectada (H2)','H2 DADOS',(W,me,G)=>{const o=W.decide;W.decide=function(...a){const r=o.apply(this,a);const g=G();return g&&g.rng.s%2===0?!r:r;};},6);
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||24);
 for(const l of estatico())viol('H1 ESTÁTICO',l);
 const t0=Date.now();const {stat,hs}=suite(N);
 // H3 transparencia: partida con instrumento apagado = partida con instrumento encendido
 const chk=hs.slice(0,3);for(const [a,b,gh,vp] of chk){const s2={on:false,calls:0,noRep:0,noRepM:{},perm:0,dados:0,dadosSens:{},porMetodo:{}};const idx=hs.findIndex(h=>h[0]===a&&h[1]===b&&h[2]===gh);const seed=5000+idx;const r=juega(a,b,seed,gh,s2);if(r.vp.join('-')!==vp)viol('H3 TRANSPARENCIA',`${a} vs ${b} ${gh?'GH':'SH'}: con el instrumento ${vp} y sin él ${r.vp.join('-')}`);}
 if(stat.calls&&stat.noRep/stat.calls>0.2)viol('H3 TRANSPARENCIA',`${(100*stat.noRep/stat.calls).toFixed(0)} % de las decisiones no se repiten al volver a llamarlas (${Object.keys(stat.noRepM).join(', ')}): la comparación pierde potencia`);
 console.log(`Oráculo 44: ${N} partidas IA contra IA (Spearhead con cartas y General's Handbook, niveles medio y difícil, ambos con manual), ${stat.calls} decisiones del agente repetidas, ${stat.perm} con la información oculta del rival permutada de verdad, ${stat.dados} con el estado de los dados cambiado, ${stat.noRep} no repetibles (excluidas); ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log(`Métodos medidos: ${Object.entries(stat.porMetodo).map(([k,v])=>k+':'+v).join(', ')}`);console.log(`Métodos que dependen del estado de los dados (colocación aleatoria declarada): ${Object.entries(stat.dadosSens).map(([k,v])=>k+':'+v).join(', ')||'ninguno'}`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
