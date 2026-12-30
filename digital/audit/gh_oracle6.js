'use strict';
// ORÁCULO 6 de GH 2026-27 — TWISTS y Place of Power por EXPERIMENTO. Los oráculos 1-5 no verificaban los twists de los 12 battleplans:
// aquí se fuerzan estados + dados guionizados (rollHooks) + decisiones guionizadas (agent.choose) y se compara el resultado con el texto de battleplans_GH2026-27.md recalculado de forma independiente.
// Uso: node audit/gh_oracle6.js [N=1]
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));process.env.AOS_NO_MODEL_LOS='1';
const {run,files}=require('../engine/sim_test.js');const {Game}=require('../engine/game.js');const MAPS=require('../engine/gh_maps.json').plans;const MUL=+process.argv[2]||1;const P=Game.prototype;
const LIMITS=[
 'Dizzying Rage (Place of Power, héroe que no es WIZARD/PRIEST usa Unbind/Banish Manifestation como Wizard (1)): en Spearhead (Core 106) NO hay tiradas de unbind ni manifestaciones, así que la opción no tiene efecto y el motor no la ofrece; no se puede verificar un efecto que las reglas de Spearhead eliminan.',
 'Plan 6 Rolling Ash-Clouds: la foto del mod corta la frase sobre terminar movimientos en territorio neutral; solo se verifica el estado low-lying (por defecto sí sin underdog; elección del underdog), no las restricciones de colocación/visibilidad.',
 'Plan 4 Navigate the Tunnels: el punto de reaparición lo busca el motor por muestreo aleatorio (400 intentos) en vez de elegirlo el jugador; no se prueba que la colocación sea la que elegiría un humano. Sí se prueba (cuando ocurre) wholly ≤6" del terreno destino y >9" de enemigos.',
 'Plan 7 Spreading Warpfire: D3 mortales por unidad se tira por separado para cada unidad (interpretación; el texto dice "inflict D3 mortal damage on each unit").',
 'Plan 2, 9: se verifican las reglas de tokens (sliver/nugget) y su retirada, no las decisiones de IA (cuándo usarlas).',
 'Plan 3 Collapsing Pass, 5, 8, 10, 11, 12: la decisión del underdog de usar la habilidad (cuando es opcional) se guioniza; no se evalúa si la IA decide bien.',
 'Los dados guionizados cubren los resultados que las comprobaciones necesitan (p. ej. todos los valores 1-6 en Collapsing Pass); la distribución real ya la prueba el oráculo 3 (χ²).'];
const V=[],CHK={};const hit=id=>{CHK[id]=(CHK[id]||0)+1;};const viol=(id,m)=>{V.push(id+': '+m);};
let q=+process.env.SEED||31337;const rnd=()=>{q=(q*16807)%2147483647;return q/2147483647;};const ri=(a,b)=>a+Math.floor(rnd()*(b-a+1));
const mkGame=plan=>{let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};try{run(1,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=plan;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}
 for(const u of g.units)if(u.shape){u.shape=undefined;for(const m of u.models){delete m.bx;delete m.bz;m.r=Math.max(m.r||0.6,0.6);}}
 try{g.ghStart();}catch(e){console.log('ghStart:',e.message);}
 g.gh.fury=[0,0];g.gh.rage=[0,0];g.round=2;g.turn=1;g.active=0;g.underdogP=1;g.rollHooks=[null,null];return g;};
const setChoose=(g,f)=>g.agents.forEach(a=>{a.choose=f;});
const away=(g)=>{g.units.forEach(u=>u.models.forEach((m,i)=>{m.x=2+(u.id%20)*2.7+i*0.01;m.y=u.owner?3:41;}));};
const at=(u,x,y)=>u.models.forEach((m,i)=>{m.x=x+i*0.02;m.y=y;});
const ctrOf=(g,o)=>g.live().filter(u=>u.models.some(m=>Math.hypot(m.x-o.x,m.y-o.y)-m.r-0.7874<=3));
// ================= E1 Channel Wrath (casting/chanting) =================
{const g=mkGame(1);const hs=g.units.filter(u=>u.owner===0&&u.kw.includes('HERO'));const hero=hs[0];hero.kw=hero.kw.concat(['PRIEST']);const other=g.units.find(u=>u.owner===0&&u!==hero);
 const k=g.round*10+g.turn;g.gh.channel={0:{k,hero}};const N=6000*MUL;
 const mean=(f)=>{let s=0;for(let i=0;i<N;i++)s+=f();return s/N;};const chk=(id,m,e,sd)=>{hit(id);const z=(m-e)/(sd/Math.sqrt(N));if(Math.abs(z)>4.5)viol(id,`media ${m.toFixed(3)} vs ${e} (z=${z.toFixed(1)})`);};
 chk('CHANNEL-chant-hero',mean(()=>g.chant(0,hero)),4.5,1.71);chk('CHANNEL-chant-otro',mean(()=>g.chant(0,other)),3.5,1.71);chk('CHANNEL-chant-rival',mean(()=>g.chant(1,hero)),3.5,1.71);
 chk('CHANNEL-cast-hero',mean(()=>g.cast(0,hero)),8,2.415);chk('CHANNEL-cast-otro',mean(()=>g.cast(0,other)),7,2.415);
 g.turn=2;chk('CHANNEL-caduca',mean(()=>g.chant(0,hero)),3.5,1.71);g.turn=1;
 // solo WIZARD/PRIEST reciben el bonus
 hero.kw=hero.kw.filter(x=>x!=='PRIEST'&&x!=='WIZARD');chk('CHANNEL-no-wizard',mean(()=>g.chant(0,hero)),3.5,1.71);}
// opciones de Place of Power ofrecidas según palabra clave
{const g=mkGame(1);const hero=g.units.find(u=>u.owner===0&&u.kw.includes('HERO'));hero.kw=hero.kw.filter(x=>x!=='WIZARD'&&x!=='PRIEST');
 g.terrain=[{kind:'Place of Power',pop:true,noCover:true,x0:20,y0:20,x1:24,y1:24,cx:22,cy:22}];away(g);at(hero,22,22);let offered=null;g.gh.used={};
 g.rollHooks[0]=()=>4;setChoose(g,(gm,name,list)=>{if(/elige efecto/.test(name))offered=list.slice();return list[0];});g.ghActivate(0);hit('POP-opciones');if(!offered||offered.length!==1||offered[0]!=='Ignite Fury')viol('POP-opciones',`héroe no mago/sacerdote: opciones ${JSON.stringify(offered)}`);
 hero.kw.push('WIZARD');g.gh.used={};offered=null;g.ghActivate(0);hit('POP-opciones');if(!offered||!offered.includes('Channel Wrath'))viol('POP-opciones','WIZARD no ve Channel Wrath');
 g.gh.used={};g.gh.channel={};g.rollHooks[0]=()=>4;setChoose(g,(gm,name,list)=>/elige efecto/.test(name)?'Channel Wrath':list[0]);g.ghActivate(0);hit('POP-channel');if(!g.gh.channel[0]||g.gh.channel[0].hero!==hero)viol('POP-channel','Channel Wrath no registra al héroe');}
// ================= E2 Plan 3 Collapsing Pass =================
{const g=mkGame(3);setChoose(g,()=>null);const allO=g.objectives.slice();
 for(let it=0;it<250*MUL;it++){g.objectives=allO.slice();away(g);const objs=g.objectives;if(objs.length<2)break;
  // colocar 0-4 unidades disputando cada objetivo
  const free=g.units.slice().sort(()=>rnd()-.5);objs.forEach(o=>{const n=ri(0,3);for(let i=0;i<n&&free.length;i++){const u=free.pop();const a=rnd()*6.28,r=rnd()*2;at(u,o.x+Math.cos(a)*r,o.y+Math.sin(a)*r);}});
  const dice=objs.map(()=>ri(1,6));const focus=objs[ri(0,objs.length-1)];const mod=['+3','−3','0'][ri(0,2)];const fm=mod==='+3'?3:mod==='−3'?-3:0;let di=0;
  g.underdogP=ri(0,1);const ud=g.underdogP;g.rollHooks=[null,null];g.rollHooks[ud]=(kind)=>kind==='collapse'?dice[di++]:null;
  setChoose(g,(gm,name,list)=>/modificador/.test(name)?mod:/foco/.test(name)?focus:list[0]);
  const cnt=objs.map(o=>ctrOf(g,o).length);const exp=objs.filter((o,i)=>dice[i]+cnt[i]+(o===focus?fm:0)>=8);
  g.gh.plan=3;g.ghTwistStartRound();hit('P3-collapse');const left=g.objectives;const gone=objs.filter(o=>!left.includes(o));
  if(gone.length!==exp.length||gone.some(o=>!exp.includes(o)))viol('P3-collapse',`dados ${dice} contesters ${cnt} foco ${objs.indexOf(focus)} ${mod}: motor retiró ${gone.map(o=>objs.indexOf(o))}, esperado ${exp.map(o=>objs.indexOf(o))}`);}}
// ================= E3 Plan 8 Echoes of Blight City =================
{const g=mkGame(8);const objs=g.objectives;for(let it=0;it<150*MUL;it++){away(g);const o=objs[ri(0,objs.length-1)];const L=ri(1,6);g.gh.instability=L;g.underdogP=ri(0,1);
  const cont=[];g.units.slice().sort(()=>rnd()-.5).slice(0,ri(0,4)).forEach(u=>{const a=rnd()*6.28,r=rnd()*2;at(u,o.x+Math.cos(a)*r,o.y+Math.sin(a)*r);cont.push(u);});
  g.units.forEach(u=>{u.dmg=0;u.hp=1e5;u.ward=0;u.fx=[];});setChoose(g,(gm,name,list)=>/Echoes.*objetivo/.test(name)?o:list[0]);
  const before=g.units.map(u=>u.dmg);g.ghTwistStartRound();hit('P8-echoes');
  g.units.forEach((u,i)=>{const exp=cont.includes(u)?L:0;const dealt=u.dmg-before[i];if(g.objectives.includes(o)&&dealt!==exp&&u.models.length)viol('P8-echoes',`${u.name}: daño ${dealt}, esperado ${exp} (instabilidad ${L})`);});
  hit('P8-reset');if(g.gh.instability!==1)viol('P8-reset',`instabilidad tras Echoes = ${g.gh.instability}`);}}
// ================= E4/E5 Planes 5 y 6 =================
{const g=mkGame(5);for(const round of [1,2,3,4,5]){g.round=round;g.underdogP=-1;g.ghTwistStartRound();hit('P5-coveted');const exp=round%2?'lion':'sun';if(g.gh.coveted!==exp)viol('P5-coveted',`ronda ${round}: ${g.gh.coveted}, esperado ${exp}`);}
 g.underdogP=1;g.round=1;setChoose(g,(gm,name,list)=>/cambiar/.test(name)?'Sí':/elige el par/.test(name)?'Sun Seekers':list[0]);g.ghTwistStartRound();hit('P5-alltherage');if(g.gh.coveted!=='sun')viol('P5-alltherage','All the Rage no cambia a Sun Seekers');
 g.round=2;setChoose(g,(gm,name,list)=>/cambiar/.test(name)?'No':list[0]);g.ghTwistStartRound();if(g.gh.coveted!=='sun')viol('P5-alltherage','sin usar, ronda par debería ser Sun Seekers');
 const h=mkGame(6);h.underdogP=-1;h.ghTwistStartRound();hit('P6-low');if(h.gh.lowLying!==true)viol('P6-low','sin underdog las nubes deben estar bajas');
 for(const ud of [0,1])for(const ans of ['Sí','No']){h.underdogP=ud;setChoose(h,(gm,name,list)=>/nubes/.test(name)?ans:list[0]);h.ghTwistStartRound();hit('P6-low');if(h.gh.lowLying!==(ans==='Sí'))viol('P6-low',`underdog J${ud+1}, elección ${ans}`);}}
// ================= E6 Plan 10 =================
{const g=mkGame(10);const att=g.cfg.attacker,def=g.cfg.defender;g.round=1;g.objectives.forEach(o=>{o.stable=undefined;});setChoose(g,(gm,name,list)=>list[0]);g.ghTwistStartRound();
 for(const p of [att,def]){const mine=g.objectives.filter(o=>g.cfg.territory(p)({x:o.x,y:o.y}));hit('P10-tread');if(mine.length&&!mine.some(o=>o.stable===false))viol('P10-tread',`J${p+1} no dejó ninguno inestable en su territorio`);}
 const unst=g.objectives.filter(o=>o.stable===false).length;hit('P10-tread');const exp=[att,def].filter(p=>g.objectives.some(o=>g.cfg.territory(p)({x:o.x,y:o.y}))).length;if(unst>exp)viol('P10-tread',`más inestables (${unst}) que jugadores (${exp})`);
 // Violent Tremor: ronda ≥2, underdog, par con un estable y otro no
 g.round=2;g.underdogP=1;const pairs={};g.objectives.forEach(o=>(pairs[o.type]=pairs[o.type]||[]).push(o));const pr=Object.values(pairs).find(a=>a.length===2);
 if(pr){pr[0].stable=true;pr[1].stable=false;g.objectives.filter(o=>!pr.includes(o)).forEach(o=>{o.stable=true;});setChoose(g,(gm,name,list)=>/Violent Tremor: ¿usar/.test(name)?'Sí':list[0]);g.ghTwistStartRound();hit('P10-tremor');if(!(pr[0].stable===false&&pr[1].stable===true))viol('P10-tremor',`par ${pr[0].type}: ${pr[0].stable}/${pr[1].stable}, esperado false/true`);
  // sin underdog o sin usarlo no cambia
  pr[0].stable=true;pr[1].stable=false;g.underdogP=-1;g.ghTwistStartRound();hit('P10-tremor');if(!(pr[0].stable===true&&pr[1].stable===false))viol('P10-tremor','sin underdog no debe usarse');}}
// ================= E7 Plan 11 To the Ships! =================
{const g=mkGame(11);const all=g.objectives.slice();for(const ty of ['hammer','sun','lion','comet']){const t=all.find(o=>o.type===ty);if(!t)continue;g.objectives=all.slice();g.underdogP=1;setChoose(g,(gm,name,list)=>/To the Ships.*objetivo/.test(name)?(list.includes(t)?t:list[0]):list[0]);let offered=null;setChoose(g,(gm,name,list)=>{if(/To the Ships.*objetivo/.test(name)){offered=list.slice();return list.includes(t)?t:list[0];}return list[0];});
  g.ghTwistStartRound();hit('P11-ships');const removed=all.filter(o=>!g.objectives.includes(o));
  if(ty==='lion'||ty==='comet'){if(offered&&offered.includes(t))viol('P11-ships',`se ofrece retirar un objetivo ${ty}`);}else{if(removed.length!==1||removed[0]!==t)viol('P11-ships',`${ty}: retirados ${removed.length}`);}
  if(offered&&offered.some(o=>o.type!=='hammer'&&o.type!=='sun'))viol('P11-ships','se ofrece un tipo no permitido');}}
// ================= E8 Plan 12 Arcane Charge (geometría independiente) =================
{const g=mkGame(12);const all=g.objectives.slice();let used=0;
 for(let it=0;it<400*MUL;it++){g.objectives=all.slice();const prim=all.find(o=>o.type==='sun')||all[0];g.gh.primary=prim;g.underdogP=1;
  const px=5+rnd()*50,py=5+rnd()*34;g.terrain=[{kind:'Place of Power',pop:true,noCover:true,x0:px-1,x1:px+1,y0:py-1,y1:py+1,cx:px,cy:py}];
  // objetivos secundarios: unos en la línea y otros no
  const sec=all.filter(o=>o!==prim);const dx=px-prim.x,dy=py-prim.y,L=Math.hypot(dx,dy);
  sec.forEach(o=>{if(rnd()<0.5&&L>2){const t=0.1+rnd()*0.8;const off=(rnd()<0.5?-1:1)*(rnd()<0.5?rnd()*0.7:0.9+rnd()*1.2);o.x=prim.x+dx*t+(-dy/L)*off;o.y=prim.y+dy*t+(dx/L)*off;}});
  away(g);const ctlr=(()=>{const u=g.units.find(x=>x.owner===1);at(u,px,py);return u;})();
  setChoose(g,(gm,name,list)=>/Arcane Charge: ¿usar/.test(name)?'Sí':list[0]);
  // esperado: primer secundario cruzado (por la línea primaria→PoP) con radio de marcador 0.7874
  let best=null,bd=1e9;for(const o of sec){const t=((o.x-prim.x)*dx+(o.y-prim.y)*dy)/(L*L);if(t<0||t>1)continue;const d=Math.abs((o.x-prim.x)*dy-(o.y-prim.y)*dx)/L;if(d<=0.7874&&t*L<bd){bd=t*L;best=o;}}
  const had=g.ghPlaceCtl({x:px,y:py})===1;if(!had)continue;used++;g.ghTwistStartRound();hit('P12-arcane');const exp=best||prim;if(g.gh.primary!==exp)viol('P12-arcane',`motor ${all.indexOf(g.gh.primary)} esperado ${all.indexOf(exp)} (L=${L.toFixed(1)})`);
  sec.forEach((o,i)=>{});}
 CHK.P12_casos=used;
 // varios Places of Power: la elección es del underdog (no aleatoria)
 {g.objectives=all.slice();g.gh.primary=all.find(o=>o.type==='sun');g.underdogP=1;g.terrain=[{kind:'Place of Power',pop:true,x0:9,x1:11,y0:9,y1:11,cx:10,cy:10},{kind:'Place of Power',pop:true,x0:49,x1:51,y0:29,y1:31,cx:50,cy:30}];away(g);const u=g.units.find(x=>x.owner===1);at(u,10,10);const u2=g.units.filter(x=>x.owner===1)[1];at(u2,50,30);let asked=false;
  setChoose(g,(gm,name,list)=>{if(/Arcane Charge: Place of Power/.test(name)){asked=true;return list[0];}return /Arcane Charge: ¿usar/.test(name)?'Sí':list[0];});g.ghTwistStartRound();hit('P12-eleccion');if(!asked)viol('P12-eleccion','con 2 Places of Power controlados el motor no pregunta cuál usar');}}
// Core 32.0: «wholly outside» = ninguna parte de la peana dentro del territorio (centro + 32 puntos del borde)
// ================= E9 Plan 1 Determined Defenders / Secure the Gateway =================
{const g=mkGame(1);const att=g.cfg.attacker;g.underdogP=1;away(g);setChoose(g,(gm,name,list)=>list[0]);g.units.forEach(u=>{u.fx=[];});g.gh.plan=1;g.ghTwistStartRound();
 const Tq=p=>g.cfg.territory(p);let nIn=0,nOut=0;
 for(let it=0;it<300*MUL;it++){for(const u of g.units.filter(x=>x.owner===1)){const x=rnd()*60,y=rnd()*44;at(u,x,y);}
  for(const u of g.units){if(u.owner!==1)continue;const base=u.ctl||0;const got=g.ctlOf(u);const out=u.models.every(m=>{if(Tq(0)({x:m.x,y:m.y}))return false;for(let k=0;k<32;k++){const an=k*Math.PI/16;if(Tq(0)({x:m.x+Math.cos(an)*m.r,y:m.y+Math.sin(an)*m.r}))return false;}return true;});const exp=base+(out?3:0);hit('P1-DD');if(got!==exp)viol('P1-DD',`${u.name}: ctl ${got}, esperado ${exp} (wholly fuera del territorio enemigo: ${out})`);if(out)nOut++;else nIn++;}
  // el rival (no underdog) no recibe el bonus
  for(const u of g.units.filter(x=>x.owner===0)){const x=rnd()*60,y=rnd()*44;at(u,x,y);if(g.ctlOf(u)!==(u.ctl||0))viol('P1-DD','el no-underdog recibe Determined Defenders');}}
 CHK.P1_casos_dentro_fuera=nIn+'/'+nOut;}
// ================= E10 Plan 7 Spreading Warpfire =================
{const g=mkGame(7);const mk=()=>{g.terrain=[];const n=ri(3,6);for(let i=0;i<n;i++){const x0=3+rnd()*50,y0=3+rnd()*34,w=2+rnd()*4,h=2+rnd()*3;g.terrain.push({kind:'Obstacle',x0,y0,x1:x0+w,y1:y0+h,cx:x0+w/2,cy:y0+h/2});}};
 const rg=(a,b)=>Math.hypot(Math.max(a.x0-b.x1,0,b.x0-a.x1),Math.max(a.y0-b.y1,0,b.y0-a.y1));
 for(let it=0;it<200*MUL;it++){mk();g.terrain.forEach(T=>{T.flaming=false;});const nfl=ri(0,2);for(let i=0;i<nfl;i++)g.terrain[i].flaming=true;g.underdogP=1;away(g);
  g.units.forEach(u=>{u.dmg=0;u.hp=1e5;u.ward=0;u.fx=[];});g.units.slice().sort(()=>rnd()-.5).slice(0,8).forEach(u=>{const T=g.terrain[ri(0,g.terrain.length-1)];at(u,T.cx+(rnd()-.5)*14,T.cy+(rnd()-.5)*14);u.models.forEach(m=>{m.x=Math.max(.5,Math.min(59.5,m.x));m.y=Math.max(.5,Math.min(43.5,m.y));});});
  const fl0=g.terrain.filter(T=>T.flaming);const cand=fl0.length?g.terrain.filter(T=>!T.flaming&&fl0.some(F=>rg(T,F)<=12)):g.terrain.slice();let offered=null;
  setChoose(g,(gm,name,list)=>{if(/Spreading Warpfire/.test(name)){offered=list.slice();return list[ri(0,list.length-1)];}return list[0];});
  const before=g.units.map(u=>u.dmg);g.gh.plan=7;g.ghTerrainStartRound();hit('P7-warpfire');
  if(cand.length){const nm=T=>T.kind+' ('+T.cx.toFixed(0)+','+T.cy.toFixed(0)+')';if(cand.length>1&&(!offered||offered.length!==cand.length))viol('P7-candidatos',`ofrecidos ${offered&&offered.length}, esperados ${cand.length}`);
   const fl=g.terrain.filter(T=>T.flaming);if(fl.length!==fl0.length+1)viol('P7-warpfire',`debe arder exactamente 1 más (antes ${fl0.length}, ahora ${fl.length})`);
   g.units.forEach((u,i)=>{const d=u.dmg-before[i];const near=fl.some(F=>u.models.some(m=>Math.hypot(Math.max(F.x0-m.x,0,m.x-F.x1),Math.max(F.y0-m.y,0,m.y-F.y1))-m.r<=6));hit('P7-mortales');if(near&&!(d>=1&&d<=3))viol('P7-mortales',`${u.name} a ≤6" de terreno en llamas recibió ${d}`);if(!near&&d!==0)viol('P7-mortales',`${u.name} lejos recibió ${d}`);});}}}
// ================= E11 Plan 2 Emberstone y plan 9 nuggets =================
{const g=mkGame(2);const k=g.round*10+g.turn;const p=0;const us=g.units.filter(u=>u.owner===p);away(g);
 for(const ud of [true,false]){g.underdogP=ud?p:1-p;us.forEach(u=>{u.tokens={sliver:ri(1,3)};u.chargedTurn=-1;});us[0].chargedTurn=k;setChoose(g,(gm,name,list)=>/Emberstone-Augmented Weapons: efecto/.test(name)?'+1 a impactar':list[0]);const sl0=us.map(u=>u.tokens.sliver);g.gh.plan=2;g.ghCombatStart(p);hit('P2-augmented');
  const after=us.map(u=>u.tokens.sliver||0);if(ud){if(after[0]!==0||after.slice(1).some((x,i)=>x!==sl0[i+1]))viol('P2-augmented','underdog: solo se quitan los slivers de la unidad objetivo');}else{if(after.some(x=>x!==0))viol('P2-augmented','no underdog: se quitan los slivers de TODAS las unidades amigas');}}
 // una unidad que no cargó no puede ser objetivo
 us.forEach(u=>{u.tokens={sliver:2};u.chargedTurn=-1;});g.ghCombatStart(p);hit('P2-augmented');if(us.some(u=>u.tokens.sliver!==2))viol('P2-augmented','se usó sin unidad que haya cargado');
 // sin slivers: no puede usarse
 us.forEach(u=>{u.tokens={sliver:0};});us[0].chargedTurn=k;let asked=false;setChoose(g,(gm,name,list)=>{if(/Emberstone-Augmented/.test(name))asked=true;return list[0];});g.ghCombatStart(p);hit('P2-augmented');if(asked)viol('P2-augmented','se ofrece sin slivers');}
{const g=mkGame(9);const p=0;const us=g.units.filter(u=>u.owner===p);const sun=g.objectives.find(o=>o.type==='sun'),lion=g.objectives.find(o=>o.type==='lion');
 // Back to Base Camp: nugget + disputa Golden Lions + no desplegada este turno
 for(const [pl,nug,lionC,exp] of [[false,true,true,true],[true,true,true,false],[false,false,true,false],[false,true,false,false]]){away(g);us.forEach(u=>{u.tokens={nugget:nug?1:0};u.placedTurn=pl?g.round*10+g.turn:-1;});at(us[0],lionC?lion.x:2,lionC?lion.y:2);let offered=false;
  setChoose(g,(gm,name,list)=>{if(/Back to Base Camp/.test(name))offered=true;return /Search the Ruin/.test(name)?'No':list[0];});g.underdogP=1;g.gh.plan=9;g._usedBack=[false,false];g.ghEndTurn(p);hit('P9-back');
  if(offered!==exp)viol('P9-back',`nugget=${nug} lions=${lionC} desplegada=${pl}: ofrecida=${offered}, esperado ${exp}`);}
 // Search the Ruin: la unidad que la usa no puede usar Back to Base Camp este turno
 away(g);us.forEach(u=>{u.tokens={nugget:0};u.placedTurn=-1;});at(us[0],sun.x,sun.y);let backOffered=false;setChoose(g,(gm,name,list)=>{if(/Back to Base Camp/.test(name))backOffered=true;return /Search the Ruin/.test(name)?'Sí':list[0];});g.underdogP=1;g._usedBack=[false,false];g.ghEndTurn(p);hit('P9-search');
 if(!(us[0].tokens.nugget))viol('P9-search','la unidad no recibe nugget');if(backOffered)viol('P9-search','la unidad que usó Search the Ruin puede usar Back to Base Camp el mismo turno');}
// ================= E12 Plan 4 Navigate the Tunnels: con exactamente 2 pasajes la unidad pasa de uno al otro =================
{const g=mkGame(4);away(g);g.terrain=[{kind:'Pasaje A',x0:8,y0:18,x1:12,y1:22,cx:10,cy:20,passage:true},{kind:'Pasaje B',x0:44,y0:18,x1:48,y1:22,cx:46,cy:20,passage:true}];
 const u=g.units.find(x=>x.owner===0&&!x.reserve&&!x.destroyed);at(u,10,20);setChoose(g,(gm,name,list)=>/Navigate the Tunnels: terreno/.test(name)?list[0]:list[0]);
 const T1=g.terrain[0],T2=g.terrain[1];g.agents.forEach(a=>{a.yesno=()=>true;});const c0=g.centroid(u);
 try{g.ghMovement(0);}catch(e){viol('P4-tunnel','excepción: '+e.message);}
 hit('P4-tunnel');const c1=g.centroid(u);const near2=Math.hypot(Math.max(T2.x0-c1.x,0,c1.x-T2.x1),Math.max(T2.y0-c1.y,0,c1.y-T2.y1));
 if(Math.hypot(c1.x-c0.x,c1.y-c0.y)<5||near2>8)viol('P4-tunnel',`con 2 pasajes la unidad no se desplazó al otro (centro ${c1.x.toFixed(1)},${c1.y.toFixed(1)}; hueco al destino ${near2.toFixed(1)})`);
 const g2=mkGame(4);away(g2);g2.terrain=[{kind:'Pasaje A',x0:8,y0:18,x1:12,y1:22,cx:10,cy:20,passage:true}];const u2=g2.units.find(x=>x.owner===0&&!x.reserve&&!x.destroyed);at(u2,10,20);const d0=g2.centroid(u2);g2.agents.forEach(a=>{a.yesno=()=>true;});g2.ghMovement(0);const d1=g2.centroid(u2);hit('P4-tunnel');
 if(Math.hypot(d1.x-d0.x,d1.y-d0.y)>1e-9)viol('P4-tunnel','con un solo pasaje la unidad no puede moverse');}
// ================= E13 Plan 4 Shifting Passages: el underdog (J1 o J2) puede reubicar los 2 pasajes; sin underdog no pasa nada =================
{for(const ud of [-1,0,1]){const g=mkGame(4);away(g);g.terrain=[0,1,2].map(i=>({kind:'Bosque'+i,x0:8+i*14,y0:18,x1:12+i*14,y1:22,cx:10+i*14,cy:20,passage:false}));g.underdogP=ud;g.agents.forEach(a=>{a.yesno=()=>true;});setChoose(g,(gm,name,list)=>list[0]);
 try{g.ghTerrainStartRound();}catch(e){viol('P4-shift','excepción: '+e.message);}hit('P4-shift');const n=g.terrain.filter(T=>T.passage).length;
 if(ud<0&&n!==0)viol('P4-shift','sin underdog no deben aparecer pasajes ('+n+')');if(ud>=0&&n!==2)viol('P4-shift','underdog J'+(ud+1)+': deben quedar exactamente 2 pasajes (hay '+n+')');}}
// ================= E14 Plan 1 Secure the Gateway: solo cuenta un Place of Power wholly en TU territorio y controlado por ti =================
{const g=mkGame(1);away(g);const caja=(pl)=>{for(let x=2;x<=50;x+=1)for(let y=2;y<=38;y+=1){const t=g.cfg.territory(pl);if([[x,y],[x+4,y],[x,y+4],[x+4,y+4]].every(([a,b])=>t({x:a,y:b})))return {x0:x,y0:y,x1:x+4,y1:y+4,cx:x+2,cy:y+2};}return null;};
 const c0=caja(0),c1=caja(1);if(!c0||!c1)viol('P1-gateway','no se hallaron cajas en los territorios');else{const U=pl=>g.units.find(x=>x.owner===pl&&!x.reserve&&!x.destroyed);const old=g.terrain;
  const unit=(pl,c)=>{for(const m of U(pl).models){m.x=c.cx;m.y=c.cy;}};
  try{g.terrain=[{...c0,kind:'Place of Power',pop:true}];unit(0,c0);hit('P1-gateway');g._tpick=null;
   if(!g.ghGateway(0))viol('P1-gateway','PoP en mi territorio y controlado por mí: debe contar');
   if(g.ghGateway(1))viol('P1-gateway','el rival no controla ni tiene en su territorio ese PoP: no debe contar');
   g.terrain=[{...c0,kind:'Bosque',pop:false}];g._tpick=null;if(g.ghGateway(0))viol('P1-gateway','un terreno que no es Place of Power no cuenta');
   g.terrain=[{...c1,kind:'Place of Power',pop:true}];unit(0,c1);g._tpick=null;if(g.ghGateway(0))viol('P1-gateway','PoP en territorio ENEMIGO no debe contar');
   g.terrain=[{...c0,kind:'Place of Power',pop:true}];unit(0,{cx:-80,cy:-80});unit(1,{cx:-80,cy:-80});g._tpick=null;if(g.ghGateway(0))viol('P1-gateway','PoP en mi territorio pero sin controlar no debe contar');}
  finally{g.terrain=old;g._tpick=null;}}}
// ================= informe =================
console.log('GH oráculo 6 (twists y Place of Power por experimento)');console.log('Comprobaciones:',JSON.stringify(CHK));
if(!V.length)console.log('Sin violaciones');else{const by={};V.forEach(v=>{const k=v.split(':')[0];(by[k]=by[k]||[]).push(v);});for(const k in by)console.log(`  ${k}: ${by[k].length} · ej: ${by[k].slice(0,2).join(' | ')}`);}
console.log('\nLÍMITES / NO VERIFICADO (incluidos en el oráculo):');LIMITS.forEach((l,i)=>console.log(` ${i+1}. ${l}`));
process.exitCode=V.length?1:0; // el ejecutor de mutación (oráculo 76) y la regresión dependen del código de salida
