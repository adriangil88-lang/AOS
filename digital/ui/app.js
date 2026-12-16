const $=id=>document.getElementById(id);const A=AOS.armies();
const fill=(sel,arr)=>{$(sel).innerHTML=arr.map((x,i)=>`<option value="${typeof x==='string'?x:i}">${typeof x==='string'?x:x.name}</option>`).join('');};
fill('a1',A);fill('a2',A);$('a2').selectedIndex=Math.min(A.length-1,10);
function opts(k){const a=A[+$('a'+k).value];fill('r'+k,a.regiments);fill('e'+k,a.enhs);}
$('a1').onchange=()=>opts(1);$('a2').onchange=()=>opts(2);opts(1);opts(2);
// carátula: rotación de imágenes del juego
let ci=0;setInterval(()=>{const im=document.querySelectorAll('#cover img');if(!im.length)return;im[ci].classList.remove('on');ci=(ci+1)%im.length;im[ci].classList.add('on');},3500);
let R=null,fi=0,playing=true,timer=null;const cv=$('cv'),cx=cv.getContext('2d');
$('start').onclick=()=>{const a=A[+$('a1').value],b=A[+$('a2').value];
 R=AOS.play({nnA:a.nn,nnB:b.nn,seed:+$('seed').value||1,levelA:$('l1').value,levelB:$('l2').value,regA:a.regiments[+$('r1').value],regB:b.regiments[+$('r2').value],enhA:a.enhs[+$('e1').value],enhB:b.enhs[+$('e2').value]});
 $('menu').style.display='none';$('game').style.display='flex';$('sl').max=R.frames.length-1;fi=0;playing=true;$('pp').textContent='⏸';draw();tick();};
$('back').onclick=()=>{clearTimeout(timer);$('game').style.display='none';$('menu').style.display='flex';};
$('pp').onclick=()=>{playing=!playing;$('pp').textContent=playing?'⏸':'▶';if(playing)tick();};
$('sl').oninput=e=>{fi=+e.target.value;draw();};
function tick(){clearTimeout(timer);if(!playing)return;if(fi<R.frames.length-1){fi++;draw();timer=setTimeout(tick,450);}else{playing=false;$('pp').textContent='▶';}}
function draw(){const f=R.frames[fi];$('sl').value=fi;const W=cv.clientWidth,H=cv.clientHeight,d=devicePixelRatio||1;cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0);
 const rot=H>W;const bw=rot?22:30,bh=rot?30:22;const sc=Math.min(W/bw,H/bh)*.96,ox=(W-bw*sc)/2,oy=(H-bh*sc)/2;
 const P=(x,y)=>rot?[ox+y*sc,oy+(30-x)*sc]:[ox+x*sc,oy+y*sc];
 cx.fillStyle='#1d3d28';cx.fillRect(ox,oy,bw*sc,bh*sc);cx.strokeStyle='#e9c46a';cx.strokeRect(ox,oy,bw*sc,bh*sc);
 for(const t of f.terrain){const [x1,y1]=P(t.x0,t.y0),[x2,y2]=P(t.x1,t.y1);cx.fillStyle=t.large?'#5b4a3a':'#6f6a45';cx.fillRect(Math.min(x1,x2),Math.min(y1,y2),Math.abs(x2-x1),Math.abs(y2-y1));}
 for(const o of f.obj){const [x,y]=P(o.x,o.y);cx.beginPath();cx.arc(x,y,2*sc,0,7);cx.fillStyle=o.ctrl===0?'#3b82f655':o.ctrl===1?'#ef444455':'#ffffff22';cx.fill();cx.strokeStyle='#fff8';cx.stroke();}
 for(const u of f.units){cx.fillStyle=u.o?'#ef4444':'#3b82f6';for(const m of u.m){const [x,y]=P(m[0],m[1]);cx.beginPath();cx.arc(x,y,m[2]*sc,0,7);cx.fill();cx.strokeStyle=u.gen?'#fde047':'#0008';cx.lineWidth=u.gen?2:1;cx.stroke();}}
 $('st').textContent=`R${f.round} T${f.turn} · ${f.label} · PV ${f.vp[0]}–${f.vp[1]}`;
 $('lg').textContent=R.log.slice(Math.max(0,f.log-14),f.log).join('\n');$('lg').scrollTop=1e5;}
addEventListener('resize',()=>R&&$('game').style.display!=='none'&&draw());
// PWA: actualización automática con aviso
if('serviceWorker' in navigator){const had=!!navigator.serviceWorker.controller;
 navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{const up=()=>reg.update().catch(()=>{});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')up();});addEventListener('pageshow',up);setInterval(up,30*60e3);});
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)$('updBar').style.display='flex';});
 $('updGo').onclick=()=>location.reload();$('updX').onclick=()=>$('updBar').style.display='none';}
fetch('sw.js',{cache:'no-store'}).then(r=>r.text()).then(t=>{const m=t.match(/V\s*=\s*'([^']+)'/);if(m)$('ver').textContent=m[1];}).catch(()=>{});
