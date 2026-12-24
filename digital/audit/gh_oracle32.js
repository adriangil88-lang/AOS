'use strict';
// ORÁCULO 32 — EFECTOS AUTOMÁTICOS ANUNCIADOS ANTES (norma del usuario: «todo lo que requiera tirada de dados debe verse rodar»).
// Norma del usuario: lo que el motor haga automáticamente (curar, devolver modelos, mover/colocar por habilidad) se ANUNCIA al jugador con un popup antes de ocurrir.
// Se instrumentan Game.heal / returnModels / translate (solo si cambian el estado) durante partidas con asiento «humano» y se exige que, desde que acabó la
// última habilidad/evento de nivel superior, se haya emitido algún aviso (auto/table/table2/dice) antes del efecto, o que el efecto ocurra dentro de un ataque con tabla/dados (_rec).
// Violación: un sitio de código cuyos efectos que cambian estado NUNCA estuvieron anunciados (0 de n).
//   node audit/gh_oracle32.js [partidas=12]     node audit/gh_oracle32.js --selftest
const fs=require('fs'),path=require('path');const ROOT=path.join(__dirname,'..');
const S=require(ROOT+'/engine/sim_test.js'),T=require(ROOT+'/engine/turn.js'),AI=require(ROOT+'/engine/ai.js'),{RNG}=require(ROOT+'/engine/rng.js');
const V=[];const viol=(r,m)=>{if(V.length<300)V.push(`${r}: ${m}`);};

const LIMITS=['La cobertura es «algún aviso desde que acabó la última habilidad/evento de nivel superior»: un aviso anterior de otra cosa puede dar por cubierto un efecto que no se anunció; se listan como sospechas los sitios parcialmente cubiertos.',
 'Se vigilan heal, returnModels, translate, addFx y mortal (dentro de habilidades/eventos y fuera de ataques con tabla); la colocación de modelos nuevos y los cambios directos de estado sin pasar por esas funciones no se miden.',
 'El agente «humano» decide con la IA; se mide lo que el motor avisa, no lo que la UI pinta con el aviso (oráculo 30 cubre el protocolo).','Solo se recorren las partidas jugadas (N configurable).'];
let CUR=null;const sites=new Map();let noteSeq=0,endSeq=0,depth=0;
function site(){const st=new Error().stack.split('\n').slice(3);for(const l of st){const m=l.match(/(engine[\\/][^:)]*):(\d+)/);if(m&&!/abilities\.js|events\.js/.test(m[1]))return m[1].replace(/\\/g,'/')+':'+m[2];}return '?';}
function reg(s,ok){let e=sites.get(s);if(!e){e={n:0,cub:0,oc:0};sites.set(s,e);}e.n++;if(ok)e.cub++;else e.oc++;}
function instalar(opts){opts=opts||{};const P=T.Game.prototype;const orig={};
 const wrap=(name,fn)=>{orig[name]=P[name];P[name]=fn(P[name]);};
 wrap('note',f=>function(kind){if(CUR&&CUR.on&&!opts.sinAvisos)noteSeq++;return f.apply(this,arguments);});
 const ctx=name=>f=>function(){depth++;try{return f.apply(this,arguments);}finally{depth--;if(depth===0)endSeq=noteSeq;}};
 wrap('trackSetup',ctx());wrap('emit',ctx());
 const cambio={heal:(g,u,r,a)=>r>0,returnModels:(g,u,r,a,b4)=>u.models.length>b4};
 wrap('heal',f=>function(u,n){const r=f.apply(this,arguments);if(CUR&&CUR.on&&r>0){reg(site(),!!this._rec||noteSeq>endSeq);}return r;});
 wrap('returnModels',f=>function(u,n){const b4=u&&u.models?u.models.length:0;const r=f.apply(this,arguments);if(CUR&&CUR.on&&u&&u.models&&u.models.length>b4){reg(site(),!!this._rec||noteSeq>endSeq);}return r;});
 wrap('addFx',f=>function(u,fx){const r=f.apply(this,arguments);if(CUR&&CUR.on&&u&&depth>0&&!this._rec){reg('addFx@'+site(),noteSeq>endSeq);}return r;});
 wrap('mortal',f=>function(t,n,src){const r=f.apply(this,arguments);if(CUR&&CUR.on&&n>0&&depth>0&&!this._rec&&!this._inFight){reg('mortal@'+site(),noteSeq>endSeq);}return r;});
 wrap('translate',f=>function(u){const c0=this.centroid(u);const r=f.apply(this,arguments);if(CUR&&CUR.on&&this._abName!==undefined||CUR&&CUR.on&&depth>0){const c1=this.centroid(u);if(Math.hypot(c1.x-c0.x,c1.y-c0.y)>1e-6&&!(this.phase==='movement'&&!depth))reg(site(),!!this._rec||noteSeq>endSeq);}return r;});
 return()=>{for(const k in orig)P[k]=orig[k];};}
function juega(o,opts){const fa=S.files.find(f=>f.startsWith(o.nnA)),fb=S.files.find(f=>f.startsWith(o.nnB));let s=o.seed*7919%2147483646+1;
 const brains=['medium','medium'].map((l,k)=>{const b=AI.loadBrain(l,true);let q=s+k*97;b.rng=()=>{q=(q*16807)%2147483647;return q/2147483647;};return b;});
 const ais=[AI.makeAgent(brains[0],null,0),AI.makeAgent(brains[1],null,1)];const seat=o.seat;const hum=Object.create(ais[seat]);hum.human=true;hum.notify=()=>{};for(const k of ['decide','choose','pickUnits','pickTarget']){const f0=ais[seat][k];if(f0)hum[k]=function(){noteSeq++;return f0.apply(this,arguments);};}const ag=[ais[0],ais[1]];ag[seat]=hum;
 const orig=T.Game.prototype.runBattle;const D=JSON.parse(fs.readFileSync(ROOT+'/data/'+fa));const D2=JSON.parse(fs.readFileSync(ROOT+'/data/'+fb));
 T.Game.prototype.runBattle=function(){const g=this;g.regimentPick=g.regimentPick||[D.regiment[0].n,D2.regiment[0].n];g.enhPick=g.enhPick||[D.enh[0].n,D2.enh[0].n];
  g._curOwner=0;require(ROOT+'/engine/manual/'+o.nnA+'.js')(g,0);g._curOwner=1;require(ROOT+'/engine/manual/'+o.nnB+'.js')(g,1);g._curOwner=undefined;return orig.call(this);};
 try{CUR={on:false};noteSeq=endSeq=depth=0;return S.run(o.seed,fa,fb,false,{agents:ag,deploy:true,onGame:g=>{CUR.on=true;g.cfg.gh=1;g.cfg.W=60;g.cfg.H=44;g.humanSeats=[seat];}});}
 finally{T.Game.prototype.runBattle=orig;if(CUR)CUR.on=false;}}
function correr(N,opts){sites.clear();const nns=S.files.map(f=>f.slice(0,2));const undo=instalar(opts);let ok=0,err=0;
 try{for(let i=0;i<N;i++){const a=nns[(i*7+3)%nns.length];let b=nns[(i*11+17)%nns.length];if(b===a)b=nns[(i*11+18)%nns.length];if(process.env.PAR&&process.env.PAR!==a+','+b)continue;
  try{juega({nnA:a,nnB:b,seed:80+i,seat:i%2},opts);ok++;}catch(e){err++;viol('CRASH',`${a} vs ${b}: ${String(e.stack||e).split('\n').slice(0,+process.env.STK||3).join(' | ')}`);}}}
 finally{undo();}return{ok,err};}
function informe(){const oc=[],parc=[];let tot=0,cub=0;for(const [s,e] of sites){tot+=e.n;cub+=e.cub;if(e.cub===0)oc.push([s,e]);else if(e.oc)parc.push([s,e]);}return{oc,parc,tot,cub};}
function selftest(){const out=[];correr(3,{sinAvisos:true});let r=informe();out.push(['sin avisos: detecta efectos sin anunciar',r.oc.length>0&&r.cub<r.tot]);
 correr(3,{});r=informe();out.push(['control: hay efectos medidos',r.tot>0]);
 const an=T.Game.prototype._ann;T.Game.prototype._ann=function(){};try{correr(56,{});r=informe();out.push(['sin _ann (pasivas sin anunciar): detecta sitios sin cubrir',r.oc.length>0]);}finally{T.Game.prototype._ann=an;}
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
if(process.argv.includes('--selftest'))selftest();
else{const N=+(process.argv.find(x=>/^\d+$/.test(x))||12);const t0=Date.now();const c=correr(N);const r=informe();
 console.log(`Oráculo 32: ${c.ok} partidas (${c.err} con fallo); ${r.tot} efectos (curar/devolver modelos/mover por habilidad) en ${sites.size} sitios; ${r.cub} anunciados (${(100*r.cub/Math.max(1,r.tot)).toFixed(1)} %); ${((Date.now()-t0)/1000).toFixed(0)} s`);
 console.log('Sitios con TODOS los efectos sin anunciar:');for(const [s,e] of r.oc.sort((a,b)=>b[1].n-a[1].n))console.log(`  ${s}  ${e.n}`);
 console.log('Sitios parcialmente anunciados (sospecha):');for(const [s,e] of r.parc.sort((a,b)=>b[1].oc-a[1].oc).slice(0,15))console.log(`  ${s}  ${e.cub}/${e.n}`);
 for(const [s,e] of r.oc)viol('EFECTO SIN ANUNCIAR',`${s}: ${e.n} efectos sin aviso previo`);
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
 if(V.length){console.log('VIOLACIONES ('+V.length+'):');V.slice(0,80).forEach(v=>console.log('  '+v));}else console.log('Sin violaciones.');process.exit(V.length?1:0);}
