'use strict';
// ORÁCULO 43 — ROBUSTEZ ANTE RESPUESTAS MAL FORMADAS (guardados corruptos, versiones antiguas, fallos de la interfaz).
// La app reconstruye la partida rehaciéndola con la lista de respuestas guardada; una respuesta inválida no debe romper la partida ni dar ventaja ilegal.
//   F1 A (agente humano, pruebas unitarias): para CADA método de decisión del agente humano y ~45 respuestas hostiles (índices negativos/fuera de rango/decimales/NaN/cadenas/objetos/duplicados/listas vacías…) el resultado es siempre un valor VÁLIDO de su dominio: miembro de la lista ofrecida, subconjunto sin repetidos y con tamaño ≤ n, número dentro de [mín,máx], movimiento con tipo válido y destino finito, punto {x,y}, booleano
//   F2 A respuestas VÁLIDAS siguen funcionando igual (la normalización no cambia lo legítimo)
//   F3 B (partidas completas en el paquete de la app): una respuesta hostil en cualquier decisión no lanza excepciones, el resultado es determinista (dos ejecuciones iguales), la partida puede continuar ≥10 decisiones más con respuestas válidas y el estado visible sigue sano (coordenadas finitas dentro del tablero, modelos ≤ tamaño inicial)
//   node audit/gh_oracle43.js [decisiones=45]     node audit/gh_oracle43.js --selftest
const path=require('path');const O30=require('./gh_oracle30.js');const H=require('../engine/human.js');
const V=[];const viol=(r,m)=>{if(V.length<150&&!V.includes(`${r}: ${m}`))V.push(`${r}: ${m}`);};
const LIMITS=['La normalización decide un valor válido y determinista para una respuesta inválida (primera opción, «no mover», punto inválido que el motor vuelve a pedir); no se declara cuál es la «correcta» porque una respuesta inválida no tiene intención conocida: solo se exige que sea segura y reproducible.',
 'Las pruebas unitarias (F1/F2) usan unidades y listas sintéticas y cubren los 24 métodos de decisión del agente humano; las partidas (F3) cubren las decisiones que salen en 3 parejas de ejércitos y los primeros pasos, no todas las decisiones raras del juego.',
 'Una respuesta de tipo «punto» inválida se traduce a un punto {NaN,NaN}: el motor la rechaza como posición no válida y vuelve a pedirla (comportamiento ya existente de «Posición no válida»); si algún consumidor de moveDest/retreatDest no validara el punto sería una vía de fallo que F3 detectaría solo si el escenario sale en las partidas probadas.',
 'No se prueba la interfaz (app.js) enviando mal las respuestas: la UI solo envía respuestas bien formadas; este oráculo protege el motor frente a guardados manipulados, versiones antiguas o fallos de la UI.'];
// ---------- F1/F2: agente humano ----------
const mkU=(id,o,x,y)=>({id,name:'U'+id,owner:o,n0:3,r:0.5,shape:null,models:[{x,y,r:0.5},{x:x+1,y:y,r:0.5},{x:x+2,y,r:0.5}]});
const U=[0,1,2,3].map(i=>mkU(i+1,i%2,10+i,10));
const fakeG={pickable:l=>l,centroid:u=>({x:u.models[0].x,y:u.models[0].y}),inCombat:u=>u.id===2};
const BAD=[-1,0,1,2,99,3.7,1.5,NaN,Infinity,-Infinity,null,undefined,'x','1','auto','',true,false,{},{a:1},[],[0],[0,0,0,0,0,0],[99],[-1],[NaN],[null],['0'],[1,1,1],[0,1,2,3],{kind:'zzz'},{kind:'normal'},{kind:'normal',dest:null},{kind:'normal',dest:{x:NaN,y:1}},{kind:'normal',dest:{x:'a',y:1}},{kind:'run',dest:{x:Infinity,y:0}},{kind:'retreat',dest:{x:5,y:5}},{kind:'none'},{x:'a',y:1},{x:Infinity,y:0},{x:1,y:null},{x:1e9,y:-1e9},{x:1,y:2},[2,0],[1,1]];
const clone=x=>x===undefined?undefined:(typeof x==='number'&&!isFinite(x)?x:JSON.parse(JSON.stringify(x)));
const isMember=(v,l)=>l.includes(v);
const uniq=a=>new Set(a).size===a.length;
const TESTS=[ // [nombre, llamada(agente), validador(valor, ctx)]
 ['decide',h=>h.decide(fakeG,'x',{}),(v,b)=>v===(b===true)],
 ['goFirst',h=>h.goFirst(fakeG),(v,b)=>v===(b===true)],
 ['choose',h=>h.choose(fakeG,'x',['a','b','c'],{}),v=>isMember(v,['a','b','c'])],
 ['pickUnits (n=2)',h=>h.pickUnits(fakeG,0,U,2,'x'),v=>Array.isArray(v)&&v.every(u=>U.includes(u))&&uniq(v)&&v.length<=2],
 ['pickUnits (n=1)',h=>h.pickUnits(fakeG,0,U,1,'x'),v=>Array.isArray(v)&&v.every(u=>U.includes(u))&&uniq(v)&&v.length<=1],
 ['pickTarget',h=>h.pickTarget(fakeG,U[0],U,'x'),v=>U.includes(v)],
 ['shootTarget',h=>h.shootTarget(fakeG,U[0],U),v=>U.includes(v)],
 ['fightTarget',h=>h.fightTarget(fakeG,U[0],U),v=>U.includes(v)],
 ['pickFighter',h=>h.pickFighter(fakeG,U),v=>U.includes(v)],
 ['splitTargets',h=>h.splitTargets(fakeG,U[0],'ranged',U[1],[U[2],U[3]]),v=>Array.isArray(v)&&v.length<=1&&v.every(u=>[U[2],U[3]].includes(u))],
 ['splitCounts',h=>h.splitCounts(fakeG,U[0],'ranged',U[1],0,1,[{w:{n:'arma'},min:2,max:5}]),v=>Array.isArray(v)&&v.length===1&&Number.isInteger(v[0])&&v[0]>=2&&v[0]<=5],
 ['chargeTarget',h=>h.chargeTarget(fakeG,U[0],[U[1],U[2]]),v=>v===null||[U[1],U[2]].includes(v)],
 ['moveOrder (sin combate)',h=>h.moveOrder(fakeG,U[0]),v=>v&&['none','normal','run'].includes(v.kind)&&(v.kind==='none'||(Number.isFinite(v.dest&&v.dest.x)&&Number.isFinite(v.dest&&v.dest.y)))],
 ['moveOrder (en combate)',h=>h.moveOrder(fakeG,U[1]),v=>v&&['none','normal','run','retreat'].includes(v.kind)&&(v.kind==='none'||(Number.isFinite(v.dest&&v.dest.x)&&Number.isFinite(v.dest&&v.dest.y)))],
 ['moveDest',h=>h.moveDest(fakeG,U[0],0),v=>ptOk(v)],
 ['retreatDest',h=>h.retreatDest(fakeG,U[0]),v=>ptOk(v)],
 ['deployPoint',h=>h.deployPoint(fakeG,U[0],0),v=>ptOk(v)],
 ['relicPoint',h=>h.relicPoint(fakeG,0,'x',0,{}),v=>ptOk(v)],
 ['terrainPoint',h=>h.terrainPoint(fakeG,0,'large',0),v=>ptOk(v)],
 ['hopPoint',h=>h.hopPoint(fakeG,U[0],6,0),v=>ptOk(v)],
 ['pickCasualty',h=>h.pickCasualty(fakeG,U[0],'x'),v=>v==='auto'||(Number.isInteger(v)&&v>=0&&v<3)],
 ['chooseProfile',h=>h.chooseProfile(fakeG,U[0],['a','b'],null),v=>['a','b'].includes(v)],
 ['useDestiny',h=>h.useDestiny(fakeG,'hit',2,[3,4,5]),v=>v===null||(Array.isArray(v)&&v.length===2&&uniq(v)&&v.every(i=>Number.isInteger(i)&&i>=0&&i<3))],
 ['discardCards',h=>h.discardCards(fakeG,0,['a','b','c']),v=>Array.isArray(v)&&v.every(c=>['a','b','c'].includes(c))&&uniq(v)]];
function ptOk(v){return v&&typeof v==='object'&&((Number.isFinite(v.x)&&Number.isFinite(v.y))||(Number.isNaN(v.x)&&Number.isNaN(v.y)));}
function parteA(mk,ctx){let n=0;for(const [nombre,call,ok] of TESTS){for(const b of BAD){const session={answers:[clone(b)],n:0};const h=mk(session);let v,err=null;try{v=call(h);}catch(e){err=e;}n++;
   if(err){viol('F1 AGENTE',`${ctx}${nombre}: la respuesta ${JSON.stringify(b)} lanza «${String(err.message).slice(0,60)}»`);continue;}
   if(!ok(v,b))viol('F1 AGENTE',`${ctx}${nombre}: la respuesta ${JSON.stringify(b)===undefined?'undefined':JSON.stringify(b)} da un valor inválido (${safe(v)})`);}}
 // F2: respuestas válidas conservan su significado
 const val=(call,a)=>{const session={answers:[a],n:0};return call(mk(session));};
 const chk=(c,esp,nombre)=>{n++;let v;try{v=c();}catch(e){viol('F2 VÁLIDAS',`${ctx}${nombre}: lanza ${e.message}`);return;}if(JSON.stringify(v)!==JSON.stringify(esp))viol('F2 VÁLIDAS',`${ctx}${nombre}: respuesta válida da ${safe(v)} en vez de ${safe(esp)}`);};
 chk(()=>val(h=>h.choose(fakeG,'x',['a','b','c'],{}),2),'c','choose índice válido');
 chk(()=>val(h=>h.decide(fakeG,'x',{}),true),true,'decide true');chk(()=>val(h=>h.decide(fakeG,'x',{}),false),false,'decide false');
 chk(()=>val(h=>h.pickUnits(fakeG,0,U,2,'x'),[1,3]).map(u=>u.id),[2,4],'pickUnits [1,3]');
 chk(()=>val(h=>h.chargeTarget(fakeG,U[0],[U[1],U[2]]),2),U[2],'chargeTarget 2');chk(()=>val(h=>h.chargeTarget(fakeG,U[0],[U[1],U[2]]),0),null,'chargeTarget 0');
 chk(()=>val(h=>h.moveOrder(fakeG,U[0]),{kind:'run',dest:{x:3,y:4}}),{kind:'run',dest:{x:3,y:4}},'moveOrder run');
 chk(()=>val(h=>h.moveOrder(fakeG,U[1]),{kind:'retreat',dest:{x:3,y:4}}),{kind:'retreat',dest:{x:3,y:4}},'moveOrder retirada en combate');
 chk(()=>val(h=>h.deployPoint(fakeG,U[0],0),{x:7.5,y:2}),{x:7.5,y:2},'deployPoint');
 chk(()=>val(h=>h.pickCasualty(fakeG,U[0],'x'),2),2,'pickCasualty 2');chk(()=>val(h=>h.pickCasualty(fakeG,U[0],'x'),'auto'),'auto','pickCasualty auto');
 chk(()=>val(h=>h.useDestiny(fakeG,'hit',2,[3,4,5]),[0,2]),[0,2],'useDestiny');chk(()=>val(h=>h.discardCards(fakeG,0,['a','b','c']),[0,2]),['a','c'],'discardCards');
 chk(()=>val(h=>h.splitCounts(fakeG,U[0],'ranged',U[1],0,1,[{w:{n:'arma'},min:2,max:5}]),3),[5],'splitCounts');
 return n;}
const safe=v=>{try{const s=JSON.stringify(v,(k,x)=>x&&x.models&&x.name?('unidad '+x.name):(typeof x==='number'&&!isFinite(x)?String(x):x));return s===undefined?'undefined':s.slice(0,70);}catch(e){return String(v);}};
// ---------- F3: partidas ----------
const sig=r=>JSON.stringify({d:r.done,n:r.need,v:r.vp,l:(r.log||[]).length});
function sano(snap,ctx,W,Hh){if(!snap||!snap.units)return;for(const u of snap.units){if(!u.m)continue;for(const m of u.m){if(!Number.isFinite(m[0])||!Number.isFinite(m[1])){viol('F3 ESTADO',`${ctx}: modelo de ${u.name} con coordenadas no finitas`);return;}if(m[0]<-1||m[1]<-1||m[0]>W+1||m[1]>Hh+1){viol('F3 ESTADO',`${ctx}: modelo de ${u.name} fuera del tablero (${m[0].toFixed(1)}, ${m[1].toFixed(1)})`);return;}}if(u.n!==undefined&&u.m.length>u.n){viol('F3 ESTADO',`${ctx}: ${u.name} tiene ${u.m.length} modelos y su tamaño inicial es ${u.n}`);return;}}}
const MALAS={list:[-1,99,null,'x',1.5,NaN,{a:1},[0]],yn:['si',null,0,{},[true]],units:[[99],[-1],[0,0,0,0,0,0],'a',null,[NaN],{}],move:[{kind:'zzz'},{kind:'normal',dest:{x:NaN,y:1}},{kind:'normal',dest:{x:-50,y:999}},{kind:'run'},null,'x',{kind:'normal',dest:null},{}],tap:[{x:'a',y:1},null,{x:1e9,y:-1e9},{x:NaN,y:NaN},undefined,{},'x'],casualty:[99,'x',-1,null,undefined,{}]};
function parteB(AOS,N,ctx,pares,mutW){let n=0,casos=0;const rt={};
 for(const [a,b,seat,gh] of pares){const o={nnA:a,nnB:b,seed:88,seat,gh,levelA:'medium',levelB:'medium'};const rnd=O30.rngf(11);const W=gh?60:30,Hh=gh?44:22;const answers=[];let r=AOS.playHuman(o,answers);let k=0,reint=0,ult=null;
  while(r.need&&k<N){const d=r.need;const x=O30.respuesta(d,rnd,W,Hh,reint,r.snap);const tx=d.type+'|'+d.text;if(d.type==='tap'){if(tx===ult)reint++;else reint=0;ult=tx;}else{reint=0;ult=null;}if(d.type==='tap'&&reint>40)break;
   const lista=MALAS[d.type];if(lista&&(k%3===0)){const bads=[];for(let j=0;j<3;j++)bads.push(lista[Math.floor(rnd()*lista.length)]);
    for(const bad of bads){casos++;const t=answers.concat([bad]);const lbl=`${ctx}${a}v${b} decisión ${k} (${d.type}) con ${safe(bad)}`;let r1,r2,e1=null;try{r1=AOS.playHuman(o,t);r2=AOS.playHuman(o,t);}catch(e){e1=e;}
     if(e1){viol('F3 PARTIDA',`${lbl}: lanza «${String(e1.message).slice(0,70)}»`);continue;}
     if(sig(r1)!==sig(r2))viol('F3 PARTIDA',`${lbl}: dos ejecuciones dan resultados distintos`);
     sano(r1.snap,lbl,W,Hh);
     // continuar con respuestas válidas
     let t2=t.slice(),rr=r1,c=0;try{while(rr.need&&c<10){t2.push(O30.respuesta(rr.need,rnd,W,Hh,0,rr.snap));rr=AOS.playHuman(o,t2);c++;}}catch(e){viol('F3 PARTIDA',`${lbl}: la partida falla al continuar (${String(e.message).slice(0,70)})`);continue;}
     sano(rr.snap,lbl+' (10 decisiones después)',W,Hh);rt[d.type]=(rt[d.type]||0)+1;}}
   answers.push(x);r=AOS.playHuman(o,answers);k++;n++;}}
 return{n,casos,rt};}
function selftest(){const out=[];const base=s=>H.makeHuman(s,0,null);
 V.length=0;parteA(base,'');out.push(['agente sano: sin violaciones',V.length===0]);if(V.length)console.log(V.slice(0,6).join('\n'));
 const mutar=(nombre,esp,fn)=>{V.length=0;parteA(s=>{const h=base(s);fn(h,s);return h;},'m ');out.push([nombre,V.some(v=>v.startsWith(esp))]);};
 mutar('pickUnits sin tope ni únicos detectado (F1)','F1',(h,s)=>{h.pickUnits=function(g,o,l,n,nm){const a=s.answers[0];return (Array.isArray(a)?a:[a]).map(i=>l[i]).filter(Boolean);};});
 mutar('pickFighter sin normalizar detectado (F1)','F1',(h,s)=>{h.pickFighter=function(g,l){return l[s.answers[0]];};});
 mutar('moveOrder crudo detectado (F1)','F1',(h,s)=>{h.moveOrder=function(){return s.answers[0];};});
 mutar('punto crudo (null) detectado (F1)','F1',(h,s)=>{h.deployPoint=function(){const a=s.answers[0];return a;};});
 mutar('chargeTarget que lanza detectado (F1)','F1',(h,s)=>{h.chargeTarget=function(g,u,ts){const a=s.answers[0];return ts[a-1].x?null:null;};});
 mutar('respuesta válida alterada detectada (F2)','F2',(h,s)=>{const o=h.choose;h.choose=function(g,n,l,c){return l[0];};});
 mutar('decide con cadena truthy detectado (F1)','F1',(h,s)=>{h.decide=function(){return !!s.answers[0];};});
 // F3: mutante del paquete
 V.length=0;{const A=O30.cargar();const f=A.playHuman;A.playHuman=function(o,a){if(a.some(x=>x===null))throw new Error('boom');return f.call(this,o,a);};parteB(A,12,'m ',[['06','20',1,1]]);}out.push(['partida que lanza con respuesta nula detectada (F3)',V.some(v=>/F3/.test(v))]);
 V.length=0;{const A=O30.cargar();const f=A.playHuman;let c=0;A.playHuman=function(o,a){const r=f.call(this,o,a);if(r.snap&&r.snap.units&&r.snap.units[0]&&r.snap.units[0].m&&r.snap.units[0].m[0]&&a.some(x=>x&&x.x===1e9))r.snap.units[0].m[0][0]=NaN;return r;};parteB(A,40,'m ',[['06','20',1,1]]);}out.push(['estado con coordenadas NaN tras respuesta hostil detectado (F3)',V.some(v=>/F3/.test(v))]);
 V.length=0;
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||45);const nA=parteA(s=>H.makeHuman(s,0,null),'');const AOS=O30.cargar();const pares=[['06','20',1,1],['15','19',0,1],['03','09',0,0]];const b=parteB(AOS,N,'',pares);
 console.log(`Oráculo 43: ${TESTS.length} métodos del agente humano × ${BAD.length} respuestas hostiles + válidas (${nA} llamadas); ${b.casos} respuestas hostiles inyectadas en partidas completas (${b.n} decisiones recorridas; por tipo: ${Object.entries(b.rt).map(([k,v])=>k+':'+v).join(', ')}), cada una seguida de 10 decisiones válidas más.`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
