'use strict';
// Reliquias, Icon of Nulahmia, Crypt of Blood y terreno inestable (UNSTABLE).
// Textos exactos tomados del mod (descripciones de los objetos) — ver AUDITORIA_FRASES.md.
// Medidas de huella (ancho × fondo) y altura medidas sobre las mallas OBJ del mod (1 unidad TTS = 1").
//  Inconspicuous Manhole 2.46×2.39 (h 0.31) · Ulguan Steel Caltrops 0.78×2.22 (h 0.37) · Crate of Aqua Ghyranis 1.70×1.31 (h 0.49)
//  Barrel of Emberstone 2.05×1.61 (h 0.78) · Battered Barricade 4.94×0.93 (h 1.69) · Icon of Nulahmia 1.73×1.97 (h 4.93) · Crypt of Blood 4.61×2.03 (h 1.17)
// UNSTABLE: «cannot be set up on or end any type of move on any part of this terrain feature that is more than 1" tall».
//  Solo es efectivo en los elementos con partes de más de 1" (Barricade, Icon, Crypt y los terrenos grandes/pequeños); se aplica a toda la huella (aproximación: la altura por zonas de cada malla no se modela).
const {Game}=require('./game.js');const G=require('./geom.js');const P=Game.prototype;
const DEF={
 'Inconspicuous Manhole':{w:2.46,h:2.39,tall:0.31},
 'Ulguan Steel Caltrops':{w:2.22,h:0.78,tall:0.37},
 'Crate of Aqua Ghyranis':{w:1.70,h:1.31,tall:0.49},
 'Barrel of Emberstone':{w:2.05,h:1.61,tall:0.78},
 'Battered Barricade':{w:4.94,h:0.93,tall:1.69},
 'Relic':{w:1.5,h:1.5,tall:0.5}
};
const ICON={w:1.73,h:1.97,tall:4.93},CRYPT={w:4.61,h:2.03,tall:1.17};
// distancia mínima del borde de un modelo (círculo) al rectángulo R (0 si se solapan)
const rgap=(m,R)=>G.rectGapM(m,R);
const within=(u,R,d)=>u.models.some(m=>rgap(m,R)<=d+1e-9);
const wholly=(u,R,d)=>u.models.length>0&&u.models.every(m=>rgap(m,R)<=d+1e-9);
const rr=(a,b)=>Math.hypot(Math.max(a.x0-b.x1,0,b.x0-a.x1),Math.max(a.y0-b.y1,0,b.y0-a.y1)); // distancia entre rectángulos
const mk=(name,d,x,y,rot)=>{const w=rot?d.h:d.w,h=rot?d.w:d.h;return{name,x,y,x0:x-w/2,x1:x+w/2,y0:y-h/2,y1:y+h/2,unstable:d.tall>1,tallH:d.tall};};
P.tfWithin=within;P.tfWholly=wholly;P.tfGap=rgap;
// ---- elementos de terreno (terrain features) ----
// todas las terrain features: terrenos de los jugadores + Crypt + Icon + reliquias
P.features=function(){return [...(this.terrain||[]),...(this.extraTF||[]),...(this.icons||[]),...(this.relics||[])];};
// Core 1.4: Obstacle = Cover+Unstable; Obscuring Terrain = Cover+Obscuring+Unstable; Area Terrain = solo Cover; Place of Power = Cover+Place of Power+Unstable. Unstable solo afecta a la parte de más de 1" de alto: en GH (piezas del mod con altura h) una pieza de h<=1" no es Unstable (altura uniforme = límite declarado en el oráculo 60).
P.terrUnstable=function(T){if(!this.cfg||!this.cfg.gh||T.h===undefined)return true;if(T.kind==='Area Terrain')return false;return T.h>1;};
P.unstableRects=function(){return [...(this.terrain||[]).filter(T=>this.terrUnstable(T)),...(this.extraTF||[]),...(this.icons||[]),...(this.relics||[]).filter(r=>r.unstable)];};
// ¿algún modelo de la lista queda sobre un elemento inestable? (set up / acabar un movimiento)
// ---- alturas reales (mallas del mod, tools/mk_hf.py): mapa de altura de la superficie superior de cada pieza ----
const HF=require('./terrain_hf.js');const CELL=0.25;
// malla de la pieza: gran terreno = Ruined Domicile (6,0×2,0"), pequeño = Ravaged Shrine, Manor (CoA) y Crypt of Blood; la variante 0/1 sigue al propietario (las dos mallas del mod miden casi lo mismo)
P.hfOf=function(R){if(R.hfm!==undefined)return R.hfm;let key=null,v=0;
 if(R.kind==='large'&&R.manor){key='Ruined_Manor';v=R.manor==='Ruined Manor 1'?1:0;}else if(R.kind==='large'){key='Ruined_Domicile';v=R.owner===1?1:0;}else if(R.kind==='small'){key='Ravaged_Shrine';v=R.owner===1?0:1;} // juegos de terreno del mod: jugador A (rotY 225) = Domicile 224308 + Shrine 200468; jugador B (rotY 315) = Domicile 224176 + Shrine 215257
 if(R.kind==='crypt')key='Crypt_of'; // (antes quedaba dentro del comentario de la línea anterior: la Crypt of Blood no usaba su malla de alturas y era Unstable entera)
 if(!key||!HF[key]){R.hfm=null;return null;}const m=HF[key][v];if(!m._d){m._d=typeof Buffer!=='undefined'?Buffer.from(m.h,'base64'):Uint8Array.from(atob(m.h),ch=>ch.charCodeAt(0));m._mx=Math.max(...m._d)*0.05;}
 const W=R.x1-R.x0,D=R.y1-R.y0;const rot=Math.abs(W-m.w)+Math.abs(D-m.d)>Math.abs(W-m.d)+Math.abs(D-m.w);
 R.hfm={m,rot,mx:m._mx};return R.hfm;};
// altura de la superficie de la pieza en (x,y); 0 si fuera de la malla. Las piezas de 1" o menos se ignoran (Core 15.2: se atraviesan como si no estuvieran).
P.featH=function(R,x,y){if(x<R.x0||x>R.x1||y<R.y0||y>R.y1)return 0;const hf=this.hfOf(R);
 if(!hf)return R.tallH&&R.tallH>1?R.tallH:0;if(hf.mx<=1)return 0;
 const m=hf.m,cx=(R.x0+R.x1)/2,cy=(R.y0+R.y1)/2;let u=x-cx,v=y-cy;if(hf.rot){const t=u;u=v;v=-t;}
 const i=Math.floor((u+m.w/2)/CELL),j=Math.floor((v+m.d/2)/CELL);if(i<0||j<0||i>=m.nx||j>=m.nz)return 0;return m._d[j*m.nx+i]*0.05;};
P.surfH=function(x,y){let h=0;for(const R of (this._tallF||this.features())){const t=this.featH(R,x,y);if(t>h)h=t;}return h;};
// Core 15.2: un modelo que sube o baja terreno de más de 1" cuenta la distancia vertical como parte de su movimiento. Devuelve el mayor recorrido (horizontal d + vertical) de entre los modelos de u si se desplazan (ex,ey) (|(ex,ey)|=d).
P.moveCost=function(u,ex,ey){const d=Math.hypot(ex,ey);if(d<1e-9)return 0;
 const F=this._tallF&&this._tallFn===(this.terrain||[]).length+(this.extraTF||[]).length+(this.icons||[]).length+(this.relics||[]).length?this._tallF:(this._tallFn=(this.terrain||[]).length+(this.extraTF||[]).length+(this.icons||[]).length+(this.relics||[]).length,this._tallF=this.features().filter(R=>{const h=this.hfOf(R);return h?h.mx>1:R.tallH>1;}));
 if(!F.length)return d;
 // solo si el recorrido (con margen de la peana) toca alguna pieza alta
 let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const m of u.models){x0=Math.min(x0,m.x,m.x+ex);x1=Math.max(x1,m.x,m.x+ex);y0=Math.min(y0,m.y,m.y+ey);y1=Math.max(y1,m.y,m.y+ey);}
 if(!F.some(R=>R.x1>=x0-0.1&&R.x0<=x1+0.1&&R.y1>=y0-0.1&&R.y0<=y1+0.1))return d;
 let worst=d;const n=Math.max(1,Math.ceil(d/(CELL/5)));for(const m of u.models){let h0=this.surfH(m.x,m.y),c=0;for(let k=1;k<=n;k++){const h1=this.surfH(m.x+ex*k/n,m.y+ey*k/n);c+=Math.abs(h1-h0);h0=h1;}if(d+c>worst)worst=d+c;}return worst;};
// ¿alguna parte de la peana de algún modelo está sobre una zona de más de 1" de altura de un elemento inestable? (UNSTABLE: no set up / no acabar un movimiento)
P.unstableHit=function(models){const U=this.unstableRects();if(!U.length)return false;
 return models.some(m=>U.some(R=>{const hf=this.hfOf(R);if(!hf&&rgap(m,R)>0)return false;if(!hf)return true;if(hf.mx<=1)return false;
  const e=G.ext(m);const i0=Math.max(R.x0,m.x-e[0]),i1=Math.min(R.x1,m.x+e[0]),j0=Math.max(R.y0,m.y-e[1]),j1=Math.min(R.y1,m.y+e[1]);
  const st=0.05;for(let x=i0;x<=i1+1e-9;x+=st)for(let y=j0;y<=j1+1e-9;y+=st){if(this.featH(R,x,y)>1&&G.overlap(m,{x,y,r:0.04}))return true;}
  return false;}));};
// Cada unidad disputa solo 1 terrain feature (Core 32.3): la más cercana dentro de 3" (empate: la primera de la lista)
P.tfPick=function(u){let best=null,bd=1e9;for(const T of this.features()){let d=1e9;for(const m of u.models)d=Math.min(d,rgap(m,T));if(d<=3+1e-9&&d<bd-1e-9){bd=d;best=T;}}return best;};
P.tfScore=function(T){const sc=[0,0];for(const u of this.live())if(this.fx(u,'noContest',{}).has?false:this.tfPick(u)===T)sc[u.owner]+=this.ctlOf(u);return sc;};
P.tfCtl=function(T){const sc=this.tfScore(T);return sc[0]>sc[1]?0:sc[1]>sc[0]?1:-1;};
// ---- reliquias: control y recuento ----
P.relicCtrl=function(r){return this.tfCtl(r);};
P.relicCount=function(p){return (this.relics||[]).filter(r=>this.relicCtrl(r)===p).length;};
// ---- colocación ----
// Colocación de una reliquia (City of Ash, texto oficial de la sección de reliquias): «wholly on the battlefield, more than 3" from all enemy units and more than 6" from all other relics».
// Las reliquias son objetos físicos: además no se colocan encima de otro terreno ni de una unidad. Icon of Nulahmia (Haunted Locus) usa las condiciones de su carta.
P.relicSpotOk=function(R,opt){
 opt=opt||{};
 if(R.x0<0||R.x1>this.W||R.y0<0||R.y1>this.H)return false;
 if(opt.icon){ // Haunted Locus: >3" de cualquier otro terrain feature (las reliquias no lo son) y de todas las unidades, sin tocar un objetivo
  for(const o of this.objectives){if(o.temp)continue;if(G.rectObjDist(R,o)<=0)return false;}
  if(!opt.loose){for(const T of [...(this.terrain||[]),...(this.extraTF||[]),...(this.icons||[])])if(rr(R,T)<=3)return false;
   for(const u of this.live())if(u.models.some(m=>rgap(m,R)<=3))return false;}
  for(const r of this.relics||[])if(rr(R,r)<=0)return false;
  return true;}
 const enemies=opt.p===undefined?this.live():this.live(1-opt.p);
 if(!opt.loose){if(enemies.some(u=>u.models.some(m=>rgap(m,R)<=3)))return false;
  if((this.relics||[]).some(o=>o!==opt.self&&rr(R,o)<=6))return false;}
 for(const T of [...(this.terrain||[]),...(this.extraTF||[]),...(this.icons||[])])if(rr(R,T)<=0)return false;
 if(this.live().some(u=>u.models.some(m=>rgap(m,R)<=0)))return false;
 if(opt.terr!==undefined){const t=this.cfg.territory(opt.terr);if(![{x:R.x0,y:R.y0},{x:R.x1,y:R.y0},{x:R.x0,y:R.y1},{x:R.x1,y:R.y1}].every(t))return false;}
 return true;};
P.pickSpot=function(p,name,d,opt){
 const ag=this.agents[p];let R=null;
 for(let i=0;i<3000&&!R;i++){
  const c=(ag.relicPoint&&i<1000)?ag.relicPoint(this,p,name,i,{...opt,d}):{x:this.rng.next()*this.W,y:this.rng.next()*this.H};
  const cand=mk(name,d,c.x,c.y,this.rng.next()<0.5);if(this.relicSpotOk(cand,{...opt,p}))R=cand;}
 if(!R)for(let i=0;i<3000&&!R;i++){const cand=mk(name,d,this.rng.next()*this.W,this.rng.next()*this.H,this.rng.next()<0.5);if(this.relicSpotOk(cand,{...opt,p,loose:true}))R=cand;}
 return R;};
P.placeRelic=function(p,name,opt){
 this.relics=this.relics||[];if(this.relics.some(r=>r.name===name))return null;
 const d=DEF[name];if(!d)return null;const R=this.pickSpot(p,name,d,opt);if(!R)return null;
 R.placedBy=p;R.terrOwner=this.cfg.territory(0)({x:R.x,y:R.y})?0:1;R.id=this.relics.length;this.relics.push(R);
 this.say(`  J${p+1} coloca ${name} en (${R.x.toFixed(1)}, ${R.y.toFixed(1)})`);
 if(this.humanSeats&&this.humanSeats.length)this.note('auto',{text:`J${p+1} coloca ${name}`});
 this.emit('relicPlaced',{relic:R,owner:p});this.installRelic(R);return R;};
// FOOL'S GOLD: «Remove the target from the battlefield, then set it up again more than 3" from all enemy units and more than 6" away from all other relics.»
P.moveRelic=function(p,r){const ag=this.agents[p];const d={w:r.x1-r.x0,h:r.y1-r.y0};let R=null;
 const ok=c=>{if(c.x0<0||c.x1>this.W||c.y0<0||c.y1>this.H)return false;
  if(this.live(1-p).some(u=>u.models.some(m=>rgap(m,c)<=3)))return false;
  if((this.relics||[]).some(o=>o!==r&&rr(c,o)<=6))return false;
  if(this.live().some(u=>u.models.some(m=>rgap(m,c)<=0)))return false;
  if(r.unstable&&false)return false;
  for(const T of [...(this.terrain||[]),...(this.extraTF||[]),...(this.icons||[])])if(rr(c,T)<=0)return false;
  return true;};
 for(let i=0;i<3000&&!R;i++){const c=(ag.relicPoint&&i<1000)?ag.relicPoint(this,p,r.name,i):{x:this.rng.next()*this.W,y:this.rng.next()*this.H};const rot=this.rng.next()<0.5;
  const w=rot?d.h:d.w,h=rot?d.w:d.h;const cand={x:c.x,y:c.y,x0:c.x-w/2,x1:c.x+w/2,y0:c.y-h/2,y1:c.y+h/2};if(ok(cand))R=cand;}
 if(R){Object.assign(r,R);r.terrOwner=this.cfg.territory(0)({x:r.x,y:r.y})?0:1;this.say(`  Fool's Gold: ${r.name} se recoloca en (${r.x.toFixed(1)}, ${r.y.toFixed(1)})`);}};
// RACE FOR THE LOOT: la reliquia se trata como una unidad enemiga a efectos de acabar un movimiento de carga a ½". Pseudo-unidad con círculos a lo largo de la huella.
P.relicAsTarget=function(r,p){const w=r.x1-r.x0,h=r.y1-r.y0;const rad=Math.min(w,h)/2,L=Math.max(w,h);const n=Math.max(1,Math.ceil(L/(2*rad)));const models=[];
 for(let i=0;i<n;i++){const t=n===1?0.5:i/(n-1);const off=(t-0.5)*(L-2*rad);models.push(w>=h?{x:r.x+off,y:r.y,r:rad}:{x:r.x,y:r.y+off,r:rad});}
 return {pseudo:true,relic:r,name:r.name,owner:1-p,models,kw:[],fx:[],abil:[],weapons:[],destroyed:false,def:{},coh:0.5,n0:n,r:rad};};
P.placeIcon=function(p){
 this.icons=this.icons||[];const R=this.pickSpot(p,'Icon of Nulahmia',ICON,{icon:true});if(!R)return null;
 R.unstable=true;R.cover=true;R.kind='icon';R.placedBy=p;this.icons.push(R);this.say(`  J${p+1} coloca el Icon of Nulahmia en (${R.x.toFixed(1)}, ${R.y.toFixed(1)})`);this.installIcon();return R;};
P.setupCrypt=function(){ // Sand and Bone, errata abril 2026 (paso 4 pre-batalla): «if you are fighting on the Ossia realm battlefield, set up a Crypt of Blood terrain feature in the middle of the battlefield»
 this.extraTF=this.extraTF||[];if(this.extraTF.some(t=>t.kind==='crypt'))return;
 const R=mk('Crypt of Blood',CRYPT,this.W/2,this.H/2,false);R.unstable=true;R.cover=true;R.kind='crypt';this.extraTF.push(R);};
// UNSTABLE al colocar una unidad (set up): si el punto elegido cae sobre terreno inestable, se desplaza al hueco legal más cercano (los generadores de posiciones de las habilidades no conocen este terreno).
const op=P.place;
P.place=function(u,x,y,cols){op.call(this,u,x,y,cols);
 if(!this.unstableHit||!this.unstableHit(u.models))return;
 const n=u.models.length||u.n0,saved=u.models;
 for(let rad=0.5;rad<=14;rad+=0.5)for(let k=0;k<Math.max(8,Math.round(rad*8));k++){const a=2*Math.PI*k/Math.max(8,Math.round(rad*8));
  const ms=G.formation(n,u.shape||u.r,x+Math.cos(a)*rad,y+Math.sin(a)*rad,cols);
  if(this.inBoard(ms)&&!this.unstableHit(ms)&&!this.overlapAny(u,ms)){u.models=ms;return;}}
 u.models=saved;};
// Carreteras (Shattered Crossroads): «The Shattered Crossroads realm battlefield is split by straight roads»; la junction (círculo grande central) cuenta como parte de las carreteras, pero las carreteras no son la junction.
// Geometría (data_maps.json › boards › Shattered Crossroads › roads): dos franjas perpendiculares de 4" que se cruzan en el centro de la junction, giradas ≈18,3° (medido sobre la imagen del tablero; el texto no da medidas).
P.onRoads=function(u){const rd=this.cfg.board&&this.cfg.board.roads;if(!rd)return false;
 const J=this.objectives.find(o=>o.junction),c=Math.cos(rd.ang),s=Math.sin(rd.ang),hw=rd.width/2;
 const inRoad=(x,y)=>{if(J&&Math.hypot(x-J.x,y-J.y)<=J.r)return true;const dx=x-rd.cx,dy=y-rd.cy;return Math.abs(dx*c+dy*s)<=hw||Math.abs(-dx*s+dy*c)<=hw;};
 return u.models.length>0&&u.models.every(m=>{if(!inRoad(m.x,m.y))return false;for(let i=0;i<12;i++){const a=i*Math.PI/6;const q=G.sup(m,Math.cos(a),Math.sin(a));if(!inRoad(q[0],q[1]))return false;}return true;});};
// ---- City of Ash: reliquias iniciales (battleplan, paso 6 de la secuencia pre-batalla) ----
// «The defender picks a starting relic and sets it up in their territory. The attacker sets up the other starting relic in their territory.»
// Ashen Bastion: Battered Barricade e Inconspicuous Manhole. Shattered Crossroads: Barrel of Emberstone y Crate of Aqua Ghyranis.
P.isCoA=function(){const t=this.cfg&&this.cfg.twist;return t==='Shattered Crossroads'||t==='Ashen Bastion';};
P.setupStartRelics=function(){
 if(!this.isCoA()||(this.relics||[]).some(r=>r.startRelic))return;this.relics=this.relics||[];
 const names=this.cfg.twist==='Ashen Bastion'?['Battered Barricade','Inconspicuous Manhole']:['Barrel of Emberstone','Crate of Aqua Ghyranis'];
 const def=this.cfg.defender,ag=this.agents[def];
 const pick=ag&&ag.choose?ag.choose(this,'Defensor: elige tu reliquia inicial (la otra la coloca el atacante)',names,{}):names[0];
 const mine=names.includes(pick)?pick:names[0],other=names.find(n=>n!==mine);
 for(const [p,nm] of [[def,mine],[1-def,other]]){const R=this.placeRelic(p,nm,{terr:p});if(R){R.startRelic=true;R.startOwner=p;}}};
// ---- habilidades ----
const live=(g,p)=>g.live(p);
const abil=(g,p,a)=>{g.abilities=g.abilities||[[],[]];g.abilities[p].push(a);};
const relicOf=(g,n)=>(g.relics||[]).find(r=>r.name===n);
const tkey=g=>g.round*10+g.turn;
P.installRelic=function(R){
 const g=this;
 if(R.name==='Inconspicuous Manhole')for(const p of [0,1])abil(g,p,{name:'Inconspicuous Manhole',phase:'movement',who:'own',oncePerTurnArmy:true,
  can:()=>{const r=relicOf(g,R.name);return !!r&&live(g,p).some(u=>wholly(u,r,3))&&!g.noRelic;},
  run(ag){const r=relicOf(g,R.name);const l=live(g,p).filter(u=>wholly(u,r,3));if(!l.length)return;
   const u=ag.pickUnits?ag.pickUnits(g,p,l,1,'Inconspicuous Manhole')[0]:l[0];
   // «Remove the target from the battlefield and set it up again wholly within friendly territory and more than 6" from all enemy units.»
   const old=u.models;const terr=g.cfg.territory(p);const foes=g.live(1-p);
   const ok=ms=>g.inBoard(ms)&&ms.every(m=>terr({x:m.x,y:m.y}))&&!g.overlapAny(u,ms)&&!g.unstableHit(ms)&&!foes.some(e=>G.unitGap({models:ms},e)<=6);
   const cols=[0,Math.ceil(Math.sqrt(u.n0)*1.8),Math.ceil(u.n0/2),u.n0];let done=false;
   for(let i=0;i<2000&&!done;i++){const pt=ag.deployPoint?ag.deployPoint(g,u,i):{x:g.rng.next()*g.W,y:g.rng.next()*g.H};
    for(const c of cols){const ms=G.formation(u.models.length,u.shape||u.r,pt.x,pt.y,c);if(ok(ms)){u.models=ms;done=true;break;}}}
   if(!done)u.models=old;else{u.movedTurn=tkey(g);g.emit('moved',{unit:u,from:old.map(m=>({...m})),kind:'teleport'});}}});
 if(R.name==='Ulguan Steel Caltrops')for(const p of [0,1])abil(g,p,{name:'Ulguan Steel Caltrops',phase:'combat',who:'own',oncePerTurnArmy:true,trait:true,
  can:()=>{const r=relicOf(g,R.name);return !!r&&g.live().some(u=>u.chargedTurn===tkey(g)&&within(u,r,3));},
  run(){const r=relicOf(g,R.name);const ts=g.live().filter(u=>u.chargedTurn===tkey(g)&&within(u,r,3));
   for(const u of ts){const d=g.rng.d3();if(d>=2)g.mortal(u,d,null);}}});
 if(R.name==='Barrel of Emberstone')for(const p of [0,1])abil(g,p,{name:'Barrel of Emberstone',phase:'hero',who:'own',oncePerTurnArmy:true,
  can:()=>{const r=relicOf(g,R.name);return !!r&&live(g,p).some(u=>within(u,r,3));},
  run(ag){const r=relicOf(g,R.name);const l=live(g,p).filter(u=>within(u,r,3));if(!l.length)return;
   const u=ag.pickUnits?ag.pickUnits(g,p,l,1,'Barrel of Emberstone')[0]:l[0];g.addFx(u,{k:'wound',v:1,until:'turn'});}});
};
// Crate of Aqua Ghyranis (pasiva): WARD (5+) para unidades wholly within 6" — se integra en wardOf. Battered Barricade (pasiva): ver shootTargets.
const ow=P.wardOf;
P.wardOf=function(t){let e=ow.call(this,t);const c=(this.relics||[]).find(r=>r.name==='Crate of Aqua Ghyranis');if(c&&wholly(t,c,6))e=e===null?5:Math.min(e,5);return e;};
// Battered Barricade: «Units wholly within 3" of this relic cannot be targeted by shooting attacks unless the attacking model is within their combat range.»
P.barricadeBlocks=function(att,tgt){const b=(this.relics||[]).find(r=>r.name==='Battered Barricade');if(!b||!wholly(tgt,b,3))return false;
 // el atacante debe tener un modelo dentro del combat range (3") de la unidad objetivo
 return !att.models.some(m=>tgt.models.some(t=>Math.max(0,G.gap(m,t))<=3));};
P.installIcon=function(){
 const g=this;if(g._iconInstalled)return;g._iconInstalled=true;
 // INSPIRING — Veiled Promises (Once Per Turn (Army), End of Any Turn)
 for(const p of [0,1])abil(g,p,{name:'Veiled Promises',phase:'end',who:'any',oncePerTurnArmy:true,
  can:()=>(g.icons||[]).length>0&&live(g,p).some(u=>(g.icons||[]).some(I=>within(u,I,6))),
  run(ag){const l=live(g,p).filter(u=>g.icons.some(I=>within(u,I,6)));if(!l.length)return;
   const u=ag.pickUnits?ag.pickUnits(g,p,l,1,'Veiled Promises')[0]:l[0];
   const r=g.roll(p,'veiled')+(g.isUnderdog&&g.isUnderdog(p)?1:0);
   g.addFx(u,{k:'ctl',v:r>=4?3:-3,until:'turn'});g.say(`  Veiled Promises (J${p+1}): tirada ${r} → control ${r>=4?'+3':'-3'} para ${u.name}`);}});
};
P.installCrypt=function(){
 const g=this;if(g._cryptInstalled)return;g._cryptInstalled=true;
 // UNHOLY — Unholy Draught (Once Per Turn (Army), Any Combat Phase)
 for(const p of [0,1])abil(g,p,{name:'Unholy Draught',phase:'combat',who:'any',oncePerTurnArmy:true,
  can:()=>(g.extraTF||[]).some(T=>T.kind==='crypt')&&live(g,p).some(u=>(g.extraTF||[]).some(T=>T.kind==='crypt'&&within(u,T,6))),
  run(ag){const l=live(g,p).filter(u=>g.extraTF.some(T=>T.kind==='crypt'&&within(u,T,6)));if(!l.length)return;
   const u=ag.pickUnits?ag.pickUnits(g,p,l,1,'Unholy Draught')[0]:l[0];
   const r=g.roll(p,'draught')+(g.isUnderdog&&g.isUnderdog(p)?1:0);
   if(r>=4)g.addFx(u,{k:'hit',v:1,until:'turn',cond:c=>c.w&&c.w.k==='melee'});else g.mortal(u,g.rng.d3(),null);}});
};
// Cover del Icon / Crypt: se evalúa en cover() (terrain.js) a través de extraTF/icons
// ---- inicialización ----
P.initRelics=function(cfg){
 this.relics=this.relics||[];this.icons=this.icons||[];this.extraTF=this.extraTF||[];
 // Battleplan Sand and Bone (errata abril 2026): Crypt of Blood en el centro si el campo es Ossia (se monta al inicio del primer round, antes del twist)
 this.on('startRound',()=>{if(this.round!==1)return;
  if(this.extraTF.some(t=>t.kind==='crypt'))this.installCrypt();
 },-5);
};
module.exports={DEF,ICON,CRYPT,mk,rgap,within,wholly};
