'use strict';
// ORÁCULO 65 — FIGHT THROUGH THE PAIN (tarjeta GH 792x645_x_967f4467.png + FAQ oficial GH 2026-27: «¿se gastan los dados de rabia de uno en uno o todos a la vez? — All at once»).
// Carta: «Before allocating damage to a friendly unit, you can spend any number of rage dice. For each rage dice spent, reduce your fury level by 1, to a minimum of 0, then roll a dice. On a 3+, remove 1 damage point from that unit's damage pool.»
// FALLOS REALES del motor (corregidos): (1) no se podían gastar más dados que furia (con furia 0 no se ofrecía) ni más que daño; la tarjeta solo dice «any number» y que la furia baja «to a minimum of 0»; (2) el daño mortal que una unidad se hace a sí misma con los 1 de Eruption of Fury estaba excluido de la pasiva sin que la tarjeta lo diga.
//   node audit/gh_oracle65.js [partidas=6] | --selftest
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const {files}=S;const {Game}=require('../engine/game.js');const P=Game.prototype;
const LIMITS=['Tarjeta transcrita de una foto y FAQ leída de Wahapedia/Warhammer Community (no PDF oficial).','Orden respecto a las tiradas de salvación (ward/save): «before allocating damage» se interpreta como antes de la asignación y de los wards/salvaciones (como hace el motor); la FAQ no lo precisa.','«All at once»: se comprueba que todos los dados gastados se tiran aunque el daño ya esté anulado y que la decisión se toma una sola vez (una sola pregunta por daño); no se verifica el texto de la ventana.','La decisión de gastar (cuántos) de la IA sale del agente (autoaprendizaje); aquí se inyecta.'];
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
function suite(partidas){const st={n:0};const nF=files.length;
 for(let k=0;k<partidas;k++){const g=mk(7700+k,files[(k*3)%nF],files[(k*3+23)%nF],1+(k%12));if(!g)continue;g.round=1;g.turn=1;try{g.ghStart();}catch(e){viol('P0','ghStart: '+e.message);}
  for(const p of [0,1]){const tgt=g.live(p).find(u=>u.models.length&&!u.reserve);if(!tgt)continue;
   for(const [rage,fury,pool,spend,rolls] of [[3,3,5,2,[3,2]],[3,0,5,2,[3,6]],[2,1,5,2,[3,3]],[4,2,1,3,[6,6,6]],[3,3,4,0,[]],[1,1,3,1,[2]],[5,7,10,5,[1,2,3,4,5]],[2,0,0,2,[3,3]]]){
    g.gh.rage=[0,0];g.gh.fury=[0,0];g.gh.rage[p]=rage;g.gh.fury[p]=fury;const ag0=g.agents[p];let asked=0;g.agents[p]={...ag0,choose:(gm,n,l,x)=>{if(/Fight Through/i.test(n)){asked++;return String(spend);}return l[0];}};
    const q=rolls.slice();const rd=g.rng.d6;g.rng.d6=()=>q.length?q.shift():1;let h;try{h=g.ghFightThroughPain(tgt,pool);}catch(e){viol('P1','lanza: '+e.message);}finally{g.agents[p]=ag0;g.rng.d6=rd;}
    st.n++;if(pool<=0){if(h||asked)viol('F0','sin daño por asignar no debe ofrecer la pasiva');continue;}
    const n=Math.min(spend,rage);const ok=rolls.slice(0,n).filter(x=>x>=3).length;const exp=Math.min(ok,pool);
    if(h!==exp)viol('F1',`rage ${rage}, furia ${fury}, daño ${pool}, gasta ${spend}, tiradas ${rolls}: quitó ${h} (esperado ${exp})`);
    if(g.gh.rage[p]!==rage-n)viol('F2',`rage ${rage}, gasta ${spend}: quedan ${g.gh.rage[p]} (esperado ${rage-n})`);
    if(g.gh.fury[p]!==Math.max(0,fury-n))viol('F3',`furia ${fury}, gasta ${n}: queda ${g.gh.fury[p]} (esperado ${Math.max(0,fury-n)})`);
    if(g.gh.fury[1-p]!==0||g.gh.rage[1-p]!==0)viol('F4','tocó al ejército rival');
    if(asked>1)viol('F5',`preguntó ${asked} veces (todos los dados a la vez)`);
    if(rage<=0&&asked)viol('F6','ofrecida sin dados de rabia');}
   // también vale para el daño mortal autoinfligido de Eruption of Fury (la carta no lo excluye)
   {g.gh.rage=[0,0];g.gh.fury=[3,3];g.gh.rage[p]=2;const ag0=g.agents[p];let asked=0;g.agents[p]={...ag0,choose:(gm,n,l)=>{if(/Fight Through/i.test(n)){asked++;return '0';}return l[0];}};
    const rd=g.rng.d6;g.rng.d6=()=>4;const hp0=tgt.dmg;try{g.mortal(tgt,1,tgt);}catch(e){}finally{g.agents[p]=ag0;g.rng.d6=rd;tgt.dmg=hp0;}
    if(!asked)viol('M1','el daño mortal que la unidad se hace a sí misma no ofrece Fight Through the Pain');}
  }}
 return st;}
function selftest(){const out=[];V.length=0;let st=suite(4);out.push(['sano ('+st.n+' casos)',V.length===0&&st.n>20]);if(V.length)console.log(V.slice(0,5).join('\n'));V.length=0;
 const mut=(name,fn)=>{V.length=0;const undo=fn();try{suite(4);}finally{undo();}out.push(['detecta '+name,V.length>0]);V.length=0;};
 mut('el límite de gasto por la furia',()=>{const o=P.ghFightThroughPain;P.ghFightThroughPain=function(t,pool){if(this.gh.fury[t.owner]<=0)return 0;return o.apply(this,arguments);};return()=>{P.ghFightThroughPain=o;};});
 mut('el límite de gasto por el daño',()=>{const o=P.ghFightThroughPain;P.ghFightThroughPain=function(t,pool){const ag=this.agents[t.owner];const c=ag.choose;ag.choose=(gm,n,l,x)=>{const r=c.apply(ag,arguments);return String(Math.min(+r||0,pool));};try{return o.apply(this,arguments);}finally{ag.choose=c;}};return()=>{P.ghFightThroughPain=o;};});
 mut('un 4+ en vez de 3+',()=>{const o=P.ghFightThroughPain;P.ghFightThroughPain=function(t,pool){const d=this.rng.d6;this.rng.d6=()=>{const r=d.call(this.rng);return r===3?2:r;};try{return o.apply(this,arguments);}finally{this.rng.d6=d;}};return()=>{P.ghFightThroughPain=o;};});
 mut('la furia que no baja',()=>{const o=P.ghFightThroughPain;P.ghFightThroughPain=function(t,pool){const f=this.gh.fury[t.owner];const r=o.apply(this,arguments);this.gh.fury[t.owner]=f;return r;};return()=>{P.ghFightThroughPain=o;};});
 mut('la pasiva que no se ofrece con daño mortal propio',()=>{const o=P.mortal;P.mortal=function(t,n,s){if(s===t){t._noFTP=true;try{return o.apply(this,arguments);}finally{t._noFTP=false;}}return o.apply(this,arguments);};return()=>{P.mortal=o;};});
 mut('un daño no limitado por la reserva (quita más que el daño)',()=>{const o=P.ghFightThroughPain;P.ghFightThroughPain=function(t,pool){return o.apply(this,arguments)+(pool===1?1:0);};return()=>{P.ghFightThroughPain=o;};});
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||6);const t0=Date.now();const st=suite(N);
 console.log(`Oráculo 65: ${N} partidas, ${st.n} casos de Fight Through the Pain; ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
