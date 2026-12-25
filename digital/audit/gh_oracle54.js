'use strict';
// ORÁCULO 54 — DESPLIEGUE CON PEANAS OVALADAS (cierra el límite del oráculo 8: «peanas ovaladas/rectangulares: no se comprueba territorio ni 9" ni solapes»).
// Partidas reales de despliegue en los 12 mapas del General's Handbook × atacante J1/J2 × varias semillas, con ejércitos que llevan peanas ovaladas. Con la geometría independiente (audit/lib_oval.js, contorno a 360 puntos; auditada en el 47) se comprueba:
//   D1 cada unidad ovalada desplegada está WHOLLY dentro de su territorio (ninguna parte de la peana toca una celda de otra letra) y dentro del tablero;  D2 a más de 9" del territorio enemigo (hueco real de la peana a las celdas del enemigo >9");
//   D3 ninguna peana ovalada solapa (>2e-3") con otro modelo;  D4 las unidades ovaladas colocadas por reglas especiales de después del despliegue (lista NOSETUP del oráculo 8) quedan exentas de D1/D2 y se cuentan.
//   node audit/gh_oracle54.js [semillas=2] | --selftest
const path=require('path');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const G=require('../engine/geom.js');const L=require('./lib_oval.js');const {files}=S;const {Game}=require('../engine/game.js');const P=Game.prototype;const MAPS=require('../engine/gh_maps.json').plans;
const LIMITS=['El mapa de territorios (celdas 15×11" con letras A/D) y las 12 cartografías se toman de gh_maps.json, auditado en el oráculo 8 contra el libro; aquí solo se audita la peana ovalada contra esas celdas.','Las unidades de NOSETUP (despliegue especial: infiltradores, reserva, etc.) se eximen de D1/D2 como en el oráculo 8 (la regla concreta de cada una se audita en 15–17).','Se prueban los ejércitos que llevan peanas ovaladas en pares rotados por semillas; no los 55 ejércitos × 12 mapas × 2 atacantes completos (coste).','Frontera: tolerancia 2e-3" en los hechos geométricos; solo elipses, sin peanas poligonales en los datos.','El orden y la alternancia del despliegue, y que cada unidad se despliegue una vez, no se repiten aquí (oráculo 8).'];
const NOSETUP=/^(Tzaangor Enlightened|Squig Hoppers|Pusgoyle Blightlord|Plaguebearers|Bladegheist Revenants|Dreadscythe Harridans|Ironguts|Ironblaster|Mournfang Pack|Ogor Gluttons|Brutes|Morghast Archai|Mortek Guard|Chaos Knights|Hunters of Huanchi|Spawn of Chotec|Vargheists|Yndrasta.*|Annihilators)$/;
const V=[];const viol=(r,m)=>{if(V.length<60&&!V.includes(r+': '+m))V.push(r+': '+m);};
const isOvU=u=>u.models.some(L.isOv);const TOL=2e-3;
// distancia de la peana ovalada a la celda [x0,y0,x1,y1] (0 si se tocan o solapan): contorno + centro
function dCell(m,c){const [x0,y0,x1,y1]=c;if(m.x>=x0&&m.x<=x1&&m.y>=y0&&m.y<=y1)return 0;let best=1e18;const pts=L.contorno(m);for(const p of pts){const dx=Math.max(x0-p[0],0,p[0]-x1),dy=Math.max(y0-p[1],0,p[1]-y1);const d=Math.hypot(dx,dy);if(d<best)best=d;}
 // vértices de la celda dentro de la peana (la celda queda dentro del óvalo)
 for(const q of [[x0,y0],[x1,y0],[x1,y1],[x0,y1]])if(L.inside(m,q[0],q[1]))return 0;
 // un borde de la celda atravesando la peana sin vértices dentro: muestreo del borde
 for(let t=0;t<=1;t+=0.01)for(const q of [[x0+(x1-x0)*t,y0],[x0+(x1-x0)*t,y1],[x0,y0+(y1-y0)*t],[x1,y0+(y1-y0)*t]])if(L.inside(m,q[0],q[1]))return 0;
 return best;}
const cells=(M,Lt)=>{const out=[];for(let cy=0;cy<4;cy++)for(let cx=0;cx<4;cx++)if(M.territory[cy][cx]===Lt)out.push([cx*15,cy*11,(cx+1)*15,(cy+1)*11]);return out;};
const dTerr=(m,cs)=>cs.reduce((b,c)=>Math.min(b,dCell(m,c)),1e18);
function check(g,M,A,ctx,st,post){if(post)post(g,M);
 for(const u of g.units){if(!u.models||!u.models.length||u.reserve||!isOvU(u))continue;const Lw=u.owner===A?'A':'D',Le=u.owner===A?'D':'A';const late=NOSETUP.test(u.name);const csOther=[...cells(M,Le)],csOwnNot=csOther;const csEn=cells(M,Le);
  // las celdas «de otra letra» = todas las que no son de la letra propia (incluye la franja neutra si existe)
  const notOwn=[];for(let cy=0;cy<4;cy++)for(let cx=0;cx<4;cx++)if(M.territory[cy][cx]!==Lw)notOwn.push([cx*15,cy*11,(cx+1)*15,(cy+1)*11]);
  for(const m of u.models){st.mod++;
   if(late){st.late++;}else{const msh={...m,r:m.r-TOL,bx:m.bx!==undefined?m.bx-TOL:undefined,bz:m.bz!==undefined?m.bz-TOL:undefined};if(dTerr(msh,notOwn)===0)viol('D1',`${u.name} J${u.owner+1} (${m.x.toFixed(1)},${m.y.toFixed(1)}) no está wholly en su territorio (${ctx})`);
    const [hx,hy]=L.extI(m);if(m.x-hx<-TOL||m.y-hy<-TOL||m.x+hx>60+TOL||m.y+hy>44+TOL)viol('D1',`${u.name} J${u.owner+1} sale del tablero (${ctx})`);
    const de=dTerr(m,csEn);if(de<=9-TOL)viol('D2',`${u.name} J${u.owner+1} a ${de.toFixed(2)}" del territorio enemigo (>9" exigido) (${ctx})`);}
   for(const o of g.units){if(o.destroyed||o.reserve)continue;for(const q of o.models){if(q===m)continue;if(Math.hypot(m.x-q.x,m.y-q.y)>=m.r+q.r)continue;const ms={...m,r:m.r-TOL,bx:m.bx!==undefined?m.bx-TOL:undefined,bz:m.bz!==undefined?m.bz-TOL:undefined};if(L.overlapI(ms,q))viol('D3',`${u.name} J${u.owner+1} solapa con ${o.name} (${ctx})`);}}}}}
function suite(semillas,post){const st={games:0,uni:0,mod:0,late:0};const n=files.length;
 for(let seed=1;seed<=semillas;seed++)for(let plan=1;plan<=12;plan++)for(const att of [0,1]){let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};const k=seed*24+plan*2+att;
  try{S.run(seed*100+plan,files[(k*5)%n],files[(k*5+23)%n],false,{deploy:true,pre:{attacker:att,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=plan;x.cfg.W=60;x.cfg.H=44;x.cfg.attacker=att;x.cfg.defender=1-att;}});}catch(e){continue;}finally{P.runBattle=o;}
  if(!g)continue;const M=MAPS[plan];st.games++;const before=g.units.filter(isOvU).length;st.uni+=before;check(g,M,g.cfg.attacker,`plan ${plan} semilla ${seed} atacante J${att+1}`,st,post);}
 return st;}
function selftest(){const out=[];V.length=0;let st=suite(1);out.push(['sano: sin violaciones ('+st.games+' despliegues, '+st.uni+' unidades ovaladas, '+st.mod+' modelos)',V.length===0&&st.mod>10]);if(V.length)console.log(V.slice(0,4).join('\n'));V.length=0;
 const mut=(name,fn,post)=>{V.length=0;suite(1,post);out.push(['detecta '+name,V.some(v=>v.startsWith(fn))]);V.length=0;};
 const tgt=g=>g.units.filter(u=>isOvU(u)&&!NOSETUP.test(u.name))[0];
 mut('una peana ovalada a caballo del territorio enemigo','D1',(g,M)=>{for(const u of g.units){if(!isOvU(u)||NOSETUP.test(u.name))continue;const A=g.cfg.attacker;const Le=u.owner===A?'D':'A';for(let cy=0;cy<4;cy++)for(let cx=0;cx<4;cx++)if(M.territory[cy][cx]===Le){u.models[0].x=cx*15+0.2;u.models[0].y=cy*11+5;return;}}});
 mut('una peana ovalada a 3" del enemigo','D2',(g,M)=>{for(const u of g.units){if(!isOvU(u)||NOSETUP.test(u.name))continue;const A=g.cfg.attacker;const Le=u.owner===A?'D':'A';for(let cy=0;cy<4;cy++)for(let cx=0;cx<4;cx++)if(M.territory[cy][cx]===Le){u.models[0].x=cx*15+7;u.models[0].y=cy*11+5.5;return;}}});
 mut('una peana ovalada encima de otra unidad','D3',(g)=>{const u=g.units.find(x=>isOvU(x));const o=g.units.find(x=>x!==u&&x.models.length&&!x.reserve);if(u&&o){u.models[0].x=o.models[0].x;u.models[0].y=o.models[0].y;}});
 mut('una peana ovalada fuera del tablero','D1',(g)=>{const u=g.units.find(x=>isOvU(x)&&!NOSETUP.test(x.name));if(u)u.models[0].x=-1;});
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||2);const t0=Date.now();const st=suite(N);
 console.log(`Oráculo 54: ${st.games} despliegues (12 mapas × 2 atacantes × ${N} semillas), ${st.uni} unidades ovaladas, ${st.mod} modelos, ${st.late} modelos de despliegue especial eximidos; ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
