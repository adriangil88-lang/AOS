// Empaqueta motor + datos para el navegador: node ui/build.js
const fs=require('fs'),path=require('path');const root=path.join(__dirname,'..');
const files={};
for(const f of fs.readdirSync(root+'/data'))if(f.endsWith('.json'))files[f]=JSON.parse(fs.readFileSync(root+'/data/'+f));
for(const f of ['gh_maps.json','gh_terrain.json','gh_terrain2.json','gh_orient.json'])files[f]=JSON.parse(fs.readFileSync(root+'/engine/'+f));
files['data_maps.json']=JSON.parse(fs.readFileSync(root+'/data_maps.json'));
files['cards.json']=JSON.parse(fs.readFileSync(root+'/cards.json'));
for(const l of ['easy','medium','hard','gh_hard']){const p=root+'/ai_weights_'+l+'.json';if(fs.existsSync(p))files['ai_weights_'+l+'.json']=JSON.parse(fs.readFileSync(p));}
for(const f of fs.readdirSync(root))if(/^ai_best_/.test(f)&&f.endsWith('.json'))files[f]=JSON.parse(fs.readFileSync(root+'/'+f));
fs.writeFileSync(__dirname+'/data.js','globalThis.__DATA='+JSON.stringify({files})+';');
const crypto=require('crypto');const H1=crypto.createHash('sha1');const rec=d=>{for(const f of fs.readdirSync(d).sort()){const q=path.join(d,f);if(fs.statSync(q).isDirectory())rec(q);else if(/\.(js|json)$/.test(f))H1.update(f+fs.readFileSync(q));}};
rec(root+'/engine');H1.update(fs.readFileSync(__dirname+'/entry.js'));H1.update(fs.readFileSync(__dirname+'/data.js'));const ENGINE_VER=H1.digest('hex').slice(0,12);
const esb=require('/tmp/bundler/node_modules/esbuild');
esb.buildSync({entryPoints:[__dirname+'/entry.js'],bundle:true,outfile:__dirname+'/engine.js',platform:'browser',format:'iife',minify:true,
 alias:{fs:__dirname+'/shims/fs.js',path:__dirname+'/shims/path.js'},define:{__ENGINE_VER__:JSON.stringify(ENGINE_VER),__dirname:'"/e"',__filename:'"/e/x"','process.env':'{}'},logLevel:'error'});
esb.buildSync({entryPoints:[__dirname+'/view3d.js'],bundle:true,outfile:__dirname+'/view3d.bundle.js',platform:'browser',format:'iife',minify:true,nodePaths:['/tmp/bundler/node_modules'],logLevel:'error'});
console.log('ok',fs.statSync(__dirname+'/engine.js').size,fs.statSync(__dirname+'/data.js').size);
