// ORÁCULO 34 (envoltorio): ejecuta audit/gh_oracle34.py (prueba visual con Chromium headless). Ver el .py para método y límites.
const {spawnSync}=require('child_process');const r=spawnSync('python3',['-I',__dirname+'/gh_oracle34.py',...process.argv.slice(2)],{stdio:'inherit'});process.exit(r.status===null?1:r.status);
