'use strict';
// ORÁCULO 36 — INTEGRIDAD DE LA PWA Y DE LO PUBLICADO (independiente de las reglas del juego).
// Lo que ve el usuario en el iPhone depende de que lo subido sea coherente. Comprueba, sin reutilizar código de la app:
//   W1 cada recurso local que carga index.html existe y está en la lista de caché del service worker; cada fichero de la lista existe;
//   W2 versión: si algún fichero de la lista cambió (confirmado o sin confirmar) después del último cambio de sw.js, falta subir la versión V (si no, el iPhone no se actualiza);
//   W3 paquetes al día: engine.js, data.js y view3d.bundle.js coinciden byte a byte con lo que produce `node ui/build.js` desde las fuentes (un paquete caducado publica un motor viejo);
//   W4 comportamiento del service worker ejecutado en un entorno simulado: instala todo en una caché con la versión, borra las cachés viejas (salvo aos-hq), toma el control, responde GET desde caché, ignora no-GET, guarda modelos;
//   W5 registro y aviso de versión nueva en app.js/index.html (updateViaCache none, reg.update en visibilitychange/pageshow/periodo, aviso solo si ya había controlador, botones Actualizar y ✕, safe-area);
//   W6 manifest válido (start_url, display, iconos existentes) y el índice de modelos (models/index.json) apunta a ficheros que existen.
//   node audit/gh_oracle36.js     node audit/gh_oracle36.js --selftest
const fs=require('fs'),path=require('path'),vm=require('vm'),cp=require('child_process');
const ROOT=path.join(__dirname,'..');
const V=[];const viol=(r,m)=>{if(V.length<100)V.push(`${r}: ${m}`);};
const LIMITS=[
 'No se ejecuta un navegador real ni un iPhone: el service worker se ejecuta en un entorno simulado de caches/fetch; el comportamiento real de iOS (cuándo comprueba actualizaciones, cierre de la app) no se mide.',
 'No se comprueba que GitHub Pages ya sirva la versión subida (la red de este entorno no llega a ese sitio): hay que mirar en el móvil que aparece «Hay una versión nueva».',
 'Los modelos 3D (23 MB) no se precargan en la instalación (solo se guardan al pedirlos): sin conexión solo se verían los que ya se hayan visto en esa partida. Es una decisión de tamaño, no un fallo; queda declarada.',
 'El icono del manifest es una imagen webp 640×360 no cuadrada: iOS usa su propio icono al añadir a pantalla de inicio; no se ha podido comprobar el aspecto del icono.',
 'Las texturas HQ (models/hq.json) se piden a raw.githubusercontent.com (red no accesible desde aquí): no se comprueba que existan; si faltan, la app se queda con la calidad normal.',
 'La comparación de paquetes (W3) supone que esbuild produce salida determinista con la misma versión; si se cambia de versión de esbuild habrá que subir los paquetes de nuevo.'];
const read=(d,f)=>fs.readFileSync(path.join(d,f),'utf8');
function swFiles(sw){const m=sw.match(/const FILES=\[([^\]]*)\]/);return m?m[1].split(',').map(s=>s.trim().replace(/^['"]|['"]$/g,'')).filter(Boolean):null;}
// W1
function w1(ui){const html=read(ui,'index.html'),sw=read(ui,'sw.js');const F=swFiles(sw);if(!F){viol('W1','no se encuentra la lista FILES del service worker');return;}
 const refs=[...html.matchAll(/(?:src|href)="([^"#?]+)"/g)].map(x=>x[1]).filter(x=>!/^(https?:|data:|\/\/)/.test(x));
 const norm=f=>f.replace(/^\.\//,'');const set=new Set(F.map(norm));
 for(const r of new Set(refs)){if(!fs.existsSync(path.join(ui,norm(r))))viol('W1',`index.html carga ${r} y no existe`);if(!set.has(norm(r)))viol('W1',`index.html carga ${r} y no está en la caché del service worker (sin conexión fallaría)`);}
 for(const f of F){if(f==='./'||f==='.')continue;if(!fs.existsSync(path.join(ui,norm(f))))viol('W1',`la lista de caché contiene ${f} y no existe: cache.addAll falla y NO se instala nada`);}
 if(!/^const V='aos-v\d+'/.test(sw))viol('W1','la versión V del service worker no tiene el formato aos-vNNN');}
// W2 (info: {sw:rango, files:{f:rango}, dirty:Set de ficheros sin confirmar})
function w2(info){for(const [f,r] of Object.entries(info.files)){if(r>info.sw)viol('W2',`${f} cambió después del último cambio de sw.js (la versión V no se subió: el iPhone no recibiría la actualización)`);}
 if(info.dirty.size&&!info.dirty.has('sw.js')){const o=[...info.dirty].filter(f=>info.files[f]!==undefined);if(o.length)viol('W2',`hay cambios sin confirmar en ${o.join(', ')} y sw.js no se ha tocado`);}}
function gitInfo(){const sh=c=>cp.execSync(c,{cwd:ROOT,encoding:'utf8'}).trim();const sw=read(path.join(ROOT,'ui'),'sw.js');const F=swFiles(sw).filter(f=>f!=='./').map(f=>f.replace(/^\.\//,''));
 const order=sh('git rev-list --reverse HEAD').split('\n');const rank=h=>order.indexOf(h);const last=f=>{const h=sh(`git log -1 --format=%H -- ui/${f}`);return h?rank(h):-1;};
 const files={};for(const f of F)files[f]=last(f);const dirty=new Set(sh('git status --porcelain -- ui').split('\n').filter(Boolean).map(l=>l.slice(3).replace(/^ui\//,'')));
 return {sw:last('sw.js'),files,dirty};}
// W3
function w3(ui){const tmp=fs.mkdtempSync('/tmp/o36_');const tu=path.join(tmp,'ui');fs.mkdirSync(tu);
 for(const f of ['build.js','entry.js'])fs.copyFileSync(path.join(ROOT,'ui',f),path.join(tu,f));fs.cpSync(path.join(ROOT,'ui','shims'),path.join(tu,'shims'),{recursive:true});
 for(const f of ['view3d.js'])fs.copyFileSync(path.join(ROOT,'ui',f),path.join(tu,f));
 for(const f of fs.readdirSync(ROOT)){if(f==='ui'||f==='audit')continue;try{fs.symlinkSync(path.join(ROOT,f),path.join(tmp,f));}catch(e){}}
 try{cp.execSync('node ui/build.js',{cwd:tmp,stdio:'pipe'});}catch(e){viol('W3','no se puede reconstruir el paquete: '+String(e.stderr||e).slice(0,200));return;}
 for(const f of ['engine.js','data.js','view3d.bundle.js']){const a=fs.readFileSync(path.join(tu,f)),b=fs.readFileSync(path.join(ui,f));if(!a.equals(b))viol('W3',`${f} publicado NO coincide con lo que produce build.js desde las fuentes (paquete caducado)`);}
 fs.rmSync(tmp,{recursive:true,force:true});}
// W4: ejecutar sw.js en un entorno simulado
async function w4(ui){const src=read(ui,'sw.js');const F=swFiles(src);const Vn=(src.match(/const V='([^']+)'/)||[])[1];
 const stores=new Map();const lst={};const log={added:null,deleted:[],claimed:false,skipped:false,put:[]};
 const mkCache=name=>({addAll:async fs_=>{if(name===Vn)log.added=fs_.slice();stores.get(name).files=fs_.slice();},match:async r=>{const u=typeof r==='string'?r:r.url;return stores.get(name).m.get(u);},put:async(r,x)=>{log.put.push([name,r.url]);stores.get(name).m.set(r.url,x);}});
 for(const n of ['aos-v1','aos-hq',Vn,'otra-cosa']){stores.set(n,{m:new Map(),files:[]});}
 const caches={open:async n=>{if(!stores.has(n))stores.set(n,{m:new Map(),files:[]});return mkCache(n);},keys:async()=>[...stores.keys()],delete:async k=>{log.deleted.push(k);stores.delete(k);return true;},match:async(r,o)=>{const u0=typeof r==='string'?r:r.url;const cl=x=>o&&o.ignoreSearch?x.split('?')[0]:x;for(const [n,s] of stores){for(const [k,v] of s.m)if(cl(k)===cl(u0))return v;}return undefined;}};
 const handlers={};const self_={addEventListener:(t,f)=>{handlers[t]=f;},skipWaiting:()=>{log.skipped=true;},clients:{claim:async()=>{log.claimed=true;}}};
 const ctx={self:self_,caches,fetch:async u=>({ok:true,url:u.url,clone(){return this;}}),Promise,console};vm.createContext(ctx);
 try{vm.runInContext(src,ctx);}catch(e){viol('W4','sw.js no se puede ejecutar: '+e.message);return;}
 for(const t of ['install','activate','fetch'])if(!handlers[t]){viol('W4',`sw.js no registra el evento ${t}`);return;}
 let wait=null;const ev=o=>Object.assign({waitUntil:p=>{wait=p;}},o);
 handlers.install(ev({}));await wait;
 if(!log.skipped)viol('W4','install no llama a skipWaiting: la versión nueva esperaría a que se cierren todas las pestañas');
 if(!log.added||JSON.stringify(log.added)!==JSON.stringify(F))viol('W4','install no guarda en la caché de la versión exactamente la lista FILES');
 wait=null;handlers.activate(ev({}));await wait;
 if(!log.claimed)viol('W4','activate no llama a clients.claim: la página abierta no pasaría a la versión nueva');
 if(!log.deleted.includes('aos-v1')||!log.deleted.includes('otra-cosa'))viol('W4','activate no borra las cachés de versiones anteriores');
 if(log.deleted.includes('aos-hq')||log.deleted.includes(Vn))viol('W4','activate borra la caché de la versión actual o la de imágenes HD (aos-hq)');
 // fetch
 stores.get(Vn).m.set('https://x/app.js',{ok:true,tag:'cache'});let resp=null;handlers.fetch({request:{method:'GET',url:'https://x/app.js?v=3'},respondWith:p=>{resp=p;}});
 const r1=resp?await resp:null;if(!r1||r1.tag!=='cache')viol('W4','una petición GET con parámetros no se responde desde la caché (ignoreSearch)');
 resp=null;handlers.fetch({request:{method:'POST',url:'https://x/app.js'},respondWith:p=>{resp=p;}});if(resp)viol('W4','el service worker intercepta peticiones que no son GET');
 log.put.length=0;resp=null;handlers.fetch({request:{method:'GET',url:'https://x/models/03_a.bin'},respondWith:p=>{resp=p;}});if(resp)await resp;await new Promise(r=>setTimeout(r,20));
 if(!log.put.some(([n,u])=>n===Vn&&/models/.test(u)))viol('W4','un modelo pedido a la red no se guarda en la caché de la versión');}
// W5
function w5(ui){const app=read(ui,'app.js'),html=read(ui,'index.html');const need=[
 [/register\('sw\.js',\{updateViaCache:'none'\}\)/,'el registro no usa updateViaCache:\'none\' (el iPhone podría seguir viendo un sw.js viejo)'],
 [/visibilitychange/,'no se busca versión nueva al volver a la app (visibilitychange)'],[/pageshow/,'no se busca versión nueva en pageshow'],[/setInterval\(up,\s*30\*60e3\)/,'no hay comprobación periódica (30 min)'],
 [/const had=!!navigator\.serviceWorker\.controller/,'no se guarda si ya había controlador al arrancar'],[/controllerchange',\(\)=>\{if\(had\)/,'el aviso no está condicionado a que ya hubiera controlador (saldría en la primera instalación)'],
 [/updGo'\)\.onclick=\(\)=>location\.reload\(\)/,'el botón Actualizar no recarga la página'],[/updX'\)\.onclick/,'falta la ✕ para posponer']];
 for(const [re,m] of need)if(!re.test(app))viol('W5',m);
 if(!/id="updBar"/.test(html)||!/Hay una versión nueva/.test(html))viol('W5','falta la barra «Hay una versión nueva» en index.html');
 if(!/id="updGo"/.test(html)||!/id="updX"/.test(html))viol('W5','faltan los botones de la barra de actualización');
 if(!/#updBar\{[^}]*safe-area-inset-bottom/.test(html))viol('W5','la barra de actualización no respeta safe-area-inset-bottom');
 if(!/<meta name="theme-color"/.test(html))viol('W5','falta meta theme-color');
 if(/location\.reload\(\)/.test(app.replace(/updGo'\)\.onclick=\(\)=>location\.reload\(\)/,''))&&/controllerchange[^;]*location\.reload/.test(app))viol('W5','se recarga sola al cambiar el controlador (no debe recargar a mitad de partida)');}
// W6
function w6(ui){let mf;try{mf=JSON.parse(read(ui,'manifest.json'));}catch(e){viol('W6','manifest.json no es JSON válido');return;}
 if(!mf.name||!mf.short_name)viol('W6','manifest sin name/short_name');if(mf.start_url!=='.'&&!fs.existsSync(path.join(ui,mf.start_url||'')))viol('W6','start_url no válido');
 if(!['standalone','fullscreen','minimal-ui'].includes(mf.display))viol('W6','display del manifest no permite abrir como app');
 for(const i of mf.icons||[])if(!fs.existsSync(path.join(ui,i.src)))viol('W6',`icono ${i.src} no existe`);if(!(mf.icons||[]).length)viol('W6','manifest sin iconos');
 for(const n of ['index.json']){const p=path.join(ui,'models',n);if(!fs.existsSync(p)){viol('W6',`falta models/${n}`);continue;}let j;try{j=JSON.parse(fs.readFileSync(p,'utf8'));}catch(e){viol('W6',`models/${n} no es JSON`);continue;}
  const vals=[];const walk=x=>{if(typeof x==='string'){if(/\.(bin|png|webp|jpg|jpeg)$/i.test(x))vals.push(x);}else if(x&&typeof x==='object')for(const k of Object.keys(x))walk(x[k]);};walk(j);
  let n0=0;for(const v of new Set(vals)){if(/^https?:/.test(v))continue;n0++;if(!fs.existsSync(path.join(ui,'models',v)))viol('W6',`models/${n} apunta a ${v} y no existe`);}
  if(n==='index.json'&&n0===0)viol('W6','models/index.json no apunta a ningún fichero (¿formato cambiado?)');}}
async function todo(ui,git,rebuild){w1(ui);if(git)w2(git);if(rebuild)w3(ui);await w4(ui);w5(ui);w6(ui);}
// Autoprueba: mutantes sobre copias de ui
async function selftest(){const out=[];const tmp=fs.mkdtempSync('/tmp/o36s_');const mk=()=>{const d=fs.mkdtempSync(tmp+'/u');for(const f of fs.readdirSync(path.join(ROOT,'ui'))){if(f==='models'){fs.mkdirSync(path.join(d,'models'));for(const g of ['index.json'])if(fs.existsSync(path.join(ROOT,'ui/models',g)))fs.copyFileSync(path.join(ROOT,'ui/models',g),path.join(d,'models',g));continue;}fs.cpSync(path.join(ROOT,'ui',f),path.join(d,f),{recursive:true});}return d;};
 const edit=(d,f,fn)=>fs.writeFileSync(path.join(d,f),fn(read(d,f)));
 const caso=async(nom,reg,mut,gi)=>{V.length=0;const d=mk();if(mut)mut(d);await todo(d,gi||null,false);out.push([nom,reg.test(V.join('|'))]);};
 const g0={sw:5,files:{'app.js':4,'engine.js':5},dirty:new Set()};
 // modelos: el modelo index apunta a ficheros que no están en la copia → solo contamos W6 de modelos aparte
 V.length=0;const d0=mk();w1(d0);w5(d0);const man=JSON.parse(read(d0,'manifest.json'));out.push(['sano: W1/W5 sin violaciones',V.length===0]);
 await caso('falta fichero en caché detectado',/W1.*index\.html carga app\.js y no está/,d=>edit(d,'sw.js',s=>s.replace("'app.js',","")));
 await caso('fichero de caché inexistente detectado',/W1.*no existe: cache\.addAll/,d=>edit(d,'sw.js',s=>s.replace("'data.js'","'data_x.js'")));
 await caso('versión sin formato detectada',/W1.*formato/,d=>edit(d,'sw.js',s=>s.replace(/const V='[^']+'/,"const V='v158'")));
 V.length=0;w2({sw:5,files:{'app.js':4,'engine.js':6},dirty:new Set()});out.push(['versión sin subir detectada (W2)',/W2.*engine\.js/.test(V.join('|'))]);
 V.length=0;w2({sw:5,files:{'app.js':4},dirty:new Set(['app.js'])});out.push(['cambio sin confirmar sin subir V detectado (W2)',/W2.*sin confirmar/.test(V.join('|'))]);
 V.length=0;w2({sw:5,files:{'app.js':4},dirty:new Set(['app.js','sw.js'])});out.push(['W2 sano: sw.js tocado con el resto',V.length===0]);
 await caso('sin skipWaiting detectado',/W4.*skipWaiting/,d=>edit(d,'sw.js',s=>s.replace('self.skipWaiting();','')));
 await caso('sin clients.claim detectado',/W4.*clients\.claim/,d=>edit(d,'sw.js',s=>s.replace('.then(()=>self.clients.claim())','')));
 await caso('no borra cachés viejas detectado',/W4.*no borra/,d=>edit(d,'sw.js',s=>s.replace('ks.filter(k=>k!==V&&k!==\'aos-hq\').map(k=>caches.delete(k))','[]')));
 await caso('borra la caché HD detectado',/W4.*borra la caché de la versión actual/,d=>edit(d,'sw.js',s=>s.replace("k!==V&&k!=='aos-hq'","k!==V")));
 await caso('ignoreSearch ausente detectado',/W4.*parámetros/,d=>edit(d,'sw.js',s=>s.replace(',{ignoreSearch:true}','')));
 await caso('intercepta POST detectado',/W4.*no son GET/,d=>edit(d,'sw.js',s=>s.replace("if(e.request.method!=='GET')return;","")));
 await caso('sin updateViaCache detectado',/W5.*updateViaCache/,d=>edit(d,'app.js',s=>s.replace(",{updateViaCache:'none'}","")));
 await caso('aviso sin condición had detectado',/W5.*condicionado/,d=>edit(d,'app.js',s=>s.replace('if(had)','if(1)')));
 await caso('sin safe-area detectado',/W5.*safe-area/,d=>edit(d,'index.html',s=>s.replace('env(safe-area-inset-bottom)','0px')));
 // W3: paquete caducado
 {V.length=0;const d=mk();edit(d,'engine.js',s=>s+'\n//x');w3(d);out.push(['paquete caducado detectado (W3)',/W3.*engine\.js/.test(V.join('|'))]);}
 V.length=0;fs.rmSync(tmp,{recursive:true,force:true});
 let ok=true;for(const [n,d] of out){console.log((d?'✔ ':'✘ ')+n);if(!d)ok=false;}console.log(ok?'Autoprueba OK':'Autoprueba FALLA');process.exit(ok?0:1);}
(async()=>{if(process.argv.includes('--selftest'))return selftest();
 const ui=path.join(ROOT,'ui');let g=null;try{g=gitInfo();}catch(e){console.log('(aviso) sin git: se omite W2');}
 await todo(ui,g,true);
 console.log('Oráculo 36: integridad de la PWA (W1 caché/recursos, W2 versión, W3 paquetes al día, W4 service worker simulado, W5 aviso de versión, W6 manifest y modelos)');
 console.log('Límites:');LIMITS.forEach((l,i)=>console.log(` ${i+1}. ${l}`));
 if(V.length){console.log(`VIOLACIONES (${V.length}):`);V.forEach(v=>console.log('  '+v));process.exit(1);}console.log('Sin violaciones.');})();
