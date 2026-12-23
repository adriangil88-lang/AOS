#!/usr/bin/env python3
"""Por frases: cada frase de cada habilidad del dato se busca (coincidencia difusa a nivel de palabras) en el OCR de las tarjetas oficiales del mod.
Frase confirmada si ≥92% de sus palabras aparecen en una ventana contigua de alguna tarjeta. Salida audit/frases_no_confirmadas.json"""
import json,re,glob,os,difflib
D=os.path.dirname(os.path.abspath(__file__))+'/..'
def norm(t):return re.sub(r"[^a-z0-9+]+",' ',t.lower().replace('’',"'").replace('‘',"'").replace('”','"').replace('“','"')).split()
cards={}
for f in glob.glob(D+'/ocr_mod2/*.txt'):
    i=os.path.basename(f)[:-4];cards[i]=norm(open(f).read().replace('@@@@','\n')+'\n'+open(D+'/ocr_mod/'+i+'.txt').read().split('=====SPARSE')[0])
def sents(t):
    parts=re.split(r'(?<=[.!?])\s+(?=[A-Z])|\s+(?=Declare:|Effect:)',t)
    return [p for p in parts if len(norm(p))>=4]
def best(ws,cw):
    sm=difflib.SequenceMatcher(None,ws,cw,autojunk=False)
    return sum(b.size for b in sm.get_matching_blocks() if b.size>=2)/len(ws)
out=[];tot=0;ok=0
allw=set()
for f in sorted(glob.glob(D+'/../data/*.json')):
    d=json.load(open(f))
    items=[(d['name']+' ('+k+')',a) for k in('traits','regiment','enh') for a in d.get(k,[])]+[(d['name']+' / '+u['n'],a) for u in d['units'] for a in u.get('abil',[])]
    for who,a in items:
        for s in sents(a['text']):
            ws=norm(s);tot+=1;S=set(ws);bi=None;br=0
            for i,cw in cards.items():
                if len(S&set(cw))<0.7*len(S):continue
                r=best(ws,cw)
                if r>br:br,bi=r,i
            if br>=0.92:ok+=1
            else:out.append({'who':who,'ability':a['n'],'sentence':s,'ratio':round(br,3),'card':bi})
json.dump(out,open(D+'/frases_no_confirmadas.json','w'),ensure_ascii=False,indent=1)
print(tot,ok,len(out))
