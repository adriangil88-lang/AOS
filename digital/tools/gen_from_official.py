#!/usr/bin/env python3
# Genera data/NN_*.json de los 8 ejércitos oficiales aún no digitalizados a partir del análisis de los PDF oficiales
# (audit/oficial_snapshot.json). Texto reparado de ligaduras; lo que el analizador no puede leer (tablas, viñetas) se rellena en tools/official_patches.json
import json,re,glob,os,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S=json.load(open(ROOT+'/audit/oficial_snapshot.json'))
PATCH=json.load(open(ROOT+'/tools/official_patches.json')) if os.path.exists(ROOT+'/tools/official_patches.json') else {}
# (nn, facción, nombre, título del PDF, slug, páginas del PDF [lo,hi] (índice base 0))
ARMIES=[('46','Sylvaneth','Spitewing Flight','Spearhead: Sylvaneth - Spitewing Flight','sylvaneth_spitewing_flight',(0,3)),
('47','Cities of Sigmar',"Zenestra's Zealots","Spearhead: Cities of Sigmar - Zenestra's Zealots",'cities_of_sigmar_zenestras_zealots',(0,3)),
('48','Khazalite Holds',"Drakkblud's Clanguard","Spearhead: Khazalite Holds - Drakkblud's Clanguard",'khazalite_holds_drakkbluds_clanguard',(0,3)),
('49','Khazalite Holds','Magmic Fyrd',"Spearhead: Khazalite Holds - Drakkblud's Clanguard",'khazalite_holds_magmic_fyrd',(4,7)),
('50','Sons of Behemat','Stone Lobbas','Spearhead: Sons of Behemat - Stone Lobbas','sons_of_behemat_stone_lobbas',(0,1)),
('51','Seraphon','Claws of Tepok','Spearhead: Seraphon - Claws of Tepok','seraphon_claws_of_tepok',(0,3)),
('52','Ogor Mawtribes','Warglutt Marauders','Spearhead: Ogor Mawtribes - Warglutt Marauders','ogor_mawtribes_warglutt_marauders',(0,3)),
('53','Ogor Mawtribes','Mawseeker Mob','Spearhead: Ogor Mawtribes - Warglutt Marauders','ogor_mawtribes_mawseeker_mob',(4,7)),
('54','Daughters of Khaine','Khainite Shadow Coven','Spearhead: Daughters of Khaine - Khainite Shadow Coven','daughters_of_khaine_khainite_shadow_coven',(0,3)),
('55','Hedonites of Slaanesh','Epicurean Revellers','Spearhead: Hedonites of Slaanesh - Epicurean Revellers','hedonites_of_slaanesh_epicurean_revellers',(0,3))]
VOC=set()
for f in glob.glob(ROOT+'/data/*.json'):
    VOC|=set(re.findall(r"[A-Za-z]+",open(f).read().lower()))
def fix(t):
    t=t.replace('\u2019',"'").replace('\u2018',"'").replace('\u2011','-').replace('\u00a0',' ').replace('\u201c','"').replace('\u201d','"')
    w=t.split(' ');o=[];i=0
    while i<len(w):
        a=w[i]
        if i+1<len(w):
            core=re.sub(r'[^A-Za-z]','',a).lower();nb=re.sub(r'[^A-Za-z]','',w[i+1]).lower()
            if core and nb and a[-1].isalpha() and w[i+1][0].isalpha() and (core+nb) in VOC and not(core in VOC and nb in VOC and len(core)>2 and len(nb)>2):
                o.append(a+w[i+1]);i+=2;continue
        o.append(a);i+=1
    return ' '.join(o)
def tc(n):
    n=fix(n).title()
    return re.sub(r"'S\b","'s",re.sub(r"\b(Of|On|The|And|With|In|To)\b",lambda m:m.group(1).lower(),n)).replace(' - ','-')
def num(x):return int(x) if re.fullmatch(r'\d+',x) else x
def headers(key):
    import fitz
    rows=json.load(open('/tmp/offc/rows.json'));f=[r for r in rows if r[0]==key][0][2]
    d=fitz.open('/tmp/offc/'+f);H={}
    for pn,pg in enumerate(d):
        for b in pg.get_text('dict')['blocks']:
            for ln in b.get('lines',[]) if b.get('type')==0 else []:
                t=''.join(sp['text'] for sp in ln['spans']).strip()
                c='T' if re.match(r'^(BATTLE T|BATLE T|BTTLE T)',t) else 'R' if t.startswith('REGIMENT ABIL') else 'E' if t.startswith('ENHANCEMENTS') else None
                if c:H.setdefault(pn,[]).append((ln['bbox'][1],c))
    return H
def sect(H,pn,y):
    c='?'
    for yy,k in sorted(H.get(pn,[])):
        if yy<=y:c=k
    return c
def build(nn,fac,name,key,slug,pg):
    v=S[key];P=PATCH.get(nn,{})
    HDR=headers(key)
    comp=v['composition'];cnt={}
    for c in comp:cnt[c['n']]=cnt.get(c['n'],0)+1
    units=[];seen=set()
    for u in v['units']:
        if not(pg[0]<=u['page']<=pg[1]):continue
        n=tc(u['name'])
        cm=[c for c in comp if tc(c['n'])==n or tc(c['n']).startswith(n[:12])]
        c0=cm[0] if cm else {'models':1,'general':False}
        kw=[k.strip().upper() for k in fix(u['kw']).split(',') if k.strip()]
        ward=None;kk=[]
        for k in kw:
            m=re.match(r'WARD \((\d)\+\)',k)
            if m:ward=m.group(1)+'+'
            else:kk.append(k)
        st=u['stats']
        o={'n':n}
        if c0.get('general'):o['general']=True
        o['models']=c0['models']
        if len(cm)>1:o['count_units']=len(cm)
        if 'REINFORCEMENTS' in kk:o['reinforcement']=True
        o.update({'mv':int(re.sub(r'\D','',st['MOVE'])),'hp':int(st['HEALTH']),'sv':st['SAVE'],'ctl':int(st['CONTROL'])})
        if ward:o['ward']=ward
        o['kw']=kk
        ws=[]
        for w in u['weapons']:
            vals=[x.split('|')[0] for x in w['vals']]
            d={'n':fix(w['name']),'k':w['kind']}
            if w['kind']=='ranged':d['rng']=w['range']
            d.update({'a':vals[0],'h':vals[1],'w':vals[2],'r':vals[3],'d':vals[4],'ab':fix(w['ability']).strip() or '-'})
            ws.append(d)
        o['weapons']=ws
        o['abil']=[{'n':tc(a['name']),'t':fix(a['timing']),'text':fix(a['text'])} for a in u['abilities']]
        units.append(o)
    # reglas de ejército: categoría por los parches (el PDF las agrupa por cabecera)
    for u in units:
        ov=P.get('units',{}).get(u['n'])
        if ov:
            u.update(ov)
        for wn,fx in P.get('weapons',{}).get(u['n'],{}).items():
            for w in u['weapons']:
                if w['n']==wn:w.update(fx)
    for u in units:
        u['abil']+=P.get('unit_abil',{}).get(u['n'],[])
        for a in u['abil']:
            if a['n'] in P.get('timing',{}):a['t']=P['timing'][a['n']]
    out={'page':int(nn),'faction':fac,'name':name,'source':'Warhammer Community PDF oficial Spearhead (%s)'%key,'traits':[],'regiment':[],'enh':[],'units':units,'errata':'ninguna'}
    for a in v['army_abilities']:
        if not(pg[0]<=a['page']<=pg[1]):continue
        n=tc(a['name']);c=sect(HDR,a['page'],a['y'])
        r={'n':n,'t':fix(a['timing']),'text':fix(a['text'])}
        if n in P.get('text',{}):r['text']=P['text'][n]
        if n in P.get('timing',{}):r['t']=P['timing'][n]
        out.setdefault({'T':'traits','R':'regiment','E':'enh','?':'traits'}[c],[]).append(r)
        if c=='?':r['_cat']='?'
    for k,lst in P.get('extra',{}).items():
        out[k]=lst+out[k] if k=='traits' else out[k]+lst
    for u in units:
        for a in u['abil']:
            if a['n'] in P.get('text',{}):a['text']=P['text'][a['n']]
    return out
if __name__=='__main__':
    for nn,fac,name,key,slug,pg in ARMIES:
        if len(sys.argv)>1 and nn not in sys.argv[1:]:continue
        d=build(nn,fac,name,key,slug,pg)
        fn=f'{ROOT}/data/{nn}_{slug}.json';json.dump(d,open(fn,'w'),indent=1,ensure_ascii=False)
        print(nn,slug,len(d['units']),'traits',len(d['traits']),'reg',len(d['regiment']),'enh',len(d['enh']))
