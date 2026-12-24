const $=id=>document.getElementById(id);const A=AOS.armies();
const fill=(sel,arr)=>{$(sel).innerHTML=arr.map((x,i)=>`<option value="${typeof x==='string'?x:i}">${typeof x==='string'?x:x.name}</option>`).join('');};
fill('a1',A);fill('a2',A);$('a2').selectedIndex=Math.min(A.length-1,10);
function opts(k){const a=A[+$('a'+k).value];fill('r'+k,a.regiments);fill('e'+k,a.enhs);}
$('a1').onchange=()=>opts(1);$('a2').onchange=()=>opts(2);opts(1);opts(2);
let ci=0;setInterval(()=>{const im=document.querySelectorAll('#cover img');if(!im.length)return;im[ci].classList.remove('on');ci=(ci+1)%im.length;im[ci].classList.add('on');},3500);
let R=null,fi=0,playing=true,timer=null,L=null,cur=null,H=null;
const gameOpts=()=>{const a=A[+$('a1').value],b=A[+$('a2').value];return{nnA:a.nn,nnB:b.nn,seed:+$('seed').value||1,levelA:$('l1').value,levelB:$('l2').value,pack:$('pack').value,gh:$('gh')?$('gh').value:'',cp:!!($('cpOpt')&&$('cpOpt').checked)};};
function showGame(){View3D.coverVisible(false);$('menu').style.display='none';$('game').style.display='flex';ensure3();}
$('start').onclick=()=>{const m=$('mode').value;const o=gameOpts();NN=[o.nnA,o.nnB];
 if(m==='spec'){R=AOS.play(o);showGame();$('sl').style.display='';$('pp').style.display='';$('sl').max=R.frames.length-1;fi=0;playing=true;$('pp').textContent='⏸';H=null;drawFrame(R.frames[0]);tick();return;}
 H={o:{...o,seat:m==='human1'?1:0},answers:[],fast:$('fast').checked};showGame();$('sl').style.display='none';$('pp').style.display='none';R=null;step();};
$('back').onclick=()=>{View3D.coverVisible(true);clearTimeout(timer);H=null;setTimeout(()=>refreshCont(),0);hidePop();$('hint').style.display='none';$('game').style.display='none';$('menu').style.display='flex';};
$('pp').onclick=()=>{playing=!playing;$('pp').textContent=playing?'⏸':'▶';if(playing)tick();};
$('sl').oninput=e=>{fi=+e.target.value;drawFrame(R.frames[fi]);};
function tick(){clearTimeout(timer);if(!playing||!R)return;if(fi<R.frames.length-1){fi++;$('sl').value=fi;drawFrame(R.frames[fi]);timer=setTimeout(tick,450);}else{playing=false;$('pp').textContent='▶';}}
// ---------- tablero ----------
let lastF=null,ov=null,NN=['',''];
function ensure3(){if(!View3D.ready){View3D.init($('c3'));View3D.tap(p=>{if(H&&H.tap){const cb=H.tap;H.tap=null;$('hint').style.display='none';cb(p);}});}View3D.show(true);if(lastF)drawFrame(lastF,ov);}

function drawFrame(f,o){lastF=f;ov=o||null;$('st').textContent=`R${f.round} T${f.turn} · ${f.label} · PV ${f.vp[0]}–${f.vp[1]}`;View3D.setFrame(f,ov,NN);}















function setLog(log){$('lg').textContent=log.slice(-14).join('\n');$('lg').scrollTop=1e5;}
// ---------- ventanas arrastrables ----------
const pop=$('pop'),hd=pop.querySelector('.hd'),bd=pop.querySelector('.bd');
(()=>{let dx=0,dy=0,dr=false;hd.addEventListener('pointerdown',e=>{dr=true;dx=e.clientX-pop.offsetLeft;dy=e.clientY-pop.offsetTop;hd.setPointerCapture(e.pointerId);});
 hd.addEventListener('pointermove',e=>{if(!dr)return;pop.style.left=Math.max(0,Math.min(innerWidth-60,e.clientX-dx))+'px';pop.style.top=Math.max(0,Math.min(innerHeight-40,e.clientY-dy))+'px';});
 hd.addEventListener('pointerup',()=>{dr=false;});})();
function fitPop(){const r=pop.getBoundingClientRect();let L=r.left,T=r.top;L=Math.max(0,Math.min(L,innerWidth-r.width));T=Math.max(0,Math.min(T,innerHeight-Math.min(r.height,innerHeight)));if(Math.abs(L-r.left)>.5)pop.style.left=L+'px';if(Math.abs(T-r.top)>.5)pop.style.top=T+'px';}
function showPop(title,html){hd.textContent='⠿ '+title;bd.innerHTML=html;pop.style.display='block';pop.scrollTop=0;fitPop();}
addEventListener('resize',()=>{if(pop.style.display!=='none')fitPop();});
function hidePop(){pop.style.display='none';}
const SAVE='aos_save_v1';
const save=()=>{try{localStorage.setItem(SAVE,JSON.stringify({o:H.o,answers:H.answers,fast:H.fast,ev:AOS.ver}));}catch(e){}};
const answer=a=>{hidePop();H.answers.push(a);save();setTimeout(step,10);};
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
// ---------- bucle humano ----------
function step(){if(!H)return;let r;try{r=AOS.playHuman(H.o,H.answers);}catch(e){showPop('Error',`<p>${esc(e.message)}</p><button class="o go" id="eb">Volver</button>`);$('eb').onclick=()=>$('back').click();console.error(e);return;}
 if(r.done){try{localStorage.removeItem(SAVE);}catch(e){}refreshCont();R={frames:r.frames,log:r.log};const w=r.vp;showPop('Fin de la partida',`<p>PV ${w[0]}–${w[1]}. ${r.winner===H.o.seat?'¡Has ganado!':r.winner===-1||r.winner==null?'Empate':'Gana la IA.'}</p><button class="o go" id="eb">Volver al menú</button>`);$('eb').onclick=()=>$('back').click();setLog(r.log);if(r.frames.length)drawFrame(r.frames[r.frames.length-1]);return;}
 cur=r;const d=r.need;const f=r.snap;f.seat=H.o.seat;setLog(r.log);
 const hl=[];const ov0={seat:H.o.seat};
 if(d.unit&&d.unit.id)ov0.hl=d.unit.id;
 if(d.type==='note'){return doNote(d,f,ov0);}
 if(d.type==='yn'){drawFrame(f,ov0);showPop(d.text,`<button class="o go" id="y">Sí</button><button class="o" id="n">No</button>`);$('y').onclick=()=>answer(true);$('n').onclick=()=>answer(false);return;}
 if(d.type==='list'){drawFrame(f,ov0);showPop(d.text,d.items.map((t,i)=>`<button class="o" data-i="${i}">${esc(t)}</button>`).join(''));bd.querySelectorAll('button').forEach(b=>{const i=+b.dataset.i;b.onpointerenter=()=>{const u=d.units[i];drawFrame(f,{...ov0,hl:u?u.id:null});};b.onclick=()=>answer(i);});return;}
 if(d.type==='units'){drawFrame(f,ov0);const sel=new Set();showPop(d.text+` (hasta ${d.n})`,d.items.map((t,i)=>`<button class="o" data-i="${i}">☐ ${esc(t)}</button>`).join('')+`<button class="o go" id="ok">Confirmar</button>`);
  bd.querySelectorAll('button[data-i]').forEach(b=>{const i=+b.dataset.i;b.onclick=()=>{if(sel.has(i)){sel.delete(i);b.textContent='☐ '+d.items[i];}else if(sel.size<d.n){sel.add(i);b.textContent='☑ '+d.items[i];}const ids=[...sel].map(k=>d.units[k]&&d.units[k].id).filter(Boolean);drawFrame(f,{...ov0,hl:ids});};});
  $('ok').onclick=()=>{if(!sel.size&&!d.optional)return;answer([...sel]);};return;}
 if(d.type==='move'){drawFrame(f,ov0);const kinds=[['normal','Avanzar (Normal)'],['run','Correr'],...(d.inCombat?[['retreat','Retirarse']]:[]),['none','No mover']];
  showPop(d.text,kinds.map(([k,t])=>`<button class="o" data-k="${k}">${t}</button>`).join(''));
  bd.querySelectorAll('button').forEach(b=>b.onclick=()=>{const k=b.dataset.k;if(k==='none'){answer({kind:'none'});return;}hidePop();askTap(f,ov0,`Toca el destino para ${d.unit.name} (${k==='run'?'correr':k==='retreat'?'retirada':'avanzar'})`,p=>answer({kind:k,dest:p}));});return;}
 if(d.type==='casualty'){const ask=()=>{drawFrame(f,{...ov0,hl:d.unit.id});
   showPop(esc(d.text),`<p style="margin:0 0 8px">Toca en el tablero el modelo que se retira${d.models.some(m=>m.role)?' (los modelos con aro dorado tienen una función propia: '+[...new Set(d.models.filter(m=>m.role).map(m=>m.role))].join(', ')+')':''}.</p><button class="o" id="au">Automático (el motor elige el resto de bajas de este ataque)</button>`);
   $('au').onclick=()=>{H.tap=null;$('hint').style.display='none';answer('auto');};
   H.tap=p=>{let b=-1,bd2=1e9;for(const m of d.models){let dd=Math.hypot(m.x-p.x,m.y-p.y)-m.r;if(m.bx!==undefined&&Math.abs(m.bx-m.bz)>1e-9){const c=Math.cos(m.th||0),s=Math.sin(m.th||0),X=p.x-m.x,Y=p.y-m.y,lx=X*c-Y*s,lz=X*s+Y*c;dd=Math.max(0,Math.hypot(lx/m.bx,lz/m.bz)-1)*Math.min(m.bx,m.bz);}if(dd<bd2){bd2=dd;b=m.i;}}if(b<0||bd2>2){$('hint').textContent='Toca más cerca de un modelo de '+d.unit.name;$('hint').style.display='block';ask();return;}$('hint').style.display='none';answer(b);};$('hint').textContent='Toca el modelo que es baja';$('hint').style.display='block';};ask();return;}
 if(d.type==='tap'){drawFrame(f,{...ov0,zone:d.zone});askTap(f,{...ov0,zone:d.zone},d.text+' — toca el tablero',p=>answer(p));return;}
 showPop('Decisión no soportada',`<p>${esc(d.type)}</p>`);}
function askTap(f,o,text,cb){drawFrame(f,o);$('hint').textContent=text;$('hint').style.display='block';H.tap=cb;}
function row(t,v){return `<tr><td>${t}</td><td><b>${v}</b></td></tr>`;}
function doNote(d,f,ov0){const n=d.data;
 if(H.fast&&d.kind!=='auto'){return answer('ok');}
 if(d.kind==='table'){drawFrame(f,ov0);const sg=x=>x>0?'+'+x:x;
  showPop(`${esc(n.att)} ataca a ${esc(n.tgt)}`,`<p>Arma: <b>${esc(n.w)}</b> · ${n.models} modelo(s) · Ataques ${esc(n.A)}</p><table>${row('Impactar',n.hit+'+'+(n.hitMod?` (${sg(n.hitMod)})`:'')+(n.hitCov?` · ${n.hitCov.n} modelo(s) con Cover: ${n.hit}+ (${sg(n.hitCov.mod)})`:''))}${row('Herir',n.wound+'+'+(n.woundMod?` (${sg(n.woundMod)})`:''))}${row('Salvación del objetivo',n.save+'+'+(n.rend?` (perforación −${n.rend})`:''))}${n.ward?row('Protección (ward)',n.ward+'+'):''}${row('Daño',esc(n.dmg))}</table><p>Un 1 natural siempre falla; un 6 en impactar es crítico.</p><button class="o go" id="ok">Tirar dados 🎲</button>`);
  $('ok').onclick=()=>answer('ok');return;}
 if(d.kind==='dice'){drawFrame(f,ov0);const rec=n.rec;const by={};for(const r of rec){const a=by[r.k]=by[r.k]||[];for(const v of (r.vals||[r.v]))a.push(v);}
  const names={hit:'Impactos',wound:'Heridas',save:'Salvaciones',charge:'Carga',cast:'Conjuro',ward:'Protección (ward)'};
  const html=Object.keys(by).map(k=>`<p><b>${names[k]||k}</b><br>${by[k].map(v=>`<span class="die rolling" data-v="${v}">?</span>`).join('')}</p>`).join('');
  showPop(`Tiradas: ${esc(n.att)}${n.tgt?' → '+esc(n.tgt):''}`,html+`<button class="o go" id="ok" disabled>…</button>`);
  const dice=[...bd.querySelectorAll('.die')];let t=0;const iv=setInterval(()=>{dice.forEach(x=>x.textContent=1+Math.floor(Math.random()*6));if(++t>7){clearInterval(iv);dice.forEach(x=>{x.textContent=x.dataset.v;x.classList.remove('rolling');});const b=$('ok');if(b){b.disabled=false;b.textContent='OK';b.onclick=()=>answer('ok');}}},110);return;}
 if(d.kind==='table2'){drawFrame(f,ov0);showPop(esc(n.title),`<table>${n.rows.map(r=>row(esc(r[0]),esc(r[1]))).join('')}</table><button class="o go" id="ok">Tirar dados 🎲</button>`);$('ok').onclick=()=>answer('ok');return;}
 if(d.kind==='auto'){drawFrame(f,ov0);showPop('Aviso',`<p>${esc(n.text||n.name)}</p><button class="o go" id="ok">OK</button>`);$('ok').onclick=()=>answer('ok');return;}
 drawFrame(f,ov0);showPop(esc(d.kind||'Aviso'),`<p>${esc(JSON.stringify(n))}</p><button class="o go" id="ok">OK</button>`);$('ok').onclick=()=>answer('ok');}
addEventListener('resize',()=>{if(lastF&&$('game').style.display!=='none')drawFrame(lastF,ov);});
if('serviceWorker' in navigator){const had=!!navigator.serviceWorker.controller;
 navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{const up=()=>reg.update().catch(()=>{});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')up();});addEventListener('pageshow',up);setInterval(up,30*60e3);});
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)$('updBar').style.display='flex';});
 $('updGo').onclick=()=>location.reload();$('updX').onclick=()=>$('updBar').style.display='none';}
fetch('sw.js',{cache:'no-store'}).then(r=>r.text()).then(t=>{const m=t.match(/V\s*=\s*'([^']+)'/);if(m)$('ver').textContent=m[1];}).catch(()=>{});

function refreshCont(){let sv=null;try{sv=JSON.parse(localStorage.getItem(SAVE));}catch(e){}const dif=!!sv&&sv.ev!==AOS.ver;$('cont').style.display=sv?'block':'none';$('contDel').style.display=dif?'block':'none';$('cont').dataset.ok='';if(sv)$('cont').textContent=dif?`⚠ Guardada con otra versión de la app (${sv.answers.length} decisiones): puede no coincidir. Toca para intentarlo`:`↩ Continuar partida guardada (${sv.answers.length} decisiones)`;}
$('contDel').onclick=()=>{try{localStorage.removeItem(SAVE);}catch(e){}refreshCont();};
$('cont').onclick=()=>{let sv=null;try{sv=JSON.parse(localStorage.getItem(SAVE));}catch(e){}if(!sv)return;H={o:sv.o,answers:sv.answers,fast:sv.fast};NN=[sv.o.nnA,sv.o.nnB];showGame();$('sl').style.display='none';$('pp').style.display='none';R=null;step();};
refreshCont();

// carátula 3D: piezas del propio juego girando; si falla WebGL se queda el carrusel de imágenes
(async()=>{try{const ok=await View3D.coverInit($('cc'));if(ok&&View3D.coverOn){$('cc').style.display='block';document.querySelector('#cover .pl').style.display='none';}}catch(e){console.warn('cover3d',e);}})();
