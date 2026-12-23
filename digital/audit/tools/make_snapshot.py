#!/usr/bin/env python3
"""Genera audit/oficial_snapshot.json (analisis de los PDF oficiales) y audit/oficial_manifest.json
(titulo, fecha, URL) a partir de parsed.json (salida de parse_official.py) y la lista de la API de
Warhammer Community (POST https://www.warhammer-community.com/api/search/downloads/ con
{"index":"downloads_v2","searchTerm":"spearhead","gameSystem":"warhammer-age-of-sigmar","language":"english"})."""
import json,sys
parsed=json.load(open(sys.argv[1])); api=json.load(open(sys.argv[2])); out=sys.argv[3]
snap={}
for t,v in parsed.items():
    v=dict(v); v.pop('full',None)
    for u in v.get('units',[]): u.pop('text',None)
    snap[t]=v
man=[]
for h in api['hits']:
    i=h['id']
    man.append(dict(title=i['title'],updated=i['last_updated'],url='https://assets.warhammer-community.com/'+i['file']))
json.dump(snap,open(out+'/oficial_snapshot.json','w'),ensure_ascii=False,indent=0)
json.dump(dict(fuente='Warhammer Community · Downloads · Spearhead',paginas=man,sinDigitalizar=[]),open(out+'/oficial_manifest.json','w'),ensure_ascii=False,indent=0)
print('ok',len(snap),len(man))
