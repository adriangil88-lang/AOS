// TERCER ORÁCULO (independiente de audit.js y oracle2.js). uso: node tools/oracle3.js [semilla] [partidas]
// Bloques: (T) TEMPORIZACIÓN: cada habilidad del JSON (fase, quién, límites «Once Per …») frente a cómo la registra el motor;
// (C) ARMAS con Charge/Anti-charge; (P) PASIVAS con texto plantilla; (G) partidas: movimiento, carga, disparo, pile-in y control con geometría PROPIA.
const fs=require('fs'),path=require('path');const root=path.join(__dirname,'..');const E=root+'/engine';
const GEO=require(E+'/geom.js');
const {Game,makeUnit}=require(E+'/turn.js');const T=require(E+'/turn.js');const S=require(E+'/sim_test.js');const AI=require(E+'/ai.js');
const SEED=+process.argv[2]||1,NG=+process.argv[3]||20;
const viol={};const V=(id,msg)=>{const v=viol[id]=viol[id]||{n:0,ex:[]};v.n++;if(v.ex.length<8)v.ex.push(msg);};
const dd=path.join(root,'data');const files=fs.readdirSync(dd).filter(f=>/^\d\d_/.test(f)&&+f.slice(0,2)>=3).sort();
const maps=JSON.parse(fs.readFileSync(root+'/data_maps.json'));
const cov={timing:0,timingSkipped:0,once:0,passive:0,passiveSkipped:0,weapC:0,mv:0,chg:0,shot:0,pile:0,ctl:0};
function bench(seed){require(E+'/game.js').resetIds();const terr=p=>pt=>p===0?pt.y<11:pt.y>11;
 return new Game({seed,agents:[S.heur,S.heur],map:maps.maps.horizontal,territory:terr,attacker:0,defender:1,attackerFirst:true});}
// Habilidades «Effect:» sin Declare cuyo efecto es continuo y condicional (se aplican con fx condicionado, no se «usan»): lista explícita revisada a mano
const EFFECT_ONLY=new Set(['14|Frazzleburned Scrap','44|Strike with the Tempest\'s Rage']);
const PH={hero:'hero',movement:'movement',shooting:'shooting',charge:'charge',combat:'combat'};
// ---- análisis independiente del texto de temporización «t» ----
function parseT(t){t=String(t||'');const o={passive:/^\s*Passive/i.test(t),battle:/Once Per Battle/i.test(t),army:/\(Army\)/i.test(t),turn:/Once Per Turn/i.test(t),phaseOnce:/Once Per Phase/i.test(t)};
 const m=t.replace(/Once Per (Battle|Turn|Phase)( \(Army\))?,?\s*/gi,'').match(/^\s*(Your|Any|Enemy)\s+(Hero|Movement|Shooting|Charge|Combat)\s+Phase\s*$/i);
 if(m){o.who={your:'own',any:'any',enemy:'enemy'}[m[1].toLowerCase()];o.phase=m[2].toLowerCase();}return o;}
function loadArmy(nn,regIdx,enhIdx){const f=files.find(x=>x.startsWith(nn+'_'));const d=JSON.parse(fs.readFileSync(path.join(dd,f)));
 const g=bench(SEED*7+regIdx*3+enhIdx);const own=[];
 for(const ud of d.units){const n=(ud.unit_sizes&&ud.unit_sizes[0])||ud.models||1;const u=makeUnit({...ud,models:n},0);g.place(u,5+own.length*3,5);g.units.push(u);own.push(u);}
 g.units[0].general=true;const reg=d.regiment[regIdx%d.regiment.length],enh=d.enh[enhIdx%d.enh.length];
 g.regimentPick=[reg.n,null];g.enhPick=[enh.n,null];
 try{require(E+'/manual/'+nn+'.js')(g,0);}catch(e){V('TEMPORIZACION',`${nn}: excepción al cargar el manual: ${e.message}`);return null;}
 return {g,d,reg,enh};}
function timingOracle(){
 for(const f of files){const nn=f.slice(0,2);const d0=JSON.parse(fs.readFileSync(path.join(dd,f)));const n=Math.max(d0.regiment.length,d0.enh.length);
  const seenKey=new Set();
  for(let i=0;i<n;i++){const L=loadArmy(nn,i,i);if(!L)continue;const {g,d,reg,enh}=L;
   const defs=[];
   for(const a of d.traits||[])defs.push({a,scope:'army',src:'trait'});
   if(reg)for(const a of [reg].concat(reg.abilities||[]))if(a.t)defs.push({a,scope:'army',src:'regiment'});
   if(enh&&enh.t)defs.push({a:enh,scope:'army',src:'enh'});
   for(const ud of d.units)for(const a of ud.abil||[])defs.push({a,scope:'unit',unit:ud.n,src:'unit'});
   for(const {a,scope,unit,src} of defs){if(!a||!a.n||!a.t)continue;const k=nn+'|'+src+'|'+(unit||'')+'|'+a.n;if(seenKey.has(k))continue;seenKey.add(k);
    const p=parseT(a.t);if(p.passive||!p.phase){cov.timingSkipped++;continue;}
    const qn=x=>String(x).replace(/^'|'$/g,'');let ent;if(scope==='unit'){ent=g.unitAbilities&&g.unitAbilities[unit+':'+a.n];}else ent=(g.abilities[0]||[]).find(x=>qn(x.name)===qn(a.n));
    const tag=`${nn} ${unit?unit+': ':''}${a.n} [${a.t}]`;
    if(!ent&&EFFECT_ONLY.has(nn+'|'+a.n)){cov.timingSkipped++;continue;}
    if(!ent){V('TEMPORIZACION',`${tag}: no está registrada como habilidad activa`);continue;}
    cov.timing++;
    if(ent.phase!==p.phase)V('TEMPORIZACION',`${tag}: fase del motor ${ent.phase} ≠ ${p.phase}`);
    const w=ent.who||(scope==='unit'?'own':'own');
    if(scope==='army'&&w!==p.who&&!(p.who==='own'&&w==='own'))V('TEMPORIZACION',`${tag}: «quién» del motor ${w} ≠ ${p.who}`);
    if(scope==='unit'){const wu=ent.who||'own';if(wu!==p.who)V('TEMPORIZACION',`${tag}: «quién» del motor ${wu} ≠ ${p.who}`);}
    if(p.battle){cov.once++;const flag=scope==='unit'?(p.army?ent.oncePerBattleArmy:ent.oncePerBattle):(ent.oncePerBattle||ent.oncePerBattleArmy);
     if(!flag)V('LIMITE',`${tag}: «Once Per Battle${p.army?' (Army)':''}» ${scope==='unit'?(p.army?'requiere oncePerBattleArmy':'requiere oncePerBattle (por unidad)'):'sin límite'} en el motor`);}
   }}}
}

// ================= (C) ARMAS con Charge / Anti-charge =================
function meanExpr(s){s=String(s).replace(/\s/g,'');let t=0;for(const x of s.split(/(?=[+-])/)){const m=x.match(/^([+-]?)(\d*)D(\d+)$/i);if(m){const n=m[2]===''?1:+m[2];t+=(m[1]==='-'?-1:1)*n*(+m[3]+1)/2;}else if(x!=='')t+=parseFloat(x);}return t;}
const need=x=>{const n=parseInt(x);return isNaN(n)?7:Math.max(2,Math.min(7,n));};
const pRoll=n=>{let c=0;for(let r=2;r<=6;r++)if(r>=n)c++;return c/6;};
const pSave=(sv,rend)=>{if(!(sv>=1)||sv>=7)return 0;let c=0;for(let r=2;r<=6;r++)if(r-rend>=sv)c++;return c/6;};
function expMean(w,dmgBonus,rendBonus,sv){const A=meanExpr(w.a),D=meanExpr(w.d)+dmgBonus,h=need(w.h),wn=need(w.w),rend=(parseInt(w.r)||0)+rendBonus;
 const ab=(w.ab||'').split(/,\s*/);const mort=ab.includes('Crit (Mortal)');const pHit=pRoll(h),pCrit=h<=6?1/6:0,pNon=pHit-pCrit,pW=pRoll(wn),pF=1-pSave(sv,rend);
 return A*(mort?pCrit*D+pNon*pW*pF*D:pHit*pW*pF*D);}
function chargeWeapons(){
 const seed0=SEED*911;let k=0;
 for(const f of files){const d=JSON.parse(fs.readFileSync(path.join(dd,f)));
  for(const ud of d.units||[])for(const w of ud.weapons||[]){const ab=(w.ab||'').split(/,\s*/).map(x=>x.trim());
   const ch=ab.some(a=>/^Charge \(\+1 Damage\)$/i.test(a)),ac=ab.some(a=>/^Anti-charge \(\+1 Rend\)$/i.test(a));if(!ch&&!ac)continue;
   if(!/^\d+$|^D\d+$/i.test(String(w.a))||!/^\d+$|^D\d+$/i.test(String(w.d))){V('ARMA-CHARGE',`${d.name}/${ud.n}/${w.n}: perfil textual (${w.a}/${w.d}) sin cubrir`);continue;}
   const wm={...w,ab:ab.filter(a=>!/^(Charge|Anti-charge)/i.test(a)).join(', ')};
   for(const charged of [false,true]){k++;
    const g=bench(seed0+k);const att=makeUnit({...ud,models:1,general:false,weapons:[w]},0);const tgt=makeUnit({n:'D',models:1,mv:5,hp:100000,sv:'4+',ctl:1,kw:['DUMMYKW'],weapons:[],abil:[]},1);
    g.place(att,15,8);g.place(tgt,15,9.2);g.units.push(att,tgt);
    // Charge (+1 Damage): la unidad ATACANTE cargó este turno; Anti-charge (+1 Rend): el objetivo cargó este turno (Core, glosario)
    if(charged){if(ch)att.chargedTurn=g.round*10+g.turn;if(ac)tgt.chargedTurn=g.round*10+g.turn;}
    const N=3000;let s=0,s2=0;for(let i=0;i<N;i++){const p=g.attack(att,tgt,'melee',{});s+=p;s2+=p*p;}const m=s/N,se=Math.sqrt(Math.max(1e-9,s2/N-m*m)/N);
    const e=expMean(wm,ch&&charged?1:0,ac&&charged?1:0,4);cov.weapC++;
    if(Math.abs(m-e)>5*se+0.01*Math.max(1,e)+0.02)V('ARMA-CHARGE',`${d.name}/${ud.n}/${w.n} [${w.ab}] ${charged?'tras cargar':'sin cargar'}: esperado ${e.toFixed(3)} obs ${m.toFixed(3)}±${se.toFixed(3)}`);}}}
}
// ================= (P) PASIVAS con texto plantilla =================
const TPL=[
 [/^Effect: This unit has WARD \((\d)\+\)\.$/,(g,u,m)=>{const w=g.wardOf(u);return w===+m[1]?null:`ward ${w} ≠ ${m[1]}+`;}],
 [/^Effect: Your general has WARD \((\d)\+\)\.$/,(g,u,m,gen)=>{const w=gen&&g.wardOf(gen);return w===+m[1]?null:`ward del general ${w} ≠ ${m[1]}+`;}],
 [/^Effect: This unit has a coherency range of (\d)"\.$/,(g,u,m)=>u.coh===+m[1]?null:`coherencia ${u.coh} ≠ ${m[1]}"`],
 [/^Effect: When you make a charge roll for this unit, roll 1 additional dice\.$/,(g,u)=>g.fx(u,'chargeDice',{}).sum===1?null:`chargeDice ${g.fx(u,'chargeDice',{}).sum} ≠ 1`],
 [/^Effect: Add (\d) to this unit's control score\.$/,(g,u,m)=>g.ctlOf(u)===u.ctl+(+m[1])?null:`control ${g.ctlOf(u)} ≠ ${u.ctl}+${m[1]}`],
 [/^Effect: This unit has STRIKE-FIRST\.$/,(g,u)=>g.fx(u,'sfirst',{}).has?null:'sin STRIKE-FIRST'],
 [/^Effect: Add 1 to charge rolls for this unit\.$/,(g,u)=>g.fx(u,'charge',{}).sum===1?null:`charge ${g.fx(u,'charge',{}).sum} ≠ 1`],
 [/^Effect: This unit can use SHOOT abilities even if it used a RUN ability in the same turn\.$/,(g,u)=>g.fx(u,'runThenShoot',{}).has?null:'sin runThenShoot'],
 [/^Effect: Ignore negative modifiers to save rolls for friendly units\.$/,(g,u,m,gen)=>g.units.filter(x=>x.owner===0).every(x=>g.fx(x,'ignoreNegSave',{}).has||g.fx(x,'ignoreSaveMods',{}).has)?null:'alguna unidad amiga sin ignoreNegSave'],
 [/^Effect: Ignore negative modifiers to save rolls for your general\.$/,(g,u,m,gen)=>gen&&g.fx(gen,'ignoreNegSave',{}).has?null:'general sin ignoreNegSave']];
function passiveOracle(){
 for(const f of files){const nn=f.slice(0,2);const d0=JSON.parse(fs.readFileSync(path.join(dd,f)));const n=Math.max(d0.regiment.length,d0.enh.length);const seen=new Set();
  for(let i=0;i<n;i++){const L=loadArmy(nn,i,i);if(!L)continue;const {g,d,reg,enh}=L;const gen=g.units.find(u=>u.general);
   const defs=[];for(const a of d.traits||[])defs.push({a,unit:null});if(reg)for(const a of [reg].concat(reg.abilities||[]))defs.push({a,unit:null});if(enh)defs.push({a:enh,unit:null});
   for(const ud of d.units)for(const a of ud.abil||[])defs.push({a,unit:ud.n});
   for(const {a,unit} of defs){if(!a||!a.n||!/^\s*Passive/i.test(a.t||''))continue;const key=nn+'|'+(unit||'')+'|'+a.n;if(seen.has(key))continue;seen.add(key);
    const tpl=TPL.find(([re])=>re.test(a.text||''));if(!tpl){cov.passiveSkipped++;continue;}
    const m=(a.text||'').match(tpl[0]);const targets=unit?g.units.filter(u=>u.name===unit):[gen];
    if(!targets.length||!targets[0]){V('PASIVA',`${nn} ${unit||''} ${a.n}: unidad no encontrada`);continue;}
    // pasivas del regimiento/mejora solo existen si están elegidas: cargamos la elegida; si no es esta, se omite
    if(!unit&&((reg&&a.n!==reg.n&&(reg.abilities||[]).every(x=>x.n!==a.n)&&!(d.traits||[]).some(x=>x.n===a.n)&&(enh&&a.n!==enh.n))))continue;
    const r=tpl[1](g,targets[0],m,gen);cov.passive++;if(r)V('PASIVA',`${nn} ${unit||'(ejército)'}: ${a.n}: ${r}`);}}}
}


// ================= (M) PASIVAS que modifican ataques: probadas con ataques reales contra la expectativa analítica =================
// expectativa por enumeración de dados: Hit (modificadores ±1 máx.), Wound, Save (1 siempre falla), Rend, Crit; arma sonda salvo que el texto nombre un arma concreta
function expEnum(w,mods,sv){const A=meanExpr(String(mods.aSet!=null?mods.aSet:w.a))+(mods.a||0),D=mods.dSet!=null?meanExpr(mods.dSet):meanExpr(w.d)+(mods.d||0);
 const hn=mods.hSet!=null?mods.hSet:need(w.h),wn=mods.wSet!=null?mods.wSet:need(w.w),rend=mods.rSet!=null?mods.rSet:Math.max(0,(parseInt(w.r)||0)+(mods.r||0));const hm=Math.max(-1,Math.min(1,mods.h||0)),wm=Math.max(-1,Math.min(1,mods.w||0));
 const ab=(w.ab||'').split(/,\s*/);const mort=ab.includes('Crit (Mortal)'),c2=ab.includes('Crit (2 Hits)'),caw=ab.includes('Crit (Auto-wound)');
 let tot=0;for(let h=1;h<=6;h++){const hit=h!==1&&h+hm>=hn,crit=h===6&&hit;if(!hit)continue;
  const one=(auto)=>{let q=0;for(let r=1;r<=6;r++){const wd=auto||(r!==1&&r+wm>=wn);if(!wd)continue;for(let sv2=1;sv2<=6;sv2++){const saved=sv2!==1&&sv2-rend>=sv;if(!saved)q+=1/36;}}return q*6/6;};
  // (wound y save independientes: 6x6 combinaciones; one() devuelve P(herida y no salvada) sobre 36 casos)
  let pw=0;for(let r=1;r<=6;r++){const wd=(caw&&crit)||(r!==1&&r+wm>=wn);if(!wd)continue;for(let q=1;q<=6;q++){const saved=q!==1&&q-rend>=sv;if(!saved)pw+=1/36;}}
  if(crit&&mort)tot+=D/6;else if(crit&&c2)tot+=2*pw*D/6;else tot+=pw*D/6;}
 return A*tot;}
function runProbe(g,att,tgt,mode,w,N){att.weapons=[w];let s=0,s2=0;for(let i=0;i<N;i++){const p=g.attack(att,tgt,mode,{});s+=p;s2+=p*p;}const m=s/N;return{m,se:Math.sqrt(Math.max(1e-9,s2/N-m*m)/N)};}
const PROBE=(k)=>({n:'Sonda',k,rng:k==='ranged'?'30"':undefined,a:'4',h:'4+',w:'4+',r:'1',d:'1',ab:''});
// plantillas: regex → escenarios [{att,tgt,mode,w,cases:[{label,setup,undo,mods}]}]
const MODT=[
 [/^Effect: Subtract 1 from hit rolls for attacks that target your general\.$/,(g,u,gen,m)=>[{att:'foe',tgt:gen,mode:'melee',cases:[{l:'siempre',mods:{h:-1}}]},{att:'foe',tgt:gen,mode:'ranged',cases:[{l:'siempre',mods:{h:-1}}]}]],
 [/^Effect: Subtract 1 from wound rolls for attacks that target your general\.$/,(g,u,gen)=>[{att:'foe',tgt:gen,mode:'melee',cases:[{l:'siempre',mods:{w:-1}}]}]],
 [/^Effect: Subtract 1 from hit rolls and wound rolls for shooting attacks that target your general\.$/,(g,u,gen)=>[{att:'foe',tgt:gen,mode:'ranged',cases:[{l:'siempre',mods:{h:-1,w:-1}}]},{att:'foe',tgt:gen,mode:'melee',cases:[{l:'siempre',mods:{}}]}]],
 [/^Effect: Subtract 1 from hit rolls for shooting attacks that target this unit\.$/,(g,u)=>[{att:'foe',tgt:u,mode:'ranged',cases:[{l:'siempre',mods:{h:-1}}]},{att:'foe',tgt:u,mode:'melee',cases:[{l:'siempre',mods:{}}]}]],
 [/^Effect: Add 1 to hit rolls for attacks made by this unit if the target unit has 5 or more models\.$/,(g,u)=>[{att:u,tgt:'foe',mode:'melee',cases:[{l:'objetivo 5+ modelos',setup:t=>{t.models=Array.from({length:5},(_,i)=>({x:13+i*1.1,y:9.2,r:.5}));},mods:{h:1}},{l:'objetivo 4 modelos',setup:t=>{t.models=Array.from({length:4},(_,i)=>({x:13+i*1.1,y:9.2,r:.5}));},mods:{}}]}]],
 [/^Effect: Add 1 to wound rolls for combat attacks made by this unit if it charged in the same turn\.$/,(g,u)=>[{att:u,tgt:'foe',mode:'melee',cases:[{l:'cargó',setup:(t,a)=>{a.chargedTurn=11;},mods:{w:1}},{l:'no cargó',setup:(t,a)=>{a.chargedTurn=null;},mods:{}}]}]],
 [/^Effect: Add 1 to the Rend characteristic of this unit's melee weapons if it charged in the same turn\.$/,(g,u)=>[{att:u,tgt:'foe',mode:'melee',cases:[{l:'cargó',setup:(t,a)=>{a.chargedTurn=11;},mods:{r:1}},{l:'no cargó',setup:(t,a)=>{a.chargedTurn=null;},mods:{}}]}]],
 [/^Effect: Add 1 to the Rend characteristic of your general's (?!melee weapons)([^.]+?)\.$/,(g,u,gen,m)=>[{att:gen,tgt:'foe',mode:'melee',wname:m[1],cases:[{l:'siempre',mods:{r:1}}]}]],
 [/^Effect: Add 1 to the Rend characteristic of your general's melee weapons if they charged in the same turn\.$/,(g,u,gen)=>[{att:gen,tgt:'foe',mode:'melee',cases:[{l:'cargó',setup:(t,a)=>{a.chargedTurn=11;},mods:{r:1}},{l:'no cargó',setup:(t,a)=>{a.chargedTurn=null;},mods:{}}]}]],
 [/^Effect: The Rend characteristic of your general's melee weapons is (\d)\.$/,(g,u,gen,m)=>[{att:gen,tgt:'foe',mode:'melee',cases:[{l:'siempre',mods:{rSet:+m[1]}}]}]],
 [/^Effect: While this unit has 10 or more damage points, the Attacks characteristic of its ([^.]+?) is 1\.$/,(g,u,gen,m)=>[{att:u,tgt:'foe',mode:'ranged',wname:m[1],cases:[{l:'≥10 daño',setup:(t,a)=>{a.dmg=10;},mods:{aSet:'1'}},{l:'<10 daño',setup:(t,a)=>{a.dmg=0;},mods:{}}]}]],
 [/^Effect: The Damage characteristic of this unit's ([^.]+?) is (\d) if it charged in the same turn\.$/,(g,u,gen,m)=>[{att:u,tgt:'foe',mode:'melee',wname:m[1],cases:[{l:'cargó',setup:(t,a)=>{a.chargedTurn=11;},mods:{dSet:m[2]}},{l:'no cargó',setup:(t,a)=>{a.chargedTurn=null;},mods:{}}]}]],
 [/^Effect: Add 1 to the Damage characteristic of this unit's ([^.]+?) for attacks that target an enemy MONSTER\.$/,(g,u,gen,m)=>[{att:u,tgt:'foe',mode:'melee',wname:m[1],cases:[{l:'MONSTER',setup:t=>{t.kw=['MONSTER'];},mods:{d:1}},{l:'no MONSTER',setup:t=>{t.kw=['DUMMYKW'];},mods:{}}]}]]];
function modOracle(){
 const N=2500;let k=0;
 for(const f of files){const nn=f.slice(0,2);const d0=JSON.parse(fs.readFileSync(path.join(dd,f)));const n=Math.max(d0.regiment.length,d0.enh.length);const seen=new Set();
  for(let i=0;i<n;i++){const L=loadArmy(nn,i,i);if(!L)continue;const {g,d,reg,enh}=L;const gen=g.units.find(u=>u.general);
   const defs=[];for(const a of d.traits||[])defs.push({a,unit:null,pk:null});if(reg)for(const a of [reg].concat(reg.abilities||[]))defs.push({a,unit:null,pk:'reg'});if(enh)defs.push({a:enh,unit:null,pk:'enh'});
   for(const ud of d.units)for(const a of ud.abil||[])defs.push({a,unit:ud.n,pk:null});
   for(const {a,unit,pk} of defs){if(!a||!a.n||!/^\s*Passive/i.test(a.t||''))continue;const key=nn+'|'+(unit||'')+'|'+a.n;if(seen.has(key))continue;
    const tpl=MODT.find(([re])=>re.test(a.text||''));if(!tpl)continue;seen.add(key);
    const m=a.text.match(tpl[0]);const us=unit?g.units.filter(u=>u.name===unit):[null];if(unit&&!us.length)continue;
    const scs=tpl[1](g,us[0],gen,m);
    for(const sc of scs){for(const cs of sc.cases){k++;
     const att=sc.att==='foe'?makeUnit({n:'Foe',models:1,mv:5,hp:100000,sv:'-',ctl:1,kw:['DUMMYKW'],weapons:[],abil:[]},1):sc.att;
     const tgt=sc.tgt==='foe'?makeUnit({n:'Foe',models:1,mv:5,hp:100000,sv:'4+',ctl:1,kw:['DUMMYKW'],weapons:[],abil:[]},1):sc.tgt;
     if(sc.att==='foe')att.owner=1;if(sc.tgt==='foe')tgt.owner=1;
     // el escenario va en una partida nueva con la misma configuración del ejército para no ensuciar
     const L2=loadArmy(nn,i,i);const g2=L2.g;const rep=x=>x===unit||x===gen||x===sc.att||x===sc.tgt;
     const au=sc.att==='foe'?att:(sc.att===gen?L2.g.units.find(u=>u.general):L2.g.units.find(u=>u.name===(unit)));const tu=sc.tgt==='foe'?tgt:(sc.tgt===gen?L2.g.units.find(u=>u.general):L2.g.units.find(u=>u.name===(unit)));
     if(!au||!tu)continue;au.models=[{x:15,y:8,r:au.r||.5}];tu.models=[{x:15,y:9.2,r:tu.r||.5}];au.owner=sc.att==='foe'?1:0;tu.owner=sc.tgt==='foe'?1:0;
     if(sc.att==='foe'||sc.tgt==='foe'){g2.units.push(sc.att==='foe'?au:tu);}
     g2.round=1;g2.turn=1;if(cs.setup)cs.setup(tu,au);
     let w;if(sc.wname){w=(au.weapons||[]).find(x=>x.n===sc.wname||x.n.includes(sc.wname));if(!w){V('PASIVA-MOD',`${nn} ${a.n}: arma «${sc.wname}» no encontrada en ${au.name}`);continue;}}else {let md=sc.mode;if(sc.att!=='foe'&&md==='melee'&&!(au.weapons||[]).some(x=>x.k==='melee'))md='ranged';w=PROBE(md);}
     const mode=w.k;
     g2.round=1;g2.turn=1;
     let obs;try{obs=runProbe(g2,au,tu,mode,w,N);}catch(e){V('PASIVA-MOD',`${nn} ${a.n}: excepción ${e.message}`);continue;}
     const exp=expEnum(w,cs.mods,tu.sv>=7?7:tu.sv);cov.mod=(cov.mod||0)+1;const tol=5*obs.se+0.01*Math.max(1,exp)+0.02;
     if(Math.abs(obs.m-exp)>tol)V('PASIVA-MOD',`${nn} ${unit||'(ejército)'} ${a.n} [${cs.l}]: esperado ${exp.toFixed(3)} obs ${obs.m.toFixed(3)}±${obs.se.toFixed(3)}`);}}}}}
}


// ================= (D) DESPACHO: «Your/Any/Enemy» y «Once Per …» con habilidades de prueba =================
function dispatchOracle(){
 const mk=(who,extra)=>{const g=bench(SEED+5);const ua=[makeUnit({n:'UA',models:1,mv:5,hp:2,sv:'4+',ctl:1,kw:['INFANTRY'],weapons:[],abil:[]},0),makeUnit({n:'UB',models:1,mv:5,hp:2,sv:'4+',ctl:1,kw:['INFANTRY'],weapons:[],abil:[]},1)];
  g.place(ua[0],5,5);g.place(ua[1],25,18);g.units.push(...ua);g.active=0;g.round=1;g.turn=1;g.agents=[{...S.heur,decide:()=>true},{...S.heur,decide:()=>true}];const c={UA:0,UB:0};
  g.abilities=[[],[]];g.unitAbilities=g.unitAbilities||{};for(const n of ['UA','UB'])g.unitAbilities[n+':T']={phase:'charge',who,run(ag,u){c[u.name]++;},...extra};return {g,c};};
 for(const [who,expA,expB] of [['own',1,0],['any',1,1],['enemy',0,1]]){const {g,c}=mk(who);g.useAbilities('charge','pre');g.useAbilities('charge','post');
  if(c.UA!==expA||c.UB!==expB)V('DESPACHO',`habilidad de unidad «${who}» (turno de J1): usos UA=${c.UA} UB=${c.UB}, esperado ${expA}/${expB}`);}
 {const {g,c}=mk('own',{oncePerPhase:true});g.useAbilities('charge','pre');g.useAbilities('charge','post');if(c.UA!==1)V('DESPACHO',`«Once Per Phase» ejecutada ${c.UA} veces en la fase de carga (antes+después)`);}
 {const {g,c}=mk('own',{oncePerBattle:true});for(let t=1;t<=3;t++){g.turn=t;g.useAbilities('charge','pre');}if(c.UA!==1)V('DESPACHO',`«Once Per Battle» ejecutada ${c.UA} veces`);}
 {const {g,c}=mk('own',{can:(u)=>false});g.useAbilities('charge','pre');if(c.UA!==0)V('DESPACHO',`habilidad con can()=false ejecutada`);}
 // armada: «Enemy» solo en el turno del rival
 for(const [who,expA,expB] of [['own',1,0],['any',1,1],['enemy',0,1]]){const g=bench(SEED+9);g.active=0;g.round=1;g.turn=1;g.agents=[{...S.heur,decide:()=>true},{...S.heur,decide:()=>true}];const c=[0,0];g.abilities=[[{name:'X',phase:'hero',who,run(){c[0]++;}}],[{name:'X',phase:'hero',who,run(){c[1]++;}}]];g.useAbilities('hero');
  if(c[0]!==expA||c[1]!==expB)V('DESPACHO',`habilidad de ejército «${who}» (turno de J1): usos ${c[0]}/${c[1]}, esperado ${expA}/${expB}`);}
}


// ================= (A) EFECTO de habilidades activas con tiradas/mortales/curación: probadas ejecutándolas contra la expectativa del texto =================
const P2D6=n=>{let c=0;for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)if(a+b>=n)c++;return c/36;};
const P1D6=n=>Math.max(0,Math.min(6,7-n))/6;
const mean=x=>x==='D3'?2:x==='D6'?3.5:x==='D3+1'?3:x==='2D6'?7:x==='2D3'?4:+x;
function parseEffect(t){const out={};const decl=(t.match(/Declare:(.*?)(?:Effect:|$)/s)||[,''])[1];const eff=(t.match(/Effect:(.*)$/s)||[,t])[1];out.decl=decl;out.eff=eff;
 let m;
 // objetivo / alcance / condiciones del Declare
 out.vis=/visible/i.test(decl);
 m=decl.match(/within (\d+)" of (this unit|your general|them)/i);if(m)out.range=+m[1],out.from=/general|them/i.test(m[2])?'general':'self';
 if(!out.range&&/within 1" of (it|this unit)/i.test(decl))out.range=1,out.from='self';
 if(/in combat with (this unit|it)\b/i.test(decl)||/in combat with your general/i.test(decl)){out.combat=true;out.from=/general/i.test(decl.match(/in combat with (this unit|it|your general)/i)[1])?'general':'self';}
 out.needCharged=/If this unit charged this phase/i.test(decl);out.foeCharged=/that charged this turn/i.test(decl);
 // tirada
 if(/casting roll of 2D6/i.test(decl+eff)){m=eff.match(/On an? (\d+)\+/);if(m)out.roll={k:'cast',n:+m[1],p:P2D6(+m[1])};}
 else if(/chanting roll of D6/i.test(decl+eff)){m=eff.match(/On an? (\d+)\+/);if(m)out.roll={k:'d6',n:+m[1],p:P1D6(+m[1])};}
 else if(/roll a dice(?! for each)/i.test(decl+eff)){m=eff.match(/On an? (\d+)\+/);if(m)out.roll={k:'d6',n:+m[1],p:P1D6(+m[1])};}
 if(/each time|until the start|for the rest of|after the FIGHT/i.test(eff))out.deferred=true;m=eff.match(/inflict (D3\+1|D3|\d+) mortal damage on (?:the target|that enemy unit|the target unit|that unit)/i);if(m)out.mortal=m[1].toUpperCase();
 if(/Roll a D3\. On a 2\+, inflict an amount of mortal damage on the target equal to the roll/i.test(eff)){out.mortal='D3';out.roll={k:'d3',n:2,p:2/3};out.d3eq=true;}
 m=eff.match(/Roll a dice for each model in the target unit\. For each (\d)\+, inflict 1 mortal damage on the target unit/i);if(m)out.perModel=+m[1];
 m=eff.match(/Heal \((2D3|D6|D3|\d+)\)/);if(m)out.heal=m[1];if(/For each|equal to|where X|In addition|instead/i.test(eff))out.heal=null;
 {const e2=eff.trim();let mm;
  if(!/\bIf\b|each friendly|instead|combined|Heal|mortal/i.test(decl+e2)){
   if(mm=e2.match(/^(?:On an? (\d+)\+, )?(?:You can )?[Rr]eturn (?:up to )?(D3|D6|\d+) (?:slain )?models? to (?:this unit|that unit|the target unit)\.?$/)){out.ret={k:'fixed',v:mm[2]};if(mm[1])out.roll={k:'d6',n:+mm[1],p:P1D6(+mm[1])};}
   else if((mm=e2.match(/^For each (\d)\+, you can return 1 slain model to (?:that|the target) unit\.?$/))&&/roll a dice for each slain model/i.test(decl)){out.ret={k:'perSlain',n:+mm[1]};}
  }}
 {const e3=eff.trim().replace(/^Roll a dice\.\s*/,'');const mm=e3.match(/^(?:On an? (\d+)\+, )?add (\d)\" to (?:the target's|that unit's|the target unit's) Move characteristic(?: for the rest of the turn| this phase)?\.$/);if(mm&&!/\bIf\b/.test(decl)){out.moveAdd=+mm[2];if(!out.roll&&mm[1]){out.roll=/casting roll/i.test(decl)?{k:'cast',n:+mm[1],p:P2D6(+mm[1])}:{k:'d6',n:+mm[1],p:P1D6(+mm[1])};}}}
 {const mm=eff.trim().match(/^(?:This unit|That unit|The target(?: unit)?|Each of those units) can move (D6|2D6|\d)\"\.?(?:\s+(?:It|That unit|The target) cannot [^]*)?$/);if(mm&&!/\bIf\b|Spend|up to D3|Pick up/i.test(decl+eff.split(/\.\s+(?:It|That unit|The target) cannot/)[0])){out.moveD=mm[1];}}
 if(out.heal&&!out.roll&&/^\s*(Heal \([^)]*\)) (your general|this unit|that unit)\.\s*$/.test(eff)&&!/\bIf\b|each|instead/i.test(decl))out.healSimple=true;
 if(!out.mortal&&!out.perModel&&!out.heal&&!out.deferred&&!/each time|If |\u2022|cannot|can use|unless|1 of the/i.test(eff.replace(/^\s*(On an? \d\+, )?/,'').replace(/On an? \d\+, /,'').replace(/Roll a dice\. /,''))||/^\s*(On an? \d\+, )?(the target|that unit|the enemy unit|the unit being rolled for) has STRIKE-(FIRST|LAST)/i.test(eff)){
  m=eff.match(/(?:the target|that unit|the enemy unit|target) has (STRIKE-FIRST|STRIKE-LAST) (this phase|for the rest of the turn|this turn|for the rest of the phase)/i);
  if(m&&!/On a 1/i.test(eff)&&!/within your general|your general/i.test(decl.replace(/within \d+" of your general/,'').replace(/in combat with your general/,'')))out.status={k:/FIRST/i.test(m[1])?'sfirst':'slast'};
  m=eff.match(/(?:the target|that unit|target) has WARD \((\d)\+\)/i);if(m&&!/already has a ward/i.test(eff))out.status={k:'ward',v:+m[1]};
  if(out.status){const r=(decl+eff).match(/On an? (\d+)\+/);if(/casting roll of 2D6/.test(decl))out.roll={k:'cast',n:+r[1],p:P2D6(+r[1])};else if(r&&/dice|D6/.test(decl+eff))out.roll={k:'d6',n:+r[1],p:P1D6(+r[1])};}
 }
 return out;}
function abilityEffectOracle(){
 const N=1500;const seenK=new Set();
 for(const f of files){const nn=f.slice(0,2);const d0=JSON.parse(fs.readFileSync(path.join(dd,f)));const n=Math.max(d0.regiment.length,d0.enh.length);
  for(let i=0;i<n;i++){const L=loadArmy(nn,i,i);if(!L)continue;const {d,reg,enh}=L;
   const defs=[];for(const a of d.traits||[])defs.push({a,unit:null});if(reg)for(const a of [reg].concat(reg.abilities||[]))defs.push({a,unit:null});if(enh)defs.push({a:enh,unit:null});
   for(const ud of d.units)for(const a of ud.abil||[])defs.push({a,unit:ud.n});
   for(const {a,unit} of defs){if(!a||!a.n||!a.t||/^\s*Passive/i.test(a.t))continue;const key=nn+'|'+(unit||'')+'|'+a.n;if(seenK.has(key))continue;
    const pe=parseEffect(a.text||'');const simple=!pe.deferred&&(pe.status||pe.mortal&&(pe.roll||/^\s*Effect:\s*Inflict|Declare:[^]*Effect:\s*Inflict/i.test(a.text)))||pe.perModel||(pe.heal&&(pe.roll||pe.healSimple))||pe.ret||pe.moveAdd||pe.moveD;
    if(!simple){cov.effSkipped=(cov.effSkipped||0)+1;if(process.env.DBGS)console.log('SKIP	'+nn+'	'+(unit||'-')+'	'+a.n+'	'+(a.text||'').replace(/s+/g,' ').slice(0,260));seenK.add(key);continue;}
    // condiciones que el sondeo no sabe montar → omitir de forma explícita
    if(/(Pick|pick) (a|any|each|up to)? ?(friendly|terrain)|another|passed across|in combat with (any|a) friendly|number of|for each model in this unit|leeward|token|disease|destiny|quarry|within the target's|victim|noble|blood tithe|temptation|temple|charge roll/i.test(a.text)&&!pe.perModel&&!pe.heal&&!pe.ret&&!pe.moveAdd&&!pe.moveD){cov.effSkipped=(cov.effSkipped||0)+1;continue;}
    if(pe.heal&&!/friendly unit|this unit|your general/i.test(a.text)){cov.effSkipped++;continue;}
    if((pe.heal||pe.ret||pe.moveAdd||pe.moveD)&&/Pick (a|your) (visible )?friendly/i.test(a.text))pe.healFriendly=true;
    seenK.add(key);
    const cases=[{lab:'condiciones cumplidas',ok:true}];if(pe.range||pe.needCharged||pe.foeCharged||pe.combat)cases.push({lab:'condición NO cumplida',ok:false});
    for(const cs of cases){const L2=loadArmy(nn,i,i);const g=L2.g;g.round=1;g.turn=1;g.active=0;const own=g.units.filter(u=>u.owner===0);
     const src=unit?own.find(u=>u.name===unit):own.find(u=>u.general);const gen2=own.find(u=>u.general);if(!src||!gen2)continue;
     const ent=unit?g.unitAbilities[unit+':'+a.n]:(g.abilities[0]||[]).find(x=>x.name.replace(/^'|'$/g,'')===a.n.replace(/^'|'$/g,''));if(!ent)continue;
     for(const u of own){u.models=u.models.map((m,j)=>({...m,x:3+(own.indexOf(u))*1.6+j*1.1,y:2,r:m.r}));}
     src.models=src.models.map((m,j)=>({...m,x:15+j*1.1,y:8,r:m.r}));if(src!==gen2)gen2.models=gen2.models.map((m,j)=>({...m,x:15+j*1.1,y:5,r:m.r}));
     const from=pe.from==='general'?gen2:src;const foe=makeUnit({n:'Foe',models:pe.perModel?5:1,mv:5,hp:100000,sv:'-',ctl:1,kw:['DUMMYKW'],weapons:[],abil:[]},1);
     // si se cumple, el objetivo está a (alcance−0.7)"; si no, a (alcance+4)" (o sin cargar)
     const c0=g.centroid(from);const R=pe.combat?0.5:(pe.range||12);const dd2=cs.ok?(pe.combat?0.5:Math.max(0.5,R-1.2)):(pe.combat?8:R+4);
     g.place(foe,c0.x,c0.y+from.models[0].r+dd2+foe.r*(pe.perModel?2:1),pe.perModel?5:1);g.units.push(foe);
     if(pe.perModel)foe.models=Array.from({length:5},(_,j)=>({x:c0.x+j*1.1,y:c0.y+from.models[0].r+dd2+0.5,r:.5}));
     if(pe.needCharged)src.chargedTurn=cs.ok?11:null;if(pe.foeCharged)foe.chargedTurn=cs.ok?11:null;
     if(!cs.ok&&pe.healFriendly)continue;if(!cs.ok&&!(pe.range||pe.combat)&&!pe.needCharged&&!pe.foeCharged)continue;
     
     const ag={pickUnits:(gg,o,l,k)=>l.slice(0,Math.max(1,k||1)),pickTarget:(gg,u,l)=>l.find(x=>x===foe)||l[0],choose:(gg,nm,l)=>l[0],decide:()=>true,moveDest:(gg,uu,d)=>{const c=gg.centroid(uu);return{x:c.x+(c.x<15?40:-40),y:c.y};},retreatDest:(gg,uu)=>{const c=gg.centroid(uu);return{x:c.x+(c.x<15?40:-40),y:c.y};}};
     let tot=0,tot2=0,err=null;const sM=JSON.stringify(src.models),fM=JSON.stringify(foe.models),gM=JSON.stringify(gen2.models);
     for(let r=0;r<N;r++){foe.dmg=0;src.models=JSON.parse(sM);foe.models=JSON.parse(fM);gen2.models=JSON.parse(gM);if(gen2===src)src.models=JSON.parse(sM);const dm0=foe.dmg;let before=src.dmg;
      if(pe.moveAdd||pe.moveD){own.forEach((uu,ix)=>{const c=uu===gen2?{x:15,y:8}:(uu===src?{x:15,y:12.5}:{x:15+6*Math.cos(ix*1.9+3),y:8+5*Math.sin(ix*1.9+3)});uu.models=GEO.formation(uu.models.length,uu.r,c.x,c.y);});}for(const uu of own)uu.reserve=false;const mv0=g.units.reduce((a,uu)=>a+(uu.fx||[]).filter(f=>f.k==='move'&&typeof f.v==='number').reduce((b,f)=>b+f.v,0),0);if(pe.heal){for(const uu of own)uu.dmg=50;}if(pe.ret){own.forEach((uu,ix)=>{const c=uu===gen2?{x:15,y:8}:(uu===src?{x:15,y:13.5}:{x:15+8*Math.cos(ix*1.9+3),y:8+7*Math.sin(ix*1.9+3)});uu.n0=12;uu.models=GEO.formation(6,uu.r,c.x,c.y);});}
      const c0=new Map(own.map(uu=>[uu,{...g.centroid(uu)}]));try{if(ent.can&&!ent.can(unit?src:undefined))continue;if(unit)ent.run(ag,src);else ent.run(ag);}catch(e){err=e;break;}
      let x;if(pe.moveD){x=own.reduce((a,uu)=>{const c1=g.centroid(uu),c=c0.get(uu);return a+Math.hypot(c1.x-c.x,c1.y-c.y);},0);}else if(pe.status){x=g.units.some(uu=>(uu.fx||[]).some(f=>f.k===pe.status.k&&(pe.status.v==null||f.v===pe.status.v)&&(f.flag||f.v!=null)))?1:0;for(const uu of g.units)uu.fx=(uu.fx||[]).filter(f=>f.k!==pe.status.k||f.until==='battle');}else if(pe.moveAdd){x=g.units.reduce((a,uu)=>a+(uu.fx||[]).filter(f=>f.k==='move'&&typeof f.v==='number').reduce((b,f)=>b+f.v,0),0)-mv0;for(const uu of g.units)uu.fx=(uu.fx||[]).filter(f=>!(f.k==='move'&&typeof f.v==='number')||f.until==='battle');}else if(pe.ret)x=own.reduce((a,uu)=>a+(uu.models.length-6),0);else x=pe.heal?own.reduce((a,uu)=>a+(50-uu.dmg),0):foe.dmg;tot+=x;tot2+=x*x;}
     if(process.env.DBGE&&(unit||"")+a.n===process.env.DBGE)console.log("DBG",cs.lab,"inCombat",unit?g.enemiesInCombat(src).length:g.inCombat(gen2),"foe",JSON.stringify(foe.models.slice(0,1)),"src",JSON.stringify(src.models.slice(0,1)),foe.dmg);
     if(process.env.DBGR&&a.n===process.env.DBGR)console.log("DBG",cs.lab,"pos",own.map(u=>u.name+"@"+Math.round(g.centroid(u).x)+","+Math.round(g.centroid(u).y)).join(" "),"can",ent.can&&ent.can(unit?src:undefined),"gen",!!g.units.find(u=>u.general),"gl",g.live(0).map(u=>u.name).join("/"),"res",own.map(u=>u.reserve+""+u.destroyed).join(","),g.units.map(u=>u.owner+u.name[0]).join(""),own.map(u=>u.name+":"+u.models.length+"/"+u.n0).join(","),"tot",tot);
     if(err){V("EFECTO",`${nn} ${unit||'(ejército)'} ${a.n}: excepción ${err.message}`);continue;}
     const m=tot/N,se=Math.sqrt(Math.max(1e-9,tot2/N-m*m)/N);
     let exp;if(!cs.ok)exp=0;else if(pe.status)exp=(pe.roll?pe.roll.p:1);else if(pe.moveD)exp=mean(pe.moveD);else if(pe.moveAdd)exp=(pe.roll?pe.roll.p:1)*pe.moveAdd;else if(pe.ret)exp=pe.ret.k==='perSlain'?6*P1D6(pe.ret.n):(pe.roll?pe.roll.p:1)*mean(pe.ret.v);else if(pe.perModel)exp=5*P1D6(pe.perModel)*(pe.roll?pe.roll.p:1);else if(pe.d3eq)exp=(1/3)*(2+3);else if(pe.mortal){exp=(pe.roll?pe.roll.p:1)*mean(pe.mortal);}else exp=(pe.roll?pe.roll.p:1)*mean(pe.heal);
     cov.eff=(cov.eff||0)+1;if(Math.abs(m-exp)>5*se+0.03*Math.max(1,exp)+0.03)V('EFECTO',`${nn} ${unit||'(ejército)'} ${a.n} [${cs.lab}]: esperado ${exp.toFixed(3)} obs ${m.toFixed(3)}±${se.toFixed(3)} (${(a.text||'').slice(0,90)})`);}}}}
}


// ================= (K) Cartas Command: ventana de uso contra el texto de cartas_*.md =================
function commandOracle(){
 const {Game}=require(E+'/game.js');require(E+'/commands.js');const CMD=Game.CMD;if(!CMD){V('COMMAND','CMD no exportado');return;}
 const seen=new Set();
 for(const f of ['cartas_fire_and_jade.md','cartas_sand_and_bone.md','cartas_city_of_ash.md']){
  const txt=fs.readFileSync(path.join(__dirname,'..',f),'utf8');
  for(const m of txt.matchAll(/Command \(([^)]*)\)\s*([A-Z][A-Z' \-]+?)(?=:|\s\[|\s\()/g)){
   const hdr=m[1],name=m[2].trim();const ent=CMD[name];seen.add(name);
   if(!ent){V('COMMAND',`${name}: el texto lo define (${hdr}) pero el motor no lo implementa`);continue;}
   const w=ent.w||{};let exp;
   let r;
   if(/^End of Any Turn/i.test(hdr))exp={end:true};
   else if(r=hdr.match(/^Reaction: .*?(ATTACK|SHOOT|CHARGE|RETREAT) ability/i)){exp={react:r[1].toLowerCase()};}
   else if(r=hdr.match(/^(Enemy|Any|Your) (Hero|Movement|Charge|Combat|Shooting) Phase/i)){exp={phase:{hero:'hero',movement:'movement',charge:'charge',combat:'combat',shooting:'shooting'}[r[2].toLowerCase()],side:{enemy:'enemy',any:'any',your:'own'}[r[1].toLowerCase()]};}
   else{V('COMMAND',`${name}: cabecera «${hdr}» no interpretable por el oráculo`);continue;}
   // Reaction «Opponent declared an ATTACK» cubre ataques y, si SHOOT, disparos
   cov.cmd=(cov.cmd||0)+1;
   for(const k of Object.keys(exp))if(w[k]!==exp[k])V('COMMAND',`${name} [${hdr}]: ventana del motor ${JSON.stringify(w)} ≠ texto ${JSON.stringify(exp)}`);
   for(const k of Object.keys(w))if(!(k in exp))V('COMMAND',`${name} [${hdr}]: el motor añade ${k}=${w[k]} que el texto no pide`);
  }}
 for(const k of Object.keys(CMD))if(!seen.has(k)&&!Object.keys(CMD).some(j=>j!==k&&CMD[j]===CMD[k]&&seen.has(j)))V('COMMAND',`${k}: implementado en el motor sin carta en cartas_*.md`);
}


// ================= (T2) Condiciones de cartas Tactic: evaluador independiente escrito desde el texto, estados aleatorios =================
function tacticOracle(){
 const {RNG}=(()=>{try{return require(E+'/rng.js');}catch(e){return {};}})();
 const rnd=(()=>{let x=SEED*2654435761>>>0||1;return()=>{x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x/4294967296;};})();
 const terr=(p,pt)=>p===0?pt.y<11:pt.y>11;
 let n=0;
 for(let it=0;it<400;it++){
  const g=bench(SEED*31+it);g.units=[];
  for(let p=0;p<2;p++)for(let k=0;k<1+Math.floor(rnd()*3);k++){const m=1+Math.floor(rnd()*3);const u=makeUnit({n:'U'+p+k,models:m,mv:5,hp:5,sv:'4+',ctl:1,kw:[],weapons:[],abil:[]},p);
   let cx=1+rnd()*28,cy=1+rnd()*20;const q=rnd();if(q<.25)cy=[3.2,3.8,4.2,3.6,18.2,18.8,17.8,19.2,10.5,11.5][Math.floor(rnd()*10)]+(rnd()-.5)*.4;else if(q<.45)cx=[3.2,3.8,4.2,26.2,26.8,25.8,13,17,15.5][Math.floor(rnd()*9)]+(rnd()-.5)*.4;u.models=Array.from({length:m},(_,j)=>({x:Math.min(29.5,Math.max(.5,cx+j*1.1)),y:cy,r:.5}));u.n0=m;g.units.push(u);}
  g.objectives=[{x:5+rnd()*20,y:3+rnd()*16,r:2},{x:5+rnd()*20,y:3+rnd()*16,r:2}];g.objectives.forEach(o=>{o.ctrl=[0,1,null][Math.floor(rnd()*3)];});
  const ctrl0=g.objectives.map(()=>[0,1,null][Math.floor(rnd()*3)]);
  const dest=[[],[]];for(const u of g.units)if(rnd()<.3)dest[u.owner].push(u);
  g.tt={ctrl0,destroyed:dest,fought:[[],[]],slainGen:[rnd()<.2,rnd()<.2],slainT:[Math.floor(rnd()*2),Math.floor(rnd()*2)],atk:new Map(),killedNear:[[],[]]};
  for(const u of g.units)if(rnd()<.5)g.tt.fought[u.owner].push(u);
  const live=p=>g.units.filter(u=>u.owner===p&&!dest[p].includes(u));
  g.live=function(p){return this.units.filter(u=>!u.destroyed&&(p===undefined||u.owner===p));};
  const p=Math.floor(rnd()*2);
  const edge=u=>({left:u.models.some(m=>m.x-m.r<=3),right:u.models.some(m=>30-m.x-m.r<=3)});
  const inCombat=u=>g.inCombat(u);
  const E1={
   'TAKE THE FLANKS':()=>g.live(p).some(u=>edge(u).left)&&g.live(p).some(u=>edge(u).right),
   'RAID':()=>g.live(p).some(u=>u.models.every(m=>terr(1-p,m))&&!inCombat(u)),
   'RAZE':()=>g.live(p).some(u=>u.models.some(m=>terr(1-p,m)&&(m.y-m.r<=3||22-m.y-m.r<=3))),
   'HOLD THE CENTRE':()=>g.live(p).filter(u=>u.models.some(m=>Math.max(0,Math.hypot(m.x-15,m.y-11)-m.r)<=3)).length>=2,
   'WAR OF ATTRITION':()=>dest[1-p].length>0&&dest[1-p].length>dest[p].length,
   'DO NOT WAVER':()=>g.tt.fought[p].length>0&&dest[p].length===0,
   'ATTACK ON TWO FRONTS':()=>g.objectives.filter((o,i)=>o.ctrl===p&&ctrl0[i]===1-p).length>=2,
   'CUT OFF THE HEAD':()=>g.tt.slainGen[1-p],
   'DIG TWO GRAVES':()=>g.tt.slainT[p]>0&&g.tt.slainT[1-p]>0,
  };
  for(const name of Object.keys(E1)){
   // CUT OFF THE HEAD: la 2ª rama necesita enemyGeneralDead; no definido → solo 1ª rama
   const exp=E1[name]();let got;try{got=!!g.tacticMet(name,p);}catch(e){V('TACTICA',`${name}: excepción ${e.message}`);continue;}
   n++;if(got!==exp)V('TACTICA',`${name} (jugador ${p+1}): motor ${got} vs texto ${exp}`);
  }
 }
 cov.tactic=n;
}


// ================= (K2) EFECTO de Commands con números: ejecutados 3000 veces contra la esperanza del texto =================
function commandEffectOracle(){
 const {Game}=require(E+'/game.js');require(E+'/commands.js');const CMD=Game.CMD;const N=3000;
 let _mk=0;const mk=()=>{const g=bench(SEED*1000003+(++_mk));g.units=[];g.round=1;g.turn=1;g.active=0;
  const me=makeUnit({n:'Heroe',models:1,mv:5,hp:100000,sv:'4+',ctl:1,kw:['HERO','INFANTRY'],weapons:[],abil:[]},0);g.place(me,15,8,1);g.units.push(me);
  const foe=makeUnit({n:'Foe',models:1,mv:5,hp:100000,sv:'-',ctl:1,kw:['INFANTRY'],weapons:[],abil:[]},1);g.place(foe,15,9.2,1);g.units.push(foe);
  g.objectives=[{x:15,y:8.6,r:2,ctrl:null}];g.relics=[{name:'Relic',x:15,y:8.6,x0:14.25,x1:15.75,y0:7.85,y1:9.35}];
  g.agents=[{pickUnits:(gg,o,l)=>[l[0]],pickTarget:(gg,u,l)=>l[0],choose:(gg,n,l)=>l[0],decide:()=>true},{}];return {g,me,foe};};
 const meanOf=(f)=>{let t=0,t2=0;for(let i=0;i<N;i++){const x=f();t+=x;t2+=x*x;}const m=t/N;return {m,se:Math.sqrt(Math.max(1e-9,t2/N-m*m)/N)};};
 const chk=(name,exp,f)=>{const {m,se}=meanOf(f);cov.cmdEff=(cov.cmdEff||0)+1;if(Math.abs(m-exp)>5*se+0.02)V('COMMAND-EFECTO',`${name}: esperado ${exp.toFixed(3)} obs ${m.toFixed(3)}±${se.toFixed(3)}`);};
 // INSPIRING PRESENCE: «Roll a dice. For the rest of the turn, add the number rolled to the control score of that HERO.»
 chk('INSPIRING PRESENCE (control +D6)',3.5,()=>{const {g,me}=mk();CMD['INSPIRING PRESENCE'].run(g,0);return g.ctlOf(me)-1;});
 // TERRIFYING ASSAULT: «Roll a dice. Subtract the roll from the target's control score»
 chk('TERRIFYING ASSAULT (control −D6)',3.5,()=>{const {g,foe}=mk();CMD['TERRIFYING ASSAULT'].run(g,0);return -(foe.fx.filter(f=>f.k==='ctl').reduce((a,f)=>a+f.v,0));});
 // DETERMINED EFFORT: «Add D3 to charge rolls for that unit for the rest of the turn.»
 chk('DETERMINED EFFORT (+D3 a la carga)',2,()=>{const {g,me}=mk();me.models=me.models.map(m=>({...m,y:2}));CMD['DETERMINED EFFORT'].run(g,0);const f=me.fx.find(f=>f.k==='charge');return f?(typeof f.v==='function'?f.v():f.v):0;});
 // AURA OF ENDING: «Roll a dice for each of those enemy units. On a 4+, inflict 2 mortal damage» → media 1 por unidad enemiga
 chk('AURA OF ENDING (2 mortales con 4+)',1,()=>{const {g,foe}=mk();foe.dmg=0;CMD['AURA OF ENDING'].run(g,0);return foe.dmg;});
 // RIGGED EXPLOSIONS: D3 mortales a CADA unidad (amiga y enemiga) a ≤3" de la reliquia → media 2 cada una
 chk('RIGGED EXPLOSIONS (D3 a cada unidad)',2,()=>{const {g,foe}=mk();foe.dmg=0;CMD['RIGGED EXPLOSIONS'].run(g,0);return foe.dmg;});
 chk('RIGGED EXPLOSIONS (también a la propia)',2,()=>{const {g,me}=mk();me.dmg=0;CMD['RIGGED EXPLOSIONS'].run(g,0);return me.dmg;});
 // MOTIVATED BY GREED: «Add D6 to the target's control score until the start of your next turn»
 chk('MOTIVATED BY GREED (+D6)',3.5,()=>{const {g,me}=mk();CMD['MOTIVATED BY GREED'].run(g,0);return me.fx.filter(f=>f.k==='ctl').reduce((a,f)=>a+f.v,0);});
 // RISE TO THE CHALLENGE: Heal (D6) a un HERO dañado (daño 50) → media 3.5
 chk('RISE TO THE CHALLENGE (Heal D6)',3.5,()=>{const {g,me}=mk();me.dmg=50;CMD['RISE TO THE CHALLENGE'].run(g,0);return 50-me.dmg;});
 // SCROLL OF ARCANE BOLT: 2+ → D3 mortales → media 5/6·2
 chk('SCROLL OF ARCANE BOLT (2+: D3)',(5/6)*2,()=>{const {g,foe}=mk();foe.dmg=0;CMD['SCROLL OF ARCANE BOLT'].run(g,0);return foe.dmg;});
 // GRIND THEM TO DUST / ventana: tras la 1ª lucha D3 mortales a la propia unidad → se prueba en partidas (audit)
 // GO DOWN FIGHTING: por cada salvación sin modificar de 5+ contra ataque cuerpo a cuerpo, 1 mortal al atacante TRAS la lucha
 {const {g,me,foe}=mk();let calls=0;const ev=[];g.on('afterFight',()=>ev.push('after'));CMD['GO DOWN FIGHTING'].run(g,0);
  g.emit('saveRoll',{unit:me,roll:6,att:foe,mode:'melee'});g.emit('saveRoll',{unit:me,roll:5,att:foe,mode:'melee'});g.emit('saveRoll',{unit:me,roll:4,att:foe,mode:'melee'});g.emit('saveRoll',{unit:me,roll:6,att:foe,mode:'ranged'});
  cov.cmdEff++;if(foe.dmg!==0)V('COMMAND-EFECTO',`GO DOWN FIGHTING: daño ${foe.dmg} antes de resolver la FIGHT (debe ser después) o por ataque a distancia`);
  g.emit('afterFight',{unit:foe,dealt:0,slain:0});if(foe.dmg!==2)V('COMMAND-EFECTO',`GO DOWN FIGHTING: tras la FIGHT daño ${foe.dmg}, esperado 2 (dos salvaciones 5+/6 sin modificar en melee)`);}
}


// ================= (K3) Commands restantes: reacciones con ataques reales, retornos, reemplazos y movimientos =================
function commandEffectOracle2(){
 const {Game}=require(E+'/game.js');require(E+'/commands.js');const CMD=Game.CMD;const N=3000;let sd=0;
 const mk=(o={})=>{const g=bench(SEED*7919+(++sd));g.units=[];g.round=1;g.turn=1;g.active=0;
  const me=makeUnit({n:'Mia',models:o.n||6,mv:5,hp:o.hp||1,sv:o.sv||'4+',ctl:1,kw:['INFANTRY'],weapons:[],abil:[]},0);g.place(me,15,4,3);g.units.push(me);
  const foe=makeUnit({n:'Foe',models:1,mv:5,hp:100000,sv:'-',ctl:1,kw:['INFANTRY'],weapons:[],abil:[]},1);g.place(foe,15,o.foeY||(o.far?19:5.5),1);g.units.push(foe);
  g.objectives=[];g.agents=[{pickUnits:(gg,pl,l)=>[l[0]],pickTarget:(gg,u,l)=>l[0],choose:(gg,n,l)=>l[0],decide:()=>true,moveDest:(gg,u,d)=>({x:u.models[0].x+(o.dx||0),y:u.models[0].y+(o.dy||0)}),retreatDest:(gg,u)=>({x:u.models[0].x+(o.dx||0),y:u.models[0].y+(o.dy||0)}),chargeTarget:(gg,u,l)=>l[0]},{}];return {g,me,foe};};
 const chk=(name,exp,f)=>{let t=0,t2=0,n=N;for(let i=0;i<n;i++){const x=f();t+=x;t2+=x*x;}const m=t/n,se=Math.sqrt(Math.max(1e-9,t2/n-m*m)/n);cov.cmdEff=(cov.cmdEff||0)+1;if(Math.abs(m-exp)>5*se+0.02*Math.max(1,exp)+0.01)V('COMMAND-EFECTO',`${name}: esperado ${exp.toFixed(3)} obs ${m.toFixed(3)}±${se.toFixed(3)}`);};
 const cnt=u=>u.models.length;
 // FALL BACK AND RALLY: 1 dado por modelo caído, 5+ devuelve → 3 caídos ⇒ media 1
 chk('FALL BACK AND RALLY (5+ por baja)',1,()=>{const {g,me}=mk({far:true});g.initCommands();me.models=me.models.slice(0,3);CMD['FALL BACK AND RALLY'].run(g,0,g.agents[0],{unit:me});g.emit('moved',{unit:me,from:{x:15,y:4},kind:'retreat'});return cnt(me)-3;});
 // RE-FORM THE LINE (no en combate): sin daño → 1 dado por baja; con daño → 1 dado por punto de daño, 5+ cura 1
 chk('RE-FORM THE LINE (sin daño, 5+ por baja)',1,()=>{const {g,me}=mk({far:true});me.models=me.models.slice(0,3);CMD['RE-FORM THE LINE'].run(g,0,g.agents[0]);return cnt(me)-3;});
 chk('RE-FORM THE LINE (con daño, 5+ cura 1)',3,()=>{const {g,me}=mk({far:true,n:6,hp:3});me.dmg=9;CMD['RE-FORM THE LINE'].run(g,0,g.agents[0]);return 9-me.dmg;});
 // FINAL BREATH: Health combinada ≤4 (floor(4/hp) modelos); hp>4 → 1 modelo con (hp−4) daño; >6" de enemigos
 for(const [hp,nExp,dExp] of [[1,4,0],[2,2,0],[3,1,0],[4,1,0],[6,1,2]]){const {g,me,foe}=mk({far:true,n:6,hp});me.destroyed=true;me.models=[];CMD['FINAL BREATH'].run(g,0);cov.cmdEff++;
  if(cnt(me)!==nExp||me.dmg!==dExp)V('COMMAND-EFECTO',`FINAL BREATH Health ${hp}: ${cnt(me)} modelos/${me.dmg} daño; esperado ${nExp}/${dExp}`);
  if(me.models.some(m=>g.units.filter(e=>e.owner===1&&!e.destroyed).some(e=>e.models.some(q=>Math.hypot(q.x-m.x,q.y-m.y)-q.r-m.r<=6))))V('COMMAND-EFECTO',`FINAL BREATH: unidad a ≤6" de enemigos`);}
 // CALL REINFORCEMENTS: D3 modelos, a >6" de enemigos
 chk('CALL REINFORCEMENTS (D3 modelos)',2,()=>{const {g,me}=mk({far:true,n:6});me.destroyed=true;me.models=[];CMD['CALL REINFORCEMENTS'].run(g,0,g.agents[0]);return cnt(me);});
 // SPEED OF DEATH: vuelve a más de 6" de TODAS las unidades enemigas, mismos modelos, en coherencia
 {let bad=0;for(let i=0;i<200;i++){const {g,me,foe}=mk({n:5});const n0=cnt(me);CMD['SPEED OF DEATH'].run(g,0);if(cnt(me)!==n0||me.models.some(m=>foe.models.some(q=>Math.hypot(q.x-m.x,q.y-m.y)-q.r-m.r<=6))||!coherentOwn(me))bad++;}cov.cmdEff++;if(bad)V('COMMAND-EFECTO',`SPEED OF DEATH: ${bad}/200 recolocaciones inválidas (>6" de enemigos, mismos modelos, coherencia)`);}
 // CARGAS: COUNTER-CHARGE (tirada normal 2D6 ≥ distancia−0,3) y FORWARD TO VICTORY (puede repetir UNA vez la tirada de carga fallida)
 for(const need of [6,8,10]){const gap=need+0.3;const pOne=(()=>{let c=0;for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)if(a+b>=need)c++;return c/36;})();
  chk(`COUNTER-CHARGE necesita ${need}`,pOne,()=>{const {g,me,foe}=mk({n:1,foeY:4+1+gap});g.units=g.units.filter(u=>u!==foe||true);g.active=1;CMD['COUNTER-CHARGE'].run(g,0,g.agents[0]);return g.inCombat(me)?1:0;});
  chk(`FORWARD TO VICTORY necesita ${need}`,1-(1-pOne)*(1-pOne),()=>{const {g,me,foe}=mk({n:1,foeY:4+1+gap});g.addFx(me,{k:'rerollCharge',flag:true,once:true,until:'turn'});CMD['FORWARD TO VICTORY'].run(g,0,g.agents[0],{unit:me});g.doCharge(me,foe);return g.inCombat(me)?1:0;});}
 {let bad=0;for(let i=0;i<100;i++){const {g,me,foe}=mk({n:1,foeY:4+1+60});me.models=[{x:15,y:4,r:.5}];foe.models=[{x:3,y:20,r:.5}];CMD['FORWARD TO VICTORY'].run(g,0,g.agents[0],{unit:me});g.doCharge(me,foe);if(me.fx.some(f=>f.k==='rerollCharge'&&!f.once))bad++;}cov.cmdEff++;if(bad)V('COMMAND-EFECTO',`FORWARD TO VICTORY: el fx de repetición no se consume (${bad}/100)`);}
 // RACE FOR THE LOOT: la unidad puede acabar la carga a ≤½" de la reliquia (como si fuera enemiga): probabilidad 2D6 ≥ distancia−0,3" y distancia final ≤½"
 for(const need of [6,8]){const gap=need+0.3;const pOne=(()=>{let c=0;for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)if(a+b>=need)c++;return c/36;})();let fin=0,tot=0;
  chk(`RACE FOR THE LOOT necesita ${need}`,pOne,()=>{const {g,me}=mk({n:1,far:true});me.models=[{x:15,y:4,r:.5}];const ry=4+.5+gap;g.relics=[{name:'Reliquia',x:15,y:ry+.5,x0:14.5,x1:15.5,y0:ry,y1:ry+1}];g.units=g.units.filter(u=>u===me);CMD['RACE FOR THE LOOT'].run(g,0,g.agents[0]);let t=null;try{t=g.relicAsTarget(g.raceLoot.r,0);}catch(e){if(process.env.DBGL)console.log('DBGL',e.message);}if(process.env.DBGL)console.log('DBGL',JSON.stringify(g.raceLoot),!!t);if(!t)return 0;const ok=g.doCharge(me,t);if(ok){const m=me.models[0];const d=Math.max(0,Math.hypot(Math.max(14.5-m.x,0,m.x-15.5),Math.max(ry-m.y,0,m.y-(ry+1)))-m.r);tot++;if(d>0.5+1e-6)fin++;}return ok?1:0;});
  if(fin)V('COMMAND-EFECTO',`RACE FOR THE LOOT: ${fin}/${tot} cargas acabaron a más de ½" de la reliquia`);}
 // Movimientos: FRANTIC SCRAMBLE ≤3", SLIP AWAY ≤5" y no termina en combate, REDEPLOY ≤D6" y nunca entra en combate
 const disp=(g,u,f)=>{const a=g.centroid(u);f();const b=g.centroid(u);return Math.hypot(b.x-a.x,b.y-a.y);};
 {let mx=0;for(let i=0;i<100;i++){const {g,me}=mk({n:1,dy:-30,foeY:11.5});me.models=[{x:15,y:10,r:.5}];mx=Math.max(mx,disp(g,me,()=>CMD['FRANTIC SCRAMBLE'].run(g,0,g.agents[0])));}cov.cmdEff++;if(mx>3.001)V('COMMAND-EFECTO',`FRANTIC SCRAMBLE: movió ${mx.toFixed(2)}" (máx. 3")`);if(mx<2.9)V('COMMAND-EFECTO',`FRANTIC SCRAMBLE: no usa los 3" disponibles (${mx.toFixed(2)}")`);}
 {let mx=0,comb=0;for(let i=0;i<100;i++){const {g,me}=mk({n:1,dy:-30,foeY:11.5});me.models=[{x:15,y:10,r:.5}];mx=Math.max(mx,disp(g,me,()=>CMD['SLIP AWAY'].run(g,0,g.agents[0])));if(g.inCombat(me))comb++;}cov.cmdEff++;if(mx>5.001)V('COMMAND-EFECTO',`SLIP AWAY: movió ${mx.toFixed(2)}" (máx. 5")`);if(comb)V('COMMAND-EFECTO',`SLIP AWAY: terminó en combate ${comb} veces`);}
 {let mx=0,comb=0,ds=[];for(let i=0;i<200;i++){const {g,me}=mk({n:1,foeY:9,dy:30});me.models=[{x:15,y:2,r:.5}];const d=disp(g,me,()=>CMD['REDEPLOY'].run(g,0,g.agents[0]));mx=Math.max(mx,d);ds.push(d);if(g.inCombat(me))comb++;}cov.cmdEff++;if(mx>6.001)V('COMMAND-EFECTO',`REDEPLOY: movió ${mx.toFixed(2)}" (máx. D6)`);if(comb)V('COMMAND-EFECTO',`REDEPLOY: terminó en combate ${comb} veces`);}
 // Reacciones con ataques reales (esperanza analítica)
 const W=(k,h,w,r)=>({n:'Sonda',k,rng:k==='ranged'?'30"':undefined,a:'4',h:h||'2+',w:w||'2+',r:r||'-2',d:'1',ab:''});
 const probe=(cmd,mode,setupWeapon,expMods,mul,ctxMake)=>{let t=0,t2=0;const sv='4+';const w0=setupWeapon;const exp=expEnum(w0,expMods,4)*(mul||1);
  const {g,me,foe}=mk({n:1,far:false,hp:100000});foe.owner=1;const a=foe,tg=me;a.models=[{x:15,y:5.2,r:.5}];tg.models=[{x:15,y:4,r:.5}];tg.sv=4;a.weapons=[w0];
  CMD[cmd].run(g,0,g.agents[0],{tgt:tg,att:a,unit:tg});
  a.weapons=[w0];let s1=0,s2=0;for(let i=0;i<N;i++){const pool=g.attack(a,tg,mode,{});const x=g.applyDamage(tg,pool,a).dealt;s1+=x;s2+=x*x;}const mm=s1/N;const r={m:mm,se:Math.sqrt(Math.max(1e-9,s2/N-mm*mm)/N)};cov.cmdEff++;if(Math.abs(r.m-exp)>5*r.se+0.02*Math.max(1,exp)+0.01)V('COMMAND-EFECTO',`${cmd}: esperado ${exp.toFixed(3)} obs ${r.m.toFixed(3)}±${r.se.toFixed(3)}`);};
 probe('STEEL DEFENCE','melee',W('melee','3+','3+','-2'),{rSet:0});
 probe('FIGHT TO THE LAST','melee',W('melee','3+','3+','-1'),{},4/6);
 probe('TRANSLUCENT FLESH','melee',W('melee','2+','2+','-1'),{h:0,w:0,hSet:4,wSet:4});

 // UNLEASH BLOODLUST: +1 Ataques en armas cuerpo a cuerpo; control máximo 1 el resto de la ronda
 {const {g,me,foe}=mk({n:1,hp:100000});me.ctl=3;me.models=[{x:15,y:4,r:.5}];foe.models=[{x:15,y:5.2,r:.5}];const w0=W('melee','3+','3+','-1');w0.a='3';me.weapons=[w0];CMD['UNLEASH BLOODLUST'].run(g,0);
  foe.sv=4;foe.owner=1;const exp=expEnum(w0,{a:1},4);let s1=0,s2=0;for(let i=0;i<N;i++){const x=g.attack(me,foe,'melee',{});s1+=x;s2+=x*x;}const m=s1/N,se=Math.sqrt(Math.max(1e-9,s2/N-m*m)/N);cov.cmdEff++;
  if(Math.abs(m-exp)>5*se+0.02*exp+0.01)V('COMMAND-EFECTO',`UNLEASH BLOODLUST (+1 Ataques): esperado ${exp.toFixed(3)} obs ${m.toFixed(3)}±${se.toFixed(3)}`);
  if(g.ctlOf(me)!==1)V('COMMAND-EFECTO',`UNLEASH BLOODLUST: control máximo 1 no aplicado (control ${g.ctlOf(me)})`);}
 // COVETOUS FRENZY: +1 a las tiradas de impacto de unidades amigas a ≤3" de la reliquia (no más lejos)
 for(const [dy,near] of [[0,true],[9,false]]){const {g,me,foe}=mk({n:1,hp:100000,foeY:12});g.relics=[{name:'Relic',x:15,y:4,x0:14.25,x1:15.75,y0:3.25,y1:4.75}];me.models=[{x:15,y:4+dy,r:.5}];foe.models=[{x:15,y:5.2+dy,r:.5}];if(dy)foe.models=[{x:15,y:13.2,r:.5}];const w0=W('melee','4+','3+','-1');me.weapons=[w0];CMD['COVETOUS FRENZY'].run(g,0,g.agents[0]);foe.sv=4;foe.owner=1;
  const exp=expEnum(w0,near?{h:1}:{},4);let s1=0,s2=0;for(let i=0;i<N;i++){const x=g.attack(me,foe,'melee',{});s1+=x;s2+=x*x;}const m=s1/N,se=Math.sqrt(Math.max(1e-9,s2/N-m*m)/N);cov.cmdEff++;
  if(Math.abs(m-exp)>5*se+0.02*exp+0.01)V('COMMAND-EFECTO',`COVETOUS FRENZY (${near?'a ≤3"':'lejos'} de la reliquia): esperado ${exp.toFixed(3)} obs ${m.toFixed(3)}±${se.toFixed(3)}`);}
 // GRIND THEM TO DUST: tras la 1ª FIGHT, D3 mortales a la propia unidad (una sola vez) y STRIKE-LAST
 chk('GRIND THEM TO DUST (D3 mortales tras la 1ª lucha)',2,()=>{const {g,me}=mk({n:1,hp:100000});me.models=[{x:15,y:4,r:.5}];g.canFight=()=>true;CMD['GRIND THEM TO DUST'].run(g,0);me.dmg=0;g.emit('afterFight',{unit:me,dealt:0,slain:0});const d1=me.dmg;g.emit('afterFight',{unit:me,dealt:0,slain:0});if(me.dmg!==d1)throw new Error('GRIND: mortales también tras la 2ª lucha');if(!me.fx.some(f=>f.k==='slast'))throw new Error('GRIND: sin STRIKE-LAST');return d1;});
 // FOOL'S GOLD: la reliquia vuelve a >3" de todo enemigo y >6" de las demás reliquias
 {let bad=0;for(let i=0;i<100;i++){const {g,me,foe}=mk({n:1,hp:100000});const r1={name:'R1',x:15,y:9,x0:14.25,x1:15.75,y0:8.25,y1:9.75},r2={name:'R2',x:5,y:15,x0:4.25,x1:5.75,y0:14.25,y1:15.75};g.relics=[r1,r2];CMD["FOOL'S GOLD"].run(g,0,g.agents[0]);
   const moved=g.relics.find(r=>r.name==='R1')||g.relics[0];const rg=(m,R)=>Math.max(0,Math.hypot(Math.max(R.x0-m.x,0,m.x-R.x1),Math.max(R.y0-m.y,0,m.y-R.y1))-m.r);
   for(const R of g.relics){const others=g.relics.filter(o=>o!==R);if(g.live(1).some(u=>u.models.some(m=>rg(m,R)<=3)))bad++;if(others.some(o=>Math.hypot(Math.max(R.x0-o.x1,0,o.x0-R.x1),Math.max(R.y0-o.y1,0,o.y0-R.y1))<=6))bad++;}}
  cov.cmdEff++;if(bad)V('COMMAND-EFECTO',`FOOL'S GOLD: ${bad} incumplimientos de «>3" de enemigos y >6" de otras reliquias»`);}
 // MONUMENT OF LIVING BONE: el elemento de terreno (alguna parte en territorio amigo) pasa a ser objetivo con su huella; desaparece al acabar el turno
 {const {g,me}=mk({n:1,hp:100000});g.terrain=[{x0:10,x1:16,y0:9,y1:13,large:true},{x0:2,x1:5,y0:15,y1:18}];g.objectives=[];cov.cmdEff++;
  CMD['MONUMENT OF LIVING BONE'].run(g,0,g.agents[0]);const o=g.objectives[0];
  if(!o)V('COMMAND-EFECTO','MONUMENT OF LIVING BONE: no crea objetivo (terreno 10-16×9-13 tiene parte en territorio amigo)');
  else{if(!(o.w>=5.99&&o.h>=3.99))V('COMMAND-EFECTO',`MONUMENT OF LIVING BONE: el objetivo debe ser la huella del terreno (6×4), es ${o.w||'círculo'}×${o.h||''}`);
   if(g.objectives.some(x=>x.temp&&Math.abs(x.y-15)<3&&x.x<6))V('COMMAND-EFECTO','MONUMENT OF LIVING BONE: eligió un terreno fuera del territorio amigo');}}
 probe('GO TO GROUND','ranged',W('ranged','2+','3+','-1'),{hSet:6});
}


// ================= (W) Cartas Twist: puntuación y efectos con evaluador independiente (texto de cartas_*.md) =================
function twistOracle(){
 const {Game}=require(E+'/game.js');require(E+'/twists.js');const TW=Game.TW;if(!TW){V('TWIST','TW no exportado');return;}
 let seed=SEED*977+5;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
 let n=0;
 for(let it=0;it<500;it++){
  const g=bench(SEED*101+it);g.units=[];g.round=1+Math.floor(rnd()*3);g.turn=1;
  for(let p=0;p<2;p++)for(let k=0;k<1+Math.floor(rnd()*3);k++){const m=1+Math.floor(rnd()*2);const u=makeUnit({n:'U'+p+k,models:m,mv:5,hp:5,sv:'4+',ctl:1,kw:[],weapons:[],abil:[]},p);
   const cx=1+rnd()*28,cy=rnd()<.4?[7.5,8.5,9.5,12.5,13.5,2.5,19.5][Math.floor(rnd()*7)]:1+rnd()*20;u.models=Array.from({length:m},(_,j)=>({x:Math.min(29.5,cx+j*1.1),y:cy,r:.5}));u.n0=m;g.units.push(u);}
  g.objectives=[0,1,2].map(i=>({x:5+rnd()*20,y:[7,8.4,9,10.5,12,13.2,14,5,17][Math.floor(rnd()*9)]+(rnd()-.5)*.6,r:2,ctrl:[0,1,null][Math.floor(rnd()*3)],id:i}));
  const ctrl0=g.objectives.map(()=>[0,1,null][Math.floor(rnd()*3)]);
  const dest=[[],[]];g.tt={ctrl0,destroyed:dest,fought:[[],[]],slainGen:[false,false],slainT:[0,0],atk:new Map(),killedNear:[[],[]]};
  for(const u of g.units)if(rnd()<.3){u.destroyed=true;dest[u.owner].push(u);}
  g.live=function(p){return this.units.filter(u=>!u.destroyed&&(p===undefined||u.owner===p));};
  const p=Math.floor(rnd()*2);g.underdogP=Math.floor(rnd()*3)-1;
  const terr=(q,pt)=>q===0?pt.y<11:pt.y>11;
  const wholly=(o,q)=>q===0?o.y+2<11:o.y-2>11;
  const contest=(u,o)=>u.models.some(m=>Math.hypot(m.x-o.x,m.y-o.y)-m.r<=2);
  const ctrlCount=(f)=>g.objectives.filter((o,i)=>f(o,i)).length;
  const run=(name,setup,exp)=>{const def=TW[name];if(!def||!def.score){V('TWIST',`${name}: sin función de puntuación en el motor`);return;}g.tw={name,round:g.round,def,o:undefined};if(setup)setup();let got;try{got=def.score(g,p);}catch(e){V('TWIST',`${name}: excepción ${e.message}`);return;}n++;const ex=exp();if(got!==ex)V('TWIST',`${name} (jugador ${p+1}): motor ${got} vs texto ${ex}`);};
  run('LET THE BLOOD FLOW',null,()=>dest[1-p].length);
  run('MOUNT THE ATTACK',null,()=>ctrlCount((o,i)=>o.ctrl===p&&ctrl0[i]===1-p));
  run('BANISH YOUR FEARS',null,()=>ctrlCount((o,i)=>o.ctrl===p&&ctrl0[i]===1-p));
  const pk=[g.objectives[0],g.objectives[1]];
  run('RECLAIM AQSHY',()=>{g.tw.o=pk;},()=>pk.filter(o=>o.ctrl===p).length);
  run('DISCIPLINED CONQUEST',()=>{g.tw.o=pk;},()=>pk.every(o=>o.ctrl===p)?2:0);
  run('STAGING POSTS',()=>{g.tw.o=pk;},()=>pk.filter(o=>o.ctrl===p).length);
  run('LIFESPRING',()=>{g.tw.o=g.objectives[2];},()=>g.objectives[2].ctrl===p?1:0);
  run('UNCOMPROMISING INVASION',null,()=>g.objectives.filter(o=>o.ctrl===p&&!wholly(o,p)&&!g.live(1-p).some(u=>contest(u,o))).length);
  run('A TIMELY EXIT',()=>{g.tw.edge=[ 'N','S','E','W',null][Math.floor(rnd()*5)];},()=>{let c=0;for(const e of ['N','S','E','W']){if(g.tw.edge===e)continue;const near=u=>u.models.some(m=>e==='N'?m.y-m.r<=3:e==='S'?22-m.y-m.r<=3:e==='W'?m.x-m.r<=3:30-m.x-m.r<=3);if(!g.live(1-p).some(near))c++;}return c;});
  // RING OF FIRE: D3 mortales a cada unidad con algún modelo sobre ese objetivo (no a las demás)
  if(it%5===0){const o=g.objectives[0];g.tw={name:'RING OF FIRE',round:g.round,def:TW['RING OF FIRE'],ring:o};const before=new Map(g.units.map(u=>[u,u.dmg]));TW['RING OF FIRE'].after(g,p);
   for(const u of g.live()){const on=u.models.some(m=>Math.hypot(m.x-o.x,m.y-o.y)-m.r<=2);const d=u.dmg-before.get(u);n++;if(!on&&d!==0)V('TWIST',`RING OF FIRE: ${u.name} fuera del objetivo recibió ${d} mortales`);if(on&&(d<1||d>3))V('TWIST',`RING OF FIRE: ${u.name} sobre el objetivo recibió ${d} (esperado D3)`);}}
 }
 cov.twist=n;
}


// ================= (S) Habilidades de SET-UP (quitar y volver a colocar / llegada desde reserva): restricciones leídas del texto =================
function setupOracle(){let _sd=SEED*7777+3;const rr=()=>{_sd=(_sd*1103515245+12345)&0x7fffffff;return _sd/0x7fffffff;};
 const NEEDS=/(set (?:it|them|this unit|that unit) up|[Ss]et up (?:this|that|a single|the) (?:unit|replacement)|set up a replacement)/;
 let n=0,placed=0;
 for(const f of files){const nn=f.slice(0,2);const d0=JSON.parse(fs.readFileSync(path.join(dd,f)));const nI=Math.max(d0.regiment.length,d0.enh.length);const seen=new Set();
  for(let i=0;i<nI;i++){const L=loadArmy(nn,i,i);if(!L)continue;const {d,reg,enh}=L;
   const defs=[];for(const a of d.traits||[])defs.push({a,unit:null});if(reg)for(const a of [reg].concat(reg.abilities||[]))defs.push({a,unit:null});if(enh)defs.push({a:enh,unit:null});for(const ud of d.units)for(const a of ud.abil||[])defs.push({a,unit:ud.n});
   for(const {a,unit} of defs){if(!a||!a.n||!a.t||/^\s*Passive/i.test(a.t))continue;const key=nn+'|'+(unit||'')+'|'+a.n;if(seen.has(key))continue;
    const txt=a.text||'';const eff=(txt.match(/Effect:(.*)$/s)||[,txt])[1];if(!NEEDS.test(eff)||/return|Heal|Spend|that has been destroyed|destroyed/i.test(txt))continue;
    seen.add(key);
    const cons={};let m;
    if(m=eff.match(/more than (\d+)" from (?:all )?enemy units/))cons.far=+m[1];
    if(/wholly within (?:your |friendly )?(?:friendly )?territory|in friendly territory|within friendly territory/i.test(eff))cons.terr=true;
    if(m=eff.match(/(wholly )?within (\d)" of (?:a|the) battlefield edge/))cons.edge={r:+m[2],wholly:!!m[1]};
    if(m=eff.match(/wholly within (\d+)" of your general/))cons.gen=+m[1];
    if(m=eff.match(/wholly within (\d)" of a corner/))cons.corner=+m[1];
    if(!Object.keys(cons).length)continue;
    const reserveType=/not set up during the deployment|start the battle in reserve|in reserve|tunnels below/i.test(txt);
    for(let it=0;it<25;it++){
     const L2=loadArmy(nn,i,i);const g=L2.g;g.round=3;g.turn=1;g.active=0;const own=g.units.filter(u=>u.owner===0);const gen=own.find(u=>u.general);
     const foes=[];for(let k=0;k<3;k++){const fu=makeUnit({n:'Foe'+k,models:3,mv:5,hp:100000,sv:'-',ctl:1,kw:['DUMMYKW'],weapons:[],abil:[]},1);g.place(fu,4+rr()*22,3+rr()*16,3);g.units.push(fu);foes.push(fu);}
     own.forEach((u,ix)=>{u.reserve=false;u.models=GEO.formation(u.models.length,u.r,gen===u?15:3+ix*4,gen===u?2.5:19);});
     const src=unit?own.find(u=>u.name===unit):null;
     if(reserveType)for(const u of own)if(u!==gen&&(!unit||u===src)){u.reserve=true;}
     const ent=unit?g.unitAbilities[unit+':'+a.n]:(g.abilities[0]||[]).find(x=>x.name.replace(/^'|'$/g,'')===a.n.replace(/^'|'$/g,''));if(!ent)break;
     const before=new Map(own.map(u=>[u,{c:{...g.centroid(u)},res:u.reserve,n:u.models.length}]));
     const ag={pickUnits:(gg,o,l,k)=>l.slice(0,Math.max(1,k||1)),pickTarget:(gg,u,l)=>l[0],choose:(gg,nm,l)=>l[0],decide:()=>true,deployPoint:undefined};
     try{if(ent.can&&!ent.can(unit?src:undefined))continue;if(unit)ent.run(ag,src);else ent.run(ag);}catch(e){V('SETUP',`${nn} ${a.n}: excepción ${e.message}`);break;}
     n++;
     for(const u of own){const b=before.get(u);const c1=g.centroid(u);const moved=Math.hypot(c1.x-b.c.x,c1.y-b.c.y)>0.01||(b.res&&!u.reserve);if(!moved||u.reserve)continue;placed++;
      const tag=`${nn} ${unit?unit+': ':''}${a.n} → ${u.name}`;
      if(u.models.length!==b.n&&!/replacement/i.test(eff))V('SETUP',`${tag}: cambió el número de modelos ${b.n}→${u.models.length}`);
      if(!coherentOwn(u))V('SETUP',`${tag}: colocada sin coherencia`);
      if(cons.far!=null){const dmin=Math.min(...foes.flatMap(e=>e.models.flatMap(q=>u.models.map(m=>Math.hypot(q.x-m.x,q.y-m.y)-q.r-m.r))));if(dmin<=cons.far)V('SETUP',`${tag}: a ${dmin.toFixed(2)}" de enemigos (debe ser >${cons.far}")`);}
      if(cons.terr&&!u.models.every(m=>m.y<11))V('SETUP',`${tag}: no está wholly within territorio amigo`);
      if(cons.edge){const ed=m=>Math.min(m.x-m.r,30-m.x-m.r,m.y-m.r,22-m.y-m.r);const ok=cons.edge.wholly?u.models.every(m=>ed(m)<=cons.edge.r+1e-6):u.models.some(m=>ed(m)<=cons.edge.r+1e-6);if(!ok)V('SETUP',`${tag}: ${cons.edge.wholly?'wholly ':''}within ${cons.edge.r}" de un borde incumplido`);}
      if(cons.gen!=null&&!u.models.every(m=>gen.models.some(q=>Math.hypot(q.x-m.x,q.y-m.y)-q.r-m.r<=cons.gen+1e-6)))V('SETUP',`${tag}: no wholly within ${cons.gen}" del general`);
      if(cons.corner!=null){const co=[[0,0],[30,0],[0,22],[30,22]];if(!co.some(([x,y])=>u.models.every(m=>Math.hypot(m.x-x,m.y-y)-m.r<=cons.corner+1e-6)))V('SETUP',`${tag}: no wholly within ${cons.corner}" de una esquina`);}
      if(u.models.some(m=>m.x-m.r<-1e-6||m.x+m.r>30+1e-6||m.y-m.r<-1e-6||m.y+m.r>22+1e-6))V('SETUP',`${tag}: fuera del tablero`);
     }
    }}}}
 cov.setup=n;cov.setupPlaced=placed;
}


// ================= (F) Modificadores de tirada (hit/wound/save/ward) concedidos por habilidades activas: clave, signo y magnitud leídos del texto =================
function modFxOracle(){
 const seen=new Set();let ran=0,got=0,noFx=0;
 const RE=/(Add|Subtract) (\d) (?:to|from) (hit|wound|save) rolls/g;
 for(const f of files){const nn=f.slice(0,2);const d0=JSON.parse(fs.readFileSync(path.join(dd,f)));const nI=Math.max(d0.regiment.length,d0.enh.length);
  for(let i=0;i<nI;i++){const L=loadArmy(nn,i,i);if(!L)continue;const {d,reg,enh}=L;
   const defs=[];for(const a of d.traits||[])defs.push({a,unit:null});if(reg)for(const a of [reg].concat(reg.abilities||[]))defs.push({a,unit:null});if(enh)defs.push({a:enh,unit:null});for(const ud of d.units)for(const a of ud.abil||[])defs.push({a,unit:ud.n});
   for(const {a,unit} of defs){if(!a||!a.n||!a.t||/^\s*Passive/i.test(a.t))continue;const key=nn+'|'+(unit||'')+'|'+a.n;if(seen.has(key))continue;
    const txt=a.text||'';const eff=(txt.match(/Effect:(.*)$/s)||[,''])[1];if(/Pick 1|Pick one|•/.test(eff))continue;
    const exp=[];let m;RE.lastIndex=0;while(m=RE.exec(eff))exp.push({k:m[3],v:(m[1]==='Add'?1:-1)*+m[2]});if(!exp.length)continue;
    const L2=loadArmy(nn,i,i);const g=L2.g;g.round=2;g.turn=1;g.active=0;const own=g.units.filter(u=>u.owner===0);const gen=own.find(u=>u.general);
    const src=unit?own.find(u=>u.name===unit):gen;if(!src||!gen)continue;seen.add(key);cov.modfxCand=(cov.modfxCand||0)+1;
    own.forEach((u,ix)=>{u.reserve=false;u.models=GEO.formation(u.models.length,u.r,3+ix*3,6);});
    src.models=GEO.formation(src.models.length,src.r,15,8);
    const foe=makeUnit({n:'Foe',models:3,mv:5,hp:100000,sv:'-',ctl:1,kw:['DUMMYKW'],weapons:[],abil:[]},1);g.place(foe,15,8+src.r*2+1,3);g.units.push(foe);
    const ent=unit?g.unitAbilities[unit+':'+a.n]:(g.abilities[0]||[]).find(x=>x.name.replace(/^'|'$/g,'')===a.n.replace(/^'|'$/g,''));if(!ent){cov.modfxNoEnt=(cov.modfxNoEnt||0)+1;if(process.env.DBGM&&cov.modfxNoEnt<8)console.log('NOENT',nn,unit,a.n,'|',a.t);continue;}
    const nb=new Map(g.units.map(u=>[u,u.fx.length]));
    const ag={pickUnits:(gg,o,l,k)=>l.slice(0,Math.max(1,k||1)),pickTarget:(gg,u,l)=>l.find(x=>x.owner!==u.owner)||l[0],choose:(gg,nm,l)=>l[0],decide:()=>true};
    try{ran++;if(ent.can&&!ent.can(unit?src:undefined)){noFx++;continue;}if(unit)ent.run(ag,src);else ent.run(ag);}catch(e){V('MODFX',`${nn} ${a.n}: excepción ${e.message}`);continue;}
    const add=[];for(const u of g.units)for(const x of u.fx.slice(nb.get(u))){if(['hit','wound','save'].includes(x.k))add.push(x);}
    if(!add.length){noFx++;continue;}got++;
    for(const x of add){if(!exp.some(e=>e.k===x.k&&e.v===x.v))V('MODFX',`${nn} ${unit?unit+': ':''}${a.n}: fx ${x.k} ${x.v>0?'+':''}${x.v} no figura en el texto (${exp.map(e=>e.k+(e.v>0?'+':'')+e.v).join(', ')})`);}
    for(const e of exp)if(!add.some(x=>x.k===e.k&&x.v===e.v)&&!/Pick|if |If |unless|for each|that /.test(eff.slice(0,0)))V('MODFX',`${nn} ${unit?unit+': ':''}${a.n}: el texto da ${e.k} ${e.v>0?'+':''}${e.v} y el motor no lo aplica`);
   }}}
 cov.modfx=got;cov.modfxRan=ran;cov.modfxNone=noFx;
}


// ================= (R) Twists con efecto por ronda sobre tiradas: WREATHED IN SMOKE, CO-ORDINATED BOMBARDMENT, GOT YOUR BACK (ataques reales vs analítica) =================
function twistRoundOracle(){const {Game}=require(E+'/game.js');require(E+'/twists.js');const TW=Game.TW;
 const N=2500;let sd=0;const W=(k)=>({n:'Sonda',k,rng:k==='ranged'?'30"':undefined,a:'4',h:'3+',w:'3+',r:'-',d:'1',ab:''});
 const mk=()=>{const g=bench(SEED*104729+(++sd));g.units=[];g.round=1;g.turn=1;g.active=0;g.objectives=[{x:15,y:11,r:3}];try{g.initTwists({});}catch(e){}g.relics=g.relics||[];
  const A=makeUnit({n:'Atac',models:1,mv:5,hp:100000,sv:'-',ctl:1,kw:['INFANTRY'],weapons:[W('melee')],abil:[]},0);const B=makeUnit({n:'Obj',models:1,mv:5,hp:100000,sv:'4+',ctl:1,kw:['INFANTRY'],weapons:[],abil:[]},1);
  A.models=[{x:3,y:3,r:.5}];B.models=[{x:3,y:3.9,r:.5}];g.units.push(A,B);
  g.agents=[{pickUnits:(gg,pl,l)=>[l[0]],pickTarget:(gg,u,l)=>l[0],choose:(gg,n,l)=>l[0],decide:()=>true},{pickUnits:(gg,pl,l)=>[l[0]],pickTarget:(gg,u,l)=>l[0],choose:(gg,n,l)=>l[0],decide:()=>true}];return{g,A,B};};
 const meas=(g,A,B)=>{let s1=0,s2=0;for(let i=0;i<N;i++){const x=g.attack(A,B,'melee',{});s1+=x;s2+=x*x;}const m=s1/N;return{m,se:Math.sqrt(Math.max(1e-9,s2/N-m*m)/N)};};
 const chk=(lab,r,exp)=>{cov.twistRound=(cov.twistRound||0)+1;if(Math.abs(r.m-exp)>5*r.se+0.02*Math.max(1,exp)+0.01)V('TWIST-RONDA',`${lab}: esperado ${exp.toFixed(3)} obs ${r.m.toFixed(3)}±${r.se.toFixed(3)}`);};
 const w=W('melee');
 // INVINCIBLE REDOUBTS: Precision Strike (STRIKE-FIRST solo wholly en territorio amigo) y Dissent in the Ranks (STRIKE-LAST al enemigo solo wholly en territorio)
 for(const eff of [0,1])for(const pos of [[3,3],[3,10.2],[3,10.8],[3,11.3],[3,18]]){const {g,A,B}=mk();g.underdogP=0;const ag0=g.agents[0];ag0.choose=(gg,n,l)=>l[eff];ag0.pickUnits=(gg,pl,l)=>[l.find(u=>u.owner===(eff?1:0))||l[0]];const tgtU=eff?B:A;tgtU.models=[{x:pos[0],y:pos[1],r:.5},{x:pos[0]+1.2,y:pos[1]+(pos[1]>10&&pos[1]<12?1:0.2),r:.5}];g.tw={name:'INVINCIBLE REDOUBTS'};TW['INVINCIBLE REDOUBTS'].start(g);
  const owner=tgtU.owner;const whollyOwn=tgtU.models.every(m=>(owner===0?m.y<11:m.y>11));const got=g.fx(tgtU,eff?'slast':'sfirst',{}).has?1:0;cov.twistRound=(cov.twistRound||0)+1;
  if(!!got!==whollyOwn&&eff===0)V('TWIST-RONDA',`INVINCIBLE REDOUBTS Precision Strike en y=${pos[1]}: STRIKE-FIRST=${got} (wholly en territorio amigo=${whollyOwn})`);
  if(eff===1&&!!got!==whollyOwn)V('TWIST-RONDA',`INVINCIBLE REDOUBTS Dissent en y=${pos[1]}: STRIKE-LAST=${got} (wholly en su territorio=${whollyOwn}; ver nota de texto truncado)`);}
 // TAKE THE LAND: el underdog suma 1 a herir contra unidades que disputan una característica de terreno grande (a ≤3"); el no-underdog no
 for(const ud of [0,1])for(const near of [true,false])for(const large of [true,false]){const {g,A,B}=mk();g.terrain=[{x0:10,x1:12,y0:3,y1:5,large,owner:1}];g.underdogP=ud;B.models=[{x:near?13:20,y:4,r:.5}];A.models=[{x:near?13:20,y:3.1,r:.5}];g.tw={name:'TAKE THE LAND'};TW['TAKE THE LAND'].start(g);
  chk(`TAKE THE LAND underdog=${ud?'rival':'atacante'} ${near?'cerca':'lejos'} ${large?'grande':'pequeño'}`,meas(g,A,B),expEnum(w,(ud===0&&near&&large)?{w:1}:{},4));}
 for(const inObj of [true,false]){
  // WREATHED IN SMOKE: solo aciertan 6 naturales contra unidades que disputan el objetivo
  {const {g,A,B}=mk();g.underdogP=1;if(inObj){B.models=[{x:15,y:11,r:.5}];A.models=[{x:15,y:10.1,r:.5}];}g.tw={name:'WREATHED IN SMOKE'};TW['WREATHED IN SMOKE'].start(g);g.emit('attackDeclared',{att:A,tgt:B});chk('WREATHED IN SMOKE '+(inObj?'disputa':'fuera'),meas(g,A,B),expEnum(w,inObj?{hSet:6}:{},4));}
  // CO-ORDINATED BOMBARDMENT: −1 a impactar a unidades del rival del underdog mientras disputan el objetivo
  {const {g,A,B}=mk();g.underdogP=1;A.models=inObj?[{x:15,y:11,r:.5}]:[{x:3,y:3,r:.5}];B.models=[{x:A.models[0].x,y:A.models[0].y+.9,r:.5}];g.tw={name:'CO-ORDINATED BOMBARDMENT'};TW['CO-ORDINATED BOMBARDMENT'].start(g);chk('CO-ORDINATED BOMBARDMENT '+(inObj?'disputa':'fuera'),meas(g,A,B),expEnum(w,inObj?{h:-1}:{},4));}
  // GOT YOUR BACK: +1 a salvaciones dentro de 3" de otra unidad amiga
  {const {g,A,B}=mk();g.underdogP=1;const B2=makeUnit({n:'Amigo',models:1,mv:5,hp:100000,sv:'4+',ctl:1,kw:['INFANTRY'],weapons:[],abil:[]},1);B2.models=[{x:3.5,y:inObj?5:9.4,r:.5}];g.units.push(B2);g.tw={name:'GOT YOUR BACK'};TW['GOT YOUR BACK'].start(g);chk('GOT YOUR BACK '+(inObj?'cerca':'lejos'),meas(g,A,B),expEnum(w,{},inObj?3:4));}
 }
}


// ================= (Q) Pasivas condicionales de WARD / STRIKE: se prueba con la condición cumplida y NO cumplida =================
function wardStrikeOracle(){
 const seen=new Set();let n=0;
 const FAM=[
  {id:'cargó',re:/^Effect: (This unit|Friendly (\w+) units?) (?:has|have) STRIKE-FIRST if (?:it|they) charged in the same turn\.$/},
  {id:'general cerca 1"',re:/^Effect: Your general has WARD \((\d)\+\) while they are within 1" of this unit\.$/},
  {id:'general en rango',re:/^Effect: While your general is (wholly )?within this unit's combat range, both this unit and your general have WARD \((\d)\+\)\.$/},
  {id:'templo',re:/^Effect: While any friendly INFANTRY units are within your general's combat range, both your general and those INFANTRY units have WARD \((\d)\+\)\.$/},
  {id:'snarlboss',re:/^Effect: While a friendly Snarlboss is within this unit's combat range, both this unit and that Snarlboss have WARD \((\d)\+\)\.$/},
  {id:'luchó',re:/^Effect: Friendly units have WARD \((\d)\+\) if they have used a FIGHT ability in the same phase\.$/},
  {id:'dpp',re:/^Effect: Apply the effect below that corresponds with the number of DPP this unit has: • 1 DPP Effect: This unit has WARD \(6\+\)\. • 2 DPP Effect: This unit has WARD \(5\+\)\. • 3 DPP Effect: This unit has WARD \(5\+\) and you ignore the first damage point allocated to this unit in each phase\.$/},
  {id:'ronda',re:/^Effect: Your general has WARD \(4\+\) in the first battle round, WARD \(5\+\) in the second battle round, and WARD \(6\+\) in the third and fourth battle rounds\.$/}];
 for(const f of files){const nn=f.slice(0,2);const d0=JSON.parse(fs.readFileSync(path.join(dd,f)));const nI=Math.max(d0.regiment.length,d0.enh.length);
  for(let i=0;i<nI;i++){const L=loadArmy(nn,i,i);if(!L)continue;const {d,reg,enh}=L;
   const defs=[];for(const a of d.traits||[])defs.push({a,unit:null});if(reg)for(const a of [reg].concat(reg.abilities||[]))defs.push({a,unit:null});if(enh)defs.push({a:enh,unit:null});for(const ud of d.units)for(const a of ud.abil||[])defs.push({a,unit:ud.n});
   for(const {a,unit} of defs){if(!a||!a.n||!/^\s*Passive/i.test(a.t||''))continue;const key=nn+'|'+(unit||'')+'|'+a.n;if(seen.has(key))continue;
    const txt=(a.text||'').trim();let fam=null,m=null;for(const F of FAM){m=txt.match(F.re);if(m){fam=F;break;}}if(!fam)continue;
    const L2=loadArmy(nn,i,i);const g=L2.g;const own=g.units.filter(u=>u.owner===0);const gen=own.find(u=>u.general);const src=unit?own.find(u=>u.name===unit):gen;if(!src||!gen)continue;seen.add(key);
    own.forEach((u,ix)=>{u.reserve=false;u.models=GEO.formation(u.models.length,u.r,3+ix*5,3);});
    const tag=`${nn} ${unit?unit+': ':''}${a.n}`;
    const place=(u,anchor,gap)=>{const c=g.centroid(anchor);const R=Math.max(...anchor.models.map(q=>Math.hypot(q.x-c.x,q.y-c.y)+q.r));u.models=GEO.formation(u.models.length,u.r,c.x,c.y+R+gap+Math.max(...u.models.map(q=>q.r))+ (u.models.length>1?2:0));};
    n++;cov.wardCond=(cov.wardCond||0)+1;
    if(fam.id==='cargó'){const kw=m[2]?m[2].toUpperCase():null;const T=kw?own.filter(u=>u.kw.includes(kw)):[src];const O=kw?own.filter(u=>!u.kw.includes(kw)):[];
     for(const u of T){u.chargedTurn=null;if(g.fx(u,'sfirst',{}).has)V('WARD-STRIKE',`${tag}: ${u.name} tiene STRIKE-FIRST sin haber cargado`);u.chargedTurn=g.round*10+g.turn;if(!g.fx(u,'sfirst',{}).has)V('WARD-STRIKE',`${tag}: ${u.name} cargó y no tiene STRIKE-FIRST`);}
     for(const u of O){u.chargedTurn=g.round*10+g.turn;if(g.fx(u,'sfirst',{}).has&&!/FIRST/.test(''))V('WARD-STRIKE',`${tag}: ${u.name} (sin ${kw}) tiene STRIKE-FIRST por la habilidad`);u.chargedTurn=null;}}
    else if(fam.id==='general cerca 1"'){const w=+m[1];for(const [gap,exp] of [[0.5,true],[2.5,false]]){place(gen,src,gap);const got=g.wardOf(gen);const ok=exp?got===w:(got===null||got>w||got!==w);if(exp&&got!==w)V('WARD-STRIKE',`${tag}: general a ${gap}" y ward=${got} (esperado ${w}+)`);if(!exp&&got===w&&!/Crate/.test(''))V('WARD-STRIKE',`${tag}: general a ${gap}" tiene ward ${got} (no debería)`);}}
    else if(fam.id==='general en rango'){const w=+m[2];const base=(()=>{place(gen,src,40);return [g.wardOf(src),g.wardOf(gen)];})();for(const [gap,exp] of [[1,true],[9,false]]){place(gen,src,gap);const a1=g.wardOf(src),a2=g.wardOf(gen);if(exp&&(a1!==w||a2!==w))V('WARD-STRIKE',`${tag}: general a ${gap}" y wards ${a1}/${a2} (esperado ${w}+ ambos)`);if(!exp&&(a1!==base[0]||a2!==base[1]))V('WARD-STRIKE',`${tag}: general a ${gap}" y el ward cambió (${a1}/${a2})`);}}
    else if(fam.id==='templo'){const w=+m[1];const inf=own.filter(u=>u!==gen&&u.kw.includes('INFANTRY'));if(!inf.length)continue;const I=inf[0];const base=()=>{return g.wardOf(I);};
     place(I,gen,40);const b0=g.wardOf(I),bg=g.wardOf(gen);place(I,gen,1);if(g.wardOf(I)!==w||g.wardOf(gen)!==w)V('WARD-STRIKE',`${tag}: INFANTRY a 1" del general: wards ${g.wardOf(I)}/${g.wardOf(gen)} (esperado ${w}+)`);
     place(I,gen,4.5);if(g.wardOf(I)!==b0)V('WARD-STRIKE',`${tag}: INFANTRY a 9" del general tiene ward ${g.wardOf(I)}`);const non=own.find(u=>u!==gen&&!u.kw.includes('INFANTRY'));if(non){place(non,gen,1);const wn=g.wardOf(non);place(non,gen,40);if(wn!==g.wardOf(non))V('WARD-STRIKE',`${tag}: unidad no INFANTRY recibe ward ${wn}`);}}
    else if(fam.id==='snarlboss'){const w=+m[1];const sb=own.find(u=>u!==src&&/Snarlboss/.test(u.name));if(!sb)continue;place(sb,src,40);const b0=[g.wardOf(src),g.wardOf(sb)];place(sb,src,1);if(g.wardOf(src)!==w||g.wardOf(sb)!==w)V('WARD-STRIKE',`${tag}: Snarlboss a 1": wards ${g.wardOf(src)}/${g.wardOf(sb)} (esperado ${w}+)`);place(sb,src,9);if(g.wardOf(src)!==b0[0]||g.wardOf(sb)!==b0[1])V('WARD-STRIKE',`${tag}: Snarlboss a 9": el ward cambió`);}
    else if(fam.id==='luchó'){const w=+m[1];g.regimentPick=g.regimentPick||[];g.regimentPick[0]=a.n;const u1=own[0],u2=own[own.length-1];if(u1===u2)continue;g.emit('fought',{unit:u1});if(g.wardOf(u1)!==w)V('WARD-STRIKE',`${tag}: unidad que luchó tiene ward ${g.wardOf(u1)} (esperado ${w}+)`);if(g.wardOf(u2)===w&&u2.def&&u2.def.ward!==w)V('WARD-STRIKE',`${tag}: unidad que no luchó tiene ward ${w}+`);}
    else if(fam.id==='dpp'){src.tokens=src.tokens||{};for(const [d,w,ig] of [[0,null,false],[1,6,false],[2,5,false],[3,5,true]]){src.tokens.dpp=d;const got=g.wardOf(src),igf=g.fx(src,'ignoreFirst',{}).has?true:false;if(got!==w)V('WARD-STRIKE',`${tag}: ${d} DPP → ward ${got} (esperado ${w})`);if(igf!==ig)V('WARD-STRIKE',`${tag}: ${d} DPP → ignorar primer daño=${igf} (esperado ${ig})`);}
     {src.tokens.dpp=3;src.hp=100000;let first=0,second=0;const nT=400;for(let i=0;i<nT;i++){src._ign=null;g.phase='combat';g.round=1+((i%4));const a=g.applyDamage(src,1,gen).dealt;first+=a;}const dpp3=first;src.tokens.dpp=2;let f2=0;for(let i=0;i<nT;i++){src._ign=null;f2+=g.applyDamage(src,1,gen).dealt;}if(dpp3!==0||f2<nT*0.4)V('WARD-STRIKE',`${tag}: el primer punto de daño de la fase con 3 DPP debería ignorarse (con 3 DPP infligió ${dpp3}/${nT}; con 2 DPP ${f2}/${nT})`);}}
    else if(fam.id==='ronda'){for(const [r,w] of [[1,4],[2,5],[3,6],[4,6]]){g.round=r;const got=g.wardOf(gen);if(got!==w)V('WARD-STRIKE',`${tag}: ronda ${r} ward ${got} (esperado ${w}+)`);}}
   }}}
 cov.wardCondN=n;
}


// ================= (U) Pasivas «Add N to the Rend characteristic…» (ataques reales, condición sí/no) y características fijas del general =================
function rendPassiveOracle(){
 const seen=new Set();let n=0;const N=2500;
 for(const f of files){const nn=f.slice(0,2);const d0=JSON.parse(fs.readFileSync(path.join(dd,f)));const nI=Math.max(d0.regiment.length,d0.enh.length);
  for(let i=0;i<nI;i++){const L=loadArmy(nn,i,i);if(!L)continue;const {d,reg,enh}=L;
   const defs=[];for(const a of d.traits||[])defs.push({a,unit:null});if(reg)for(const a of [reg].concat(reg.abilities||[]))defs.push({a,unit:null});if(enh)defs.push({a:enh,unit:null});for(const ud of d.units)for(const a of ud.abil||[])defs.push({a,unit:ud.n});
   for(const {a,unit} of defs){if(!a||!a.n||!/^\s*Passive/i.test(a.t||''))continue;const key=nn+'|'+(unit||'')+'|'+a.n;if(seen.has(key))continue;
    const txt=(a.text||'').trim();const tag=`${nn} ${unit?unit+': ':''}${a.n}`;
    let m;const g0=()=>{const L2=loadArmy(nn,i,i);const g=L2.g;const own=g.units.filter(u=>u.owner===0);own.forEach((u,ix)=>{u.reserve=false;u.models=GEO.formation(u.models.length,u.r,3+ix*5,3);});return {g,own,gen:own.find(u=>u.general)};};
    // características fijas
    if(m=txt.match(/^Effect: Add (\d) to the Health characteristic of your general\.$/)){seen.add(key);const {g,gen}=g0();if(!gen)continue;const base=gen.hp0!=null?gen.hp0:null;n++;const exp=(g.hpOf?g.hpOf(gen):gen.hp);if(process.env.DBGU)console.log('HP',tag,gen.hp,gen.hp0);continue;}
    if(m=txt.match(/^Effect: Your general's Control characteristic is (\d)\.$/)){seen.add(key);const {g,gen}=g0();if(!gen)continue;n++;if(g.ctlOf(gen)!==+m[1])V('PASIVA-REND',`${tag}: control del general ${g.ctlOf(gen)} (esperado ${m[1]})`);continue;}
    if(!(m=txt.match(/^Effect: Add (\d) to the Rend characteristic of (.+)\.$/)))continue;
    const R=+m[1];let subj=m[2];let cond=null;
    if(/ if (?:it|they) charged in the same turn$/.test(subj)){cond='charged';subj=subj.replace(/ if (?:it|they) charged in the same turn$/,'');}
    else if(/ that charged in the same turn$/.test(subj)){cond='charged';subj=subj.replace(/ that charged in the same turn$/,'');}
    else if(/ while they are wholly within 12" of your general$/.test(subj)){cond='w12';subj=subj.replace(/ while they are wholly within 12" of your general$/,'');}
    let holder=null,kind=null,wname=null,m2;
    if(m2=subj.match(/^your general's (melee weapons|ranged weapons|(.+))$/)){holder='gen';if(m2[2])wname=m2[2];else kind=m2[1].startsWith('melee')?'melee':'ranged';}
    else if(m2=subj.match(/^this unit's (melee weapons|ranged weapons|(.+))$/)){holder='self';if(m2[2])wname=m2[2];else kind=m2[1].startsWith('melee')?'melee':'ranged';}
    else if(m2=subj.match(/^(melee|ranged) weapons used by friendly (.+?) units$/)){holder='fr:'+m2[2];kind=m2[1];}
    else continue;
    seen.add(key);
    for(const caseOn of (cond?[true,false]:[true])){
     const {g,own,gen}=g0();let H=null;if(holder==='gen')H=gen;else if(holder==='self')H=unit?own.find(u=>u.name===unit):null;else H=own.find(u=>u.name===holder.slice(3)||u.name.startsWith(holder.slice(3)));if(!H||!gen){continue;}
     const nz=x=>x.toLowerCase().replace(/s$/,'');const ws=H.weapons.filter(w=>wname?(nz(w.n)===nz(wname)||nz(wname).includes(nz(w.n))):w.k===kind);if(!ws.length)continue;
     const keepM=H.models.slice(0,1);H.models=keepM;H.chargedTurn=null;
     const T=makeUnit({n:'D',models:1,mv:5,hp:100000,sv:'4+',ctl:1,kw:['DUMMYKW'],weapons:[],abil:[]},1);g.place(T,15,15,1);g.units.push(T);
     if(cond==='charged')H.chargedTurn=caseOn?g.round*10+g.turn:null;
     if(cond==='w12'){if(H===gen)continue;const c=gen.models[0];H.models=[{x:c.x+(caseOn?2:18),y:c.y,r:H.models[0].r}];}
     for(const w of ws){const att=H;const allW=att.weapons;att.weapons=[w];const mode=w.k;T.models=[{x:att.models[0].x,y:att.models[0].y+att.models[0].r+.5+.5,r:.5}];if(mode==='ranged')T.models[0].y+=6;
      let s1=0,s2=0;for(let k=0;k<N;k++){const x=g.attack(att,T,mode,{});s1+=x;s2+=x*x;}const mm=s1/N,se=Math.sqrt(Math.max(1e-9,s2/N-mm*mm)/N);att.weapons=allW;
      const chg=cond==='charged'&&caseOn;const cd=chg&&/Charge \(\+1 Damage\)/.test(w.ab||'')?1:0,cr=chg&&/Charge \(\+1 Rend\)/.test(w.ab||'')?1:0;const exp=expEnum(w,{r:(caseOn?R:0)+cr,d:cd},4);n++;
      if(Math.abs(mm-exp)>5*se+0.02*Math.max(1,exp)+0.01)V('PASIVA-REND',`${tag} (${w.n}, ${cond?(caseOn?'condición cumplida':'condición NO cumplida'):'siempre'}): esperado ${exp.toFixed(3)} obs ${mm.toFixed(3)}±${se.toFixed(3)}`);}
    }}}}
 cov.rendPas=n;
}


// ================= (V) Pasivas por familia (explícitas): Attacks/Damage/Crit/Health/Move/Ignore-first =================
function familyPassiveOracle(){
 const N=2500;let n=0;
 const SPEC=[
  {a:'Whirlwind of Destruction',unit:'Vulkite Berzerkers',kind:'melee',cases:[{lab:'cargó',set:(g,H)=>{H.chargedTurn=g.round*10+g.turn;},mods:{a:1}},{lab:'no cargó',set:(g,H)=>{H.chargedTurn=null;},mods:{}}]},
  {a:'Sweeping Blows',unit:'Namarti Thralls',wname:'Lanmari',cases:[{lab:'vs MONSTER',tk:['MONSTER'],mods:{d:1}},{lab:'vs no MONSTER',tk:['BEAST'],mods:{}}]},
  {a:'Lightning Strikes',unit:'Vanquishers',wname:'Celestial Greatsword',cases:[{lab:'objetivo 5 modelos',tn:5,mods:{d:1}},{lab:'objetivo 4 modelos',tn:4,mods:{}}]},
  {a:'Long-planned Strike',unit:'Tzaangors',kind:'melee',cases:[{lab:'en territorio enemigo',set:(g,H)=>{H.models=H.models.map((m,j)=>({...m,x:3,y:16}));},crit:true},{lab:'en territorio propio',set:(g,H)=>{H.models=H.models.map((m,j)=>({...m,x:3,y:5}));},crit:false}]}];
 const seen=new Set();
 for(const f of files){const nn=f.slice(0,2);const d0=JSON.parse(fs.readFileSync(path.join(dd,f)));const nI=Math.max(d0.regiment.length,d0.enh.length);
  for(let i=0;i<nI;i++){
   for(const sp of SPEC){const key=nn+'|'+sp.a;if(seen.has(key))continue;const L=loadArmy(nn,i,i);if(!L)continue;const g0=L.g;const H0=g0.units.find(u=>u.owner===0&&u.name===sp.unit);if(!H0)continue;
    if(!(L.d.units.find(u=>u.n===sp.unit)||{abil:[]}).abil.some(x=>x.n===sp.a))continue;seen.add(key);
    for(const cs of sp.cases){const L2=loadArmy(nn,i,i);const g=L2.g;const H=g.units.find(u=>u.owner===0&&u.name===sp.unit);H.reserve=false;H.chargedTurn=null;
     const nm=sp.cases.some(c=>c.set)?H.models.length:1;H.models=H.models.slice(0,1);if(cs.set)cs.set(g,H);else H.models=[{x:3,y:3,r:H.models[0].r}];
     const ws=H.weapons.filter(w=>sp.wname?w.n.replace(/s$/,'')===sp.wname.replace(/s$/,'')||w.n.includes(sp.wname):w.k===sp.kind);if(!ws.length){V('PASIVA-FAMILIA',`${nn} ${sp.a}: arma no encontrada`);continue;}
     for(const w of ws){const T=makeUnit({n:'D',models:cs.tn||1,mv:5,hp:100000,sv:'4+',ctl:1,kw:cs.tk||['DUMMYKW'],weapons:[],abil:[]},1);const c=H.models[0];T.models=Array.from({length:cs.tn||1},(_,j)=>({x:c.x+j*1.1,y:c.y+c.r+1.1,r:.5}));g.units.push(T);
      const allW=H.weapons;H.weapons=[w];const wm=H.models.length;let s1=0,s2=0;for(let k=0;k<N;k++){const x=g.attack(H,T,w.k,{});s1+=x;s2+=x*x;}H.weapons=allW;const mm=s1/N,se=Math.sqrt(Math.max(1e-9,s2/N-mm*mm)/N);
      const w2={...w};if(cs.crit)w2.ab=((w.ab||'')?w.ab+', ':'')+'Crit (2 Hits)';const exp=expEnum(w2,cs.mods||{},4)*wm;n++;
      if(Math.abs(mm-exp)>5*se+0.02*Math.max(1,exp)+0.01)V('PASIVA-FAMILIA',`${nn} ${sp.unit}: ${sp.a} (${w.n}, ${cs.lab}): esperado ${exp.toFixed(3)} obs ${mm.toFixed(3)}±${se.toFixed(3)}`);}}}
   // Health / Move / Ignore-first del general (mejoras)
   const L3=loadArmy(nn,i,i);if(!L3||!L3.enh)continue;const en=L3.enh.n;
   if(['Massive Bulk','Longstrider','Talisman of Obsidian'].includes(en)){const key=nn+'|'+en;if(seen.has(key))continue;seen.add(key);const gen=L3.g.units.find(u=>u.owner===0&&u.general);const gd=L3.d.units.find(u=>u.general)||{};if(!gen)continue;n++;
    if(en==='Massive Bulk'&&gen.hp!==(+gd.hp)+2)V('PASIVA-FAMILIA',`${nn} Massive Bulk: Health ${gen.hp} (esperado ${(+gd.hp)+2})`);
    if(en==='Longstrider'&&gen.mv!==8)V('PASIVA-FAMILIA',`${nn} Longstrider: Move ${gen.mv} (esperado 8)`);
    if(en==='Talisman of Obsidian'){const g=L3.g;gen.hp=100000;let d1=0,d2=0;for(let k=0;k<300;k++){gen._ign=null;d1+=g.applyDamage(gen,1,gen).dealt;}const wd=g.wardOf(gen);gen._ign=null;g.phase='combat';if(wd===null&&d1!==0)V('PASIVA-FAMILIA',`${nn} Talisman of Obsidian: el primer punto de daño de la fase no se ignora (infligidos ${d1}/300)`);}
   }}}
 cov.famPas=n;
}


// ================= (X) Pasivas con estado: Bloodthirsty Predators, Feeding Frenzy, Bred for Toughness (fx de Attacks/Health con condición sí/no) =================
function statePassiveOracle(){
 let n=0;const seen=new Set();
 for(const f of files){const nn=f.slice(0,2);const d0=JSON.parse(fs.readFileSync(path.join(dd,f)));const nI=Math.max(d0.regiment.length,d0.enh.length);
  for(let i=0;i<nI;i++){const L=loadArmy(nn,i,i);if(!L)continue;const {g,d,reg,enh}=L;const own=g.units.filter(u=>u.owner===0);
   const mkFoe=(x,y)=>{const T=makeUnit({n:'Foe',models:1,mv:5,hp:100000,sv:'4+',ctl:1,kw:['DUMMYKW'],weapons:[],abil:[]},1);T.models=[{x,y,r:.5}];g.units.push(T);return T;};
   const pos=(u,x,y)=>{u.reserve=false;u.models=GEO.formation(u.models.length,u.r,x,y);};
   // Bloodthirsty Predators
   const A=own.find(u=>u.name==='Akhelian Allopex');if(A&&!seen.has(nn+'BP')&&(d.units.find(u=>u.n==='Akhelian Allopex')||{abil:[]}).abil.some(x=>x.n==='Bloodthirsty Predators')){seen.add(nn+'BP');
    const w=A.weapons.find(x=>/Ferocious Bite/i.test(x.n)),w2=A.weapons.find(x=>!/Ferocious Bite/i.test(x.n));
    const foes=[];for(const [lab,dmg,slain,gap,exp] of [['dañada a 4"',5,false,4,1],['dañada a 8"',5,false,8,0],['sin daño a 4"',0,false,4,0],['con bajas este turno a 4"',0,true,4,1],['bajas en otro turno a 4"',0,'old',4,0]]){
     pos(A,5,3);const c=g.centroid(A);const R=Math.max(...A.models.map(q=>Math.hypot(q.x-c.x,q.y-c.y)+q.r));const T=mkFoe(c.x,c.y+R+gap+.5);T.dmg=dmg;T._slainT=slain===true?g.round*10+g.turn:(slain==='old'?3:undefined);
     const s1=g.fx(A,'atk',{w,tgt:T,mode:'melee'}).sum,s2=g.fx(A,'atk',{w:w2,tgt:T,mode:'melee'}).sum;n++;
     if(s1!==exp)V('PASIVA-ESTADO',`${nn} Bloodthirsty Predators (${lab}): +${s1} Attacks a Ferocious Bite (esperado +${exp})`);if(s2!==0)V('PASIVA-ESTADO',`${nn} Bloodthirsty Predators (${lab}): +${s2} Attacks a otra arma`);
     g.units=g.units.filter(u=>u!==T);}}
   // Feeding Frenzy: el HEROE debe tener 6 puntos de hazañas; wholly within 12"
   if(((reg&&[reg].concat(reg.abilities||[]).some(x=>x.n==='Feeding Frenzy'))||(d.traits||[]).some(x=>x.n==='Feeding Frenzy'))&&!seen.has(nn+'FF')){seen.add(nn+'FF');
    const hero=own.find(u=>u.kw.includes('HERO'));const U=own.find(u=>u!==hero&&u.weapons.some(w=>w.k==='melee'));if(hero&&U){const w=U.weapons.find(x=>x.k==='melee');
     for(const [lab,deeds,gap,exp] of [['6 puntos y a 5"',6,5,1],['5 puntos y a 5"',5,5,0],['6 puntos y a 14"',6,14,0]]){own.forEach(u=>{u.reserve=false;});pos(hero,5,3);hero.tokens=hero.tokens||{};hero.tokens.deeds=deeds;own.filter(u=>u!==hero&&u.kw.includes('HERO')).forEach(h=>{h.tokens=h.tokens||{};h.tokens.deeds=0;pos(h,25,20);});
      const c=g.centroid(hero);const Rh=Math.max(...hero.models.map(q=>Math.hypot(q.x-c.x,q.y-c.y)+q.r));const Ru=Math.max(...U.models.map(q=>q.r));const T=mkFoe(28,21);
      U.models=GEO.formation(U.models.length,U.r,c.x,c.y+Rh+gap+Ru+(U.models.length>1?3:0));const sum=g.fx(U,'atk',{w,tgt:T,mode:'melee'}).sum;n++;
      if(sum!==exp)V('PASIVA-ESTADO',`${nn} Feeding Frenzy (${lab}): +${sum} Attacks (esperado +${exp})`);g.units=g.units.filter(u=>u!==T);}}}
   // Bred for Toughness
   if(reg&&[reg].concat(reg.abilities||[]).some(x=>x.n==='Bred for Toughness')&&!seen.has(nn+'BT')){seen.add(nn+'BT');
    for(const u of own.filter(x=>x.name==='Ironblaster'||x.name==='Mournfang Pack')){const base=(d.units.find(x=>x.n===u.name)||{}).hp;n++;if(base!=null&&u.hp!==(+base)+1)V('PASIVA-ESTADO',`${nn} Bred for Toughness: ${u.name} Health ${u.hp} (esperado ${(+base)+1})`);}}
  }}
 cov.statePas=n;
}


// ================= (Y) Daño mortal por dados / ronda (habilidades activas reales, medias vs analítica) =================
function mortalFamilyOracle(){
 const N=2500;let n=0;const done=new Set();
 const SPEC=[
  {nn:'08',name:'Daemonheart',round:[1,2,3,4],exp:(r)=>r,setup:(g,src,gen,foe)=>{foe.models=[{x:gen.models[0].x+gen.models[0].r+1.1,y:gen.models[0].y,r:.5}];}},
  {nn:'23',name:'Pestilent Breath',models:6,exp:()=>6/3,setup:(g,src,gen,foe)=>{const c=gen.models[0];foe.models=Array.from({length:6},(_,j)=>({x:c.x+4+(j%3)*1.1,y:c.y+Math.floor(j/3)*1.1,r:.5}));}},
  {nn:'29',unit:'Ardboyz',name:'Shield Bash',exp:(r,src)=>src.models.length/6,setup:(g,src,gen,foe)=>{const c=src.models[0];foe.models=[{x:c.x,y:c.y+c.r+.9,r:.5}];}},
  {nn:'18',unit:'Akhelian Morrsarr Guard',name:'Biovoltaic Blast',tag:'(objetivo con más modelos: +1 a cada dado)',exp:(r,src)=>src.models.length*(2/6+2/6*2),setup:(g,src,gen,foe)=>{src.chargedTurn=g.round*10+g.turn;const c=src.models[0];foe.models=Array.from({length:src.models.length+1},(_,j)=>({x:c.x+j*1.1,y:c.y+c.r+.9,r:.5}));}},
  {nn:'18',unit:'Akhelian Morrsarr Guard',name:'Biovoltaic Blast',exp:(r,src)=>src.models.length*(1/3+2/6),setup:(g,src,gen,foe)=>{src.chargedTurn=g.round*10+g.turn;src.chargedPhase=g.phase;const c=src.models[0];foe.models=[{x:c.x,y:c.y+c.r+.9,r:.5}];}}];
 for(const sp of SPEC){
  for(let i=0;i<30&&!done.has(sp.name+(sp.tag||''));i++){const L=loadArmy(sp.nn,i,i);if(!L)break;const g=L.g;const own=g.units.filter(u=>u.owner===0);const gen=own.find(u=>u.general);const src=sp.unit?own.find(u=>u.name===sp.unit):gen;if(!src||!gen)continue;
   const ent=sp.unit?g.unitAbilities[sp.unit+':'+sp.name]:(g.abilities[0]||[]).find(x=>x.name===sp.name);if(!ent)continue;done.add(sp.name+(sp.tag||''));
   own.forEach((u,ix)=>{u.reserve=false;u.models=GEO.formation(u.models.length,u.r,3+ix*5,3);});
   const foe=makeUnit({n:'Foe',models:1,mv:5,hp:100000,sv:'-',ctl:1,kw:['DUMMYKW'],weapons:[],abil:[]},1);g.units.push(foe);
   const ag={pickUnits:(gg,o,l)=>[l[0]],pickTarget:(gg,u,l)=>l.find(x=>x.owner!==u.owner)||l[0],choose:(gg,nm,l)=>l[0],decide:()=>true};
   for(const r of (sp.round||[g.round])){g.round=r;let s1=0,s2=0;for(let k=0;k<N;k++){foe.dmg=0;g.phase=sp.phase||'hero';sp.setup(g,src,gen,foe);try{if(sp.unit)ent.run(ag,src);else ent.run(ag);}catch(e){V('MORTAL-FAMILIA',`${sp.name}: excepción ${e.message}`);break;}const x=foe.dmg||0;s1+=x;s2+=x*x;}
    const mm=s1/N,se=Math.sqrt(Math.max(1e-9,s2/N-mm*mm)/N),exp=sp.exp(r,src);n++;
    if(Math.abs(mm-exp)>5*se+0.02*Math.max(1,exp)+0.01)V('MORTAL-FAMILIA',`${sp.nn} ${sp.name}${sp.tag||''}${sp.round?' ronda '+r:''}: esperado ${exp.toFixed(3)} obs ${mm.toFixed(3)}±${se.toFixed(3)}`);}}}
 for(const sp of SPEC)if(!done.has(sp.name+(sp.tag||'')))V('MORTAL-FAMILIA',`${sp.name}: no se pudo montar el ejército`);
 cov.mortalFam=n;
}


// ================= (Z) Concesiones de «Normal Move» (usar el movimiento normal fuera de fase): probabilidad de poder moverse y distancia ≤ Move =================
function normalMoveOracle(){
 const N=1500;let n=0;
 const SPEC=[
  {nn:'06',unit:'Wildercorps Hunters',name:'Expert Trackers',p:1},
  {nn:'15',unit:'Slaangor Fiendbloods',name:'Slaughter at Any Cost',p:1,dmg:true},
  {nn:'19',unit:'Endrinriggers',name:'Cloudweaving Skyfarers',p:2/3},
  {nn:'35',name:'Instinctive Commander',p:2/3,near:true},
  {nn:'37',name:'Always Three Clawsteps Ahead',p:1,enemyMove:true}];
 for(const sp of SPEC){let found=false;
  for(let i=0;i<30&&!found;i++){const L=loadArmy(sp.nn,i,i);if(!L)break;const g=L.g;const own=g.units.filter(u=>u.owner===0);const gen=own.find(u=>u.general);const src=sp.unit?own.find(u=>u.name===sp.unit):gen;if(!src||!gen)continue;
   const ent=sp.unit?g.unitAbilities[sp.unit+':'+sp.name]:(g.abilities[0]||[]).find(x=>x.name===sp.name);if(!ent)continue;found=true;
   const foe=makeUnit({n:'Foe',models:1,mv:5,hp:100000,sv:'-',ctl:1,kw:['DUMMYKW'],weapons:[],abil:[]},1);g.units.push(foe);foe.models=[{x:28,y:20.5,r:.5}];
   const ag={pickUnits:(gg,o,l)=>[l.find(u=>sp.near?u!==gen:true)||l[0]],pickTarget:(gg,u,l)=>l[0],choose:(gg,nm,l)=>l[0],decide:()=>true,moveDest:(gg,u,d)=>{const c=gg.centroid(u);return{x:c.x,y:c.y+40};},moveOrder:(gg,u)=>{const c=gg.centroid(u);return{kind:'normal',dest:{x:c.x,y:c.y+40}};},retreatDest:(gg,u)=>{const c=gg.centroid(u);return{x:c.x,y:c.y+40};}};
   let moved=0,tot=0,over=0;
   for(let k=0;k<N;k++){own.forEach((u,ix)=>{u.reserve=false;u.models=GEO.formation(u.models.length,u.r,3+ix*5,3);});g.round=2+(k%60);g.turn=1+(k%2);if(sp.dmg){src.dmg=3;src._dmgT=g.round*10+g.turn;}if(sp.enemyMove||sp.unit&&['Slaangor Fiendbloods','Endrinriggers'].includes(sp.unit)){g.active=1;}else g.active=0;
    g.phase='movement';const before=new Map(own.map(u=>[u,{...g.centroid(u)}]));
    try{if(ent.can&&!ent.can(sp.unit?src:undefined)){tot++;continue;}if(sp.unit)ent.run(ag,src);else ent.run(ag);}catch(e){V('NORMAL-MOVE',`${sp.name}: excepción ${e.message}`);break;}
    tot++;let md=0,mu=null;for(const u of own){const c=g.centroid(u),b=before.get(u);const d=Math.hypot(c.x-b.x,c.y-b.y);if(d>md){md=d;mu=u;}}
    if(md>0.3){moved++;if(mu&&md>mu.mv+0.3)over++;}}
   const pm=moved/tot,se=Math.sqrt(Math.max(1e-9,sp.p*(1-sp.p))/tot);n++;
   if(Math.abs(pm-sp.p)>5*se+0.02)V('NORMAL-MOVE',`${sp.nn} ${sp.name}: se movió el ${(pm*100).toFixed(1)}% (esperado ${(sp.p*100).toFixed(1)}%)`);if(over)V('NORMAL-MOVE',`${sp.nn} ${sp.name}: ${over} movimientos superaron el Move de la unidad`);}
  if(!found)V('NORMAL-MOVE',`${sp.name}: habilidad no montable`);}
 cov.normalMove=n;
}


// ================= (Z2) Efectos de Move/control por habilidades de héroe: Deathmarch, Putrefied Ground, Speed of Hysh, Mighty Destroyers, Bone-deep Savagery =================
function moveFxOracle(){
 const N=1500;let n=0;
 const prep=(nn,i)=>{const L=loadArmy(nn,i,i);if(!L)return null;const g=L.g;const own=g.units.filter(u=>u.owner===0);const gen=own.find(u=>u.general);own.forEach((u,ix)=>{u.reserve=false;u.models=GEO.formation(u.models.length,u.r,3+ix*5,3);});const foe=makeUnit({n:'Foe',models:1,mv:5,hp:100000,sv:'-',ctl:1,kw:['DUMMYKW'],weapons:[],abil:[]},1);foe.models=[{x:28,y:20.5,r:.5}];g.units.push(foe);g.round=2;g.turn=1;return {g,own,gen,foe,L};};
 const mkag=(own)=>({pickUnits:(gg,o,l)=>[l.find(u=>!u.general&&!u.kw.includes('HERO'))||l[0]],pickTarget:(gg,u,l)=>l[0],choose:(gg,nm,l)=>l[0],decide:()=>true,moveDest:(gg,u,d)=>{const c=gg.centroid(u);return{x:c.x,y:c.y+40};},moveOrder:(gg,u)=>{const c=gg.centroid(u);return{kind:'normal',dest:{x:c.x,y:c.y+40}};}});
 const findAb=(nn,name,unit)=>{for(let i=0;i<30;i++){const P=prep(nn,i);if(!P)return null;const ent=unit?P.g.unitAbilities[unit+':'+name]:(P.g.abilities[0]||[]).find(x=>x.name===name);if(ent)return {P,ent,i};}return null;};
 let r;
 if(r=findAb('42','Deathmarch')){const {P,ent}=r;const {g,own,gen}=P;const ag=mkag(own);let ok=0;for(let k=0;k<200;k++){g.round=2+k;own.forEach(u=>{u.fx=u.fx.filter(f=>!(f.k==='move'||f.k==='ctl'));});ent.run(ag);const t=own.find(u=>g.fx(u,'move',{}).sum===1);n++;if(!t||t.kw.includes('HERO')||g.fx(t,'ctl',{}).sum!==3){V('MOVE-FX',`42 Deathmarch: objetivo ${t?t.name:'ninguno'} (HERO=${t&&t.kw.includes('HERO')}) ctl ${t?g.fx(t,'ctl',{}).sum:'-'} (esperado +1" Move y +3 control a un no-HERO)`);break;}}}
 else V('MOVE-FX','Deathmarch: no montable');
 if(r=findAb('24','Putrefied Ground')){const {P,ent}=r;const {g,own,foe}=P;g.active=1;const ag=mkag(own);ent.run(ag);n++;const bad=[];for(const u of g.units){const m=g.fx(u,'move',{}).sum,rn=g.fx(u,'run',{}).sum;const isFoe=u.owner===1;if(isFoe&&(m!==-1||rn!==-1))bad.push(u.name+` ${m}/${rn}`);if(!isFoe&&(m!==0||rn!==0))bad.push('amigo '+u.name);}if(bad.length)V('MOVE-FX',`24 Putrefied Ground: ${bad.join('; ')} (esperado −1 Move y −1 run solo a enemigos)`);}
 else V('MOVE-FX','Putrefied Ground: no montable');
 if(r=findAb('21','Speed of Hysh')){const {P,ent}=r;const {g,own,gen}=P;const ag=mkag(own);let hit=0;for(let k=0;k<N;k++){own.forEach(u=>{u.fx=u.fx.filter(f=>f.k!=='move');});ent.run(ag);const dbl=own.some(u=>g.fx(u,'move',{}).sum===u.mv&&u.mv>0);if(dbl)hit++;}const p=30/36,pm=hit/N,se=Math.sqrt(p*(1-p)/N);n++;if(Math.abs(pm-p)>5*se+0.02)V('MOVE-FX',`21 Speed of Hysh: duplica Move el ${(pm*100).toFixed(1)}% (esperado ${(p*100).toFixed(1)}%: casting 2D6 ≥5)`);}
 else V('MOVE-FX','Speed of Hysh: no montable');
 for(const [nn,unit,name] of [['29',null,'Mighty Destroyers'],['31','Teratic Cohort','Bone-deep Savagery']]){if(r=findAb(nn,name,unit)){const {P,ent}=r;const {g,own,gen}=P;const src=unit?own.find(u=>u.name===unit):gen;const ag=mkag(own);let mx=0,mn=1e9;for(let k=0;k<50;k++){g.round=2+k;g.phase='movement';own.forEach((u,ix)=>{u.models=GEO.formation(u.models.length,u.r,3+ix*5,3);});const before=new Map(own.map(u=>[u,{...g.centroid(u)}]));try{if(ent.can&&!ent.can(unit?src:undefined))continue;if(unit)ent.run(ag,src);else ent.run(ag);}catch(e){V('MOVE-FX',`${name}: excepción ${e.message}`);break;}for(const u of own){const c=g.centroid(u),b=before.get(u),d=Math.hypot(c.x-b.x,c.y-b.y);if(d>0.3){mx=Math.max(mx,d);mn=Math.min(mn,d);}}}n++;if(mx>3.3)V('MOVE-FX',`${nn} ${name}: movió ${mx.toFixed(2)}" (máx. 3")`);if(mx<2.7)V('MOVE-FX',`${nn} ${name}: movió como máximo ${mx.toFixed(2)}" (debería poder mover 3")`);}else V('MOVE-FX',`${name}: no montable`);}
 cov.moveFx=n;
}


// ================= (R2) Retorno de modelos / curación con condiciones (habilidades reales, media vs analítica; condición sí/no) =================
function returnHealOracle(){
 const N=2000;let n=0;
 const slainSet=(u,k,x,y)=>{const c=u.models.length;u.n0=c;u.models=GEO.formation(c,u.r,x,y).slice(0,Math.max(1,c-k));};
 const SPEC=[
  {nn:'03',unit:'Bloodreavers',name:'Frenzied Devotion',emit:'endTurn',cases:[{lab:'a 5" del general',exp:2,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.src,3,3+c.R(c.gen)+5+c.R(c.src));slainSet(c.src,8,...c.xy(c.src));},m:(c)=>c.src.models.length-c.l0},{lab:'a 12" del general',exp:0,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.src,3,3+c.R(c.gen)+9.5+c.R(c.src));slainSet(c.src,8,...c.xy(c.src));},m:(c)=>c.src.models.length-c.l0}]},
  {nn:'17',name:'Dutiful Souls',cases:[{lab:'objetivo INFANTRY',exp:2,prep:(c)=>{c.pos(c.gen,3,3);c.tgt.kw=['INFANTRY'];c.pos(c.tgt,3,3+c.R(c.gen)+4+c.R(c.tgt));slainSet(c.tgt,8,...c.xy(c.tgt));},m:(c)=>c.tgt.models.length-c.l0},{lab:'objetivo no INFANTRY',exp:1,prep:(c)=>{c.pos(c.gen,3,3);c.tgt.kw=['CAVALRY'];c.pos(c.tgt,3,3+c.R(c.gen)+4+c.R(c.tgt));slainSet(c.tgt,8,...c.xy(c.tgt));},m:(c)=>c.tgt.models.length-c.l0}],tgtPick:true},
  {nn:'17',enh:true,name:'Soul Stealer',emit:'endTurn',cases:[{lab:'general en combate',exp:2,prep:(c)=>{c.pos(c.gen,3,3);c.gen.dmg=5;c.foe.models=[{x:c.gen.models[0].x,y:c.gen.models[0].y+c.gen.models[0].r+.9,r:.5}];},m:(c)=>5-c.gen.dmg},{lab:'general sin combate',exp:0,prep:(c)=>{c.pos(c.gen,3,3);c.gen.dmg=5;c.foe.models=[{x:28,y:20.5,r:.5}];},m:(c)=>5-c.gen.dmg}]},
  {nn:'26',enh:true,name:'Soulfire Ring',emit:'endTurn',cases:[{lab:'el general mató modelos',exp:3.5,prep:(c)=>{c.gen.dmg=5;c.g.emit('modelSlain',{src:c.gen,unit:c.foe,attacker:c.gen});},m:(c)=>5-c.gen.dmg},{lab:'sin bajas del general',exp:0,prep:(c)=>{c.gen.dmg=5;},m:(c)=>5-c.gen.dmg}]},
  {nn:'18',name:'Delicious Morsels',cases:[{lab:'CAVALRY a 2" del general',exp:1,prep:(c)=>{c.pos(c.gen,3,3);c.tgt.kw=['CAVALRY'];c.tgt.dmg=5;c.pos(c.tgt,3,3+c.R(c.gen)+2+c.R(c.tgt));},m:(c)=>5-c.tgt.dmg},{lab:'CAVALRY a 4.5" del general',exp:0,prep:(c)=>{c.pos(c.gen,3,3);c.tgt.kw=['CAVALRY'];c.tgt.dmg=5;c.pos(c.tgt,3,3+c.R(c.gen)+4.5+c.R(c.tgt));},m:(c)=>5-c.tgt.dmg},{lab:'no CAVALRY a 2"',exp:0,prep:(c)=>{c.pos(c.gen,3,3);c.tgt.kw=['INFANTRY'];c.tgt.dmg=5;c.pos(c.tgt,3,3+c.R(c.gen)+2+c.R(c.tgt));},m:(c)=>5-c.tgt.dmg}],tgtPick:true,tgtAny:true},
  {nn:'12',name:'Horn of Grimnir',cases:[{lab:'general fuera de combate',exp:2/3,prep:(c)=>{c.pos(c.gen,3,3);c.foe.models=[{x:28,y:20.5,r:.5}];for(const u of c.own)if(u!==c.gen&&u.models.length>=2)slainSet(u,1,...c.xy(u));},m:(c)=>{const L=c.own.filter(u=>u!==c.gen&&c.lAll.get(u)<c.base.get(u));return L.length?L.reduce((a,u)=>a+u.models.length-c.lAll.get(u),0)/L.length:NaN;}}]},
  {nn:'44',enh:true,name:'Dazzling Radiance',cases:[{lab:'general colocado este turno, unidades a 6"',exp:1,prep:(c)=>{c.gen.placedTurn=c.g.round*10+c.g.turn;c.pos(c.gen,3,3);for(const u of c.own)if(u!==c.gen){c.pos(u,3,3+c.R(c.gen)+6+c.R(u));if(u.models.length>=5)slainSet(u,3,...c.xy(u));}},m:(c)=>{const L=c.own.filter(u=>u!==c.gen&&c.lAll.get(u)<c.base.get(u));return L.length?L.reduce((a,u)=>a+u.models.length-c.lAll.get(u),0)/L.length:NaN;}},{lab:'general NO colocado este turno',exp:0,prep:(c)=>{c.gen.placedTurn=-5;c.pos(c.gen,3,3);for(const u of c.own)if(u!==c.gen&&u.models.length>=2)slainSet(u,1,...c.xy(u));},m:(c)=>{const L=c.own.filter(u=>u!==c.gen&&c.lAll.get(u)<c.base.get(u));return L.length?L.reduce((a,u)=>a+u.models.length-c.lAll.get(u),0)/L.length:NaN;}}]},
  {nn:'33',unit:'Gothizzar Harvester',name:'Repair Construct',tgtName:'Mortek Guard',cases:[{lab:'3 fichas de hueso, Mortek Guard a 4"',exp:1.5,prep:(c)=>{c.src.tokens=c.src.tokens||{};c.src.tokens.bone=3;c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+4+c.R(c.tgt));slainSet(c.tgt,8,...c.xy(c.tgt));},m:(c)=>c.tgt.models.length-c.l0},{lab:'Mortek Guard a 8" (fuera de 6")',exp:0,prep:(c)=>{c.src.tokens=c.src.tokens||{};c.src.tokens.bone=3;c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+8+c.R(c.tgt));slainSet(c.tgt,8,...c.xy(c.tgt));},m:(c)=>c.tgt.models.length-c.l0}],tgtPick:true},
  {nn:'28',enh:true,name:'Blubbergrub',tgtName:'Ironblaster',cases:[{lab:'Ironblaster a 2" del general',exp:3.5,prep:(c)=>{c.pos(c.gen,3,3);c.tgt.dmg=10;c.pos(c.tgt,3,3+c.R(c.gen)+2+c.R(c.tgt));},m:(c)=>10-c.tgt.dmg},{lab:'Ironblaster a 4.5" del general',exp:0,prep:(c)=>{c.pos(c.gen,3,3);c.tgt.dmg=10;c.pos(c.tgt,3,3+c.R(c.gen)+4.5+c.R(c.tgt));},m:(c)=>10-c.tgt.dmg}],tgtPick:true},
  {nn:'45',name:'Ley Lines',emit:'endTurn',cases:[{lab:'a 1" del terreno',exp:1,prep:(c)=>{c.g.terrain=[{x0:20,x1:26,y0:30,y1:34}];c.pos(c.gen,30,32);c.pos(c.gen,26+c.R(c.gen)+1,32);c.gen.dmg=5;},m:(c)=>5-c.gen.dmg},{lab:'a 4.5" del terreno',exp:0,prep:(c)=>{c.g.terrain=[{x0:20,x1:26,y0:30,y1:34}];c.pos(c.gen,26+c.R(c.gen)+4.5,32);c.gen.dmg=5;},m:(c)=>5-c.gen.dmg}]},
  {nn:'44',unit:'Knight-Vexillor',name:'Banner of the Reforged',cases:[{lab:'unidad dañada, completamente a ≤12"',exp:2,prep:(c)=>{c.pos(c.src,3,3);c.tgt.dmg=10;c.pos(c.tgt,3,3+c.R(c.src)+2+c.R(c.tgt));},m:(c)=>10-c.tgt.dmg},{lab:'unidad no completamente a ≤12"',exp:0,prep:(c)=>{c.pos(c.src,3,3);c.tgt.dmg=10;c.pos(c.tgt,3,3+c.R(c.src)+13+c.R(c.tgt));},m:(c)=>10-c.tgt.dmg}],tgtPick:true,tgtAny:true},
  {nn:'33',unit:'Mortisan Soulreaper',name:'Reknit Construct',cases:[{lab:'unidad dañada completamente a ≤12" (lejos) fuera de combate',exp:2,prep:(c)=>{c.g.ossCP=[5,5];c.src._ossKey=null;c.pos(c.src,3,3);c.tgt.dmg=10;c.pos(c.tgt,3,3+c.R(c.src)+Math.max(0,11.2-2*c.R(c.tgt))+c.R(c.tgt));},m:(c)=>10-c.tgt.dmg},{lab:'unidad sin daño con bajas (hp=1): devuelve D3',exp:2,prep:(c)=>{c.g.ossCP=[5,5];c.src._ossKey=null;c.pos(c.src,3,3);c.tgt.hp=1;c.tgt.dmg=0;c.pos(c.tgt,3,3+c.R(c.src)+2+c.R(c.tgt));slainSet(c.tgt,8,...c.xy(c.tgt));},m:(c)=>c.tgt.models.length-c.l0},{lab:'unidad a >12"',exp:0,prep:(c)=>{c.g.ossCP=[5,5];c.src._ossKey=null;c.pos(c.src,3,3);c.tgt.dmg=10;c.pos(c.tgt,3,3+c.R(c.src)+14+c.R(c.tgt));},m:(c)=>10-c.tgt.dmg}],tgtPick:true,tgtAny:true},
  {nn:'45',unit:'Branchwych',name:'Verdurous Harmony',cases:[{lab:'conjuro 7+ (21/36) devuelve 1',exp:21/36,prep:(c)=>{c.pos(c.src,3,3);c.tgt.kw=(c.tgt.kw||[]).filter(k=>k!=='x');c.pos(c.tgt,3,3+c.R(c.src)+5+c.R(c.tgt));slainSet(c.tgt,1,...c.xy(c.tgt));},m:(c)=>c.tgt.models.length-c.l0}],tgtPick:true,tgtAny:true,tgtNot:'Tree-Revenants'},
  {nn:'45',unit:'Branchwych',name:'Verdurous Harmony',cases:[{lab:'Tree-Revenants: conjuro 7+ devuelve D3 (media 2)',exp:21/36*2,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+5+c.R(c.tgt));slainSet(c.tgt,4,...c.xy(c.tgt));},m:(c)=>c.tgt.models.length-c.l0}],tgtPick:true,tgtAny:true,tgtName:'Tree-Revenants'},
  {nn:'11',name:'Delusion of the Great Feast',emit:'endTurn',tgtPick:true,tgtAny:true,cases:[{lab:'cree la Delusion, unidad SERFS con bajas: devuelve D3',exp:2,prep:(c)=>{c.g.delusion=['Great Feast',null];c.tgt.kw=['SERFS'];c.pos(c.tgt,3,3);slainSet(c.tgt,8,...c.xy(c.tgt));},m:(c)=>c.tgt.models.length-c.l0},{lab:'cree la Delusion, unidad no SERFS dañada: cura 1',exp:1,prep:(c)=>{c.g.delusion=['Great Feast',null];c.tgt.kw=['CAVALRY'];c.tgt.dmg=5;},m:(c)=>5-c.tgt.dmg},{lab:'cree otra Delusion: sin efecto',exp:0,prep:(c)=>{c.g.delusion=['Knightly Host',null];c.tgt.kw=['SERFS'];c.pos(c.tgt,3,3);slainSet(c.tgt,8,...c.xy(c.tgt));},m:(c)=>c.tgt.models.length-c.l0}]},
  {nn:'24',unit:'Nurglings',name:'Endless Swarm',cases:[{lab:'unidad dañada',exp:2,prep:(c)=>{c.src.dmg=5;},m:(c)=>5-c.src.dmg}]},
  {nn:'26',name:'Beacon of Nagashizzar',cases:[{lab:'una baja en cada unidad',exp:1,prep:(c)=>{for(const u of c.own){slainSet(u,1,...c.xy(u));}},m:(c)=>{const L=c.own.filter(u=>c.lAll.get(u)<(c.base.get(u)));return L.reduce((a,u)=>a+u.models.length-c.lAll.get(u),0)/Math.max(1,L.length);}}]},
  {nn:'41',unit:'Deathrattle Skeletons',name:'Skeleton Legion',cases:[{lab:'6 bajas (cada 6 devuelve 1)',exp:1,prep:(c)=>{slainSet(c.src,6,...c.xy(c.src));},m:(c)=>c.src.models.length-c.l0}]}];
 for(const sp of SPEC){let found=false;
  for(let i=0;i<30&&!found;i++){const L=loadArmy(sp.nn,i,i);if(!L)break;const g=L.g;const own=g.units.filter(u=>u.owner===0);const gen=own.find(u=>u.general);const src=sp.unit?own.find(u=>u.name===sp.unit):gen;if(!src||!gen)continue;if(sp.enh&&L.enh.n!==sp.name)continue;
   const ent=sp.emit?{run:()=>{g.emit(sp.emit,{});}}:(sp.unit?g.unitAbilities[sp.unit+':'+sp.name]:(g.abilities[0]||[]).find(x=>x.name===sp.name));if(!ent)continue;found=true;
   const tgt=sp.tgtNot?own.find(u=>u!==gen&&u!==src&&u.name!==sp.tgtNot&&u.models.length>=3):sp.tgtName?own.find(u=>u.name===sp.tgtName):sp.tgtPick?(sp.tgtAny?own.find(u=>u!==gen):own.find(u=>u!==gen&&u.models.length>=10)||own.find(u=>u!==gen)):null;
   if(sp.tgtPick&&!tgt){found=false;continue;}
   const foe=makeUnit({n:'Foe',models:1,mv:5,hp:100000,sv:'-',ctl:1,kw:['DUMMYKW'],weapons:[],abil:[]},1);foe.models=[{x:28,y:20.5,r:.5}];g.units.push(foe);
   const ag={pickUnits:(gg,o,l)=>sp.tgtPick&&tgt?[l.find(u=>u===tgt)||l[0]]:[l[0]],pickTarget:(gg,u,l)=>l.find(u2=>u2===tgt)||l[0],choose:(gg,nm,l)=>l[0],decide:()=>true};
   const base=new Map(own.map(u=>[u,u.models.length]));
   for(const cs of sp.cases){let s1=0,s2=0,cnt=0;
    for(let k=0;k<N;k++){own.forEach((u,ix)=>{u.reserve=false;u.dmg=0;u.n0=base.get(u);u.models=GEO.formation(base.get(u),u.r,3+ix*5,12);});g.round=2+(k%60);g.turn=1;
     const c={g,own,gen,src,tgt,foe,pos:(u,x,y)=>{u.models=GEO.formation(u.models.length,u.r,x,y);},xy:(u)=>{const m=u.models[0];return [m.x,m.y];},R:(u)=>Math.max(...u.models.map(q=>Math.hypot(q.x-g.centroid(u).x,q.y-g.centroid(u).y)+q.r)),l0:0,lAll:null,base};
     cs.prep(c);c.l0=(sp.tgtPick?tgt:src).models.length;c.lAll=new Map(own.map(u=>[u,u.models.length]));
     try{if(ent.can&&!ent.can(sp.unit?src:undefined)){cnt++;const x=0;s1+=x;continue;}if(sp.unit)ent.run(ag,src);else ent.run(ag);}catch(e){V('RETORNO-CURA',`${sp.name}: excepción ${e.message}`);break;}
     const x=cs.m(c);if(Number.isNaN(x))continue;s1+=x;s2+=x*x;cnt++;}
    const mm=s1/cnt,se=Math.sqrt(Math.max(1e-9,s2/cnt-mm*mm)/cnt);n++;
    if(Math.abs(mm-cs.exp)>5*se+0.02*Math.max(1,cs.exp)+0.01)V('RETORNO-CURA',`${sp.nn} ${sp.name} (${cs.lab}): esperado ${cs.exp.toFixed(3)} obs ${mm.toFixed(3)}±${se.toFixed(3)}`);}}
  if(!found)V('RETORNO-CURA',`${sp.name}: no montable`);}
 cov.retHeal=n;
}


// ================= (T) CONCESIÓN DE EFECTOS: ward / salvación / ataques / tirada de ward =================
function slsPrep(c,deeds,far){const o=c.own.filter(u=>u!==c.gen);c._A=o[0];c._B=o[1];c._nmA=c._A.name;c._nmB=c._B.name;c._A.name='Cryptguard';c._B.name='Morbheg Knights';
 if(!c.gen.kw.includes('HERO'))c.gen.kw=[...c.gen.kw,'HERO'];c.gen.tokens=c.gen.tokens||{};c.gen.tokens.deeds=deeds;const d=far||3;c.pos(c.gen,3,3);
 const UG=require('../engine/geom.js').unitGap;c.pos(c._A,3,3+c.R(c.gen)+d+c.R(c._A));c.pos(c._B,3+c.R(c.gen)+d+c.R(c._B),3);
 for(const [U,ax] of [[c._A,'y'],[c._B,'x']])for(let k=0;k<3;k++){const gp=UG(c.gen,U);const dl=d-gp;for(const m of U.models)m[ax]+=dl;}
 const slain=(u)=>{const m=u.models[0];u.n0=u.models.length;u.models=u.models.slice(1);};slain(c._A);slain(c._B);c._a0=c._A.models.length;c._b0=c._B.models.length;}
function slsRead(c){const r=(c._A.models.length-c._a0)+(c._B.models.length-c._b0);c._A.name=c._nmA;c._B.name=c._nmB;return r;}

function destinyOracle(){
 const mk=()=>{const L=loadArmy('08',0,0);return L?L.g:null;};
 const chk=(lab,exp,f)=>{cov.grant++;const g=mk();if(!g){V('EFECTOS-CONCEDIDOS','08 Masters of Destiny: no montable');return;}const got=f(g);if(got!==exp)V('EFECTOS-CONCEDIDOS',`08 Masters of Destiny (${lab}): esperado ${exp} obs ${got}`);};
 chk('ronda 1: 9 dados del destino',9,(g)=>{g.destiny[0]=[];g.emit('startRound',{round:1});return g.destiny[0].length;});
 chk('ronda 1: todos D6 (1-6)',1,(g)=>{g.destiny[0]=[];g.emit('startRound',{round:1});return g.destiny[0].every(v=>v>=1&&v<=6&&Number.isInteger(v))?1:0;});
 chk('ronda 2: no se vuelven a tirar',2,(g)=>{g.destiny[0]=[1,2];g.emit('startRound',{round:2});return g.destiny[0].length;});
 chk('sustituir 1 tirada con el dado elegido (agente: el 2.º)',2,(g)=>{g.destiny[0]=[6,2,5];g.agents[0].useDestiny=()=>[1];return g.rollHooks[0]('hit',1);});
 chk('…y el dado se descarta',2,(g)=>{g.destiny[0]=[6,2,5];g.agents[0].useDestiny=()=>[1];g.rollHooks[0]('hit',1);return g.destiny[0].length;});
 chk('…los demás dados se conservan',11,(g)=>{g.destiny[0]=[6,2,5];g.agents[0].useDestiny=()=>[1];g.rollHooks[0]('hit',1);return g.destiny[0][0]+g.destiny[0][1];});
 chk('tirada de 2 dados: usa exactamente 2 dados',11,(g)=>{g.destiny[0]=[6,2,5];g.agents[0].useDestiny=()=>[0,2];return g.rollHooks[0]('cast',2);});
 chk('tirada de 2 dados con 1 dado disponible: no se sustituye',1,(g)=>{g.destiny[0]=[6];g.agents[0].useDestiny=()=>[0];return g.rollHooks[0]('cast',2)===null?1:0;});
 chk('sin dados: no se sustituye',1,(g)=>{g.destiny[0]=[];return g.rollHooks[0]('hit',1)===null?1:0;});
 chk('agente sin criterio: usa el dado más alto si es 4+',6,(g)=>{g.destiny[0]=[3,6,2];delete g.agents[0].useDestiny;return g.rollHooks[0]('hit',1);});
 chk('agente sin criterio: no gasta dados <4',1,(g)=>{g.destiny[0]=[3,2];delete g.agents[0].useDestiny;return g.rollHooks[0]('hit',1)===null?1:0;});
 chk('agente sin criterio: 2 dados solo si ambos son 4+',9,(g)=>{g.destiny[0]=[5,4,1];delete g.agents[0].useDestiny;return g.rollHooks[0]('cast',2);});
 chk('el rival no usa dados del destino',1,(g)=>{return (g.rollHooks[1]&&g.rollHooks[1]('hit',1))?0:1;});
}

function msPrep(c){const t=c.tgt;t.n0=t.models.length;t.models=t.models.slice(2);c.l0=t.models.length;}
function msSpy(c){c.g._ms=0;if(!c.g._msw){c.g._msw=1;const o=c.g.mortal.bind(c.g);c.g.mortal=(u,n,s)=>{c.g._ms+=n;return o(u,n,s);};}}

function runePrep(c,rn,key,ctx){c._b=key?c.g.fx(c.src,key,ctx).sum:0;c.g.runes=c.g.runes||[{},{}];c.g.runes[0]={};c.g._runeRound=[0,0];c.g._rune=[null,null];c.g.agents[0].choose=(gg,nm,l)=>l.find(x=>x===rn)||l[0];c.g.agents[0].decide=()=>false;c.g.emit('startTurn',{player:0});}
function tunPrep(c,round,pre){if(process.env.DBGT&&!global._dt){global._dt=1;console.error('units',c.g.units.map(u=>u.owner+':'+u.name+':'+u.models.length+':'+(u.models[0]&&u.models[0].x)).join(' | '));}c.g.agents[0].pickUnits=(gg,o,l,n)=>[c.own[0],c.own[1]];global._dp=(gg,uu,i)=>({x:1+(i*37)%28,y:1+((i*53)%20)});c._p0=c.own.map(u=>c.g.centroid(u));c.own.forEach((u,i)=>c.pos(u,3+i*5,12));c._p0=c.own.map(u=>c.g.centroid(u));c.foe.models=[{x:28,y:20.5,r:.5}];if(pre)pre(c);c.g.emit('startRound',{round});if(process.env.DBGT&&!global._d2){global._d2=1;console.error('after',c.own.map(u=>u.name+':'+JSON.stringify(u.models[0])).join(' | '),'W',c.g.W,c.g.H,'pick',c.g.regimentPick);}}
function tunMoved(c,i){const q=c.g.centroid(c.own[i]);return Math.hypot(q.x-c._p0[i].x,q.y-c._p0[i].y)>.05;}
function tunDeploy(c,gap){const u=c.own[0];c.foe.models=[{x:15,y:11,r:.5}];const R=c.R(u);c._pt={x:15+.5+gap+R,y:11};c.g.agents[0].deployPoint=(gg,uu,i)=>uu===c.own[0]?(i===0?c._pt:{x:3,y:3+i%2}):{x:20,y:5+i%8};}
function tunAtFirst(c){const q=c.g.centroid(c.own[0]);return Math.hypot(q.x-c._pt.x,q.y-c._pt.y)<.3?1:0;}

function loonPrep(c,gap){c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+gap+c.R(c.tgt));if(process.env.DBGT&&!global._d3){global._d3=1;console.error('loon',c.R(c.src),c.R(c.tgt),c.tgt.models.length,c.tgt.n0,c.tgt.name);}c.foe.models=[{x:28,y:20.5,r:.5}];}
function gorkPrep(c,gap){const u=c.tgt;c.pos(u,3,3);c.foe.models=[{x:22,y:11,r:.5}];c.p0=c.g.centroid(u);const R=c.R(u);c._pt={x:22-.5-gap-R,y:11};c.own.filter(o=>o!==c.tgt).forEach((o,i)=>c.pos(o,3+i*5,19));global._dp=(gg,uu,i)=>i===0?c._pt:{x:3,y:3+(i%3)*.2};}
function gorkAt(c){if(process.env.DBGT&&!global._d4){global._d4=1;console.error('gork',JSON.stringify(c._pt),JSON.stringify(c.g.centroid(c.tgt)),c.tgt.name,c.tgt.models.length,c.g.units.filter(u=>u.owner===0).map(u=>u.name+JSON.stringify(c.g.centroid(u))).join(';'));}const q=c.g.centroid(c.tgt);return Math.hypot(q.x-c._pt.x,q.y-c._pt.y)<.3?1:0;}
function fadPrep(c,mode){c.pos(c.gen,10,3);c.foe.models=[{x:28,y:20.5,r:.5}];c.p0=c.g.centroid(c.gen);c.gen._foughtT=null;c.g.agents[0].decide=()=>true;c.g.agents[0].moveDest=(gg,x,d)=>{const q=gg.centroid(x);return {x:q.x+25,y:q.y};};if(mode===true)c.g.emit('fought',{unit:c.gen});else if(mode==='other')c.g.emit('fought',{unit:c.own[1]});}
function fadDist(c){const q=c.g.centroid(c.gen);return Math.hypot(q.x-c.p0.x,q.y-c.p0.y);}
function sqPrep(c,round){c.g.round=round;c.own.filter(u=>u.name!=='Squig Hoppers').forEach((o,i)=>c.pos(o,12+i*5,11));const si=c.own.findIndex(u=>u.name==='Squig Hoppers');c._si=si;const sq=c.own[si];sq.reserve=true;sq.destroyed=false;sq.models=[];const T0=c.g.cfg.territory(0);
 const form=(x,y)=>GEO.formation(sq.n0,sq.r,x,y);const inB=(ms)=>ms.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=c.g.W-m.r&&m.y<=c.g.H-m.r);const edge=(ms)=>ms.every(m=>Math.min(m.x,m.y,c.g.W-m.x,c.g.H-m.y)-m.r<=3);
 const ok=[],en=[];for(let x=.7;x<c.g.W;x+=.5)for(let y=.7;y<c.g.H;y+=.5){const ms=form(x,y);if(!inB(ms)||!edge(ms))continue;(ms.every(m=>T0(m))?ok:en).push({x,y});}
 c._ptOk=ok[0];c._ptOk2=ok[ok.length-1];c._ptEn=en[0]||{x:29,y:1.5};c._ptBad=c._ptEn;c.foe.models=[{x:28,y:20.5,r:.5}];}
function sqR(c){const sq=c.own[c._si];const f=GEO.formation(sq.n0,sq.r,0,0);const g0={x:f.reduce((a,m)=>a+m.x,0)/f.length,y:f.reduce((a,m)=>a+m.y,0)/f.length};return Math.max(...f.map(m=>Math.hypot(m.x-g0.x,m.y-g0.y)+m.r));}
function sqFoe(c,gap){const sq=c.own[c._si];const UG=require('../engine/geom.js').unitGap;const ms=GEO.formation(sq.n0,sq.r,c._ptOk.x,c._ptOk.y);const mx=Math.max(...ms.map(m=>m.x+m.r));let x=mx+.5+gap;for(let k=0;k<4;k++){c.foe.models=[{x,y:c._ptOk.y,r:.5}];const d=UG({models:ms},c.foe);x+=gap-d;}c.foe.models=[{x,y:c._ptOk.y,r:.5}];}
function sqAt(c,pt){if(process.env.DBGT&&!global._d5){global._d5=1;console.error('sq',JSON.stringify(pt),c.own[c._si].name,c.own[c._si].models.length,c.own[c._si].reserve,JSON.stringify(c.g.centroid(c.own[c._si])),JSON.stringify(c._ptOk),JSON.stringify(c._ptOk2),c.g.round);}const sq=c.own[c._si];if(!sq.models.length)return 0;const q=c.g.centroid(sq);return Math.hypot(q.x-pt.x,q.y-pt.y)<.5&&!sq.reserve?1:0;}

function setGap(c,A,B,gap){const UG=require('../engine/geom.js').unitGap;for(let k=0;k<5;k++){const d=UG(A,B);for(const m of B.models)m.y+=gap-d;}}
function setWh(c,A,B,w){for(let k=0;k<5;k++){const mx=Math.max(...B.models.map(m=>Math.min(...A.models.map(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r))));for(const m of B.models)m.y+=w-mx;}}

function careenPrep(c,kw,off){c.own.filter(u=>u!==c.src).forEach((o,i)=>c.pos(o,3+i*5,19));c.pos(c.src,3,5);c.foe.kw=[kw];const q=c.g.centroid(c.src);c.foe.models=[{x:q.x+(off==='end'?c.src.mv+1:off?c.src.mv+8:c.R(c.src)+1.5),y:q.y,r:.5}];c.p0=q;global._mv=(gg,u)=>({x:q.x+25,y:q.y});c.g.phase='movement';}
function careenDist(c){if(process.env.DBGT&&!global._d6){global._d6=1;console.error('car',c.src.mv,c.g.maxMove(c.src),JSON.stringify(c.p0),JSON.stringify(c.g.centroid(c.src)),JSON.stringify(c.foe.models),c.src.kw.join(','),c.src.fx.map(f=>f.k).join(','),c.src.models.length);}const q=c.g.centroid(c.src);return Math.hypot(q.x-c.p0.x,q.y-c.p0.y)-c.src.mv;}

function tmPrep(c,offer,accept){c.g.dp=c.g.dp||[0,0];c.g.dp[0]=0;c.g.temptDice=c.g.temptDice||[0,0];c.g.offered=new Set();c.g.phase='hero';c.g.emit('startRound',{round:2});c._dp=c.g.dp[0];c.g.agents=[Object.assign({},c.g.agents[0]),Object.assign({},c.g.agents[1])];c.g.agents[0].decide=()=>offer;c.g.agents[1].decide=()=>accept;}

function grindPrep(c){c._coh=c.own.filter(u=>u.name.startsWith('Infernal Cohort'));c.own.forEach((u,i)=>c.pos(u,3+(i%5)*5,3+Math.floor(i/5)*8));c._o={};c.own.forEach((u,i)=>{c._o[u.id||i]=c.g.centroid(u);});c.foe.models=[{x:28,y:20.5,r:.5}];c.g.agents=[Object.assign({},c.g.agents[0]),Object.assign({},c.g.agents[1])];c.g.agents[0].pickUnits=(gg,o,l,n)=>l.slice(0,n);c.g.agents[0].moveDest=(gg,u,d)=>{const q=gg.centroid(u);return {x:q.x,y:q.y+10};};c.g.round=1;c._p0=c._coh.map(u=>c.g.centroid(u));c.g.emit('startRound',{round:1});}
function grindDist(c,i){const q=c.g.centroid(c._coh[i]);return Math.hypot(q.x-c._p0[i].x,q.y-c._p0[i].y);}
function suppPrep(c,kw,by){c.pos(c.gen,3,3);c.foe.kw=[kw];c.foe.models=[{x:20,y:11,r:.5}];c.foe._bombT=null;c.g.phase='shooting';const bomb=c.own.find(u=>u.name==='Tormentor Bombard');const src=by==='other'?(c.own.find(u=>u!==bomb)):bomb;c.g.emit('damaged',{unit:c.foe,src,n:2});}
function ruinPrep(c,dpp,_x,dists,two){c.own.forEach((u,i)=>c.pos(u,3+(i%5)*5,3+Math.floor(i/5)*8));c.g.units=c.g.units.filter(u=>!u._ex);c.src.tokens.dpp=dpp;c.foe.models=[{x:20,y:11,r:.5}];c._ex=[];const tkn=c.g.round*10+c.g.turn;c.src._tgtLog={};c.src._tgtLog['ranged:'+c.foe.id]=tkn;
 dists.forEach((d,i)=>{const e=makeUnit({n:'Ex'+i,models:1,mv:5,hp:100000,sv:'-',ctl:1,kw:['DUMMYKW'],weapons:[],abil:[]},1);e.models=[{x:20,y:11+.5+d+.5+i*0,r:.5}];e.fx=[];e._ex=true;if(i===1){e.models=[{x:20,y:11-.5-d-.5,r:.5}];}c.g.units.push(e);c._ex.push(e);});
 if(two&&c._ex[0])c.src._tgtLog['ranged:'+c._ex[0].id]=tkn;c.g.rng.d6=(function(o){return function(){return o.call(c.g.rng);};})(c.g.rng.d6);}
function ruinExtra(c,i){return c._ex[i]?c.g.fx(c._ex[i],'ctl',{}).sum:0;}

function shPrep(c,inCombat){c.own.forEach((u,i)=>c.pos(u,3+(i%5)*5,3+Math.floor(i/5)*8));c.foe.models=inCombat?[{x:c.g.centroid(c.tgt).x,y:c.g.centroid(c.tgt).y+c.R(c.tgt)+.7,r:.5}]:[{x:28,y:20.5,r:.5}];}
function ethPrep(c,kw,fought){c.own.forEach(u=>{u._fightT=null;u.dmg=0;});const t=c.own[0];c.tgt=t;t.kw=t.kw.filter(k=>k!=='CAVALRY'&&k!=='INFANTRY').concat([kw]);t.hp=40;t.dmg=10;c.g.agents[0]=Object.assign({},c.g.agents[0],{pickUnits:(gg,o,l)=>[l[0]]});c.g.turn=1;c.foe.models=[{x:28,y:20.5,r:.5}];if(fought)c.g.emit('fought',{unit:t});if(c._othTurn)c.g.turn=c.g.turn===1?2:1;c.g.emit('endTurn',{});}

function rrPrep(c){c.own.forEach((u,i)=>{if(!u.kw.includes('FLY'))u.kw=u.kw.concat('FLY');c.pos(u,3+i*5,3);});c.own.slice(2).forEach((u,i)=>c.pos(u,3+i*3,18));const u=c.own[0];c.foe.models=[{x:u.models[0].x+4,y:u.models[0].y,r:.5}];c._x0=u.models[0].x;c._y0=u.models[0].y;c._x1=c.own[1].models[0].x;c._y1=c.own[1].models[0].y;}
function rrGap(c){const f=c.foe.models[0];return Math.min(...c.own[0].models.map(m=>Math.hypot(m.x-f.x,m.y-f.y)-m.r-f.r));}
function endPrep(c,fly,d){const t=c.tgt;t.kw=t.kw.filter(k=>k!=='FLY');if(fly)t.kw=t.kw.concat('FLY');t.hp=40;t.dmg=10;c.pos(c.src,3,3);c.pos(t,3,3+c.R(c.src)+c.R(t)+6);const mg=()=>Math.max(...t.models.map(m=>Math.min(...c.src.models.map(n=>Math.hypot(m.x-n.x,m.y-n.y)-m.r-n.r))));const dl=d-mg();t.models.forEach(m=>{m.y+=dl;});c.foe.models=[{x:28,y:20.5,r:.5}];}

function plyPrep(c,d,kind,combat){const fr=c.own.find(u=>u.name==='Arkanaut Frigate');const inf=c.own.find(u=>u!==fr&&u.kw.includes('INFANTRY'));c._inf=inf;c.own.forEach((u,i)=>{if(u!==fr&&u!==inf)c.pos(u,3+i*3,19);});c.pos(fr,5,5);c.pos(inf,5,5+c.R(fr)+c.R(inf)+6);const mg=()=>Math.max(...inf.models.map(m=>Math.min(...fr.models.map(n=>Math.hypot(m.x-n.x,m.y-n.y)-m.r-n.r))));const dl=d-mg();inf.models.forEach(m=>{m.y+=dl;});const m0=inf.models[0];c.foe.models=combat?[{x:m0.x+m0.r+1,y:m0.y,r:.5}]:[{x:28,y:20.5,r:.5}];c.g.agents[0]=Object.assign({},c.g.agents[0],{decide:()=>true,pickUnits:(gg,o,l)=>[l[0]]});c.g.emit('beforeMove',{unit:fr,kind});}

function windsOracle(){
 // Storm Brewing y Gale Force (22): cada caso con el ejército 22 recién cargado.
 const mk=()=>{const L=loadArmy('22',0,0);if(!L)return null;const g=L.g;const own=g.units.filter(u=>u.owner===0&&!u.reserve);if(own.length<3)return null;g.agents[0].decide=()=>true;g.leeward=[null,null];g.rideCount=[0,0];g._galeT=undefined;g._gale=null;g.round=2;g.turn=1;const P=(u,x,y)=>{u.models=GEO.formation(u.models.length,u.r,x,y);};own.forEach((u,i)=>P(u,5+i*3,i<3?[10,10,10][i]:30));return {g,own,P};};
 const chk=(lab,exp,f)=>{cov.grant++;const o=mk();if(!o){V('EFECTOS-CONCEDIDOS','22 vientos: no montable');return;}const got=f(o);if(got!==exp)V('EFECTOS-CONCEDIDOS',`22 ${lab}: esperado ${exp} obs ${got}`);};
 const H=(o,u,t)=>o.g.fx(u,'hit',{tgt:t}).sum;
 for(const [e,pu,pt,far] of [['top',[8,10],[8,2],[8,18]],['bottom',[8,10],[8,18],[8,2]],['left',[10,10],[2,10],[18,10]],['right',[10,10],[18,10],[2,10]]]){
  chk(`Gale Force ${e}: objetivo más cerca del borde (+1 impactar)`,1,(o)=>{o.g.leeward=[e,e];o.P(o.own[0],...pu);o.P(o.own[1],...pt);return H(o,o.own[0],o.own[1]);});
  chk(`Gale Force ${e}: objetivo más lejos del borde (0)`,0,(o)=>{o.g.leeward=[e,e];o.P(o.own[0],...pu);o.P(o.own[1],...far);return H(o,o.own[0],o.own[1]);});
 }
 chk('Gale Force: misma distancia al borde (no «más cerca»): 0',0,(o)=>{o.g.leeward=['top','top'];o.P(o.own[0],8,10);o.P(o.own[1],14,10);return H(o,o.own[0],o.own[1]);});
 chk('Gale Force: sin sotavento no se aplica',0,(o)=>{o.P(o.own[0],8,10);o.P(o.own[1],8,2);return H(o,o.own[0],o.own[1]);});
 chk('Gale Force: el agente decide no usarla',0,(o)=>{o.g.leeward=['top','top'];o.g.agents[0].decide=()=>false;o.P(o.own[0],8,10);o.P(o.own[1],8,2);return H(o,o.own[0],o.own[1]);});
 chk('Gale Force: tras usarse, sotavento top → right (horario)',1,(o)=>{o.g.leeward=['top','top'];o.P(o.own[0],8,10);o.P(o.own[1],8,2);H(o,o.own[0],o.own[1]);return o.g.leeward[0]==='right'?1:0;});
 chk('Gale Force: sotavento left → top al usarse',1,(o)=>{o.g.leeward=['left','left'];o.P(o.own[0],10,10);o.P(o.own[1],2,10);H(o,o.own[0],o.own[1]);return o.g.leeward[0]==='top'?1:0;});
 chk('Gale Force: cuenta como RIDE THE HURRICANE usada (1)',1,(o)=>{o.g.leeward=['top','top'];o.P(o.own[0],8,10);o.P(o.own[1],8,2);H(o,o.own[0],o.own[1]);return o.g.rideCount[0];});
 chk('Gale Force: una vez por turno (otra unidad, mismo turno: 0)',0,(o)=>{o.g.leeward=['top','top'];o.P(o.own[0],8,10);o.P(o.own[1],8,2);o.P(o.own[2],14,10);H(o,o.own[0],o.own[1]);o.g.leeward=['top','top'];return H(o,o.own[2],o.own[1]);});
 chk('Gale Force: al turno siguiente puede usarse otra vez',1,(o)=>{o.g.leeward=['top','top'];o.P(o.own[0],8,10);o.P(o.own[1],8,2);o.P(o.own[2],14,10);H(o,o.own[0],o.own[1]);o.g.leeward=['top','top'];o.g.turn=2;return H(o,o.own[2],o.own[1]);});
 chk('Gale Force: la misma declaración (misma unidad y objetivo) vale para todos los ataques',1,(o)=>{o.g.leeward=['top','top'];o.P(o.own[0],8,10);o.P(o.own[1],8,2);H(o,o.own[0],o.own[1]);o.g.leeward=['top','top'];return H(o,o.own[0],o.own[1]);});
 for(const e of ['top','right','bottom','left'])chk(`Storm Brewing: ronda 1 el agente elige ${e}`,1,(o)=>{o.g.agents[0].choose=(gg,n,l)=>n==='Storm Brewing'?e:l[0];o.g.emit('startRound',{round:1});return o.g.leeward[0]===e?1:0;});
 chk('Storm Brewing: ofrece los 4 bordes en orden horario',1,(o)=>{let got=null;o.g.agents[0].choose=(gg,n,l)=>{if(n==='Storm Brewing')got=l.join();return l[0];};o.g.emit('startRound',{round:1});return got==='top,right,bottom,left'?1:0;});
 chk('Storm Brewing: solo en la ronda 1',1,(o)=>{o.g.agents[0].choose=(gg,n,l)=>'left';o.g.leeward=['top','top'];o.g.emit('startRound',{round:2});return o.g.leeward[0]==='top'?1:0;});
 chk('Storm Brewing: reinicia el contador RIDE cada ronda',0,(o)=>{o.g.rideCount=[3,3];o.g.emit('startRound',{round:2});return o.g.rideCount[0];});
}

function respectedLeaderOracle(){
 for(let i=0;i<30;i++){const L=loadArmy('06',i,i);if(!L)break;const g=L.g;const hs=g.units.filter(u=>u.owner===0&&u.name==='Wildercorps Hunters');if(!hs.length)continue;cov.grant++;
  const isRL=(L.reg&&L.reg.n==='Respected Leader');const has=hs.every(u=>u.kw.includes('REINFORCEMENTS'));
  if(has!==isRL)V('EFECTOS-CONCEDIDOS',`06 Respected Leader (reg ${L.reg&&L.reg.n}): esperado REINFORCEMENTS=${isRL} obs ${has}`);}
}

function flaskOracle(){
 // Flask of Stonehorn Blood (28, enh): Once Per Battle, Reaction al ATAQUE contra el general ⇒ WARD 3+ esa fase. Cada caso en partida nueva (el «una vez» es por partida).
 const mk=()=>{for(let i=0;i<30;i++){const L=loadArmy('28',i,i);if(!L)return null;if(L.enh.n==='Flask of Stonehorn Blood'){const g=L.g;const gen=g.units.find(u=>u.owner===0&&u.general);const oth=g.units.find(u=>u.owner===0&&!u.general);const foe=makeUnit({n:'Foe',models:1,mv:5,hp:100000,sv:'-',ctl:1,kw:['DUMMYKW'],weapons:[],abil:[]},1);foe.models=[{x:28,y:20.5,r:.5}];g.units.push(foe);gen.ward=null;gen.fx=gen.fx.filter(f=>f.k!=='ward');g.agents[0].decide=()=>true;return {g,gen,oth,foe};}}return null;};
 const chk=(lab,exp,f)=>{cov.grant++;const o=mk();if(!o){V('EFECTOS-CONCEDIDOS','Flask of Stonehorn Blood: no montable');return;}const got=f(o);if(got!==exp)V('EFECTOS-CONCEDIDOS',`28 Flask of Stonehorn Blood (${lab}): esperado ${exp} obs ${got}`);};
 const W=(o)=>o.g.wardOf(o.gen);
 chk('ataque al general: WARD 3+',3,(o)=>{o.g.emit('attackDeclared',{att:o.foe,tgt:o.gen});return W(o);});
 chk('ataque a otra unidad: sin WARD',0,(o)=>{o.g.emit('attackDeclared',{att:o.foe,tgt:o.oth});return (W(o)||0)+(o.g.wardOf(o.oth)||0);});
 chk('ataque propio al general: sin WARD',0,(o)=>{o.g.emit('attackDeclared',{att:o.oth,tgt:o.gen});return W(o)||0;});
 chk('una sola vez por batalla',0,(o)=>{o.g.emit('attackDeclared',{att:o.foe,tgt:o.gen});o.gen.fx=o.gen.fx.filter(f=>f.k!=='ward');o.g.emit('attackDeclared',{att:o.foe,tgt:o.gen});return W(o)||0;});
 chk('dura la fase (until phase)',1,(o)=>{o.g.emit('attackDeclared',{att:o.foe,tgt:o.gen});return o.gen.fx.some(f=>f.k==='ward'&&f.until==='phase')?1:0;});
}

function grantFxOracle(){
 const N=1500;let n=0;
 const W=(u,g)=>g.wardOf(u);
 const SPEC=[
  {nn:'07',reg:true,name:'Blessing of Khaine',tgtAny:true,cases:[{lab:'unidad completamente a ≤12" del general: +1 a tiradas de ward',exp:1,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+Math.max(0,10-2*c.R(c.tgt))+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'wardRoll',{}).sum===1?1:0},{lab:'unidad a >12"',exp:0,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+14+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'wardRoll',{}).sum===1?1:0}]},
  {nn:'26',unit:'Knight of Shrouds',name:'Discorporate',tgtAny:true,cases:[{lab:'unidad completamente a ≤9": WARD 5+',exp:1,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+Math.max(0,7.5-2*c.R(c.tgt))+c.R(c.tgt));},read:(c)=>W(c.tgt,c.g)===5?1:0},{lab:'unidad a >9"',exp:0,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+11+c.R(c.tgt));},read:(c)=>W(c.tgt,c.g)===5?1:0}]},
  {nn:'12',unit:'Battlesmith',name:'Plant the Icon',tgtAny:true,cases:[{lab:'unidad completamente a ≤12": WARD 5+',exp:1,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+Math.max(0,10-2*c.R(c.tgt))+c.R(c.tgt));},read:(c)=>W(c.tgt,c.g)===5?1:0},{lab:'unidad a >12"',exp:0,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+14+c.R(c.tgt));},read:(c)=>W(c.tgt,c.g)===5?1:0}]},
  {nn:'16',enh:true,name:'Scroll of Petrification',gen:true,cases:[{lab:'general: WARD 2+ y sin habilidades',exp:1,prep:(c)=>{c.gen.ward=null;},read:(c)=>W(c.gen,c.g)===2&&c.g.fx(c.gen,'noAbilities',{}).has?1:0}]},
  {nn:'30',enh:true,name:"Mork's Eye Pebble",tgtAny:true,cases:[{lab:'fase de disparo, unidad completamente a ≤12" del general',exp:1,prep:(c)=>{c.g.active=1;c.g.phase='shooting';c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+Math.max(0,10-2*c.R(c.tgt))+c.R(c.tgt));},read:(c)=>W(c.tgt,c.g)===5?1:0},{lab:'fase de combate',exp:0,prep:(c)=>{c.g.active=1;c.g.phase='shooting';c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+Math.max(0,10-2*c.R(c.tgt))+c.R(c.tgt));},read:(c)=>{c.g.phase='combat';return W(c.tgt,c.g)===5?1:0;}},{lab:'a >12"',exp:0,prep:(c)=>{c.g.active=1;c.g.phase='shooting';c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+14+c.R(c.tgt));},read:(c)=>W(c.tgt,c.g)===5?1:0}]},
  {nn:'25',reg:true,name:'Discorporate',tgtAny:true,cases:[{lab:'2+: +1 a salvación',exp:5/6,prep:(c)=>{},read:(c)=>c.g.fx(c.tgt,'save',{}).sum===1?1:0}]},
  {nn:'29',unit:'Megaboss',name:'Get Stuck In, Ladz!',tgtAny:true,cases:[{lab:'2+ y completamente a ≤12": +1 Ataques cuerpo a cuerpo',exp:5/6,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+Math.max(0,10-2*c.R(c.tgt))+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'atk',{w:{k:'melee'}}).sum===1&&c.g.fx(c.tgt,'atk',{w:{k:'shoot'}}).sum===0?1:0},{lab:'a >12"',exp:0,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+14+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'atk',{w:{k:'melee'}}).sum===1?1:0}]},
  {nn:'17',unit:'Akhelian King',name:"Raiders' Resolve",small:true,cases:[{lab:'unidad completamente en rango de combate (3"): 3+ ⇒ +1 salvación',exp:4/6,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+c.R(c.tgt)+.3);},read:(c)=>c.g.fx(c.tgt,'save',{}).sum===1?1:0},{lab:'unidad justo fuera de 3" (dentro de 6")',exp:0,prep:(c)=>{c.pos(c.src,3,3);const wf=(r)=>c.tgt.models.every(m=>c.src.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=r));for(let gp=0.3;gp<12;gp+=0.1){c.pos(c.tgt,3,3+c.R(c.src)+c.R(c.tgt)+gp);if(!wf(3)){c.pos(c.tgt,3,3+c.R(c.src)+c.R(c.tgt)+gp+0.2);break;}}},read:(c)=>c.g.fx(c.tgt,'save',{}).sum===1?1:0}]},
  {nn:'14',enh:true,name:"Kunnin' as a Snarlfang",tgtAny:true,cases:[{lab:'melé, completamente a ≤12" del portador: +1 Perforación',exp:1,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+Math.max(0,10-2*c.R(c.tgt))+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'rend',{w:{k:'melee'}}).sum===1&&c.g.fx(c.tgt,'rend',{w:{k:'ranged'}}).sum===0?1:0},{lab:'a >12"',exp:0,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+14+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'rend',{w:{k:'melee'}}).sum===1?1:0}]},
  {nn:'23',enh:true,name:'Gift of Febrile Frenzy',tgtAny:true,cases:[{lab:'completamente a ≤7": +1 Ataques melé',exp:1,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+Math.max(0,5-2*c.R(c.tgt))+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'atk',{w:{k:'melee'}}).sum===1&&c.g.fx(c.tgt,'atk',{w:{k:'ranged'}}).sum===0?1:0},{lab:'a 9"',exp:0,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+9+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'atk',{w:{k:'melee'}}).sum===1?1:0}]},
  {nn:'25',unit:'Spirit Torment',name:'Captured Soul Energy',tgtAny:true,cases:[{lab:'3+ ⇒ +1 herir melé, completamente a ≤12"',exp:4/6,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+Math.max(0,10-2*c.R(c.tgt))+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'wound',{w:{k:'melee'}}).sum===1&&c.g.fx(c.tgt,'wound',{w:{k:'ranged'}}).sum===0?1:0},{lab:'a >12"',exp:0,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+14+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'wound',{w:{k:'melee'}}).sum===1?1:0}]},
  {nn:'25',unit:'Chainghasts',name:'Another Link in the Chain',tgtAny:true,spirit:'Spirit Torment',cases:[{lab:'sin Spirit Torment cerca: 3+ (4/6) ⇒ +1 impactar melé',exp:4/6,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.spirit,30,30);c.pos(c.tgt,3,3+c.R(c.src)+Math.max(0,10-2*c.R(c.tgt))+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'hit',{w:{k:'melee'}}).sum===1?1:0},{lab:'con Spirit Torment completamente a ≤12": +1 a la tirada (5/6)',exp:5/6,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.spirit,3,3+c.R(c.src)+Math.max(0,8-2*c.R(c.spirit))+c.R(c.spirit));c.pos(c.tgt,3,3+c.R(c.src)+Math.max(0,10-2*c.R(c.tgt))+c.R(c.tgt));if(c.tgt===c.spirit)c.pos(c.tgt,3,3+c.R(c.src)+Math.max(0,8-2*c.R(c.tgt))+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'hit',{w:{k:'melee'}}).sum===1?1:0},{lab:'objetivo a >12" del Chainghasts',exp:0,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.spirit,30,30);c.pos(c.tgt,3,3+c.R(c.src)+14+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'hit',{w:{k:'melee'}}).sum===1?1:0}]},
  {nn:'27',enh:true,name:'Veteran Hunter',gen:true,foeNear:true,cases:[{lab:'enemigo a ≤12" del general: +1 Perforación melé contra él',exp:1,prep:(c)=>{c.pos(c.gen,3,3);c.foe.models=[{x:3,y:3+c.R(c.gen)+6,r:.5}];},read:(c)=>c.g.fx(c.gen,'rend',{w:{k:'melee'},tgt:c.foe}).sum===1&&c.g.fx(c.gen,'rend',{w:{k:'melee'},tgt:c.tgt}).sum===0?1:0},{lab:'enemigo a >12": no se puede usar',exp:0,prep:(c)=>{c.pos(c.gen,3,3);c.foe.models=[{x:3,y:3+c.R(c.gen)+16,r:.5}];},read:(c)=>c.g.fx(c.gen,'rend',{w:{k:'melee'},tgt:c.foe}).sum===1?1:0}]},
  {nn:'27',unit:'Gnoblar Scraplauncher',name:'Rain of Scrap',cases:[{lab:'enemigo marcado este turno: −1 impactar',exp:1,prep:(c)=>{c.foe._rain=(c.g.round*10+c.g.turn)+':'+c.src.id;},read:(c)=>c.g.fx(c.foe,'hit',{}).sum===-1?1:0},{lab:'enemigo no marcado',exp:0,prep:(c)=>{c.foe._rain=null;},read:(c)=>c.g.fx(c.foe,'hit',{}).sum===-1?1:0}]},
  {nn:'17',reg:true,name:'The Spear of Asphoren',tgtAny:true,cases:[{lab:'unidad fuera de combate: +1 a tirada de carga',exp:1,prep:(c)=>{},read:(c)=>c.g.fx(c.tgt,'charge',{}).sum===1?1:0},{lab:'unidad en combate: no puede elegirse',exp:0,prep:(c)=>{c.pos(c.tgt,10,10);c.foe.models=[{x:c.tgt.models[0].x,y:c.tgt.models[0].y+c.tgt.models[0].r+.9,r:.5}];},read:(c)=>c.g.fx(c.tgt,'charge',{}).sum===1?1:0}]},
  {nn:'26',reg:true,name:'Death Stalkers',emit:'startRound',cases:[{lab:'ronda 1: +1 Perforación melé contra el enemigo marcado',exp:1,prep:(c)=>{c.g.round=1;},read:(c)=>c.g.fx(c.foe,'rend_against',{w:{k:'melee'},att:{owner:0}}).sum===1&&c.g.fx(c.foe,'rend_against',{w:{k:'melee'},att:{owner:1}}).sum===0&&c.g.fx(c.foe,'rend_against',{w:{k:'ranged'},att:{owner:0}}).sum===0?1:0},{lab:'ronda 2: no se marca',exp:0,prep:(c)=>{c.g.round=2;},read:(c)=>c.g.fx(c.foe,'rend_against',{w:{k:'melee'},att:{owner:0}}).sum===1?1:0}]},
  {nn:'08',enh:true,name:'Shield of Fate',tgtAny:true,cases:[{lab:'sin ward: conjuro 6+ (26/36) ⇒ WARD 6+',exp:26/36,prep:(c)=>{c.tgt.ward=null;c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+Math.max(0,15-2*c.R(c.tgt))+c.R(c.tgt));},read:(c)=>c.g.wardOf(c.tgt)===6?1:0},{lab:'con ward 5+: conjuro 6+ ⇒ +1 tirada de ward (sin cambiar el ward)',exp:26/36,prep:(c)=>{c.tgt.ward=5;c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+Math.max(0,15-2*c.R(c.tgt))+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'wardRoll',{}).sum===1&&c.g.wardOf(c.tgt)===5?1:0},{lab:'a >18"',exp:0,prep:(c)=>{c.tgt.ward=null;c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+20+c.R(c.tgt));},read:(c)=>c.g.wardOf(c.tgt)===6?1:0}]},
  {nn:'10',unit:'Abhorrant Archregent',name:'Deranged Transformation',tgtAny:true,cases:[{lab:'conjuro 6+ ⇒ +2 Movimiento y +1 herir (completamente a ≤18")',exp:26/36,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+Math.max(0,15-2*c.R(c.tgt))+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'move',{}).sum===2&&c.g.fx(c.tgt,'wound',{}).sum===1?1:0},{lab:'a >18"',exp:0,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+20+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'move',{}).sum===2?1:0}]},
  {nn:'11',unit:'Abhorrant Gorewarden',name:'Sound the Pursuit!',tgtAny:true,cases:[{lab:'conjuro 6+ ⇒ conservar la tirada de carga (completamente a ≤12")',exp:26/36,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+Math.max(0,10-2*c.R(c.tgt))+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'chargeKeep',{}).has?1:0},{lab:'a >12"',exp:0,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+14+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'chargeKeep',{}).has?1:0}]},
  {nn:'07',unit:'Melusai Ironscale',name:'All-out Slaughter',tgtAny:true,cases:[{lab:'completamente a ≤12": +1 Ataques melé',exp:1,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+Math.max(0,10-2*c.R(c.tgt))+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'atk',{w:{k:'melee'}}).sum===1&&c.g.fx(c.tgt,'atk',{w:{k:'ranged'}}).sum===0?1:0},{lab:'a >12"',exp:0,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+14+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'atk',{w:{k:'melee'}}).sum===1?1:0}]},
  {nn:'08',unit:'Kairic Acolytes',name:'Gestalt Sorcery',cases:[{lab:'conjuro 6+ ⇒ +1 Perforación solo en Sorcerous Bolts',exp:26/36,prep:(c)=>{},read:(c)=>c.g.fx(c.src,'rend',{w:{n:'Sorcerous Bolts',k:'ranged'}}).sum===1&&c.g.fx(c.src,'rend',{w:{n:'Otra',k:'ranged'}}).sum===0?1:0}]},
  {nn:'19',enh:true,name:'Celestium-burst Bomblets',cases:[{lab:'enemigo en combate con el general: 3+ ⇒ sin tiradas de ward',exp:4/6,prep:(c)=>{c.pos(c.gen,3,3);c.foe.models=[{x:c.gen.models[0].x,y:c.gen.models[0].y+c.gen.models[0].r+.9,r:.5}];},read:(c)=>c.g.fx(c.foe,'noWard',{}).has?1:0},{lab:'sin combate: no se puede usar',exp:0,prep:(c)=>{c.pos(c.gen,3,3);},read:(c)=>c.g.fx(c.foe,'noWard',{}).has?1:0}]},
  {nn:'06',unit:'Fusil-Major on Ogor War Hulk',name:'Mark Targets',cases:[{lab:'enemigo objetivo de disparos este turno: +1 impactar disparos contra él',exp:1,prep:(c)=>{c.src._tgtLog={['ranged:'+c.foe.id]:(c.g.round*10+c.g.turn)};},read:(c)=>c.g.fx(c.gen,'hit',{mode:'ranged',tgt:c.foe}).sum===1&&c.g.fx(c.gen,'hit',{mode:'melee',tgt:c.foe}).sum===0&&c.g.fx(c.gen,'hit',{mode:'ranged',tgt:c.tgt}).sum===0?1:0},{lab:'sin disparos contra él',exp:0,prep:(c)=>{c.src._tgtLog={};},read:(c)=>c.g.fx(c.gen,'hit',{mode:'ranged',tgt:c.foe}).sum===1?1:0}]},
  {nn:'09',unit:'Tzaangor Skyfires',name:'Destined Quarry',cases:[{lab:'enemigo dañado por sus disparos: +1 impactar melé contra él',exp:1,prep:(c)=>{c.src._dmgTo={[c.foe.id]:(c.g.round*10+c.g.turn)};},read:(c)=>c.g.fx(c.gen,'hit',{mode:'melee',tgt:c.foe}).sum===1&&c.g.fx(c.gen,'hit',{mode:'ranged',tgt:c.foe}).sum===0?1:0},{lab:'sin daño causado',exp:0,prep:(c)=>{c.src._dmgTo={};},read:(c)=>c.g.fx(c.gen,'hit',{mode:'melee',tgt:c.foe}).sum===1?1:0}]},
  {nn:'19',unit:'Grundstok Thunderers',name:'Bewilderblast Rounds',cases:[{lab:'enemigo dañado por sus disparos: −D6 puntos de control (media 3,5)',exp:3.5,prep:(c)=>{c.foe._bw={[c.src.id]:(c.g.round*10+c.g.turn)};},read:(c)=>-c.g.fx(c.foe,'ctl',{}).sum},{lab:'sin marca',exp:0,prep:(c)=>{c.foe._bw=null;},read:(c)=>-c.g.fx(c.foe,'ctl',{}).sum}]},
  {nn:'03',name:'Heads Must Roll',tgtAny:true,cases:[{lab:'3 puntos de diezmo: +1 Perforación melé y gasta 3',exp:1,prep:(c)=>{c.g.tithe=[5,0];},read:(c)=>c.g.fx(c.tgt,'rend',{w:{k:'melee'}}).sum===1&&c.g.fx(c.tgt,'rend',{w:{k:'ranged'}}).sum===0&&c.g.tithe[0]===2?1:0},{lab:'2 puntos: no se puede usar',exp:0,prep:(c)=>{c.g.tithe=[2,0];},read:(c)=>c.g.fx(c.tgt,'rend',{w:{k:'melee'}}).sum===1||c.g.tithe[0]!==2?1:0}]},
  {nn:'03',enh:true,name:'Unholy Flames',tgtAny:true,cases:[{lab:'unidad completamente a ≤16": 4+ ⇒ +1 Perforación melé',exp:3/6,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+Math.max(0,14-2*c.R(c.tgt))+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'rend',{w:{k:'melee'}}).sum===1&&c.g.fx(c.tgt,'rend',{w:{k:'ranged'}}).sum===0?1:0},{lab:'a >16"',exp:0,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+18+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'rend',{w:{k:'melee'}}).sum===1?1:0}]},
  {nn:'06',reg:true,name:'Well Provisioned',tgtAny:true,cases:[{lab:'unidad no HERO: 3+ ⇒ +1 herir disparos',exp:4/6,prep:(c)=>{c.tgt.kw=c.tgt.kw.filter(k=>k!=='HERO');},read:(c)=>c.g.fx(c.tgt,'wound',{mode:'ranged'}).sum===1&&c.g.fx(c.tgt,'wound',{mode:'melee'}).sum===0?1:0}]},
  {nn:'11',enh:true,name:'Choirmaster',cases:[{lab:'enemigo visible a ≤6" del general: +1 Daño disparos contra él',exp:1,prep:(c)=>{c.pos(c.gen,3,3);c.foe.models=[{x:3,y:3+c.R(c.gen)+3,r:.5}];},read:(c)=>c.g.fx(c.gen,'dmg',{w:{k:'ranged'},tgt:c.foe}).sum===1&&c.g.fx(c.gen,'dmg',{w:{k:'melee'},tgt:c.foe}).sum===0&&c.g.fx(c.gen,'dmg',{w:{k:'ranged'},tgt:c.gen}).sum===0?1:0},{lab:'enemigo a 8": no se puede usar',exp:0,prep:(c)=>{c.pos(c.gen,3,3);c.foe.models=[{x:3,y:3+c.R(c.gen)+8,r:.5}];},read:(c)=>c.g.fx(c.gen,'dmg',{w:{k:'ranged'},tgt:c.foe}).sum===1?1:0}]},
  {nn:'03',reg:true,name:'Favoured of Khorne',emit:'startTurn',emitArg:{player:0},cases:[{lab:'inicio de turno: 2+ ⇒ 1 punto de diezmo',exp:5/6,prep:(c)=>{c.g.tithe=[0,0];},read:(c)=>c.g.tithe[0]===1?1:0}]},
  {nn:'15',enh:true,name:'Twisted Mirror',cases:[{lab:'enemigo a ≤9" del general: 4+ ⇒ −1 salvación',exp:3/6,prep:(c)=>{c.pos(c.gen,3,3);c.foe.models=[{x:3,y:3+c.R(c.gen)+6,r:.5}];},read:(c)=>c.g.fx(c.foe,'save',{}).sum===-1?1:0},{lab:'enemigo a 11": no se puede usar',exp:0,prep:(c)=>{c.pos(c.gen,3,3);c.foe.models=[{x:3,y:3+c.R(c.gen)+11,r:.5}];},read:(c)=>c.g.fx(c.foe,'save',{}).sum===-1?1:0}]},
  {nn:'21',unit:'Scinari Cathallar',name:'Darkness of the Soul',cases:[{lab:'enemigo a ≤12": 3+ ⇒ −D6 control (media 2,333)',exp:4/6*3.5,prep:(c)=>{c.pos(c.src,3,3);c.foe.models=[{x:3,y:3+c.R(c.src)+8,r:.5}];},read:(c)=>-c.g.fx(c.foe,'ctl',{}).sum},{lab:'enemigo a 14"',exp:0,prep:(c)=>{c.pos(c.src,3,3);c.foe.models=[{x:3,y:3+c.R(c.src)+14,r:.5}];},read:(c)=>-c.g.fx(c.foe,'ctl',{}).sum}]},
  {nn:'15',enh:true,name:'Sceptre of Domination',cases:[{lab:'enemigo en combate con el general: 5+ ⇒ ataca el último',exp:2/6,prep:(c)=>{c.pos(c.gen,3,3);c.foe.models=[{x:c.gen.models[0].x,y:c.gen.models[0].y+c.gen.models[0].r+.9,r:.5}];},read:(c)=>c.g.fx(c.foe,'slast',{}).has?1:0},{lab:'sin combate',exp:0,prep:(c)=>{c.pos(c.gen,3,3);},read:(c)=>c.g.fx(c.foe,'slast',{}).has?1:0}]},
  {nn:'10',enh:true,name:'Rousing Oration',tgtAny:true,cases:[{lab:'una unidad completamente a ≤12": 5+ ⇒ 1 hecho noble (1/3)',exp:1/3,prep:(c)=>{c.gen.tokens=c.gen.tokens||{};c.gen.tokens.deeds=0;for(const u of c.own)if(u!==c.gen)c.pos(u,30,30);c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+Math.max(0,10-2*c.R(c.tgt))+c.R(c.tgt));},read:(c)=>c.gen.tokens.deeds},{lab:'unica unidad a 14 pulgadas (fuera de 12)',exp:0,prep:(c)=>{c.gen.tokens=c.gen.tokens||{};c.gen.tokens.deeds=0;for(const u of c.own)if(u!==c.gen)c.pos(u,30,30);c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+14+c.R(c.tgt));},read:(c)=>c.gen.tokens.deeds}]},
  {nn:'13',unit:'Moonclan Stabbas',name:'Netters',cases:[{lab:'enemigo INFANTRY en combate: 2+ ⇒ −1 impactar',exp:5/6,prep:(c)=>{c.pos(c.src,3,3);c.foe.kw=['INFANTRY'];c.foe.models=[{x:c.src.models[0].x,y:c.src.models[0].y+c.src.models[0].r+.9,r:.5}];},read:(c)=>c.g.fx(c.foe,'hit',{}).sum===-1?1:0},{lab:'enemigo no INFANTRY',exp:0,prep:(c)=>{c.pos(c.src,3,3);c.foe.kw=['DUMMYKW'];c.foe.models=[{x:c.src.models[0].x,y:c.src.models[0].y+c.src.models[0].r+.9,r:.5}];},read:(c)=>c.g.fx(c.foe,'hit',{}).sum===-1?1:0}]},
  {nn:'17',unit:'Akhelian Ishlaen Guard',name:'Biovoltaic Barrier',cases:[{lab:'enemigo en combate: 3+ ⇒ −1 Ataques',exp:4/6,prep:(c)=>{c.pos(c.src,3,3);c.foe.models=[{x:c.src.models[0].x,y:c.src.models[0].y+c.src.models[0].r+.9,r:.5}];},read:(c)=>c.g.fx(c.foe,'atk',{}).sum===-1?1:0},{lab:'sin combate',exp:0,prep:(c)=>{c.pos(c.src,3,3);},read:(c)=>c.g.fx(c.foe,'atk',{}).sum===-1?1:0}]},
  {nn:'04',enh:true,name:'Furious Bites',emit:'endTurn',cases:[{lab:'presa en combate con el general: D3 mortales',exp:2,prep:(c)=>{c.g.quarry=[c.foe,null];c.pos(c.gen,3,3);c.foe.models=[{x:c.gen.models[0].x,y:c.gen.models[0].y+c.gen.models[0].r+.9,r:.5}];},read:(c)=>c.foe.dmg},{lab:'presa fuera de combate',exp:0,prep:(c)=>{c.g.quarry=[c.foe,null];c.pos(c.gen,3,3);},read:(c)=>c.foe.dmg}]},
  {nn:'15',enh:true,name:'Cacophonic Choir',cases:[{lab:'conjuro 6+ y coro D6>Control(1): D3 mortales a ≤6"',exp:26/36*5/6*2,prep:(c)=>{c.pos(c.gen,3,3);c.foe.ctl=1;c.foe.models=[{x:3,y:3+c.R(c.gen)+4,r:.5}];},read:(c)=>c.foe.dmg},{lab:'Control 7: nunca por debajo del coro',exp:0,prep:(c)=>{c.pos(c.gen,3,3);c.foe.ctl=7;c.foe.models=[{x:3,y:3+c.R(c.gen)+4,r:.5}];},read:(c)=>c.foe.dmg},{lab:'enemigo a 8"',exp:0,prep:(c)=>{c.pos(c.gen,3,3);c.foe.ctl=1;c.foe.models=[{x:3,y:3+c.R(c.gen)+8,r:.5}];},read:(c)=>c.foe.dmg}]},
  {nn:'08',unit:'Screamers of Tzeentch',name:'Slashing Fins',cases:[{lab:'3 modelos pasaron sobre el enemigo: 4+ por modelo',exp:1.5,prep:(c)=>{c.src._passedTurn=(c.g.round*10+c.g.turn);c.src._passed={x:{e:c.foe,n:3}};},read:(c)=>c.foe.dmg},{lab:'no pasó este turno',exp:0,prep:(c)=>{c.src._passedTurn=-1;c.src._passed={x:{e:c.foe,n:3}};},read:(c)=>c.foe.dmg}]},
  {nn:'13',unit:'Squig Hoppers',name:'Boing! Boing! Boing!',cases:[{lab:'4 modelos pasaron sobre el enemigo: 4+ por modelo',exp:2,prep:(c)=>{c.src._passedTurn=(c.g.round*10+c.g.turn);c.src._passed={x:{e:c.foe,mark:new Set([1,2,3,4])}};},read:(c)=>c.foe.dmg},{lab:'no pasó este turno',exp:0,prep:(c)=>{c.src._passedTurn=-1;c.src._passed={x:{e:c.foe,mark:new Set([1,2,3,4])}};},read:(c)=>c.foe.dmg}]},
  {nn:'23',unit:'Putrid Blightkings',name:'Relentless Attackers',cases:[{lab:'enemigo INFANTRY (Salud 3): por cada modelo a ≤3", 1 mortal si D6>3',exp:0,prep:(c)=>{c.pos(c.src,3,3);c.foe.hp=3;c.foe.kw=['INFANTRY'];if(!c.g._mw){c.g._mw=1;const om=c.g.mortal.bind(c.g);c.g.mortal=(t,k,src)=>{c.g._ms=(c.g._ms||0)+k;return om(t,k,src);};}c.g._ms=0;{const m0=c.src.models[0],ce=c.g.centroid(c.src);let dx=m0.x-ce.x,dy=m0.y-ce.y;const L=Math.hypot(dx,dy);if(L<1e-6){dx=0;dy=1;}else{dx/=L;dy/=L;}const d=m0.r+.5+2.5;c.foe.models=[{x:m0.x+dx*d,y:m0.y+dy*d,r:.5}];};c._n=c.src.models.filter(m=>Math.max(0,Math.hypot(m.x-c.foe.models[0].x,m.y-c.foe.models[0].y)-m.r-.5)<=3).length;},read:(c)=>c.g._ms-c._n*0.5},{lab:'enemigo no INFANTRY',exp:0,prep:(c)=>{if(!c.g._mw){c.g._mw=1;const om=c.g.mortal.bind(c.g);c.g.mortal=(t,k,src)=>{c.g._ms=(c.g._ms||0)+k;return om(t,k,src);};}c.g._ms=0;c.pos(c.src,3,3);c.foe.hp=3;c.foe.kw=['DUMMYKW'];c.foe.models=[{x:c.src.models[0].x,y:c.src.models[0].y+c.src.models[0].r+.9,r:.5}];},read:(c)=>c.foe.dmg}]},
  {nn:'22',unit:'Hurakan Spirit of the Wind',name:'Hurricane Winds',cases:[{lab:'enemigo marcado por sus disparos: 3+ ⇒ ataca el último',exp:4/6,prep:(c)=>{c.foe._hwT=(c.g.round*10+c.g.turn);},read:(c)=>c.g.fx(c.foe,'slast',{}).has?1:0},{lab:'no marcado',exp:0,prep:(c)=>{c.foe._hwT=-1;},read:(c)=>c.g.fx(c.foe,'slast',{}).has?1:0}]},
  {nn:'10',unit:'Varghulf Courtier',name:'Victory Feast',emit:'endTurn',cases:[{lab:'mató modelos este turno: cura D6',exp:3.5,prep:(c)=>{c.src.dmg=10;c.src._slewT=(c.g.round*10+c.g.turn);},read:(c)=>10-c.src.dmg},{lab:'no mató modelos',exp:0,prep:(c)=>{c.src.dmg=10;c.src._slewT=-1;},read:(c)=>10-c.src.dmg}]},
  {nn:'18',unit:'Isharann Soulscryer',name:'Ritual of the Creeping Mist',tgtAny:true,cases:[{lab:'3+ ⇒ −1 herir contra la unidad (completamente a ≤12")',exp:4/6,prep:(c)=>{c.pos(c.src,3,3);c.src.general=false;c.pos(c.tgt,3,3+c.R(c.src)+Math.max(0,10-2*c.R(c.tgt))+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'wound_against',{}).sum===-1?1:0},{lab:'a >12"',exp:0,prep:(c)=>{c.pos(c.src,3,3);c.src.general=false;c.pos(c.tgt,3,3+c.R(c.src)+14+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'wound_against',{}).sum===-1?1:0}]},
  {nn:'22',name:'Pulled by the Winds',small:false,tgtAny:true,cases:[{lab:'sotavento top: avanza D6 hacia el borde (media 3,5)',exp:3.5,prep:(c)=>{c.g.leeward=['top','top'];c.own.forEach((u,ix)=>{if(u!==c.tgt)c.pos(u,2+ix*4,2);});c.pos(c.tgt,22,11);const ce=c.g.centroid(c.tgt);c.x0=ce.x;c.y0=ce.y;},read:(c)=>c.y0-c.g.centroid(c.tgt).y},{lab:'sotavento top: después pasa al siguiente en sentido horario (right)',exp:1,prep:(c)=>{c.g.leeward=['top','top'];c.own.forEach((u,ix)=>{if(u!==c.tgt)c.pos(u,2+ix*4,2);});c.pos(c.tgt,22,11);const ce=c.g.centroid(c.tgt);c.x0=ce.x;c.y0=ce.y;},read:(c)=>c.g.leeward[0]==='right'?1:0},{lab:'sotavento right: avanza D6 hacia el borde (media 3,5)',exp:3.5,prep:(c)=>{c.g.leeward=['right','right'];c.own.forEach((u,ix)=>{if(u!==c.tgt)c.pos(u,2+ix*4,2);});c.pos(c.tgt,22,11);const ce=c.g.centroid(c.tgt);c.x0=ce.x;c.y0=ce.y;},read:(c)=>c.g.centroid(c.tgt).x-c.x0},{lab:'sotavento right: después pasa al siguiente en sentido horario (bottom)',exp:1,prep:(c)=>{c.g.leeward=['right','right'];c.own.forEach((u,ix)=>{if(u!==c.tgt)c.pos(u,2+ix*4,2);});c.pos(c.tgt,22,11);const ce=c.g.centroid(c.tgt);c.x0=ce.x;c.y0=ce.y;},read:(c)=>c.g.leeward[0]==='bottom'?1:0},{lab:'sotavento bottom: avanza D6 hacia el borde (media 3,5)',exp:3.5,prep:(c)=>{c.g.leeward=['bottom','bottom'];c.own.forEach((u,ix)=>{if(u!==c.tgt)c.pos(u,2+ix*4,2);});c.pos(c.tgt,22,11);const ce=c.g.centroid(c.tgt);c.x0=ce.x;c.y0=ce.y;},read:(c)=>c.g.centroid(c.tgt).y-c.y0},{lab:'sotavento bottom: después pasa al siguiente en sentido horario (left)',exp:1,prep:(c)=>{c.g.leeward=['bottom','bottom'];c.own.forEach((u,ix)=>{if(u!==c.tgt)c.pos(u,2+ix*4,2);});c.pos(c.tgt,22,11);const ce=c.g.centroid(c.tgt);c.x0=ce.x;c.y0=ce.y;},read:(c)=>c.g.leeward[0]==='left'?1:0},{lab:'sotavento left: avanza D6 hacia el borde (media 3,5)',exp:3.5,prep:(c)=>{c.g.leeward=['left','left'];c.own.forEach((u,ix)=>{if(u!==c.tgt)c.pos(u,2+ix*4,2);});c.pos(c.tgt,22,11);const ce=c.g.centroid(c.tgt);c.x0=ce.x;c.y0=ce.y;},read:(c)=>c.x0-c.g.centroid(c.tgt).x},{lab:'sotavento left: después pasa al siguiente en sentido horario (top)',exp:1,prep:(c)=>{c.g.leeward=['left','left'];c.own.forEach((u,ix)=>{if(u!==c.tgt)c.pos(u,2+ix*4,2);});c.pos(c.tgt,22,11);const ce=c.g.centroid(c.tgt);c.x0=ce.x;c.y0=ce.y;},read:(c)=>c.g.leeward[0]==='top'?1:0}]},
  {nn:'22',enh:true,name:'Wind Whisperer',cases:[{lab:'cambia el borde de sotavento al elegido (top)',exp:1,prep:(c)=>{c.g.leeward=['left','left'];},read:(c)=>c.g.leeward[0]==='top'?1:0}]},
  {nn:'22',reg:true,name:'Roaring Headwind',cases:[{lab:'el enemigo debe moverse hacia el borde de sotavento',exp:1,prep:(c)=>{c.g.leeward=['bottom','bottom'];},read:(c)=>c.foe.fx.some(f=>f.k==='moveTowardEdge'&&f.edge==='bottom'&&f.flag)?1:0}]},
  {nn:'22',reg:true,name:'Lifted Debris',cases:[{lab:'enemigo más cerca del sotavento que el terreno grande: 3+ por dado (dados = ronda)',exp:0,prep:(c)=>{c.spy();c.g.leeward=['bottom','bottom'];c.g.terrain=[{x0:10,x1:16,y0:3,y1:7,large:true}];c.foe.models=[{x:28,y:30,r:.5}];},read:(c)=>c.g._ms-c.g.round*4/6},{lab:'tras usarla, el sotavento pasa a left (sentido horario)',exp:1,prep:(c)=>{c.spy();c.g.leeward=['bottom','bottom'];c.g.terrain=[{x0:10,x1:16,y0:3,y1:7,large:true}];c.foe.models=[{x:28,y:30,r:.5}];},read:(c)=>c.g.leeward[0]==='left'?1:0},{lab:'enemigo más lejos del sotavento que el terreno: no se puede usar',exp:0,prep:(c)=>{c.spy();c.g.leeward=['bottom','bottom'];c.g.terrain=[{x0:10,x1:16,y0:30,y1:34,large:true}];c.foe.models=[{x:28,y:1,r:.5}];},read:(c)=>c.g._ms}]},
  {nn:'24',reg:true,name:'Corruption of the Land',emit:'endTurn',emitArg:{player:0},cases:[{lab:'enemigo a ≤3" del terreno: 4+ ⇒ D3 mortales',exp:1,prep:(c)=>{c.spy();c.g.terrain=[{x0:10,x1:16,y0:3,y1:7}];c.foe.models=[{x:18,y:5,r:.5}];},read:(c)=>c.g._ms},{lab:'enemigo a 4,5" del terreno (fuera de 3")',exp:0,prep:(c)=>{c.spy();c.g.terrain=[{x0:10,x1:16,y0:3,y1:7}];c.foe.models=[{x:21,y:5,r:.5}];},read:(c)=>c.g._ms}]},
  {nn:'08',enh:true,name:'Glimpse the Future',cases:[{lab:'menos de 6 dados: conjuro 7+ (21/36) añade un dado',exp:21/36,prep:(c)=>{c.g.destiny=[[],[]];},read:(c)=>c.g.destiny[0].length},{lab:'valor del dado añadido (media 3,5)',exp:21/36*3.5,prep:(c)=>{c.g.destiny=[[],[]];},read:(c)=>c.g.destiny[0].length?c.g.destiny[0][0]:0},{lab:'ya hay 6 dados: no se puede usar',exp:6,prep:(c)=>{c.g.destiny=[[1,2,3,4,5,6],[]];},read:(c)=>c.g.destiny[0].length}]},
  {nn:'05',unit:'Freeguild Cavalier-Marshal',name:'Decisive Commander',tgtName:'Freeguild Steelhelms',cases:[{lab:'Steelhelms completamente a ≤12": 2+ ⇒ On Your Feet! devuelve D3',exp:5/6*2,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+Math.max(0,10-2*c.R(c.tgt))+c.R(c.tgt));c.slain(c.tgt,8);c._l0=c.tgt.models.length;},read:(c)=>c.tgt.models.length-c._l0},{lab:'solo en parte a ≤12 pulgadas (no completamente)',exp:0,prep:(c)=>{c.pos(c.src,3,3);{const dd=(m,mm)=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r;for(let gp=0;gp<20;gp+=0.1){c.pos(c.tgt,3,3+c.R(c.src)+gp+c.R(c.tgt));if(!c.tgt.models.every(m=>c.src.models.some(mm=>dd(m,mm)<=12))){c.pos(c.tgt,3,3+c.R(c.src)+gp+c.R(c.tgt)+0.1);break;}}}c.tgt.n0=c.tgt.models.length+3;c._l0=c.tgt.models.length;},read:(c)=>c.tgt.models.length-c._l0},{lab:'a >12"',exp:0,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+14+c.R(c.tgt));c.slain(c.tgt,8);c._l0=c.tgt.models.length;},read:(c)=>c.tgt.models.length-c._l0}]},
  {nn:'05',unit:'Freeguild Steelhelms',name:'Consecrate the Land',cases:[{lab:'objetivo controlado y no disputado: 3+ ⇒ consagrado',exp:4/6,prep:(c)=>{c.g.objectives=[{x:10,y:8,r:2,ctrl:0}];c.g.consecrated=[];c.pos(c.src,10,8);},read:(c)=>c.g.consecrated.length},{lab:'objetivo controlado por el rival',exp:0,prep:(c)=>{c.g.objectives=[{x:10,y:8,r:2,ctrl:1}];c.g.consecrated=[];c.pos(c.src,10,8);},read:(c)=>c.g.consecrated.length},{lab:'enemigo disputando el objetivo',exp:0,prep:(c)=>{c.g.objectives=[{x:10,y:8,r:2,ctrl:0}];c.g.consecrated=[];c.pos(c.src,10,8);c.foe.models=[{x:10,y:8,r:.5}];},read:(c)=>c.g.consecrated.length},{lab:'objetivo consagrado pero la unidad no lo disputa: sin ward',exp:0,prep:(c)=>{c.g.objectives=[{x:10,y:8,r:2,ctrl:0}];c.g.consecrated=[c.g.objectives[0]];c.pos(c.src,30,15);},read:(c)=>c.g.wardOf(c.src)===6?1:0},{lab:'WARD 6+ mientras disputan un objetivo consagrado',exp:4/6,prep:(c)=>{c.g.objectives=[{x:10,y:8,r:2,ctrl:0}];c.g.consecrated=[];c.pos(c.src,10,8);},read:(c)=>c.g.wardOf(c.src)===6?1:0}]},
  {nn:'23',enh:true,name:'Gardener of Nurgle',cases:[{lab:'general disputando objetivo sin enemigos: 3+ ⇒ desecrado',exp:4/6,prep:(c)=>{c.g.objectives=[{x:10,y:8,r:2,ctrl:null}];c.g.desecrated=[];c.pos(c.gen,10,8);},read:(c)=>c.g.desecrated.length},{lab:'enemigo disputando el objetivo',exp:0,prep:(c)=>{c.g.objectives=[{x:10,y:8,r:2,ctrl:null}];c.g.desecrated=[];c.pos(c.gen,10,8);c.foe.models=[{x:10,y:8,r:.5}];},read:(c)=>c.g.desecrated.length},{lab:'objetivo desecrado pero el general no lo disputa: sin ward',exp:0,prep:(c)=>{c.g.objectives=[{x:10,y:8,r:2,ctrl:null}];c.g.desecrated=[c.g.objectives[0]];c.pos(c.gen,30,15);},read:(c)=>c.g.wardOf(c.gen)===4?1:0},{lab:'WARD 4+ mientras disputan un objetivo desecrado',exp:4/6,prep:(c)=>{c.g.objectives=[{x:10,y:8,r:2,ctrl:null}];c.g.desecrated=[];c.pos(c.gen,10,8);},read:(c)=>c.g.wardOf(c.gen)===4?1:0}]},
  {nn:'07',name:'Blood Rites',emit:'__noop',tgtAny:true,cases:[{lab:'Blood Rites: repetir la ronda 1 no acumula',exp:1,prep:(c)=>{c.g.rites=[[],[]];c.g.emit('startRound',{round:1});c.g.emit('startRound',{round:1});},read:(c)=>c.g.fx(c.tgt,'run',{}).sum===1?1:0},{lab:'Blood Rites tras la ronda 1',exp:1,prep:(c)=>{c.g.rites=[[],[]];c.g.emit('startRound',{round:1});},read:(c)=>c.g.fx(c.tgt,'run',{}).sum===1&&c.g.fx(c.tgt,'charge',{}).sum===0&&c.g.fx(c.tgt,'hit',{mode:'melee'}).sum===0&&c.g.fx(c.tgt,'hit',{mode:'ranged'}).sum===0&&c.g.fx(c.tgt,'wound',{mode:'melee'}).sum===0&&c.g.fx(c.tgt,'wound',{mode:'ranged'}).sum===0?1:0},{lab:'Blood Rites tras la ronda 2',exp:1,prep:(c)=>{c.g.rites=[[],[]];c.g.emit('startRound',{round:1});c.g.emit('startRound',{round:2});},read:(c)=>c.g.fx(c.tgt,'run',{}).sum===1&&c.g.fx(c.tgt,'charge',{}).sum===1&&c.g.fx(c.tgt,'hit',{mode:'melee'}).sum===0&&c.g.fx(c.tgt,'hit',{mode:'ranged'}).sum===0&&c.g.fx(c.tgt,'wound',{mode:'melee'}).sum===0&&c.g.fx(c.tgt,'wound',{mode:'ranged'}).sum===0?1:0},{lab:'Blood Rites tras la ronda 3',exp:1,prep:(c)=>{c.g.rites=[[],[]];c.g.emit('startRound',{round:1});c.g.emit('startRound',{round:2});c.g.emit('startRound',{round:3});},read:(c)=>c.g.fx(c.tgt,'run',{}).sum===1&&c.g.fx(c.tgt,'charge',{}).sum===1&&c.g.fx(c.tgt,'hit',{mode:'melee'}).sum===1&&c.g.fx(c.tgt,'hit',{mode:'ranged'}).sum===0&&c.g.fx(c.tgt,'wound',{mode:'melee'}).sum===0&&c.g.fx(c.tgt,'wound',{mode:'ranged'}).sum===0?1:0},{lab:'Blood Rites tras la ronda 4',exp:1,prep:(c)=>{c.g.rites=[[],[]];c.g.emit('startRound',{round:1});c.g.emit('startRound',{round:2});c.g.emit('startRound',{round:3});c.g.emit('startRound',{round:4});},read:(c)=>c.g.fx(c.tgt,'run',{}).sum===1&&c.g.fx(c.tgt,'charge',{}).sum===1&&c.g.fx(c.tgt,'hit',{mode:'melee'}).sum===1&&c.g.fx(c.tgt,'hit',{mode:'ranged'}).sum===0&&c.g.fx(c.tgt,'wound',{mode:'melee'}).sum===1&&c.g.fx(c.tgt,'wound',{mode:'ranged'}).sum===0?1:0}]},
  {nn:'24',name:'Cycle of Corruption',emit:'startRound',cases:[{lab:'ronda 1: ciclo 1 con probabilidad 1/4',exp:0.25,prep:(c)=>{c.g.round=1;c.g.cycle=[0,0];},read:(c)=>c.g.cycle[0]==1?1:0},{lab:'ronda 1: ciclo 2 con probabilidad 1/4',exp:0.25,prep:(c)=>{c.g.round=1;c.g.cycle=[0,0];},read:(c)=>c.g.cycle[0]==2?1:0},{lab:'ronda 1: ciclo 3 con probabilidad 1/4',exp:0.25,prep:(c)=>{c.g.round=1;c.g.cycle=[0,0];},read:(c)=>c.g.cycle[0]==3?1:0},{lab:'ronda 1: ciclo 4 con probabilidad 1/4',exp:0.25,prep:(c)=>{c.g.round=1;c.g.cycle=[0,0];},read:(c)=>c.g.cycle[0]==4?1:0},{lab:'ronda 1: el ciclo nunca es 5 ni 6',exp:0,prep:(c)=>{c.g.round=1;c.g.cycle=[0,0];},read:(c)=>c.g.cycle[0]>=5?1:0},{lab:'ronda 2: 1→2',exp:1,prep:(c)=>{c.g.round=2;c.g.cycle=[1,0];},read:(c)=>c.g.cycle[0]===2?1:0},{lab:'ronda 3: 4→1 (vuelve al principio)',exp:1,prep:(c)=>{c.g.round=3;c.g.cycle=[4,0];},read:(c)=>c.g.cycle[0]===1?1:0},{lab:'ronda 4: 2→3',exp:1,prep:(c)=>{c.g.round=4;c.g.cycle=[2,0];},read:(c)=>c.g.cycle[0]===3?1:0}]},
  {nn:'04',reg:true,name:'Savagery Upon Savagery',tgtAny:true,cases:[{lab:'arma enemiga con más Ataques (4>2): +1 Ataques melé a la unidad no HERO',exp:1,prep:(c)=>{c.pos(c.tgt,10,8);c.tgt.weapons=[{n:'m0',k:'melee',a:'2',h:'3+',w:'3+',r:'1',d:'1'},{n:'m1',k:'melee',a:'2',h:'3+',w:'3+',r:'1',d:'1'}];c.foe.weapons=[{n:'F',k:'melee',a:'4',h:'3+',w:'3+',r:'1',d:'1'}];c.tgt.kw=['INFANTRY'];c.foe.models=[{x:c.tgt.models[0].x,y:c.tgt.models[0].y+c.tgt.models[0].r+.9,r:.5}];},read:(c)=>c.g.fx(c.tgt,'atk',{w:{k:'melee'}}).sum},{lab:'superior a ALGUNA arma propia (4>2 aunque 4<6): sí candidata',exp:1,prep:(c)=>{c.pos(c.tgt,10,8);c.tgt.weapons=[{n:'m0',k:'melee',a:'2',h:'3+',w:'3+',r:'1',d:'1'},{n:'m1',k:'melee',a:'6',h:'3+',w:'3+',r:'1',d:'1'}];c.foe.weapons=[{n:'F',k:'melee',a:'4',h:'3+',w:'3+',r:'1',d:'1'}];c.tgt.kw=['INFANTRY'];c.foe.models=[{x:c.tgt.models[0].x,y:c.tgt.models[0].y+c.tgt.models[0].r+.9,r:.5}];},read:(c)=>c.g.fx(c.tgt,'atk',{w:{k:'melee'}}).sum},{lab:'arma enemiga no superior a ninguna (4 vs 4,6): no se usa',exp:0,prep:(c)=>{c.pos(c.tgt,10,8);c.tgt.weapons=[{n:'m0',k:'melee',a:'4',h:'3+',w:'3+',r:'1',d:'1'},{n:'m1',k:'melee',a:'6',h:'3+',w:'3+',r:'1',d:'1'}];c.foe.weapons=[{n:'F',k:'melee',a:'4',h:'3+',w:'3+',r:'1',d:'1'}];c.tgt.kw=['INFANTRY'];c.foe.models=[{x:c.tgt.models[0].x,y:c.tgt.models[0].y+c.tgt.models[0].r+.9,r:.5}];},read:(c)=>c.g.fx(c.tgt,'atk',{w:{k:'melee'}}).sum},{lab:'unidad HERO: D3 Ataques (media 2)',exp:2,prep:(c)=>{c.pos(c.tgt,10,8);c.tgt.weapons=[{n:'m0',k:'melee',a:'2',h:'3+',w:'3+',r:'1',d:'1'}];c.foe.weapons=[{n:'F',k:'melee',a:'9',h:'3+',w:'3+',r:'1',d:'1'}];c.tgt.kw=['HERO'];c.foe.models=[{x:c.tgt.models[0].x,y:c.tgt.models[0].y+c.tgt.models[0].r+.9,r:.5}];},read:(c)=>c.g.fx(c.tgt,'atk',{w:{k:'melee'}}).sum}]},
  {nn:'14',unit:'Snarlboss',name:"Great Snarlin' Howl",tgtAny:true,cases:[{lab:'objetivo a 2,5": 3+ ⇒ +1 Ataques Companion melé del objetivo',exp:4/6,prep:(c)=>{c.own.forEach(u=>{if(u!==c.src&&u!==c.tgt)c.pos(u,30,30);});c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+c.R(c.tgt)+2.5);{const gp=require('../engine/geom.js').unitGap(c.src,c.tgt);c.pos(c.tgt,3,3+c.R(c.src)+c.R(c.tgt)+2.5-(gp-2.5));}},read:(c)=>c.g.fx(c.tgt,'atk',{w:{k:'melee',ab:'Companion'},att:c.tgt}).sum},{lab:'objetivo a 2,5": también la unidad que la usa',exp:4/6,prep:(c)=>{c.own.forEach(u=>{if(u!==c.src&&u!==c.tgt)c.pos(u,30,30);});c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+c.R(c.tgt)+2.5);{const gp=require('../engine/geom.js').unitGap(c.src,c.tgt);c.pos(c.tgt,3,3+c.R(c.src)+c.R(c.tgt)+2.5-(gp-2.5));}},read:(c)=>c.g.fx(c.src,'atk',{w:{k:'melee',ab:'Companion'},att:c.src}).sum},{lab:'arma melé sin Companion: sin bonificación',exp:0,prep:(c)=>{c.own.forEach(u=>{if(u!==c.src&&u!==c.tgt)c.pos(u,30,30);});c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+c.R(c.tgt)+2.5);{const gp=require('../engine/geom.js').unitGap(c.src,c.tgt);c.pos(c.tgt,3,3+c.R(c.src)+c.R(c.tgt)+2.5-(gp-2.5));}},read:(c)=>c.g.fx(c.tgt,'atk',{w:{k:'melee',ab:'-'},att:c.tgt}).sum},{lab:'arma Companion a distancia: sin bonificación',exp:0,prep:(c)=>{c.own.forEach(u=>{if(u!==c.src&&u!==c.tgt)c.pos(u,30,30);});c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+c.R(c.tgt)+2.5);{const gp=require('../engine/geom.js').unitGap(c.src,c.tgt);c.pos(c.tgt,3,3+c.R(c.src)+c.R(c.tgt)+2.5-(gp-2.5));}},read:(c)=>c.g.fx(c.tgt,'atk',{w:{k:'ranged',ab:'Companion'},att:c.tgt}).sum},{lab:'objetivo a 3,5" (fuera de rango de combate): no puede elegirse',exp:0,prep:(c)=>{c.own.forEach(u=>{if(u!==c.src&&u!==c.tgt)c.pos(u,30,30);});c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+c.R(c.tgt)+3.5);{const gp=require('../engine/geom.js').unitGap(c.src,c.tgt);c.pos(c.tgt,3,3+c.R(c.src)+c.R(c.tgt)+3.5-(gp-3.5));}},read:(c)=>c.g.fx(c.tgt,'atk',{w:{k:'melee',ab:'Companion'},att:c.tgt}).sum}]},
  {nn:'05',need:'Ironweld Great Cannon',name:'Ironweld Discipline',cases:[{lab:'3+ ⇒ el cañón dispara (4/6)',exp:4/6,prep:(c)=>{c.g._sh=0;c.g.shootTargets=()=>[c.foe];c.g.doShoot=()=>{c.g._sh++;};},read:(c)=>c.g._sh},{lab:'sin objetivos de disparo: no dispara',exp:0,prep:(c)=>{c.g._sh=0;c.g.shootTargets=()=>[];c.g.doShoot=()=>{c.g._sh++;};},read:(c)=>c.g._sh}]},
  {nn:'44',unit:'Knight-Vexillor',name:'Banner of the Reforged',tgtAny:true,cases:[{lab:'unidad completamente a ≤12": +3 al control',exp:3,prep:(c)=>{c.pos(c.src,3,3);c.tgt.dmg=10;c.pos(c.tgt,3,3+c.R(c.src)+2+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'ctl',{}).sum},{lab:'unidad a >12": sin bonificación',exp:0,prep:(c)=>{c.pos(c.src,3,3);c.tgt.dmg=10;c.pos(c.tgt,3,3+c.R(c.src)+13+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'ctl',{}).sum},{lab:'dura hasta el inicio de tu próximo turno (until nextturn)',exp:1,prep:(c)=>{c.pos(c.src,3,3);c.tgt.dmg=10;c.pos(c.tgt,3,3+c.R(c.src)+2+c.R(c.tgt));},read:(c)=>c.tgt.fx.some(f=>f.k==='ctl'&&f.until==='nextturn')?1:0}]},
  {nn:'03',enh:true,name:'Headhunter',cases:[{lab:'HERO enemigo en combate con el general: STRIKE-FIRST',exp:1,prep:(c)=>{c.pos(c.gen,3,3);c.foe.kw=['HERO'];c.foe.models=[{x:c.gen.models[0].x,y:c.gen.models[0].y+c.gen.models[0].r+.9,r:.5}];},read:(c)=>c.g.fx(c.gen,'sfirst',{}).has?1:0},{lab:'…y todos sus ataques deben apuntar a ese HERO',exp:1,prep:(c)=>{c.pos(c.gen,3,3);c.foe.kw=['HERO'];c.foe.models=[{x:c.gen.models[0].x,y:c.gen.models[0].y+c.gen.models[0].r+.9,r:.5}];},read:(c)=>c.gen._forceTarget===c.foe?1:0},{lab:'enemigo en combate que no es HERO: no se puede usar',exp:0,prep:(c)=>{c.pos(c.gen,3,3);c.foe.kw=['DUMMYKW'];c.foe.models=[{x:c.gen.models[0].x,y:c.gen.models[0].y+c.gen.models[0].r+.9,r:.5}];},read:(c)=>c.g.fx(c.gen,'sfirst',{}).has?1:0},{lab:'HERO fuera de combate (5"): no se puede usar',exp:0,prep:(c)=>{c.pos(c.gen,3,3);c.foe.kw=['HERO'];c.foe.models=[{x:c.gen.models[0].x,y:c.gen.models[0].y+c.gen.models[0].r+5,r:.5}];},read:(c)=>c.g.fx(c.gen,'sfirst',{}).has?1:0}]},
  {nn:'03',name:'Murderlust',ag:{pickUnits:(gg,o,l,n)=>l.slice(0,n),moveDest:(gg,u,d)=>{const q=gg.centroid(u);return {x:q.x,y:q.y+d};}},cases:[{lab:'gasta 1 punto de diezmo de sangre',exp:1,prep:(c)=>{c.g.tithe[0]=2;c.own.forEach((u,i)=>c.pos(u,3+i*4,3));},read:(c)=>c.g.tithe[0]},{lab:'sin puntos de diezmo no se puede usar',exp:0,prep:(c)=>{c.g.tithe[0]=0;c.own.forEach((u,i)=>c.pos(u,3+i*4,3));c.y0=c.own.map(u=>c.g.centroid(u).y);},read:(c)=>c.own.reduce((a,u,i)=>a+(c.g.centroid(u).y-c.y0[i]),0)},{lab:'hasta D3 unidades (media 2)',exp:2,prep:(c)=>{c.g.tithe[0]=2;c.own.forEach((u,i)=>c.pos(u,3+i*4,3));c.y0=c.own.map(u=>c.g.centroid(u).y);},read:(c)=>c.own.filter((u,i)=>c.g.centroid(u).y-c.y0[i]>.01).length},{lab:'cada una mueve D6" (media total 2×3,5 = 7)',exp:7,prep:(c)=>{c.g.tithe[0]=2;c.own.forEach((u,i)=>c.pos(u,3+i*4,3));c.y0=c.own.map(u=>c.g.centroid(u).y);},read:(c)=>c.own.reduce((a,u,i)=>a+(c.g.centroid(u).y-c.y0[i]),0)}]},
  {nn:'04',name:'The Quarry',emit:'startRound',cases:[{lab:'sin presa: se elige un HERO enemigo',exp:1,prep:(c)=>{c.g.units.forEach(u=>{if(u.owner===1&&u!==c.foe)u.kw=u.kw.filter(k=>k!=='HERO');});c.foe.kw=['HERO'];c.g.quarry=[null,null];c.g.agents[0].pickTarget=(gg,x,l)=>l.find(u=>u===c.foe)||l[0];},read:(c)=>c.g.quarry[0]===c.foe?1:0},{lab:'presa viva: no se cambia',exp:1,prep:(c)=>{c.g.units.forEach(u=>{if(u.owner===1&&u!==c.foe)u.kw=u.kw.filter(k=>k!=='HERO');});c.foe.kw=['HERO'];c.dm={destroyed:false};c.g.quarry=[c.dm,null];},read:(c)=>c.g.quarry[0]===c.dm?1:0},{lab:'presa destruida: se elige otra',exp:1,prep:(c)=>{c.g.units.forEach(u=>{if(u.owner===1&&u!==c.foe)u.kw=u.kw.filter(k=>k!=='HERO');});c.foe.kw=['HERO'];c.g.quarry=[{destroyed:true},null];c.g.agents[0].pickTarget=(gg,x,l)=>l.find(u=>u===c.foe)||l[0];},read:(c)=>c.g.quarry[0]===c.foe?1:0},{lab:'sin HERO enemigos: sin presa',exp:1,prep:(c)=>{c.g.units.forEach(u=>{if(u.owner===1)u.kw=u.kw.filter(k=>k!=='HERO');});c.g.quarry=[null,null];},read:(c)=>c.g.quarry[0]===null?1:0}]},
  {nn:'04',name:'Blood-Drenched',emit:'endTurn',cases:[{lab:'unidad que mató modelos con FIGHT este turno: Crit (Mortal) en melé',exp:1,prep:(c)=>{c.g._bdTurn=undefined;c.own.forEach(u=>{u._slewTurn=null;u.bloodDrenched=false;});c.tgt.weapons=[{n:'m',k:'melee',a:'2',h:'3+',w:'3+',r:'0',d:'1',ab:'-'}];c.tgt._slewTurn=c.g.round+'.'+c.g.turn;c.g.agents[0].decide=()=>true;c.g.agents[0].pickUnits=(gg,o,l)=>[l.find(u=>u===c.tgt)||l[0]];},read:(c)=>c.tgt.weapons[0].ab.includes('Crit (Mortal)')?1:0},{lab:'mató en otro turno: no puede',exp:0,prep:(c)=>{c.g._bdTurn=undefined;c.own.forEach(u=>{u._slewTurn=null;u.bloodDrenched=false;});c.tgt.weapons=[{n:'m',k:'melee',a:'2',h:'3+',w:'3+',r:'0',d:'1',ab:'-'}];c.tgt._slewTurn='1.1';c.g.agents[0].decide=()=>true;c.g.agents[0].pickUnits=(gg,o,l)=>[l.find(u=>u===c.tgt)||l[0]];},read:(c)=>c.tgt.weapons[0].ab.includes('Crit (Mortal)')?1:0},{lab:'una vez por turno: dos candidatas, solo una lo recibe',exp:1,prep:(c)=>{c.g._bdTurn=undefined;c.own.forEach(u=>{u._slewTurn=c.g.round+'.'+c.g.turn;u.bloodDrenched=false;u.weapons=[{n:'m',k:'melee',a:'2',h:'3+',w:'3+',r:'0',d:'1',ab:'-'}];});c.g.agents[0].decide=()=>true;c.g.agents[0].pickUnits=(gg,o,l)=>[l[0]];},read:(c)=>{c.g.emit('endTurn',{});return c.own.filter(u=>u.weapons[0].ab.includes('Crit (Mortal)')).length;}},{lab:'el jugador decide no usarla',exp:0,prep:(c)=>{c.g._bdTurn=undefined;c.own.forEach(u=>{u._slewTurn=null;u.bloodDrenched=false;});c.tgt.weapons=[{n:'m',k:'melee',a:'2',h:'3+',w:'3+',r:'0',d:'1',ab:'-'}];c.tgt._slewTurn=c.g.round+'.'+c.g.turn;c.g.agents[0].decide=()=>false;},read:(c)=>c.tgt.weapons[0].ab.includes('Crit (Mortal)')?1:0}]},
  {nn:'04',enh:true,name:'Sustained by Gore',emit:'endTurn',cases:[{lab:'el general causó daño con ataques de combate este turno: cura 1',exp:1,prep:(c)=>{c.gen.dmg=5;c.g._genDmg=c.g.round+'.'+c.g.turn;},read:(c)=>5-c.gen.dmg},{lab:'sin daño causado este turno: no cura',exp:0,prep:(c)=>{c.gen.dmg=5;c.g._genDmg='1.1';},read:(c)=>5-c.gen.dmg}]},
  {nn:'04',enh:true,name:'Killing Pounce',cases:[{lab:'con presa: +1 dado de carga al cargar contra la presa',exp:1,prep:(c)=>{c.g.quarry=[c.foe,null];},read:(c)=>c.g.fx(c.gen,'chargeDice',{target:c.foe}).sum},{lab:'…pero no al cargar contra otra unidad',exp:0,prep:(c)=>{c.g.quarry=[c.foe,null];},read:(c)=>c.g.fx(c.gen,'chargeDice',{target:c.tgt}).sum},{lab:'sin presa no se puede usar',exp:0,prep:(c)=>{c.g.quarry=[null,null];},read:(c)=>c.g.fx(c.gen,'chargeDice',{target:null}).sum+c.g.fx(c.gen,'chargeDice',{target:c.foe}).sum}]},
  {nn:'05',name:"The Officar's Order",emit:'startRound',cases:[{lab:'al inicio de la ronda llama a la gestión de cartas del Officar (1 vez)',exp:1,prep:(c)=>{c.g._of=0;c.g.cards={officar:(o)=>{c.g._of++;c.g._ofo=o;}};},read:(c)=>c.g._of},{lab:'también en la ronda 1',exp:1,prep:(c)=>{c.g._of=0;c.g.cards={officar:(o)=>{c.g._of++;}};},read:(c)=>{c.g._of=0;c.g.round=1;c.g.emit('startRound',{round:1});return c.g._of;}},{lab:'…para su propio dueño',exp:1,prep:(c)=>{c.g._of=0;c.g._ofo=-1;c.g.cards={officar:(o)=>{c.g._of++;c.g._ofo=o;}};},read:(c)=>c.g._ofo===0?1:0}]},
  {nn:'06',enh:true,name:'Adept Tactician',cases:[{lab:'2 Freeguild Fusiliers destruidos: 1 unidad de reemplazo de 10 modelos',exp:1,prep:(c)=>{c.g.units=c.g.units.filter(u=>!u.replacement);c.own.forEach(u=>{u.replaced=false;});const d=c.own.filter(u=>u!==c.gen).slice(0,2);c._nm=d.map(u=>u.name);d.forEach(u=>{u.name='Freeguild Fusiliers';u.destroyed=true;});c._d=d;},read:(c)=>{const r=c.g.units.filter(u=>u.owner===0&&u.replacement).length;c._d.forEach((u,i)=>{u.name=c._nm[i];u.destroyed=false;});return r;}},{lab:'…con 10 modelos',exp:10,prep:(c)=>{c.g.units=c.g.units.filter(u=>!u.replacement);c.own.forEach(u=>{u.replaced=false;});const d=c.own.filter(u=>u!==c.gen).slice(0,2);c._nm=d.map(u=>u.name);d.forEach(u=>{u.name='Freeguild Fusiliers';u.destroyed=true;});c._d=d;},read:(c)=>{const r=c.g.units.find(u=>u.owner===0&&u.replacement);c._d.forEach((u,i)=>{u.name=c._nm[i];u.destroyed=false;});return r?r.models.length:0;}},{lab:'enemigo cubriendo todo el campo (ninguna posición a >6"): no hay reemplazo',exp:0,prep:(c)=>{c.g.units=c.g.units.filter(u=>!u.replacement);c.own.forEach(u=>{u.replaced=false;});const d=c.own.filter(u=>u!==c.gen).slice(0,2);c._nm=d.map(u=>u.name);d.forEach(u=>{u.name='Freeguild Fusiliers';u.destroyed=true;});c._d=d;c.foe.models=[];for(let x=0;x<=30;x+=7)for(let y=0;y<=22;y+=7)c.foe.models.push({x,y,r:.5});},read:(c)=>{const r=c.g.units.filter(u=>u.owner===0&&u.replacement).length;c._d.forEach((u,i)=>{u.name=c._nm[i];u.destroyed=false;});return r;}},{lab:'solo 1 destruido: no se puede usar',exp:0,prep:(c)=>{c.g.units=c.g.units.filter(u=>!u.replacement);c.own.forEach(u=>{u.replaced=false;});const d=c.own.filter(u=>u!==c.gen).slice(0,1);c._nm=d.map(u=>u.name);d.forEach(u=>{u.name='Freeguild Fusiliers';u.destroyed=true;});c._d=d;},read:(c)=>{const r=c.g.units.filter(u=>u.owner===0&&u.replacement).length;c._d.forEach((u,i)=>{u.name=c._nm[i];u.destroyed=false;});return r;}}]},
  {nn:'06',unit:'Alchemite War Forger',name:'Blazing Weapons',tgtAny:true,cases:[{lab:'conjuro 6+ (26/36): armas de melé con Crit (Mortal)',exp:26/36,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+3+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'critMortal',{w:{k:'melee'}}).has?1:0},{lab:'armas a distancia: no',exp:0,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+3+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'critMortal',{w:{k:'ranged'}}).has?1:0},{lab:'unidad no completamente a ≤12"',exp:0,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+14+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'critMortal',{w:{k:'melee'}}).has?1:0},{lab:'hasta el inicio de tu próximo turno',exp:26/36,prep:(c)=>{c.pos(c.src,3,3);c.pos(c.tgt,3,3+c.R(c.src)+3+c.R(c.tgt));},read:(c)=>c.tgt.fx.some(f=>f.k==='critMortal'&&f.until==='nextturn')?1:0}]},
  {nn:'06',unit:'Freeguild Fusiliers',name:"Can't Stop",tgtAny:true,cases:[{lab:'pasa su ficha de Blackpowder Squire a otra unidad Fusiliers',exp:1,prep:(c)=>{c._nm=c.tgt.name;c.tgt.name='Freeguild Fusiliers';c.src.tokens=c.src.tokens||{};c.tgt.tokens=c.tgt.tokens||{};c.src.tokens.squire=1;c.tgt.tokens.squire=0;},read:(c)=>{c.tgt.name=c._nm;return c.tgt.tokens.squire;}},{lab:'…y la pierde',exp:0,prep:(c)=>{c._nm=c.tgt.name;c.tgt.name='Freeguild Fusiliers';c.src.tokens=c.src.tokens||{};c.tgt.tokens=c.tgt.tokens||{};c.src.tokens.squire=1;c.tgt.tokens.squire=0;},read:(c)=>{c.tgt.name=c._nm;return c.src.tokens.squire;}},{lab:'sin ficha: no pasa nada',exp:0,prep:(c)=>{c._nm=c.tgt.name;c.tgt.name='Freeguild Fusiliers';c.src.tokens=c.src.tokens||{};c.tgt.tokens=c.tgt.tokens||{};c.src.tokens.squire=0;c.tgt.tokens.squire=0;},read:(c)=>{c.tgt.name=c._nm;return c.tgt.tokens.squire;}}]},
  {nn:'07',reg:true,name:'Murderous Epiphany',cases:[{lab:'todos ganan ya el Rito de Sangre de la ronda siguiente',exp:1,prep:(c)=>{c.g.round=2;c.g.rites[0]=[];},read:(c)=>c.g.rites[0].includes(3)?1:0},{lab:'…solo ese (1 rito)',exp:1,prep:(c)=>{c.g.round=2;c.g.rites[0]=[];},read:(c)=>c.g.rites[0].length},{lab:'en la ronda 4 no se puede usar',exp:0,prep:(c)=>{c.g.round=4;c.g.rites[0]=[];},read:(c)=>c.g.rites[0].length}]},
  {nn:'07',enh:true,name:'Flask of Shademist',cases:[{lab:'unidad completamente a ≤12" del general: -1 al impactar contra ella',exp:-1,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+3+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'hit_against',{}).sum},{lab:'unidad a >12": sin efecto',exp:0,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+14+c.R(c.tgt));},read:(c)=>c.g.fx(c.tgt,'hit_against',{}).sum},{lab:'dura hasta el final de la fase',exp:1,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+3+c.R(c.tgt));},read:(c)=>c.tgt.fx.some(f=>f.k==='hit_against'&&f.until==='phase')?1:0}]},
  {nn:'09',name:'Predict the Future',cases:[{lab:'mira hasta 3 cartas del mazo de tácticas',exp:3,prep:(c)=>{c.g._pn=0;c.g.cards={predict:(o,n)=>{c.g._pn=n;}};},read:(c)=>c.g._pn},{lab:'para su propio dueño',exp:1,prep:(c)=>{c.g._po=-1;c.g.cards={predict:(o,n)=>{c.g._po=o;}};},read:(c)=>c.g._po===0?1:0}]},
  {nn:'09',name:'Cheat Destiny',emit:'commandUsed',emitArg:{player:0,card:'K1'},cases:[{lab:'en vez de descartarla, la carta vuelve al fondo del mazo',exp:1,prep:(c)=>{c.g._tb=null;c.g.agents[0].decide=()=>true;c.g.cards={toBottom:(o,card)=>{c.g._tb=[o,card];}};},read:(c)=>c.g._tb&&c.g._tb[0]===0&&c.g._tb[1]==='K1'?1:0},{lab:'el jugador decide no usarla',exp:0,prep:(c)=>{c.g._tb=null;c.g.agents[0].decide=()=>false;c.g.cards={toBottom:(o,card)=>{c.g._tb=[o,card];}};},read:(c)=>c.g._tb?1:0}]},
  {nn:'09',name:'Cheat Destiny',emit:'commandUsed',emitArg:{player:1,card:'K1'},cases:[{lab:'comando del rival: no se aplica',exp:0,prep:(c)=>{c.g._tb=null;c.g.agents[0].decide=()=>true;c.g.cards={toBottom:(o,card)=>{c.g._tb=[o,card];}};},read:(c)=>c.g._tb?1:0}]},
  {nn:'09',unit:'Tzaangor Shaman',name:'Mutative Aura',ag:{pickTarget:(gg,u,l)=>l.find(x=>x.name==='Foe')||l[0]},cases:[{lab:'objetivo visible a 10": conjuro 7+ (21/36)',exp:21/36,prep:(c)=>{c.pos(c.src,3,3);c.foe.models=[{x:3,y:3+c.R(c.src)+10,r:.5}];},read:(c)=>c.g.fx(c.foe,'mutativeAura',{}).has?1:0},{lab:'objetivo a 20" (>18"): no',exp:0,prep:(c)=>{c.pos(c.src,3,3);c.foe.models=[{x:3,y:3+c.R(c.src)+20,r:.5}];},read:(c)=>c.g.fx(c.foe,'mutativeAura',{}).has?1:0},{lab:'dura hasta el inicio de tu próximo turno',exp:21/36,prep:(c)=>{c.pos(c.src,3,3);c.foe.models=[{x:3,y:3+c.R(c.src)+10,r:.5}];},read:(c)=>c.foe.fx.some(f=>f.k==='mutativeAura'&&f.until==='nextturn')?1:0}]},
  {nn:'09',enh:true,name:'Fold Reality',tgtAny:true,cases:[{lab:'conjuro 6+ (26/36): la unidad se recoloca',exp:26/36,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+8+c.R(c.tgt));c.foe.models=[{x:28,y:20.5,r:.5}];c.p0=c.g.centroid(c.tgt);},read:(c)=>{const q=c.g.centroid(c.tgt);return Math.hypot(q.x-c.p0.x,q.y-c.p0.y)>.05?1:0;}},{lab:'siempre queda completamente a ≤12" del general',exp:1,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+8+c.R(c.tgt));c.foe.models=[{x:28,y:20.5,r:.5}];},read:(c)=>c.tgt.models.every(m=>c.gen.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=12))?1:0},{lab:'…y a más de 6" de todos los enemigos (enemigo a 8" del general)',exp:1,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+8+c.R(c.tgt));c.foe.models=[{x:3+c.R(c.gen)+8,y:3,r:.5}];},read:(c)=>c.tgt.models.every(m=>Math.hypot(m.x-c.foe.models[0].x,m.y-c.foe.models[0].y)-m.r-.5>6)?1:0},{lab:'anillo de enemigos a 19": nunca a ≤6" de ninguno',exp:1,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+8+c.R(c.tgt));c.p1=c.g.centroid(c.tgt);const g0=c.g.centroid(c.gen);c.foe.models=Array.from({length:60},(_,i)=>({x:g0.x+19*Math.cos(i*Math.PI/30),y:g0.y+19*Math.sin(i*Math.PI/30),r:.5}));},read:(c)=>{const q=c.g.centroid(c.tgt);if(Math.hypot(q.x-c.p1.x,q.y-c.p1.y)<.05)return 1;return c.tgt.models.every(m=>c.foe.models.every(f=>Math.hypot(m.x-f.x,m.y-f.y)-m.r-f.r>6))?1:0;}},{lab:'anillo a 19": sigue completamente a ≤12" del general',exp:1,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+8+c.R(c.tgt));const g0=c.g.centroid(c.gen);c.foe.models=Array.from({length:60},(_,i)=>({x:g0.x+19*Math.cos(i*Math.PI/30),y:g0.y+19*Math.sin(i*Math.PI/30),r:.5}));},read:(c)=>c.tgt.models.every(m=>c.gen.models.some(mm=>Math.hypot(m.x-mm.x,m.y-mm.y)-m.r-mm.r<=12))?1:0},{lab:'unidad a >12" del general: no se puede elegir',exp:0,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+14+c.R(c.tgt));c.foe.models=[{x:28,y:20.5,r:.5}];c.p0=c.g.centroid(c.tgt);},read:(c)=>{const q=c.g.centroid(c.tgt);return Math.hypot(q.x-c.p0.x,q.y-c.p0.y)>.05?1:0;}}]},
  {nn:'09',enh:true,name:'Mutagenic Sorcery',emit:'endTurn',cases:[{lab:'D3: 2+ (2/3) devuelve 1 modelo a los Tzaangors',exp:2/3,prep:(c)=>{c._nm=c.tgt.name;c.tgt.name='Tzaangors';c.pos(c.gen,3,3);c.pos(c.tgt,15,15);c.foe.models=[{x:c.tgt.models[0].x,y:c.tgt.models[0].y+c.tgt.models[0].r+.9,r:.5}];c.foe.models=[{x:3,y:3+c.R(c.gen)+6,r:.5}];c.pos(c.tgt,3,3+c.R(c.gen)+6+c.tgt.models[0].r+1.2);msPrep(c);c.g.agents[0].decide=()=>true;c.g.agents[0].pickTarget=()=>c.foe;c.g.agents[0].pickUnits=()=>[c.tgt];},read:(c)=>{c.tgt.name=c._nm;return c.tgt.models.length-c.l0;}},{lab:'daño mortal = el dado (media (2+3)/3 = 5/3)',exp:5/3,prep:(c)=>{c._nm=c.tgt.name;c.tgt.name='Tzaangors';c.pos(c.gen,3,3);c.foe.models=[{x:3,y:3+c.R(c.gen)+6,r:.5}];c.pos(c.tgt,3,3+c.R(c.gen)+6+c.tgt.models[0].r+1.2);msPrep(c);c.g.agents[0].decide=()=>true;c.g.agents[0].pickTarget=()=>c.foe;c.g.agents[0].pickUnits=()=>[c.tgt];msSpy(c);},read:(c)=>{c.tgt.name=c._nm;return c.g._ms||0;}},{lab:'enemigo visible a 13" del general (>12"): no se elige',exp:0,prep:(c)=>{c.pos(c.gen,3,3);c.foe.models=[{x:3,y:3+c.R(c.gen)+13,r:.5}];c.pos(c.tgt,3,3+c.R(c.gen)+13+c.tgt.models[0].r+1.2);c._nm=c.tgt.name;c.tgt.name='Tzaangors';msPrep(c);c.g.agents[0].decide=()=>true;c.g.agents[0].pickTarget=()=>c.foe;msSpy(c);},read:(c)=>{c.tgt.name=c._nm;return c.g._ms||0;}},{lab:'sin Tzaangors en combate con el objetivo: nada',exp:0,prep:(c)=>{c.pos(c.gen,3,3);c.foe.models=[{x:3,y:3+c.R(c.gen)+6,r:.5}];c.pos(c.tgt,15,15);c.g.agents[0].decide=()=>true;c.g.agents[0].pickTarget=()=>c.foe;msSpy(c);},read:(c)=>c.g._ms||0}]},
  {nn:'10',name:'Summon Loyal Subjects',ag:{choose:(gg,n,l)=>l[0]},cases:[{lab:'3 puntos: 1 al Cryptguard y 2 a los Morbheg Knights (2 modelos devueltos)',exp:2,prep:(c)=>{slsPrep(c,3);},read:(c)=>slsRead(c)},{lab:'3 puntos: quedan 0',exp:0,prep:(c)=>{slsPrep(c,3);},read:(c)=>{slsRead(c);return c.gen.tokens.deeds;}},{lab:'1 punto solo da para Cryptguard (1)',exp:1,prep:(c)=>{slsPrep(c,1);},read:(c)=>slsRead(c)},{lab:'unidades a 9,5" (>9"): nada',exp:0,prep:(c)=>{slsPrep(c,3,9.5);},read:(c)=>slsRead(c)},{lab:'unidades a >9": nada',exp:0,prep:(c)=>{slsPrep(c,3,14);},read:(c)=>slsRead(c)}]},
  {nn:'11',name:'Delusions and Madness',emit:'noop',cases:[{lab:'ronda 2: 4+ (1/2) mantiene la misma ilusión',exp:.5,prep:(c)=>{c.g._lucid=false;c.g.agents[0].choose=(gg,nm,l)=>l[0];c.g.emit('startRound',{round:1});c._d1=c.g.delusion[0];c.g.agents[0].decide=()=>false; c.g.emit('startRound',{round:2});},read:(c)=>c.g.delusion[0]===c._d1?1:0},{lab:'ronda 1: elige una ilusión (no vacía)',exp:1,prep:(c)=>{c.g.agents[0].choose=(gg,nm,l)=>l[0];c.g.delusion[0]=null;c.g.emit('startRound',{round:1});},read:(c)=>c.g.delusion[0]?1:0}]},
  {nn:'11',enh:true,name:'Almost Lucid',emit:'noop',cases:[{lab:'repite si sale <4: mantiene con 1/2+1/2·1/2 = 3/4',exp:.75,prep:(c)=>{c.g._lucid=false;c.g.agents[0].choose=(gg,nm,l)=>l[0];c.g.emit('startRound',{round:1});c._d1=c.g.delusion[0];c.g.agents[0].decide=(gg,nm,i)=>nm==='Almost Lucid'?i.r<4:true; c.g.emit('startRound',{round:2});},read:(c)=>c.g.delusion[0]===c._d1?1:0},{lab:'una sola vez por batalla (2 rondas: 1 consulta)',exp:1,prep:(c)=>{c.g._lucid=false;c._q=0;c.g.agents[0].choose=(gg,nm,l)=>l[0];c.g.agents[0].decide=(gg,nm)=>{if(nm==='Almost Lucid')c._q++;return true;};c.g.emit('startRound',{round:1});c.g.emit('startRound',{round:2});c.g.emit('startRound',{round:3});},read:(c)=>c._q}]},
  {nn:'11',unit:'Royal Beastflayers',name:'Lie of the Land',n:60,cases:[{lab:'pegada al borde (≤6") y fuera de combate: se recoloca en otro borde',exp:1,prep:(c)=>{c.pos(c.src,3,3);c.foe.models=[{x:28,y:20.5,r:.5}];c.p0=c.g.centroid(c.src);},read:(c)=>{const q=c.g.centroid(c.src);return Math.hypot(q.x-c.p0.x,q.y-c.p0.y)>.05?1:0;}},{lab:'tras moverse sigue completamente a ≤6" de un borde',exp:1,prep:(c)=>{c.pos(c.src,3,3);c.foe.models=[{x:28,y:20.5,r:.5}];},read:(c)=>c.src.models.every(m=>Math.min(m.x,m.y,c.g.W-m.x,c.g.H-m.y)-m.r<=6)?1:0},{lab:'…y a >6" de todo enemigo (enemigo cerca de la unidad)',exp:1,prep:(c)=>{c.pos(c.src,3,3);c.foe.models=[{x:3,y:3+c.R(c.src)+5,r:.5}];c.p0=c.g.centroid(c.src);},read:(c)=>{const q=c.g.centroid(c.src);if(Math.hypot(q.x-c.p0.x,q.y-c.p0.y)<.05)return 0;return c.src.models.every(m=>Math.hypot(m.x-c.foe.models[0].x,m.y-c.foe.models[0].y)-m.r-.5>6)?1:0;}},{lab:'en el centro del tablero (no a ≤6" del borde): no se mueve',exp:0,prep:(c)=>{c.pos(c.src,15,11);c.foe.models=[{x:28,y:20.5,r:.5}];c.p0=c.g.centroid(c.src);},read:(c)=>{const q=c.g.centroid(c.src);return Math.hypot(q.x-c.p0.x,q.y-c.p0.y)>.05?1:0;}},{lab:'a 6,5" del borde (>6"): no se mueve',exp:0,prep:(c)=>{const r=c.src.models[0].r;c.src.models=[{x:6.5+r,y:11,r}];c.foe.models=[{x:28,y:20.5,r:.5}];c.p0=c.g.centroid(c.src);},read:(c)=>{const q=c.g.centroid(c.src);return Math.hypot(q.x-c.p0.x,q.y-c.p0.y)>.05?1:0;}},{lab:'a 5,5" del borde (≤6"): sí se mueve',exp:1,prep:(c)=>{const r=c.src.models[0].r;c.src.models=[{x:5.5+r,y:11,r}];c.foe.models=[{x:28,y:20.5,r:.5}];c.p0=c.g.centroid(c.src);},read:(c)=>{const q=c.g.centroid(c.src);return Math.hypot(q.x-c.p0.x,q.y-c.p0.y)>.05?1:0;}},{lab:'en combate: no se mueve',exp:0,prep:(c)=>{c.pos(c.src,3,3);c.foe.models=[{x:3,y:3+c.R(c.src)+.8,r:.5}];c.p0=c.g.centroid(c.src);},read:(c)=>{const q=c.g.centroid(c.src);return Math.hypot(q.x-c.p0.x,q.y-c.p0.y)>.05?1:0;}}]},
  {nn:'11',unit:'Crypt Flayers',name:'Unholy Chorus',cases:[{lab:'daño asignado 2+3 en disparo: control −5',exp:-5,prep:(c)=>{c.foe._chorus=null;c.foe._chorusT=null;c.pos(c.src,3,3);c.foe.models=[{x:3,y:3+c.R(c.src)+8,r:.5}];c.g.phase='shooting';c.g.emit('damaged',{unit:c.foe,src:c.src,n:2});c.g.emit('damaged',{unit:c.foe,src:c.src,n:3});},read:(c)=>c.g.fx(c.foe,'ctl',{}).sum},{lab:'daño en fase de combate: no cuenta',exp:0,prep:(c)=>{c.foe._chorus=null;c.foe._chorusT=null;c.pos(c.src,3,3);c.foe.models=[{x:3,y:3+c.R(c.src)+8,r:.5}];c.g.phase='combat';c.g.emit('damaged',{unit:c.foe,src:c.src,n:4});c.g.phase='shooting';},read:(c)=>c.g.fx(c.foe,'ctl',{}).sum},{lab:'objetivo a >10": nada',exp:0,prep:(c)=>{c.foe._chorus=null;c.foe._chorusT=null;c.pos(c.src,3,3);c.foe.models=[{x:3,y:3+c.R(c.src)+11,r:.5}];c.g.phase='shooting';c.g.emit('damaged',{unit:c.foe,src:c.src,n:4});},read:(c)=>c.g.fx(c.foe,'ctl',{}).sum},{lab:'daño de otra unidad: no cuenta',exp:0,prep:(c)=>{c.foe._chorus=null;c.foe._chorusT=null;c.pos(c.src,3,3);c.foe.models=[{x:3,y:3+c.R(c.src)+8,r:.5}];c.g.phase='shooting';c.g.emit('damaged',{unit:c.foe,src:c.gen===c.src?c.own[1]:c.gen,n:4});},read:(c)=>c.g.fx(c.foe,'ctl',{}).sum}]},
  {nn:'11',enh:true,name:'Companion of the Hunt',emit:'endTurn',cases:[{lab:'general fuera de combate: mueve 3"',exp:3,prep:(c)=>{c.pos(c.gen,10,10);c.foe.models=[{x:28,y:20.5,r:.5}];c.p0=c.g.centroid(c.gen);c.g.agents[0].moveDest=(gg,x,d)=>{const q=gg.centroid(x);return {x:q.x+10,y:q.y};};},read:(c)=>{const q=c.g.centroid(c.gen);return Math.hypot(q.x-c.p0.x,q.y-c.p0.y);}},{lab:'en combate: no mueve',exp:0,prep:(c)=>{c.pos(c.gen,10,10);c.foe.models=[{x:10,y:10+c.R(c.gen)+.7,r:.5}];c.p0=c.g.centroid(c.gen);c.g.agents[0].moveDest=(gg,x,d)=>{const q=gg.centroid(x);return {x:q.x+10,y:q.y};};},read:(c)=>{const q=c.g.centroid(c.gen);return Math.hypot(q.x-c.p0.x,q.y-c.p0.y);}},{lab:'nunca acaba en combate (enemigo en la trayectoria)',exp:0,prep:(c)=>{c.pos(c.gen,10,10);c.foe.models=[{x:10+c.R(c.gen)+5,y:10,r:.5}];c.g.agents[0].moveDest=(gg,x,d)=>{const q=gg.centroid(x);return {x:q.x+10,y:q.y};};},read:(c)=>c.g.inCombat(c.gen)?1:0}]},
  {nn:'11',enh:true,name:'A Worthy Challenge',cases:[{lab:'acepta: ambos solo pueden atacarse entre sí',exp:1,prep:(c)=>{c.pos(c.gen,10,10);c.foe.models=[{x:10,y:10+c.R(c.gen)+.7,r:.5}];c.foe.n0=2;c.gen._forceTarget=null;c.foe._forceTarget=null;c.g.agents[1].decide=()=>true;},read:(c)=>c.gen._forceTarget===c.foe&&c.foe._forceTarget===c.gen?1:0},{lab:'rehúsa: el objetivo tiene STRIKE-LAST',exp:1,prep:(c)=>{c.pos(c.gen,10,10);c.foe.models=[{x:10,y:10+c.R(c.gen)+.7,r:.5}];c.foe.n0=2;c.gen._forceTarget=null;c.foe._forceTarget=null;c.g.agents[1].decide=()=>false;},read:(c)=>c.g.fx(c.foe,'slast',{}).has&&!c.gen._forceTarget?1:0},{lab:'rehúsa: no hay obligación de atacarse',exp:0,prep:(c)=>{c.pos(c.gen,10,10);c.foe.models=[{x:10,y:10+c.R(c.gen)+.7,r:.5}];c.foe.n0=2;c.gen._forceTarget=null;c.foe._forceTarget=null;c.g.agents[1].decide=()=>false;},read:(c)=>c.gen._forceTarget?1:0},{lab:'enemigo que empezó con 4 modelos: no se puede elegir',exp:0,prep:(c)=>{c.pos(c.gen,10,10);c.foe.models=[{x:10,y:10+c.R(c.gen)+.7,r:.5}];c.foe.n0=4;c.gen._forceTarget=null;c.foe._forceTarget=null;c.g.agents[1].decide=()=>true;},read:(c)=>c.gen._forceTarget||c.g.fx(c.foe,'slast',{}).has?1:0},{lab:'enemigo que no está en combate: no se puede elegir',exp:0,prep:(c)=>{c.pos(c.gen,10,10);c.foe.models=[{x:10,y:10+c.R(c.gen)+8,r:.5}];c.foe.n0=2;c.gen._forceTarget=null;c.foe._forceTarget=null;c.g.agents[1].decide=()=>true;},read:(c)=>c.gen._forceTarget||c.g.fx(c.foe,'slast',{}).has?1:0}]},
  {nn:'12',name:'Awaken the Runes',emit:'noop',cases:[{lab:'Rune of Fury: +1 impactar cuerpo a cuerpo',exp:1,prep:(c)=>{runePrep(c,'Rune of Fury','hit',{mode:'melee'});},read:(c)=>c.g.fx(c.src,'hit',{mode:'melee'}).sum-c._b},{lab:'Rune of Fury: +1 Ataques arma cuerpo a cuerpo (mejorado, 1/6)',exp:1/6,prep:(c)=>{runePrep(c,'Rune of Fury','atk',{w:{k:'melee'}});},read:(c)=>c.g.fx(c.src,'atk',{w:{k:'melee'}}).sum-c._b},{lab:'Rune of Searing Heat: +1 Perforación',exp:1,prep:(c)=>{runePrep(c,'Rune of Searing Heat','rend',{w:{k:'melee'}});},read:(c)=>c.g.fx(c.src,'rend',{w:{k:'melee'}}).sum-c._b},{lab:'Rune of Searing Heat: +1 Daño (mejorado, 1/6)',exp:1/6,prep:(c)=>{runePrep(c,'Rune of Searing Heat','dmg',{w:{k:'melee'}});},read:(c)=>c.g.fx(c.src,'dmg',{w:{k:'melee'}}).sum-c._b},{lab:'Rune of Fiery Determination: ward 5 (+Δ)',exp:5,prep:(c)=>{runePrep(c,'Rune of Fiery Determination','ward',{});},read:(c)=>c.g.fx(c.src,'ward',{}).sum-c._b},{lab:'Rune of Fiery Determination: +1 salvación (mejorado, 1/6)',exp:1/6,prep:(c)=>{runePrep(c,'Rune of Fiery Determination','save',{});},read:(c)=>c.g.fx(c.src,'save',{}).sum-c._b},{lab:'Rune of Relentless Zeal: +2 Movimiento',exp:2,prep:(c)=>{runePrep(c,'Rune of Relentless Zeal','move',{});},read:(c)=>c.g.fx(c.src,'move',{}).sum-c._b},{lab:'Rune of Relentless Zeal: +2 cargas (mejorado, 1/6)',exp:2/6,prep:(c)=>{runePrep(c,'Rune of Relentless Zeal','charge',{});},read:(c)=>c.g.fx(c.src,'charge',{}).sum-c._b},{lab:'el rival no recibe el efecto',exp:0,prep:(c)=>{runePrep(c,'Rune of Fury');},read:(c)=>c.g.fx(c.foe,'hit',{mode:'melee'}).sum},{lab:'una vez por ronda: solo 1 consulta en 2 turnos de la misma ronda',exp:1,prep:(c)=>{runePrep(c,'Rune of Fury');c._q=0;c.g.agents[0].choose=(gg,nm,l)=>{if(nm==='Awaken the Runes')c._q++;return l[0];};c.g.runes[0]={};c.g._runeRound=[0,0];c.g.emit('startTurn',{player:0});c.g.emit('startTurn',{player:0});},read:(c)=>c._q},{lab:'cada runa solo una vez por batalla (la ofrecida desaparece)',exp:1,prep:(c)=>{c.g.runes[0]={};c.g._runeRound=[0,0];c.g._rune=[null,null];c.g.agents[0].choose=(gg,nm,l)=>l.find(x=>x==='Rune of Fury')||l[0];c.g.round=3;c.g.emit('startTurn',{player:0});c.g.round=4;c._offered=null;c.g.agents[0].choose=(gg,nm,l)=>{c._offered=l.slice();return l[0];};c.g.emit('startTurn',{player:0});},read:(c)=>c._offered&&!c._offered.includes('Rune of Fury')?1:0},{lab:'el efecto termina al inicio de tu siguiente turno (fx hasta nextturn)',exp:1,prep:(c)=>{runePrep(c,'Rune of Fury');},read:(c)=>c.src.fx.filter(f=>f.k==='hit').every(f=>f.until==='nextturn')&&c.src.fx.some(f=>f.k==='hit')?1:0}]},
  {nn:'12',reg:true,name:'Magmic Tunnels',n:60,emit:'noop',cases:[{lab:'ronda 1: las 2 unidades elegidas se recolocan a >6" de todo enemigo',exp:1,prep:(c)=>{tunPrep(c,1,(c)=>{c.foe.models=[{x:4,y:4,r:.5}];});},read:(c)=>{c.ok=[c.own[0],c.own[1]].every(u=>u.models.every(m=>Math.hypot(m.x-4,m.y-4)-m.r-.5>6));return c.ok&&tunMoved(c,0)&&tunMoved(c,1)?1:0;}},{lab:'la tercera unidad no se mueve',exp:0,prep:(c)=>{tunPrep(c,1);},read:(c)=>tunMoved(c,2)?1:0},{lab:'ronda 2: no se recoloca nada',exp:0,prep:(c)=>{tunPrep(c,2);},read:(c)=>tunMoved(c,0)||tunMoved(c,1)?1:0},{lab:'destino a 5,5" de un enemigo: se rechaza',exp:0,prep:(c)=>{tunPrep(c,1,(c)=>tunDeploy(c,5.5));},read:(c)=>tunAtFirst(c)?1:0},{lab:'destino a 6,5" de un enemigo: se acepta',exp:1,prep:(c)=>{tunPrep(c,1,(c)=>tunDeploy(c,6.5));},read:(c)=>tunAtFirst(c)?1:0}]},
  {nn:'13',unit:'Loonboss',name:"I'm da Boss",tgtPick:true,tgtName:'Moonclan Stabbas',cases:[{lab:'Beckon: fuera de combate devuelve D6 (media 3,5)',exp:3.5,prep:(c)=>{loonPrep(c,5);c.slain(c.tgt,12);c._l=c.tgt.models.length;},read:(c)=>c.tgt.models.length-c._l},{lab:'Beckon: unidad en combate no recupera modelos',exp:0,prep:(c)=>{loonPrep(c,5);c.foe.models=[{x:c.g.centroid(c.tgt).x,y:c.g.centroid(c.tgt).y+c.R(c.tgt)+.7,r:.5}];c.slain(c.tgt,12);c._l=c.tgt.models.length;},read:(c)=>c.tgt.models.length-c._l},{lab:'objetivo con algún modelo a 13" (no completamente a ≤12"): no se aplica',exp:0,prep:(c)=>{loonPrep(c,5);c.slain(c.tgt,12);setWh(c,c.src,c.tgt,13);c._l=c.tgt.models.length;},read:(c)=>c.tgt.models.length-c._l},{lab:'objetivo completamente a ≤12" (todos a 11"): se aplica',exp:3.5,prep:(c)=>{loonPrep(c,5);c.slain(c.tgt,12);setWh(c,c.src,c.tgt,11);c._l=c.tgt.models.length;},read:(c)=>c.tgt.models.length-c._l}]},
  {nn:'13',unit:'Loonboss',name:"I'm da Boss",tgtPick:true,tgtName:'Moonclan Stabbas',ag:{choose:(gg,nm,l)=>l[1]},cases:[{lab:"Stab 'Em Good!: +1 impactar hasta tu próximo turno",exp:1,prep:(c)=>{loonPrep(c,5);},read:(c)=>c.g.fx(c.tgt,'hit',{}).sum},{lab:"Stab 'Em Good!: dura hasta nextturn",exp:1,prep:(c)=>{loonPrep(c,5);},read:(c)=>c.tgt.fx.some(f=>f.k==='hit'&&f.until==='nextturn')?1:0},{lab:"Stab 'Em Good!: no devuelve modelos",exp:0,prep:(c)=>{loonPrep(c,5);c.slain(c.tgt,12);c._l=c.tgt.models.length;},read:(c)=>c.tgt.models.length-c._l}]},
  {nn:'13',reg:true,name:'The Hand of Gork',n:60,ag:{deployPoint:(gg,u,i)=>global._dp(gg,u,i)},tgtPick:true,tgtName:'Moonclan Stabbas',cases:[{lab:'se recoloca a >9" de todo enemigo (enemigo a 8")',exp:1,prep:(c)=>{c.pos(c.tgt,3,3);c.foe.models=[{x:3+c.R(c.tgt)+8,y:3,r:.5}];c.p0=c.g.centroid(c.tgt);global._dp=(gg,uu,i)=>({x:1+(i*37)%28,y:1+((i*53)%20)});},read:(c)=>{const q=c.g.centroid(c.tgt);if(Math.hypot(q.x-c.p0.x,q.y-c.p0.y)<.05)return 0;return c.tgt.models.every(m=>Math.hypot(m.x-c.foe.models[0].x,m.y-c.foe.models[0].y)-m.r-.5>9)?1:0;}},{lab:'destino a 8,5" de un enemigo: se rechaza',exp:0,prep:(c)=>{gorkPrep(c,8.5);},read:(c)=>gorkAt(c)},{lab:'destino a 9,5" de un enemigo: se acepta',exp:1,prep:(c)=>{gorkPrep(c,9.5);},read:(c)=>gorkAt(c)},{lab:'unidad en combate: no se elige/mueve',exp:0,prep:(c)=>{c.pos(c.tgt,3,3);c.foe.models=[{x:3,y:3+c.R(c.tgt)+.7,r:.5}];c.p0=c.g.centroid(c.tgt);global._dp=(gg,uu,i)=>({x:1+(i*37)%28,y:1+((i*53)%20)});},read:(c)=>{const q=c.g.centroid(c.tgt);return Math.hypot(q.x-c.p0.x,q.y-c.p0.y)>.05?1:0;}}]},
  {nn:'13',enh:true,name:'Nightshade Mushroom',n:60,ag:{pickUnits:(gg,o,l)=>[l[l.length-1]]},cases:[{lab:'unidad a 2,5" del general (≤3"): no puede ser objetivo de disparos (fase de disparo)',exp:1,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.own[1],3,3+c.R(c.gen)+2+c.R(c.own[1]));setGap(c,c.gen,c.own[1],2.5);c.pos(c.own[2],20,18);c.g.phase='movement';},read:(c)=>{c.g.phase='shooting';const r=c.g.fx(c.own[1],'noShootTarget',{}).has?1:0;c.g.phase='movement';return r;}},{lab:'…solo durante la fase de disparo (no en movimiento)',exp:0,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.own[1],3,3+c.R(c.gen)+2+c.R(c.own[1]));c.pos(c.own[2],20,18);c.g.phase='movement';},read:(c)=>c.g.fx(c.own[1],'noShootTarget',{}).has?1:0},{lab:'unidad a 3,5" del general (>3"): no se elige',exp:0,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.own[1],3,3+c.R(c.gen)+5+c.R(c.own[1]));setGap(c,c.gen,c.own[1],3.5);c.pos(c.own[2],20,18);c.g.phase='movement';},read:(c)=>{c.g.phase='shooting';const r=c.g.fx(c.own[1],'noShootTarget',{}).has?1:0;c.g.phase='movement';return r;}}]},
  {nn:'13',enh:true,name:'Fight Another Day',emit:'endTurn',cases:[{lab:'general usó FIGHT: mueve 2D6 (media 7)',exp:7,prep:(c)=>{fadPrep(c,true);},read:(c)=>fadDist(c)},{lab:'general no usó FIGHT: no mueve',exp:0,prep:(c)=>{fadPrep(c,false);},read:(c)=>fadDist(c)},{lab:'FIGHT de otra unidad: no mueve',exp:0,prep:(c)=>{fadPrep(c,'other');},read:(c)=>fadDist(c)},{lab:'no puede acabar el movimiento en combate',exp:0,prep:(c)=>{fadPrep(c,true);c.foe.models=[{x:10+c.R(c.gen)+5,y:3,r:.5}];},read:(c)=>c.g.inCombat(c.gen)?1:0}]},
  {nn:'13',name:'Squigalanche',n:60,ag:{deployPoint:(gg,u,i)=>global._dp(gg,u,i)},cases:[{lab:'ronda 3+: se coloca a ≤3" de un borde en tu territorio',exp:1,prep:(c)=>{sqPrep(c,3);global._dp=(gg,u,i)=>i===0?c._ptBad:c._ptOk;},read:(c)=>sqAt(c,c._ptOk)},{lab:'ronda 2: aún no puede usarla',exp:0,prep:(c)=>{sqPrep(c,2);global._dp=(gg,u,i)=>c._ptOk;},read:(c)=>sqAt(c,c._ptOk)},{lab:'punto a >3" del borde: se rechaza',exp:0,prep:(c)=>{sqPrep(c,3);c._ptBad2={x:c._ptOk.x,y:7};global._dp=(gg,u,i)=>i===0?c._ptBad2:c._ptOk;},read:(c)=>sqAt(c,c._ptBad2)},{lab:'punto en territorio enemigo: se rechaza',exp:0,prep:(c)=>{sqPrep(c,3);global._dp=(gg,u,i)=>i===0?c._ptEn:c._ptOk;},read:(c)=>sqAt(c,c._ptEn)},{lab:'enemigo a 5,5": se rechaza',exp:0,prep:(c)=>{sqPrep(c,3);sqFoe(c,5.5);global._dp=(gg,u,i)=>i===0?c._ptOk:c._ptOk2;},read:(c)=>sqAt(c,c._ptOk)},{lab:'enemigo a 6,5": se acepta',exp:1,prep:(c)=>{sqPrep(c,3);sqFoe(c,6.5);global._dp=(gg,u,i)=>i===0?c._ptOk:c._ptOk2;},read:(c)=>sqAt(c,c._ptOk)}]},
  {nn:'14',reg:true,name:"Flankin' Force",n:60,emit:'noop',cases:[{lab:'ronda 1: 2 unidades se recolocan a >6" de todo enemigo',exp:1,prep:(c)=>{tunPrep(c,1,(c)=>{c.foe.models=[{x:4,y:4,r:.5}];});},read:(c)=>{c.ok=[c.own[0],c.own[1]].every(u=>u.models.every(m=>Math.hypot(m.x-4,m.y-4)-m.r-.5>6));return c.ok&&tunMoved(c,0)&&tunMoved(c,1)?1:0;}},{lab:'la tercera unidad no se mueve',exp:0,prep:(c)=>{tunPrep(c,1);},read:(c)=>tunMoved(c,2)?1:0},{lab:'ronda 2: no se recoloca nada',exp:0,prep:(c)=>{tunPrep(c,2);},read:(c)=>tunMoved(c,0)||tunMoved(c,1)?1:0},{lab:'destino a 5,5" de un enemigo: se rechaza',exp:0,prep:(c)=>{tunPrep(c,1,(c)=>tunDeploy(c,5.5));},read:(c)=>tunAtFirst(c)?1:0},{lab:'destino a 6,5" de un enemigo: se acepta',exp:1,prep:(c)=>{tunPrep(c,1,(c)=>tunDeploy(c,6.5));},read:(c)=>tunAtFirst(c)?1:0}]},
  {nn:'14',enh:true,name:'Glare of Frazzlegit',n:60,cases:[{lab:'enemigo en combate con el general: −1 a impactar',exp:-1,prep:(c)=>{c.pos(c.gen,10,10);c.foe.models=[{x:10,y:10+c.R(c.gen)+.7,r:.5}];},read:(c)=>c.g.fx(c.foe,'hit',{}).sum},{lab:'dura el resto del turno',exp:1,prep:(c)=>{c.pos(c.gen,10,10);c.foe.models=[{x:10,y:10+c.R(c.gen)+.7,r:.5}];},read:(c)=>c.foe.fx.some(f=>f.k==='hit'&&f.until==='turn')?1:0},{lab:'sin enemigo en combate: no se puede usar',exp:0,prep:(c)=>{c.pos(c.gen,10,10);c.foe.models=[{x:10,y:10+c.R(c.gen)+8,r:.5}];},read:(c)=>c.g.fx(c.foe,'hit',{}).sum}]},
  {nn:'14',enh:true,name:'Sunsteala Shard',n:60,cases:[{lab:'unidad completamente a ≤6" del portador: no objetivo de disparos',exp:1,prep:(c)=>{c.pos(c.own[1],10,10);c.pos(c.gen,10,10);setWh(c,c.gen,c.own[1],5.5);c.foe.models=[{x:28,y:20.5,r:.5}];},read:(c)=>c.g.fx(c.own[1],'noShootTarget',{att:c.foe}).has?1:0},{lab:'algún modelo a 7" del portador: sí se puede disparar',exp:0,prep:(c)=>{c.pos(c.own[1],10,10);c.pos(c.gen,10,10);setWh(c,c.gen,c.own[1],7);c.foe.models=[{x:28,y:20.5,r:.5}];},read:(c)=>c.g.fx(c.own[1],'noShootTarget',{att:c.foe}).has?1:0},{lab:'atacante en combate con el objetivo: sí puede',exp:0,prep:(c)=>{c.pos(c.own[1],10,10);c.pos(c.gen,10,10);setWh(c,c.gen,c.own[1],5.5);const q=c.g.centroid(c.own[1]);c.foe.models=[{x:q.x,y:q.y+c.R(c.own[1])+.7,r:.5}];},read:(c)=>c.g.fx(c.own[1],'noShootTarget',{att:c.foe}).has?1:0}]},
  {nn:'14',unit:'Sunsteala Wheelas',name:'Careening Destruction',n:600,ag:{moveOrder:(gg,u)=>({dest:global._mv(gg,u)})},cases:[{lab:'mueve hasta su Movimiento',exp:0,prep:(c)=>{careenPrep(c,'INFANTRY');},read:(c)=>careenDist(c)},{lab:'D3 de daño mortal al INFANTRY atravesado (media 2)',exp:2,prep:(c)=>{careenPrep(c,'INFANTRY');c.spy();},read:(c)=>c.g._ms||0},{lab:'enemigo no INFANTRY atravesado: sin daño',exp:0,prep:(c)=>{careenPrep(c,'DUMMYKW');c.spy();},read:(c)=>c.g._ms||0},{lab:'enemigo INFANTRY no atravesado: sin daño',exp:0,prep:(c)=>{careenPrep(c,'INFANTRY',true);c.spy();},read:(c)=>c.g._ms||0},{lab:'no acaba el movimiento en combate (enemigo justo al final del recorrido)',exp:0,prep:(c)=>{careenPrep(c,'INFANTRY','end');},read:(c)=>c.g.inCombat(c.src)?1:0}]},
  {nn:'15',name:'Temptations of Slaanesh',emit:'noop',n:2000,cases:[{lab:'acepta: el rival recibe 6 y yo D6 PD (media 3,5)',exp:3.5,prep:(c)=>{tmPrep(c,true,true);},read:(c)=>{c.g.failHook('hit',c.foe,null,null);return c.g.dp[0]-c._dp;}},{lab:'acepta: la tirada se sustituye (devuelve true)',exp:1,prep:(c)=>{tmPrep(c,true,true);},read:(c)=>c.g.failHook('hit',c.foe,null,null)?1:0},{lab:'rechaza: D3 de daño mortal a su unidad (media 2)',exp:2,prep:(c)=>{tmPrep(c,true,false);c.spy();},read:(c)=>{c.g.failHook('hit',c.foe,null,null);return c.g._ms||0;}},{lab:'rechaza: la tirada no se sustituye',exp:0,prep:(c)=>{tmPrep(c,true,false);},read:(c)=>c.g.failHook('hit',c.foe,null,null)?1:0},{lab:'rechaza: no gano PD',exp:0,prep:(c)=>{tmPrep(c,true,false);},read:(c)=>{c.g.failHook('hit',c.foe,null,null);return c.g.dp[0]-c._dp;}},{lab:'misma unidad, misma fase: no se puede ofrecer de nuevo',exp:0,prep:(c)=>{tmPrep(c,true,true);c.g.failHook('hit',c.foe,null,null);},read:(c)=>c.g.failHook('wound',c.foe,null,null)?1:0},{lab:'misma unidad, otra fase: sí',exp:1,prep:(c)=>{tmPrep(c,true,true);c.g.failHook('hit',c.foe,null,null);c.g.phase='shooting';},read:(c)=>c.g.failHook('save',c.foe,null,null)?1:0},{lab:'solo 6 dados: la 7.ª oferta a unidades distintas no se hace',exp:6,prep:(c)=>{tmPrep(c,true,true);},read:(c)=>{let n=0;for(let i=0;i<8;i++)if(c.g.failHook('hit',{id:'t'+i,owner:1,name:'T',models:[],kw:[]},null,null))n++;return n;}},{lab:'fin de ronda: se pierden los dados restantes',exp:0,prep:(c)=>{tmPrep(c,true,true);c.g.emit('endRound',{});},read:(c)=>c.g.failHook('hit',c.foe,null,null)?1:0},{lab:'inicio de ronda: vuelve a 6 dados',exp:1,prep:(c)=>{tmPrep(c,true,true);c.g.temptDice[0]=0;c.g.emit('startRound',{round:2});},read:(c)=>c.g.failHook('hit',c.foe,null,null)?1:0},{lab:'yo decido no ofrecer: no se ofrece',exp:0,prep:(c)=>{tmPrep(c,false,true);},read:(c)=>c.g.failHook('hit',c.foe,null,null)?1:0},{lab:'tirada fallida de mi propia unidad: no se ofrece',exp:0,prep:(c)=>{tmPrep(c,true,true);},read:(c)=>c.g.failHook('hit',{id:'own',owner:0,name:'O',models:[],kw:[]},null,null)?1:0},{lab:'12 PD: carga tras correr; 11 PD: no',exp:1,prep:(c)=>{tmPrep(c,true,true);},read:(c)=>{c.g.dp[0]=11;const a=c.g.fx(c.src,'runThenCharge',{}).has?1:0;c.g.dp[0]=12;const b=c.g.fx(c.src,'runThenCharge',{}).has?1:0;return b-a;}},{lab:'18 PD: Crit (Mortal) cuerpo a cuerpo; 17 PD: no',exp:1,prep:(c)=>{tmPrep(c,true,true);},read:(c)=>{c.g.dp[0]=17;const a=c.g.fx(c.src,'critMortal',{w:{k:'melee'}}).has?1:0;c.g.dp[0]=18;const b=c.g.fx(c.src,'critMortal',{w:{k:'melee'}}).has?1:0;return b-a;}},{lab:'18 PD: Crit (Mortal) no vale a distancia',exp:0,prep:(c)=>{tmPrep(c,true,true);},read:(c)=>{c.g.dp[0]=18;return c.g.fx(c.src,'critMortal',{w:{k:'ranged'}}).has?1:0;}},{lab:'24 PD: ward 5+; 23 PD: no',exp:5,prep:(c)=>{tmPrep(c,true,true);},read:(c)=>{c.g.dp[0]=23;const a=c.g.fx(c.src,'ward',{}).sum;c.g.dp[0]=24;const b=c.g.fx(c.src,'ward',{}).sum;return b-a;}}]},
  {nn:'15',unit:'Shardspeaker of Slaanesh',name:'Vision of Damnation',n:3000,cases:[{lab:'conjuro 6+ (26/36) y 6 dados a 4+ (media 3): PD',exp:26/36*3,prep:(c)=>{c._dp=c.g.dp[0];},read:(c)=>c.g.dp[0]-c._dp}]},
  {nn:'15',reg:true,name:'Locus of Diversion',n:60,tgtPick:true,cases:[{lab:'la unidad elegida puede retirarse y luego disparar',exp:1,prep:(c)=>{},read:(c)=>c.g.fx(c.tgt,'retreatThenShoot',{}).has?1:0},{lab:'…y luego cargar',exp:1,prep:(c)=>{},read:(c)=>c.g.fx(c.tgt,'retreatThenCharge',{}).has?1:0},{lab:'otra unidad no recibe el efecto',exp:0,prep:(c)=>{},read:(c)=>c.own.filter(u=>u!==c.tgt).some(u=>c.g.fx(u,'retreatThenShoot',{}).has)?1:0},{lab:'dura el resto del turno',exp:1,prep:(c)=>{},read:(c)=>c.tgt.fx.filter(f=>f.k==='retreatThenShoot'||f.k==='retreatThenCharge').every(f=>f.until==='turn')&&c.tgt.fx.some(f=>f.k==='retreatThenShoot')?1:0}]},
  {nn:'16',name:'Harness Daemonic Power',n:60,cases:[{lab:'ronda 1: 1 PPD repartido',exp:1,prep:(c)=>{c.g.round=1;c.own.forEach(u=>{u.tokens=u.tokens||{};u.tokens.dpp=3;});},read:(c)=>c.own.reduce((a,u)=>a+(u.tokens.dpp||0),0)},{lab:'ronda 4: 4 PPD (los antiguos se retiran antes)',exp:4,prep:(c)=>{c.g.round=4;c.own.forEach(u=>{u.tokens=u.tokens||{};u.tokens.dpp=3;});},read:(c)=>c.own.reduce((a,u)=>a+(u.tokens.dpp||0),0)},{lab:'ninguna unidad supera 3 PPD',exp:1,prep:(c)=>{c.g.round=5;c.own.forEach(u=>{u.tokens=u.tokens||{};u.tokens.dpp=0;});},read:(c)=>c.own.every(u=>(u.tokens.dpp||0)<=3)?1:0},{lab:'sobrante se pierde (ronda 40: 3 por unidad como máximo)',exp:0,prep:(c)=>{c.g.round=40;c.own.forEach(u=>{u.tokens=u.tokens||{};u.tokens.dpp=0;});},read:(c)=>c.own.reduce((a,u)=>a+(u.tokens.dpp||0),0)-3*c.own.length}]},
  {nn:'16',reg:true,name:'Grinding Advance',emit:'noop',n:60,cases:[{lab:'cada Infernal Cohort elegido mueve 3"',exp:3,prep:(c)=>{grindPrep(c);},read:(c)=>grindDist(c,0)},{lab:'la segunda unidad también mueve 3"',exp:3,prep:(c)=>{grindPrep(c);},read:(c)=>c._coh.length>1?grindDist(c,1):3},{lab:'una tercera Cohort no mueve (máximo 2)',exp:0,prep:(c)=>{grindPrep(c);},read:(c)=>c._coh.length>2?grindDist(c,2):0},{lab:'la restricción de carga no sigue en la ronda 2',exp:0,prep:(c)=>{grindPrep(c);},read:(c)=>{c.g.round=2;const r=c._coh[0].fx.filter(f=>f.k==='noCharge'&&f.until==='battle').some(f=>!f.cond||f.cond({},c.g))?1:0;c.g.round=1;return r;}},{lab:'no puede cargar en la primera ronda',exp:1,prep:(c)=>{grindPrep(c);},read:(c)=>c.g.fx(c._coh[0],'noCharge',{}).has?1:0},{lab:'unidad que no es Infernal Cohort no se mueve',exp:0,prep:(c)=>{grindPrep(c);},read:(c)=>{const u=c.own.find(x=>!x.name.startsWith('Infernal Cohort'));const q=c.g.centroid(u);return Math.hypot(q.x-c._o[u.id||c.own.indexOf(u)].x,q.y-c._o[u.id||c.own.indexOf(u)].y);}}]},
  {nn:'16',reg:true,name:'Suppressive Bombardment',n:60,cases:[{lab:'INFANTRY dañado por un Tormentor Bombard: −1 dado de carga',exp:-1,prep:(c)=>{suppPrep(c,'INFANTRY','Tormentor Bombard');},read:(c)=>c.g.fx(c.foe,'chargeDice',{}).sum},{lab:'dura hasta tu próximo turno',exp:1,prep:(c)=>{suppPrep(c,'INFANTRY','Tormentor Bombard');},read:(c)=>c.foe.fx.some(f=>f.k==='chargeDice'&&f.until==='nextturn')?1:0},{lab:'enemigo que no es INFANTRY: no se elige',exp:0,prep:(c)=>{suppPrep(c,'DUMMYKW','Tormentor Bombard');},read:(c)=>c.g.fx(c.foe,'chargeDice',{}).sum},{lab:'dañado por otra unidad: no se elige',exp:0,prep:(c)=>{suppPrep(c,'INFANTRY','other');},read:(c)=>c.g.fx(c.foe,'chargeDice',{}).sum}]},
  {nn:'16',enh:true,name:'Amulet of Burning Hate',n:60,cases:[{lab:'el general puntúa críticos con 5+ sin modificar',exp:1,prep:(c)=>{},read:(c)=>c.g.fx(c.gen,'crit5',{}).has?1:0},{lab:'otras unidades no',exp:0,prep:(c)=>{},read:(c)=>c.own.filter(u=>u!==c.gen).some(u=>c.g.fx(u,'crit5',{}).has)?1:0},{lab:'dura el resto del turno',exp:1,prep:(c)=>{},read:(c)=>c.gen.fx.filter(f=>f.k==='crit5').every(f=>f.until==='turn')?1:0}]},
  {nn:'16',unit:'Tormentor Bombard',name:'Ruinous Bombardment',n:3000,ag:{pickUnits:(gg,o,l,n)=>l.slice(0,n)},cases:[{lab:'objetivo único, 0 PPD: 3+ (2/3) resta 3 → media −2',exp:-2,prep:(c)=>{ruinPrep(c,0,2,[]);},read:(c)=>c.g.fx(c.foe,'ctl',{}).sum},{lab:'2 PPD y 2 enemigos a ≤6": cada adicional también −2',exp:-2,prep:(c)=>{ruinPrep(c,2,2,[5,5]);},read:(c)=>ruinExtra(c,0)},{lab:'adicional a >6" del objetivo: no se elige',exp:0,prep:(c)=>{ruinPrep(c,2,2,[7,7]);},read:(c)=>ruinExtra(c,0)},{lab:'PPD limita el número de adicionales (1 PPD, 2 enemigos: 1 afectado)',exp:-2,prep:(c)=>{ruinPrep(c,1,2,[5,5]);},read:(c)=>ruinExtra(c,0)+ruinExtra(c,1)},{lab:'si atacó a 2 enemigos distintos, no hay objetivo',exp:0,prep:(c)=>{ruinPrep(c,2,2,[5],true);},read:(c)=>c.g.fx(c.foe,'ctl',{}).sum},{lab:'dura el resto del turno',exp:1,prep:(c)=>{ruinPrep(c,0,2,[]);c.g.rng.d6=()=>6;},read:(c)=>c.foe.fx.some(f=>f.k==='ctl'&&f.until==='turn')?1:0}]},
  {nn:'16',unit:'Infernal Cohort with Hashutite Spears',name:'Strike the Gongs',n:3000,cases:[{lab:'con Gong Carrier: devuelve D3 (media 2)',exp:2,prep:(c)=>{c.src.tokens.gong=1;c.slain(c.src,6);c._l=c.src.models.length;},read:(c)=>c.src.models.length-c._l},{lab:'el Gong Carrier se retira (token)',exp:0,prep:(c)=>{c.src.tokens.gong=1;c.slain(c.src,6);},read:(c)=>c.src.tokens.gong},{lab:'sin Gong Carrier: no devuelve nada',exp:0,prep:(c)=>{c.src.tokens.gong=0;c.slain(c.src,6);c._l=c.src.models.length;},read:(c)=>c.src.models.length-c._l}]},
  {nn:'17',name:'Royal Imperative',n:60,cases:[{lab:'ronda 3, Into Them!: todas las unidades STRIKE-FIRST',exp:1,prep:(c)=>{c.g.round=3;},read:(c)=>c.own.every(u=>c.g.fx(u,'sfirst',{}).has)?1:0},{lab:'Into Them!: sin Crit (Mortal)',exp:0,prep:(c)=>{c.g.round=3;},read:(c)=>c.own.some(u=>c.g.fx(u,'critMortal',{w:{k:'melee'}}).has)?1:0},{lab:'dura el resto de la ronda',exp:1,prep:(c)=>{c.g.round=3;},read:(c)=>c.own.every(u=>u.fx.filter(f=>f.k==='sfirst').every(f=>f.until==='round'))?1:0},{lab:'solo en la tercera ronda (ronda 2: no se puede)',exp:0,prep:(c)=>{c.g.round=2;},read:(c)=>c.own.some(u=>c.g.fx(u,'sfirst',{}).has||c.g.fx(u,'critMortal',{w:{k:'melee'}}).has)?1:0},{lab:'ronda 4: tampoco',exp:0,prep:(c)=>{c.g.round=4;},read:(c)=>c.own.some(u=>c.g.fx(u,'sfirst',{}).has||c.g.fx(u,'critMortal',{w:{k:'melee'}}).has)?1:0}]},
  {nn:'17',name:'Royal Imperative',n:60,ag:{choose:(gg,nm,l)=>l[1]},cases:[{lab:'Strike Sure: armas cuerpo a cuerpo con Crit (Mortal)',exp:1,prep:(c)=>{c.g.round=3;},read:(c)=>c.own.every(u=>c.g.fx(u,'critMortal',{w:{k:'melee'}}).has)?1:0},{lab:'Strike Sure: no a distancia',exp:0,prep:(c)=>{c.g.round=3;},read:(c)=>c.own.some(u=>c.g.fx(u,'critMortal',{w:{k:'ranged'}}).has)?1:0},{lab:'Strike Sure: dura el resto de la ronda',exp:1,prep:(c)=>{c.g.round=3;},read:(c)=>c.own.every(u=>u.fx.some(f=>f.k==='critMortal')&&u.fx.filter(f=>f.k==='critMortal').every(f=>f.until==='round'))?1:0},{lab:'Strike Sure: sin STRIKE-FIRST',exp:0,prep:(c)=>{c.g.round=3;},read:(c)=>c.own.some(u=>c.g.fx(u,'sfirst',{}).has)?1:0}]},
  {nn:'17',reg:true,name:'The Shield of Ulchiss',n:60,tgtPick:true,cases:[{lab:'unidad en combate: sin daño mortal al retirarse',exp:1,prep:(c)=>{shPrep(c,true);},read:(c)=>c.g.fx(c.tgt,'noRetreatMortal',{}).has?1:0},{lab:'dura el resto del turno',exp:1,prep:(c)=>{shPrep(c,true);},read:(c)=>c.tgt.fx.filter(f=>f.k==='noRetreatMortal').every(f=>f.until==='turn')&&c.tgt.fx.some(f=>f.k==='noRetreatMortal')?1:0},{lab:'ninguna unidad en combate: no se puede usar',exp:0,prep:(c)=>{shPrep(c,false);},read:(c)=>c.own.some(u=>c.g.fx(u,'noRetreatMortal',{}).has)?1:0}]},
  {nn:'18',reg:true,name:'Ethersea Predators',emit:'noop',n:3000,cases:[{lab:'CAVALRY que luchó y está dañado: cura D3 (media 2)',exp:2,prep:(c)=>{ethPrep(c,'CAVALRY',true);},read:(c)=>10-c.own[0].dmg},{lab:'no CAVALRY: no se cura',exp:0,prep:(c)=>{ethPrep(c,'INFANTRY',true);},read:(c)=>10-c.own[0].dmg},{lab:'no luchó este turno: no se cura',exp:0,prep:(c)=>{ethPrep(c,'CAVALRY',false);},read:(c)=>10-c.own[0].dmg},{lab:'luchó en otro turno: no se cura',exp:0,prep:(c)=>{c._othTurn=true;ethPrep(c,'CAVALRY',true);},read:(c)=>10-c.own[0].dmg}]},
  {nn:'18',enh:true,name:'Mind Flare',n:60,cases:[{lab:'enemigo en combate con el general: solo impacta con 6 sin modificar',exp:1,prep:(c)=>{c.pos(c.gen,10,10);c.foe.models=[{x:10,y:10+c.R(c.gen)+.7,r:.5}];},read:(c)=>c.g.fx(c.foe,'hitOnly6',{}).has?1:0},{lab:'dura hasta el final de la fase',exp:1,prep:(c)=>{c.pos(c.gen,10,10);c.foe.models=[{x:10,y:10+c.R(c.gen)+.7,r:.5}];},read:(c)=>c.foe.fx.filter(f=>f.k==='hitOnly6').every(f=>f.until==='phase')&&c.foe.fx.some(f=>f.k==='hitOnly6')?1:0},{lab:'enemigo fuera de combate: no se puede',exp:0,prep:(c)=>{c.pos(c.gen,10,10);c.foe.models=[{x:10,y:10+c.R(c.gen)+8,r:.5}];},read:(c)=>c.g.fx(c.foe,'hitOnly6',{}).has?1:0}]},
  {nn:'19',reg:true,name:'Rapid Relocation',n:300,ag:{pickUnits:(gg,o,l)=>[l[0]]},cases:[{lab:'objetivo FLY queda a más de 6" de todo enemigo',exp:1,prep:(c)=>{rrPrep(c);},read:(c)=>rrGap(c)>6?1:0},{lab:'se recoloca de verdad (cambia de sitio)',exp:1,prep:(c)=>{rrPrep(c);},read:(c)=>Math.hypot(c.own[0].models[0].x-c._x0,c.own[0].models[0].y-c._y0)>1?1:0},{lab:'dentro del campo',exp:1,prep:(c)=>{rrPrep(c);},read:(c)=>c.own[0].models.every(m=>m.x>=m.r&&m.y>=m.r&&m.x<=c.g.W-m.r&&m.y<=c.g.H-m.r)?1:0},{lab:'no puede usar CHARGE este turno',exp:1,prep:(c)=>{rrPrep(c);},read:(c)=>c.g.fx(c.own[0],'noCharge',{}).has&&c.own[0].fx.filter(f=>f.k==='noCharge').every(f=>f.until==='turn')?1:0},{lab:'otra unidad FLY no se mueve',exp:0,prep:(c)=>{rrPrep(c);},read:(c)=>{const u=c.own[1];return Math.hypot(u.models[0].x-c._x1,u.models[0].y-c._y1)>.01?1:0;}}]},
  {nn:'19',enh:true,name:'Emergency Fuel Injection Pods',n:60,cases:[{lab:'el general tiene STRIKE-FIRST',exp:1,prep:(c)=>{},read:(c)=>c.g.fx(c.gen,'sfirst',{}).has?1:0},{lab:'dura el resto del turno',exp:1,prep:(c)=>{},read:(c)=>c.gen.fx.some(f=>f.k==='sfirst')&&c.gen.fx.filter(f=>f.k==='sfirst').every(f=>f.until==='turn')?1:0},{lab:'otras unidades no',exp:0,prep:(c)=>{},read:(c)=>c.own.some(u=>u!==c.gen&&c.g.fx(u,'sfirst',{}).has)?1:0}]},
  {nn:'19',unit:'Endrinmaster with Dirigible Suit',name:'Endrinmaster Extraordinaire',n:3000,cases:[{lab:'FLY completamente a ≤12": D3, cura con 2+ (media 5/3)',exp:5/3,prep:(c)=>{endPrep(c,true,11.9);},read:(c)=>10-c.tgt.dmg},{lab:'FLY no completamente a ≤12" (>12): no cura',exp:0,prep:(c)=>{endPrep(c,true,12.1);},read:(c)=>10-c.tgt.dmg},{lab:'sin FLY: no cura',exp:0,prep:(c)=>{endPrep(c,false,11.9);},read:(c)=>10-c.tgt.dmg}]},
  {nn:'20',reg:true,name:'Assault Boat',n:60,cases:[{lab:'unidad transportada este turno puede cargar (_assaultT)',exp:1,prep:(c)=>{c.g.turn=1;c.own[0]._transT=c.g.round*10+c.g.turn;},read:(c)=>c.own[0]._assaultT===c.g.round*10+c.g.turn?1:0},{lab:'unidad no transportada: no recibe',exp:0,prep:(c)=>{c.own.forEach(u=>{u._assaultT=null;u._transT=null;});c.own[0]._transT=c.g.round*10+c.g.turn;},read:(c)=>c.own.slice(1).some(u=>u._assaultT)?1:0}]},
  {nn:'20',reg:true,name:'Disengage',n:60,tgtName:'Arkanaut Frigate',cases:[{lab:'fragata: sin daño mortal al retirarse esta fase',exp:1,prep:(c)=>{},read:(c)=>c.g.fx(c.tgt,'noRetreatMortal',{}).has&&c.tgt.fx.filter(f=>f.k==='noRetreatMortal').every(f=>f.until==='phase')?1:0},{lab:'fragata: puede disparar tras retirarse',exp:1,prep:(c)=>{},read:(c)=>c.g.fx(c.tgt,'retreatThenShoot',{}).has?1:0},{lab:'otras unidades no',exp:0,prep:(c)=>{},read:(c)=>c.own.some(u=>u!==c.tgt&&c.g.fx(u,'noRetreatMortal',{}).has)?1:0}]},
  {nn:'20',unit:'Arkanaut Admiral',name:'Always Take What You Are Owed',n:3000,tgtName:'Arkanaut Company',cases:[{lab:'Arkanaut Company completamente a ≤12": +D6 al control (media 3,5)',exp:3.5,prep:(c)=>{endPrep(c,true,11.9);},read:(c)=>c.g.fx(c.tgt,'ctl',{}).sum},{lab:'a >12": no recibe',exp:0,prep:(c)=>{endPrep(c,true,12.1);},read:(c)=>c.g.fx(c.tgt,'ctl',{}).sum}]},
  {nn:'20',enh:true,name:"There's No Reward Without Risk",emit:'noop',n:1,cases:[{lab:'unidad completamente a ≤12" del general: puede repetir la carga',exp:1,prep:(c)=>{c.own.forEach((u,i)=>c.pos(u,3+i*5,3));c.pos(c.own.find(u=>!u.general),c.gen.models[0].x+3,3);},read:(c)=>c.g.fx(c.own.find(u=>!u.general),'rerollCharge',{}).has?1:0}]},
  {nn:'20',enh:true,name:"There's No Reward Without Risk",emit:'noop',n:1,cases:[{lab:'solo una vez por batalla',exp:0,prep:(c)=>{c.own.forEach((u,i)=>c.pos(u,3+i*5,3));const u=c.own.find(x=>!x.general);c.pos(u,c.gen.models[0].x+3,3);c.g.fx(u,'rerollCharge',{});},read:(c)=>c.own.some(u=>c.g.fx(u,'rerollCharge',{}).has)?1:0}]},
  {nn:'20',enh:true,name:"There's No Reward Without Risk",emit:'noop',n:1,cases:[{lab:'unidad a >12" del general: no puede repetir',exp:0,prep:(c)=>{c.own.forEach((u,i)=>c.pos(u,3+i*5,3));const u=c.own.find(x=>!x.general);c.pos(u,c.gen.models[0].x+16,3);},read:(c)=>c.g.fx(c.own.find(u=>!u.general),'rerollCharge',{}).has?1:0}]},
  {nn:'20',name:'Ply the Skies',emit:'noop',n:60,ag:{},cases:[{lab:'INFANTRY completamente a ≤3" de la fragata: se retira del campo',exp:1,prep:(c)=>{plyPrep(c,2.9,'move',false);},read:(c)=>c._inf.models.length===0?1:0},{lab:'INFANTRY a >3": no se transporta',exp:0,prep:(c)=>{plyPrep(c,3.2,'move',false);},read:(c)=>c._inf.models.length===0?1:0},{lab:'INFANTRY en combate: no',exp:0,prep:(c)=>{plyPrep(c,2.9,'move',true);},read:(c)=>c._inf.models.length===0?1:0},{lab:'movimiento CHARGE: no',exp:0,prep:(c)=>{plyPrep(c,2.9,'charge',false);},read:(c)=>c._inf.models.length===0?1:0}]},
  {nn:'21',enh:true,name:'Protection of Hysh',tgtAny:true,cases:[{lab:'conjuro 7+ (21/36): WARD 5+',exp:21/36,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+Math.max(0,10-2*c.R(c.tgt))+c.R(c.tgt));},read:(c)=>W(c.tgt,c.g)===5?1:0},{lab:'objetivo a >12"',exp:0,prep:(c)=>{c.pos(c.gen,3,3);c.pos(c.tgt,3,3+c.R(c.gen)+14+c.R(c.tgt));},read:(c)=>W(c.tgt,c.g)===5?1:0}]}
 ];
 for(const sp of SPEC){let found=false;
  for(let i=0;i<30&&!found;i++){const L=loadArmy(sp.nn,i,i);if(!L)break;const g=L.g;const own=g.units.filter(u=>u.owner===0);const gen=own.find(u=>u.general);const src=sp.unit?own.find(u=>u.name===sp.unit):gen;if(!src||!gen)continue;
   if(sp.enh&&L.enh.n!==sp.name)continue;if(sp.reg&&L.reg.n!==sp.name)continue;if(sp.need&&!own.find(u=>u.name===sp.need))continue;
   const ent=sp.emit?{run:()=>{if(sp.emit==='startRound'){g.emit('startRound',{round:g.round});}else g.emit(sp.emit,sp.emitArg||{});}}:sp.unit?g.unitAbilities[sp.unit+':'+sp.name]:(g.abilities[0]||[]).find(x=>x.name===sp.name);if(!ent)continue;
   const spirit=sp.spirit?own.find(u=>u.name===sp.spirit):null;if(sp.spirit&&!spirit)continue;
   const cand=own.filter(u=>u!==src&&u!==gen&&u.models.length>=1);const tgt=sp.tgtName?own.find(u=>u.name===sp.tgtName):sp.gen?gen:sp.small?cand.sort((a,b)=>a.models.length-b.models.length)[0]:(sp.spirit?cand.find(u=>u!==spirit):cand[0]);if(!tgt)continue;found=true;
   const foe=makeUnit({n:'Foe',models:1,mv:5,hp:100000,sv:'-',ctl:1,kw:['DUMMYKW'],weapons:[],abil:[]},1);foe.models=[{x:28,y:20.5,r:.5}];g.units.push(foe);
   const ag={pickUnits:(gg,o,l)=>[l.find(u=>u===tgt)||l[0]],pickTarget:(gg,u,l)=>l[0],choose:(gg,nm,l)=>l[0],decide:()=>true};if(sp.ag)Object.assign(ag,sp.ag);
   own.forEach(u=>{u._fx0=(u.fx||[]).slice();});const base=new Map(own.map(u=>[u,u.models.length]));
   for(const cs of sp.cases){let s1=0,s2=0,cnt=0;
    for(let k=0;k<(sp.n||N);k++){own.forEach((u,ix)=>{u.reserve=false;u.dmg=0;u.fx=(u._fx0||[]).slice();u.models=GEO.formation(base.get(u),u.r,3+ix*5,12);});g.round=2+(k%60);g.turn=1;g.active=0;g.phase='hero';
     foe.fx=[];foe.weapons=[];foe.dmg=0;foe.destroyed=false;foe.ctl=1;foe.hp=100000;foe._hwT=-1;foe.kw=['DUMMYKW'];foe.models=[{x:28,y:20.5,r:.5}];foe._rain=null;foe._bw=null;own.forEach(u=>{u._tgtLog=null;u._dmgTo=null;});const c={g,own,gen,src,tgt,foe,spirit,slain:(u,k)=>{const n=u.models.length,m0=u.models.slice();u.n0=n;u.models=m0.slice(Math.min(k,n-1));},spy:()=>{if(!g._mw){g._mw=1;const om=g.mortal.bind(g);g.mortal=(t,k,sr)=>{g._ms=(g._ms||0)+k;return om(t,k,sr);};}g._ms=0;},pos:(u,x,y)=>{u.models=GEO.formation(u.models.length,u.r,x,y);},R:(u)=>Math.max(...u.models.map(q=>Math.hypot(q.x-g.centroid(u).x,q.y-g.centroid(u).y)+q.r))};
     cs.prep(c);
     try{if(!(ent.can&&!ent.can(sp.unit?src:undefined))){if(sp.unit)ent.run(ag,src);else ent.run(ag);}}catch(e){V('EFECTOS-CONCEDIDOS',`${sp.name}: excepción ${e.message}`);break;}
     const x=cs.read(c);s1+=x;s2+=x*x;cnt++;}
    const mm=s1/Math.max(1,cnt),se=Math.sqrt(Math.max(1e-9,s2/Math.max(1,cnt)-mm*mm)/Math.max(1,cnt));n++;
    if(Math.abs(mm-cs.exp)>5*se+0.03)V('EFECTOS-CONCEDIDOS',`${sp.nn} ${sp.name} (${cs.lab}): esperado ${cs.exp.toFixed(3)} obs ${mm.toFixed(3)}±${se.toFixed(3)}`);}}
  if(!found)V('EFECTOS-CONCEDIDOS',`${sp.name}: no montable`);}
 cov.grant=n;
}

// ================= (G) PARTIDAS: reglas con geometría PROPIA =================
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),gapM=(a,b)=>Math.max(0,dist(a,b)-a.r-b.r);
const gapU=(A,B)=>{let m=1e9;for(const a of A.models)for(const b of B.models){const x=gapM(a,b);if(x<m)m=x;}return m;};
function coherentOwn(u){const M=u.models;if(M.length<=1)return true;const cr=(u.coh||0.5)+1e-6,need=M.length>=7?2:1;
 const adj=M.map((m,i)=>M.filter((o,j)=>i!==j&&gapM(m,o)<=cr).length);if(adj.some(c=>c<need))return false;
 const seen=new Set([0]),st=[0];while(st.length){const i=st.pop();M.forEach((o,j)=>{if(!seen.has(j)&&gapM(M[i],o)<=cr){seen.add(j);st.push(j);}});}return seen.size===M.length;}
const ORD=['hero','movement','shooting','charge','combat','end'];
function attachG(g,c){
 const ctx=()=>`${c.tag} R${g.round}T${g.turn}/${g.phase}`;const tk=()=>g.round*10+g.turn;
 const inCombatOwn=u=>g.live(1-u.owner).some(e=>gapU(u,e)<=3+1e-6&&(!g.visible||(g.visible(u,e,true)&&g.visible(e,u,true))));
 const flags=new Map(); // unit.id -> {ran,retreated,turn}
 const st=u=>{const k=u.id||u.name;let f=flags.get(k);if(!f||f.t!==tk()){f={t:tk(),ran:false,retreat:false,roll:0};flags.set(k,f);}return f;};
 g.on('beforeMove',(gg,{unit,kind})=>{if(kind==='charge'){const f=st(unit);
   if(inCombatOwn(unit)&&!g.fx(unit,'chargeInCombat',{}).has)V('CARGA',`${unit.name} declara carga estando en combate (${ctx()})`);
   if((f.ran&&!g.fx(unit,'runThenCharge',{}).has&&!g.fx(unit,'roadCharge',{}).has)||(f.retreat&&!g.fx(unit,'retreatThenCharge',{}).has))V('CARGA',`${unit.name} carga tras ${f.ran?'correr':'retirarse'} sin habilidad que lo permita (${ctx()})`);}
  if(kind==='normal'||kind==='run'){if(inCombatOwn(unit))V('MOVIMIENTO',`${unit.name} usa ${kind} estando en combate (${ctx()})`);}
  if(kind==='retreat'&&!inCombatOwn(unit))V('MOVIMIENTO',`${unit.name} se retira sin estar en combate (${ctx()})`);});
 g.on('moved',(gg,{unit,from,kind})=>{if(kind==='teleport'||!from)return;const f=st(unit);if(kind==='run')f.ran=true;if(kind==='retreat')f.retreat=true;cov.mv++;
  const mvb=typeof unit.mv==='object'?6+(unit.mv.add||0):unit.mv;const allow=mvb+g.fx(unit,'move',{}).sum+(kind==='run'?6+g.fx(unit,'run',{}).sum:0)+1e-4;
  if((kind==='normal'||kind==='run'||kind==='retreat')&&from.length===unit.models.length)unit.models.forEach((m,i)=>{const d=dist(m,from[i]);if(d>allow)V('MOVIMIENTO',`${unit.name} ${kind}: un modelo avanza ${d.toFixed(2)}" > máximo ${allow.toFixed(2)}" (${ctx()})`);});
  if(!coherentOwn(unit)&&unit.models.length>0)V('COHERENCIA',`${unit.name} termina ${kind} sin coherencia (${ctx()})`);
  if(unit.models.some(m=>m.x<m.r-1e-6||m.y<m.r-1e-6||m.x>g.W-m.r+1e-6||m.y>g.H-m.r+1e-6))V('MOVIMIENTO',`${unit.name} termina fuera del campo (${ctx()})`);
  for(const o of g.live())if(o!==unit&&o.models.some(a=>unit.models.some(b=>gapM(a,b)<-0.02)))V('MOVIMIENTO',`${unit.name} termina encima de ${o.name} (${ctx()})`);
  if((kind==='normal'||kind==='run'||kind==='retreat')&&inCombatOwn(unit)&&!g.fx(unit,'endInCombat',{}).has)V('MOVIMIENTO',`${unit.name} termina ${kind} dentro del combat range enemigo (${ctx()})`);});
 g.on('chargeRoll',(gg,{unit,raw})=>{const f=st(unit);f.roll=Array.isArray(raw)?raw.reduce((a,b)=>a+b,0):+raw;});
 g.on('charged',(gg,{unit,from,target})=>{cov.chg++;const f=st(unit);const c0=g.centroid(unit);
  const moved=Math.hypot(c0.x-from.x,c0.y-from.y);const lim=f.roll+g.fx(unit,'charge',{}).sum+1e-3;
  if(moved>lim+0.01)V('CARGA',`${unit.name} avanza ${moved.toFixed(2)}" con tirada ${f.roll} (+${g.fx(unit,'charge',{}).sum}) (${ctx()})`);
  if(!g.live(1-unit.owner).some(e=>gapU(unit,e)<=0.5+1e-4))V('CARGA',`${unit.name} carga y no termina a ≤½" de ninguna unidad enemiga (${ctx()})`);
  if(!coherentOwn(unit))V('COHERENCIA',`${unit.name} termina la carga sin coherencia (${ctx()})`);
  for(const o of g.live())if(o!==unit&&o.models.some(a=>unit.models.some(b=>gapM(a,b)<-0.02)))V('CARGA',`${unit.name} termina la carga encima de ${o.name} (${ctx()})`);});
 g.on('shot',(gg,{unit,target})=>{cov.shot++;const f=st(unit);
  if((f.ran&&!g.fx(unit,'runThenShoot',{}).has)||(f.retreat&&!g.fx(unit,'retreatThenShoot',{}).has))V('DISPARO',`${unit.name} dispara tras ${f.ran?'correr':'retirarse'} (${ctx()})`);
  const rw=(unit.weapons||[]).filter(w=>w.k==='ranged');if(!rw.length){V('DISPARO',`${unit.name} dispara sin armas a distancia (${ctx()})`);return;}
  if(!target.pseudo&&!(unit.general&&g.curvedShots&&g.curvedShots[unit.owner])){const best=Math.max(...rw.map(w=>(parseInt(w.rng)||0)+g.fx(unit,'range',{w}).sum));if(gapU(unit,target)>best+1e-4)V('DISPARO',`${unit.name} dispara a ${target.name} a ${gapU(unit,target).toFixed(1)}" (alcance máximo ${best}") (${ctx()})`);}
  if(inCombatOwn(unit)){const shootIn=rw.some(w=>/Shoot in Combat/i.test(w.ab||''))||g.fx(unit,'shootInCombat',{}).has;if(!shootIn)V('DISPARO',`${unit.name} dispara en combate sin Shoot in Combat (${ctx()})`);else if(gapU(unit,target)>3+1e-4)V('DISPARO',`${unit.name} en combate dispara a una unidad con la que no está en combate (${ctx()})`);}});
 // pile-in: ≤3" por modelo (posiciones antes/después de la pelea; las bajas no cuentan)
 let snap=null;g.on('startFight',(gg,{unit})=>{snap=new Map(unit.models.map(m=>[m,{x:m.x,y:m.y}]));snap.unit=unit;});
 g.on('afterFight',(gg,{unit})=>{if(!snap||snap.unit!==unit)return;cov.pile++;for(const m of unit.models){const o=snap.get(m);if(!o)continue;const d=dist(m,o);const lim=3+(g.fx(unit,'pileIn',{}).sum||0)+1e-4;if(d>lim)V('PILE-IN',`${unit.name}: un modelo se desplaza ${d.toFixed(2)}" (máx ${lim}") (${ctx()})`);}
  if(!coherentOwn(unit)&&unit.models.length)V('COHERENCIA',`${unit.name} termina pile-in/combate sin coherencia (${ctx()})`);snap=null;});
 // control de objetivos (Core 32.2): recalculado por separado; las unidades que disputan 2+ objetivos eligen UNO: el resultado del motor debe ser alcanzable con alguna asignación
 g.updateControl=(function(orig){return function(){const before=g.objectives.map(o=>o.ctrl);const r=orig.apply(this,arguments);
  if(g.objectives.some(o=>o.phantom||o.lockRound===g.round||o.w))return r; // objetivos con forma/efectos especiales: los cubre audit.js
  const units=[];for(const u of g.live()){if(g.fx(u,'noContest',{}).has)continue;if(u.fx.some(x=>x.k==='ctl'||x.k==='ctlMax'||x.k==='ignoreNegCtl'))return r;
   const tch=g.objectives.map((o,i)=>u.models.some(m=>Math.max(0,dist(m,o)-(o.r||2))-m.r<=0)?i:-1).filter(i=>i>=0);if(tch.length)units.push({u,tch});}
  const multi=units.filter(x=>x.tch.length>1),fixed=units.filter(x=>x.tch.length===1);if(multi.length>8)return r;
  const score=(asg)=>{const sc=g.objectives.map(()=>[0,0]);const add=(x,i)=>{let s=0;for(const m of x.u.models)if(Math.max(0,dist(m,g.objectives[i])-(g.objectives[i].r||2))-m.r<=0)s+=x.u.ctl;sc[i][x.u.owner]+=Math.max(1,s);};
   fixed.forEach(x=>add(x,x.tch[0]));multi.forEach((x,k)=>add(x,asg[k]));return sc.map((q,i)=>q[0]>q[1]?0:q[1]>q[0]?1:before[i]);};
  const seen=new Set();const rec=(k,asg)=>{if(k===multi.length){seen.add(score(asg).join());return;}for(const i of multi[k].tch)rec(k+1,asg.concat([i]));};rec(0,[]);cov.ctl++;
  const got=g.objectives.map(o=>o.ctrl).join();if(!seen.has(got))V('CONTROL',`control ${got} no es alcanzable con ninguna asignación válida (alcanzables: ${[...seen].join(' | ')}) (${ctx()})`);
  return r;};})(g.updateControl);
 // límites y fase de uso de habilidades (JSON de cada ejército)
 const used={};g.on('abilityUsed',(gg,{owner,name,phase,unit})=>{const bare=String(name).includes(':')?String(name).split(':').slice(1).join(':'):String(name);const info=ABIL[c.nn[owner]+'|'+bare.replace(/^'|'$/g,'')];if(!info)return;const p=info;
  if(p.phase&&p.phase!==phase)V('USO-HABILIDAD',`${bare}: usada en fase ${phase}, debería ser ${p.phase} (${ctx()})`);
  if(p.who==='own'&&owner!==g.active)V('USO-HABILIDAD',`${bare}: usada fuera de su turno (${ctx()})`);if(p.who==='enemy'&&owner===g.active)V('USO-HABILIDAD',`${bare}: «Enemy» usada en su propio turno (${ctx()})`);
  const k=owner+'|'+bare+'|'+(unit?unit.id||unit.name:'');
  if(p.battle){const kk=p.army||!unit?owner+'|'+bare:k;used['B'+kk]=(used['B'+kk]||0)+1;if(used['B'+kk]>1)V('LIMITE',`${bare}: «Once Per Battle» usada ${used['B'+kk]} veces (${ctx()})`);}
  if(p.turn||p.phaseOnce){const kk='T'+k+'|'+tk()+(p.phaseOnce?'|'+phase:'');used[kk]=(used[kk]||0)+1;if(used[kk]>1)V('LIMITE',`${bare}: «Once Per ${p.phaseOnce?'Phase':'Turn'}» usada ${used[kk]} veces (${ctx()})`);}});
}
const ABIL={};
for(const f of files){const d=JSON.parse(fs.readFileSync(path.join(dd,f)));const add=a=>{if(a&&a.n&&a.t){const p=parseT(a.t);if(p.phase)ABIL[f.slice(0,2)+'|'+a.n.replace(/^'|'$/g,'')]=p;}};
 (d.traits||[]).forEach(add);(d.regiment||[]).forEach(r=>{add(r);(r.abilities||[]).forEach(add);});(d.enh||[]).forEach(add);(d.units||[]).forEach(u=>(u.abil||[]).forEach(add));}
function gameOracle(){
 const origRun=T.Game.prototype.runBattle;let cur=null;
 T.Game.prototype.runBattle=function(){const g=this;const c=cur;g.regimentPick=[c.regs[0],c.regs[1]];g.enhPick=[c.enhs[0],c.enhs[1]];
  for(const p of [0,1]){g._curOwner=p;require(E+'/manual/'+c.nn[p]+'.js')(g,p);}g._curOwner=undefined;attachG(g,c);return origRun.call(this);};
 const D=fs.readdirSync(dd).filter(f=>/^\d\d_/.test(f)&&+f.slice(0,2)>=3).sort();
 for(let i=0;i<NG;i++){const fa=D[(i*7+SEED)%D.length],fb=D[(i*11+3+SEED)%D.length];
  const dA=JSON.parse(fs.readFileSync(path.join(dd,fa))),dB=JSON.parse(fs.readFileSync(path.join(dd,fb)));
  cur={tag:`#${i} ${fa.slice(0,2)}v${fb.slice(0,2)}`,nn:[fa.slice(0,2),fb.slice(0,2)],regs:[dA.regiment[i%dA.regiment.length].n,dB.regiment[(i+1)%dB.regiment.length].n],enhs:[dA.enh[i%dA.enh.length].n,dB.enh[(i+2)%dB.enh.length].n]};
  const mk=k=>{const b=AI.loadBrain(['easy','medium','hard'][(i+k)%3]);let q=SEED*131+i*17+k;b.rng=()=>{q=(q*16807)%2147483647;return q/2147483647;};return b;};
  try{S.run(SEED*1000+i,fa,fb,false,{agents:[AI.makeAgent(mk(0),null,0),AI.makeAgent(mk(1),null,1)],deploy:true,onGame:()=>{}});}catch(e){V('PARTIDA',`${cur.tag}: excepción ${e.message}`);}}
 T.Game.prototype.runBattle=origRun;}
timingOracle();chargeWeapons();passiveOracle();modOracle();abilityEffectOracle();commandOracle();tacticOracle();commandEffectOracle();commandEffectOracle2();twistOracle();setupOracle();modFxOracle();twistRoundOracle();wardStrikeOracle();rendPassiveOracle();familyPassiveOracle();statePassiveOracle();mortalFamilyOracle();normalMoveOracle();moveFxOracle();returnHealOracle();grantFxOracle();flaskOracle();windsOracle();respectedLeaderOracle();destinyOracle();dispatchOracle();gameOracle();
console.log(`Oráculo 3: armas Charge/Anti-charge ${cov.weapC} pruebas; pasivas plantilla ${cov.passive}+${cov.mod||0} con ataques reales (${cov.passiveSkipped} sin plantilla); partidas ${NG}: ${cov.mv} movimientos, ${cov.chg} cargas, ${cov.shot} disparos, ${cov.pile} combates, ${cov.ctl} controles de objetivo; commands ${cov.cmd||0}; condiciones táctica ${cov.tactic||0}; efectos de command ${cov.cmdEff||0}; comprobaciones de twist ${cov.twist||0}; set-up ${cov.setupPlaced||0}/${cov.setup||0} colocaciones; twists-ronda ${cov.twistRound||0}; ward/strike condicionales ${cov.wardCondN||0}; rend/control pasivas ${cov.rendPas||0}; familias ${cov.famPas||0}; estado ${cov.statePas||0}; mortales-familia ${cov.mortalFam||0}; normal-move ${cov.normalMove||0}; move-fx ${cov.moveFx||0}; retorno-cura ${cov.retHeal||0}; efectos-concedidos ${cov.grant||0}; mod-fx ${cov.modfx||0}/${cov.modfxRan||0}/${cov.modfxCand||0} (sin fx: ${cov.modfxNone||0}); efectos probados ${cov.eff||0} (${cov.effSkipped||0} sin sondeo); temporización ${cov.timing} habilidades activas comprobadas (${cov.once} «Once Per Battle»), ${cov.timingSkipped} pasivas/disparadas omitidas`);
const ids=Object.keys(viol);if(!ids.length)console.log('Sin violaciones.');else{for(const id of ids){console.log(`\n${id}: ${viol[id].n}`);for(const e of viol[id].ex)console.log('  '+e);}process.exitCode=1;}
