const {Game,makeUnit}=require('./turn.js');const G=require('./geom.js');const fs=require('fs'),path=require('path');
const dd=path.join(__dirname,'..','data');const files=fs.readdirSync(dd).filter(f=>f.endsWith('.json')).sort();
const maps=JSON.parse(fs.readFileSync(path.join(__dirname,'..','data_maps.json')));
const heur={
 moveOrder(g,u){ // avanza hacia el objetivo no controlado más cercano / enemigo
  const c=g.centroid(u);const enemies=g.live(1-u.owner);const inC=g.inCombat(u);
  if(inC)return{kind:'none'};
  let tgt=g.objectives.filter(o=>o.ctrl!==u.owner).sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y))[0];
  const near=enemies.sort((a,b)=>G.unitGap(u,a)-G.unitGap(u,b))[0];
  if(!tgt||(near&&G.unitGap(u,near)<14)) tgt=near?g.centroid(near):g.objectives[2];
  else tgt={x:tgt.x+(g.ord(u)%5-2)*1.2,y:tgt.y+(g.ord(u)%3-1)*1.2};
  return{kind:(near&&G.unitGap(u,near)<18)||u.weapons.some(w=>w.k==='ranged')&&Math.hypot(tgt.x-c.x,tgt.y-c.y)<8?'normal':'run',dest:tgt};},
 shootTarget(g,u,ts){return ts.sort((a,b)=>a.models.length-b.models.length)[0];},
 chargeTarget(g,u,ts){const c=g.centroid(u);const n=ts.filter(e=>G.unitGap(u,e)<=12);return n.sort((a,b)=>G.unitGap(u,a)-G.unitGap(u,b))[0];},
 fightTarget(g,u,ts){return ts.sort((a,b)=>a.models.length-b.models.length)[0];}
};
function army(file,owner){const d=JSON.parse(fs.readFileSync(path.join(dd,file)));const us=[];
 for(const ud of d.units){if(ud.unit_sizes){for(const sz of ud.unit_sizes)us.push(makeUnit({...ud,models:sz},owner));continue;}const n=ud.count_units||1;for(let i=0;i<n;i++)us.push(makeUnit(i===0?ud:{...ud,general:false},owner));}return {name:d.name,units:us,regs:(d.regiment||[]).map(r=>r.n),enhs:(d.enh||[]).map(e=>e.n)};}
function run(seed,fa,fb,verbose,opts){opts=opts||{};require('./game.js').resetIds();
 const A=army(fa,0),B=army(fb,1);
 const terr=p=>pt=>p===0?pt.y<11:pt.y>11;
 const g=new Game({seed,agents:opts.agents||[heur,heur],map:maps.maps.horizontal,territory:terr,attacker:0,defender:1,attackerFirst:opts.prebattle===false,pre:opts.pre||(process.env.PRE?JSON.parse(process.env.PRE):undefined),verbose,twist:process.env.TWIST,pack:opts.pack||process.env.PACK,decks:process.env.DECKS?process.env.DECKS.split('|'):undefined});
 const place=(arm,owner)=>{const y0=owner===0?3:19;arm.units.forEach((u,i)=>{const x=3+ (i*24/Math.max(1,arm.units.length-1||1));g.place(u,Math.min(27,x),y0+(i%2?1.5*(owner?-1:1):0));g.units.push(u);});};
 if(opts.onGame)opts.onGame(g);if(opts.prebattle!==false)g.prebattle([A,B]);g.setupTerrain(g.cfg.defender);if(opts.deploy){g.deployUnits(A,B,g.cfg.attacker);}else{place(A,0);place(B,1);}
 const w=g.runBattle();return {w,vp:g.vp,stats:g.stats,A:A.name,B:B.name};}
if(require.main===module){
 const fa=files[+process.argv[2]||0],fb=files[+process.argv[3]||1];
 const r=run(+process.argv[4]||1,fa,fb,process.argv[5]==='v');console.log(JSON.stringify(r));}
module.exports={run,files,heur};
