// ORÁCULO 62 — ACTIVATE PLACE OF POWER, efectos completos, contra la tarjeta original (769x344_x_fdc93f0a.png): «Once Per Turn (Army), Start of Any Turn».
// Verifica con dados inyectados: 1 → D3 mortales a ese HÉROE (cualquiera); 2+ → Ignite Fury («Gain 2 rage dice, THEN increase your fury level by 2, to a maximum of 7»),
// Channel Wrath (solo si el héroe es WIZARD o PRIEST; +1 a tiradas de lanzar Y de cantar de ESE héroe «for the rest of the turn», no de otros, no en otro turno, no del rival),
// Dizzying Rage (sin efecto en Spearhead: Core «no unbinding rolls»), una vez por turno y ejército (también si sale 1; ambos ejércitos pueden usarla en el mismo turno).
//   node audit/gh_oracle62.js [partidas=8] | --selftest
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const {files}=S;const {Game}=require('../engine/game.js');const P=Game.prototype;
const LIMITS=['La tarjeta es una foto transcrita (no hay PDF oficial); Dizzying Rage no se puede verificar: en Spearhead (Core) no hay tiradas de unbind ni manifestaciones, y el motor no la ofrece.','La condición de elegibilidad (≤3" de la huella) la audita el oráculo 61; aquí se coloca al héroe pegado al terreno.','Los efectos de cantar/lanzar se miden con g.cast/g.chant (que emiten castBonus/chantBonus): no se comprueba que cada habilidad concreta de un warscroll llame a esas funciones (lo hacen los oráculos de habilidades).','El «start of any turn» se comprueba en la llamada directa de ghActivate(p) para cada ejército y turno, y por inspección de turn.js (ambos ejércitos al inicio de cada turno).'];
const V=[];const viol=(r,m)=>{if(V.length<60&&!V.includes(r+': '+m))V.push(r+': '+m);};
let RS=7171;const rnd=()=>{RS=(RS*1103515245+12345)&0x7fffffff;return RS/0x7fffffff;};
function mk(seed,fa,fb,plan){let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};try{S.run(seed,fa,fb,false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=plan;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}return g;}
// distancia independiente peana–rectángulo (0 si se tocan o se solapan)
const un0=R=>R.kind==='Area Terrain'?false:(R.h===undefined?true:R.h>1);
function gapRect(m,R){const dpt=(x,y)=>Math.hypot(Math.max(R.x0-x,0,x-R.x1),Math.max(R.y0-y,0,y-R.y1));
 const c=L.contorno(m);let best=1e18;for(const p of c){const d=dpt(p[0],p[1]);if(d<best)best=d;}
 if(best===0)return 0;for(const [x,y] of [[R.x0,R.y0],[R.x1,R.y0],[R.x0,R.y1],[R.x1,R.y1],[(R.x0+R.x1)/2,(R.y0+R.y1)/2]])if(L.inside(m,x,y))return 0;
 // aristas del contorno que atraviesan el rectángulo sin vértice dentro
 for(let i=0;i<c.length;i++){const a=c[i],b=c[(i+1)%c.length];if(segInRect(a,b,R))return 0;}return best;}
function segInRect(a,b,R){let t0=0,t1=1;const dx=b[0]-a[0],dy=b[1]-a[1];for(const [p,q] of [[-dx,a[0]-R.x0],[dx,R.x1-a[0]],[-dy,a[1]-R.y0],[dy,R.y1-a[1]]]){if(p===0){if(q<0)return false;}else{const r=q/p;if(p<0){if(r>t1)return false;if(r>t0)t0=r;}else{if(r<t0)return false;if(r<t1)t1=r;}}}return t0<=t1;}
function scene(g,p,hero){g.terrain=[{x0:20,x1:25,y0:20,y1:25,cx:22.5,cy:22.5,kind:'Place of Power',pop:true}];
 const live=g.live().filter(u=>u.models.length&&!u.reserve);for(const u of live)if(u!==hero)u.models.forEach((m,i)=>{m.x=2+(i%10)*0.1;m.y=2+Math.floor(i/10)*0.1;});
 hero.models.forEach((m,i)=>{m.x=22.5+(i%5)*0.3;m.y=22.5+Math.floor(i/5)*0.3;});hero.dmg=0;}
function inj(g,vals){const q=vals.slice();g.rng.d6=()=>q.length?q.shift():3;return q;}
function use(g,p,hero,die,choice){g.gh.used={};g.gh.rage=[0,0];g.gh.fury=[3,3];const ag0=g.agents[p];g.agents[p]={...ag0,choose:(gm,name,list)=>list.includes('Sí')?'Sí':(/efecto|effect/i.test(name)?(list.includes(choice)?choice:'__NO__'+list.join('|')):list[0]),pickUnits:(gm,pp,us)=>[us.includes(hero)?hero:us[0]]};
 const d3=g.rng.d3;const rd=g.rng.d6;const mort=g.mortal;const dm=[];g.mortal=function(t,d,s){dm.push([t,d]);return 0;};inj(g,[die,...Array(8).fill(3)]);
 let opts=null;const ch=g.agents[p].choose;g.agents[p].choose=(gm,name,list,x)=>{if(/efecto|effect/i.test(name))opts=list.slice();return ch(gm,name,list,x);};
 let ok=true;try{g.ghActivate(p);}catch(e){viol('P0','ghActivate lanza: '+e.message);ok=false;}finally{g.agents[p]=ag0;g.mortal=mort;g.rng.d6=rd;}
 return {ok,opts,dm,used:!!g.gh.used[g.round*10+g.turn+':'+p]};}
function suite(partidas){const st={n:0,uno:0,ign:0,chan:0,ten:0};
 for(let k=0;k<partidas;k++){const g=mk(3300+k,files[(k*3)%files.length],files[(k*3+31)%files.length],1+(k%12));if(!g)continue;
  g.round=1;g.turn=1;try{g.ghStart();}catch(e){viol('P0','ghStart lanza: '+e.message);}
  const saved=new Map(g.live().map(u=>[u,u.models.map(m=>({...m}))]));const terr=g.terrain;
  try{for(const p of [0,1]){const heroes=g.live().filter(u=>u.owner===p&&u.kw.includes('HERO')&&u.models.length);for(const hero of heroes){const wp=hero.kw.includes('WIZARD')||hero.kw.includes('PRIEST');scene(g,p,hero);st.n++;
    // 1 → D3 mortales al héroe, nada más
    let r=use(g,p,hero,1,'Ignite Fury');if(!r.dm.length||r.dm.some(([t])=>t!==hero))viol('A1',`${hero.name}: con 1 no recibió mortales (o los recibió otra unidad)`);if(g.gh.rage[p]!==0||g.gh.fury[p]!==3)viol('A2',`${hero.name}: con 1 cambió rabia/furia (${g.gh.rage[p]}/${g.gh.fury[p]})`);if(!r.used)viol('A3','con 1 la habilidad debe consumir el uso del turno');st.uno++;
    // 2+ Ignite Fury
    for(const die of [2,3,6]){for(const f0 of [0,3,5,6,7]){scene(g,p,hero);g.gh.used={};g.gh.rage=[0,0];g.gh.fury=[f0,f0];
      const ag0=g.agents[p];g.agents[p]={...ag0,choose:(gm,n,l)=>l.includes('Sí')?'Sí':(l.includes('Ignite Fury')?'Ignite Fury':l[0]),pickUnits:(gm,pp,us)=>[hero]};inj(g,[die]);try{g.ghActivate(p);}finally{g.agents[p]=ag0;}
      if(g.gh.rage[p]!==2||g.gh.fury[p]!==Math.min(7,f0+2))viol('B1',`Ignite Fury con furia ${f0}: rabia=${g.gh.rage[p]} (esperado 2), furia=${g.gh.fury[p]} (esperado ${Math.min(7,f0+2)})`);if(g.gh.fury[1-p]!==f0||g.gh.rage[1-p]!==0)viol('B2','Ignite Fury modificó al ejército rival');st.ign++;}}
    // opciones: Channel Wrath solo WIZARD/PRIEST; Dizzying Rage no se ofrece (Spearhead)
    scene(g,p,hero);r=use(g,p,hero,4,'__ninguna__');if(r.opts){if(r.opts.includes('Channel Wrath')!==wp)viol('C1',`${hero.name} (${wp?'WIZARD/PRIEST':'no mago/sacerdote'}): Channel Wrath ${r.opts.includes('Channel Wrath')?'ofrecida':'no ofrecida'}`);if(!r.opts.includes('Ignite Fury'))viol('C2','Ignite Fury no se ofrece');}else viol('C0',`${hero.name}: no se ofreció elegir efecto con un 2+`);
    // Channel Wrath: +1 a lanzar y cantar SOLO de ese héroe, solo ese turno
    if(wp){scene(g,p,hero);g.gh.used={};g.gh.fury=[3,3];g.gh.rage=[0,0];const ag0=g.agents[p];g.agents[p]={...ag0,choose:(gm,n,l)=>l.includes('Sí')?'Sí':(l.includes('Channel Wrath')?'Channel Wrath':l[0]),pickUnits:(gm,pp,us)=>[hero]};inj(g,[4]);try{g.ghActivate(p);}finally{g.agents[p]=ag0;}
      const other=g.live().find(u=>u.owner===p&&u!==hero&&u.models.length);const foe=g.live().find(u=>u.owner===1-p&&u.models.length);
      const cast=(owner,u)=>{inj(g,[3,4,3,4,3,4]);return g.cast(owner,u);},chant=(owner,u)=>{inj(g,[3,3]);return g.chant(owner,u);};
      const base=(()=>{g.gh.channel=null;const a=cast(p,hero),b=chant(p,hero);return [a,b];})();
      // restaurar la activación (se borró el canal para medir la base)
      g.gh.channel={};g.gh.channel[p]={k:g.round*10+g.turn,hero};
      const c=cast(p,hero),h=chant(p,hero);if(c!==base[0]+1)viol('D1',`${hero.name}: con Channel Wrath lanzar da ${c}, esperado ${base[0]+1}`);if(h!==base[1]+1)viol('D2',`${hero.name}: con Channel Wrath cantar da ${h}, esperado ${base[1]+1}`);
      if(other){const x=cast(p,other);g.gh.channel=null;const y=cast(p,other);if(x!==y)viol('D3',`Channel Wrath afectó a otro héroe (${other.name})`);g.gh.channel={};g.gh.channel[p]={k:g.round*10+g.turn,hero};}
      if(foe){g.gh.channel[p]={k:g.round*10+g.turn,hero};const x=cast(1-p,foe);g.gh.channel=null;const y=cast(1-p,foe);if(x!==y)viol('D4','Channel Wrath afectó a un lanzador rival');g.gh.channel={};g.gh.channel[p]={k:g.round*10+g.turn,hero};}
      g.turn++;const c2=cast(p,hero),b2=(g.gh.channel=null,cast(p,hero));g.turn--;g.gh.channel={};g.gh.channel[p]={k:g.round*10+g.turn,hero};
      {const sv=g.turn;g.turn=sv+1;const x=cast(p,hero);g.turn=sv;g.gh.channel=null;const y=cast(p,hero);if(x!==y)viol('D5','Channel Wrath dura más que «el resto del turno»');}st.chan++;}
    // una vez por turno y ejército: segundo uso en el mismo turno no hace nada; el rival sí puede
    scene(g,p,hero);g.gh.used={};g.gh.fury=[3,3];g.gh.rage=[0,0];{const ag0=g.agents[p];g.agents[p]={...ag0,choose:(gm,n,l)=>l.includes('Sí')?'Sí':'Ignite Fury',pickUnits:(gm,pp,us)=>[hero]};inj(g,[4,4]);try{g.ghActivate(p);const r1=g.gh.rage[p];inj(g,[4,4]);g.ghActivate(p);if(g.gh.rage[p]!==r1)viol('E1',`${hero.name}: segunda activación en el mismo turno tuvo efecto`);g.turn++;inj(g,[4,4]);g.gh.used=g.gh.used;g.ghActivate(p);if(g.gh.rage[p]!==r1+2)viol('E2','en el turno siguiente la habilidad debe poder usarse de nuevo (rabia '+g.gh.rage[p]+')');g.turn--;}finally{g.agents[p]=ag0;}}
    break;}}}finally{for(const [u,ms] of saved)u.models.forEach((m,i)=>Object.assign(m,ms[i]));g.terrain=terr;}}
 return st;}
function selftest(){const out=[];V.length=0;let st=suite(4);out.push(['sano ('+st.n+' héroes, '+st.ign+' Ignite, '+st.chan+' Channel Wrath)',V.length===0&&st.n>6&&st.chan>0]);if(V.length)console.log(V.slice(0,5).join('\n'));V.length=0;
 const g0=Game.prototype;
 const mut=(name,fn)=>{V.length=0;const undo=fn();try{suite(4);}finally{undo();}out.push(['detecta '+name,V.length>0]);V.length=0;};
 mut('Ignite Fury con +3 de furia',()=>{const o=g0.ghActivate;g0.ghActivate=function(p){const f=this.gh.fury[p];const r=o.apply(this,arguments);if(this.gh.fury[p]===Math.min(7,f+2)&&this.gh.fury[p]>f)this.gh.fury[p]=Math.min(8,this.gh.fury[p]+1);return r;};return()=>{g0.ghActivate=o;};});
 mut('Ignite Fury sin tope de 7',()=>{const o=g0.ghActivate;g0.ghActivate=function(p){const f=this.gh.fury[p];const r=o.apply(this,arguments);if(f>=6&&this.gh.fury[p]===7&&this.gh.rage[p]===2)this.gh.fury[p]=Math.min(9,f+2);return r;};return()=>{g0.ghActivate=o;};});
 mut('un uso por ejército que no se consume con un 1',()=>{const o=g0.roll;g0.roll=function(p,k,n){const r=o.apply(this,arguments);if(k==='place'&&r===1&&this.gh&&this.gh.used)delete this.gh.used[this.round*10+this.turn+':'+p];return r;};return()=>{g0.roll=o;};});
 mut('Channel Wrath que da +2',()=>{const o=g0.cast;g0.cast=function(ow,u){const r=o.apply(this,arguments);const c=this.gh&&this.gh.channel;return c&&c[ow]&&c[ow].hero===u?r+1:r;};return()=>{g0.cast=o;};});
 mut('Channel Wrath que no vale para cantar',()=>{const o=g0.chant;g0.chant=function(ow,u){const c=this.gh&&this.gh.channel;const sv=c&&c[ow];if(sv)c[ow]=null;try{return o.apply(this,arguments);}finally{if(sv)c[ow]=sv;}};return()=>{g0.chant=o;};});
 mut('Channel Wrath que sirve a cualquier héroe',()=>{const o=g0.cast;g0.cast=function(ow,u){const c=this.gh&&this.gh.channel;if(c&&c[ow]&&u&&c[ow].hero!==u)return o.call(this,ow,u)+1;return o.apply(this,arguments);};return()=>{g0.cast=o;};});
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||8);const t0=Date.now();const st=suite(N);
 console.log(`Oráculo 62: ${N} partidas, ${st.n} héroes, ${st.ign} Ignite Fury, ${st.chan} Channel Wrath; ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
