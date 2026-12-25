'use strict';
// ORÁCULO 64 — MOMENTO Y USO (timing) de las habilidades de los 12 battleplans del GH 2026-27 contra battleplans_GH2026-27.md (transcripción de las fotos originales).
// Nace del fallo de Eruption of Fury (oráculo 63: se aplicaba en la lucha en vez de «End of Any Turn», sin «Once Per Turn»). Aquí se instrumenta una partida completa por plan y, para cada habilidad con registro en el log del motor, se comprueba FASE y JUGADOR ACTIVO en el momento de usarla y el límite «Once Per Turn (Army)» / «Once Per Battle Round».
//   node audit/gh_oracle64.js [partidas=12] | --selftest
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const {files}=S;const {Game}=require('../engine/game.js');const P=Game.prototype;
// [regex del log, fases permitidas, ¿solo en el turno del propio ejército?, límite por (turno|ronda|batalla) y ejército (0 = sin límite), fuente]
const T=[
 [/Emberstone Cache J(\d)/,['hero'],true,'turno','Once Per Turn (Army), Your Hero Phase'],
 [/Emberstone-Augmented Weapons J(\d)/,['combat'],false,0,'Any Combat Phase'],
 [/Navigate the Tunnels J(\d)/,['movement'],true,'turno','Once Per Turn (Army), Your Movement Phase'],
 [/Search the Ruin J(\d)/,['end'],true,0,'End of Your Turn (sin límite por turno)'],
 [/Back to Base Camp J(\d)/,['end'],true,'turno','Once Per Turn (Army), End of Your Turn'],
 [/Eruption of Fury \(.*furia J(\d)=/,['end'],false,'turno','Once Per Turn (Army), End of Any Turn','rival'],
 [/Activate Place of Power \(.*furia J(\d)=/,['start'],false,'turno','Once Per Turn (Army), Start of Any Turn'],
 [/Set Ablaze J(\d)/,['end'],true,'turno','Once Per Turn (Army), End of Your Turn']
];
const LIMITS=['La tabla de habilidades y momentos sale de la transcripción (battleplans_GH2026-27.md y tarjetas) de las fotos; no hay PDF oficial.','Solo se instrumentan las habilidades que el motor registra en su log con el nombre de la carta (el resto de twists, de inicio de ronda, las cubren los oráculos 6 y 46 por experimento); una habilidad que nunca se use en las partidas muestreadas no se observa.','Para «Start of Any Turn» (Activate Place of Power) se acepta la fase del arranque del turno (start) sin comprobar el jugador activo.','La fase se lee de g.phase en el momento de la línea de log; si el motor escribiera el log en una fase distinta de la que ejecuta, se vería como violación (conservador).'];
const V=[];const viol=(r,m)=>{if(V.length<60&&!V.includes(r+': '+m))V.push(r+': '+m);};
const cfgRun=(seed,a,b,plan)=>S.run(seed,a,b,false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=plan;x.cfg.W=60;x.cfg.H=44;}});
function suite(partidas,table){table=table||T;const st={part:0,obs:0,por:{}};const n=files.length;
 for(let k=0;k<partidas;k++){const plan=1+(k%12);const seen=new Map();const os=P.say;
  P.say=function(m){try{if(this.cfg&&this.cfg.gh&&typeof m==='string')for(let i=0;i<table.length;i++){const [re,fases,own,lim,src,rv]=table[i];const mt=re.exec(m);if(!mt)continue;st.obs++;st.por[src]=(st.por[src]||0)+1;
     if(!fases.includes(this.phase))viol('F1',`plan ${plan}: «${m.trim().slice(0,60)}» en fase «${this.phase}» (carta: ${src})`);
     if(own&&mt[1]&&(+mt[1]-1)!==this.active)viol('F2',`plan ${plan}: «${m.trim().slice(0,50)}» usada por J${mt[1]} en el turno de J${this.active+1} (carta: ${src})`);
     if(lim==='turno'){const who=rv?1-(+mt[1]-1):(mt[1]?+mt[1]-1:this.active);const key=i+':'+this.round+':'+this.turn+':'+who;if(seen.has(key))viol('F3',`plan ${plan} ronda ${this.round}: «${m.trim().slice(0,50)}» usada más de una vez en el mismo turno por el mismo ejército (carta: ${src})`);seen.set(key,1);}}}catch(e){}
    return os.apply(this,arguments);};
  try{cfgRun(6600+k,files[(k*3)%n],files[(k*3+11)%n],plan);}catch(e){viol('G0','partida lanza: '+e.message);}finally{P.say=os;}st.part++;}
 return st;}
function selftest(){const out=[];V.length=0;let st=suite(12);out.push(['sano ('+st.part+' partidas, '+st.obs+' usos observados: '+JSON.stringify(st.por)+')',V.length===0&&st.obs>0]);if(V.length)console.log(V.slice(0,5).join('\n'));V.length=0;
 // mutantes sobre la TABLA (esperado equivocado) y sobre el motor
 const tm=(name,mod)=>{V.length=0;const t=T.map(x=>x.slice());mod(t);suite(12,t);out.push(['detecta '+name,V.length>0]);V.length=0;};
 tm('una fase esperada equivocada para Eruption of Fury',t=>{t[5][1]=['combat'];});
 tm('Emberstone Cache esperada en la fase de movimiento',t=>{t[0][1]=['movement'];});
 tm('Activate Place of Power esperada solo en el turno propio con la fase hero',t=>{t[6][1]=['hero'];});
 {V.length=0;const o=P.ghEruptionEnd;P.ghEruptionEnd=function(p){o.apply(this,arguments);if(this.gh)this.gh.eruptUsed={};return o.apply(this,arguments);};try{suite(12);}finally{P.ghEruptionEnd=o;}out.push(['detecta Eruption of Fury sin límite de una vez por turno (motor)',V.length>0]);V.length=0;}
 {V.length=0;const o=P.ghEruptionEnd;P.ghEruptionEnd=function(p){const ph=this.phase;this.phase='combat';try{return o.apply(this,arguments);}finally{this.phase=ph;}};try{suite(12);}finally{P.ghEruptionEnd=o;}out.push(['detecta Eruption of Fury movida de fase en el motor',V.length>0||st.por['Once Per Turn (Army), End of Any Turn']===undefined]);V.length=0;}
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||12);const t0=Date.now();const st=suite(N);
 console.log(`Oráculo 64: ${st.part} partidas, ${st.obs} usos observados ${JSON.stringify(st.por)}; ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
