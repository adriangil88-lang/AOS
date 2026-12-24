// Entrada del navegador: expone AOS.armies() y AOS.play(opts) -> {frames, log, vp, winner}
const S=require('../engine/sim_test.js');const T=require('../engine/turn.js');const AI=require('../engine/ai.js');
const D=globalThis.__DATA.files;
const armies=()=>S.files.map(f=>{const d=D[f];return{file:f,nn:f.slice(0,2),name:d.name||f,regiments:(d.regiment||[]).map(r=>r.n),enhs:(d.enh||[]).map(r=>r.n),units:d.units.map(u=>u.n)};});
const PH={start:'Inicio',hero:'Héroes',movement:'Movimiento',shooting:'Disparo',charge:'Carga',combat:'Combate',end:'Fin'};
function snap(g,label){if(label==='Decisión')label=g.round?(PH[g.phase]||g.phase||'')+(g.active===undefined?'':' · turno J'+(g.active+1)):'Preparación';return{label,round:g.round,turn:g.turn,active:g.active,vp:g.vp.slice(),log:g.log.length,
 map:{W:(g.cfg.gh?60:g.W)||30,H:(g.cfg.gh?44:g.H)||22,poly:g.cfg.terrPoly||null,att:g.cfg.attacker,def:g.cfg.defender,name:g.cfg.mapName||'horizontal',roads:(g.cfg.board&&g.cfg.board.roads)||null,realm:g.cfg.twist||null},obj:g.objectives.map(o=>({x:o.x,y:o.y,ctrl:o.ctrl,r:o.r,w:o.w,h:o.h,rot:o.rot,name:o.name||null,junction:!!o.junction})),terrain:(g.terrain||[]).map(t=>({x0:t.x0,y0:t.y0,x1:t.x1,y1:t.y1,large:!!t.large})),extra:[...(g.extraTF||[]),...(g.icons||[]),...(g.relics||[])].map(t=>({x0:t.x0,y0:t.y0,x1:t.x1,y1:t.y1,kind:t.kind||'relic',name:t.name})),
 units:g.units.filter(u=>!u.destroyed&&!u.reserve&&u.models.length).map(u=>({id:u.id,name:u.name,o:u.owner,hp:u.hp,dmg:u.dmg,n0:u.n0,gen:!!u.general,m:u.models.map(m=>[+m.x.toFixed(2),+m.y.toFixed(2),m.r,m.role||null,m.th!==undefined?+m.th.toFixed(3):null,m.bx!==undefined&&Math.abs(m.bx-m.bz)>1e-9?m.bx:0,m.bz||0])}))};}
function play(o){
 const lv=[o.levelA||'medium',o.levelB||'medium'];let s=(o.seed||1)*7919%2147483646+1;
 const brains=lv.map((l,k)=>{const b=AI.loadBrain(l,!!o.gh);let q=s+k*97;b.rng=()=>{q=(q*16807)%2147483647;return q/2147483647;};return b;});
 const fa=S.files.find(f=>f.startsWith(o.nnA)),fb=S.files.find(f=>f.startsWith(o.nnB));
 const frames=[];const orig=T.Game.prototype.runBattle;
 T.Game.prototype.runBattle=function(){const g=this;
  g.regimentPick=g.regimentPick||[D[fa].regiment[0].n,D[fb].regiment[0].n];g.enhPick=g.enhPick||[D[fa].enh[0].n,D[fb].enh[0].n];
  g._curOwner=0;require('../engine/manual/'+o.nnA+'.js')(g,0);g._curOwner=1;require('../engine/manual/'+o.nnB+'.js')(g,1);g._curOwner=undefined;
  frames.push(snap(g,'Despliegue'));const uA=g.useAbilities;g.useAbilities=function(ph,tag){frames.push(snap(g,ph));return uA.apply(this,arguments);};
  g.on('endTurn',()=>frames.push(snap(g,'Fin de turno')));
  return orig.call(this);};
 try{const r=S.run(o.seed||1,fa,fb,false,{agents:[AI.makeAgent(brains[0],null,0),AI.makeAgent(brains[1],null,1)],deploy:true,pack:o.pack,onGame:g=>{o._g=g;if(o.gh){g.cfg.gh=+o.gh;g.cfg.W=60;g.cfg.H=44;}if(o.cp){g.cfg.cp=true;g.initCP();}}});
  const g=o._g;return{frames,log:g.log.slice(),vp:r.vp,winner:r.w,A:r.A,B:r.B};}
 finally{T.Game.prototype.runBattle=orig;}}
const H=require('../engine/human.js');
function playHuman(o,answers){
 const session={answers,n:0};const seat=o.seat||0;
 const lv=[o.levelA||'medium',o.levelB||'medium'];let s=(o.seed||1)*7919%2147483646+1;
 const brains=lv.map((l,k)=>{const b=AI.loadBrain(l,!!o.gh);let q=s+k*97;b.rng=()=>{q=(q*16807)%2147483647;return q/2147483647;};return b;});
 const fa=S.files.find(f=>f.startsWith(o.nnA)),fb=S.files.find(f=>f.startsWith(o.nnB));
 const frames=[];const orig=T.Game.prototype.runBattle;let G0=null;
 T.Game.prototype.runBattle=function(){const g=this;
  g.regimentPick=g.regimentPick||[D[fa].regiment[0].n,D[fb].regiment[0].n];g.enhPick=g.enhPick||[D[fa].enh[0].n,D[fb].enh[0].n];
  g._curOwner=0;require('../engine/manual/'+o.nnA+'.js')(g,0);g._curOwner=1;require('../engine/manual/'+o.nnB+'.js')(g,1);g._curOwner=undefined;
  g.on('endTurn',()=>frames.push(snap(g,'Fin de turno')));return orig.call(this);};
 const ais=[AI.makeAgent(brains[0],null,0),AI.makeAgent(brains[1],null,1)];const ag=[ais[0],ais[1]];ag[seat]=H.makeHuman(session,seat,ais[seat]);
 try{const r=S.run(o.seed||1,fa,fb,false,{agents:ag,deploy:true,pack:o.pack,onGame:g=>{G0=g;if(o.gh){g.cfg.gh=+o.gh;g.cfg.W=60;g.cfg.H=44;}if(o.cp){g.cfg.cp=true;g.initCP();}g.humanSeats=[seat];}});
  return{done:true,frames,log:G0.log.slice(),vp:r.vp,winner:r.w,A:r.A,B:r.B,slots:session.n};}
 catch(e){if(e instanceof H.NeedDecision)return{need:e.d,snap:snap(G0,'Decisión'),log:G0.log.slice(),frames,slots:session.n};throw e;}
 finally{T.Game.prototype.runBattle=orig;}}
globalThis.AOS={armies,play,playHuman,ver:typeof __ENGINE_VER__!=='undefined'?__ENGINE_VER__:'dev'};
