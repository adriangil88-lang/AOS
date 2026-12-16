const $=id=>document.getElementById(id);const A=AOS.armies();
const fill=(sel,arr)=>{$(sel).innerHTML=arr.map((x,i)=>`<option value="${typeof x==='string'?x:i}">${typeof x==='string'?x:x.name}</option>`).join('');};
fill('a1',A);fill('a2',A);$('a2').selectedIndex=Math.min(A.length-1,10);
function opts(k){const a=A[+$('a'+k).value];fill('r'+k,a.regiments);fill('e'+k,a.enhs);}
$('a1').onchange=()=>opts(1);$('a2').onchange=()=>opts(2);opts(1);opts(2);
let ci=0;setInterval(()=>{const im=document.querySelectorAll('#cover img');if(!im.length)return;im[ci].classList.remove('on');ci=(ci+1)%im.length;im[ci].classList.add('on');},3500);
let R=null,fi=0,playing=true,timer=null,L=null,cur=null,H=null;const cv=$('cv'),cx=cv.getContext('2d');
const gameOpts=()=>{const a=A[+$('a1').value],b=A[+$('a2').value];return{nnA:a.nn,nnB:b.nn,seed:+$('seed').value||1,levelA:$('l1').value,levelB:$('l2').value,pack:$('pack').value};};
function showGame(){View3D.coverVisible(false);$('menu').style.display='none';$('game').style.display='flex';}
$('start').onclick=()=>{const m=$('mode').value;const o=gameOpts();NN=[o.nnA,o.nnB];
 if(m==='spec'){R=AOS.play(o);showGame();$('sl').style.display='';$('pp').style.display='';$('sl').max=R.frames.length-1;fi=0;playing=true;$('pp').textContent='⏸';H=null;drawFrame(R.frames[0]);tick();return;}
 H={o:{...o,seat:m==='human1'?1:0},answers:[],fast:$('fast').checked};showGame();$('sl').style.display='none';$('pp').style.display='none';R=null;step();};
$('back').onclick=()=>{View3D.coverVisible(true);clearTimeout(timer);H=null;setTimeout(()=>refreshCont(),0);hidePop();$('hint').style.display='none';$('game').style.display='none';$('menu').style.display='flex';};
$('pp').onclick=()=>{playing=!playing;$('pp').textContent=playing?'⏸':'▶';if(playing)tick();};
$('sl').oninput=e=>{fi=+e.target.value;drawFrame(R.frames[fi]);};
function tick(){clearTimeout(timer);if(!playing||!R)return;if(fi<R.frames.length-1){fi++;$('sl').value=fi;drawFrame(R.frames[fi]);timer=setTimeout(tick,450);}else{playing=false;$('pp').textContent='▶';}}
// ---------- tablero ----------
let lastF=null,ov=null,is3=false,NN=['',''];
function set3(v){is3=v;$('cv').style.display=v?'none':'block';if(v&&!View3D.ready){View3D.init($('c3'));View3D.tap(p=>{if(H&&H.tap){const cb=H.tap;H.tap=null;$('hint').style.display='none';cb(p);}});}if(View3D.ready)View3D.show(v);$('v3').textContent=v?'2D':'3D';if(lastF)drawFrame(lastF,ov);}
$('v3').onclick=()=>set3(!is3);
function drawFrame(f,o){lastF=f;ov=o||null;if(is3){$('st').textContent=`R${f.round} T${f.turn} · ${f.label} · PV ${f.vp[0]}–${f.vp[1]}`;View3D.setFrame(f,ov,NN);return;}const W=cv.clientWidth,Hh=cv.clientHeight,d=devicePixelRatio||1;cv.width=W*d;cv.height=Hh*d;cx.setTransform(d,0,0,d,0,0);
 const rot=Hh>W;const bw=rot?22:30,bh=rot?30:22;const sc=Math.min(W/bw,Hh/bh)*.96,ox=(W-bw*sc)/2,oy=(Hh-bh*sc)/2;
 const P=(x,y)=>rot?[ox+y*sc,oy+(30-x)*sc]:[ox+x*sc,oy+y*sc];
 L={rot,sc,ox,oy,inv:(px,py)=>rot?{x:30-(py-oy)/sc,y:(px-ox)/sc}:{x:(px-ox)/sc,y:(py-oy)/sc}};
 cx.fillStyle='#1d3d28';cx.fillRect(ox,oy,bw*sc,bh*sc);
 {const mp=f.map&&f.map.poly||[[[0,0],[30,0],[30,11],[0,11]],[[0,11],[30,11],[30,22],[0,22]]];
  const draw=(poly,col)=>{cx.beginPath();poly.forEach((q,k)=>{const [x,y]=P(q[0],q[1]);k?cx.lineTo(x,y):cx.moveTo(x,y);});cx.closePath();cx.fillStyle=col;cx.fill();};
  draw(mp[0],'#3b82f61c');draw(mp[1],'#ef44441c');
  if(ov&&ov.zone){const seat=ov.seat!==undefined?ov.seat:0;draw(mp[seat],'#f0a24b30');}}
 cx.strokeStyle='#e9c46a';cx.strokeRect(ox,oy,bw*sc,bh*sc);
 for(const t of f.terrain){const [x1,y1]=P(t.x0,t.y0),[x2,y2]=P(t.x1,t.y1);cx.fillStyle=t.large?'#5b4a3a':'#6f6a45';cx.fillRect(Math.min(x1,x2),Math.min(y1,y2),Math.abs(x2-x1),Math.abs(y2-y1));}
 for(const t of (f.extra||[])){const [x1,y1]=P(t.x0,t.y0),[x2,y2]=P(t.x1,t.y1);cx.fillStyle=t.kind==='crypt'?'#6a3c5a':t.kind==='icon'?'#4a6a8a':'#c8a24a';cx.fillRect(Math.min(x1,x2),Math.min(y1,y2),Math.abs(x2-x1),Math.abs(y2-y1));cx.strokeStyle='#fff9';cx.strokeRect(Math.min(x1,x2),Math.min(y1,y2),Math.abs(x2-x1),Math.abs(y2-y1));cx.fillStyle='#fff';cx.font='10px sans-serif';cx.fillText(t.name||'',Math.min(x1,x2),Math.min(y1,y2)-2);}
 for(const o of f.obj){const [x,y]=P(o.x,o.y);cx.beginPath();if(o.w){cx.save();cx.translate(x,y);cx.rotate(o.rot||0);cx.rect(-o.w/2*sc,-o.h/2*sc,o.w*sc,o.h*sc);cx.restore();}else cx.arc(x,y,(o.r||2)*sc,0,7);cx.fillStyle=o.ctrl===0?'#3b82f655':o.ctrl===1?'#ef444455':'#ffffff22';cx.fill();cx.strokeStyle='#fff8';cx.stroke();}
 for(const u of f.units){const hl=ov&&ov.hl&&(ov.hl.includes?ov.hl.includes(u.id):ov.hl===u.id);cx.fillStyle=u.o?'#ef4444':'#3b82f6';for(const m of u.m){const [x,y]=P(m[0],m[1]);cx.beginPath();cx.arc(x,y,m[2]*sc,0,7);cx.fill();cx.strokeStyle=hl?'#fff':u.gen?'#fde047':'#0008';cx.lineWidth=hl?3:u.gen?2:1;cx.stroke();}}
 cx.lineWidth=1;$('st').textContent=`R${f.round} T${f.turn} · ${f.label} · PV ${f.vp[0]}–${f.vp[1]}`;}
cv.addEventListener('pointerdown',e=>{if(!H||!H.tap||!L)return;const r=cv.getBoundingClientRect();const p=L.inv(e.clientX-r.left,e.clientY-r.top);const cb=H.tap;H.tap=null;$('hint').style.display='none';cb(p);});
function setLog(log){$('lg').textContent=log.slice(-14).join('\n');$('lg').scrollTop=1e5;}
// ---------- ventanas arrastrables ----------
const pop=$('pop'),hd=pop.querySelector('.hd'),bd=pop.querySelector('.bd');
(()=>{let dx=0,dy=0,dr=false;hd.addEventListener('pointerdown',e=>{dr=true;dx=e.clientX-pop.offsetLeft;dy=e.clientY-pop.offsetTop;hd.setPointerCapture(e.pointerId);});
 hd.addEventListener('pointermove',e=>{if(!dr)return;pop.style.left=Math.max(0,Math.min(innerWidth-60,e.clientX-dx))+'px';pop.style.top=Math.max(0,Math.min(innerHeight-40,e.clientY-dy))+'px';});
 hd.addEventListener('pointerup',()=>{dr=false;});})();
function showPop(title,html){hd.textContent='⠿ '+title;bd.innerHTML=html;pop.style.display='block';}
function hidePop(){pop.style.display='none';}
const SAVE='aos_save_v1';
const save=()=>{try{localStorage.setItem(SAVE,JSON.stringify({o:H.o,answers:H.answers,fast:H.fast}));}catch(e){}};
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
 if(d.type==='tap'){drawFrame(f,{...ov0,zone:d.zone});askTap(f,{...ov0,zone:d.zone},d.text+' — toca el tablero',p=>answer(p));return;}
 showPop('Decisión no soportada',`<p>${esc(d.type)}</p>`);}
function askTap(f,o,text,cb){drawFrame(f,o);$('hint').textContent=text;$('hint').style.display='block';H.tap=cb;}
function row(t,v){return `<tr><td>${t}</td><td><b>${v}</b></td></tr>`;}
function doNote(d,f,ov0){const n=d.data;
 if(H.fast&&d.kind!=='auto'){return answer('ok');}
 if(d.kind==='table'){drawFrame(f,ov0);const sg=x=>x>0?'+'+x:x;
  showPop(`${esc(n.att)} ataca a ${esc(n.tgt)}`,`<p>Arma: <b>${esc(n.w)}</b> · ${n.models} modelo(s) · Ataques ${esc(n.A)}</p><table>${row('Impactar',n.hit+'+'+(n.hitMod?` (${sg(n.hitMod)})`:''))}${row('Herir',n.wound+'+'+(n.woundMod?` (${sg(n.woundMod)})`:''))}${row('Salvación del objetivo',n.save+'+'+(n.rend?` (perforación −${n.rend})`:''))}${n.ward?row('Protección (ward)',n.ward+'+'):''}${row('Daño',esc(n.dmg))}</table><p>Un 1 natural siempre falla; un 6 en impactar es crítico.</p><button class="o go" id="ok">Tirar dados 🎲</button>`);
  $('ok').onclick=()=>answer('ok');return;}
 if(d.kind==='dice'){drawFrame(f,ov0);const rec=n.rec;const by={};for(const r of rec){const a=by[r.k]=by[r.k]||[];for(const v of (r.vals||[r.v]))a.push(v);}
  const names={hit:'Impactos',wound:'Heridas',save:'Salvaciones',charge:'Carga',cast:'Conjuro',ward:'Protección (ward)'};
  const html=Object.keys(by).map(k=>`<p><b>${names[k]||k}</b><br>${by[k].map(v=>`<span class="die rolling" data-v="${v}">?</span>`).join('')}</p>`).join('');
  showPop(`Tiradas: ${esc(n.att)} → ${esc(n.tgt)}`,html+`<button class="o go" id="ok" disabled>…</button>`);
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

function refreshCont(){let sv=null;try{sv=JSON.parse(localStorage.getItem(SAVE));}catch(e){}$('cont').style.display=sv?'block':'none';if(sv)$('cont').textContent=`↩ Continuar partida guardada (${sv.answers.length} decisiones)`;}
$('cont').onclick=()=>{let sv=null;try{sv=JSON.parse(localStorage.getItem(SAVE));}catch(e){}if(!sv)return;H={o:sv.o,answers:sv.answers,fast:sv.fast};NN=[sv.o.nnA,sv.o.nnB];showGame();$('sl').style.display='none';$('pp').style.display='none';R=null;step();};
refreshCont();

// carátula 3D: piezas del propio juego girando; si falla WebGL se queda el carrusel de imágenes
(async()=>{try{const ok=await View3D.coverInit($('cc'));if(ok&&View3D.coverOn){$('cc').style.display='block';document.querySelector('#cover .pl').style.display='none';}}catch(e){console.warn('cover3d',e);}})();
