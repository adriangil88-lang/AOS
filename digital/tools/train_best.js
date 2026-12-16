// uso: node tools/train_best.js nivel bloques [partidas_por_bloque] — entrena por bloques, evalúa cada checkpoint contra la heurística y conserva el mejor
const {execSync}=require('child_process');const fs=require('fs');const path=require('path');
const level=process.argv[2]||'hard',B=+process.argv[3]||6,N=+process.argv[4]||500;const root=path.join(__dirname,'..');
const f=path.join(root,'ai_weights_'+level+'.json'),best=path.join(root,'ai_best_'+level+'.json');
const score=()=>{const o=execSync(`node ${root}/tools/eval.js ${level} heur 100`,{encoding:'utf8'});const m=o.match(/gana \w+ (\d+) \/ 100/);return +m[1];};
let bs=fs.existsSync(best+'.meta')?JSON.parse(fs.readFileSync(best+'.meta')).score:-1;
if(bs<0&&fs.existsSync(f)){bs=score();fs.copyFileSync(f,best);fs.writeFileSync(best+'.meta',JSON.stringify({score:bs}));}
const meta=()=>fs.existsSync(best+'.meta')?JSON.parse(fs.readFileSync(best+'.meta')).score:-1;bs=meta();
for(let b=0;b<B;b++){execSync(`node ${root}/tools/train.js ${level} ${N}`,{stdio:'ignore'});const s=score();console.log('bloque',b,'victorias vs heur',s,'mejor',bs);
 if(s>bs){bs=s;fs.copyFileSync(f,best);fs.writeFileSync(best+'.meta',JSON.stringify({score:s}));}else if(s<bs-6){fs.copyFileSync(best,f);} }
fs.copyFileSync(best,f);console.log('final',level,'mejor',bs);
