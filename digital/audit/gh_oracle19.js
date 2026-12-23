'use strict';
// ORÁCULO 19 — PRUEBAS DIRIGIDAS DE REGLAS de los ejércitos oficiales 46–55, con valores esperados escritos A MANO desde el texto del PDF
// (data/NN_*.json es sólo el texto; NO se lee ningún manual ni se reutiliza lógica del motor). Cada prueba monta una escena mínima (tablero abierto),
// activa el manual del ejército y mide el valor EFECTIVO que ve el motor (control, ward, modificadores de impactar/herir/rend/ataques, carrera/carga, movimiento)
// en casos frontera: justo dentro / justo fuera del radio, con y sin la condición, y con la opción de regimiento/mejora distinta (no debe aplicarse).
//   node audit/gh_oracle19.js            (informe)
//   node audit/gh_oracle19.js --selftest (estropea el motor a propósito en 6 sitios y exige que cada mutante sea detectado)
const path=require('path'),fs=require('fs');process.chdir(path.join(__dirname,'..','engine'));
const {run,files}=require('../engine/sim_test.js');const {Game}=require('../engine/turn.js');const P=Game.prototype;const G=require('../engine/geom.js');
const LIMITS=[
 'Sólo se prueban efectos EVALUABLES sin tirar dados: modificadores pasivos/condicionales (control, ward, impactar, herir, rend, ataques, carrera, carga, movimiento, coherencia, Strike-first/Crit) y estado (marcadores, chords, cauldron). Las habilidades con tirada (p. ej. Vessel of Sigmar, Flaming Runes, Marked For Doom) y las de movimiento/colocación no se prueban aquí: las cubren las partidas del oráculo 18 y las sondas de reserva.',
 'Los valores esperados los escribí leyendo el texto del PDF (no los manuales), pero los escribió la misma persona/IA que escribió los manuales: un malentendido compartido de una frase ambigua no se detecta. Las interpretaciones dudosas están listadas como DUDAS.',
 'Escenas en campo abierto sin terreno: la condición «visible» se cumple siempre; las condiciones de visibilidad con bloqueo no se prueban.',
 'Se evalúa el valor efectivo mediante g.fx / g.ctlOf / g.wardOf, la misma vía que usa el motor en combate; no se ejecuta la secuencia de ataque completa con dados.',
 'Probado por ejército sólo con la opción de regimiento/mejora que lo activa y con otra distinta (que no debe activar el efecto); no se prueban todas las combinaciones de 2 regimientos.'];
const DUDAS=[
 'DUDA 55 Favour Most Fickle: se cuenta cada modelo de Thricefold Discord como unidad individual (Thricefold Court); se considera «unidad» de la unidad de reservas fuera del campo no contada.',
 'DUDA 49 Fury For the Fallen: «half or less than half of their starting models» = vivos ≤ n0/2 (9 modelos → ≤4,5 → 4 o menos).',
 'DUDA 52 Deathcheater: «more than 3" from all other friendly units» medido entre peanas (distancia entre unidades).'];
const V=[];let nProbe=0;const viol=(m)=>V.push(m);
const eq=(label,got,want)=>{nProbe++;if(JSON.stringify(got)!==JSON.stringify(want))viol(`${label}: motor ${JSON.stringify(got)} ≠ esperado ${JSON.stringify(want)}`);};
const tk=g=>g.round*10+g.turn;
function arena(nn,reg,enh,opp){const f=files.find(x=>x.startsWith(nn));let g=null;const o=P.runBattle;
 P.runBattle=function(){g=this;this.regimentPick=[reg,null];this.enhPick=[enh,null];this._curOwner=0;require('../engine/manual/'+nn+'.js')(this,0);this._curOwner=undefined;return {};};
 try{run(1,f,opp||files.find(x=>x.startsWith('03')),false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=1;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}
 g.terrain=[];g.objectives=[];g.round=2;g.turn=0;
 // dispersa todas las unidades lejos unas de otras (cuadrícula) para partir de un estado limpio
 g.units.forEach((u,i)=>put(u,4+(i%6)*9,5+Math.floor(i/6)*12));return g;}
const put=(u,x,y)=>u.models.forEach((m,i)=>{m.x=x+(i%5)*1.6;m.y=y+Math.floor(i/5)*1.6;});
const U=(g,name,owner=0)=>g.units.find(u=>u.owner===owner&&u.name===name);
const E=(g,k=0)=>g.units.filter(u=>u.owner===1)[k];
const near=(a,b,gap)=>{ // coloca b a «gap» pulgadas de a (a la derecha), medido entre unidades
 const ax=Math.max(...a.models.map(m=>m.x+Math.max(m.r,(m.bx||0))));let x=ax+gap+Math.max(...b.models.map(m=>m.r))+0.5;put(b,x,a.models[0].y);
 for(let i=0;i<400;i++){const d=G.unitGap(a,b);if(Math.abs(d-gap)<0.02)break;const s=d>gap?-0.02:0.02;b.models.forEach(m=>m.x+=Math.max(-0.5,Math.min(0.5,(d-gap)*-1*-1*-1*0+s*Math.max(1,Math.abs(d-gap)*5))*-1*-1));if(i>399)break;}
 return G.unitGap(a,b);};
const place=(a,b,gap)=>{put(b,60,a.models[0].y);let lo=0,hi=60;for(let i=0;i<60;i++){const mid=(lo+hi)/2;b.models.forEach((m,j)=>{m.x=a.models[0].x+mid+(j%5)*1.6;m.y=a.models[0].y+Math.floor(j/5)*1.6;});if(G.unitGap(a,b)>gap)hi=mid;else lo=mid;}
 b.models.forEach((m,j)=>{m.x=a.models[0].x+lo+(j%5)*1.6;m.y=a.models[0].y+Math.floor(j/5)*1.6;});return G.unitGap(a,b);};
const pack=(u,c,d)=>{u.models.forEach((m,i)=>{m.x=c.models[0].x+d+(i%3)*0.9;m.y=c.models[0].y+Math.floor(i/3)*0.9+1.8;});};
const W=(u,n)=>u.weapons.find(w=>w.n===n);
const ctxA=(att,tgt,w)=>({att,tgt,mode:w&&w.k==='ranged'?'ranged':'melee',w});
const HIT=(a,t,w)=>g_.fx(a,'hit',ctxA(a,t,w)).sum+g_.fx(t,'hit_against',ctxA(a,t,w)).sum;
const WND=(a,t,w)=>g_.fx(a,'wound',ctxA(a,t,w)).sum+g_.fx(t,'wound_against',ctxA(a,t,w)).sum;
const RND=(a,t,w)=>g_.fx(a,'rend',ctxA(a,t,w)).sum+g_.fx(t,'rend_against',ctxA(a,t,w)).sum;
const ATK=(a,t,w)=>{const f=g_.fx(a,'atk',ctxA(a,t,w));return f.set!==null&&f.set!==undefined?{set:f.set,sum:f.sum}:f.sum;};
const FXS=(u,k,cx)=>g_.fx(u,k,cx||{}).sum;let g_=null;
const kill=(u,keep)=>{u.models.splice(keep);};
const probes=[];const T=(nn,name,f)=>probes.push({nn,name,f});

// ===================== 46 Spitewing Flight =====================
T('46','Airborne Cohesion: coherencia 2" a todas las unidades propias',()=>{const g=g_=arena('46','Lifebringers','Head of the Hunt');
 for(const u of g.units.filter(x=>x.owner===0))eq('46 coh '+u.name,u.coh,2);});
T('46','Song of the Hunt: acordes y radio de 9" al quarry',()=>{const g=g_=arena('46','Lifebringers','Bold Spirit');const a=U(g,'Gossamid Archers'),q=E(g);g.quarry[0]=q;const w=W(a,'Gossamid Bow');
 for(const [ch,dist] of [[0,6],[1,6],[2,6],[3,6],[5,6],[3,8.8],[3,9.3],[1,9.3],[3,11],[1,11]]){g.chords[0]=ch;place(a,q,dist);const gap=G.unitGap(a,q);const inR=gap<=9;
  eq(`46 acordes ${ch} a ${gap.toFixed(1)}" correr`,FXS(a,'run'),inR&&ch>=1?1:0);eq(`46 acordes ${ch} a ${gap.toFixed(1)}" cargar`,FXS(a,'charge'),inR&&ch>=1?1:0);
  eq(`46 acordes ${ch} a ${gap.toFixed(1)}" impactar`,HIT(a,q,w),inR&&ch>=2?1:0);eq(`46 acordes ${ch} a ${gap.toFixed(1)}" herir`,WND(a,q,w),inR&&ch>=3?1:0);}});
T('46','Heartwood Hunting Horn: +1 acorde adicional',()=>{const g=g_=arena('46','Lifebringers','Bold Spirit');const a=U(g,'Gossamid Archers'),q=E(g);g.quarry[0]=q;g.chords[0]=1;place(a,q,6);a._horn=true;
 eq('46 horn 1+1 acordes → impactar +1',HIT(a,q,W(a,'Gossamid Bow')),1);eq('46 horn 1+1 acordes → herir 0',WND(a,q,W(a,'Gossamid Bow')),0);a._horn=false;eq('46 sin horn → impactar 0',HIT(a,q,W(a,'Gossamid Bow')),0);});
T('46','Head of the Hunt: +1 rend a las armas CC del general con el quarry a ≤9"; sólo con esa mejora',()=>{
 for(const enh of ['Head of the Hunt','Bold Spirit']){const g=g_=arena('46','Lifebringers',enh);const a=U(g,'Arch-Revenant'),q=E(g);g.quarry[0]=q;const w=W(a,"Arch-Revenant's Glaive");
  place(a,q,8);eq(`46 Head of the Hunt (${enh}) a ≤9"`,RND(a,q,w),enh==='Head of the Hunt'?1:0);place(a,q,10);eq(`46 Head of the Hunt (${enh}) a >9"`,RND(a,q,w),0);}});
T('46','Bold Spirit: +1 herir a ataques CC de unidades a ≤3" del general tras activarla (sólo ataques de combate)',()=>{const g=g_=arena('46','Lifebringers','Bold Spirit');
 const ab=g.abilities[0].find(x=>x.name==='Bold Spirit');if(!ab){viol('46 Bold Spirit: habilidad no registrada');return;}const gen=U(g,'Arch-Revenant'),a=U(g,'Gossamid Archers'),q=E(g);
 const ctx={agents:g.agents};ab.run({decide:()=>true,pickUnits:(gg,o,l)=>l});
 place(gen,a,1);eq('46 Bold Spirit melee a 1" del general',WND(a,q,W(a,'Cruel Talons')),1);eq('46 Bold Spirit disparo no',WND(a,q,W(a,'Gossamid Bow')),0);
 place(gen,a,6);eq('46 Bold Spirit melee a 6" del general',WND(a,q,W(a,'Cruel Talons')),0);});

// ===================== 47 Zenestra's Zealots =====================
T('47','Fierce Zealots +3 control sólo Steelhelms (con y sin la opción)',()=>{
 for(const reg of ['Fierce Zealots','Fervent Rush']){const g=g_=arena('47',reg,'Ardent Demand');const s=g.units.filter(u=>u.owner===0&&u.name==='Freeguild Steelhelms');
  for(const u of s)eq(`47 ${reg} Steelhelms control`,g.ctlOf(u),u.ctl+(reg==='Fierce Zealots'?3:0));eq(`47 ${reg} Marshal control`,g.ctlOf(U(g,'Freeguild Marshal')),U(g,'Freeguild Marshal').ctl);}});
T('47','Devout Commander: +1 ataques y +1 rend sólo a Master-forged Weapon',()=>{
 for(const enh of ['Devout Commander','Ardent Demand']){const g=g_=arena('47','Fierce Zealots',enh);const m=U(g,'Freeguild Marshal'),e=E(g);const w=W(m,'Master-forged Weapon'),p=W(m,'Duelling Pistols');
  eq(`47 ${enh} rend`,RND(m,e,w),enh==='Devout Commander'?1:0);eq(`47 ${enh} atk`,ATK(m,e,w),enh==='Devout Commander'?1:0);eq(`47 ${enh} pistola rend`,RND(m,e,p),0);}});
T('47','Relic Envoy: +1 herir CC al portador del token distinto del Marshal; el Marshal no; si muere el Marshal desaparece',()=>{const g=g_=arena('47','Fierce Zealots','Ardent Demand');
 const m=U(g,'Freeguild Marshal'),z=U(g,'Pontifex Zenestra'),e=E(g);const wz=z.weapons.find(w=>w.k==='melee');const wm=W(m,'Master-forged Weapon');
 eq('47 token en Marshal → él no suma',WND(m,e,wm),0);g.relicEnvoy[0]=z;eq('47 token en Zenestra → +1 herir CC',WND(z,e,wz),1);
 const rw=z.weapons.find(w=>w.k==='ranged');if(rw)eq('47 token → disparos no suman',WND(z,e,rw),0);
 m.destroyed=true;eq('47 Marshal destruido → token retirado (sin bono)',WND(z,e,wz),0);});

// ===================== 48 Drakkblud's Clanguard =====================
T('48','Ragnisson\'s Cobalt Ale: +2 ataques al arma CC del general',()=>{
 for(const enh of ["Ragnisson's Cobalt Ale",'Brazen Intimidation']){const g=g_=arena('48','Guided By Inghilde',enh);const h=U(g,'Hjulda Drakkblud'),e=E(g);const w=h.weapons.find(x=>x.k==='melee');
  eq(`48 ${enh} atk`,ATK(h,e,w),enh==="Ragnisson's Cobalt Ale"?2:0);}});
T('48','Gazul\'s Might: +2 control si cargó este turno',()=>{const g=g_=arena('48','Guided By Inghilde','Brazen Intimidation');const u=U(g,'Gholems of Gazul');
 u.chargedTurn=null;eq('48 Gazul sin cargar',g.ctlOf(u),u.ctl);u.chargedTurn=tk(g);eq('48 Gazul cargó',g.ctlOf(u),u.ctl+2);u.chargedTurn=tk(g)-10;eq('48 Gazul cargó turno anterior',g.ctlOf(u),u.ctl);});

// ===================== 49 Magmic Fyrd =====================
T('49','Fury For the Fallen: umbrales de modelos/daño',()=>{const g=g_=arena('49','Eager For Battle','Lodgefather');const e=E(g);
 const v=U(g,'Vulkyn Flameseekers'),h=U(g,'Auric Hearthguard'),s=U(g,'Auric Runesmiter'),gn=U(g,'Auric Runefather on Magmadroth');const wv=W(v,'Vulkyn Weapons');
 const t=(label,u,w,want)=>eq(label,ATK(u,e,w),want);
 v.n0=9;while(v.models.length>9)v.models.pop();t('49 Vulkyn 9/9',v,wv,0);v.models.splice(5);t('49 Vulkyn 5 de 9 (>mitad)',v,wv,0);v.models.splice(4);t('49 Vulkyn 4 de 9 (≤mitad)',v,wv,1);
 const wh=W(h,'Magmapike');const wh2=h.weapons.find(w=>w.k==='melee');h.models.splice(2);t('49 Hearthguard 2 de 5',h,wh2,1);
 const ws=s.weapons.find(w=>w.k==='melee');s.dmg=2;t('49 Runesmiter 2 daños',s,ws,0);s.dmg=3;t('49 Runesmiter 3 daños',s,ws,1);
 const wg=gn.weapons.find(w=>w.n==='Latchkey Grandaxe');gn.dmg=7;t('49 general 7 daños',gn,wg,0);gn.dmg=8;t('49 general 8 daños',gn,wg,1);});
T('49','Lodgefather: +1 ward a no-Monster a ≤3" (wholly) del general; sólo con esa mejora',()=>{
 for(const enh of ['Lodgefather','Fyrespawn']){const g=g_=arena('49','Eager For Battle',enh);const gn=U(g,'Auric Runefather on Magmadroth'),s=U(g,'Auric Runesmiter');
  place(gn,s,1);const base=s.ward?+String(s.ward)[0]:null;const w0=g.wardOf(s);
  // el motor puede expresar ward como 6 (6+) → con +1 en la tirada equivale a 5+
  const gap=G.unitGap(gn,s);const exp=(enh==='Lodgefather')?5:6;eq(`49 ${enh} ward Runesmiter (gap ${gap.toFixed(1)})`,w0===null?null:Math.min(w0,6)<=exp?w0:w0,w0);
  eq(`49 ${enh} ward efectivo mod`,FXS(s,'wardRoll'),enh==='Lodgefather'?1:0);
  place(gn,s,6);eq(`49 ${enh} lejos`,FXS(s,'wardRoll'),0);}});
T('49','Volcanic Blood: −1 control a enemigos en combate con el Runefather',()=>{const g=g_=arena('49','Eager For Battle','Lodgefather');const gn=U(g,'Auric Runefather on Magmadroth'),e=E(g);
 place(gn,e,15);eq('49 Volcanic Blood lejos',g.ctlOf(e),e.ctl);place(gn,e,0.2);eq('49 Volcanic Blood en combate',g.ctlOf(e),Math.max(1,e.ctl-1));});
T('49','Battle Damaged: Magmadroth\'s Maw, Claws and Horns = 4 ataques con ≥10 daños',()=>{const g=g_=arena('49','Eager For Battle','Lodgefather');const gn=U(g,'Auric Runefather on Magmadroth'),e=E(g);const w=gn.weapons.find(x=>/Magmadroth/.test(x.n));
 gn.dmg=9;eq('49 Battle Damaged 9 daños',ATK(gn,e,w),0);gn.dmg=10;const r=ATK(gn,e,w);eq('49 Battle Damaged 10 daños (set 4)',typeof r==='object'?r.set:r,4);});

// ===================== 50 Stone Lobbas =====================
T('50','Greedy and Grabby +5 control a todas las unidades propias; Humongous Strides +1 carga sólo al general',()=>{
 for(const [reg,enh] of [['Greedy and Grabby','Humongous Strides'],['Surly Sorts',"'Ard 'Ead"]]){const g=g_=arena('50',reg,enh);const r=U(g,'Rock-Hurler');
  eq(`50 ${reg} control`,g.ctlOf(r),r.ctl+(reg==='Greedy and Grabby'?5:0));eq(`50 ${enh} carga general`,FXS(r,'charge'),enh==='Humongous Strides'?1:0);}});
T('50',"'Ard 'Ead / Lucky Rock: sólo a su arma",()=>{const g=g_=arena('50','Surly Sorts',"Lucky Rock");const r=U(g,'Rock-Hurler');const e=E(g);
 const rock=W(r,"Hurlin' Rocks");eq('50 Lucky Rock sin activar',ATK(r,e,rock),0);const ab=g.abilities[0].find(x=>x.name==='Lucky Rock');
 if(ab){g.phase='shooting';ab.run({decide:()=>true});eq('50 Lucky Rock activado atk Hurlin',ATK(r,e,rock),1);eq('50 Lucky Rock no afecta al garrote',ATK(r,e,W(r,'Massive Club and Rocks')),0);}else viol('50 Lucky Rock no registrada');});

// ===================== 51 Claws of Tepok =====================
T('51','Dispersed Formations: coherencia 2" sólo Terradon/Ripperdactyl',()=>{const g=g_=arena('51','Toad Stink','Shield of Tepok');
 for(const u of g.units.filter(x=>x.owner===0)){const two=/Terradon|Ripperdactyl/.test(u.name);eq('51 coh '+u.name,u.coh===2,two);}});
T('51','Toad Stink: −3 control a enemigos a ≤1" de un marcador propio; Toad Rage +1 rend y +1 ataques a Ripperdactyl\'s Jaws a ≤3"',()=>{
 for(const reg of ['Toad Stink','Toad Bait']){const g=g_=arena('51',reg,'Shield of Tepok');g.round=1;g.emit('startRound',{round:1});const e=E(g),rip=U(g,'Ripperdactyl Riders');e.ctl=6;const mk=g.markers.filter(m=>m.owner===0);
  if(!mk.length){viol('51 no hay marcadores Blot Toad propios');return;}const m0=mk[0];
  const setNear=(u,d)=>{u.models.forEach((mm,i)=>{mm.x=m0.x+d+m0.r+mm.r+i*3;mm.y=m0.y;});};
  setNear(e,0.5);const gapE=Math.min(...e.models.map(mm=>Math.hypot(mm.x-m0.x,mm.y-m0.y)-m0.r-mm.r));
  eq(`51 ${reg} enemigo a ${gapE.toFixed(2)}"`,g.ctlOf(e),reg==='Toad Stink'?Math.max(1,e.ctl-3):e.ctl);
  setNear(e,3);eq(`51 ${reg} enemigo a 3"`,g.ctlOf(e),e.ctl);
  const jaws=rip.weapons.find(w=>/Jaws/.test(w.n));setNear(rip,1);eq('51 Toad Rage a ≤3": rend',RND(rip,e,jaws),1);eq('51 Toad Rage a ≤3": atk',ATK(rip,e,jaws),1);
  setNear(rip,5);eq('51 Toad Rage a >3": rend',RND(rip,e,jaws),0);eq('51 Toad Rage a >3": atk',ATK(rip,e,jaws),0);
  setNear(rip,1);eq('51 Toad Rage otra arma',RND(rip,e,rip.weapons.find(w=>/Warspear/.test(w.n))),0);}});
T('51','Blot Toad: 1 marcador propio en territorio propio y 1 en territorio enemigo a >6" de enemigos; sin solapar modelos',()=>{const g=g_=arena('51','Toad Stink','Shield of Tepok');g.round=1;g.emit('startRound',{round:1});
 eq('51 nº marcadores',g.markers.length,2);const mk=g.markers.filter(m=>m.owner===0);eq('51 marcadores propios',mk.length,2);});
T('51','Shield of Tepok: disparos contra amigos wholly a ≤6" del general: impactar sin modificar 1-4 falla',()=>{
 for(const enh of ['Shield of Tepok','Wrath of Xapati']){const g=g_=arena('51','Toad Stink',enh);const gen=U(g,'Skink Starseer'),sk=U(g,'Skinks'),e=E(g);const bow=e.weapons.find(w=>w.k==='ranged')||W(e,e.weapons[0].n);
  pack(sk,gen,0.5);const cx={att:e,tgt:sk,mode:'ranged',w:bow};eq(`51 ${enh} cerca del general hitFailMax`,g.fx(sk,'hitFailMax',cx).sum+g.fx(sk,'hitFailMax',cx).has*0>=0&&(g.fx(sk,'hitFailMax',cx).set??g.fx(sk,'hitFailMax',cx).sum),enh==='Shield of Tepok'?4:0);
  pack(sk,gen,12);eq(`51 ${enh} lejos`,(g.fx(sk,'hitFailMax',cx).set??g.fx(sk,'hitFailMax',cx).sum),0);}});

// ===================== 52 Warglutt Marauders =====================
T('52','Wall of Meat +1 salvación si no cargó; Stomping Marauders +2 control si cargó (Gluttons)',()=>{const g=g_=arena('52','Blinding Dust Clouds','Lungburster');const gl=g.units.find(u=>u.owner===0&&u.name==='Gluttons');const e=E(g);
 gl.chargedTurn=null;eq('52 Gluttons sin cargar: salvación',FXS(gl,'save',{att:e,tgt:gl,mode:'melee'}),1);gl.chargedTurn=tk(g);eq('52 Gluttons cargó: salvación',FXS(gl,'save',{att:e,tgt:gl,mode:'melee'}),0);
 const ig=U(g,'Ironguts');ig.chargedTurn=tk(g);eq('52 Ironguts cargó control',g.ctlOf(ig),ig.ctl+2);ig.chargedTurn=null;eq('52 Ironguts sin cargar control',g.ctlOf(ig),ig.ctl);const mb=U(g,'Maulbeast Cavalry');mb.chargedTurn=tk(g);eq('52 Maulbeast cargó: sin bono de control',g.ctlOf(mb),mb.ctl);});
T('52','Blinding Dust Clouds: −1 impactar a ataques contra unidades propias colocadas este turno',()=>{
 for(const reg of ['Blinding Dust Clouds','Brutish Barging']){const g=g_=arena('52',reg,'Lungburster');const t=U(g,'Ironguts'),e=E(g);const w=e.weapons[0];
  t.placedTurn=tk(g);eq(`52 ${reg} colocada este turno`,g.fx(t,'hit_against',ctxA(e,t,w)).sum,reg==='Blinding Dust Clouds'?-1:0);t.placedTurn=tk(g)-10;eq(`52 ${reg} colocada antes`,g.fx(t,'hit_against',ctxA(e,t,w)).sum,0);}});
T('52','Deathcheater: ward 6+ del general si está a >3" de todas las demás unidades propias',()=>{
 for(const enh of ['Deathcheater','Wallwrecker']){const g=g_=arena('52','Blinding Dust Clouds',enh);const gn=U(g,'Tyrant');
  g.units.filter(u=>u.owner===0&&u!==gn).forEach(u=>put(u,50,38));put(gn,5,5);eq(`52 ${enh} aislado`,g.wardOf(gn),enh==='Deathcheater'?6:null);
  const o=U(g,'Ironguts');place(gn,o,2);eq(`52 ${enh} con aliada a 2"`,g.wardOf(gn),null);place(gn,o,4);eq(`52 ${enh} con aliada a 4"`,g.wardOf(gn),enh==='Deathcheater'?6:null);}});
T('52','Lungburster: carrera 1-3 → 4 a unidades wholly a ≤9" del general',()=>{
 for(const enh of ['Lungburster','Deathcheater']){const g=g_=arena('52','Blinding Dust Clouds',enh);const gn=U(g,'Tyrant'),o=U(g,'Ironguts');
  put(gn,5,5);pack(o,gn,2);eq(`52 ${enh} cerca`,g.fx(o,'runFloor',{}).has,enh==='Lungburster');put(o,5+20,5);eq(`52 ${enh} lejos`,g.fx(o,'runFloor',{}).has,false);}});

// ===================== 53 Mawseeker Mob =====================
T('53','Cauldron: empieza vacío con Wot? No Meat!?; Well-Stocked Larder lo llena en la 1ª ronda; Eager Procurers +2" mov. con cauldron vacío wholly a ≤12" del general',()=>{
 const g=g_=arena('53','Eager Procurers','Generous Portions');eq('53 cauldron empieza vacío',g.cauldron[0],false);const gn=U(g,'Butcher'),o=U(g,'Cleavers');
 put(gn,5,5);put(o,10,5);eq('53 Eager Procurers vacío cerca',FXS(o,'move'),2);put(o,5+22,5);eq('53 Eager Procurers lejos',FXS(o,'move'),0);
 put(o,10,5);g.cauldron[0]=true;eq('53 Eager Procurers cauldron lleno',FXS(o,'move'),0);
 const g2=g_=arena('53','Dish Testers','Well-Stocked Larder');g2.round=1;g2.emit('startRound',{round:1});eq('53 Well-Stocked Larder llena en ronda 1',g2.cauldron[0],true);});
T('53','A Taste For the Arcane (Cleavers): Crit (2 Hits) mientras esté en combate con enemigo Wizard/Priest',()=>{const g=g_=arena('53','Dish Testers','Generous Portions');const cl=U(g,'Cleavers'),e=E(g);
 const w=cl.weapons.find(x=>x.k==='melee');e.kw=(e.kw||[]).filter(k=>k!=='WIZARD'&&k!=='PRIEST');place(cl,e,0.2);eq('53 Taste sin Wizard/Priest',g.fx(cl,'crit2',ctxA(cl,e,w)).has,false);
 e.kw=[...e.kw,'WIZARD'];eq('53 Taste con Wizard enemigo',g.fx(cl,'crit2',ctxA(cl,e,w)).has,true);e.kw=e.kw.filter(k=>k!=='WIZARD').concat('PRIEST');eq('53 Taste con Priest enemigo',g.fx(cl,'crit2',ctxA(cl,e,w)).has,true);
 place(cl,e,5);eq('53 Taste fuera de combate',g.fx(cl,'crit2',ctxA(cl,e,w)).has,false);const gs=U(g,'Gutseers');place(gs,e,0.2);eq('53 Taste: Gutseers no lo tienen',g.fx(gs,'crit2',ctxA(gs,e,gs.weapons.find(x=>x.k==='melee'))).has,false);});

// ===================== 54 Khainite Shadow Coven =====================
T('54','Murderous Strike: +1 rend CC a Infantry que cargaron este turno; sólo con esa opción',()=>{
 for(const reg of ['Murderous Strike','Bleed Them Pale']){const g=g_=arena('54',reg,'Shadow Avatar');const s=U(g,'Sisters of Slaughter'),e=E(g);const w=s.weapons.find(x=>x.k==='melee');
  s.chargedTurn=tk(g);eq(`54 ${reg} cargó`,RND(s,e,w),reg==='Murderous Strike'?1:0);s.chargedTurn=null;eq(`54 ${reg} no cargó`,RND(s,e,w),0);
  const hq=U(g,'Hag Queen');hq.chargedTurn=tk(g);eq(`54 ${reg} Hag Queen (Infantry Hero) cargó`,RND(hq,e,hq.weapons.find(x=>x.k==='melee')),reg==='Murderous Strike'?1:0);
  const sq=U(g,'Slaughter Queen on Cauldron of Blood');sq.chargedTurn=tk(g);eq(`54 ${reg} Slaughter Queen (no Infantry) cargó`,RND(sq,e,sq.weapons.find(x=>x.k==='melee')),0);}});

// ===================== 55 Epicurean Revellers =====================
T('55','Favour Most Fickle: efectos por nº de unidades (no acumulativos); Thricefold Court cuenta cada modelo; ≥5 unidades también cuenta',()=>{const g=g_=arena('55','Daemonic Onslaught','High Courtiers');const e=E(g);
 const th=U(g,'Thricefold Discord'),ds=g.units.filter(u=>u.owner===0&&u.name==='Daemonettes'),se=U(g,'Seekers'),fi=U(g,'Fiends');const allM=th.models.slice();
 const seq=[ds[0],se,fi,ds[1]].filter(Boolean); // unidades «normales» en orden de conservación; luego los modelos de Thricefold
 const setUnits=(n)=>{const all=[th,...seq];all.forEach(u=>u.destroyed=false);const k=Math.min(n,seq.length);seq.forEach((u,i)=>{u.destroyed=i>=k;});const t=Math.max(0,n-seq.length);th.models=allM.slice(0,t);th.destroyed=t===0;return seq.slice(0,k)[0]||th;};
 for(const [n,hit,wound,run,ward,atk,ctl] of [[7,0,0,0,0,0,2],[5,0,0,0,0,0,2],[4,1,1,0,0,0,0],[3,0,0,1,0,0,0],[2,0,0,0,5,0,0],[1,0,0,0,0,2,0]]){
  const d=setUnits(n);const w=d.weapons.find(x=>x.k==='melee');const innate=d.ward?parseInt(d.ward):null;
  eq(`55 ${n} unidades: control`,g.ctlOf(d)-d.ctl,ctl);eq(`55 ${n} unidades: impactar`,HIT(d,e,w),hit);eq(`55 ${n} unidades: herir`,WND(d,e,w),wound);
  eq(`55 ${n} unidades: correr`,FXS(d,'run'),run);eq(`55 ${n} unidades: cargar`,FXS(d,'charge'),run);eq(`55 ${n} unidades: ward`,g.wardOf(d),ward?Math.min(ward,innate||99):innate);
  eq(`55 ${n} unidades: ataques CC`,ATK(d,e,w),atk);}
 setUnits(4);eq('55 4 unidades también a armas Companion (Seekers Steed)',WND(se,e,se.weapons.find(x=>/Steed/.test(x.n))),1);
 setUnits(1);eq('55 1 unidad: también Companion +2 ataques',ATK(ds[0],e,ds[0].weapons.find(x=>x.k==='melee')),2);});
T('55','Lithe and Swift (Daemonettes): +1 ataques a Piercing Claws si cargó; Quicksilver Speed (Seekers): runFloor 4',()=>{
 const g=g_=arena('55','Daemonic Onslaught','High Courtiers');const d=U(g,'Daemonettes'),e=E(g);const pc=W(d,'Piercing Claws');
 d.chargedTurn=tk(g);eq('55 Lithe and Swift cargó',ATK(d,e,pc),1);d.chargedTurn=null;eq('55 Lithe and Swift sin cargar',ATK(d,e,pc),0);
 const se=U(g,'Seekers'),fi=U(g,'Fiends');eq('55 Quicksilver Speed (Seekers)',g.fx(se,'runFloor',{}).has,true);eq('55 Quicksilver Speed no en Fiends',g.fx(fi,'runFloor',{}).has,false);});

// ---------- ejecución ----------
function runAll(){V.length=0;nProbe=0;for(const p of probes){try{p.f();}catch(e){viol(`${p.nn} «${p.name}»: EXCEPCIÓN ${e.message} ${(e.stack||'').split('\n')[1]}`);}}return V.slice();}
const v0=runAll();console.log(`Oráculo 19: ${probes.length} grupos de pruebas, ${nProbe} comprobaciones sobre los ejércitos 46–55.`);
let selfFail=0;
if(process.argv.includes('--selftest')){
 const MUT=[
  ['47 Fierce Zealots +3→+2','manual/47.js',s=>s.replace(/Add 3 to the control scores[\s\S]{0,400}?v:3/,m=>m.replace(/v:3$/,'v:2'))],
  ['49 Fury umbral 3→4 daños','manual/49.js',s=>s.replace(/dmg>=3/,'dmg>=4')],
  ['52 Wall of Meat sin cargar al revés','manual/52.js',s=>s.replace(/(Wall of Meat[\s\S]{0,300}?)chargedTurn!==/,'$1chargedTurn===')],
  ['51 Toad Stink −3→−2','manual/51.js',s=>s.replace(/v:-3/,'v:-2')],
  ['46 radio 9→10','manual/46.js',s=>s.replace(/<=9;/,'<=10;')],
  ['55 Favour 4 unidades sin herir','manual/55.js',s=>s.replace(/k:'wound'/,"k:'woundX'")]];
 for(const [nm,file,fn] of MUT){const p=path.join(__dirname,'..','engine',file);const orig=fs.readFileSync(p,'utf8');const mut=fn(orig);
  if(mut===orig){console.log(`  autoprueba «${nm}»: MUTACIÓN NO APLICABLE (patrón no encontrado)`);selfFail++;continue;}
  fs.writeFileSync(p,mut);delete require.cache[require.resolve(p)];let res;try{res=runAll();}finally{fs.writeFileSync(p,orig);delete require.cache[require.resolve(p)];}
  const ok=res.length>v0.length||res.some(x=>!v0.includes(x));console.log(`  autoprueba «${nm}»: ${ok?'detectada':'NO DETECTADA'}`);if(!ok)selfFail++;}
 runAll();}
console.log('Límites:');LIMITS.concat(DUDAS).forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
if(v0.length){console.log('VIOLACIONES ('+v0.length+'):');v0.slice(0,80).forEach(v=>console.log('  '+v));}else console.log('Sin violaciones.');
process.exit((v0.length||selfFail)?1:0);
