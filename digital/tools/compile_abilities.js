'use strict';
// Compilador texto→DSL de habilidades. Cada ability conserva su texto original (auditoría frase a frase).
// status: ok = todas las frases del Effect reconocidas; partial = alguna sin reconocer; todo = ninguna.
const fs=require('fs'),path=require('path');
const dd=path.join(__dirname,'..','data');
const KW='([A-Z][A-Z\\- ]{2,}(?: [A-Z][A-Z\\-]+)*)';
function timing(t){
 t=t||'';const o={raw:t};
 if(/^Passive/i.test(t))o.kind='passive';
 const once=t.match(/Once Per (Battle Round|Battle|Turn|Phase)\s*(\(Army\))?/i);if(once){o.once=once[1].toLowerCase();o.army=!!once[2];}
 if(/Reaction/i.test(t))o.kind='reaction';
 const ph=[['hero',/Hero Phase/i],['movement',/Movement Phase/i],['shooting',/Shooting Phase/i],['charge',/Charge Phase/i],['combat',/Combat Phase/i],['deployment',/Deployment Phase/i]];
 for(const [k,re] of ph)if(re.test(t)){o.phase=k;break;}
 o.who=/Enemy /i.test(t)?'enemy':/Your /i.test(t)?'your':/Any /i.test(t)?'any':undefined;
 if(/End of (Your|Any|Enemy) Turn|End of Any Turn/i.test(t)){o.phase='end';}
 if(/Start of (Any|Your) Turn/i.test(t))o.phase='start';
 if(/Start of (the First )?Battle Round/i.test(t))o.phase='roundstart';
 if(/Setup/i.test(t))o.setup=true;
 if(!o.kind)o.kind=/Reaction/i.test(t)?'reaction':(o.phase||o.setup?'active':'passive');
 return o;}
function duration(s){
 if(/for the rest of the battle|In this battle/i.test(s))return 'battle';
 if(/until the start of your next turn/i.test(s))return 'nextturn';
 if(/for the rest of the turn|this turn|until the end of the turn/i.test(s))return 'turn';
 if(/for the rest of the phase|this phase|until the end of the phase/i.test(s))return 'phase';
 return null;}
const WHO='(the target|that unit|this unit|your general|that enemy unit|the target unit|that target|them|each of those units|those units)';
function against(o){if(o.fx&&/attacks that target/i.test(o.ctx||'')){if(['hit','wound'].includes(o.fx.k))o.fx.k=o.fx.k+'_against';o.on=/that unit|the target/i.test(o.ctx)?'target':'self';}return o;}
function who(w){w=w.toLowerCase();if(/general/.test(w))return 'general';if(/this unit/.test(w))return 'self';return 'target';}
function num(x){return /^\d+$/.test(x)?+x:x;}
// reglas de frase → ops. Cada regla: [regex, fn(match, sentence) → op|ops]
const R=[];
const rule=(re,fn)=>R.push([re,fn]);
rule(/^Roll a dice\.?$/i,()=>({roll:'D6'}));
rule(/^Roll a (D3|D6)\.?$/i,m=>({roll:m[1]}));
rule(/^make a casting roll of 2D6\.?$/i,()=>({cast:true}));
rule(/^On a (\d)\+,?\s*(.*)$/i,(m,s)=>({ifroll:{ge:+m[1]},then:sub(m[2])}));
rule(/^On a (\d)-(\d),?\s*(.*)$/i,(m)=>({ifroll:{ge:+m[1],le:+m[2]},then:sub(m[3])}));
rule(/^On a (\d),?\s*(.*)$/i,(m)=>({ifroll:{eq:+m[1]},then:sub(m[2])}));
rule(/^inflict (an amount of|(\d*D?\d+)) mortal damage on (.*?)\.?$/i,(m)=>({mortal:m[1].startsWith('an amount')?'roll':m[2],to:who(m[3])}));
rule(/^inflict (\d*D?\d+) mortal damage on (.*?)\.?$/i,m=>({mortal:m[1],to:who(m[2])}));
rule(/^Heal \((\w+)\) (the target|that unit|this unit|your general|them)\.?$/i,m=>({heal:m[1],to:who(m[2])}));
rule(new RegExp('^'+WHO+' has (WARD) \\((\\d)\\+\\)(.*)$','i'),(m)=>({ward:+m[3],to:who(m[1]),until:duration(m[4])}));
rule(new RegExp('^'+WHO+' has (STRIKE-FIRST|STRIKE-LAST)(.*)$','i'),(m)=>({flag:m[2].toLowerCase().replace('-',''),to:who(m[1]),until:duration(m[3])}));
rule(/^Add (\d+) to (hit|wound|save|charge|run) rolls (for|made by)(.*)$/i,(m)=>({fx:{k:m[2].toLowerCase(),v:+m[1]},ctx:m[4],until:duration(m[4])}));
rule(/^Subtract (\d+) from (hit|wound|save|charge|run) rolls(.*)$/i,(m)=>({fx:{k:m[2].toLowerCase(),v:-m[1]},ctx:m[3],until:duration(m[3])}));
rule(/^Add (\d+) to the (Attacks|Damage|Rend) characteristic of (.*)$/i,(m)=>({fx:{k:{attacks:'atk',damage:'dmg',rend:'rend'}[m[2].toLowerCase()],v:+m[1]},ctx:m[3],until:duration(m[3])}));
rule(/^Add (\d+)" to (.*)Move characteristic(.*)$/i,(m)=>({fx:{k:'move',v:+m[1]},ctx:m[2]+m[3],until:duration(m[3])}));
rule(/^Add (\d+) to (.*)control score(.*)$/i,(m)=>({fx:{k:'ctl',v:+m[1]},ctx:m[2]+m[3],until:duration(m[3])}));
rule(/^Set up this unit anywhere on the battlefield(.*)$/i,(m)=>({setup:m[1]}));
rule(/^(You can )?return (up to )?(\w+) slain models? to (this unit|that unit|the target unit|each friendly unit.*)\.?$/i,(m)=>({ret:m[3],to:m[4]}));

rule(/^For each (\d)\+,? (you can )?inflict (\d*D?\d+) mortal damage on (.*?)\.?$/i,m=>({foreach:{ge:+m[1]},mortal:m[3],to:who(m[4])}));
rule(/^For each (\d)\+,? (you can )?return (\d+) slain models? to (.*?)\.?$/i,m=>({foreach:{ge:+m[1]},ret:m[3],to:m[4]}));
rule(/^(This unit|That unit|The target|It) can use the 'Normal Move' ability as if it were your movement phase\.?$/i,m=>({useAbility:'Normal Move',who:who(m[1])}));
rule(/^(This unit|That unit|The target) can use the 'Shoot' ability as if it were your shooting phase\.?$/i,m=>({useAbility:'Shoot',who:who(m[1])}));
rule(/^(That unit|This unit|The target|them|It)( must immediately use the 'Retreat' ability as if it were your movement phase)\.?$/i,m=>({useAbility:'Retreat',who:who(m[1])}));
rule(/^Remove (that unit|your general|them|this unit) from the battlefield and set (it|them) up again (anywhere on the battlefield )?(more than (\d+)" from all enemy units|wholly within (\d+)" of (.*))\.?$/i,m=>({teleport:true,who:who(m[1]),away:m[5]?+m[5]:null,raw:m[0]}));
rule(/^Roll a dice for each (target|enemy unit.*|model in .*)\.?$/i,m=>({rollEach:m[1]}));
rule(/^(.*) can move (D\d|\d+)"(.*)$/i,m=>({moveExtra:m[2],who:who(m[1]),raw:m[3]}));
rule(/^Add (\d+) to (.*?)'s control score(.*)$/i,m=>({fx:{k:'ctl',v:+m[1]},ctx:m[2]+m[3],until:duration(m[3])}));
rule(/^add the roll to the target's control score(.*)$/i,m=>({fx:{k:'ctl',v:'roll'},ctx:'target',until:duration(m[1])}));
rule(/^Designer's Note:.*$/i,()=>({note:true}));
function sub(s){const o=parseSentence(s.trim().replace(/^,?\s*/,''));return o?o:[{todo:s}];}
function parseSentence(s){
 s=s.replace(/\s+/g,' ').trim();if(!s)return null;
 const pre=s.match(/^(until the start of your next turn|until the end of the phase|until the end of the turn|for the rest of the turn|for the rest of the phase|for the rest of the battle),\s*(.*)$/i);
 if(pre){const r=parseSentence(pre[2]);if(r){const d=duration(pre[1]);r.forEach(o=>{if(o&&(o.fx||o.ward||o.flag)&&!o.until)o.until=d;});return r;}}
 for(const [re,fn] of R){const m=s.match(re);if(m)return [against(fn(m,s))];}
 return null;}
function splitSent(e){return e.split(/(?<=[.!])\s+(?=[A-Z•])/).map(x=>x.trim()).filter(Boolean);}
// declare
function parseDeclare(d){
 if(!d)return null;const o={raw:d};
 const m=d.match(/Pick (?:each |any number of |another |your |a |an |1 )?(visible )?(friendly|enemy)?\s*(non-)?([A-Z][A-Za-z\- ]*?)? ?unit/i);
 if(m){o.vis=!!m[1];o.side=(m[2]||'friendly').toLowerCase();}
 const w=d.match(/(wholly )?within (\d+)"/i);if(w){o.within=+w[2];o.wholly=!!w[1];}
 if(/in combat/i.test(d))o.inCombat=!/not in combat/i.test(d);if(/not in combat/i.test(d))o.notInCombat=true;
 if(/cannot pick this unit|You cannot pick/i.test(d))o.exceptSelf=true;
 return o;}
function compile(a){
 const out={n:a.n,src:a.text,timing:timing(a.t),kw:a.kw||[]};
 const decl=a.text.match(/Declare:(.*?)(?=Effect:|$)/s);const eff=a.text.match(/Effect:(.*)$/s);
 out.declare=decl?parseDeclare(decl[1].trim()):null;
 const e=(eff?eff[1]:a.text).trim();const ops=[];let ok=0,bad=0;
 for(const s of splitSent(e)){const r=parseSentence(s);if(r){ops.push(...r);if(r.some(x=>x.todo||(x.then&&x.then.some&&x.then.some(y=>y.todo))))bad++;else ok++;}else{ops.push({todo:s});bad++;}}
 out.ops=ops;out.status=bad===0?'ok':(ok>0?'partial':'todo');return out;}
function all(){const res={};for(const f of fs.readdirSync(dd).filter(x=>x.endsWith('.json')).sort()){
 const d=JSON.parse(fs.readFileSync(path.join(dd,f)));const C={traits:d.traits.map(compile),regiment:d.regiment.map(compile),enh:d.enh.map(compile),units:{}};
 for(const u of d.units)C.units[u.n]=(u.abil||[]).map(compile);res[f.replace('.json','')]=C;}return res;}
if(require.main===module){const R2=all();let c={ok:0,partial:0,todo:0};
 for(const [k,v] of Object.entries(R2)){const L=[...v.traits,...v.regiment,...v.enh,...Object.values(v.units).flat()];for(const a of L)c[a.status]++;}
 console.log(c);fs.mkdirSync(path.join(__dirname,'..','compiled'),{recursive:true});fs.writeFileSync(path.join(__dirname,'..','compiled','abilities.json'),JSON.stringify(R2,null,1));}
module.exports={compile,all,timing};
