'use strict';
// ORÁCULO 58 — ALTURAS DEL TERRENO CONTRA LAS MALLAS OBJ ORIGINALES (cierra el límite del oráculo 57: «alturas = rasterización g.featH, no contrastada con las mallas»).
// Lee las 8 mallas OBJ del mod (audit/terr_obj/*.obj.gz, copia comprimida de las de la Workshop) con código propio y calcula la altura exacta de la superficie superior (máximo y de los triángulos que cubren el punto, test baricéntrico propio).
//   A) RASTER: cada celda de 0,25" de engine/terrain_hf.js (altura en pasos de 0,05") frente a la altura exacta de la malla en el centro de la celda (tolerancia 0,026" por redondeo);
//   B) MOTOR: g.featH(R,x,y)>1" frente a la altura exacta de la malla en puntos aleatorios de la huella de la pieza (con las dos orientaciones del rectángulo); solo se exige coincidencia cuando los 9 puntos de la vecindad de ±0,18" caen todos al mismo lado de 1" (±0,03");
//   C) EMPAREJADO: cada entrada de terrain_hf.js corresponde a una malla por sus dimensiones (ancho×fondo) y viceversa.
//   node audit/gh_oracle58.js [puntos=4000] | --selftest
const path=require('path'),fs=require('fs'),zlib=require('zlib');process.chdir(path.join(__dirname,'..','engine'));
const S=require('../engine/sim_test.js');const {Game}=require('../engine/game.js');const P=Game.prototype;const HFD=require('../engine/terrain_hf.js');
const LIMITS=['Los factores de escala de las mallas (Crypt of Blood ×4,65 y Diagonal Terrain ×0,6; el resto ×1) y la rotación de colocación vienen de tools/mk_hf.py (escala del objeto en el mod); NO se contrastan con el guardado original del mod (solo se comprueba que ancho×fondo escalados coinciden con terrain_hf.js).','La asignación «tipo de pieza del juego → malla concreta» (p. ej. Domicile del jugador A/B, Ruined Manor 1/2) no se puede verificar con las mallas: se comprueba que cada tipo usa una malla de sus dimensiones, no que sea la del jugador correcto.','Comparación en el centro de celda (0,25"): las paredes verticales de ≤0,25" de ancho no se resuelven; B omite los puntos a <0,18" de un cambio de lado de 1" (la rejilla del motor es más gruesa que la malla).','La orientación del rectángulo (ancho>fondo ⇒ rotación de 90°) es la convención del motor (hfOf); se contrasta contra las dos orientaciones de la malla, pero no contra la rotación real en el tablero del mod.','Mallas sin tapa/huecos (agujeros) se tratan como sin superficie (altura 0) igual que el generador.'];
const V=[];const viol=(r,m)=>{if(V.length<60&&!V.includes(r+': '+m))V.push(r+': '+m);};
let RS=4242;const rnd=()=>{RS=(RS*1103515245+12345)&0x7fffffff;return RS/0x7fffffff;};
const DIR=path.join(__dirname,'terr_obj');const SC={Crypt:4.65,Diagonal:0.6};
function load(file){const t=zlib.gunzipSync(fs.readFileSync(path.join(DIR,file))).toString('latin1');const sc=file.startsWith('Crypt')?SC.Crypt:file.startsWith('Diagonal')?SC.Diagonal:1;const Vx=[],Fs=[];for(const l of t.split('\n')){if(l.charCodeAt(0)===118&&l[1]===' '){const p=l.trim().split(/\s+/);Vx.push([+p[1]*sc,+p[2]*sc,+p[3]*sc]);}else if(l.charCodeAt(0)===102&&l[1]===' '){const ix=l.trim().split(/\s+/).slice(1).map(s=>parseInt(s.split('/')[0])-1);for(let i=1;i<ix.length-1;i++)Fs.push([ix[0],ix[i],ix[i+1]]);}}
 let y0=1e9,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const v of Vx){y0=Math.min(y0,v[1]);x0=Math.min(x0,v[0]);x1=Math.max(x1,v[0]);z0=Math.min(z0,v[2]);z1=Math.max(z1,v[2]);}
 const B=0.5,nbx=Math.ceil((x1-x0)/B)+1,nbz=Math.ceil((z1-z0)/B)+1;const grid=Array.from({length:nbx*nbz},()=>[]);const T=Fs.map(f=>f.map(i=>[Vx[i][0],Vx[i][1]-y0,Vx[i][2]]));
 T.forEach((t,k)=>{const a=Math.floor((Math.min(t[0][0],t[1][0],t[2][0])-x0)/B),b=Math.floor((Math.max(t[0][0],t[1][0],t[2][0])-x0)/B),c=Math.floor((Math.min(t[0][2],t[1][2],t[2][2])-z0)/B),d=Math.floor((Math.max(t[0][2],t[1][2],t[2][2])-z0)/B);for(let i=a;i<=b;i++)for(let j=c;j<=d;j++)grid[j*nbx+i].push(k);});
 const mesh={file,w:x1-x0,d:z1-z0,x0,z0,cx:(x0+x1)/2,cz:(z0+z1)/2,nbx,nbz,B,T,grid};
 mesh.h=(x,z)=>{if(x<x0-1e-9||x>x1+1e-9||z<z0-1e-9||z>z1+1e-9)return 0;const i=Math.min(nbx-1,Math.floor((x-x0)/B)),j=Math.min(nbz-1,Math.floor((z-z0)/B));let best=0;for(const k of grid[j*nbx+i]){const t=T[k];const d=(t[1][0]-t[0][0])*(t[2][2]-t[0][2])-(t[2][0]-t[0][0])*(t[1][2]-t[0][2]);if(Math.abs(d)<1e-12)continue;const u=((x-t[0][0])*(t[2][2]-t[0][2])-(t[2][0]-t[0][0])*(z-t[0][2]))/d,v=((t[1][0]-t[0][0])*(z-t[0][2])-(x-t[0][0])*(t[1][2]-t[0][2]))/d;if(u>=-1e-9&&v>=-1e-9&&u+v<=1+1e-9){const y=t[0][1]+u*(t[1][1]-t[0][1])+v*(t[2][1]-t[0][1]);if(y>best)best=y;}}return best;};
 return mesh;}
function mallas(){return fs.readdirSync(DIR).filter(f=>f.endsWith('.obj.gz')).sort().map(load);}
// C) emparejado
function emparejar(MS,data){const par=[];const usadas=new Set();for(const key of Object.keys(data))for(let v=0;v<data[key].length;v++){const m=data[key][v];const c=MS.filter(x=>Math.abs(x.w-m.w)<0.01&&Math.abs(x.d-m.d)<0.01&&!usadas.has(x.file));if(c.length!==1){viol('C',`${key}[${v}] (${m.w}×${m.d}) coincide con ${c.length} mallas`);continue;}usadas.add(c[0].file);par.push({key,v,m,mesh:c[0]});}
 for(const x of MS)if(!usadas.has(x.file))viol('C','la malla '+x.file+' no corresponde a ninguna entrada de terrain_hf.js');return par;}
// A) raster
function raster(par,st){for(const {key,v,m,mesh} of par){const D=Buffer.from(m.h,'base64');for(let j=0;j<m.nz;j++)for(let i=0;i<m.nx;i++){const px=mesh.x0+(i+0.5)*0.25,pz=mesh.z0+(j+0.5)*0.25;const ex=mesh.h(px,pz);const eng=D[j*m.nx+i]*0.05;st.a++;if(Math.abs(ex-eng)>0.0262){st.am++;viol('A',`${key}[${v}] celda (${i},${j}): raster ${eng.toFixed(2)}" y malla ${ex.toFixed(3)}"`);}}}}
// B) motor
const featH0=P.featH;
function motor(g,par,st,N){const HF0=g.hfOf;for(let n=0;n<N;n++){const e=par[Math.floor(rnd()*par.length)];if(e.key==='Diagonal_Terrain')continue;const m=e.m;const sw=rnd()<0.5;const w=sw?m.d:m.w,d=sw?m.w:m.d;const cx=10+rnd()*40,cy=10+rnd()*24;
  const info=e.key==='Ruined_Manor'?{kind:'large',manor:e.v===1?'Ruined Manor 1':'Ruined Manor 2'}:e.key==='Ruined_Domicile'?{kind:'large',owner:e.v}:e.key==='Ravaged_Shrine'?{kind:'small',owner:e.v===1?0:1}:{kind:'crypt'};
  const R={x0:cx-w/2,x1:cx+w/2,y0:cy-d/2,y1:cy+d/2,x:cx,y:cy,...info};const hf=g.hfOf(R);if(!hf){viol('B',`sin malla para ${JSON.stringify(info)}`);continue;}
  if(hf.m!==HFD[e.key][e.v]){viol('B',`${JSON.stringify(info)} usa una malla distinta de la entrada ${e.key}[${e.v}]`);continue;}
  const x=R.x0+rnd()*w,y=R.y0+rnd()*d;const loc=(X,Y)=>{let u=X-cx,v=Y-cy;if(hf.rot){const t=u;u=v;v=-t;}return [e.mesh.cx+u,e.mesh.cz+v];};
  const H=[];for(const dx of [-0.18,0,0.18])for(const dy of [-0.18,0,0.18]){const [mx,mz]=loc(x+dx,y+dy);H.push(e.mesh.h(mx,mz));}
  const alto=H.every(h=>h>1.03),bajo=H.every(h=>h<0.97);if(!alto&&!bajo){st.bs++;continue;}const real=g.featH(R,x,y);st.b++;if(alto&&!(real>1))viol('B',`${e.key}[${e.v}] orientación ${hf.rot?'girada':'normal'} (${x.toFixed(2)},${y.toFixed(2)}): la malla tiene >1" (${H[4].toFixed(2)}") y el motor ${real.toFixed(2)}"`);if(bajo&&real>1)viol('B',`${e.key}[${e.v}] orientación ${hf.rot?'girada':'normal'} (${x.toFixed(2)},${y.toFixed(2)}): la malla tiene <1" (${H[4].toFixed(2)}") y el motor ${real.toFixed(2)}"`);}}
function mkGame(){let g=null;const o=P.runBattle;P.runBattle=function(){g=this;return{};};try{S.run(1100,S.files[0],S.files[29],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:x=>{x.cfg.gh=3;x.cfg.W=60;x.cfg.H=44;}});}finally{P.runBattle=o;}return g;}
function suite(N,data){const st={a:0,am:0,b:0,bs:0};const MS=mallas();const par=emparejar(MS,data||HFD);const g=mkGame();raster(par,st);if(!data)motor(g,par,st,N);return st;}
function selftest(){const out=[];V.length=0;let st=suite(1500);out.push(['sano: sin violaciones ('+st.a+' celdas, '+st.b+' puntos)',V.length===0&&st.a>1000&&st.b>400]);if(V.length)console.log(V.slice(0,4).join('\n'));V.length=0;
 const clonar=f=>{const c=JSON.parse(JSON.stringify(HFD));f(c);return c;};
 const run=(name,mut)=>{V.length=0;const d=clonar(mut);suite(0,d);out.push(['detecta '+name,V.length>0]);V.length=0;};
 run('un raster con una altura alterada',c=>{const m=c.Ruined_Manor[0];const b=Buffer.from(m.h,'base64');for(let i=0;i<b.length;i+=7)b[i]=Math.min(255,b[i]+30);m.h=b.toString('base64');});
 run('un raster desplazado una celda',c=>{const m=c.Ruined_Domicile[1];const b=Buffer.from(m.h,'base64');const n=Buffer.alloc(b.length);for(let j=0;j<m.nz;j++)for(let i=0;i<m.nx;i++)n[j*m.nx+i]=b[j*m.nx+((i+1)%m.nx)];m.h=n.toString('base64');});
 run('un raster con filas invertidas',c=>{const m=c.Ravaged_Shrine[0];const b=Buffer.from(m.h,'base64');const n=Buffer.alloc(b.length);for(let j=0;j<m.nz;j++)for(let i=0;i<m.nx;i++)n[j*m.nx+i]=b[(m.nz-1-j)*m.nx+i];m.h=n.toString('base64');});
 run('un ancho de pieza erróneo',c=>{c.Crypt_of[0].w=4.2;});
 const m2=(name,patch)=>{V.length=0;P.featH=patch;try{suite(1500);}finally{P.featH=featH0;}out.push(['detecta '+name,V.length>0]);V.length=0;};
 m2('un featH con la altura ×0,5',function(R,x,y){return featH0.call(this,R,x,y)*0.5;});
 m2('un featH con los ejes traspuestos',function(R,x,y){const cx=(R.x0+R.x1)/2,cy=(R.y0+R.y1)/2;return featH0.call(this,R,cx+(y-cy),cy+(x-cx));});
 m2('un featH que ignora la malla (todo 2")',function(R,x,y){return (x<R.x0||x>R.x1||y<R.y0||y>R.y1)?0:2;});
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||4000);const t0=Date.now();const st=suite(N);
 console.log(`Oráculo 58: ${st.a} celdas de raster (${st.am} fuera de tolerancia), ${st.b} puntos del motor contrastados (${st.bs} omitidos por frontera); ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.forEach(v=>console.log('  '+v));process.exit(1);}else console.log('Sin violaciones.');}
