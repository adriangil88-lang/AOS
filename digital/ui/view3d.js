import * as THREE from 'three';
import {OBJLoader} from 'three/examples/jsm/loaders/OBJLoader.js';
const MODELS={};let IDX=null;const loading={};
async function idx(){if(IDX)return IDX;try{IDX=await (await fetch('models/index.json')).json();}catch(e){IDX={};}return IDX;}
async function geo(file){if(MODELS[file])return MODELS[file];if(loading[file])return loading[file];
 return loading[file]=fetch('models/'+file).then(r=>r.arrayBuffer()).then(b=>{const dv=new DataView(b);const nv=dv.getUint32(0,true),nf=dv.getUint32(4,true),isz=dv.getUint32(8,true);let o=12;
  const pos=new Float32Array(b.slice(o,o+nv*12));o+=nv*12;const c8=new Uint8Array(b.slice(o,o+nv*3));o+=nv*3;const col=new Float32Array(nv*3);for(let i=0;i<nv*3;i++)col[i]=Math.pow(c8[i]/255,1.6);const ix=isz===2?new Uint16Array(b.slice(o,o+nf*6)):new Uint32Array(b.slice(o,o+nf*12));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setIndex(new THREE.BufferAttribute(ix,1));g.computeVertexNormals();return MODELS[file]=g;});}

// ===== Modelos originales del mod (malla completa + texturas originales) desde la rama `modelos` del repositorio =====
const RAW=globalThis.AOS_RAW||'https://raw.githubusercontent.com/adriangil88-lang/aos/modelos/modelos/';
let HQIDX=null;const HQ={},hqLoading={},hqUsed={};let hqQ=[],hqRun=0,hqDone=0,hqTot=0;
async function hqidx(){if(HQIDX)return HQIDX;try{HQIDX=await (await fetch('models/hq.json')).json();}catch(e){HQIDX={};}return HQIDX;}
const enc=p=>p.split('/').map(encodeURIComponent).join('/');
function texMax(){try{const v=+localStorage.getItem('aos.tex');return v>=512?v:2048;}catch(e){return 2048;}}
function loadTex(url,srgb){return fetch(url,{mode:'cors'}).then(r=>{if(!r.ok)throw new Error('tex');return r.blob();}).then(b=>new Promise((ok,ko)=>{const u=URL.createObjectURL(b),im=new Image();im.onload=()=>{URL.revokeObjectURL(u);
  const mx=texMax();let src=im,cut=false;const k=Math.min(1,mx/Math.max(im.naturalWidth,im.naturalHeight));
  if(k<1){const cv=document.createElement('canvas');cv.width=Math.round(im.naturalWidth*k);cv.height=Math.round(im.naturalHeight*k);const c2=cv.getContext('2d',{});c2.imageSmoothingQuality='high';c2.drawImage(im,0,0,cv.width,cv.height);src=cv;
  }
  const t=new THREE.Texture(src);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,R?R.capabilities.getMaxAnisotropy():4);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.needsUpdate=true;t.userData.cut=cut;ok(t);};im.onerror=ko;im.src=u;}));}
async function hqBuild(e){const base=RAW+enc(e.d)+'/';const grp=new THREE.Group();const ldr=new OBJLoader();
 const one=async(p)=>{const txt=await fetch(base+enc(p[0]),{mode:'cors'}).then(r=>{if(!r.ok)throw new Error('obj');return r.text();});const o=ldr.parse(txt);
  let map=null,nrm=null;if(p[1])map=await loadTex(base+enc(p[1]),true).catch(()=>null);if(p[2])nrm=await loadTex(base+enc(p[2]),false).catch(()=>null);
  const m=new THREE.MeshLambertMaterial(map?{map}:{color:p[6]?0x5a4a33:0xcccccc});if(map&&map.userData.cut){m.alphaTest=0.5;m.transparent=false;}if(nrm)m.normalMap=nrm;
  const pg=new THREE.Group();o.traverse(ch=>{if(ch.isMesh){if(!ch.geometry.attributes.normal)ch.geometry.computeVertexNormals();ch.material=m;}else if(ch.isLine||ch.isPoints)ch.visible=false;});pg.add(o);
  pg.position.set(...p[3]);pg.rotation.set(p[4][0]*Math.PI/180,p[4][1]*Math.PI/180,p[4][2]*Math.PI/180,'YXZ');pg.scale.set(...p[5]);return pg;};
 for(const p of e.p){grp.add(await one(p));}
 if(e.b){try{const txt=await fetch(base+e.b,{mode:'cors'}).then(r=>r.text());const o=ldr.parse(txt);const bm=new THREE.MeshLambertMaterial({color:0x464646});o.traverse(ch=>{if(ch.isMesh){if(!ch.geometry.attributes.normal)ch.geometry.computeVertexNormals();ch.material=bm;}else if(ch.isLine||ch.isPoints)ch.visible=false;});grp.add(o);}catch(er){}}
 return grp;}
function hqDispose(g){g.traverse(o=>{if(o.isMesh){o.geometry.dispose();const m=o.material;if(m){if(m.map)m.map.dispose();if(m.normalMap)m.normalMap.dispose();m.dispose();}}});}
function hqTrim(keep){const ks=Object.keys(HQ);if(ks.length<=14)return;for(const k of ks.sort((a,b)=>(hqUsed[a]||0)-(hqUsed[b]||0))){if(Object.keys(HQ).length<=14)break;if(keep.has(k))continue;hqDispose(HQ[k]);delete HQ[k];}}
function hqPump(){while(hqRun<2&&hqQ.length){const j=hqQ.shift();hqRun++;j().finally(()=>{hqRun--;hqDone++;hqPump();});}}
function hqAsk(key,e,done){if(HQ[key]){done(HQ[key]);return;}
 if(!hqLoading[key]){hqTot++;hqLoading[key]=new Promise(res=>{hqQ.push(()=>hqBuild(e).then(g=>{HQ[key]=g;res(g);}).catch(()=>res(null)).finally(()=>{delete hqLoading[key];}));});hqPump();}
 hqLoading[key].then(g=>{if(g)done(g);});}
let edgeM,BW=30,BH=22,R,S,C,root,ground,zone,cvs,tapCb=null,ready=false,cur=null,ctx3=null,hl=null,az=0.9,el=0.9,dist=(innerWidth<innerHeight?54:38),tgt=new THREE.Vector3(15,0,11);
const mat=new THREE.MeshLambertMaterial({vertexColors:true});
const teamMat=[new THREE.MeshBasicMaterial({color:0x3b82f6}),new THREE.MeshBasicMaterial({color:0xef4444})];
function init(canvas){cvs=canvas;R=new THREE.WebGLRenderer({canvas,antialias:true});R.setPixelRatio(Math.min(devicePixelRatio||1,2));S=new THREE.Scene();S.background=new THREE.Color(0x15281d);
 C=new THREE.PerspectiveCamera(45,1,0.5,300);S.add(new THREE.HemisphereLight(0xfff1d6,0x2a1722,1.05));const dl=new THREE.DirectionalLight(0xffc27a,1.1);dl.position.set(-20,40,10);S.add(dl);
 ground=new THREE.Mesh(new THREE.PlaneGeometry(30,22),new THREE.MeshLambertMaterial({color:0x1f4a2e}));ground.rotation.x=-Math.PI/2;ground.position.set(15,0,11);S.add(ground);
 const edge=edgeM=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(30,22)),new THREE.LineBasicMaterial({color:0xe9c46a}));edge.rotation.x=-Math.PI/2;edge.position.set(15,0.02,11);S.add(edge);
 root=new THREE.Group();S.add(root);zone=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0xf0a24b,transparent:true,opacity:.18}));zone.rotation.x=-Math.PI/2;zone.visible=false;S.add(zone);
 let ptrs=new Map(),moved=0,last=0;
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;});
 canvas.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;
  if(ptrs.size===1){az-=dx*0.006;el=Math.max(0.25,Math.min(1.45,el+dy*0.005));}
  else if(ptrs.size===2){const o=[...ptrs.entries()].find(([k])=>k!==e.pointerId)[1];const d0=Math.hypot(p.x-o.x,p.y-o.y),d1=Math.hypot(e.clientX-o.x,e.clientY-o.y);dist=Math.max(10,Math.min(70,dist*d0/Math.max(1,d1)));}
  moved+=Math.abs(dx)+Math.abs(dy);p.x=e.clientX;p.y=e.clientY;});
 const up=e=>{const had=ptrs.has(e.pointerId);const single=ptrs.size===1;ptrs.delete(e.pointerId);if(had&&single&&moved<8&&tapCb){const pt=pick(e);if(pt)tapCb(pt);}};
 canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',e=>ptrs.delete(e.pointerId));
 canvas.addEventListener('wheel',e=>{dist=Math.max(10,Math.min(70,dist*(1+e.deltaY*0.001)));e.preventDefault();},{passive:false});
 ready=true;loop();}
const ray=new THREE.Raycaster(),v2=new THREE.Vector2();
function pick(e){const r=cvs.getBoundingClientRect();v2.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(v2,C);const hit=ray.intersectObject(ground)[0];return hit?{x:hit.point.x,y:hit.point.z}:null;}
let on=false;function loop(){requestAnimationFrame(loop);if(!on)return;resize();C.position.set(tgt.x+dist*Math.cos(el)*Math.sin(az),dist*Math.sin(el),tgt.z+dist*Math.cos(el)*Math.cos(az));C.lookAt(tgt);R.render(S,C);}
function resize(){const w=cvs.clientWidth,h=cvs.clientHeight;if(cvs.width!==Math.floor(w*R.getPixelRatio())||cvs.height!==Math.floor(h*R.getPixelRatio())){R.setSize(w,h,false);C.aspect=w/h;C.updateProjectionMatrix();}}
async function setFrame(f,o,nn){cur=f;ctx3=nn;hl=o&&o.hl;const token=f;if(!ready)return;const ix=await idx();if(cur!==token)return;
 {const w=(f.map&&f.map.W)||30,h=(f.map&&f.map.H)||22;if(w!==BW||h!==BH){BW=w;BH=h;ground.scale.set(w/30,h/22,1);ground.position.set(w/2,0,h/2);edgeM.scale.set(w/30,h/22,1);edgeM.position.set(w/2,0.02,h/2);tgt.set(w/2,0,h/2);dist=(innerWidth<innerHeight?54:38)*w/30;}}
 while(root.children.length)root.remove(root.children[0]);
 for(const t of f.terrain){const w=t.x1-t.x0,d=t.y1-t.y0;const m=new THREE.Mesh(new THREE.BoxGeometry(w,t.large?2.6:1,d),new THREE.MeshLambertMaterial({color:t.large?0x6b5a47:0x7d7750}));m.position.set(t.x0+w/2,(t.large?2.6:1)/2,t.y0+d/2);root.add(m);}
 for(const t of (f.extra||[])){const w=t.x1-t.x0,d=t.y1-t.y0,hh=t.kind==='icon'?4.9:t.kind==='crypt'?1.2:t.name==='Battered Barricade'?1.7:0.5;const m=new THREE.Mesh(new THREE.BoxGeometry(w,hh,d),new THREE.MeshLambertMaterial({color:t.kind==='crypt'?0x6a3c5a:t.kind==='icon'?0x4a6a8a:0xc8a24a}));m.position.set(t.x0+w/2,hh/2,t.y0+d/2);root.add(m);}
 {const rd=f.map&&f.map.roads;if(rd){const HP=[p=>p[0],p=>BW-p[0],p=>p[1],p=>BH-p[1]];
  const clip=poly=>{let out=poly;for(const d of HP){const inp=out;out=[];for(let i=0;i<inp.length;i++){const P=inp[i],Q=inp[(i+1)%inp.length],dp=d(P),dq=d(Q);if(dp>=0)out.push(P);if((dp>=0)!==(dq>=0)){const t=dp/(dp-dq);out.push([P[0]+t*(Q[0]-P[0]),P[1]+t*(Q[1]-P[1])]);}}if(!out.length)break;}return out;};
  const band=ang=>{const dx=Math.cos(ang),dy=Math.sin(ang),nx=-dy,ny=dx,hw=rd.width/2,Lg=60;return [[rd.cx-dx*Lg-nx*hw,rd.cy-dy*Lg-ny*hw],[rd.cx+dx*Lg-nx*hw,rd.cy+dy*Lg-ny*hw],[rd.cx+dx*Lg+nx*hw,rd.cy+dy*Lg+ny*hw],[rd.cx-dx*Lg+nx*hw,rd.cy-dy*Lg+ny*hw]];};
  for(const ang of [rd.ang,rd.ang+Math.PI/2]){const poly=clip(band(ang));if(poly.length<3)continue;const pos=[];for(let k=1;k<poly.length-1;k++)for(const q of [poly[0],poly[k],poly[k+1]])pos.push(q[0],0.015,q[1]);const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));root.add(new THREE.Mesh(gg,new THREE.MeshBasicMaterial({color:0x6e665e,side:THREE.DoubleSide})));}}}
 for(const ob of f.obj){if(ob.junction){const jm=new THREE.Mesh(new THREE.CylinderGeometry(ob.r,ob.r,0.03,48),new THREE.MeshBasicMaterial({color:0x857b70}));jm.position.set(ob.x,0.02,ob.y);root.add(jm);}const m=new THREE.Mesh(ob.w?new THREE.BoxGeometry(ob.w,0.06,ob.h):new THREE.CylinderGeometry(ob.r||2,ob.r||2,0.06,40),new THREE.MeshBasicMaterial({color:ob.ctrl===0?0x3b82f6:ob.ctrl===1?0xef4444:0xffffff,transparent:true,opacity:.35}));m.position.set(ob.x,0.04,ob.y);if(ob.w)m.rotation.y=-(ob.rot||0);root.add(m);}
 zone.visible=false;{const mp=f.map&&f.map.poly||[[[0,0],[BW,0],[BW,BH/2],[0,BH/2]],[[0,BH/2],[BW,BH/2],[BW,BH],[0,BH]]];
  const pm=(poly,col,op,y)=>{const pos=[];for(let k=1;k<poly.length-1;k++)for(const q of [poly[0],poly[k],poly[k+1]])pos.push(q[0],y,q[1]);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,side:THREE.DoubleSide,depthWrite:false}));root.add(m);};
  pm(mp[0],0x3b82f6,.10,0.03);pm(mp[1],0xef4444,.10,0.03);if(o&&o.zone)pm(mp[o.seat||0],0xf0a24b,.22,0.05);}
 const hix=await hqidx();const hqWant={};if(cur!==token)return;
 for(const u of f.units){const file=ix[nn[u.o]]&&ix[nn[u.o]][u.name];const hent=hix[nn[u.o]]&&hix[nn[u.o]][u.name];const hk=hent?nn[u.o]+':'+u.name:null;const g=file?await geo(file).catch(()=>null):null;if(cur!==token)return;
  const near=f.units.filter(e=>e.o!==u.o).map(e=>e.m[0]).sort((a,b)=>Math.hypot(a[0]-u.m[0][0],a[1]-u.m[0][1])-Math.hypot(b[0]-u.m[0][0],b[1]-u.m[0][1]))[0];
  const yaw=near?Math.atan2(near[0]-u.m[0][0],near[1]-u.m[0][1]):0;const isHl=hl&&(hl.includes?hl.includes(u.id):hl===u.id);
  for(const m of u.m){const grp=new THREE.Group();grp.position.set(m[0],0,m[1]);grp.rotation.y=m[4]!==undefined&&m[4]!==null?m[4]:yaw;
   if(g){const me=new THREE.Mesh(g,mat);grp.add(me);grp.userData.me=me;if(hk){const h=HQ[hk];if(h){hqUsed[hk]=Date.now();grp.remove(me);grp.add(h.clone());grp.userData.me=null;}else(hqWant[hk]=hqWant[hk]||[]).push(grp);}}else{const cy=new THREE.Mesh(new THREE.CylinderGeometry(m[2]*.8,m[2]*.8,1.2,12),new THREE.MeshLambertMaterial({color:u.o?0xb33b3b:0x3b6bd0}));cy.position.y=.6;grp.add(cy);}
   const ring=new THREE.Mesh(new THREE.RingGeometry(m[5]?.95:m[2]*.95,m[5]?1.12:m[2]*1.12,m[5]?48:24),isHl?new THREE.MeshBasicMaterial({color:0xffffff}):m[3]?new THREE.MeshBasicMaterial({color:0xe9c46a}):teamMat[u.o]);ring.rotation.x=-Math.PI/2;ring.position.y=0.05;if(m[5])ring.scale.set(m[5],m[6],1);grp.add(ring);root.add(grp);}}
 hqFlush(hqWant,hix,token);}
function hqFlush(want,hix,token){const keys=Object.keys(want);const keep=new Set(keys);keys.forEach(k=>{hqUsed[k]=Date.now();});
 for(const k of keys){const [nn,...r]=k.split(':');const e=hix[nn][r.join(':')];hqAsk(k,e,g=>{if(cur!==token)return;for(const grp of want[k]){if(!grp.parent||!grp.userData.me)continue;grp.remove(grp.userData.me);grp.userData.me=null;grp.add(g.clone());}});}
 hqTrim(keep);}
let CR,CS,CC,CG,cvis=true,coverOn=false;
async function initCover(canvas){try{CR=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});}catch(e){return false;}CR.setPixelRatio(Math.min(devicePixelRatio||1,2));CS=new THREE.Scene();CC=new THREE.PerspectiveCamera(34,1,0.1,100);
 CS.add(new THREE.HemisphereLight(0xfff1d6,0x4a2a3a,1.2));const dl=new THREE.DirectionalLight(0xffb866,1.4);dl.position.set(-4,6,5);CS.add(dl);const bl=new THREE.DirectionalLight(0x6a9bff,.6);bl.position.set(5,3,-5);CS.add(bl);
 CG=new THREE.Group();CS.add(CG);const ix=await idx();const files=[];for(const nn of Object.keys(ix)){const u=Object.values(ix[nn]);if(u.length)files.push(u[Math.floor(u.length*0.37)]);}
 const pick=[];const seedF=files.slice().sort(()=>0.5-Math.random());for(const f of seedF){if(pick.length>=9)break;pick.push(f);}
 let k=0;const want=5;for(const f of pick){if(k>=want)break;const g=await geo(f).catch(()=>null);if(!g)continue;g.computeBoundingBox();const bb=g.boundingBox;if(Math.max(bb.max.x-bb.min.x,bb.max.z-bb.min.z)>3.2)continue;const m=new THREE.Mesh(g,mat);const a=k/want*Math.PI*2;m.position.set(Math.cos(a)*1.9,0,Math.sin(a)*1.9);m.rotation.y=-a+Math.PI/2;m.scale.setScalar(Math.max(0.9,Math.min(2.2,2.4/Math.max(bb.max.y,0.8))));CG.add(m);k++;}
 const plat=new THREE.Mesh(new THREE.CylinderGeometry(3.2,3.4,0.25,48),new THREE.MeshLambertMaterial({color:0x3a2230}));plat.position.y=-0.15;CS.add(plat);const rim=new THREE.Mesh(new THREE.TorusGeometry(3.3,0.06,8,64),new THREE.MeshBasicMaterial({color:0xe9c46a}));rim.rotation.x=Math.PI/2;rim.position.y=0;CS.add(rim);
 coverOn=true;(function lp(){requestAnimationFrame(lp);if(!cvis)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;if(canvas.width!==Math.floor(w*CR.getPixelRatio())){CR.setSize(w,h,false);CC.aspect=w/h;CC.updateProjectionMatrix();}
  CG.rotation.y+=0.004;const d=w/h<1.2?13:10.5;CC.position.set(0,d*0.45,d);CC.lookAt(0,0.5,0);CR.render(CS,CC);})();return true;}
export const View3D={init,setFrame,coverInit:initCover,coverVisible(v){cvis=v;},get coverOn(){return coverOn;},show(v){on=v;cvs.style.display=v?'block':'none';},tap(cb){tapCb=cb;},get ready(){return ready;},look(o){if(o.dist)dist=o.dist;if(o.az!=null)az=o.az;if(o.el!=null)el=o.el;if(o.x!=null)tgt.set(o.x,0,o.z);},hqProgress(){return {done:hqDone,total:hqTot};}};
globalThis.View3D=View3D;
