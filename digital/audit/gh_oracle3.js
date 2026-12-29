'use strict';
// ORÁCULO 3 de GH 2026-27 — por EXPERIMENTO (caja negra): fuerza estados y repite miles de veces las funciones del motor,
// comparándolas con fórmulas recalculadas desde el TEXTO de las reglas. Independiente de gh_oracle.js (invariantes de partida) y gh_oracle2.js (observación).
// Uso: node audit/gh_oracle3.js [N=1]   (N multiplica repeticiones)  ·  SEED=n
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const {run,files}=require('../engine/sim_test.js');const {Game}=require('../engine/game.js');const TAC=require('../engine/gh_tactics.js');
const MAPS=require('../engine/gh_maps.json').plans;const MUL=+process.argv[2]||1;
const LIMITS=[
 'Habilidades de arma probadas por estadística (Crit Auto-wound, Crit Mortal, Crit 2 Hits, Charge +1 Damage, Anti-X +1 Rend, Anti-charge +1 Rend, Companion sin efecto numérico) solo en combate cuerpo a cuerpo, sin ward y con salvación 2+..6+; combinaciones entre habilidades, repeticiones de tirada y modificadores de hit/wound de habilidades de unidad no se recalculan.',
 'Cobertura (-1 a impactar), obscuring, impasable, inestable y línea de visión NO tienen oráculo independiente aquí (la visibilidad de combate usa el modelo 3D del motor); el fuzz de tácticas se hace sin terreno, así que 6B (visibilidad) solo se valida en campo abierto.',
 'Eruption of Fury: comprobadas la tirada de 6 (D3 mortales a cada enemigo en combate, furia rival +1 hasta 7), la de 1 (D3 mortales a la propia unidad, sin ward), el gasto de dados y que no haya críticos; el resultado de las tiradas de ataque normales se compara por media (estadística), no tirada a tirada. D3 se verifica por media.',
 'Fight Through the Pain: comprobado dados gastados = furia que baja, mínimo 0, éxito en 3+; la decisión de cuántos dados gastar es de la IA/jugador y se fuerza al máximo.',
 'Activate Place of Power: se verifica la probabilidad de la tirada (1 / 2+), los 2 dados de rabia y +2 furia (máx 7) de Ignite Fury y D3 mortales con un 1; Channel Wrath/Dizzying Rage no se verifican (no modelado).',
 'Control de objetivos probado por fuzz con unidades de base redonda y solo cuando ninguna unidad toca dos objetivos; no se prueba el uso de dos objetivos por una unidad, ni los modificadores de habilidades.',
 'Tácticas: fuzz diferencial de 1A, 2A, 2B, 2C, 3B, 4A, 4B, 4C, 5A, 5B, 6A, 6B con estados aleatorios (4 planes); NO verificadas por fuzz: 1B, 1C, 3A, 3C, 5C, 6C; 6A solo comprueba la bandera dareOK; 6B sin línea de vista; la transcripción de las cartas (OCR) no se contrasta con una segunda fuente.',
 'Territorio: se compara territory()/distTo() con la cuadrícula A/D/N del libro en 4000 puntos por plan y jugador; la cuadrícula en sí sale de las fotos (clasificada por color).',
 'Unidades de base ovalada se tratan como redondas en los fuzz (oráculos 3 y 4) para poder usar a ambos ejércitos.',
 'RNG: uniformidad χ² de los d6 de impactar/salvar y 2D6 de carga con p≈1e-4; no es una prueba criptográfica.'];
const V={},CHK={};const hit=id=>{CHK[id]=(CHK[id]||0)+1;};const viol=(id,msg)=>{(V[id]=V[id]||[]).push(msg);};
let q=+process.env.SEED||424242;const rnd=()=>{q=(q*16807)%2147483647;return q/2147483647;};const ri=(a,b)=>a+Math.floor(rnd()*(b-a+1));
const pr=x=>Math.max(0,Math.min(5/6,(7-x)/6));
const mkGame=plan=>{let g=null;const P=Game.prototype,o=P.runBattle;P.runBattle=function(){g=this;return{};};try{run(1,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=plan;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}g.gh.fury=[0,0];g.gh.rage=[0,0];g.round=1;g.turn=1;g.terrain=[];return g;};
// ---------- A. habilidades de arma ----------
{const g=mkGame(1);const att=g.units.find(u=>u.owner===0&&u.models.length>=3&&u.models.length<=12),tgt=g.units.find(u=>u.owner===1);
 const ring=()=>{att.models.forEach((m,i)=>{const a=i*6.2832/att.models.length;m.x=30+Math.cos(a)*2.2;m.y=22+Math.sin(a)*2.2;});tgt.models.forEach(m=>{m.x=30;m.y=22;});};ring();
 const key=g.round*10+g.turn;const n=att.models.length;
 const cases=[
  {ab:'Crit (Auto-wound)',exp:(A,h,w,sv,rd,d)=>n*A*((1/6)*(1-svp(sv,rd))*d+(pr(h)-1/6)*pr(w)*(1-svp(sv,rd))*d)},
  {ab:'Crit (Mortal)',exp:(A,h,w,sv,rd,d)=>n*A*((1/6)*d+(pr(h)-1/6)*pr(w)*(1-svp(sv,rd))*d)},
  {ab:'Crit (2 Hits)',exp:(A,h,w,sv,rd,d)=>n*A*((2/6)+(pr(h)-1/6))*pr(w)*(1-svp(sv,rd))*d},
  {ab:'Charge (+1 Damage)',pre:()=>{att.chargedTurn=key;},exp:(A,h,w,sv,rd,d)=>n*A*pr(h)*pr(w)*(1-svp(sv,rd))*(d+1)},
  {ab:'Anti-INFANTRY (+1 Rend)',pre:()=>{if(!tgt.kw.includes('INFANTRY'))tgt.kw.push('INFANTRY');},exp:(A,h,w,sv,rd,d)=>n*A*pr(h)*pr(w)*(1-svp(sv,rd+1))*d},
  {ab:'Anti-charge (+1 Rend)',pre:()=>{tgt.chargedTurn=key;},exp:(A,h,w,sv,rd,d)=>n*A*pr(h)*pr(w)*(1-svp(sv,rd+1))*d},
  {ab:'Companion',exp:(A,h,w,sv,rd,d)=>n*A*pr(h)*pr(w)*(1-svp(sv,rd))*d}];
 function svp(sv,rd){const s=sv+rd;return s>6?0:Math.min(5/6,(7-s)/6);}
 for(const c of cases)for(let k=0;k<6;k++){const h=ri(2,6),w=ri(2,6),sv=ri(2,6),rd=ri(0,2),d=ri(1,3),A=ri(1,3);att.chargedTurn=-1;tgt.chargedTurn=-1;tgt.kw=tgt.kw.filter(x=>x!=='INFANTRY');ring();c.pre&&c.pre();
  att.weapons=[{n:'T',k:'melee',a:String(A),h:h+'+',w:w+'+',r:String(rd),d:String(d),ab:c.ab}];tgt.sv=sv;tgt.ward=0;tgt.hp=1e5;
  const N=1500*MUL;let tot=0,t2=0;for(let i=0;i<N;i++){tgt.dmg=0;const pool=g.attack(att,tgt,'melee',{});if(pool>0)g.applyDamage(tgt,pool,att);const x=tgt.dmg;tot+=x;t2+=x*x;}
  const mean=tot/N,se=Math.sqrt(Math.max(0,t2/N-mean*mean)/N),exp=c.exp(A,h,w,sv,rd,d);hit('ABIL-'+c.ab);const z=se>0?(mean-exp)/se:0;
  if(Math.abs(z)>4.5)viol('ABIL',`${c.ab}: h${h}+ w${w}+ sv${sv}+ rend${rd} A${A} D${d}: media ${mean.toFixed(2)} vs esperado ${exp.toFixed(2)} (z=${z.toFixed(1)})`);}
 // ---------- B. temporada: Eruption of Fury ----------
 {const G=require('../engine/geom.js');const p=0;g.agents[0]={choose:(gm,name,list)=>name.includes('Eruption')&&/dados/.test(name)?list[list.length-1]:list[0]};
  att.fx=[];tgt.fx=[];att.models.forEach((m,i)=>{m.x=30+(i%3)*0.1;m.y=22;});tgt.models.forEach(m=>{m.x=30;m.y=22+att.models[0].r+tgt.models[0].r+0.3;});
  att.weapons=[{n:'T',k:'melee',a:'1',h:'4+',w:'4+',r:'0',d:'1',ab:'Crit (Mortal)'}];att.hp=tgt.hp=1e5;tgt.sv=7;tgt.ward=0;
  for(const nd of [1,2,3]){const N=2500*MUL;let dT=0,dU=0,dF=0,rageBad=0,fb=0;
   for(let i=0;i<N;i++){att.dmg=0;tgt.dmg=0;g.gh.rage=[3,0];g.gh.fury=[0,0];g.gh.fury[1]=0;g.agents[0].choose=(gm,name,list)=>/Eruption/.test(name)&&/dados/.test(name)?String(Math.min(nd,list.length-1)):list[0];g.ghEruption(att,tgt,[tgt]);dT+=tgt.dmg;dU+=att.dmg;dF+=g.gh.fury[1];if(g.gh.rage[0]!==3-nd)rageBad++;}
   hit('ERUPT');if(rageBad)viol('ERUPT-RAGE',`${nd} dados: el gasto de rabia no es ${nd} en ${rageBad} casos`);
   // sin críticos: la Crit (Mortal) no debe aplicar; daño al objetivo = hits normales (4+ → 1/2) * wound 4+ (1/2) * sin save (sv 7) * d1 + mortales por 6: nd/6*2 (un enemigo en combate) 
   const expT=nd*(pr(4)*pr(4))+nd*(1/6)*2;const expU=nd*(1/6)*2;const expF=nd*(1/6);
   const chk=(name,mean,exp,sd)=>{const se=sd/Math.sqrt(N);const z=(mean-exp)/se;hit('ERUPT-'+name);if(Math.abs(z)>4.5)viol('ERUPT-'+name,`${nd} dados: media ${mean.toFixed(3)} vs esperado ${exp.toFixed(3)} (z=${z.toFixed(1)})`);};
   chk('daño-obj',dT/N,expT,Math.sqrt(nd*1.6+0.2));chk('daño-propio',dU/N,expU,Math.sqrt(nd*0.5+0.1));chk('furia-rival',dF/N,expF,Math.sqrt(nd*0.14+0.01));}}
 // ---------- B2. Fight Through the Pain ----------
 {g.agents[1]={choose:(gm,name,list)=>/rabia/.test(name)?list[list.length-1]:list[0]};tgt.owner=1;const N=3000*MUL;
  for(const [rg,fy,pool] of [[5,5,6],[3,7,6],[4,2,9],[2,5,1]]){let heal=0,fb=0,rb=0;const nsp=rg;/* tarjeta: «any number of rage dice»; se gasta toda la rabia; la furia baja a un mínimo de 0 */const bin=(n,k)=>{let c=1;for(let i=0;i<k;i++)c=c*(n-i)/(i+1);return c*Math.pow(4/6,k)*Math.pow(2/6,n-k);};let em=0,e2=0;for(let k=0;k<=nsp;k++){const hh=Math.min(k,pool);em+=bin(nsp,k)*hh;e2+=bin(nsp,k)*hh*hh;}
   for(let i=0;i<N;i++){g.gh.rage=[0,rg];g.gh.fury=[0,fy];const h=g.ghFightThroughPain(tgt,pool);heal+=h;if(g.gh.fury[1]!==Math.max(0,fy-nsp))fb++;if(g.gh.rage[1]!==rg-nsp)rb++;}
   hit('FTTP');const mean=heal/N,exp=em,sd=Math.sqrt(Math.max(1e-12,e2-em*em)/N);if(Math.abs(mean-exp)>4.5*sd+1e-9)viol('FTTP',`rage${rg} fury${fy} pool${pool}: cura media ${mean.toFixed(3)} vs ${exp.toFixed(3)}`);
   if(fb)viol('FTTP-FURIA',`rage${rg} fury${fy}: la furia no baja ${nsp} (${fb} casos)`);if(rb)viol('FTTP-RAGE',`rage${rg} fury${fy}: los dados de rabia no bajan ${nsp} (${rb} casos)`);}
  tgt.owner=1;}
}
// ---------- B3. Activate Place of Power ----------
{const g=mkGame(1);const pops=[];/* se fuerza un terreno PoP */const hero=g.units.find(u=>u.owner===0&&u.kw.includes('HERO'));
 if(hero){g.terrain=[{kind:'pop',pop:true,noCover:true,x0:20,y0:20,x1:24,y1:24,cx:22,cy:22}];hero.models.forEach((m,i)=>{m.x=22+i*0.1;m.y=22;});hero.fx=[];hero.dmg=0;hero.hp=1e5;
  g.agents[0]={choose:(gm,name,list)=>/Ignite|Fury|Activar|Place/i.test(name+list.join())?(list.find(x=>/Ignite/i.test(x))||list[0]):list[0],pickUnits:(gm,p,us)=>[hero]};
  const N=4000*MUL;let ones=0,rageGain=0,furyGain=0,done=0,dmg=0;
  for(let i=0;i<N;i++){g.gh.rage=[0,0];g.gh.fury=[3,0];g.gh.used={};hero.dmg=0;
   try{g.ghActivate(0);}catch(e){viol('POP-CRASH',e.message);break;}
   const used=!!g.gh.used[g.round*10+g.turn+':0'];if(!used)continue;done++;if(hero.dmg>0&&g.gh.rage[0]===0)ones++;rageGain+=g.gh.rage[0];furyGain+=g.gh.fury[0]-3;dmg+=hero.dmg;}
  hit('POP');if(done>200){const p1=ones/done;const se=Math.sqrt((1/6)*(5/6)/done);if(Math.abs(p1-1/6)>4.5*se)viol('POP-1',`P(1)=${p1.toFixed(3)} vs 1/6 (n=${done})`);
   const exR=(done-ones)*2/done,gotR=rageGain/done;if(Math.abs(gotR-exR)>0.2)viol('POP-RAGE',`rabia media ${gotR.toFixed(2)} vs esperado ${exR.toFixed(2)}`);
   const exF=(done-ones)*Math.min(7-3,2)/done,gotF=furyGain/done;if(Math.abs(gotF-exF)>0.2)viol('POP-FURIA',`furia +${gotF.toFixed(2)} vs +${exF.toFixed(2)}`);if(Math.abs(dmg/Math.max(1,ones)-2)>0.35&&ones>50)viol('POP-D3',`D3 medio ${(dmg/ones).toFixed(2)} vs 2`);}
  else viol('POP-NA',`la activación solo se usó ${done} veces: la prueba no es concluyente`);}}
// ---------- C. territorio y distancia al territorio ----------
for(let plan=1;plan<=12;plan++){const g=mkGame(plan);const M=MAPS[plan],att=g.cfg.attacker;const dd=(p,x,y)=>{let b=1e9,inn=false;for(let cx=0;cx<4;cx++)for(let cy=0;cy<4;cy++){if(M.territory[cy][cx]!==(p===att?'A':'D'))continue;const dx=Math.max(cx*15-x,0,x-(cx+1)*15),dy=Math.max(cy*11-y,0,y-(cy+1)*11);const dsq=Math.hypot(dx,dy);if(dsq===0)inn=true;b=Math.min(b,dsq);}return inn?0:b;};
 for(let i=0;i<4000*MUL;i++){const x=rnd()*60,y=rnd()*44;for(const p of [0,1]){hit('TERR');const exp=dd(p,x,y)===0;const got=!!g.cfg.territory(p)({x,y});if(exp!==got&&dd(p,x,y)>0.0001&&Math.min(x%15,15-x%15,y%11,11-y%11)>1e-3)viol('TERR',`plan ${plan} J${p+1} (${x.toFixed(2)},${y.toFixed(2)}): motor ${got}, libro ${exp}`);
   const dg=g.cfg.distTo(p)({x,y}),de=dd(p,x,y);if(Math.abs(dg-de)>0.06&&!(exp&&dg<=0))viol('DISTT',`plan ${plan} J${p+1} (${x.toFixed(1)},${y.toFixed(1)}): distTo ${dg.toFixed(2)} vs ${de.toFixed(2)}`);}}}
// ---------- D. fuzz de control de objetivos y tácticas ----------
{for(const plan of [1,4,9,11]){const g=mkGame(plan);const M=MAPS[plan],att=g.cfg.attacker;
 for(const u of g.units)if(u.shape){u.shape=undefined;for(const m of u.models){delete m.bx;delete m.bz;m.r=Math.max(m.r||0.6,0.6);}}
 const U=p=>g.units.filter(u=>u.owner===p&&!u.reserve&&!u.destroyed);
 const TA=(p,o)=>{if(T0(p,o.x,o.y))return true;for(const f of [0.5,1])for(let k=0;k<72;k++){const an=2*Math.PI*k/72;if(T0(p,o.x+Math.cos(an)*(o.r||2)*f,o.y+Math.sin(an)*(o.r||2)*f))return true;}return false;}; // Core 32.0: un marcador está «within» el territorio si alguna parte lo toca
 const T0=(p,x,y)=>M.territory[Math.max(0,Math.min(3,Math.floor(y/11)))][Math.max(0,Math.min(3,Math.floor(x/15)))]===(p===att?'A':'D');
 const dT=(p,x,y)=>{let b=1e9;for(let cx=0;cx<4;cx++)for(let cy=0;cy<4;cy++){if(M.territory[cy][cx]!==(p===att?'A':'D'))continue;b=Math.min(b,Math.hypot(Math.max(cx*15-x,0,x-(cx+1)*15),Math.max(cy*11-y,0,y-(cy+1)*11)));}return b;};
 const gapM=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r;const ug=(a,b)=>{let m=1e9;for(const x of a.models)for(const y of b.models)m=Math.min(m,gapM(x,y));return m;};
 const inRange=(o,m)=>Math.hypot(m.x-o.x,m.y-o.y)-m.r-0.7874<=3;
 const E={ // evaluadores independientes (texto de cartas), jugador p
  '1A':(p)=>[...g.gh.dmgPh.values()].some(s=>s.size>=3),
  '2A':(p)=>{const L=U(p).filter(u=>u.models.every(m=>!T0(p,m.x,m.y)&&dT(p,m.x,m.y)>=m.r-1e-9&&dT(p,m.x,m.y)+m.r<=6+1e-9));for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)if(ug(L[i],L[j])<=3+1e-9)return true;return false;},
  '2B':(p)=>{const k=g.round*10+g.turn;return g.objectives.some(o=>{if(!(o.ctrl===p&&TA(1-p,o)))return false;const c=U(p).filter(u=>u.models.some(m=>inRange(o,m)));const A=c.filter(u=>u.movedTurn!==k),B=c.filter(u=>u.chargedTurn===k);return A.some(a=>B.some(b=>b!==a));});},
  '2C':(p)=>U(p).filter(u=>u.models.some(m=>Math.hypot(m.x-30,m.y-22)-m.r<=3)&&!U(1-p).some(e=>ug(u,e)<=3)).length>=3,
  '3B':(p)=>{const cs=[[0,0],[60,0],[0,44],[60,44]];const L=U(p).filter(u=>u.models.every(m=>!T0(p,m.x,m.y)&&dT(p,m.x,m.y)>=m.r-1e-9));for(let a=0;a<4;a++)for(let b=a+1;b<4;b++)for(const x of L)for(const y of L)if(x!==y&&x.models.some(m=>Math.hypot(m.x-cs[a][0],m.y-cs[a][1])-m.r<=9)&&y.models.some(m=>Math.hypot(m.x-cs[b][0],m.y-cs[b][1])-m.r<=9))return true;return false;},
  '4A':(p)=>g.objectives.some(o=>o.ctrl===p&&U(1-p).some(u=>u.models.some(m=>inRange(o,m)))),
  '4B':(p)=>g.gh.killed[p]>g.gh.killed[1-p],
  '4C':(p)=>{const L=g.objectives.filter(o=>TA(1-p,o));return L.length>0&&L.every(o=>o.ctrl===p);},
  '5A':(p)=>{const qs=[[0,0],[1,0],[0,1],[1,1]];const c=U(p).filter(u=>u.models.every(m=>Math.hypot(m.x-30,m.y-22)-m.r>9));const inQ=(u,Q)=>u.models.every(m=>m.x-m.r>=Q[0]*30&&m.x+m.r<=(Q[0]+1)*30&&m.y-m.r>=Q[1]*22&&m.y+m.r<=(Q[1]+1)*22);const used=new Set(),pick=[];const rec=i=>{if(i===4)return pick.filter(u=>u.placedTurn===g.round*10+g.turn).length<=1;for(const u of c.filter(u=>inQ(u,qs[i]))){if(used.has(u))continue;used.add(u);pick.push(u);if(rec(i+1))return true;pick.pop();used.delete(u);}return false;};return rec(0);},
  '5B':(p)=>{const f=g.gh.fugitive[1-p];const fl=f&&!f.destroyed&&!f.reserve&&f.models.length?f:null;return !fl||U(p).filter(u=>!U(1-p).some(e=>ug(u,e)<=3)&&ug(u,fl)<=12).length>=3;},
  '6A':(p)=>g.gh.dareOK===true,
  '6B':(p)=>{const H=U(p).filter(u=>u.kw.includes('HERO'));return H.length>=2&&H.every(h=>U(1-p).some(e=>ug(h,e)<=9))&&g.gh.heroLost[p]===0;}};
 const mismatches={};let nObj=0,nMis=0;
 for(let it=0;it<600*MUL;it++){
  for(const u of g.units){if(u.reserve||u.destroyed)continue;const cx=rnd()*60,cy=rnd()*44,sp=ri(0,1)?1.3:3;u.models.forEach((m,i)=>{const a=i*2.4,rr=Math.sqrt(i)*sp*0.9;m.x=Math.max(0.5,Math.min(59.5,cx+Math.cos(a)*rr));m.y=Math.max(0.5,Math.min(43.5,cy+Math.sin(a)*rr));});u.chargedTurn=rnd()<0.3?g.round*10+g.turn:-1;u.movedTurn=rnd()<0.5?g.round*10+g.turn:-1;u.fx=[];}
  // objetivos: ctrl previo aleatorio
  for(const o of g.objectives){o.ctrl=[null,0,1][ri(0,2)];o.lockRound=0;o.phantom=null;}
  const prev=g.objectives.map(o=>o.ctrl);
  // ¿alguna unidad toca 2 objetivos? entonces se omite el caso
  let multi=false;for(const u of U(0).concat(U(1))){let c=0;for(const o of g.objectives)if(u.models.some(m=>inRange(o,m)))c++;if(c>1)multi=true;}
  if(!multi){try{g.updateControl();}catch(e){viol('OBJFUZZ-CRASH',e.message);break;}
   g.objectives.forEach((o,i)=>{const sc=[0,0];for(const u of g.units){if(u.destroyed||u.reserve)continue;let s=0,c=false;for(const m of u.models)if(inRange(o,m)){c=true;s+=(u.ctl||0);}if(c)sc[u.owner]+=Math.max(1,s);}
    const exp=sc[0]>sc[1]?0:sc[1]>sc[0]?1:prev[i];hit('OBJFUZZ');nObj++;if(o.ctrl!==exp){nMis++;if(nMis<4)viol('OBJFUZZ',`plan ${plan}: ${o.type}(${o.x},${o.y}) motor ${o.ctrl}, esperado ${exp} (marcador ${sc}, previo ${prev[i]})`);}});}
  // tácticas
  g.gh.killed=[ri(0,3),ri(0,3)];g.gh.heroLost=[0,0];g.gh.dmgPh=new Map();g.gh.dareOK=rnd()<0.3;const hs=g.units.filter(u=>u.owner===1&&u.kw.includes('HERO'));g.gh.fugitive=[null,rnd()<0.7&&hs.length?hs[0]:null];g.gh.hideout=[null,null];
  if(rnd()<0.3){const e=U(1)[0];if(e)g.gh.dmgPh.set(e,new Set(['a','b','c']));}
  g.gh.tac=[['1','2','3','4','5','6'],['1','2','3','4','5','6']];
  for(const p of [0,1]){const C=TAC.checks(g,p);for(const id of Object.keys(E)){let a,b;try{a=!!C[id]();}catch(e){a='ERR '+e.message;}b=!!E[id](p);hit('TACFUZZ-'+id);if(a!==b){(mismatches[id]=mismatches[id]||[]).push(`plan ${plan} J${p+1}: motor ${a}, evaluador ${b}`);}}}}
 for(const id of Object.keys(mismatches))viol('TACFUZZ-'+id,`${mismatches[id].length} discrepancias · ej: ${mismatches[id][0]}`);}}
// ---------- E. RNG: uniformidad de d6 ----------
{const hs=new Array(7).fill(0),ss=new Array(7).fill(0),cs=new Array(13).fill(0);const P=Game.prototype,oe=P.emit;
 P.emit=function(ev,d){if(d){if(ev==='hitRoll'&&d.roll>=1&&d.roll<=6)hs[d.roll]++;else if(ev==='saveRoll'&&d.roll>=1&&d.roll<=6)ss[d.roll]++;else if(ev==='chargeRoll'&&d.raw>=2&&d.raw<=12&&!d.reroll)cs[d.raw]++;}return oe.apply(this,arguments);};
 try{for(let plan=1;plan<=12;plan++)for(let sd=1;sd<=2*MUL;sd++){try{run(sd,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=plan;x.cfg.W=60;x.cfg.H=44;}});}catch(e){viol('RNG-CRASH',e.message);}}}finally{P.emit=oe;}
 const chi=(arr,exp)=>{let n=arr.reduce((a,b)=>a+b,0),s=0;for(let i=0;i<arr.length;i++)if(exp[i]>0){const e=n*exp[i];s+=(arr[i]-e)**2/e;}return[s,n];};
 const u6=[0,1/6,1/6,1/6,1/6,1/6,1/6];const tri=[0,0,1,2,3,4,5,6,5,4,3,2,1].map(x=>x/36);
 const [c1,n1]=chi(hs.slice(),u6),[c2,n2]=chi(ss.slice(),u6),[c3,n3]=chi(cs.slice(),tri);hit('RNG');
 if(c1>30)viol('RNG-HIT',`χ²=${c1.toFixed(1)} (n=${n1}) > 30`);if(c2>30)viol('RNG-SAVE',`χ²=${c2.toFixed(1)} (n=${n2}) > 30`);if(n3>300&&c3>40)viol('RNG-CHARGE',`χ²=${c3.toFixed(1)} (n=${n3}) > 40`);
 CHK.RNGn={hit:n1,save:n2,charge:n3,chi:[+c1.toFixed(1),+c2.toFixed(1),+c3.toFixed(1)]};}
console.log('GH oráculo 3 (experimentos)');console.log('Comprobaciones ejecutadas:',JSON.stringify(CHK));
const ids=Object.keys(V);if(!ids.length)console.log('Sin violaciones');for(const id of ids)console.log(`  ${id}: ${V[id].length} · ej: ${V[id].slice(0,2).join(' | ')}`);
console.log('\nLÍMITES / NO VERIFICADO (incluidos en el oráculo):');LIMITS.forEach((l,i)=>console.log(` ${i+1}. ${l}`));
process.exitCode=Object.keys(V).length?1:0; // el ejecutor de mutación (oráculo 76) y la regresión dependen del código de salida
