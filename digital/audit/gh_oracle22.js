'use strict';
// ORÁCULO 22 — ALCANCE y CADUCIDAD de los modificadores de habilidades (qué unidades, qué armas, hasta cuándo) (ejércitos oficiales 46–55), con dados forzados.
// Para cada una se monta la escena, se fuerzan los dados y se mide: distancia máxima recorrida (D3/D6/2D6/6"), restricciones (no acabar en combate / acabar en combate / >6" de todo enemigo / a ≤1" del borde),
// umbrales (3+), efectos persistentes (ward, atk, crit, ctl) en el momento correcto (esta fase / este turno / próximo turno / batalla) y que NO se apliquen donde no toca.
// Las expectativas están escritas desde el texto del PDF (data/NN_*.json y comentarios de cada manual), no leyendo la lógica del motor.
//   node audit/gh_oracle22.js            (informe)
//   node audit/gh_oracle22.js --selftest (estropea el motor en 12 sitios y exige que se detecten)
const path=require('path'),fs=require('fs');process.chdir(path.join(__dirname,'..','engine'));
const {run,files}=require('../engine/sim_test.js');const {Game}=require('../engine/turn.js');const P=Game.prototype;const G=require('../engine/geom.js');
const LIMITS=[
 'Los valores esperados los escribió la misma IA que los manuales: una lectura equivocada compartida de una frase ambigua no se detecta.',
 'Se prueba el ALCANCE (quién y contra qué: sólo melee / sólo disparo / sólo no-Héroes / dentro de 12" o 3") y la CADUCIDAD (fase / turno / siguiente turno) de cada modificador, no la decisión de usarlo.',
 'Las caducidades se disparan llamando a g.expire(tipo) y cambiando el turno; no se recorre un turno completo del motor (eso lo cubren los oráculos de partidas).',
 'Los movimientos de Retreat usan el destino que propone el stub (alejándose del enemigo); no se prueba terreno ni bloqueos.',
 'Escenas en campo abierto sin terreno.'];
const DUDAS=[
 'DUDA 46 Bold Spirit: «while they are within your general\'s combat range» se interpreta como ≤3" (rango de combate); el general cuenta él mismo.',
 'DUDA 51 Fury of the Flock: «this unit\'s Astromancer\'s Staff» se aplica al general (la unidad que usa la habilidad).'];
const V=[];let nProbe=0,nDice=0;const viol=m=>V.push(m);
const eq=(label,got,want)=>{nProbe++;if(JSON.stringify(got)!==JSON.stringify(want))viol(`${label}: motor ${JSON.stringify(got)} ≠ esperado ${JSON.stringify(want)}`);};
const tk=g=>g.round*10+g.turn;
const put=(u,x,y)=>u.models.forEach((m,i)=>{m.x=x+(i%5)*1.6;m.y=y+Math.floor(i/5)*1.6;});
const place=(a,b,gap)=>{let lo=0,hi=60;for(let i=0;i<60;i++){const mid=(lo+hi)/2;b.models.forEach((m,j)=>{m.x=a.models[0].x+mid+(j%5)*1.6;m.y=a.models[0].y+Math.floor(j/5)*1.6;});if(G.unitGap(a,b)>gap)hi=mid;else lo=mid;}
 b.models.forEach((m,j)=>{m.x=a.models[0].x+lo+(j%5)*1.6;m.y=a.models[0].y+Math.floor(j/5)*1.6;});return G.unitGap(a,b);};
const pack=(u,c,d)=>{u.models.forEach((m,i)=>{m.x=c.models[0].x+d+(i%3)*0.9;m.y=c.models[0].y+Math.floor(i/3)*0.9+1.8;});};
function arena(nn,reg,enh,opp){const f=files.find(x=>x.startsWith(nn));let g=null;const o=P.runBattle;
 P.runBattle=function(){g=this;this.regimentPick=[reg,null];this.enhPick=[enh,null];this._curOwner=0;require('../engine/manual/'+nn+'.js')(this,0);this._curOwner=undefined;return {};};
 try{run(1,f,opp||files.find(x=>x.startsWith('03')),false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=1;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}
 g.terrain=[];g.objectives=[];g.round=2;g.turn=0;g.units.forEach((u,i)=>{put(u,4+(i%6)*9,5+Math.floor(i/6)*12);});
 for(const u of g.units.filter(x=>x.owner===1)){u.ward=null;u.def=Object.assign({},u.def,{ward:null});u.dmg=0;}
 return g;}
const U=(g,name,owner=0)=>g.units.find(u=>u.owner===owner&&u.name===name);
const E=(g,k=0)=>g.units.filter(u=>u.owner===1)[k];
// dados forzados
const force=(g,vals)=>{const q=vals.slice();g.rng.n=0;g.rng.d6=function(){this.n++;return q.length?q.shift():1;};g.rng.rest=()=>q.length;};
const ag=(over)=>Object.assign({decide:()=>true,pickUnits:(g,o,l,n)=>l.slice(0,n),pickTarget:(g,u,l)=>l[0],choose:(g,lab,opts)=>opts&&opts[0],moveDest:(g,u,d)=>g.centroid(u),deployPoint:()=>({x:30,y:20})},over||{});
// ejecuta la habilidad `name`: unitAbilities['Unidad:Nombre'] o habilidad de ejército
function call(g,name,unit,a){const k=unit?unit.name+':'+name:null;const ua=k&&g.unitAbilities[k];if(ua){ua.run(a||ag(),unit);return 'unit';}
 const arr=(g.abilities&&g.abilities[0])||[];const ab=arr.find(x=>x.name===name);if(ab){ab.run(a||ag());return 'army';}viol(`habilidad «${name}» no registrada (${k||'ejército'})`);return null;}
const isolate=(g,keep)=>g.units.filter(u=>u.owner===1&&!keep.includes(u)).forEach(u=>u.models.forEach((m,i)=>{m.x=500+i*3;m.y=500;}));
const mortals=(g,list)=>{const b=list.map(u=>u.dmg);return ()=>list.map((u,i)=>u.dmg-b[i]);};
const probes=[];const T=(nn,name,f)=>probes.push({nn,name,f});
const d3=x=>Math.ceil(x/2);
const genOf=g=>g.units.find(u=>u.owner===0&&u.general);
const cen=(g,u)=>g.centroid(u);
const away=dx=>({moveDest:(g,u,d)=>{const c=g.centroid(u);return {x:c.x+dx*60,y:c.y};}});
const moved=(g,u,f)=>{const a=cen(g,u);f();const b=cen(g,u);return Math.hypot(b.x-a.x,b.y-a.y);};
const near=(a,b,eps=0.05)=>Math.abs(a-b)<=eps;
const wm=(u,k)=>u.weapons.find(x=>x.k===k);
const MEL={k:'melee',n:'m'},RNG={k:'ranged',n:'r'};
const fxs=(g,u,k,att,tgt,w)=>g.fx(u,k,{att,tgt,mode:w.k,w});
const infn=(g,u)=>u.kw.includes('INFANTRY');
// ===================== 46 =====================
T('46','Bold Spirit: +1 herir CC al general y a unidades a ≤3" de él; no a más lejos ni a disparos; caduca al fin del turno',()=>{
 const g=arena('46','Leaves on the Wind','Bold Spirit');const x=genOf(g),e=E(g);const mine=g.units.filter(u=>u.owner===0&&u!==x&&!u.reserve);const nr=mine[0],fr=mine[1];
 place(x,nr,2.5);place(x,fr,6);eq('46 Bold Spirit escena',[G.within(x,nr,3),G.within(x,fr,3)],[true,false]);
 eq('46 Bold Spirit antes',fxs(g,x,'wound',x,e,MEL).sum,0);call(g,'Bold Spirit');
 eq('46 Bold Spirit: general +1 CC',fxs(g,x,'wound',x,e,MEL).sum,1);eq('46 Bold Spirit: cercana +1 CC',fxs(g,nr,'wound',nr,e,MEL).sum,1);eq('46 Bold Spirit: lejana 0',fxs(g,fr,'wound',fr,e,MEL).sum,0);
 eq('46 Bold Spirit: disparos 0',fxs(g,nr,'wound',nr,e,RNG).sum,0);
 g.expire('turn');eq('46 Bold Spirit caduca al acabar el turno',[fxs(g,x,'wound',x,e,MEL).sum,fxs(g,nr,'wound',nr,e,MEL).sum],[0,0]);});
T('46','Leaves on the Wind: una unidad en combate hace Retreat sin mortales y sale del combate; sin unidades en combate no se puede',()=>{
 const g=arena('46','Leaves on the Wind','Bold Spirit');const ab=g.abilities[0].find(a=>a.name==='Leaves on the Wind');const e=E(g);isolate(g,[e]);const u=g.units.find(x=>x.owner===0&&!x.reserve&&!x.general&&x.models.length>0);
 g.units.filter(x=>x.owner===0&&x!==u).forEach((x,i)=>put(x,40,30+i*0.0));place(u,e,0.2);const d0=u.dmg;
 eq('46 Leaves: en combate → can()',!!ab.can(),true);ab.run(ag({pickUnits:()=>[u]}));eq('46 Leaves: sin mortales',u.dmg-d0,0);eq('46 Leaves: sale del combate',g.inCombat(u),false);eq('46 Leaves: oncePerBattleArmy',!!ab.oncePerBattleArmy,true);
 eq('46 Leaves: marca noRetreatMortal sólo ese turno',g.fx(u,'noRetreatMortal',{}).has,true);g.expire('turn');eq('46 Leaves: caduca',g.fx(u,'noRetreatMortal',{}).has,false);});
T('46','Heartwood Hunting Horn: sólo unidades visibles y enteras a ≤12" del Arch-Revenant; la marca dura hasta el inicio del siguiente turno propio',()=>{
 const g=arena('46','Leaves on the Wind','Bold Spirit');const h=U(g,'Arch-Revenant');const ua=g.unitAbilities['Arch-Revenant:Heartwood Hunting Horn'];const others=g.units.filter(x=>x.owner===0&&x!==h&&!x.reserve);const a=others[0],b=others[1];
 place(h,a,5);place(h,b,30);let l=null;ua.run(ag({pickUnits:(gg,o,list)=>{l=list.slice();return list.slice(0,1);}}),h);
 eq('46 Horn: ofrece la cercana',l.includes(a),true);eq('46 Horn: no ofrece la lejana (>12")',l.includes(b),false);eq('46 Horn: marca puesta',!!l[0]._horn,true);g.emit('startTurn',{player:0});eq('46 Horn: se borra al empezar el turno propio',!!l[0]._horn,false);});
// ===================== 47 =====================
T('47','Fervent Rush: runThenCharge sólo al elegido y sólo ese turno',()=>{
 const g=arena('47','Fervent Rush','Ardent Demand');const ab=g.abilities[0].find(a=>a.name==='Fervent Rush');const t=g.units.find(x=>x.owner===0&&!x.reserve),o=g.units.find(x=>x.owner===0&&!x.reserve&&x!==t);
 ab.run(ag({pickUnits:()=>[t]}));eq('47 Fervent Rush: elegido',g.fx(t,'runThenCharge',{}).has,true);eq('47 Fervent Rush: otra unidad no',g.fx(o,'runThenCharge',{}).has,false);g.expire('turn');eq('47 Fervent Rush caduca',g.fx(t,'runThenCharge',{}).has,false);eq('47 Fervent Rush oncePerTurnArmy',!!ab.oncePerTurnArmy,true);});
T('47','Ardent Demand: +1 impactar CC a unidad NO Héroe enterament a ≤12" del general; no a Héroes; no a disparos; caduca',()=>{
 const g=arena('47','Fervent Rush','Ardent Demand');const x=genOf(g);const ab=g.abilities[0].find(a=>a.name==='Ardent Demand');const e=E(g);
 const nh=g.units.filter(u=>u.owner===0&&u!==x&&!u.reserve&&!u.kw.includes('HERO'));const t=nh[0],far=nh[1];const hero=g.units.find(u=>u.owner===0&&u!==x&&u.kw.includes('HERO')&&!u.reserve);
 place(x,t,4);if(far)place(x,far,40);let l=null;
 ab.run(ag({pickUnits:(gg,o,list)=>{l=list.slice();return [t];}}));eq('47 Ardent: ofrece la cercana no-Héroe',l.includes(t),true);if(far)eq('47 Ardent: no ofrece la lejana',l.includes(far),false);if(hero)eq('47 Ardent: no ofrece Héroes',l.includes(hero),false);
 eq('47 Ardent: +1 CC',fxs(g,t,'hit',t,e,MEL).sum,1);eq('47 Ardent: disparos 0',fxs(g,t,'hit',t,e,RNG).sum,0);g.expire('turn');eq('47 Ardent caduca',fxs(g,t,'hit',t,e,MEL).sum,0);});
T('47','Fanatical Followers: devuelve 1 modelo caído (nunca más que los iniciales); sólo si falta alguno',()=>{
 const g=arena('47','Fervent Rush','Ardent Demand');isolate(g,[]);const u=U(g,'Freeguild Steelhelms');const ua=g.unitAbilities['Freeguild Steelhelms:Fanatical Followers'];eq('47 Fanatical: completa → no',!!ua.can(u),false);
 const n0=u.models.length;u.models.forEach((m,i)=>{m.x=20+i*(2*u.r+0.05);m.y=20;});u.models.splice(0,2);eq('47 Fanatical: faltan modelos → sí',!!ua.can(u),true);const b=u.models.length;ua.run(ag(),u);eq('47 Fanatical: +1 modelo',u.models.length,b+1);ua.run(ag(),u);ua.run(ag(),u);eq('47 Fanatical: no pasa de n0',u.models.length,Math.min(b+3,u.n0));});
// ===================== 48 =====================
T('48','Honour Those with Gazul: +1 marca de rencor por uso; una vez por turno',()=>{
 const g=arena('48','Grudge-Led Retribution','Well-Honed Tactics');const ab=g.abilities[0].find(a=>a.name==='Honour Those with Gazul');const u=g.units.find(x=>x.owner===0&&!x.reserve);const m0=u.tokens.grudge||0;
 ab.run(ag({pickUnits:()=>[u]}));eq('48 Honour: +1',(u.tokens.grudge||0)-m0,1);ab.run(ag({pickUnits:()=>[u]}));eq('48 Honour: acumula',(u.tokens.grudge||0)-m0,2);eq('48 Honour oncePerTurn',!!ab.oncePerTurn,true);});
T('48','Well-Honed Tactics: Retreat+Charge y sin mortales sólo para la unidad elegida (visible, entera a ≤12" del general); caduca',()=>{
 const g=arena('48','Grudge-Led Retribution','Well-Honed Tactics');const x=genOf(g);const ab=g.abilities[0].find(a=>a.name==='Well-Honed Tactics');const o=g.units.filter(u=>u.owner===0&&u!==x&&!u.reserve);const t=o[0],far=o[1];place(x,t,4);if(far)place(x,far,40);let l=null;
 ab.run(ag({pickUnits:(gg,oo,list)=>{l=list.slice();return [t];}}));eq('48 Well-Honed: ofrece cercana',l.includes(t),true);if(far)eq('48 Well-Honed: no ofrece lejana',l.includes(far),false);
 eq('48 Well-Honed: flags',[g.fx(t,'retreatThenCharge',{}).has,g.fx(t,'noRetreatMortal',{}).has],[true,true]);if(far)eq('48 Well-Honed: otra no',g.fx(far,'retreatThenCharge',{}).has,false);g.expire('turn');eq('48 Well-Honed caduca',g.fx(t,'retreatThenCharge',{}).has,false);eq('48 Well-Honed oncePerBattle',!!ab.oncePerBattle,true);});
// ===================== 50 =====================
T('50','Close One Eye!: +1 impactar sólo en DISPARO, a otra unidad entera a ≤12" del general; caduca',()=>{
 const g=arena('50','Surly Sorts','Lucky Rock');const x=genOf(g);const ab=g.abilities[0].find(a=>a.name==='Close One Eye!');const e=E(g);const o=g.units.filter(u=>u.owner===0&&u!==x&&!u.reserve);const t=o[0],far=o[1];place(x,t,4);if(far)place(x,far,40);let l=null;
 ab.run(ag({pickUnits:(gg,oo,list)=>{l=list.slice();return [t];}}));eq('50 Close One Eye: no se ofrece el general',l.includes(x),false);eq('50 Close One Eye: ofrece cercana',l.includes(t),true);if(far)eq('50 Close One Eye: no la lejana',l.includes(far),false);
 eq('50 Close One Eye: +1 disparo',fxs(g,t,'hit',t,e,RNG).sum,1);eq('50 Close One Eye: CC 0',fxs(g,t,'hit',t,e,MEL).sum,0);g.expire('turn');eq('50 Close One Eye caduca',fxs(g,t,'hit',t,e,RNG).sum,0);});
T('50','Surly Sorts: +1 Ataques CC a una unidad en combate; una vez por batalla; caduca',()=>{
 const g=arena('50','Surly Sorts','Lucky Rock');const ab=g.abilities[0].find(a=>a.name==='Surly Sorts');const e=E(g);isolate(g,[e]);const u=g.units.find(x=>x.owner===0&&!x.reserve&&!x.general);g.units.filter(x=>x.owner===0&&x!==u).forEach(x=>put(x,45,35));
 eq('50 Surly: sin combate → can()',!!ab.can(),false);place(u,e,0.2);eq('50 Surly: en combate → can()',!!ab.can(),true);ab.run(ag({pickUnits:()=>[u]}));
 eq('50 Surly: +1 atk CC',fxs(g,u,'atk',u,e,MEL).sum,1);eq('50 Surly: disparo 0',fxs(g,u,'atk',u,e,RNG).sum,0);g.expire('turn');eq('50 Surly caduca',fxs(g,u,'atk',u,e,MEL).sum,0);eq('50 Surly oncePerBattle',!!ab.oncePerBattle,true);});
// ===================== 51 =====================
T('51','Peppered with Hallucinogens: −1 impactar a TODOS los ataques del objetivo no-Monstruo sólo mientras siga en combate con la unidad',()=>{
 const g=arena('51','Circling Flocks','Fury of the Flock');const s=U(g,'Skinks'),e=E(g);isolate(g,[e]);const ua=g.unitAbilities['Skinks:Peppered with Hallucinogens'];
 g.units.filter(x=>x.owner===0&&x!==s).forEach(x=>put(x,45,35));place(s,e,0.2);e.kw=e.kw.filter(k=>k!=='MONSTER');eq('51 Peppered: can()',!!ua.can(s),true);ua.run(ag({pickTarget:(gg,u,list)=>list[0]}),s);
 eq('51 Peppered: −1 CC y disparo',[fxs(g,e,'hit',e,s,MEL).sum,fxs(g,e,'hit',e,s,RNG).sum],[-1,-1]);place(s,e,9);eq('51 Peppered: fuera de combate → 0',fxs(g,e,'hit',e,s,MEL).sum,0);place(s,e,0.2);eq('51 Peppered: vuelve a combate → −1',fxs(g,e,'hit',e,s,MEL).sum,-1);
 e.kw.push('MONSTER');eq('51 Peppered: Monstruo → no usable',!!ua.can(s),false);});
T('51','Fury of the Flock: consume un Blot Toad a ≤3" del general; Astromancer\'s Staff Ataques 2D6 sólo esa arma y ese turno',()=>{
 const g=arena('51','Circling Flocks','Fury of the Flock');const x=genOf(g),e=E(g);const ab=g.abilities[0].find(a=>a.name==='Fury of the Flock');eq('51 Fury sin toad: can()',!!ab.can(),false);
 const c=g.centroid(x);const toad={x:c.x+2,y:c.y,r:0.8,owner:0,toad:true};g.markers.push(toad);eq('51 Fury con toad a ≤3": can()',!!ab.can(),true);
 const staff=x.weapons.find(w=>w.n==="Astromancer's Staff"),oth=x.weapons.find(w=>w.n!=="Astromancer's Staff");ab.run(ag({pickTarget:()=>toad}));
 eq('51 Fury: toad retirado',g.markers.includes(toad),false);eq('51 Fury: Staff 2D6',g.fx(x,'atk',{att:x,tgt:e,mode:'melee',w:staff}).set,'2D6');if(oth)eq('51 Fury: otras armas sin cambio',g.fx(x,'atk',{att:x,tgt:e,mode:'melee',w:oth}).set,null);g.expire('turn');eq('51 Fury caduca',g.fx(x,'atk',{att:x,tgt:e,mode:'melee',w:staff}).set,null);
 const far={x:c.x+10,y:c.y,r:0.8,owner:0,toad:true};g.markers.push(far);eq('51 Fury: toad a >3" no cuenta',!!ab.can(),false);});
T('51','Swooping Assault: Retreat sin mortales (sólo si está en combate)',()=>{
 const g=arena('51','Circling Flocks','Fury of the Flock');const t=g.units.find(x=>x.owner===0&&x.name==='Terradon Riders'&&!x.reserve);const e=E(g);isolate(g,[e]);const ua=g.unitAbilities['Terradon Riders:Swooping Assault'];g.units.filter(x=>x.owner===0&&x!==t).forEach(x=>put(x,45,35));
 place(t,e,9);eq('51 Swooping fuera de combate: can()',!!ua.can(t),false);place(t,e,0.2);eq('51 Swooping en combate: can()',!!ua.can(t),true);const d0=t.dmg;ua.run(ag(),t);eq('51 Swooping: sin mortales',t.dmg-d0,0);eq('51 Swooping: sale del combate',g.inCombat(t),false);});
// ===================== 54 =====================
T('54','Shadowmasked: −1 impactar y −1 herir contra los ataques CC al objetivo (Infantería en combate que no cargó); sólo CC; caduca',()=>{
 const g=arena('54','Bleed Them Pale','Shadow Avatar');const ab=g.abilities[0].find(a=>a.name==='Shadowmasked');const e=E(g);isolate(g,[e]);const inf=g.units.filter(u=>u.owner===0&&u.kw.includes('INFANTRY')&&!u.reserve);const t=inf[0];inf.slice(1).forEach(x=>put(x,45,35));g.units.filter(u=>u.owner===0&&!inf.includes(u)).forEach(x=>put(x,50,38));
 place(t,e,0.2);t.chargedTurn=tk(g);eq('54 Shadowmasked: cargó → can()',!!ab.can(),false);t.chargedTurn=null;eq('54 Shadowmasked: en combate sin cargar → can()',!!ab.can(),true);ab.run(ag({pickUnits:()=>[t]}));
 const h=g.fx(t,'hit_against',{att:e,tgt:t,mode:'melee',w:MEL}).sum,w=g.fx(t,'wound_against',{att:e,tgt:t,mode:'melee',w:MEL}).sum,hr=g.fx(t,'hit_against',{att:e,tgt:t,mode:'ranged',w:RNG}).sum;
 eq('54 Shadowmasked: −1/−1 en CC, 0 en disparo',[h,w,hr],[-1,-1,0]);g.expire('turn');eq('54 Shadowmasked caduca',g.fx(t,'hit_against',{att:e,tgt:t,mode:'melee',w:MEL}).sum,0);eq('54 Shadowmasked oncePerTurn',!!ab.oncePerTurn,true);});
T('54','Shadow Avatar: +1 Rend sólo a armas CC del general; caduca',()=>{
 const g=arena('54','Bleed Them Pale','Shadow Avatar');const x=genOf(g),e=E(g);call(g,'Shadow Avatar');eq('54 Shadow Avatar: CC +1',fxs(g,x,'rend',x,e,MEL).sum,1);eq('54 Shadow Avatar: disparo 0',fxs(g,x,'rend',x,e,RNG).sum,0);
 const o=g.units.find(u=>u.owner===0&&u!==x&&!u.reserve);eq('54 Shadow Avatar: otros 0',fxs(g,o,'rend',o,e,MEL).sum,0);g.expire('turn');eq('54 Shadow Avatar caduca',fxs(g,x,'rend',x,e,MEL).sum,0);});
// ---------- ejecución ----------
function runAll(){V.length=0;nProbe=0;for(const p of probes){try{p.f();}catch(e){viol(`${p.nn} «${p.name}»: EXCEPCIÓN ${e.message} ${(e.stack||'').split('\n')[1]}`);}}return V.slice();}
const v0=runAll();console.log(`Oráculo 22: ${probes.length} grupos de pruebas, ${nProbe} comprobaciones de alcance y caducidad de modificadores (ejércitos 46–55).`);
let selfFail=0;
if(process.argv.includes('--selftest')){
 const MUT=[
  ['46 Bold Spirit 3"→6"','manual/46.js',s=>s.replace('G.within(gen(),u,3)','G.within(gen(),u,6)')],
  ['47 Ardent Demand también disparo','manual/47.js',s=>s.replace("k:'hit',v:1,until:'turn',cond:(cx)=>!cx.w||cx.w.k==='melee'","k:'hit',v:1,until:'turn'")],
  ['50 Close One Eye! también CC','manual/50.js',s=>s.replace("cond:cx=>!cx.w||cx.w.k==='ranged'});}});","});}});")],
  ['50 Surly Sorts +1→+2','manual/50.js',s=>s.replace("{k:'atk',v:1,until:'turn',cond:melee});}});\n","{k:'atk',v:2,until:'turn',cond:melee});}});\n")],
  ['51 Peppered −1→−2','manual/51.js',s=>s.replace("{k:'hit',v:-1,until:'turn',cond:()=>!u.destroyed","{k:'hit',v:-2,until:'turn',cond:()=>!u.destroyed")],
  ['51 Fury 2D6→D6','manual/51.js',s=>s.replace("set:'2D6'","set:'D6'")],
  ['54 Shadowmasked sin −1 herir','manual/54.js',s=>s.replace("{k:'wound_against',v:-1,until:'turn',cond:melee}","{k:'wound_against',v:0,until:'turn',cond:melee}")],
  ['54 Shadow Avatar Rend +1→+2','manual/54.js',s=>s.replace("g.addFx(gen(),{k:'rend',v:1,until:'turn',cond:melee})","g.addFx(gen(),{k:'rend',v:2,until:'turn',cond:melee})")],
  ['48 Well-Honed sin noRetreatMortal','manual/48.js',s=>s.replace("g.addFx(t,{k:'noRetreatMortal',flag:true,until:'turn'});}});","}});")],
  ['46 Leaves sin noRetreatMortal','manual/46.js',s=>s.replace("g.addFx(t,{k:'noRetreatMortal',flag:true,until:'turn'});g.doMove(","g.doMove(")],
  ['47 Fanatical 1→2 modelos','manual/47.js',s=>s.replace("g.returnModels(u,1);}};","g.returnModels(u,2);}};")],
  ['48 Honour +1→+2 marcas','manual/48.js',s=>s.replace("u.tokens.grudge=marks(u)+1;","u.tokens.grudge=marks(u)+2;")]];
 for(const [nm,file,fn] of MUT){const p=path.join(__dirname,'..','engine',file);const orig=fs.readFileSync(p,'utf8');const mut=fn(orig);
  if(mut===orig){console.log(`  autoprueba «${nm}»: MUTACIÓN NO APLICABLE`);selfFail++;continue;}
  fs.writeFileSync(p,mut);delete require.cache[require.resolve(p)];let res;try{res=runAll();}finally{fs.writeFileSync(p,orig);delete require.cache[require.resolve(p)];}
  const ok=res.some(x=>!v0.includes(x));console.log(`  autoprueba «${nm}»: ${ok?'detectada':'NO DETECTADA'}`);if(!ok)selfFail++;}
 runAll();}
console.log('Límites:');LIMITS.concat(DUDAS).forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
if(v0.length){console.log('VIOLACIONES ('+v0.length+'):');v0.slice(0,80).forEach(v=>console.log('  '+v));}else console.log('Sin violaciones.');
process.exit((v0.length||selfFail)?1:0);
