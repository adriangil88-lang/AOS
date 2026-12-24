// Agente humano por reejecución determinista: cada decisión/aviso ocupa una "ranura" numerada.
// Si hay respuesta guardada para la ranura, se usa; si no, se lanza NeedDecision con lo que la UI debe mostrar.
const G=require('./geom.js');
class NeedDecision extends Error{constructor(d){super('need');this.d=d;}}
const lab=(g,it)=>{if(it===null||it===undefined)return'—';if(typeof it==='string'||typeof it==='number')return String(it);if(it.models&&it.name)return `${it.name} (${it.models.length}/${it.n0})`;if(it.x!==undefined&&it.ctrl!==undefined){const i=g.objectives.indexOf(it);return 'Objetivo '+(i+1);}if(it.toad)return 'Marcador Blot Toad ('+Math.round(it.x)+', '+Math.round(it.y)+')';if(it.name)return it.name;if(it.n)return it.n;try{return JSON.stringify(it).slice(0,60);}catch(e){return'?';}};
const uref=(g,u)=>u&&u.models?{id:u.id,name:u.name,o:u.owner,c:g.centroid(u)}:null;
// Normalizadores: una respuesta mal formada (guardado corrupto, versión antigua, fallo de la UI) nunca debe romper la partida ni dar ventaja: se traduce de forma determinista a una respuesta válida.
const idx=(a,len,def)=>Number.isInteger(a)&&a>=0&&a<len?a:(def===undefined?0:def);
const fin=v=>typeof v==='number'&&isFinite(v);
const pt=a=>a&&typeof a==='object'&&fin(a.x)&&fin(a.y)?{x:a.x,y:a.y}:{x:NaN,y:NaN};
const mv=(a,combat)=>{if(!a||typeof a!=='object')return{kind:'none'};const k=a.kind;if(k==='none')return{kind:'none'};if(!(k==='normal'||k==='run'||(k==='retreat'&&combat)))return{kind:'none'};const d=pt(a.dest);if(!fin(d.x))return{kind:'none'};return{...a,kind:k,dest:d};};
const picks=(a,len,n)=>{const l=Array.isArray(a)?a:(Number.isInteger(a)?[a]:[]);const out=[];for(const i of l){if(Number.isInteger(i)&&i>=0&&i<len&&!out.includes(i)&&out.length<n)out.push(i);}return out;};
function makeHuman(session,me,ai){ // ai: agente IA para hooks que el humano no controla (p.ej. chooseProfile)
const distinguish=d=>{if(!d.items||!d.units||d.items.length!==d.units.length)return d;const cnt={};d.items.forEach((t,i)=>{if(d.units[i])(cnt[t]=cnt[t]||[]).push(i);});const items=d.items.slice();let ch=false;
 for(const t in cnt){const ix=cnt[t];if(ix.length<2)continue;ix.forEach((i,k)=>{const u=d.units[i],c=u&&u.c;items[i]=t+' · '+(c?'en ('+Math.round(c.x)+', '+Math.round(c.y)+')':'nº '+(k+1));ch=true;});}
 if(!ch)return d;const seen={};items.forEach((t,i)=>{if(d.units[i]){seen[t]=(seen[t]||0)+1;if(seen[t]>1)items[i]=t+' nº '+seen[t];}});return{...d,items};};
 const slot=(mk)=>{const n=session.n++;if(n<session.answers.length)return{hit:true,a:session.answers[n]};throw new NeedDecision(distinguish({slot:n,...mk()}));};
 const H={human:true,
  notify(g,kind,data){const n=session.n++;if(n<session.answers.length)return;throw new NeedDecision({slot:n,type:'note',kind,data});},
  decide(g,name,ctx){return slot(()=>({type:'yn',text:String(name),unit:uref(g,ctx&&ctx.unit)})).a===true;},
  choose(g,name,list,ctx){if(!list.length)return null;const r=slot(()=>({type:'list',text:String(name),items:list.map(it=>lab(g,it)),units:list.map(it=>it&&it.models?uref(g,it):null)}));return list[idx(r.a,list.length)];},
  pickUnits(g,o,list0,n,name){const list=g.pickable(list0,o);if(!list.length)return [];if(list.length===1&&n<=1)return list.slice();const r=slot(()=>({type:'units',text:String(name||'Elige unidad'),n:Math.max(1,n),items:list.map(u=>lab(g,u)),units:list.map(u=>uref(g,u))}));return picks(r.a,list.length,Math.max(1,n)).map(i=>list[i]);},
  pickTarget(g,u,list0,name){const list=u?g.pickable(list0,u.owner):list0;if(list.length<=1)return list[0];const r=slot(()=>({type:'list',text:String(name||'Elige objetivo'),items:list.map(e=>lab(g,e)),units:list.map(e=>uref(g,e)),from:uref(g,u)}));return list[idx(r.a,list.length)];},
  shootTarget(g,u,ts){if(ts.length<=1)return ts[0];return H.pickTarget(g,u,ts,'Disparar a…');},
  // Reparto de ataques (Core 16.0 «split the attacks between eligible targets as you wish»)
  splitTargets(g,u,mode,t,cand){const r=slot(()=>({type:'list',text:u.name+': ¿repartir los ataques entre varios objetivos?',items:['No: todos contra '+t.name].concat(cand.map(e=>'Repartir también contra '+lab(g,e))),units:[uref(g,t)].concat(cand.map(e=>uref(g,e)))}));const k=idx(r.a,cand.length+1);return k>=1?[cand[k-1]]:[];},
  splitCounts(g,u,mode,t,i,n,rows){return rows.map(row=>{if(row.max<=row.min)return row.min;const items=[];for(let k=row.min;k<=row.max;k++)items.push(String(k));const r=slot(()=>({type:'list',text:`¿Cuántos ataques de «${row.w.n}» van contra ${lab(g,t)}? (${row.min}–${row.max})`,items,units:[uref(g,t)]}));return row.min+idx(r.a,items.length,items.length-1);});},
  fightTarget(g,u,ts){if(ts.length<=1)return ts[0];return H.pickTarget(g,u,ts,'Atacar a…');},
  chargeTarget(g,u,ts){const c=ts.filter(e=>G.unitGap(u,e)<=12);if(!c.length)return null;const r=slot(()=>({type:'list',text:'Cargar con '+u.name,items:['No cargar'].concat(c.map(e=>lab(g,e))),units:[null].concat(c.map(e=>uref(g,e))),from:uref(g,u)}));const k=idx(r.a,c.length+1);return k<=0?null:c[k-1];},
  pickFighter(g,list){if(list.length<=1)return list[0];const r=slot(()=>({type:'list',text:'¿Qué unidad lucha ahora?',items:list.map(u=>lab(g,u)),units:list.map(u=>uref(g,u))}));return list[idx(r.a,list.length)];},
  moveOrder(g,u){const r=slot(()=>({type:'move',unit:uref(g,u),text:'Mover '+u.name,inCombat:!!g.inCombat(u)}));return mv(r.a,!!g.inCombat(u));},
  moveDest(g,u,d){const r=slot(()=>({type:'tap',text:'Destino para '+u.name,unit:uref(g,u)}));return pt(r.a);},
  retreatDest(g,u){const r=slot(()=>({type:'tap',text:'Destino de la retirada de '+u.name,unit:uref(g,u)}));return pt(r.a);},
  deployPoint(g,u,i){const r=slot(()=>({type:'tap',text:(i?'Posición no válida. ':'')+'Despliega '+u.name,unit:{id:u.id,name:u.name,o:u.owner,n:u.n0,r:u.r,shape:u.shape||null},zone:'deploy'}));return pt(r.a);},
  relicPoint(g,p,name,i,opt){const rule=opt&&opt.icon?'a más de 3" de otros elementos de escenario y de todas las unidades, sin tocar un objetivo':'completamente en el campo, a más de 3" de unidades enemigas y a más de 6" de otras reliquias'+(opt&&opt.terr!==undefined?', y completamente en tu territorio':'');const r=slot(()=>({type:'tap',text:(i?'Posición no válida. ':'')+'Coloca '+name+' ('+rule+')',zone:'free',kind:'relic'}));return pt(r.a);},
  terrainPoint(g,p,kind,i){const r=slot(()=>({type:'tap',text:(i?'Posición no válida. ':'')+'Coloca el terreno '+(kind==='large'||kind===1?'grande':'pequeño'),zone:'terrain',kind}));return pt(r.a);},
  pickCasualty(g,u,reason){const r=slot(()=>({type:'casualty',text:(reason==='coherencia'?'Coherencia: retira un modelo de ':'Elige la baja de ')+u.name,unit:uref(g,u),models:u.models.map((m,i)=>({i,x:m.x,y:m.y,r:m.r,bx:m.bx,bz:m.bz,th:m.th,role:m.role||null}))}));return r.a==='auto'?'auto':idx(r.a,u.models.length,'auto');},
  chooseProfile(g,att,opts,tgt){if(opts.length<2)return opts[0];const r=slot(()=>({type:'list',text:att.name+': elige el perfil de arma'+(tgt&&tgt.name?' contra '+tgt.name:''),items:opts.slice(),units:opts.map(()=>null),from:uref(g,att)}));return opts[idx(r.a,opts.length)];},
  useDestiny(g,kind,n,D){const r=slot(()=>({type:'units',text:'Dados de Destino: elige '+n+' para sustituir la tirada de '+kind+' (o ninguno)',n,items:D.map(String),units:D.map(()=>null),optional:true}));const a=picks(r.a,D.length,n);return a.length===n?a:null;},
  hopPoint(g,k,d,i){const r=slot(()=>({type:'tap',text:(i?'Posición no válida. ':'')+'Toad Bait: elige el punto de destino del Blot Toad (a ≤'+d+'" de su posición)',unit:{id:k.id,name:'Blot Toad',o:k.owner,n:1,r:k.r,shape:null}}));return pt(r.a);},
  goFirst(g){return slot(()=>({type:'yn',text:'¿Quieres ir primero?'})).a===true;},
  discardCards(g,p,hand){const r=slot(()=>({type:'units',text:'Descarta cartas (opcional)',n:hand.length,items:hand.map(String),units:hand.map(()=>null),optional:true}));const sel=picks(r.a,hand.length,hand.length);return hand.filter((c,i)=>sel.includes(i));},
 };
 return H;}
module.exports={makeHuman,NeedDecision,lab};
