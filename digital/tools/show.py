import json,glob,sys
f=glob.glob('data/%s_*'%sys.argv[1])[0];d=json.load(open(f))
print(f,d['name'])
for t in d['traits']:print('TRAIT',t['n'],'|',t['t'],'|',t['text'])
for r in d.get('regiment',[]):print('REG',r['n'],'|',r['t'],'|',r['text'])
for e in d['enh']:print('ENH',e['n'],'|',e['t'],'|',e['text'])
for u in d['units']:
  print('UNIT',u['n'],u['models'],u['mv'],u['hp'],u['sv'],u['ctl'],u['kw'])
  for a in u['abil']:print('  AB',a['n'],'|',a['t'],'|',a['text'])
