// uso: node tools/train.js nivel [partidas]   — self-play REINFORCE; guarda ai_weights_<nivel>.json
const path=require('path');const E=path.join(__dirname,'..','engine');
const S=require(E+'/sim_test.js');const AI=require(E+'/ai.js');
const level=process.argv[2]||'easy';const N=+process.argv[3]||AI.LEVELS[level].games;
const brain=AI.loadBrain(level,!!process.env.GH);brain.train=true;brain.T=1.0;let seed=1000+(brain.trained||0);
const files=S.files.filter(f=>/^\d\d_/.test(f)&&+f.slice(0,2)>=3);
let rs=mulberry(seed);function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
brain.rng=rs;let w0=0,t0=Date.now(),errs=0;
for(let i=0;i<N;i++){
 const fa=files[Math.floor(rs()*files.length)],fb=process.env.MIRROR==='0'?files[Math.floor(rs()*files.length)]:fa;
 const vsH=rs()<(+process.env.VSHEUR||0.5),hs=rs()<0.5?0:1;const ags=[AI.makeAgent(brain,null,0),AI.makeAgent(brain,null,1)];if(vsH)ags[hs]=S.heur;
 try{const r=S.run(seed+i,fa,fb,false,{agents:ags,deploy:true,onGame:(g)=>{brain.cg=g;if(process.env.GH){g.cfg.gh=process.env.GH==='rand'?1+Math.floor(rs()*12):+process.env.GH;g.cfg.W=60;g.cfg.H=44;}}});
  for(const p of [0,1]){if(vsH&&p===hs){brain.rec[p]=[];continue;}const d=r.vp[p]-r.vp[1-p];const R=d>0?1:d<0?-1:0;brain.end(p,R,d);}
  if(r.vp[0]>r.vp[1])w0++;
 }catch(e){errs++;brain.rec=[[],[]];if(errs<4)console.error('ERROR partida',fa,fb,e.message.split('\n')[0]);}
}
brain.trained=(brain.trained||0)+N;AI.saveBrain(process.env.GH?'gh_'+(AI.LEVELS[level].src||level):level,brain);
console.log(level,'entrenadas',N,'victorias J1',w0,'errores',errs,'seg',((Date.now()-t0)/1000).toFixed(0));
