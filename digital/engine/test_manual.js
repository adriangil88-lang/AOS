// uso: node test_manual.js NN seed  -> instala manual/NN.js para J1 con todas las opciones de regimiento/mejora probadas
const {Game,makeUnit}=require('./turn.js');const fs=require('fs'),path=require('path');
const dd=path.join(__dirname,'..','data');const files=fs.readdirSync(dd).filter(f=>/^\d\d_/.test(f)).sort();
const S=require('./sim_test.js');
const nn=process.argv[2],seed=+process.argv[3]||1;
const fa=files.find(f=>f.startsWith(nn)),fb=files[0];
const d=JSON.parse(fs.readFileSync(path.join(dd,fa)));
const origGame=Game.prototype.runBattle;
Game.prototype.runBattle=function(){this.regimentPick=[d.regiment[0].n===undefined?null:d.regiment[0].n,null];this.enhPick=[process.env.ENH||d.enh[0].n,null];
 this.regimentPick[0]=process.env.REG||d.regiment[0].n;this._curOwner=0;require('./manual/'+nn+'.js')(this,0);this._curOwner=undefined;return origGame.call(this);};
const r=S.run(seed,fa,fb,false);console.log(JSON.stringify(r.vp),r.stats.attacks);
