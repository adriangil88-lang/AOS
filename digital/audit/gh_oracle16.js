// Oráculo 16 — erratas OFICIALES de Spearhead (PDF «Rules Updates» de Warhammer Community, oct/nov 2026) contra data/*.json.
// Fuente independiente del PDF de marzo y de las tarjetas del mod: audit/errata_spearhead_nov2026.json (aserciones escritas a mano desde el PDF oficial).
const fs=require('fs'),path=require('path');
const E=JSON.parse(fs.readFileSync(path.join(__dirname,'errata_spearhead_nov2026.json'),'utf8'));
const D=path.join(__dirname,'../data');const files=fs.readdirSync(D).filter(x=>x.endsWith('.json'));
const load=id=>{const fn=files.find(x=>x.startsWith(id+'_'));return fn?JSON.parse(fs.readFileSync(path.join(D,fn),'utf8')):null;};
const abil=(d,n)=>{let r=null;(function w(o){if(o&&typeof o==='object'){if(!Array.isArray(o)&&o.n===n&&typeof o.text==='string'&&r===null)r=o;for(const k in o)w(o[k]);}})(d);return r;};
const norm=s=>String(s).replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
const V=[];let ok=0;
for(const e of E.texto){const d=load(e.f);if(!d){V.push(`${e.f}: sin fichero`);continue;}const a=abil(d,e.n);if(!a){V.push(`${e.f} ${e.n}: habilidad no encontrada`);continue;}
 const t=norm(a.text);if(e.exact&&t!==norm(e.exact))V.push(`${e.f} ${e.n}: texto distinto de la errata («${t.slice(0,90)}»)`);else if(e.has&&!t.includes(norm(e.has)))V.push(`${e.f} ${e.n}: falta «${e.has.slice(0,70)}»`);else if(e.t&&a.t!==e.t)V.push(`${e.f} ${e.n}: temporización ${a.t}`);else ok++;}
for(const e of E.tiempos){const d=load(e.f);const a=d&&abil(d,e.n);if(!a)V.push(`${e.f} ${e.n}: no encontrada (tiempos)`);else if(a.t!==e.t)V.push(`${e.f} ${e.n}: temporización «${a.t}» ≠ «${e.t}»`);else ok++;}
for(const e of E.keywords){const d=load(e.f);const u=d&&d.units.find(x=>x.n===e.u);if(!u){V.push(`${e.f} ${e.u}: unidad no encontrada`);continue;}const has=(u.kw||[]).includes(e.add||e.del)||(e.del==='REINFORCEMENTS'&&(u.kw||[]).includes('REINFORCEMENT'));if(e.add&&!has)V.push(`${e.f} ${e.u}: falta ${e.add}`);else if(e.del&&has)V.push(`${e.f} ${e.u}: sobra ${e.del}`);else ok++;}
for(const e of E.composicion){const d=load(e.f);const u=d&&d.units.find(x=>x.n===e.u);if(!u){V.push(`${e.f} ${e.u}: no encontrada`);continue;}if(u.models!==e.models||(e.count_units&&(u.count_units||1)!==e.count_units))V.push(`${e.f} ${e.u}: composición ${u.models}×${u.count_units||1}`);else ok++;}
console.log(`Oráculo 16: ${ok} aserciones de erratas oficiales cumplidas de ${E.texto.length+E.tiempos.length+E.keywords.length+E.composicion.length}.`);
console.log('Fuente: '+E.fuente);
console.log('Límites:');[
 'Solo se vigilan las erratas de Spearhead transcritas a mano en errata_spearhead_nov2026.json (oct/nov 2026 y las de Fangs de abril); no se ha extraído de forma automática todo el PDF.',
 'El documento «Rules Updates» de diciembre 2026 (quarterly Battlescroll del 16-dic) existe pero no se pudo localizar su PDF; el artículo oficial no menciona cambios de Spearhead. Queda sin verificar.',
 'Glorious Death (Darkoath): la errata dice «attacking model»; el motor reparte el daño por lote de ataque y lo aproxima con «algún modelo atacante a ≤3" del modelo caído». La tarjeta del mod aún dice «attacking unit». Duda: ¿se evalúa por el modelo concreto que causó el daño?',
 'Las unidades/Spearheads nuevos de las erratas que no están en los 43 ejércitos (Mawseeker Mob, etc.) no se tratan.'].forEach((l,i)=>console.log(' '+(i+1)+'. '+l));
if(V.length){console.log('VIOLACIONES: '+V.length);V.forEach(v=>console.log(' - '+v));process.exit(1);}console.log('Sin violaciones.');
