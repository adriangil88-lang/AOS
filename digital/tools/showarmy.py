import json,sys,glob
d=json.load(open(glob.glob(f'data/{sys.argv[1]}_*.json')[0]))
print(d['faction'],'|',d['name'])
for k in('traits','regiment','enh'):
    for a in d[k]:print(k[:3].upper(),a['n'],'|',a['t'],'|',a['text'])
for u in d['units']:
    print('\nUNIT',{k:v for k,v in u.items() if k not in('weapons','abil')})
    for w in u['weapons']:print('  W',w)
    for a in u['abil']:print('  A',a['n'],'|',a['t'],'|',a['text'])
