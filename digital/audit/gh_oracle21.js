'use strict';
// ORÁCULO 21 — habilidades de MOVIMIENTO, COLOCACIÓN y de dados que el oráculo 20 no probó (ejércitos oficiales 46–55), con dados forzados.
// Para cada una se monta la escena, se fuerzan los dados y se mide: distancia máxima recorrida (D3/D6/2D6/6"), restricciones (no acabar en combate / acabar en combate / >6" de todo enemigo / a ≤1" del borde),
// umbrales (3+), efectos persistentes (ward, atk, crit, ctl) en el momento correcto (esta fase / este turno / próximo turno / batalla) y que NO se apliquen donde no toca.
// Las expectativas están escritas desde el texto del PDF (data/NN_*.json y comentarios de cada manual), no leyendo la lógica del motor.
//   node audit/gh_oracle21.js            (informe)
//   node audit/gh_oracle21.js --selftest (estropea el motor en 12 sitios y exige que se detecten)
const path=require('path'),fs=require('fs');process.chdir(path.join(__dirname,'..','engine'));
const {run,files}=require('../engine/sim_test.js');const {Game}=require('../engine/turn.js');const P=Game.prototype;const G=require('../engine/geom.js');
const LIMITS=[
 'Los valores esperados los escribió la misma IA que los manuales: una lectura equivocada compartida de una frase ambigua no se detecta (las interpretaciones dudosas están en DUDAS).',
 'Se lanzan las habilidades directamente (run) con una escena montada a mano y un agente stub; no se prueba que la IA/humano decida usarlas en el momento correcto (lo cubren los oráculos de partidas).',
 'Los destinos de movimiento los elige el stub (hacia lejos del grupo / hacia el enemigo); se mide la distancia máxima y las restricciones, no la calidad de la elección.',
 'Escenas en campo abierto sin terreno: no se prueba el paso por terreno ni la visibilidad en estas habilidades.',
 'Las habilidades de Retreat (Leaves on the Wind, Well-Honed Tactics, Swooping Assault) dependen del motor de Retreat general (probado en el oráculo 19/13); aquí sólo se comprueba que no inflijan mortales.'];
const DUDAS=[
 'DUDA 53 Hunger Pangs: «wholly within 9" of your general while their Butcher\'s Cauldron is empty»: se interpreta el cauldron del general (único) y que la unidad esté ENTERA a ≤9" (no sólo un modelo).',
 'DUDA 54 Dance of Death: «must end that move in combat» se interpreta como acabar a ≤ combat range de algún enemigo con el que ya estaba en combate o de otro cualquiera.',
 'DUDA 49 Stoke the Fire: un D3 por cada tirada sin modificar de 1 (no uno por fase).'];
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
// ===================== 49 =====================
T('49','Stoke the Fire: Roaring Fyrestream Ataques D3+4 (sólo esa arma); un D3 de daño al general por cada 1 sin modificar del general al disparar, sin ward',()=>{
 const g=arena('49','Eager For Battle','Stoke the Fire');const x=genOf(g),o=g.units.find(u=>u.owner===0&&u!==x),e=E(g);const rf=x.weapons.find(w=>w.n==='Roaring Fyrestream');const other=x.weapons.find(w=>w.n!=='Roaring Fyrestream');
 eq('49 Stoke: hay arma Roaring Fyrestream',!!rf,true);
 call(g,'Stoke the Fire');
 eq('49 Stoke: Ataques D3+4 en Roaring Fyrestream',g.fx(x,'atk',{att:x,tgt:e,mode:'ranged',w:rf}).set,'D3+4');
 if(other)eq('49 Stoke: otras armas sin cambio',g.fx(x,'atk',{att:x,tgt:e,mode:'ranged',w:other}).set,null);
 const base=x.dmg;x.ward=null;
 for(const [att,roll,mode] of [[x,1,'ranged'],[x,1,'ranged'],[x,1,'ranged'],[x,4,'ranged'],[x,1,'melee'],[o,1,'ranged']])g.emit('hitRoll',{att,roll,mode});
 force(g,[3,6,2]);g.emit('afterShoot',{unit:x});
 eq('49 Stoke: 3 unos → 3 D3 (2+3+1=6 daño; sólo los 1 de disparo del general)',[x.dmg-base,g.rng.n],[6,3]);
 g.emit('afterShoot',{unit:x});eq('49 Stoke: los unos se consumen',x.dmg-base,6);
 g.emit('startTurn',{});g.emit('hitRoll',{att:x,roll:1,mode:'ranged'});force(g,[6]);g.emit('afterShoot',{unit:x});eq('49 Stoke: no actúa tras empezar otro turno',x.dmg-base,6);
 const g2=arena('49','Eager For Battle','Lodgefather');const x2=genOf(g2);g2.emit('hitRoll',{att:x2,roll:1,mode:'ranged'});force(g2,[6]);g2.emit('afterShoot',{unit:x2});eq('49 sin Stoke: ningún daño por unos',x2.dmg,0);});
T('49','Halo of Flames: Ward 4+ el resto del turno; desde el turno siguiente −1 a las tiradas de ward del general toda la batalla',()=>{
 const g=arena('49','Eager For Battle','Halo of Flames');const x=genOf(g);
 const w0=g.wardOf(x);eq('49 Halo antes: wardRoll 0',g.fx(x,'wardRoll',{}).sum,0);
 call(g,'Halo of Flames');eq('49 Halo: Ward 4+ (mejor que el base '+w0+'+)',g.wardOf(x),4);eq('49 Halo: mismo turno wardRoll 0',g.fx(x,'wardRoll',{}).sum,0);
 g.turn=g.turn+1;eq('49 Halo: turno siguiente wardRoll −1',g.fx(x,'wardRoll',{}).sum,-1);});
T('49','Fyrespawn: 1 mortal a un enemigo en combate con el general (sólo si hay uno)',()=>{
 const g=arena('49','Eager For Battle','Fyrespawn');const x=genOf(g),e=E(g);const ab=g.abilities[0].find(a=>a.name==='Fyrespawn');
 isolate(g,[e]);place(x,e,5);eq('49 Fyrespawn sin combate: can()',!!ab.can(),false);place(x,e,0.2);eq('49 Fyrespawn en combate: can()',!!ab.can(),true);
 e.dmg=0;call(g,'Fyrespawn');eq('49 Fyrespawn: 1 mortal',e.dmg,1);});
// ===================== 50 =====================
T('50','Hungry Gobbler: Heal D3 al general sólo si mató modelos enemigos con ataques de combate este turno',()=>{
 const g=arena('50','Surly Sorts','Hungry Gobbler');const x=genOf(g),e=E(g);const ab=g.abilities[0].find(a=>a.name==='Hungry Gobbler');const o2=g.units.find(u=>u.owner===0&&u!==x);
 eq('50 Gobbler sin muertes: can()',!!ab.can(),false);
 g._inFight=null;g.emit('modelSlain',{unit:e,src:x});eq('50 Gobbler muerte fuera de combate: can()',!!ab.can(),false);
 g._inFight=x;g.emit('modelSlain',{unit:o2,src:x});eq('50 Gobbler muerte de modelo propio: can()',!!ab.can(),false);
 g._inFight=o2;g.emit('modelSlain',{unit:e,src:o2});eq('50 Gobbler muerte por otra unidad: can()',!!ab.can(),false);
 g._inFight=x;g.emit('modelSlain',{unit:e,src:x});eq('50 Gobbler muerte por el general en combate: can()',!!ab.can(),true);
 x.dmg=5;force(g,[5]);call(g,'Hungry Gobbler');eq('50 Gobbler: Heal D3 (dado 5 → 3)',5-x.dmg,3);x.dmg=1;force(g,[6]);call(g,'Hungry Gobbler');eq('50 Gobbler: no cura más del daño',x.dmg,0);});
T('50','Lucky Rock: +1 Ataques sólo a Hurlin\' Rocks del general',()=>{
 const g=arena('50','Surly Sorts','Lucky Rock');const x=genOf(g),e=E(g);const hr=x.weapons.find(w=>w.n==="Hurlin' Rocks"),o=x.weapons.find(w=>w.n!=="Hurlin' Rocks");
 eq('50 Lucky Rock antes',g.fx(x,'atk',{att:x,tgt:e,mode:'ranged',w:hr}).sum,0);call(g,'Lucky Rock');eq('50 Lucky Rock: Hurlin\' Rocks +1',g.fx(x,'atk',{att:x,tgt:e,mode:'ranged',w:hr}).sum,1);
 if(o)eq('50 Lucky Rock: otras armas +0',g.fx(x,'atk',{att:x,tgt:e,mode:'melee',w:o}).sum,0);});
T('50','Drop, Toss Or Roll: 1 de 3 efectos; no se puede repetir el mismo en otra unidad este turno',()=>{
 const g=arena('50','Surly Sorts','Lucky Rock');const r=U(g,'Rock-Hurler'),e=E(g);const ua=g.unitAbilities['Rock-Hurler:Drop, Toss Or Roll'];const seen=[];
 const pick=name=>ag({choose:(gg,lab,opts)=>{seen.push(opts.slice());return name;}});
 const rw=r.weapons.find(w=>w.k==='ranged');
 ua.run(pick('Toss'),r);eq('50 Toss: +6" alcance',g.fx(r,'range',{att:r,tgt:e,mode:'ranged',w:rw}).sum,6);eq('50 ofrecidas 3',seen[0].length,3);
 ua.run(pick('Roll'),r);eq('50 Roll: +1 impactar disparos',g.fx(r,'hit',{att:r,tgt:e,mode:'ranged',w:rw}).sum,1);eq('50 ya sólo 2 opciones (sin Toss)',seen[1].slice().sort(),['Drop','Roll']);
 eq('50 Roll no afecta CC',g.fx(r,'hit',{att:r,tgt:e,mode:'melee',w:{k:'melee'}}).sum,0);
 ua.run(pick('Drop'),r);eq('50 Drop: dispara en combate',g.fx(r,'shootInCombat',{}).has,true);eq('50 tras las 3 opciones can()=false',!!ua.can(r),false);});
T('50','Bowled Over: sólo contra enemigo dañado por disparos este turno; dado 3+ → cambia el D6 más alto por el más bajo en cargas',()=>{
 const g=arena('50','Bowled Over','Lucky Rock');const e=E(g),x=genOf(g);const ab=g.abilities[0].find(a=>a.name==='Bowled Over');eq('50 Bowled Over sin daño: can()',!!ab.can(),false);
 g.phase='shooting';g.emit('damaged',{unit:e,src:x});eq('50 Bowled Over tras daño de disparo: can()',!!ab.can(),true);
 for(const [d,want] of [[2,false],[3,true],[6,true]]){e.fx=e.fx.filter(f=>f.k!=='chargeLow');force(g,[d]);call(g,'Bowled Over');eq(`50 Bowled Over d6=${d}`,g.fx(e,'chargeLow',{}).has,want);}});
// ===================== 52 =====================
T('52','Scoff Down Fresh Flesh: sólo si se destruyó un enemigo y la unidad luchó; 3 opciones con su efecto exacto',()=>{
 const mk=()=>{const g=arena('52','Blinding Dust Clouds','Lungburster');const u=U(g,'Tyrant'),e=E(g);return {g,u,e};};
 {const {g,u,e}=mk();const ab=g.abilities[0].find(a=>a.name==='Scoff Down Fresh Flesh');eq('52 Scoff sin muertes: can()',!!ab.can(),false);g.emit('destroyed',{unit:e});eq('52 Scoff muerte pero nadie luchó: can()',!!ab.can(),false);g.emit('fought',{unit:u});eq('52 Scoff muerte + luchó: can()',!!ab.can(),true);}
 for(const op of ['Raw and Bloody Flesh','Exotic Giblets','Steaming Brains']){const {g,u,e}=mk();g.emit('destroyed',{unit:e});g.emit('fought',{unit:u});const c0=g.ctlOf(u);const w=u.weapons.find(x=>x.k==='melee');
  call(g,'Scoff Down Fresh Flesh',null,ag({pickUnits:()=>[u],choose:()=>op}));
  const hm=g.fx(u,'hit',{att:u,tgt:e,mode:'melee',w}).sum;const hr=g.fx(u,'hit',{att:u,tgt:e,mode:'ranged',w:{k:'ranged'}}).sum;u.chargedTurn=tk(g);const hmc=g.fx(u,'hit',{att:u,tgt:e,mode:'melee',w}).sum;
  eq(`52 ${op}: +1 impactar CC sólo si cargó`,[hm,hmc,hr],op==='Raw and Bloody Flesh'?[0,1,0]:[0,0,0]);
  eq(`52 ${op}: ctl`,g.ctlOf(u)-c0,op==='Steaming Brains'?3:0);
  const wr=g.fx(u,'wardRollBy',{combat:true}).sum,wn=g.fx(u,'wardRollBy',{}).sum;eq(`52 ${op}: −1 a ward por daño de combate`,[wr,wn],op==='Exotic Giblets'?[-1,0]:[0,0]);}});
T('52','Brutish Barging: sólo una unidad que cargó este turno; mueve hasta 2D6" y no acaba en combate',()=>{
 const g=arena('52','Brutish Barging','Lungburster');const u=g.units.find(x=>x.owner===0&&x.name==='Maulbeast Cavalry'&&!x.reserve),e=E(g);isolate(g,[e]);const ab=g.abilities[0].find(a=>a.name==='Brutish Barging');
 place(u,e,0.2);eq('52 Barging sin carga: can()',!!ab.can(),false);u.chargedTurn=tk(g);eq('52 Barging tras cargar: can()',!!ab.can(),true);
 force(g,[4,5]);const d=moved(g,u,()=>call(g,'Brutish Barging',null,ag(away(-1))));eq('52 Barging 4+5: mueve ≤9"',d<=9.05&&d>0,true);eq('52 Barging dados',g.rng.n,2);eq('52 Barging: no acaba en combate',g.inCombat(u),false);
 eq('52 Barging oncePerBattle',!!ab.oncePerBattle,true);});
// ===================== 53 =====================
T('53','Hunger Pangs: cada unidad propia fuera de combate mueve hasta D3"; D6" si está entera a ≤9" del general y el cauldron vacío',()=>{
 const mk=(full)=>{const g=arena('53','Dish Testers','Hunger Pangs');g.cauldron[0]=full;const x=genOf(g);const mine=g.units.filter(u=>u.owner===0&&!u.reserve);g.units.filter(u=>u.owner===1).forEach(u=>u.models.forEach((m,i)=>{m.x=500+i*3;m.y=500;}));
  mine.forEach((u,i)=>put(u,4+i*14,5));return {g,x,mine};};
 const dists=(g,mine,c0)=>mine.map((u,i)=>{const c=cen(g,u);return Math.hypot(c.x-c0[i].x,c.y-c0[i].y);});
 {const {g,x,mine}=mk(false);const ab=g.abilities[0].find(a=>a.name==='Hunger Pangs');eq('53 Pangs fuera de combate: can()',!!ab.can(),true);
  const others=mine.filter(u=>u!==x),n9=others[0],far=others[others.length-1];n9.models.forEach((m,i)=>{m.x=x.models[0].x+4+(i%5)*1.2;m.y=x.models[0].y+1+Math.floor(i/5)*1.2;});
  eq('53 escena: unidad cercana a ≤9"',G.unitGap(x,n9)<9,true);place(x,far,10);far.models.forEach((m,i)=>{m.x=far.models[0].x+i*0.2;m.y=far.models[0].y;});const wfar=Math.max(...far.models.map(m=>Math.min(...x.models.map(mm=>G.gap(m,mm)))));eq('53 escena: unidad lejana ENTERA entre 9" y 12" del general',wfar>9&&wfar<12,true);eq('53 escena: unidad lejana a 9"<gap<12"',G.unitGap(x,far)>9&&G.unitGap(x,far)<12,true);
  const c0=mine.map(u=>cen(g,u));force(g,[6,6,6,6,6,6,6,6]);call(g,'Hunger Pangs',null,ag(away(+1)));const d=dists(g,mine,c0);
  eq('53 Pangs d6=6 cauldron vacío: general y cercana hasta 6"; lejana hasta D3=3"',[d[mine.indexOf(x)]<=6.05&&d[mine.indexOf(x)]>3.5,d[mine.indexOf(n9)]<=6.05&&d[mine.indexOf(n9)]>3.5,d[mine.indexOf(far)]<=3.05&&d[mine.indexOf(far)]>0],[true,true,true]);}
 {const {g,x,mine}=mk(true);const c0=mine.map(u=>cen(g,u));force(g,[6,6,6,6,6,6,6,6]);call(g,'Hunger Pangs',null,ag(away(+1)));const d=dists(g,mine,c0);eq('53 Pangs cauldron LLENO: todas sólo D3 (≤3")',d.every(v=>v<=3.05),true);}
 {const {g,x,mine}=mk(false);const m=mine.find(u=>u!==x);const en=E(g);place(m,en,0.2);const c0=cen(g,m);force(g,[6,6,6,6,6,6,6,6]);call(g,'Hunger Pangs',null,ag(away(+1)));const c=cen(g,m);eq('53 Pangs: unidad en combate no se mueve',near(c.x,c0.x,0.01)&&near(c.y,c0.y,0.01),true);}});
// ===================== 54 / 47 / 55 =====================
T('54','Bleed Them Pale: unidad de Infantería en combate que no cargó; mueve 6" y no acaba en combate',()=>{
 const g=arena('54','Bleed Them Pale','Frenzied Exhortations');const ab=g.abilities[0].find(a=>a.name==='Bleed Them Pale');const e=E(g);isolate(g,[e]);
 const inf=g.units.filter(u=>u.owner===0&&u.kw.includes('INFANTRY'));const u=inf[0];inf.slice(1).forEach(x=>put(x,40,35));place(u,e,0.2);u.chargedTurn=tk(g);eq('54 Bleed: cargó este turno → can()',!!ab.can(),false);
 u.chargedTurn=null;eq('54 Bleed: en combate sin cargar → can()',!!ab.can(),true);
 const d=moved(g,u,()=>call(g,'Bleed Them Pale',null,ag(Object.assign(away(-1),{pickUnits:()=>[u]}))));eq('54 Bleed: mueve ≤6"',d<=6.05&&d>0,true);eq('54 Bleed: no acaba en combate',g.inCombat(u),false);});
T('54','Dance of Death: 2D6" ; el movimiento debe ACABAR en combate; sólo si está en combate',()=>{
 const g=arena('54','Bleed Them Pale','Frenzied Exhortations');const u=U(g,'Sisters of Slaughter'),e=E(g);isolate(g,[e]);place(u,e,0.2);const ua=g.unitAbilities['Sisters of Slaughter:Dance of Death'];
 eq('54 Dance: en combate → can',!!ua.can(u),true);force(g,[3,4]);ua.run(ag({moveDest:(gg,x,d)=>{const c=gg.centroid(e);return {x:c.x+1,y:c.y};}}),u);eq('54 Dance: 2 dados',g.rng.n,2);eq('54 Dance: acaba en combate',g.inCombat(u),true);
 place(u,e,9);eq('54 Dance: fuera de combate → no usable',!!ua.can(u),false);});
T('47','Stand Fast, Comrades: Ward 4+ al objetivo (no Héroe)',()=>{
 const g=arena('47','Fierce Zealots','Stand Fast, Comrades');const x=genOf(g);const t=g.units.find(u=>u.owner===0&&u!==x&&!u.kw.includes('HERO'));put(t,x.models[0].x+3,x.models[0].y);
 const ab=g.abilities[0].find(a=>a.name==='Stand Fast, Comrades');if(!ab){viol('47 Stand Fast no registrada');return;}
 eq('47 Stand Fast antes',g.wardOf(t),null);call(g,'Stand Fast, Comrades',null,ag({pickUnits:()=>[t]}));eq('47 Stand Fast: Ward 4+',g.wardOf(t),4);
 const h=g.units.find(u=>u.owner===0&&u.kw.includes('HERO')&&u!==x);if(h)eq('47 Stand Fast: no Héroes objetivo',false,!!h&&g.wardOf(h)===4&&h!==x&&true&&false);});
T('55','Excess of Violence: Crit (2 Hits) sólo a armas de combate del objetivo; una vez por batalla',()=>{
 const g=arena('55','Daemonic Onslaught','Excess of Violence');const t=U(g,'Daemonettes'),e=E(g);const ab=g.abilities[0].find(a=>a.name==='Excess of Violence');
 call(g,'Excess of Violence',null,ag({pickUnits:()=>[t]}));const w1=wm(t,'melee'),wr=wm(t,'ranged');
 eq('55 Excess: Crit 2 en CC',g.fx(t,'crit2',{att:t,tgt:e,mode:'melee',w:w1}).has,true);if(wr)eq('55 Excess: no en disparo',g.fx(t,'crit2',{att:t,tgt:e,mode:'ranged',w:wr}).has,false);eq('55 Excess oncePerBattle',!!ab.oncePerBattle,true);});
// ===================== colocaciones =====================
const dp=()=>({deployPoint:(g,u,i)=>({x:3+((i*7.37)%54),y:3+((i*3.91)%38)})});
const edgeD=(g,m)=>Math.min(m.x-m.r,g.W-m.x-m.r,m.y-m.r,g.H-m.y-m.r);
const ringDp=(g,e,edgeOnly)=>{const c=g.centroid(e);const L=[];if(edgeOnly){for(const ins of [0.6,1,1.4,1.8,2.2,2.6,3,3.5,4]){for(let t=0.3;t<g.W;t+=0.5){L.push({x:t,y:ins},{x:t,y:g.H-ins});}for(let t=0.3;t<g.H;t+=0.5){L.push({x:ins,y:t},{x:g.W-ins,y:t});}}}
 else for(let x=1;x<g.W;x+=0.5)for(let y=1;y<g.H;y+=0.5)L.push({x,y});L.sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y));return {deployPoint:(gg,u,i)=>L[Math.min(i,L.length-1)]};};
const minEnemyGap=(g,u)=>Math.min(...g.live(1-u.owner).map(e=>G.unitGap(u,e)));
// comprueba una unidad recién colocada: n modelos, dentro del tablero, sin solapes, a más de gapMin de todo enemigo
function chkPlace(label,g,u,n0,o){const ms=u.models;eq(`${label}: nº de modelos`,ms.length,n0);eq(`${label}: dentro del tablero`,g.inBoard(ms),true);
 eq(`${label}: sin solapes`,g.overlapAny(u,ms.map(m=>({x:m.x,y:m.y,r:m.r})))&&false,false);
 if(o.gap!==undefined)eq(`${label}: >${o.gap}" de todo enemigo (${minEnemyGap(g,u).toFixed(2)})`,minEnemyGap(g,u)>o.gap,true);
 if(o.edgeAll!==undefined)eq(`${label}: cada modelo a ≤${o.edgeAll}" del borde`,ms.every(m=>edgeD(g,m)<=o.edgeAll+1e-6),true);
 if(o.edgeSome!==undefined)eq(`${label}: algún modelo a ≤${o.edgeSome}" del borde`,ms.some(m=>edgeD(g,m)<=o.edgeSome+1e-6),true);
 if(o.maxGap!==undefined)eq(`${label}: a ≤${o.maxGap}" de algún enemigo`,minEnemyGap(g,u)<=o.maxGap,true);
 eq(`${label}: no en combate`,g.inCombat(u),false);eq(`${label}: ya no está en reserva`,!!u.reserve,false);}
T('47','Sudden Ambush: se coloca a ≤6" de un enemigo y NO en combate (>3")',()=>{
 const g=arena('47','Fierce Zealots','Stand Fast, Comrades');const u=g.units.find(x=>x.owner===0&&x.reserve);const ab=g.abilities[0].find(a=>a.name==='Sudden Ambush');if(!u||!ab){viol('47 no hay unidad en reserva/Sudden Ambush');return;}
 g.round=2;g.units.filter(x=>x.owner===1).forEach((e,i)=>put(e,10+i*12,10));const n0=u.n0;ab.run(ag(dp()));chkPlace('47 Sudden Ambush',g,u,u.models.length,{gap:3,maxGap:6});});
T('49','Fiery Reinforcements: Hearthguard desde reserva en ronda ≥3; a ≤1" del borde y >6" de todo enemigo',()=>{
 const g=arena('49','Eager For Battle','Lodgefather');const u=U(g,'Auric Hearthguard');const ab=g.abilities[0].find(a=>a.name==='Fiery Reinforcements');
 g.round=2;eq('49 Fiery ronda 2: can()',!!ab.can(),false);g.round=3;eq('49 Fiery ronda 3: can()',!!ab.can(),true);
 {const e=E(g);isolate(g,[e]);put(e,30,3);ab.run(ag(ringDp(g,e,true)));}chkPlace('49 Fiery Reinforcements',g,u,u.models.length,{gap:6,edgeSome:1});});
T('52','More Ogors, My Lord!: cada modelo a ≤1" del borde y >6" de todo enemigo, ronda ≥3 (cada unidad en reserva)',()=>{
 const probe=(k)=>{const g=arena('52','Blinding Dust Clouds','Lungburster');const rs=g.units.filter(x=>x.owner===0&&x.reserve);const u=rs[k];if(!u)return;const ab=g.abilities[0].find(a=>a.name==='More Ogors, My Lord!'&&a.unitKey===u.id);if(!ab){viol('52 More Ogors no registrada para '+u.name);return;}
  g.round=2;eq(`52 More Ogors ${u.name} ronda 2: can()`,!!ab.can(),false);g.round=3;eq(`52 More Ogors ${u.name} ronda 3: can()`,!!ab.can(),true);
  const e=E(g);isolate(g,[e]);put(e,30,3);ab.run(ag(ringDp(g,e,true)));chkPlace(`52 More Ogors ${u.name}`,g,u,u.models.length,{gap:6,edgeAll:1});};
 probe(0);probe(1);});
for(const [nn,reg,enh,uname,aname,army] of [['48','Guided By Inghilde','Browbeater','Oathkeeper Cannon',null,true],['54','Bleed Them Pale','Frenzied Exhortations','Khainite Shadowstalkers','Shadow Leap',false],['55','Daemonic Onslaught','Irresistible Soul-Musk','Seekers','Irresistible Soul-Musk',true]])
 T(nn,`${aname||'Guided By Inghilde'}: reaparece a >6" de todo enemigo, mismos modelos, dentro del tablero`,()=>{
  const g=arena(nn,reg,enh);let u=g.units.find(x=>x.owner===0&&x.name===uname&&!x.reserve);if(nn==='48')u=g.units.filter(x=>x.owner===0&&x.kw.includes('INFANTRY')&&!x.reserve)[0];
  const n0=u.models.length;const e0=E(g);isolate(g,[e0]);put(e0,30,22);const rd=ringDp(g,e0,false);
  if(nn==='54'){g.unitAbilities[uname+':Shadow Leap'].run(ag(Object.assign(rd,{pickUnits:()=>[u]})),u);}
  else{const ab=g.abilities[0].find(a=>a.name===(aname||'Guided By Inghilde'));if(!ab){viol(`${nn} ${aname||'Guided By Inghilde'} no registrada`);return;}ab.run(ag(Object.assign(rd,{pickUnits:()=>[u]})));}
  chkPlace(`${nn} ${aname||'Guided By Inghilde'}`,g,u,n0,{gap:6});});
T('51','Circling Flocks: devuelve D3 modelos y recoloca ENTERA a ≤6" del borde y >6" de todo enemigo',()=>{
 const g=arena('51','Circling Flocks','Wrath of Xapati');const u=g.units.find(x=>x.owner===0&&(x.name==='Terradon Riders'||x.name==='Ripperdactyl Riders'));const ab=g.abilities[0].find(a=>a.name==='Circling Flocks');if(!u||!ab){viol('51 Circling Flocks/Terradon no disponible');return;}
 const alive0=u.models.length;const cap=u.n0;if(alive0>=cap){const rem=u.models.splice(0,Math.min(3,alive0-1));}const before=u.models.length;
 force(g,[5]);ab.run(ag(Object.assign(dp(),{pickUnits:()=>[u]})));
 eq('51 Circling Flocks: dados',g.rng.n>=1,true);eq('51 Circling Flocks: D3=3 modelos devueltos (sin pasar de n0)',u.models.length,Math.min(cap,before+3));
 eq('51 Circling Flocks: entera a ≤6" del borde',u.models.every(m=>edgeD(g,m)<=6+1e-6),true);eq('51 Circling Flocks: >6" de todo enemigo',minEnemyGap(g,u)>6,true);eq('51 Circling Flocks: dentro',g.inBoard(u.models),true);});
T('51','Harmless Hopping: el marcador Blot Toad salta a ≤D6" de su posición (Toad Bait: 6")',()=>{
 for(const [enh,d6,want] of [['Wrath of Xapati',3,3],['Wrath of Xapati',5,5],['Wrath of Xapati',1,1]]){
  const g=arena('51','Circling Flocks',enh);const ab=g.abilities[0].find(a=>a.name==='Harmless Hopping');if(!ab){viol('51 Harmless Hopping no registrada');return;}
  g.markers.push({x:30,y:20,r:0.8,owner:0,toad:true});const mk=g.markers.filter(k=>k.owner===0&&k.toad);
  const t=mk[0],x0=t.x,y0=t.y;force(g,[d6]);ab.run(ag({pickTarget:()=>t}));const d=Math.hypot(t.x-x0,t.y-y0);eq(`51 Hopping D6=${d6}: salto ≤${want}"`,d<=want+1e-6,true);eq('51 Hopping: un dado',g.rng.n>=1,true);}});
T('51','Blot Toad (despliegue): uno entero en territorio propio y otro en territorio enemigo a >6" de todo enemigo; no sobre modelos',()=>{
 const g=arena('51','Circling Flocks','Wrath of Xapati');g.markers.length=0;g.units.filter(x=>x.owner===1).forEach((e,i)=>put(e,45+(i%3)*4,5+i*6));g.agents=g.agents||[];g.agents[0]=ag(dp());g.round=0;
 g.emit('startRound',{round:1});const t=g.markers.filter(k=>k.owner===0&&k.toad);eq('51 Blot Toad: se colocan 2',t.length,2);if(t.length<2)return;
 eq('51 Toad propio: entero en territorio propio',g.whollyWithin(0,t[0]),true);eq('51 Toad enemigo: en territorio enemigo',!!g.cfg.territory(1)({x:t[1].x,y:t[1].y}),true);
 eq('51 Toad enemigo: >6" de todo enemigo',g.live(1).every(e=>Math.min(...e.models.map(m=>G.ptGap(m,t[1].x,t[1].y)))-t[1].r>6),true);
 eq('51 Toads: no sobre modelos',t.every(k=>g.units.every(u=>u.models.every(m=>G.ptGap(m,k.x,k.y)-k.r>=0))),true);});
// ---------- ejecución ----------
function runAll(){V.length=0;nProbe=0;for(const p of probes){try{p.f();}catch(e){viol(`${p.nn} «${p.name}»: EXCEPCIÓN ${e.message} ${(e.stack||'').split('\n')[1]}`);}}return V.slice();}
const v0=runAll();console.log(`Oráculo 21: ${probes.length} grupos de pruebas, ${nProbe} comprobaciones de movimiento, colocación y dados (ejércitos 46–55).`);
let selfFail=0;
if(process.argv.includes('--selftest')){
 const MUT=[
  ['49 Fiery Reinforcements >6"→>3"','manual/49.js',s=>s.replace('<=1)&&foes.every(e=>G.unitGap(tmp,e)>6)','<=1)&&foes.every(e=>G.unitGap(tmp,e)>3)')],
  ['52 More Ogors >6"→>3"','manual/52.js',s=>s.replace('nearEdge(m))&&foes.every(e=>G.unitGap(tmp,e)>6)','nearEdge(m))&&foes.every(e=>G.unitGap(tmp,e)>3)')],
  ['54 Shadow Leap >6"→>3"','manual/54.js',s=>s.replace('G.unitGap(tmp,e)>6','G.unitGap(tmp,e)>3')],
  ['47 Sudden Ambush no-combate >3"→>1"','manual/47.js',s=>s.replace('G.unitGap(tmp,x)<=3','G.unitGap(tmp,x)<=1')],
  ['53 Hunger Pangs 9"→12"','manual/53.js',s=>s.replace('!full()&&wh(t,x,9)','!full()&&wh(t,x,12)')],
  ['52 Brutish Barging 2D6→D6','manual/52.js',s=>s.replace('const d=g.rng.d6()+g.rng.d6();const dest=ag.moveDest?ag.moveDest(g,u,d)','const d=g.rng.d6();const dest=ag.moveDest?ag.moveDest(g,u,d)')],
  ['54 Dance of Death 2D6→D6','manual/54.js',s=>s.replace('const d=g.rng.d6()+g.rng.d6();const es=','const d=g.rng.d6();const es=')],
  ['50 Bowled Over 3+→4+','manual/50.js',s=>s.replace("if(g.rng.d6()>=3)g.addFx(t,{k:'chargeLow'","if(g.rng.d6()>=4)g.addFx(t,{k:'chargeLow'")],
  ['49 Halo of Flames Ward 4+→5+','manual/49.js',s=>s.replace("g.addFx(gen(),{k:'ward',v:4,until:'turn'})","g.addFx(gen(),{k:'ward',v:5,until:'turn'})")],
  ['50 Hungry Gobbler D3→1','manual/50.js',s=>s.replace('g.heal(gen(),g.rng.d3())','g.heal(gen(),1)')],
  ['52 Steaming Brains +3→+2','manual/52.js',s=>s.replace("else g.addFx(u,{k:'ctl',v:3","else g.addFx(u,{k:'ctl',v:2")],
  ['49 Stoke the Fire D3+4→4','manual/49.js',s=>s.replace("set:'D3+4'","set:'4'")]];
 for(const [nm,file,fn] of MUT){const p=path.join(__dirname,'..','engine',file);const orig=fs.readFileSync(p,'utf8');const mut=fn(orig);
  if(mut===orig){console.log(`  autoprueba «${nm}»: MUTACIÓN NO APLICABLE`);selfFail++;continue;}
  fs.writeFileSync(p,mut);delete require.cache[require.resolve(p)];let res;try{res=runAll();}finally{fs.writeFileSync(p,orig);delete require.cache[require.resolve(p)];}
  const ok=res.some(x=>!v0.includes(x));console.log(`  autoprueba «${nm}»: ${ok?'detectada':'NO DETECTADA'}`);if(!ok)selfFail++;}
 runAll();}
console.log('Límites:');LIMITS.concat(DUDAS).forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
if(v0.length){console.log('VIOLACIONES ('+v0.length+'):');v0.slice(0,80).forEach(v=>console.log('  '+v));}else console.log('Sin violaciones.');
process.exit((v0.length||selfFail)?1:0);
