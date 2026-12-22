const {run,files}=require('./sim_test.js');
const plans=process.argv[2]?[+process.argv[2]]:[1,2,3,4,5,6,7,8,9,10,11,12];
for(const plan of plans){try{const r=run(+process.argv[3]||1,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:g=>{g.cfg.gh=plan;g.cfg.W=60;g.cfg.H=44;}});console.log(plan,'w',r.w,'vp',r.vp.join('-'),'kills',r.stats.kills.join('-'));}catch(e){console.log(plan,'ERR',e.message.slice(0,150),(e.stack.split('\n')[1]||'').trim());}}
