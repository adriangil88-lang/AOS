'use strict';
// EQUIVALENTES (5 mutantes vivos de la autoprueba, clasificados): línea 36 `i<3000→i<=3000` (un intento más de colocación, sin efecto observable); líneas 61, 63, 65 `(g.relics||[])→&&` (g.relics siempre es un array en el motor; con undefined solo cambia el tipo de fallo); línea 62 `length>0→>=0` (sin reliquias, `own.some(...relics.some)` ya es falso).
// ORÁCULO 78 — COMMANDS DE LAS CARTAS (engine/commands.js), modelo independiente desde el texto de cada command (cards.json).
//   A  tabla de comandos: para CADA carta de los 3 mazos, el command que el motor asocia (commandOf) y su ventana (CMD[x].w) coinciden con el texto «Command (ventana) NOMBRE:» (parseado aquí con expresiones propias).
//   B  ventanas de uso (el jugador declarante de CHARGE/RETREAT lo decide can(), parte C): con can()/run() neutralizados, para cada carta × fase (hero/movement/charge/combat) × jugador activo × jugador que reacciona, el command se puede usar EXACTAMENTE una vez por fase si el texto lo permite (Enemy/Your/Any ... Phase)
//      y nunca si no; «End of Any Turn» solo al final del turno (cada jugador); reacciones: ATTACK (el oponente del declarante; también con SHOOT), SHOOT (solo disparos), CHARGE/RETREAT (el declarante).
//   C  efectos y condiciones de uso (can) de cada command con dados guionizados: curar D6, daño mortal, control, hit/wound/ward/strike-first, reliquias, sustitutos, etc.
// Uso: node audit/gh_oracle78.js | --selftest | --limites
// LIMITES: la IA decide si usar el command (decide guionizado a verdadero); los textos OCR con «[OCR perdió el número: verificar]» (GO DOWN FIGHTING) se prueban con el valor que usa el motor (5+, 1 mortal) pero la carta física debe confirmarse;
//   los efectos que dependen de movimiento (REDEPLOY, COUNTER-CHARGE, FRANTIC SCRAMBLE, SLIP AWAY, SPEED OF DEATH, CALL REINFORCEMENTS, FINAL BREATH, RE-FORM THE LINE retirada) solo se prueban en destino y distancia máxima, no en la trayectoria (lo cubren los oráculos de movimiento 11 y 50);
//   los comandos no se prueban con jugadores humanos (popups); el efecto «once per ...» de las cartas no está en los textos (se usa la carta una vez porque se descarta).
const path=require('path');const AUD=__dirname;process.chdir(path.join(AUD,'..','engine'));
const fs=require('fs');const cp=require('child_process');
if(process.argv.includes('--limites')){console.log(fs.readFileSync(__filename,'utf8').split('\n').filter(l=>/^\/\/ LIMITES|^\/\/   /.test(l)).join('\n'));process.exit(0);}
const S=require('../engine/sim_test.js');const {run,files}=S;const {Game}=require('../engine/game.js');const P=Game.prototype;
const cards=require('../cards.json');
const viols=[];const viol=(id,msg)=>{if(viols.length<80)viols.push(id+': '+msg);else if(viols.length===80)viols.push('…');};
const FILES={'cartas_fire_and_jade.md':'Fire and Jade','cartas_sand_and_bone.md':'Sand and Bone','cartas_city_of_ash.md':'City of Ash'};
const battle=cards.filter(c=>FILES[c.file]&&/^(Battle|Sand and Bone|City of Ash)/.test(c.deck));
// ---- texto → (nombre del command, ventana)
function parse(c){const m=c.text.match(/Command \(([^)]*)\)\s*([A-Z][A-Z' \-]*[A-Z])/);if(!m)return null;let nombre=m[2].trim().replace(/\s+\[.*$/,'');const w=m[1];let win=null;
 let k;if((k=/^(Enemy|Any|Your) (Hero|Movement|Charge|Combat|Shooting) Phase$/.exec(w))){win={phase:k[2].toLowerCase(),side:{Enemy:'enemy',Any:'any',Your:'own'}[k[1]]};}
 else if(/^End of Any Turn$/.test(w))win={end:true};
 else if((k=/^Reaction: (Opponent|You) declared an? (ATTACK|SHOOT|CHARGE|RETREAT) ability$/.exec(w)))win={react:k[2].toLowerCase(),by:k[1]==='You'?'self':'opp'};
 return {nombre,win};}
const mkArena=()=>{let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};try{run(1,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'}});}finally{P.runBattle=o;}
 g.terrain=[];g.round=2;g.turn=1;g.active=0;g.initCards(g.cfg);for(const u of g.units){u.fx=[];u.destroyed=false;u.reserve=false;u.dmg=0;for(const m of u.models){delete m.bx;delete m.bz;delete m.poly;m.r=0.5;}}return g;};
const CMD=Game.CMD;
// ---- A
function parteA(){const g=mkArena();let n=0;const vistos=new Set();
 for(const c of battle){const pr=parse(c);if(!pr||!pr.win){if(!/\(igual/.test(c.text)||!/Command \(/.test(c.text))viol('A',`carta ${c.file} ${c.name}: no se pudo leer el command del texto`);}
  const esp=pr&&pr.nombre?pr.nombre.replace(/\s*\(igual.*$/,'').trim():null;g.deckFiles=[FILES[c.file],FILES[c.file]].map(n=>Object.keys(FILES).find(k=>FILES[k]===n));
  const got=g.commandOf(c.name,0);n++;
  const textoIgual=/COUNTER-CHARGE \(igual/.test(c.text)||/GRIND THEM TO DUST \(igual/.test(c.text)||/LAST-DITCH EFFORT: \(igual/.test(c.text);
  const esperado=/COUNTER-CHARGE/.test(c.text)?'COUNTER-CHARGE':/GRIND THEM TO DUST/.test(c.text)?'GRIND THEM TO DUST':/LAST-DITCH EFFORT/.test(c.text)?'LAST-DITCH EFFORT':esp;
  if(got!==esperado)viol('A',`${FILES[c.file]} «${c.name}»: el motor da el command ${got}, el texto dice ${esperado}`);
  const cm=CMD[got];if(!cm){viol('A',`${FILES[c.file]} «${c.name}»: command ${got} no implementado`);continue;}vistos.add(got);
  const win=pr&&pr.win;if(win){const w=cm.w;const ok=win.end?w.end===true&&w.phase===undefined&&w.react===undefined:win.react?(w.react===win.react&&w.phase===undefined):(w.phase===win.phase&&w.side===win.side&&w.react===undefined&&!w.end);
   if(!ok)viol('A',`${got}: ventana del motor ${JSON.stringify(w)} ≠ texto «${c.text.match(/Command \(([^)]*)\)/)[1]}»`);}}
 for(const k of Object.keys(CMD)){if(/\(igual/.test(k))continue;if(!vistos.has(k))viol('A','command '+k+' del motor sin carta que lo use en cards.json');}
 return n;}
// ---- B
function parteB(){const g=mkArena();const pars=[];const guard={};for(const c of battle){const pr=parse(c);if(!pr||!pr.win)continue;g.deckFiles=[c.file,c.file];const nombre=g.commandOf(c.name,0);if(!nombre)continue;pars.push({c,nombre,win:pr.win});}
 const orig=new Map();for(const k of Object.keys(CMD)){orig.set(k,{can:CMD[k].can,run:CMD[k].run});}
 let usos=0,casos=0;
 try{
  for(const {c,nombre,win} of pars){const file=c.file;g.deckFiles=[file,file];const cm=CMD[nombre];let ejec=0;cm.can=()=>true;cm.run=()=>{ejec++;};
   for(const p of [0,1]){g.agents[p].decide=()=>true;}
   const usado=(p,ventana,ctx)=>{g.hand=[[],[]];g.aside=[[],[]];g.discard=[[],[]];g.hand[p]=[c.name];ejec=0;g.useCommands(ventana,ctx);return ejec;};
   const decl=u0=>({owner:u0});
   // fases
   if(win.phase){for(const active of [0,1])for(const p of [0,1]){g.active=active;for(const ph of ['hero','movement','charge','combat','shooting']){let n=0;for(const stage of [undefined,'end'])n+=usado(p,{phase:ph,stage},{});
      const permitido=ph===win.phase&&(win.side==='any'||(win.side==='own'&&p===active)||(win.side==='enemy'&&p!==active));casos++;
      if(n!==(permitido?1:0))viol('B',`${nombre} (${win.side} ${win.phase}): fase ${ph}, activo J${active+1}, reacciona J${p+1}: usado ${n} veces (esperado ${permitido?1:0})`);}}}
   else{for(const active of [0,1])for(const p of [0,1]){g.active=active;for(const ph of ['hero','movement','charge','combat','shooting'])for(const stage of [undefined,'end']){const n=usado(p,{phase:ph,stage},{});casos++;if(n)viol('B',`${nombre}: no es command de fase pero se usó en ${ph}/${stage||'inicio'}`);}}}
   // fin de turno
   for(const active of [0,1])for(const p of [0,1]){g.active=active;const n=usado(p,{end:true});casos++;const esp=win.end?1:0;if(n!==esp)viol('B',`${nombre}: «End of Any Turn» activo J${active+1} reacciona J${p+1}: usado ${n} (esperado ${esp})`);}
   // reacciones: attack = declara el rival de p; shoot idem solo con disparo; charge/retreat = declara p
   for(const p of [0,1]){for(const dec of [0,1]){const ctxA={att:{owner:dec},tgt:{owner:1-dec}};
     for(const [r,ctx] of [['attack',ctxA],['shoot',ctxA]]){const n=usado(p,{react:r},ctx);casos++;const esp=win.react===r&&p!==dec?1:0;if(n!==esp)viol('B',`${nombre}: reacción ${r}, declara J${dec+1}, reacciona J${p+1}: usado ${n} (esperado ${esp})`);}
     for(const r of ['charge','retreat']){const n=usado(p,{react:r},{unit:{owner:dec}});casos++;const esp=win.react===r?1:0;if(n!==esp)viol('B',`${nombre}: reacción ${r}, declara J${dec+1}, reacciona J${p+1}: usado ${n} (esperado ${esp})`);}}}
   // una carta que no está en la mano no se usa
   g.hand=[[],[]];g.aside=[[],[]];ejec=0;g.active=0;g.useCommands(win.phase?{phase:win.phase}:win.end?{end:true}:{react:win.react},{att:{owner:1},tgt:{owner:0},unit:{owner:0}});if(ejec)viol('B',nombre+': se usó sin tener la carta en la mano');
  }
 }finally{for(const [k,v] of orig){CMD[k].can=v.can;CMD[k].run=v.run;}for(const p of [0,1])delete g.agents[p].decide;}
 return casos;}

// ---- C: condiciones de uso (can) y efectos con dados guionizados
function parteC(){const g=mkArena();const CM=CMD;let casos=0;
 const dados=a=>{const q=a.slice();g.rng.d6=()=>{if(process.env.DBG78)console.log('d6',q[0],new Error().stack.split('\n')[2].trim().slice(0,70));if(!q.length)throw new Error('faltan dados guionizados');return q.shift();};g.rng.d3=()=>Math.ceil(g.rng.d6()/2);return q;};
 const real=()=>{delete g.rng.d6;delete g.rng.d3;};
 const heroes=g.units.filter(u=>u.kw.includes('HERO')),unid=g.units.slice();
 const limpia=()=>{for(const u of g.units){u.reserve=true;u.destroyed=false;u.dmg=0;u.fx=[];u.replaced=false;}g.objectives=[];g.relics=[];g.terrain=[];g.hand=[[],[]];g.aside=[[],[]];g.discard=[[],[]];g.raceLoot=null;delete g.ctlOf;g.active=0;g.round=2;g.turn=1;};
 const RELIC=(x,y,c=-1)=>({x,y,x0:x-0.75,x1:x+0.75,y0:y-0.75,y1:y+0.75,c,name:'Relic'});
 const pon=(u,x,y,n=1)=>{u.reserve=false;u.destroyed=false;u.n0=n;u.hp=100;u.models=Array.from({length:n},(_,i)=>({x:x+i*1.2,y,r:0.5,th:0}));return u;};
 const P0=g.units.filter(u=>u.owner===0),P1=g.units.filter(u=>u.owner===1);const H0=P0.find(u=>u.kw.includes('HERO'))||P0[0];if(!H0.kw.includes('HERO'))H0.kw.push('HERO');const A=P0.find(u=>u!==H0),B=P1[0],B2=P1[1];
 const chk=(id,got,esp,msg)=>{casos++;if(JSON.stringify(got)!==JSON.stringify(esp))viol(id,msg+' → motor='+JSON.stringify(got)+' esperado='+JSON.stringify(esp));};
 const can=(n,p,ctx)=>{try{return !!CM[n].can(g,p,ctx||{});}catch(e){viol(n,'can lanza: '+e.message);return null;}};
 const ejecuta=(n,p,ctx,d)=>{const q=dados(d||[]);try{CM[n].run(g,p,g.agents[p],ctx||{});}catch(e){viol(n,'run lanza: '+e.message);}finally{real();}return q;};
 const ctl=u=>g.fx(u,'ctl',{}).sum;
 // STAND GUARD / COUNTER-CHARGE / REDEPLOY (can)
 limpia();chk('STAND GUARD',can('STAND GUARD',0),false,'sin unidades propias en el campo no se puede usar');pon(A,5,5);chk('STAND GUARD',can('STAND GUARD',0),true,'con una unidad propia se puede usar');
 ejecuta('STAND GUARD',0);chk('STAND GUARD',g.fx(A,'sfirst',{}).has,true,'la unidad elegida tiene STRIKE-FIRST');chk('STAND GUARD',g.fx(B,'sfirst',{}).has,false,'el rival no la tiene');
 // RISE TO THE CHALLENGE: solo HERO dañado; cura D6 sin bajar de 0
 limpia();pon(A,5,5);A.dmg=3;chk('RISE TO THE CHALLENGE',can('RISE TO THE CHALLENGE',0),false,'una unidad dañada que no es HERO no sirve');
 pon(H0,8,5);H0.dmg=0;chk('RISE TO THE CHALLENGE',can('RISE TO THE CHALLENGE',0),false,'HERO sin daño no sirve');H0.dmg=5;chk('RISE TO THE CHALLENGE',can('RISE TO THE CHALLENGE',0),true,'HERO dañado sí sirve');
 ejecuta('RISE TO THE CHALLENGE',0,{},[4]);chk('RISE TO THE CHALLENGE',H0.dmg,1,'Heal(D6): daño 5, dado 4 → 1');H0.dmg=3;ejecuta('RISE TO THE CHALLENGE',0,{},[6]);chk('RISE TO THE CHALLENGE',H0.dmg,0,'la curación no baja de 0');
 // SCROLL OF ARCANE BOLT: HERO + enemigo visible a 12" o menos; 1 = nada; 2+ = D3 mortal
 limpia();pon(H0,5,5);pon(B,5+13.1,5);chk('SCROLL OF ARCANE BOLT',can('SCROLL OF ARCANE BOLT',0),false,'enemigo a 12,1" de borde a borde');B.models[0].x=5+13;chk('SCROLL OF ARCANE BOLT',can('SCROLL OF ARCANE BOLT',0),true,'enemigo a 12" justos de borde a borde');
 B.models[0].x=11;B.dmg=0;ejecuta('SCROLL OF ARCANE BOLT',0,{},[1]);chk('SCROLL OF ARCANE BOLT',B.dmg,0,'con un 1 no hay daño');ejecuta('SCROLL OF ARCANE BOLT',0,{},[2,6]);chk('SCROLL OF ARCANE BOLT',B.dmg,3,'con 2+ → D3 mortal (dado 6 → 3)');
 // INSPIRING PRESENCE
 limpia();pon(A,5,5);chk('INSPIRING PRESENCE',can('INSPIRING PRESENCE',0),false,'sin HERO propio no se puede');pon(H0,8,5);H0.ctl=1;const c0=ctl(H0);ejecuta('INSPIRING PRESENCE',0,{},[4]);chk('INSPIRING PRESENCE',ctl(H0)-c0,4,'suma el dado al control del HERO');chk('INSPIRING PRESENCE',ctl(A),0,'solo al HERO elegido');
 // TERRIFYING ASSAULT: resta el dado al control del objetivo en combate
 limpia();pon(A,10,10);pon(B,11.2,10);chk('TERRIFYING ASSAULT',can('TERRIFYING ASSAULT',0),true,'propia en combate');ejecuta('TERRIFYING ASSAULT',0,{},[3]);chk('TERRIFYING ASSAULT',ctl(B),-3,'resta el dado al control del enemigo en combate');
 limpia();pon(A,5,5);pon(B,20,15);chk('TERRIFYING ASSAULT',can('TERRIFYING ASSAULT',0),false,'sin unidad propia en combate no se puede');
 // UNLEASH BLOODLUST: +1 Attacks melee, control máximo 1
 limpia();pon(A,5,5);A.ctl=3;ejecuta('UNLEASH BLOODLUST',0);chk('UNLEASH BLOODLUST',g.fx(A,'atk',{w:{k:'melee'}}).sum,1,'+1 Attacks a armas de cuerpo a cuerpo');chk('UNLEASH BLOODLUST',g.fx(A,'atk',{w:{k:'ranged'}}).sum,0,'no a armas a distancia');chk('UNLEASH BLOODLUST',g.ctlOf(A),1,'control máximo 1');
 // DETERMINED EFFORT: +D3 a la carga (cada tirada)
 limpia();pon(A,5,5);pon(B,25,15);chk('DETERMINED EFFORT',can('DETERMINED EFFORT',0),true,'unidad fuera de combate');dados([6]);ejecuta('DETERMINED EFFORT',0);dados([6]);chk('DETERMINED EFFORT',g.fx(A,'charge',{}).sum,3,'D3 con un 6 en el dado = 3');real();
 limpia();pon(A,10,10);pon(B,11.2,10);chk('DETERMINED EFFORT',can('DETERMINED EFFORT',0),false,'unidad en combate no puede');
 // AURA OF ENDING: HERO contendiendo un objetivo; cada enemigo que lo disputa, 4+ → 2 mortales
 limpia();g.objectives=[{x:10,y:10,r:2,ctrl:-1,type:'T',name:'x'}];pon(H0,10,10);pon(B,10.5,11);pon(B2,9,9.5);B.dmg=0;B2.dmg=0;chk('AURA OF ENDING',can('AURA OF ENDING',0),true,'HERO contendiendo un objetivo');ejecuta('AURA OF ENDING',0,{},[4,3]);chk('AURA OF ENDING',[B.dmg,B2.dmg],[2,0],'4+ → 2 mortales, 3 → nada');
 limpia();g.objectives=[{x:10,y:10,r:2,ctrl:-1,type:'T',name:'x'}];pon(H0,20,3);chk('AURA OF ENDING',can('AURA OF ENDING',0),false,'HERO lejos del objetivo no puede');
 // RIGGED EXPLOSIONS: cada unidad (amiga y enemiga) a 3" o menos de la reliquia, D3 mortales
 limpia();g.relics=[RELIC(15,11)];pon(A,15+0.75+0.5+3,11);pon(B,15-0.75-0.5-3,11);pon(B2,25,11);A.dmg=0;B.dmg=0;B2.dmg=0;ejecuta('RIGGED EXPLOSIONS',0,{},[6,2]);chk('RIGGED EXPLOSIONS',[A.dmg+B.dmg,B2.dmg],[3+1,0],'D3 a cada unidad a 3" (dados 6→3 y 2→1), no a las lejanas');
 // MOTIVATED BY GREED: unidad a 6" de una reliquia, +D6 control hasta tu próximo turno
 limpia();g.relics=[RELIC(15,11)];pon(A,25,11);chk('MOTIVATED BY GREED',can('MOTIVATED BY GREED',0),false,'unidad a más de 6" de toda reliquia');pon(A,15+0.75+0.5+6,11);chk('MOTIVATED BY GREED',can('MOTIVATED BY GREED',0),true,'a 6" justos del borde de la huella de la reliquia');pon(A,15+0.75+0.5+6.01,11);chk('MOTIVATED BY GREED',can('MOTIVATED BY GREED',0),false,'a 6,01"');pon(A,15+0.75+0.5+6,11);ejecuta('MOTIVATED BY GREED',0,{},[5]);chk('MOTIVATED BY GREED',ctl(A),5,'suma D6 al control');
 // COVETOUS FRENZY: +1 a impactar mientras está a 3" de la reliquia elegida
 limpia();g.relics=[RELIC(15,11)];pon(A,17,11);ejecuta('COVETOUS FRENZY',0);chk('COVETOUS FRENZY',g.fx(A,'hit',{}).sum,1,'+1 al impactar dentro de 3" de la reliquia');pon(A,25,11);chk('COVETOUS FRENZY',g.fx(A,'hit',{}).sum,0,'sin bonificación fuera de 3"');
 // RACE FOR THE LOOT / FOOL'S GOLD (can: hay reliquias)
 limpia();chk('RACE FOR THE LOOT',can('RACE FOR THE LOOT',0),false,'sin reliquias no se puede');chk("FOOL'S GOLD",can("FOOL'S GOLD",0),false,'sin reliquias no se puede');g.relics=[RELIC(15,11)];chk('RACE FOR THE LOOT',can('RACE FOR THE LOOT',0),true,'con reliquia');ejecuta('RACE FOR THE LOOT',0);chk('RACE FOR THE LOOT',[g.raceLoot&&g.raceLoot.p,!!(g.raceLoot&&g.raceLoot.r)],[0,true],'se anota el jugador y la reliquia');
 // FINAL BREATH / LAST-DITCH: sustituto con Health combinada ≤4 (o 1 modelo con X = Health − 4 de daño), a más de 6" de enemigos
 for(const nom of ['FINAL BREATH','LAST-DITCH EFFORT']){limpia();pon(B,3,3);A.destroyed=true;A.replaced=false;chk(nom,can(nom,0),true,'unidad propia destruida y no sustituida');A.replaced=true;chk(nom,can(nom,0),false,'ya sustituida');A.replaced=false;
  for(const hp of [1,2,3,4,5,8]){A.hp=hp;A.n0=10;A.destroyed=true;A.replaced=false;A.dmg=0;A.models=[];ejecuta(nom,0);const nMod=A.models.length;const nEsp=hp>4?1:Math.min(10,Math.max(1,Math.floor(4/hp)));const dEsp=hp>4?hp-4:0;
   chk(nom,[A.destroyed,A.replaced,nMod,A.dmg],[false,true,nEsp,dEsp],'Health '+hp+': sustituto con '+nEsp+' modelo(s) y '+dEsp+' de daño');
   const lejos=A.models.every(m=>P1.filter(e=>!e.destroyed&&!e.reserve).every(e=>e.models.every(q=>Math.hypot(q.x-m.x,q.y-m.y)-q.r-m.r>6)));chk(nom,lejos,true,'Health '+hp+': a más de 6" de todo enemigo');}}
 // CALL REINFORCEMENTS: INFANTRY/CAVALRY destruida con 5+ modelos, D3 modelos
 limpia();A.destroyed=true;A.replaced=false;A.n0=6;A.kw=A.kw.filter(k=>k!=='INFANTRY'&&k!=='CAVALRY');chk('CALL REINFORCEMENTS',can('CALL REINFORCEMENTS',0),false,'sin keyword INFANTRY/CAVALRY');A.kw.push('INFANTRY');chk('CALL REINFORCEMENTS',can('CALL REINFORCEMENTS',0),true,'INFANTRY destruida con 6 modelos');A.n0=4;chk('CALL REINFORCEMENTS',can('CALL REINFORCEMENTS',0),false,'solo 4 modelos');A.n0=6;
 A.n0=5;chk('CALL REINFORCEMENTS',can('CALL REINFORCEMENTS',0),true,'justo 5 modelos basta');A.n0=6;limpia();chk('UNLEASH BLOODLUST',can('UNLEASH BLOODLUST',0),false,'sin unidades propias en el campo no se puede usar');limpia();A.destroyed=true;A.replaced=false;A.n0=6; pon(B,3,3);A.models=[];ejecuta('CALL REINFORCEMENTS',0,{},[6]);chk('CALL REINFORCEMENTS',[A.models.length,A.destroyed===false],[3,true],'D3 con un 6 = 3 modelos');
 // RE-FORM THE LINE (fuera de combate): sin daño → 5+ por modelo muerto devuelve; con daño → 5+ por punto de daño cura 1
 limpia();pon(A,5,5,2);A.n0=5;A.dmg=0;ejecuta('RE-FORM THE LINE',0,{},[5,4,6]);chk('RE-FORM THE LINE',A.models.length,2+2,'3 modelos muertos, 5+ y 6 devuelven 2');
 limpia();pon(A,5,5,5);A.n0=5;A.dmg=4;ejecuta('RE-FORM THE LINE',0,{},[5,1,6,4]);chk('RE-FORM THE LINE',A.dmg,2,'4 puntos de daño, 5+ y 6 curan 2');
 // MONUMENT OF LIVING BONE: elemento de terreno en mi territorio pasa a ser objetivo
 limpia();const t0=g.cfg.territory(0),t1=g.cfg.territory(1);let c0p=null,c1p=null;for(let x=4;x<26;x+=2)for(let y=3;y<19;y+=2){if(!c0p&&t0({x,y})&&[[x-1,y-1],[x+1,y+1],[x-1,y+1],[x+1,y-1]].every(([a,b])=>t0({x:a,y:b})))c0p=[x,y];if(!c1p&&t1({x,y})&&[[x-1,y-1],[x+1,y+1],[x-1,y+1],[x+1,y-1]].every(([a,b])=>t1({x:a,y:b})))c1p=[x,y];}
 g.terrain=[{x0:c1p[0]-1,x1:c1p[0]+1,y0:c1p[1]-1,y1:c1p[1]+1}];chk('MONUMENT OF LIVING BONE',can('MONUMENT OF LIVING BONE',0),false,'terreno solo en territorio enemigo');
 g.terrain.push({x0:c0p[0]-1,x1:c0p[0]+1,y0:c0p[1]-1,y1:c0p[1]+1});chk('MONUMENT OF LIVING BONE',can('MONUMENT OF LIVING BONE',0),true,'terreno en mi territorio');g.agents[0].choose=()=>({x0:0,x1:1,y0:0,y1:1});{const n0=g.objectives.length;ejecuta('MONUMENT OF LIVING BONE',0);chk('MONUMENT OF LIVING BONE',[g.objectives.length-n0,Math.round(g.objectives[g.objectives.length-1].x*10)/10],[1,c0p[0]],'una elección inválida del agente se sustituye por un terreno válido');g.objectives.pop();}g.agents[0].choose=()=>null;{const n0=g.objectives.length;ejecuta('MONUMENT OF LIVING BONE',0);chk('MONUMENT OF LIVING BONE',g.objectives.length-n0,1,'sin elección del agente usa el primer terreno válido');g.objectives.pop();}delete g.agents[0].choose;const nobj=g.objectives.length;ejecuta('MONUMENT OF LIVING BONE',0);chk('MONUMENT OF LIVING BONE',[g.objectives.length-nobj,Math.round(g.objectives[g.objectives.length-1].x*10)/10,Math.round(g.objectives[g.objectives.length-1].y*10)/10],[1,c0p[0],c0p[1]],'se añade un objetivo centrado en el terreno elegido');
 // FALL BACK AND RALLY: no recibe mortales por retirada y al terminar recupera 1 modelo por 5+
 limpia();pon(A,5,5,2);A.n0=5;ejecuta('FALL BACK AND RALLY',0,{unit:A});chk('FALL BACK AND RALLY',[g.fx(A,'noRetreatMortal',{}).has,A._rally],[true,true],'sin mortales por retirada y marca de rally');

 // ---- reacciones: quién puede usarlas (can) y qué hacen
 const ctxA=(att,tgt,mode='melee')=>({att,tgt,mode});
 for(const nom of ['STEEL DEFENCE','FIGHT TO THE LAST','GO TO GROUND','TRANSLUCENT FLESH']){limpia();pon(A,5,5);pon(B,6.2,5);chk(nom,can(nom,0,ctxA(B,A)),true,'la unidad propia es el objetivo del ataque');chk(nom,can(nom,0,ctxA(A,B)),false,'el objetivo del ataque es del rival');}
 for(const nom of ['FORWARD TO VICTORY','FALL BACK AND RALLY']){limpia();pon(A,5,5);pon(B,25,15);chk(nom,can(nom,0,{unit:A}),true,'la unidad que declara es propia');chk(nom,can(nom,0,{unit:B}),false,'la declara el rival');}
 // atributos de combate con dados guionizados: ataque 1 (hit 2+, wound 2+, rend -3, daño 1) contra salvación 4+
 const arma={n:'Prueba',k:'melee',a:'1',h:'2+',w:'2+',r:'3',d:'1'};
 const atq=(dd,{sv=4}={})=>{limpia();pon(A,10,10);pon(B,11.2,10);A.weapons=[arma];B.sv=sv;B.dmg=0;B.ward=null;A.fx=[];B.fx=[];return {A,B};};
 const ataca=(dd)=>{dados(dd);let r=null;try{const pool=g.attack(A,B,'melee',{});if(pool>0)g.applyDamage(B,pool,A);r=B.dmg;}catch(e){viol('ATAQUE','lanza: '+e.message);}finally{real();}return r;};
 atq();chk('base',ataca([6,6,4]),1,'sin command: rend −3 contra salvación 4+ hace fallar la salvación (daño 1)');
 atq();ejecuta('STEEL DEFENCE',1,ctxA(A,B));chk('STEEL DEFENCE',ataca([6,6,4]),0,'ignora el Rend: la salvación 4+ sí salva');
 atq();ejecuta('FIGHT TO THE LAST',1,ctxA(A,B));chk('FIGHT TO THE LAST',ataca([6,6,4,6]),0,'WARD 5+: un 6 anula el daño');atq();ejecuta('FIGHT TO THE LAST',1,ctxA(A,B));chk('FIGHT TO THE LAST',ataca([6,6,4,4]),1,'WARD 5+: un 4 no lo anula');
 atq();ejecuta('TRANSLUCENT FLESH',1,ctxA(A,B));chk('TRANSLUCENT FLESH',ataca([3,6,1]),0,'impactar con 3 (1-3) falla y acaba el ataque');atq();ejecuta('TRANSLUCENT FLESH',1,ctxA(A,B));chk('TRANSLUCENT FLESH',ataca([6,3,1]),0,'herir con 3 (1-3) falla');atq();ejecuta('TRANSLUCENT FLESH',1,ctxA(A,B));chk('TRANSLUCENT FLESH',ataca([4,4,1]),1,'4 y 4 funcionan con normalidad');
 atq();ejecuta('GO TO GROUND',1,ctxA(A,B,'ranged'));chk('GO TO GROUND',ataca([5,6,1]),0,'con GO TO GROUND solo impacta un 6 sin modificar (5 falla)');atq();ejecuta('GO TO GROUND',1,ctxA(A,B,'ranged'));chk('GO TO GROUND',ataca([6,6,1]),1,'un 6 impacta');chk('GO TO GROUND',g.fx(B,'slast',{}).has,true,'el objetivo tiene STRIKE-LAST este turno');
 // FORWARD TO VICTORY: repetir la tirada de carga una vez
 limpia();pon(A,5,5);ejecuta('FORWARD TO VICTORY',0,{unit:A});chk('FORWARD TO VICTORY',g.fx(A,'rerollCharge',{}).has,true,'la unidad puede repetir la tirada de carga');
 // PREPARED RIPOSTE: STRIKE-FIRST solo en combate con un enemigo que cargó este turno
 limpia();pon(A,10,10);pon(B,11.2,10);ejecuta('PREPARED RIPOSTE',0);B.chargedTurn=undefined;chk('PREPARED RIPOSTE',g.fx(A,'sfirst',{}).has,false,'el enemigo no cargó este turno');B.chargedTurn=g.round*10+g.turn;chk('PREPARED RIPOSTE',g.fx(A,'sfirst',{}).has,true,'el enemigo cargó este turno');
 // GRIND THEM TO DUST: 2 fights; tras el primero D3 mortales y STRIKE-LAST
 limpia();pon(A,10,10);pon(B,11.2,10);A.dmg=0;ejecuta('GRIND THEM TO DUST',0);chk('GRIND THEM TO DUST',g.fx(A,'twoFights',{}).has,true,'puede usar 2 FIGHT esta fase');dados([6]);g.emit('afterFight',{unit:A});real();chk('GRIND THEM TO DUST',[A.dmg,g.fx(A,'slast',{}).has],[3,true],'tras el primero: D3 (dado 6=3) de mortal y STRIKE-LAST');dados([6]);g.emit('afterFight',{unit:A});real();chk('GRIND THEM TO DUST',A.dmg,3,'solo tras el primer fight');
 // GO DOWN FIGHTING: cada salvación sin modificar de 5+ contra ataque de combate → 1 mortal al atacante tras el FIGHT
 limpia();pon(A,10,10);pon(B,11.2,10);ejecuta('GO DOWN FIGHTING',0);for(const [roll,mode] of [[5,'melee'],[6,'melee'],[4,'melee'],[6,'ranged']])g.emit('saveRoll',{unit:A,roll,att:B,mode});g.emit('afterFight',{unit:B});chk('GO DOWN FIGHTING',B.dmg,2,'5 y 6 en melee cuentan; 4 y el disparo no');
 // FALL BACK AND RALLY: al terminar la retirada, 5+ por modelo muerto devuelve 1
 limpia();pon(A,5,5,2);A.n0=5;ejecuta('FALL BACK AND RALLY',0,{unit:A});dados([5,1,6]);g.emit('moved',{unit:A,kind:'retreat'});real();chk('FALL BACK AND RALLY',A.models.length,4,'3 modelos muertos, 5+ y 6 recuperan 2');
 // movimientos de distancia máxima: REDEPLOY D6, FRANTIC SCRAMBLE 3, SLIP AWAY 5 (campo libre → llega exactamente a la distancia)
 for(const [nom,d6,tam,estado] of [['REDEPLOY',[4],4,'libre'],['REDEPLOY',[6],6,'libre'],['FRANTIC SCRAMBLE',[],3,'combate'],['SLIP AWAY',[],5,'combate']]){limpia();pon(A,3,5);if(estado==='combate')pon(B,4.2,5);g.agents[0].moveDest=(gg,u,d)=>({x:u.models[0].x+25,y:u.models[0].y});const x0=A.models[0].x,y0=A.models[0].y;chk(nom,can(nom,0),true,'se puede usar ('+estado+')');ejecuta(nom,0,{},d6);const d=Math.hypot(A.models[0].x-x0,A.models[0].y-y0);chk(nom,Math.abs(d-tam)<1e-6||(estado==='combate'&&d<=tam+1e-6&&d>0),true,'se mueve '+tam+'" como máximo (movido '+d.toFixed(3)+'")');delete g.agents[0].moveDest;}
 limpia();pon(A,5,5);chk('FRANTIC SCRAMBLE',can('FRANTIC SCRAMBLE',0),false,'FRANTIC SCRAMBLE exige unidad en combate');chk('SLIP AWAY',can('SLIP AWAY',0),false,'SLIP AWAY exige unidad en combate');chk('SPEED OF DEATH',can('SPEED OF DEATH',0),false,'SPEED OF DEATH exige unidad en combate');pon(B,25,15);chk('REDEPLOY',can('REDEPLOY',0),true,'REDEPLOY con unidad fuera de combate');pon(A,10,10);pon(B,11.2,10);chk('REDEPLOY',can('REDEPLOY',0),false,'REDEPLOY con la única unidad en combate');chk('COUNTER-CHARGE',can('COUNTER-CHARGE',0),false,'COUNTER-CHARGE con la única unidad en combate');pon(A,3,3);chk('COUNTER-CHARGE',can('COUNTER-CHARGE',0),true,'COUNTER-CHARGE con unidad libre y enemigos');
 limpia();for(const nm of ['RE-FORM THE LINE','GO DOWN FIGHTING','PREPARED RIPOSTE','UNLEASH BLOODLUST'])chk(nm,can(nm,0),false,'sin unidades propias en el campo no se puede usar');
 limpia();for(const nm of ['RIGGED EXPLOSIONS','COVETOUS FRENZY','MOTIVATED BY GREED'])chk(nm,can(nm,0),false,'sin reliquias en el campo no se puede usar');
 // SPEED OF DEATH: sale del combate y reaparece a más de 6" de todo enemigo
 limpia();pon(A,10,10);pon(B,11.2,10);ejecuta('SPEED OF DEATH',0);chk('SPEED OF DEATH',[A.models.every(m=>Math.hypot(m.x-B.models[0].x,m.y-B.models[0].y)-m.r-B.models[0].r>6),A.models.every(m=>m.x>=0&&m.x<=g.W&&m.y>=0&&m.y<=g.H)],[true,true],'reaparece a más de 6" del enemigo y dentro del tablero');
 // FOOL'S GOLD: la reliquia se recoloca a más de 3" de enemigos y a más de 6" de otras reliquias
 limpia();g.relics=[RELIC(5,5),RELIC(25,16)];pon(B,15,11);const R0=g.relics[0];const rr=(a,b)=>Math.hypot(Math.max(a.x0-b.x1,0,b.x0-a.x1),Math.max(a.y0-b.y1,0,b.y0-a.y1));ejecuta("FOOL'S GOLD",0,{},[]);const R1=g.relics[0];
 chk("FOOL'S GOLD",[g.relics.length,B.models.every(m=>Math.max(0,Math.hypot(Math.max(R1.x0-m.x,0,m.x-R1.x1),Math.max(R1.y0-m.y,0,m.y-R1.y1))-m.r)>3),rr(R1,g.relics[1])>6],[2,true,true],'recolocada a más de 3" de enemigos y a más de 6" de las demás reliquias');
 g.on&&0;return casos;}

function todo(){viols.length=0;const a=parteA(),b=parteB(),c=parteC();return {a,b,c};}
if(process.argv.includes('--selftest')){
 const ROOT=path.join(AUD,'..');const src=fs.readFileSync(path.join(ROOT,'engine','commands.js'),'utf8').split('\n');
 const OPS=[[/(?<![=!<>])>=(?!=)/,'>'],[/(?<![=!<>-])<=(?!=)/,'<'],[/(?<![=!<>-])>(?![=>])/,'>='],[/(?<![=!<>-])<(?![=<])/,'<='],[/&&/,'||'],[/\|\|/,'&&'],[/===/,'!=='],[/\+1(?![0-9.])/,'+0']];
 const ini=src.findIndex(l=>/^const CMD=\{/.test(l)),fin=src.findIndex((l,i)=>i>ini&&/^};/.test(l));const jobs=[];
 const lin=process.env.LINEAS?process.env.LINEAS.split(',').map(Number):null;
 for(let i=ini+1;i<fin;i++){if(lin&&!lin.includes(i+1))continue;const code=src[i].replace(/\/\/.*$/,'');for(const [re,to] of OPS){const m=re.exec(code);if(m)jobs.push({i,re,to,m});}}
 let done=0;const vivos=[];
 const run1=(j,k)=>new Promise(res=>{const d='/tmp/s78/'+k;cp.execSync(`rm -rf ${d} && mkdir -p ${d} && cd ${ROOT} && for f in *; do [ "$f" = ui ] && continue; cp -r "$f" ${d}/; done; ln -s ${ROOT}/ui ${d}/ui`,{shell:'/bin/bash'});
  const L=src.slice();const l=L[j.i];L[j.i]=l.slice(0,j.m.index)+j.to+l.slice(j.m.index+j.m[0].length);fs.writeFileSync(d+'/engine/commands.js',L.join('\n'));
  const c=cp.spawn('node',[d+'/audit/gh_oracle78.js'],{timeout:600000});c.on('close',rc=>{cp.execSync('rm -rf '+d);res({j,rc});});c.stdout.on('data',()=>{});});
 (async()=>{const base=cp.spawnSync('node',[__filename],{encoding:'utf8'});if(base.status!==0){console.log('✘ el motor sano no pasa:\n'+base.stdout);process.exit(1);}console.log('✔ sano sin violaciones');
  const cola=jobs.slice();await Promise.all(Array.from({length:3},async(_,w)=>{while(cola.length){const j=cola.shift();const r=await run1(j,w+'_'+(done++));const txt=src[j.i].trim().slice(0,60);if(r.rc===0){vivos.push((j.i+1)+' '+j.to+': '+txt);console.log('✘ SUPERVIVIENTE línea '+(j.i+1)+' ('+j.to+'): '+txt);}else console.log('✔ muerto línea '+(j.i+1)+' ('+j.to+')');}}));
  console.log(vivos.length?'Supervivientes: '+vivos.length+' de '+jobs.length:'Autoprueba OK ('+jobs.length+' mutantes, todos detectados)');process.exit(vivos.length?1:0);})();
}else{const r=todo();
 if(viols.length){console.log('VIOLACIONES ('+viols.length+'):');for(const x of viols)console.log('  '+x);process.exit(1);}
 console.log(`Oráculo 78: A ${r.a} cartas (comando y ventana) · B ${r.b} casos de ventana de uso · C ${r.c} comprobaciones de condición y efecto. Sin violaciones.`);}
