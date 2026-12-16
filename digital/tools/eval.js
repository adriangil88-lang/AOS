// uso: node tools/eval.js nivelA nivelB [partidas] — enfrenta dos niveles (alternando bando) y muestra el % de victorias de A
const path=require('path');const E=path.join(__dirname,'..','engine');const S=require(E+'/sim_test.js');const AI=require(E+'/ai.js');
const heurAgent=(()=>{const S2=require(E+'/sim_test.js');return null;})();
const [la,lb,n]=[process.argv[2],process.argv[3],+process.argv[4]||100];
const files=S.files.filter(f=>+f.slice(0,2)>=3);let a=0,b=0,d=0;
for(let i=0;i<n;i++){const A=AI.loadBrain(la),B=AI.loadBrain(lb==='heur'?'easy':lb);let s1=i*7+3,s2=i*13+5;A.rng=()=>{s1=(s1*16807)%2147483647;return s1/2147483647;};B.rng=()=>{s2=(s2*16807)%2147483647;return s2/2147483647;};
 const fa=files[i%files.length],fb=files[(i*5+3)%files.length];const swap=i%2;
 const mk=(br,p)=>lb==='heur'&&br===B?undefined:AI.makeAgent(br,null,p);const ags=swap?[mk(B,0),mk(A,1)]:[mk(A,0),mk(B,1)];if(lb==='heur'){const H=S.heur;if(swap)ags[0]=H;else ags[1]=H;}
 const r=S.run(500+i,fa,fb,false,{agents:ags,deploy:true});const dv=r.vp[0]-r.vp[1];const aw=swap?-dv:dv;if(aw>0)a++;else if(aw<0)b++;else d++;}
console.log(la,'vs',lb,': gana',la,a,'/',n,'; gana',lb,b,'; empates',d);
