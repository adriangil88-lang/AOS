const {run,files}=require('./sim_test.js');const plan=+process.argv[2]||1;
let g0;const r=run(+process.argv[3]||1,files[0],files[1],false,{deploy:true,pre:{attacker:0,realm:'Aqshy',map:'horizontal',own:'B'},onGame:g=>{g0=g;g.cfg.gh=plan;g.cfg.W=60;g.cfg.H=44;}});
console.log(plan,r.vp.join('-'),g0.gh.fury,'places',g0.ghPlaces().length);
console.log(g0.log.filter(l=>new RegExp(process.argv[4]||"Navigate|Spreading|Shifting|Terreno GH").test(l)).slice(0,12).join('\n'));
