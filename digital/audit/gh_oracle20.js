'use strict';
// ORÁCULO 20 — HABILIDADES CON DADOS de los ejércitos oficiales 46–55, con DADOS FORZADOS (el oráculo 19 no podía probarlas).
// Para cada habilidad con tirada se fuerza la secuencia de dados (g.rng.d6 sustituido por una cola) y se comprueba, con los valores del texto del PDF:
//   · el UMBRAL (p. ej. «On a 3+»: con 2 no pasa, con 3 sí), · la CANTIDAD de dados tirados (p. ej. «roll 3 dice for each target»: 3×objetivos),
//   · el EFECTO exacto (daño mortal, curación, modificador, ward…), · los modificadores a la tirada (+1 si…), · y que NO ocurra nada más.
// No se leen los manuales para esperar nada: las expectativas están escritas aquí desde el texto de data/NN_*.json.
//   node audit/gh_oracle20.js            (informe)
//   node audit/gh_oracle20.js --selftest (cambia umbrales/cantidades del motor y exige que se detecten)
const path=require('path'),fs=require('fs');process.chdir(path.join(__dirname,'..','engine'));
const {run,files}=require('../engine/sim_test.js');const {Game}=require('../engine/turn.js');const P=Game.prototype;const G=require('../engine/geom.js');
const LIMITS=[
 'Los valores esperados los escribí leyendo el texto del PDF, pero los escribió la misma IA que escribió los manuales: una lectura equivocada compartida de una frase ambigua no se detecta; las interpretaciones dudosas están como DUDAS.',
 'Sólo se prueban habilidades con tirada o contador cuya ejecución puede lanzarse directamente (run) con una escena montada a mano; no se prueba que la IA/humano decida USARLAS en el momento correcto (eso lo cubren las partidas del oráculo 18) ni la legalidad de «can()» salvo donde se indica.',
 'Dados forzados: se sustituye g.rng.d6 (y por tanto d3/nd6/expr). Si una habilidad usara otra fuente de azar no se vería; el recuento de dados tirados se comprueba contra lo esperado y delata ese caso.',
 'El agente que decide es un stub determinista (elige el primer objetivo/opción); las elecciones de opciones múltiples (p. ej. Scoff Down Fresh Flesh, Drop/Toss/Roll) se prueban con la primera y la última opción sólo donde se indica.',
 'Escenas en campo abierto sin terreno (visibilidad trivial). Las habilidades de colocación/movimiento (Retreat, Shadow Leap, Guided By Inghilde…) no se prueban aquí.'];
const DUDAS=[
 'DUDA 49 Stoke the Fire: «For each unmodified hit roll of 1 … allocate D3 damage points … (ward rolls cannot be made)»: se tira el D3 por cada 1 (no un solo D3 por fase); se prueba la salida a través de las funciones del motor.',
 'DUDA 53 Butcher\'s Cauldron: «On a 1 the cauldron becomes empty; on a 2+ you can add 2 to the casting roll»: se interpreta que el bono de +2 sólo se aplica si el D3 sale ≥2 y se decide usarlo.'];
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

// ===================== 46 =====================
T('46','Spiterider Charge: D3 (+1 si quarry), con 2+ mortales = tirada',()=>{const g=arena('46','Lifebringers','Bold Spirit');const u=U(g,'Spiterider Lancers'),e=E(g);g.chords[0]=0;
 e.models.forEach(m=>{});place(u,e,0.3);u.chargedTurn=tk(g);
 for(const [d,quarry,want] of [[1,false,0],[2,false,0],[3,false,2],[5,false,3],[1,true,2],[3,true,3],[5,true,4]]){g.quarry[0]=quarry?e:null;e.dmg=0;force(g,[d]);call(g,'Spiterider Charge',u);eq(`46 Spiterider Charge d6=${d} quarry=${quarry}: mortales`,e.dmg,want);eq(`46 Spiterider Charge d6=${d}: dados tirados`,g.rng.n,1);}
 // no cargó este turno → no es utilizable
 u.chargedTurn=null;const ua=g.unitAbilities['Spiterider Lancers:Spiterider Charge'];eq('46 Spiterider Charge sin haber cargado: can()',!!ua.can(u),false);});
T('46','Deafening Drone: tirada > control del objetivo → −1 ataques CC',()=>{const g=arena('46','Lifebringers','Bold Spirit');const u=U(g,'Revenant Seekers'),e=E(g);e.ctl=3;place(u,e,0.2);u.chargedTurn=null;
 const w=e.weapons.find(x=>x.k==='melee');
 for(const [d,want] of [[3,0],[4,-1],[6,-1],[1,0]]){e.fx=e.fx.filter(f=>!(f.k==='atk'&&f.v===-1));force(g,[d]);call(g,'Deafening Drone',u);eq(`46 Deafening Drone d6=${d} vs control 3`,g.fx(e,'atk',{att:e,tgt:u,mode:'melee',w}).sum,want);eq('46 Drone: 1 dado',g.rng.n,1);}
 u.chargedTurn=tk(g);eq('46 Drone no usable si cargó',!!g.unitAbilities['Revenant Seekers:Deafening Drone'].can(u),false);});
T('46','Lifebringers: Heal (D3) a CADA unidad amiga (una tirada por unidad)',()=>{const g=arena('46','Lifebringers','Bold Spirit');const mine=g.units.filter(u=>u.owner===0);mine.forEach(u=>u.dmg=5);
 force(g,[1,3,5,6]);call(g,'Lifebringers');eq('46 Lifebringers curaciones',mine.map(u=>5-u.dmg),[d3(1),d3(3),d3(5),d3(6)]);});

// ===================== 47 =====================
T('47','Vessel of Sigmar: hasta 3 objetivos, un D3 cada uno; 2+: amigo ward 5+, enemigo mortales=tirada',()=>{const g=arena('47','Fierce Zealots','Ardent Demand');const z=U(g,'Pontifex Zenestra'),e1=E(g,0),e2=E(g,1),fr=U(g,'Freeguild Steelhelms');
 let seenN=null,seenL=null;const a=ag({pickUnits:(gg,o,l,n)=>{seenN=n;seenL=l.length;return [e1,fr,e2];}});[e1,e2,fr].forEach(u=>place(z,u,3));
 force(g,[1,3,6]);call(g,'Vessel of Sigmar',z,a);eq('47 Vessel: se ofrecen hasta 3 objetivos',seenN,3);eq('47 Vessel: candidatos = unidades visibles amigas y enemigas (no ella)',seenL>=3,true);eq('47 Vessel dados',g.rng.n,3);eq('47 Vessel e1 con D3=1 → nada',e1.dmg,0);eq('47 Vessel amigo con D3=2 → ward 5+',g.wardOf(fr),5);eq('47 Vessel e2 con D3=3 → 3 mortales',e2.dmg,3);
 const g2=arena('47','Fierce Zealots','Ardent Demand');const z2=U(g2,'Pontifex Zenestra'),f2=U(g2,'Freeguild Steelhelms');f2.ward=null;place(z2,f2,3);force(g2,[1]);call(g2,'Vessel of Sigmar',z2,ag({pickUnits:()=>[f2]}));eq('47 Vessel amigo con D3=1 → sin ward 5+',g2.wardOf(f2)===5,false);});

// ===================== 48 =====================
T('48','Browbeater: dado (re-tirable con grudge) 3+ → +1 rend CC al Clanshields objetivo',()=>{
 const run1=(grudge,dice,dec)=>{const g=arena('48','Guided By Inghilde','Brazen Intimidation');const h=U(g,'Hjulda Drakkblud'),c=U(g,'Clanshields'),e=E(g);place(h,c,3);if(grudge)h.tokens.grudge=1;force(g,dice);call(g,'Browbeater',h,ag({decide:()=>dec}));
  return {rend:g.fx(c,'rend',{att:c,tgt:e,mode:'melee',w:c.weapons.find(x=>x.k==='melee')}).sum,n:g.rng.n};};
 eq('48 Browbeater 2 sin grudge',run1(false,[2,6],true),{rend:0,n:1});eq('48 Browbeater 3 sin grudge',run1(false,[3],true),{rend:1,n:1});
 eq('48 Browbeater 2 con grudge, re-tira 5',run1(true,[2,5],true),{rend:1,n:2});eq('48 Browbeater 2 con grudge, no re-tira',run1(true,[2,6],false),{rend:0,n:1});eq('48 Browbeater 4 con grudge no re-tira',run1(true,[4,1],true),{rend:1,n:1});});
T('48','Brazen Intimidation: −D6 al control del objetivo',()=>{const g=arena('48','Guided By Inghilde','Brazen Intimidation');const h=U(g,'Hjulda Drakkblud'),e=E(g);e.ctl=9;place(h,e,5);force(g,[4]);call(g,'Brazen Intimidation',h);eq('48 Brazen Intimidation D6=4 → control 5',g.ctlOf(e),5);eq('48 Brazen dados',g.rng.n,1);});

// ===================== 49 =====================
T('49','Flaming Runes: 6 dados, 1 mortal por cada 4+',()=>{const g=arena('49','Flaming Runes','Lodgefather');const u=U(g,'Vulkyn Flameseekers'),e=E(g);place(u,e,0.2);force(g,[4,3,6,1,5,2]);call(g,'Flaming Runes',u);eq('49 Flaming Runes mortales (4,3,6,1,5,2 → 3)',e.dmg,3);eq('49 Flaming Runes dados',g.rng.n,6);
 const ab=g.abilities[0].find(x=>x.name==='Flaming Runes');eq('49 Flaming Runes: la unidad no puede repetirla',(g.unitAbilities['Vulkyn Flameseekers:Flaming Runes']||ab).oncePerBattle||ab.oncePerTurnArmy,true);});
T('49','Awaken the Runes (canto D6 3+) y Confounded Beast! (dado 3+)',()=>{const g=arena('49','Eager For Battle','Lodgefather');const s=U(g,'Auric Runesmiter'),t=U(g,'Vulkyn Flameseekers'),e=E(g);place(s,t,3);
 for(const [d,want] of [[2,0],[3,-1],[6,-1]]){t.fx=t.fx.filter(f=>!(f.k==='wound_against'));force(g,[d]);call(g,'Awaken the Runes',s,ag({pickUnits:()=>[t]}));eq(`49 Awaken the Runes canto ${d}`,g.fx(t,'wound_against',{att:e,tgt:t,mode:'melee',w:e.weapons[0]}).sum,want);}
 const v=U(g,'Vulkyn Flameseekers');isolate(g,[e]);place(v,e,0.2);if(!g.hasRole(v,'Kyndledroth'))viol('49 Vulkyn Flameseekers sin Kyndledroth en la escena');
 for(const [d,want] of [[2,0],[3,-1]]){e.fx=e.fx.filter(f=>!(f.k==='hit'&&f.v===-1));force(g,[d]);call(g,'Confounded Beast!',v);eq(`49 Confounded Beast dado ${d}`,g.fx(e,'hit',{att:e,tgt:v,mode:'melee',w:e.weapons[0]}).sum,want);}});

// ===================== 51 =====================
T('51','Marked For Doom: canto D6 3+; 3 dados por objetivo; +1 a cada dado si objetivo a ≤3" de un Blot Toad; 1 mortal por cada 4+',()=>{
 const g=arena('51','Toad Stink','Wrath of Xapati');g.round=1;g.emit('startRound',{round:1});const s=U(g,'Skink Starseer'),e1=E(g,0),e2=E(g,1);const mk=g.markers.filter(m=>m.owner===0);
 isolate(g,[]);place(s,e1,5);place(s,e2,6);e2.models.forEach(m=>{m.x=s.models[0].x+30;m.y=s.models[0].y+12;});
 const a=ag({pickUnits:()=>[e1,e2]});
 force(g,[2,6,6,6]);call(g,'Marked For Doom',s,a);eq('51 Marked For Doom canto 2: nada',[e1.dmg,e2.dmg,g.rng.n],[0,0,1]);
 // sin toad cerca: 3,4,5,6 → 3 dados cada uno
 g.markers.forEach(m=>{m.x=-50;m.y=-50;});e1.dmg=e2.dmg=0;force(g,[3,3,4,4,6,1,3,2,4]);call(g,'Marked For Doom',s,a);eq('51 Marked For Doom 3 dados por objetivo, sin toad: e1 (4,6,1→2) e2 (3,2,4→1)',[e1.dmg,e2.dmg,g.rng.n],[2,1,7]);
 // con toad a ≤3" de e1: +1 a cada dado (3→4)
 const m0=mk[0];m0.x=e1.models[0].x;m0.y=e1.models[0].y+e1.models[0].r+m0.r+0.5;e1.dmg=e2.dmg=0;force(g,[3,3,3,3,3,1,1]);call(g,'Marked For Doom',s,a);eq('51 Marked For Doom con toad cerca de e1: dados 3→4 (3 mortales), e2 sin toad (0)',[e1.dmg,e2.dmg],[3,0]);});
T('51','Wrath of Xapati: canto 2D6 4+: +1 daño CC al objetivo mientras esté a ≤6" de unidad enemiga dañada',()=>{const g=arena('51','Toad Stink','Wrath of Xapati');const gen=U(g,'Skink Starseer'),t=U(g,'Skinks'),e=E(g);place(gen,t,2);place(t,e,3);e.dmg=1;const w=t.weapons.find(x=>x.k==='melee');
 for(const [d,want] of [[[1,2],0],[[2,2],1],[[6,6],1]]){t.fx=t.fx.filter(f=>!(f.k==='dmg'));force(g,d);call(g,'Wrath of Xapati',gen,ag({pickUnits:()=>[t]}));eq(`51 Wrath of Xapati canto ${d}`,g.fx(t,'dmg',{att:t,tgt:e,mode:'melee',w}).sum,want);}
 e.dmg=0;eq('51 Wrath: enemigo sin daño → sin bono',g.fx(t,'dmg',{att:t,tgt:e,mode:'melee',w}).sum,0);});

// ===================== 52 =====================
T('52','Roaring Warlord: dado 3+ → +1 carga al objetivo; Shock and Gore: dado 3+ → −1 herir al objetivo',()=>{const g=arena('52','Blinding Dust Clouds','Lungburster');const ty=U(g,'Tyrant'),o=U(g,'Ironguts');place(ty,o,5);
 for(const [d,want] of [[2,0],[3,1],[6,1]]){o.fx=o.fx.filter(f=>f.k!=='charge'||f.v!==1);force(g,[d]);call(g,'Roaring Warlord',ty,ag({pickUnits:()=>[o]}));eq(`52 Roaring Warlord ${d}`,g.fx(o,'charge',{}).sum,want);}
 const g2=arena('52','Blinding Dust Clouds','Lungburster');const mb=U(g2,'Maulbeast Cavalry'),e=E(g2);place(mb,e,0.2);mb.chargedTurn=tk(g2);
 for(const [d,want] of [[2,0],[3,-1]]){e.fx=e.fx.filter(f=>f.k!=='wound');force(g2,[d]);call(g2,'Shock and Gore',mb);eq(`52 Shock and Gore ${d}`,g2.fx(e,'wound',{att:e,tgt:mb,mode:'melee',w:e.weapons[0]}).sum,want);}
 mb.chargedTurn=null;eq('52 Shock and Gore sin cargar: can()',!!g2.unitAbilities['Maulbeast Cavalry:Shock and Gore'].can(mb),false);});
T('52','Gristlegobbler: D3 mortales a CADA enemigo en combate con el general; luego cura 3',()=>{const g=arena('52','Blinding Dust Clouds','Gristlegobbler');const ty=U(g,'Tyrant'),e1=E(g,0),e2=E(g,1);place(ty,e1,0.2);place(ty,e2,0.2);e2.models.forEach(m=>m.y+=5);place(ty,e2,0.2);ty.dmg=6;
 const inC=g.enemiesInCombat(ty);force(g,[5,3,1,1]);call(g,'Gristlegobbler');eq('52 Gristlegobbler: nº de enemigos en combate',inC.length>=1,true);eq('52 Gristlegobbler mortales al primero (D3 de 5=3)',e1.dmg,3);eq('52 Gristlegobbler cura 3 (6→3)',ty.dmg,3);eq('52 Gristlegobbler un dado por objetivo',g.rng.n,inC.length);});

// ===================== 53 =====================
T('53','Rust-Maw: conjuro 2D6 6+ → −1 rend CC al objetivo; Butcher\'s Cauldron lleno: D3 (1 vacía; 2+ +2 al conjuro)',()=>{
 for(const [dice,full,want,left] of [[[3,2],false,0,0],[[3,3],false,-1,0],[[6,6],false,-1,0]]){const g=arena('53','Dish Testers','Generous Portions');const b=U(g,'Butcher'),e=E(g);place(b,e,5);g.cauldron[0]=full;force(g,dice);call(g,'Rust-Maw',b);
  eq(`53 Rust-Maw ${dice} cauldron ${full}`,g.fx(e,'rend',{att:e,tgt:b,mode:'melee',w:e.weapons.find(x=>x.k==='melee')}).sum,want);eq('53 Rust-Maw 2 dados',g.rng.n,2);}
 // cauldron lleno: tirada de conjuro 2+3=5; D3 sale 2+ → +2 → 7 ≥6; D3 sale 1 → cauldron vacío y 5 → falla
 {const g=arena('53','Dish Testers','Generous Portions');const b=U(g,'Butcher'),e=E(g);place(b,e,5);g.cauldron[0]=true;force(g,[2,3,4]);call(g,'Rust-Maw',b);eq('53 Rust-Maw cauldron lleno, D3=2 → +2 → éxito',g.fx(e,'rend',{att:e,tgt:b,mode:'melee',w:e.weapons.find(x=>x.k==='melee')}).sum,-1);}
 {const g=arena('53','Dish Testers','Generous Portions');const b=U(g,'Butcher'),e=E(g);place(b,e,5);g.cauldron[0]=true;force(g,[2,3,1]);call(g,'Rust-Maw',b);eq('53 Rust-Maw cauldron lleno, D3=1 → cauldron vacío y sin bono',[g.cauldron[0],g.fx(e,'rend',{att:e,tgt:b,mode:'melee',w:e.weapons.find(x=>x.k==='melee')}).sum],[false,0]);}});
T('53','Dish Testers: con cauldron lleno +1 impactar CC al objetivo y se vacía; vacío → no usable',()=>{const g=arena('53','Dish Testers','Generous Portions');const b=U(g,'Butcher'),c=U(g,'Cleavers'),e=E(g);place(b,c,3);const w=c.weapons.find(x=>x.k==='melee');
 const ab=g.abilities[0].find(x=>x.name==='Dish Testers');g.cauldron[0]=false;eq('53 Dish Testers vacío: can()',!!(ab.can&&ab.can()),false);g.cauldron[0]=true;eq('53 Dish Testers lleno: can()',!!(!ab.can||ab.can()),true);
 ab.run(ag({pickUnits:()=>[c]}));eq('53 Dish Testers +1 impactar',g.fx(c,'hit',{att:c,tgt:e,mode:'melee',w}).sum,1);eq('53 Dish Testers vacía el cauldron',g.cauldron[0],false);});
T('53','Chuck \'Em in the Pot: llena el cauldron sólo si se destruyó una unidad enemiga este turno; Generous Portions cura 1 con cauldron lleno',()=>{const g=arena('53','Dish Testers','Generous Portions');const b=U(g,'Butcher'),c=U(g,'Cleavers');place(b,c,3);const ab=g.abilities[0].find(x=>x.name==="Chuck 'Em in the Pot");
 eq('53 Chuck \'Em: sin muertes no usable',!!(ab.can&&ab.can()),false);
 const gp=g.abilities[0].find(x=>x.name==='Generous Portions');if(!gp){viol('53 Generous Portions no registrada');return;}[b,c].forEach(u=>u.dmg=4);g.cauldron[0]=false;eq('53 Generous Portions cauldron vacío: no usable (can) o sin efecto',!!(!gp.can||gp.can()),false);g.cauldron[0]=true;eq('53 Generous Portions lleno: usable',!!(!gp.can||gp.can()),true);gp.run(ag());eq('53 Generous Portions lleno: cura 1 a cada unidad wholly a ≤9"',[b.dmg,c.dmg],[3,3]);});

// ===================== 54 =====================
T('54','Frenzied Exhortations (dado 3+ → +1 ward); Consecrated Revulsion (dado 3+ → +1 salvación)',()=>{const g=arena('54','Murderous Strike','Frenzied Exhortations');const gen=U(g,'Slaughter Queen on Cauldron of Blood'),s=U(g,'Sisters of Slaughter');place(gen,s,3);
 for(const [d,want] of [[2,0],[3,1]]){s.fx=s.fx.filter(f=>f.k!=='wardRoll');force(g,[d]);call(g,'Frenzied Exhortations',gen,ag({pickUnits:()=>[s]}));eq(`54 Frenzied Exhortations ${d}`,g.fx(s,'wardRoll',{}).sum,want);}
 const g2=arena('54','Murderous Strike','Shadow Avatar');const hq=U(g2,'Slaughter Queen on Cauldron of Blood'),s2=U(g2,'Sisters of Slaughter');place(hq,s2,3);
 for(const [d,want] of [[2,0],[3,1]]){s2.fx=s2.fx.filter(f=>f.k!=='save');force(g2,[d]);call(g2,'Consecrated Revulsion',hq,ag({pickUnits:()=>[s2]}));eq(`54 Consecrated Revulsion ${d}`,g2.fx(s2,'save',{}).sum,want);}});
T('54','Bladed Impact: D3, con 2+ mortales = tirada (sólo si el general cargó)',()=>{const g=arena('54','Murderous Strike','Bladed Impact');const gen=U(g,'Slaughter Queen on Cauldron of Blood'),e=E(g);place(gen,e,0.4);
 for(const [d,want] of [[1,0],[2,0],[3,2],[6,3]]){e.dmg=0;force(g,[d]);call(g,'Bladed Impact',gen);eq(`54 Bladed Impact d6=${d}`,e.dmg,want);}
 const ab=g.abilities[0].find(x=>x.name==='Bladed Impact');gen.chargedTurn=null;eq('54 Bladed Impact sin cargar: can()',!!(ab.can&&ab.can()),false);});
T('54','Exsanguinating Glare: dado 3+ → 1 mortal; si mata modelos, 1 mortal adicional',()=>{const g=arena('54','Murderous Strike','Shadow Avatar');const m=U(g,'Bloodwrack Medusa'),e=E(g);place(m,e,6);
 for(const [d,want] of [[2,0],[3,1]]){e.dmg=0;force(g,[d]);call(g,'Exsanguinating Glare',m);eq(`54 Exsanguinating Glare ${d}`,e.dmg,want);}
 // objetivo con un modelo a punto de morir: hp-1 daños en el modelo → el mortal lo mata → +1
 const e2=E(g,1);place(m,e2,6);const n0=e2.models.length;e2.dmg=0;const hp=e2.hp;
 e2.models=e2.models.slice(0,2);e2.dmg=hp-1;force(g,[4]);const before=e2.models.length;call(g,'Exsanguinating Glare',m,ag({pickTarget:()=>e2}));eq('54 Glare mata un modelo → mortal adicional (total ≥ hp−1+2)',e2.dmg>=hp-1+2||e2.models.length<before,true);});
T('54','Boiling Blood: dado ≥ Salvación del objetivo → mitad de Move',()=>{const g=arena('54','Murderous Strike','Boiling Blood');const gen=U(g,'Slaughter Queen on Cauldron of Blood'),e=E(g);place(gen,e,8);
 const sv=parseInt(String(e.sv));const mvEff=()=>{const f=g.fx(e,'move',{}).sum;return f;};const mv=typeof e.mv==='number'?e.mv:parseInt(e.mv);
 for(const [d,want] of [[sv-1,0],[sv,-(mv-Math.floor(mv/2))],[6,-(mv-Math.floor(mv/2))]]){e.fx=e.fx.filter(f=>f.k!=='move');force(g,[d]);call(g,'Boiling Blood',gen);eq(`54 Boiling Blood dado ${d} vs salvación ${e.sv}`,mvEff(),want);}
 {const m0=e.mv;e.mv=5;for(const d of [6]){e.fx=e.fx.filter(f=>f.k!=='move');force(g,[d]);call(g,'Boiling Blood',gen);eq('54 Boiling Blood con Move 5 (mitad redondeada hacia abajo = 2)',mvEff(),-3);}e.mv=m0;}});

// ===================== 55 =====================
T('55','Soporific Musk: dado 4+ → Strike-last al objetivo',()=>{const g=arena('55','Daemonic Onslaught','High Courtiers');const f=U(g,'Fiends'),e=E(g);isolate(g,[e]);place(f,e,5);
 for(const [d,want] of [[3,false],[4,true],[6,true]]){e.fx=e.fx.filter(x=>x.k!=='slast');force(g,[d]);call(g,'Soporific Musk',f);eq(`55 Soporific Musk ${d}`,g.fx(e,'slast',{}).has,want);}});

T('55','Dispensers of Favour: conjuro 2D6 6+; hasta X objetivos (X = modelos de Thricefold); efecto según el tipo de objetivo',()=>{
 const mk=()=>{const g=arena('55','Daemonic Onslaught','High Courtiers');const th=U(g,'Thricefold Discord'),d=U(g,'Daemonettes'),se=U(g,'Seekers'),fi=U(g,'Fiends');[d,se,fi].forEach(u=>place(th,u,3));return {g,th,d,se,fi};};
 {const {g,th,d,se,fi}=mk();let seenN=null;force(g,[2,3]);call(g,'Dispensers of Favour',th,ag({pickUnits:(gg,o,l,n)=>{seenN=n;return [d,se,fi];}}));eq('55 Dispensers conjuro 5: sin efecto',[g.fx(se,'move',{}).sum,g.rng.n],[0,2]);eq('55 Dispensers: X = nº de modelos',seenN,th.models.length);}
 {const {g,th,d,se,fi}=mk();force(g,[3,3]);call(g,'Dispensers of Favour',th,ag({pickUnits:()=>[d,se,fi]}));const e=E(g);
  eq('55 Dispensers 6: Seekers +2 Move',g.fx(se,'move',{}).sum,2);eq('55 Dispensers 6: Fiends +1 impactar CC',g.fx(fi,'hit',{att:fi,tgt:e,mode:'melee',w:fi.weapons.find(x=>x.k==='melee')}).sum,1);
  eq('55 Dispensers 6: Fiends no +1 a disparos',fi.weapons.filter(x=>x.k==='ranged').length?g.fx(fi,'hit',{att:fi,tgt:e,mode:'ranged',w:fi.weapons.find(x=>x.k==='ranged')}).sum:0,0);
  e.chargedTurn=tk(g);const wd=d.weapons.find(x=>x.k==='melee');eq('55 Dispensers 6: Daemonettes Anti-charge +1 rend contra objetivo que cargó',g.fx(d,'rend',{att:d,tgt:e,mode:'melee',w:wd}).sum,1);e.chargedTurn=null;eq('55 Dispensers 6: Anti-charge no si el objetivo no cargó',g.fx(d,'rend',{att:d,tgt:e,mode:'melee',w:wd}).sum,0);}
 {const {g,th,d,se,fi}=mk();force(g,[3,3]);call(g,'Dispensers of Favour',th,ag({pickUnits:(gg,o,l,n)=>[d,se,fi].slice(0,2)}));eq('55 Dispensers: sólo los objetivos elegidos reciben el efecto',[g.fx(se,'move',{}).sum,g.fx(fi,'hit',{att:fi,tgt:E(g),mode:'melee',w:fi.weapons.find(x=>x.k==='melee')}).sum],[2,0]);}});

// ---------- ejecución ----------
function runAll(){V.length=0;nProbe=0;for(const p of probes){try{p.f();}catch(e){viol(`${p.nn} «${p.name}»: EXCEPCIÓN ${e.message} ${(e.stack||'').split('\n')[1]}`);}}return V.slice();}
const v0=runAll();console.log(`Oráculo 20: ${probes.length} grupos de pruebas, ${nProbe} comprobaciones de habilidades con dados forzados (ejércitos 46–55).`);
let selfFail=0;
if(process.argv.includes('--selftest')){
 const MUT=[
  ['46 Spiterider Charge umbral 2→3','manual/46.js',s=>s.replace('if(r>=2)g.mortal(t,r,u)','if(r>=3)g.mortal(t,r,u)')],
  ['47 Vessel D3 en vez de 3 objetivos→2','manual/47.js',s=>s.replace('Math.min(3,l.length),\'Vessel of Sigmar\'','Math.min(2,l.length),\'Vessel of Sigmar\'')],
  ['49 Flaming Runes 4+→5+','manual/49.js',s=>s.replace(/(Flaming Runes[\s\S]{0,700}?)>=4/,'$1>=5')],
  ['51 Marked For Doom 3 dados→2','manual/51.js',s=>s.replace(/(Marked For Doom'\][\s\S]{0,700}?)i<3/,'$1i<2')],
  ['52 Roaring Warlord 3+→4+','manual/52.js',s=>s.replace(/(Roaring Warlord'\][\s\S]{0,400}?)>=3/,'$1>=4')],
  ['54 Bladed Impact 2+→3+','manual/54.js',s=>s.replace(/(Bladed Impact[\s\S]{0,500}?)>=2/,'$1>=3')]];
 for(const [nm,file,fn] of MUT){const p=path.join(__dirname,'..','engine',file);const orig=fs.readFileSync(p,'utf8');const mut=fn(orig);
  if(mut===orig){console.log(`  autoprueba «${nm}»: MUTACIÓN NO APLICABLE (patrón no encontrado)`);selfFail++;continue;}
  fs.writeFileSync(p,mut);delete require.cache[require.resolve(p)];let res;try{res=runAll();}finally{fs.writeFileSync(p,orig);delete require.cache[require.resolve(p)];}
  const ok=res.some(x=>!v0.includes(x));console.log(`  autoprueba «${nm}»: ${ok?'detectada':'NO DETECTADA'}`);if(!ok)selfFail++;}
 runAll();}
console.log('Límites:');LIMITS.concat(DUDAS).forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
if(v0.length){console.log('VIOLACIONES ('+v0.length+'):');v0.slice(0,80).forEach(v=>console.log('  '+v));}else console.log('Sin violaciones.');
process.exit((v0.length||selfFail)?1:0);
