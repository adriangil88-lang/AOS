#!/usr/bin/env python3
"""Compara la temporización (cabecera «Once Per Turn (Army), Any Hero Phase») de cada habilidad del dato con la de su tarjeta oficial del mod."""
import json,glob,os,re
D=os.path.dirname(os.path.abspath(__file__))+'/..'
T={os.path.basename(f)[:-4]:open(f).read().split('=====SPARSE')[0] for f in glob.glob(D+'/ocr_mod/*.txt')}
nr=lambda s:re.sub(r'[^a-z0-9]','',s.lower())
out=[];n=0;ok=0;nf=0
for f in sorted(glob.glob(D+'/../data/*.json')):
    d=json.load(open(f))
    items=[(d['name']+' ('+k+')',a) for k in('traits','regiment','enh') for a in d.get(k,[])]+[(d['name']+' / '+u['n'],a) for u in d['units'] for a in u.get('abil',[])]
    for who,a in items:
        if not a.get('t'):continue
        n+=1;up=a['n'].upper().replace("'","’");res=[]
        for i,t in T.items():
            u2=t.upper().replace("'","’")
            for m in re.finditer(re.escape(up).replace(r'\ ',r'\s+')+r'\s*:',u2):
                pre=nr(t[max(0,m.start()-110):m.start()]);res.append((nr(a['t']) in pre,i,re.sub(r'\s+',' ',t[max(0,m.start()-90):m.start()])))
        if not res:nf+=1;continue
        if any(r[0] for r in res):ok+=1
        else:out.append({'who':who,'n':a['n'],'data_t':a['t'],'cards':[(r[1],r[2]) for r in res]})
json.dump(out,open(D+'/diferencias_temporizacion.json','w'),ensure_ascii=False,indent=1)
print(n,'con cabecera;',ok,'coinciden;',nf,'sin tarjeta localizada;',len(out),'distintas')
for o in out:print('-',o['who'],'/',o['n'],'| dato:',o['data_t'],'| tarjeta:',o['cards'][0][1][-70:])
