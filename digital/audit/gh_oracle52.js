'use strict';
// ORÁCULO 52 — ALCANCE DE DISPARO Y DE COMBATE CUERPO A CUERPO POR MODELO CON PEANAS OVALADAS (cierra el límite del oráculo 10, cuya arena sustituía las peanas ovaladas por redondas).
// Escenas dirigidas sobre despliegues reales: una unidad con óvalos (o un objetivo con óvalos) se coloca con el hueco más cercano alrededor de un alcance (6, 9, 12, 18, 24") o de 3" (combate); campo abierto (visibilidad forzada).
// Con la geometría independiente (audit/lib_oval.js, contorno a 360 puntos; auditada en el 47) se verifica contra el motor real:
//   R1 g.reach(att,modelo,arma,objetivo,'ranged') ⇔ algún modelo del objetivo a ≤ alcance del arma (hueco borde a borde);  R2 g.reach(...,'melee') ⇔ algún modelo a <3" estricto;
//   R3 g.shootTargets(u) incluye al objetivo ⇔ hueco de unidad ≤ mayor alcance del arma (y no en combate con otro);  R4 hueco de unidad = mínimo de huecos de modelos.
//   node audit/gh_oracle52.js [partidas=10] | --selftest
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const G=require('../engine/geom.js');const L=require('./lib_oval.js');const {files}=S;const {Game}=require('../engine/game.js');const P=Game.prototype;
const LIMITS=['Se descartan las escenas en que el atacante está a ≤1" de un terreno Obscuring del GH (alcance a la mitad; lo audita el oráculo 59).','Campo abierto: la visibilidad se fuerza a verdadera (g.visible y _modelSeesC); el bloqueo por terreno/modelos con peanas ovaladas lo audita el oráculo 13 (muestreo 3D) y no se repite aquí.','Armas sintéticas sin habilidades (rng 6/9/12/18/24); los modificadores de alcance (fx range) y las habilidades de arma se toman del motor y se auditan en los oráculos 3 y 10.','Guarded Hero (Core 25.0, 12" para INFANTERÍA) se descarta de las escenas (guardFar) y se audita en el oráculo 10 con peanas redondas.','Escenas sintéticas sobre despliegues reales; no se prueban disparos reales de partidas completas con óvalos.','Frontera: si el hueco independiente cae a menos de 2e-3" del umbral la comparación se descarta. Solo elipses; no hay peanas poligonales en los datos.','Las armas reales de las unidades ovaladas no se usan en R1/R2 (se prueba el alcance por modelo con armas sintéticas); R3 sí usa un arma sintética ranged asignada a la unidad.'];
const V=[];const viol=(r,m)=>{if(V.length<60&&!V.includes(r+': '+m))V.push(r+': '+m);};
let RS=5252;const rnd=()=>{RS=(RS*1103515245+12345)&0x7fffffff;return RS/0x7fffffff;};
const isOvU=u=>u.models.some(L.isOv);const clone=m=>({...m});
function mk(seed,fa,fb,plan){let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};try{S.run(seed,fa,fb,false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=plan;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}return g;}
function mG(m,t,lim){let mn=1e18;for(const b of t.models){const bound=Math.hypot(m.x-b.x,m.y-b.y)-m.r-b.r;if(bound>lim)continue;mn=Math.min(mn,L.gapI(m,b));}return mn;}
function uG(A,B,lim){let mn=1e18;for(const a of A.models){const x=mG(a,B,lim);if(x<mn)mn=x;}return mn;}
function colocar(u,e,tg){const orig=u.models.map(clone);const cu={x:u.models.reduce((s,m)=>s+m.x,0)/u.models.length,y:u.models.reduce((s,m)=>s+m.y,0)/u.models.length};
 const ce={x:e.models.reduce((s,m)=>s+m.x,0)/e.models.length,y:e.models.reduce((s,m)=>s+m.y,0)/e.models.length};const ang=rnd()*2*Math.PI;
 const at=d=>{const tx=ce.x+Math.cos(ang)*d-cu.x,ty=ce.y+Math.sin(ang)*d-cu.y;u.models.forEach((m,i)=>{m.x=orig[i].x+tx;m.y=orig[i].y+ty;});return uG(u,e,tg+8);};
 let lo=0,hi=40;for(let i=0;i<14;i++){const mid=(lo+hi)/2;if(at(mid)>tg)hi=mid;else lo=mid;}at((lo+hi)/2);return orig;}
const CAT=[6,9,12,18,24];
function una(g,u,e,hook,st){if(g.guardFar(e))return;const sU=u.models.map(clone),sE=e.models.map(clone);const wSave=u.weapons,ov=g.visible,ms=g._modelSeesC,noS=u.noShootT,fxS=u.fx;
 try{g.visible=()=>true;g._modelSeesC=()=>true;
  for(const mode of ['ranged','melee']){const R=CAT[Math.floor(rnd()*CAT.length)];const tg=mode==='ranged'?R+(rnd()-0.5)*1.6:3+(rnd()-0.5)*1.4;colocar(u,e,tg);
   if(u.models.some(m=>g.units.some(o=>!o.destroyed&&!o.reserve&&o!==u&&o!==e&&o.models.some(q=>G.overlap(m,q)))))continue;
   if(g.ghObscured&&g.ghObscured(u))continue; /* Obscuring GH: alcance a la mitad (oráculo 59) */
   const w={k:'ranged',rng:String(R),a:'1',h:'3+',w:'3+',rd:'-',d:'1',ab:'-',n:'x'};st.esc++;
   // R4 hueco de unidad
   const ui=uG(u,e,60),um=G.unitGap(u,e);if(ui<50&&Math.abs(ui-um)>2e-3)viol('R4',`unitGap motor ${um.toFixed(3)}, independiente ${ui.toFixed(3)}`);
   // R1/R2 por modelo
   for(const m of u.models){const gi=mG(m,e,60);const thr=mode==='ranged'?R:3;if(Math.abs(gi-thr)<2e-3)continue;const exp=mode==='ranged'?gi<=R:gi<3-1e-6;const mot=!!g.reach(u,m,w,e,mode);st.cmp++;if(exp!==mot)viol(mode==='ranged'?'R1':'R2',`${mode}: motor ${mot}, independiente ${exp} (hueco ${gi.toFixed(3)}", umbral ${thr}) ${u.name}→${e.name}`);}
   // R3 shootTargets
   if(mode==='ranged'){u.weapons=[w];u.noShootT=undefined;if(!g.inCombat(u)){const exp=ui<=R;if(Math.abs(ui-R)>=2e-3){const mot=g.shootTargets(u).includes(e);st.cmp++;if(mot!==exp)viol('R3',`shootTargets motor ${mot}, independiente ${exp} (hueco ${ui.toFixed(3)}", alcance ${R}) ${u.name}→${e.name}`);}}}
   if(hook)hook(g,u,e,w,mode);}
 }finally{g.visible=ov;g._modelSeesC=ms;u.weapons=wSave;u.noShootT=noS;u.fx=fxS;u.models.forEach((m,i)=>Object.assign(m,sU[i]));e.models.forEach((m,i)=>Object.assign(m,sE[i]));}}
function suite(partidas,hook){const st={esc:0,cmp:0};const n=files.length;
 for(let k=0;k<partidas;k++){const g=mk(700+k,files[(k*3)%n],files[(k*3+17)%n],1+(k%12));if(!g)continue;const live=g.live().filter(u=>u.models.length);const ovs=live.filter(isOvU);
  for(const u of ovs){const foes=live.filter(e=>e.owner!==u.owner).sort(()=>rnd()-0.5).slice(0,3);for(const e of foes)una(g,u,e,hook,st);}
  for(const e of ovs.slice(0,2)){const mine=live.filter(u=>u.owner!==e.owner&&!isOvU(u)).sort(()=>rnd()-0.5).slice(0,3);for(const u of mine)una(g,u,e,hook,st);}}
 return st;}
function selftest(){const out=[];V.length=0;let st=suite(6);out.push(['sano: sin violaciones ('+st.esc+' escenas, '+st.cmp+' comparaciones)',V.length===0&&st.cmp>30]);if(V.length)console.log(V.slice(0,4).join('\n'));V.length=0;
 const og=G.gap,oR=P.reach,oS=P.shootTargets;
 const m=(name,fn,patch,unpatch)=>{V.length=0;patch();try{suite(6);}finally{unpatch();}out.push(['detecta '+name,V.some(v=>v.startsWith(fn))]);V.length=0;};
 m('un hueco de 0,5" de más','R',()=>{G.gap=(a,b)=>og(a,b)+0.5;},()=>{G.gap=og;});
 m('un hueco que trata el óvalo como círculo','R',()=>{G.gap=(a,b)=>Math.max(0,Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r);},()=>{G.gap=og;});
 m('un alcance cuerpo a cuerpo de 4"','R2',()=>{P.reach=function(att,mm,w,t,mode){if(mode==='melee')return t.models.some(x=>G.gap(mm,x)<4);return oR.apply(this,arguments);};},()=>{P.reach=oR;});
 m('un shootTargets con alcance +2"','R3',()=>{P.shootTargets=function(u){const r=oS.apply(this,arguments);if(r.length)return r;return this.live(1-u.owner).filter(e=>G.unitGap(u,e)<=Math.max(...u.weapons.filter(w=>w.k==='ranged').map(w=>parseInt(w.rng)))+2);};},()=>{P.shootTargets=oS;});
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||12);const t0=Date.now();const st=suite(N);
 console.log(`Oráculo 52: ${N} partidas, ${st.esc} escenas, ${st.cmp} comparaciones; ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
