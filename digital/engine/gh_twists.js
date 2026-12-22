'use strict';
// Twists de los battleplans GH 2026-27 que no dependen del terreno (planes 1-parcial, 2, 3, 5, 6, 8, 9, 10, 11, 12). Texto: mesa_poro/reglas_GH2026-27/battleplans_GH2026-27.md
const {Game}=require('./game.js');const G=require('./geom.js');const P=Game.prototype;
const gh=require('./gh.js');
const d3=g=>Math.ceil(g.rng.d6()/2);
const label=o=>o.name+' ('+o.x+','+o.y+')';
const ask=(g,p,name,list)=>{if(!list.length)return null;if(list.length===1)return list[0];const ag=g.agents[p];const r=ag.choose?ag.choose(g,name,list,{}):null;return r&&list.includes(r)?r:list[0];};
const yesno=(g,p,name)=>{const ag=g.agents[p];return ag.choose?ag.choose(g,name,['Sí','No'],{})==='Sí':true;};
const contesters=(g,o)=>g.live().filter(u=>u.models.some(m=>G.objGapM(o,m)<=0));
const announce=(g,p,title,rows)=>g.note('table2',{title,rows},[0,1]);
const underdog=g=>g.underdogP>=0?g.underdogP:-1;
const key=g=>g.round*10+g.turn;
// ---- inicio de ronda (tras Simmering Rage) ----
P.ghTwistStartRound=function(){const g=this.gh,pl=g.plan,ud=underdog(this);
 if(pl===1&&ud>=0){const p=ud;announce(this,p,'Determined Defenders (underdog J'+(p+1)+')',[['Efecto','+3 al control score de sus unidades wholly fuera del territorio enemigo']]);
  for(const u of this.live(p))this.addFx(u,{k:'ctl',v:3,until:'round',cond:()=>u.models.every(m=>!this.cfg.territory(1-p)({x:m.x,y:m.y}))});}
 if(pl===3&&ud>=0){const p=ud,objs=this.objectives.slice();if(!objs.length)return;
  announce(this,p,'Collapsing Pass (obligatorio)',[['Objetivos',objs.map(label).join(' · ')],['Efecto','D6 + unidades que lo disputan por objetivo; 8+ lo retira. El foco admite ±3']]);
  const focus=ask(this,p,'Collapsing Pass: elige el objetivo foco',objs);const mod=ask(this,p,'Collapsing Pass: modificador del foco',['+3','−3','0']);const fm=mod==='+3'?3:mod==='−3'?-3:0;
  const out=[];for(const o of objs){this._rec=this.humanSeats&&this.humanSeats.length?[]:null;const r=this.roll(p,'collapse');if(this._rec)this.note('dice',{rec:this._rec,att:'',tgt:label(o),w:'Collapsing Pass'},[0,1]);this._rec=null;
   const t=r+contesters(this,o).length+(o===focus?fm:0);this.say(`  Collapsing Pass ${label(o)}: ${r}+${contesters(this,o).length}${o===focus?(fm>=0?'+':'')+fm:''}=${t}`);if(t>=8)out.push(o);}
  this.objectives=this.objectives.filter(o=>!out.includes(o));if(out.length)announce(this,p,'Objetivos retirados',[['Retirados',out.map(label).join(' · ')]]);}
 if(pl===5){g.coveted=this.round%2?'lion':'sun';
  if(ud>=0){const p=ud;const pairs=gh.pairsOf(5).map(pr=>pr[0].type);const opts=['Golden Lions','Sun Seekers'].filter((n,i)=>pairs.includes(i?'sun':'lion'));
   if(opts.length&&yesno(this,p,'All the Rage: ¿cambiar el par codiciado esta ronda?')){const c=ask(this,p,'All the Rage: elige el par',opts);g.coveted=c==='Golden Lions'?'lion':'sun';}}
  announce(this,0,'Par codiciado de la ronda '+this.round,[['Par',g.coveted==='lion'?'Golden Lions':'Sun Seekers']]);}
 if(pl===6){g.lowLying=ud<0?true:ask(this,ud,'Hidden Under Ash-Clouds: ¿las nubes de ceniza están bajas?',['Sí','No'])==='Sí';announce(this,0,'Nubes de ceniza',[['Estado',g.lowLying?'bajas (low-lying)':'altas']]);}
 if(pl===8&&ud>=0){const p=ud;if(this.objectives.length&&yesno(this,p,'Echoes of Blight City: ¿usar? (instabilidad '+(g.instability||1)+')')){const o=ask(this,p,'Echoes of Blight City: objetivo',this.objectives);
   const lvl=g.instability||1;announce(this,p,'Echoes of Blight City',[['Objetivo',label(o)],['Daño mortal a cada unidad que lo disputa',lvl]]);
   for(const u of contesters(this,o))this.mortal(u,lvl,null);g.instability=1;}}
 if(pl===10){if(this.round===1){for(const o of this.objectives)o.stable=true;for(const p of [this.cfg.attacker,this.cfg.defender]){const mine=this.objectives.filter(o=>o.stable&&this.cfg.territory(p)({x:o.x,y:o.y}));
    if(mine.length){const o=ask(this,p,'Tread Carefully: objetivo en tu territorio que deja de ser estable',mine);o.stable=false;this.say(`  Tread Carefully J${p+1}: ${label(o)} ya no es estable`);announce(this,p,'Tread Carefully',[['Deja de ser estable',label(o)]]);}}}
  else if(ud>=0){const p=ud;const prs=gh.pairsOf(10).filter(pr=>pr.some(o=>o.stable)&&pr.some(o=>!o.stable)&&pr.every(o=>this.objectives.includes(o)));
   if(prs.length&&yesno(this,p,'Violent Tremor: ¿usar?')){const pr=ask(this,p,'Violent Tremor: par de objetivos',prs.map(x=>x.map(label).join(' ↔ ')));const sel=prs.find(x=>x.map(label).join(' ↔ ')===pr)||prs[0];
    for(const o of sel)o.stable=!o.stable;announce(this,p,'Violent Tremor',[['Par',pr]]);}}}
 if(pl===11&&ud>=0){const p=ud;const t=this.objectives.filter(o=>o.type==='hammer'||o.type==='sun');if(t.length&&yesno(this,p,'To the Ships!: ¿usar?')){const o=ask(this,p,'To the Ships!: objetivo a retirar',t);announce(this,p,'To the Ships!',[['Retirado',label(o)]]);this.objectives=this.objectives.filter(x=>x!==o);}}
 if(pl===12){if(!g.primary||!this.objectives.includes(g.primary)){g.primary=this.objectives.find(o=>o.type==='sun')||null;}
  if(ud>=0&&g.primary){const p=ud;const pops=(this.ghPlaces?this.ghPlaces():[]).filter(q=>this.ghPlaceCtl&&this.ghPlaceCtl(q)===p);
   if(pops.length&&yesno(this,p,'Arcane Charge: ¿usar?')){const q=pops.length===1?pops[0]:pops[Math.floor(this.rng.next()*pops.length)];
    const sec=this.objectives.filter(o=>o!==g.primary);let best=null,bd=1e9;for(const o of sec){const dx=q.x-g.primary.x,dy=q.y-g.primary.y,L=Math.hypot(dx,dy)||1;const t=((o.x-g.primary.x)*dx+(o.y-g.primary.y)*dy)/(L*L);if(t<0||t>1)continue;
      const px=g.primary.x+dx*t,py=g.primary.y+dy*t;if(Math.hypot(o.x-px,o.y-py)<=2+1e-9&&t*L<bd){bd=t*L;best=o;}}
    if(best){g.primary=best;announce(this,p,'Arcane Charge',[['Nuevo objetivo primario',label(best)]]);}}}}};
P.ghCoveted=function(){const g=this.gh;if(g.plan!==5||!g.coveted)return null;return this.objectives.filter(o=>o.type===g.coveted);};
P.ghPrimary=function(){const g=this.gh;if(g.plan!==12)return null;if(!g.primary||!this.objectives.includes(g.primary))g.primary=this.objectives.find(o=>o.type==='sun')||null;return g.primary;};
// control de un Place of Power: puntuación de control de las unidades con algún modelo a ≤3" (Core 32.3: igual que un objetivo); -1 si empate/nadie
P.ghPlaceCtl=function(q){const s=[0,0];for(const u of this.live()){if(u.models.some(m=>Math.hypot(m.x-q.x,m.y-q.y)-m.r<=3))s[u.owner]+=Math.max(1,this.ctlOf(u));}return s[0]>s[1]?0:s[1]>s[0]?1:-1;};

const tkey=g=>g.round*10+g.turn;
const slivers=u=>(u.tokens&&u.tokens.sliver)||0;
// ---- fase de héroe propia: P2 Emberstone Cache ----
P.ghHero=function(p){const g=this.gh;if(g.plan!==2||this.round<2)return;this.updateControl();
 const el=this.live(p).filter(u=>this.objectives.some(o=>o.ctrl===p&&u.models.some(m=>G.objGapM(o,m)<=0)));if(!el.length)return;
 if(!yesno(this,p,'Emberstone Cache: ¿usar? (una unidad que disputa un objetivo controlado recibe 1 emberstone sliver)'))return;
 const u=el.length===1?el[0]:(this.agents[p].pickUnits?this.agents[p].pickUnits(this,p,el,1,'Emberstone Cache')[0]:ask(this,p,'Emberstone Cache: unidad',el));
 announce(this,p,'Emberstone Cache',[['Unidad',u.name],['Slivers',slivers(u)+' → '+(slivers(u)+1)]]);u.tokens=u.tokens||{};u.tokens.sliver=slivers(u)+1;this.say(`  Emberstone Cache J${p+1}: ${u.name} (${u.tokens.sliver} slivers)`);};
// ---- inicio de la fase de combate: P2 Emberstone-Augmented Weapons ----
P.ghCombatStart=function(p){const g=this.gh;if(g.plan!==2||this.round<2)return;
 const el=this.live(p).filter(u=>slivers(u)>0&&u.chargedTurn===tkey(this));if(!el.length)return;
 if(!yesno(this,p,'Emberstone-Augmented Weapons: ¿usar?'))return;
 const u=el.length===1?el[0]:ask(this,p,'Emberstone-Augmented Weapons: unidad que cargó',el);
 const c=ask(this,p,'Emberstone-Augmented Weapons: efecto hasta final del turno',['+1 a impactar','+1 a herir']);
 announce(this,p,'Emberstone-Augmented Weapons',[['Unidad',u.name],['Efecto',c],[this.underdogP===p?'Underdog':'No underdog',this.underdogP===p?'se quitan los slivers de la unidad objetivo':'se quitan los slivers de todas las unidades amigas']]);
 this.addFx(u,{k:c==='+1 a impactar'?'hit':'wound',v:1,until:'turn',cond:ctx=>ctx.mode==='melee'});
 if(this.underdogP===p){u.tokens.sliver=0;}else for(const x of this.live(p))if(x.tokens)x.tokens.sliver=0;
 this.say(`  Emberstone-Augmented Weapons J${p+1}: ${u.name} ${c}`);};
// ---- final del turno (antes de puntuar): P9 Search the Ruin / Back to Base Camp ----
P.ghEndTurn=function(p){const g=this.gh;if(g.plan!==9)return;this._usedBack=this._usedBack||[false,false];this._usedBack[p]=false;this.updateControl();
 const searched=new Set();const nug=u=>u.tokens&&u.tokens.nugget;
 const contests=(u,type)=>this.objectives.some(o=>o.type===type&&u.models.some(m=>G.objGapM(o,m)<=0));
 // Search the Ruin: cualquier número de veces (cada vez una unidad distinta sin pepita que dispute un Sun Seekers)
 for(;;){const el=this.live(p).filter(u=>!nug(u)&&contests(u,'sun')&&!searched.has(u));if(!el.length)break;
  if(!yesno(this,p,'Search the Ruin: ¿dar una emberstone nugget a una unidad?'))break;
  const u=el.length===1?el[0]:(this.agents[p].pickUnits?this.agents[p].pickUnits(this,p,el,1,'Search the Ruin')[0]:ask(this,p,'Search the Ruin: unidad',el));
  searched.add(u);u.tokens=u.tokens||{};u.tokens.nugget=1;const ud=this.underdogP===p;
  announce(this,p,'Search the Ruin',[['Unidad',u.name],['Underdog','puede mover 6" (sin acabar en combate): '+(ud?'sí':'no')],['Efecto','recibe emberstone nugget; no podrá usar Back to Base Camp ni Power Through este turno']]);
  if(ud){const a=this.agents[p].moveOrder?this.agents[p].moveOrder(this,u):null;let dest=a&&a.kind!=='none'&&a.dest?a.dest:null;if(!dest){const l=this.objectives.filter(o=>o.type==='lion').sort((x,y)=>Math.hypot(x.x-this.centroid(u).x,x.y-this.centroid(u).y)-Math.hypot(y.x-this.centroid(u).x,y.y-this.centroid(u).y))[0];dest=l?{x:l.x,y:l.y}:null;}
   if(dest)this.translate(u,dest,6,'noCombatEnd');}
  this.say(`  Search the Ruin J${p+1}: ${u.name}`);}
 // Back to Base Camp: una vez por turno
 const el=this.live(p).filter(u=>nug(u)&&!searched.has(u)&&u.placedTurn!==tkey(this)&&contests(u,'lion'));
 if(el.length&&yesno(this,p,'Back to Base Camp: ¿usar? (quita la nugget; puntúa 3 PV)')){const u=el.length===1?el[0]:ask(this,p,'Back to Base Camp: unidad',el);
  announce(this,p,'Back to Base Camp',[['Unidad',u.name],['Efecto','se quita su emberstone nugget']]);u.tokens.nugget=0;this._usedBack[p]=true;this.say(`  Back to Base Camp J${p+1}: ${u.name}`);}};
module.exports={};
