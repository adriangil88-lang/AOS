// uso: node tools/train.js nivel [partidas]   — self-play REINFORCE; guarda ai_weights_<nivel>.json
const path=require('path');const E=path.join(__dirname,'..','engine');
const S=require(E+'/sim_test.js');const AI=require(E+'/ai.js');
const level=process.argv[2]||'easy';const N=+process.argv[3]||AI.LEVELS[level].games;
const brain=AI.loadBrain(level);brain.train=true;brain.T=1.0;let seed=1000+(brain.trained||0);
const files=S.files.filter(f=>/^\d\d_/.test(f)&&+f.slice(0,2)>=3);
let rs=mulberry(seed);function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
brain.rng=rs;let w0=0,t0=Date.now(),errs=0;
for(let i=0;i<N;i++){
 const fa=files[Math.floor(rs()*files.length)],fb=files[Math.floor(rs()*files.length)];
 const ags=[AI.makeAgent(brain,null,0),AI.makeAgent(brain,null,1)];
 try{const r=S.run(seed+i,fa,fb,false,{agents:ags,deploy:true});
  for(const p of [0,1]){const d=r.vp[p]-r.vp[1-p];const R=d>0?1:d<0?-1:0;brain.end(p,Math.max(-1,Math.min(1,R*0.8+0.2*Math.tanh(d/5))));}
  if(r.vp[0]>r.vp[1])w0++;
 }catch(e){errs++;brain.rec=[[],[]];if(errs<4)console.error('ERROR partida',fa,fb,e.message.split('\n')[0]);}
}
brain.trained=(brain.trained||0)+N;AI.saveBrain(level,brain);
console.log(level,'entrenadas',N,'victorias J1',w0,'errores',errs,'seg',((Date.now()-t0)/1000).toFixed(0));
