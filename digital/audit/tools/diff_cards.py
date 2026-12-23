#!/usr/bin/env python3
"""Compara el texto de cada habilidad de data/*.json con el bloque de la tarjeta oficial del mod (OCR psm 3). Salida: audit/diferencias_tarjetas.json"""
import json,re,glob,os,difflib
D=os.path.dirname(os.path.abspath(__file__))+'/..'
txt={os.path.basename(f)[:-4]:open(f).read().replace('@@@@','\n') for f in glob.glob(D+'/ocr_mod2/*.txt')}
def norm(t):return re.sub(r"[^a-z0-9+]+",' ',t.lower().replace('’',"'").replace('‘',"'")).split()
def block(name,t):
    # el nombre en mayúsculas seguido de «:» ; el bloque llega hasta el siguiente título en mayúsculas con «:» o fin
    pat=re.compile(r"(?<![A-Z])"+re.escape(name.upper()).replace(r"\ ",r"\s+")+r"\s*:",)
    m=pat.search(t.upper().replace('’',"'"))
    if not m:return None
    rest=t[m.end():]
    n=re.search(r"\n[A-Z][A-Z'\-!, ]{4,}:",rest)
    b=rest[:n.start()] if n else rest[:900]
    k=re.search(r"\b(Declare|Effect):",b)
    return b[k.start():] if k else b
out=[];n=0
cw={i:norm(t) for i,t in txt.items()}
def contain(wa,wb):
    sm=difflib.SequenceMatcher(None,wa,wb,autojunk=False)
    return sum(b.size for b in sm.get_matching_blocks() if b.size>=2)/max(1,len(wa))
for f in sorted(glob.glob(D+'/../data/*.json')):
    d=json.load(open(f))
    items=[(d['name']+' ('+k+')',a) for k in('traits','regiment','enh') for a in d.get(k,[])]+[(d['name']+' / '+u['n'],a) for u in d['units'] for a in u.get('abil',[])]
    for who,a in items:
        n+=1;wa=norm(a['text']);best=(0,None)
        # candidatas rápidas: tarjetas que comparten ≥50% de las palabras (conjunto)
        sa=set(wa)
        for i,wb in cw.items():
            if len(sa&set(wb))<0.6*len(sa):continue
            r=contain(wa,wb)
            if r>best[0]:best=(r,i)
        card=txt[best[1]] if best[1] else None
        out.append({'who':who,'n':a['n'],'t':a.get('t'),'data':a['text'],'ratio':round(best[0],3) if best[1] else None,'card':best[1],'card_text':card})
json.dump(out,open(D+'/diferencias_tarjetas.json','w'),ensure_ascii=False,indent=1)
import collections
c=collections.Counter('none' if o['ratio'] is None else '>=.97' if o['ratio']>=.97 else '>=.9' if o['ratio']>=.9 else '>=.75' if o['ratio']>=.75 else '<.75' for o in out)
print(n,dict(c))
