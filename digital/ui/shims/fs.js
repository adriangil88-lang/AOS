const D=()=>globalThis.__DATA||{};
const base=p=>String(p).split('/').pop();
module.exports={
 readFileSync(p){const d=D();const b=base(p);if(b in d.files)return JSON.stringify(d.files[b]);throw new Error('ENOENT '+p);},
 readdirSync(p){return Object.keys(D().files).filter(f=>/^\d\d_/.test(f));},
 existsSync(p){return base(p) in D().files;}
};
