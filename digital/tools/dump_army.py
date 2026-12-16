import json,glob,sys
n=sys.argv[1]
f=glob.glob(f'/home/claude/work/digital/data/{n}_*.json')[0]
d=json.load(open(f))
print('##',d['name'])
def P(a):print(f"- [{a.get('t','')}] {a['n']}: {a.get('text','')}")
for k in ('traits','regiment','enh'):
    print('#',k)
    for a in d.get(k) or []:
        if isinstance(a,dict):P(a)
for u in d['units']:
    print('# UNIT',u['n'],'mv',u['mv'],'hp',u['hp'],'sv',u['sv'],'ctl',u['ctl'],'ward',u.get('ward'),'models',u.get('models'),u.get('kw'))
    for w in u['weapons']:print('   W',w['n'],w['k'],w.get('rng',''),w['a'],w['h'],w['w'],w['r'],w['d'],w['ab'])
    for a in u.get('abil',[]):P(a)
