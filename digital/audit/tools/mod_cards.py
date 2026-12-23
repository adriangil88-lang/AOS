#!/usr/bin/env python3
"""Extrae por OCR zonal las estadísticas de los warscrolls oficiales del mod (tarjetas ~3815x2528, 55 ejércitos).
Localiza las etiquetas MOVE / WARSCROLL / Attacks con tesseract (TSV) y recorta los números relativos a ellas (el marco cambia de una facción a otra).
Uso: mod_cards.py <dir_tarjetas> <salida.json>"""
import sys,glob,json,subprocess,os
from PIL import Image,ImageOps
PID=os.getpid()
def tsv(im):
    p='/tmp/_t%d.png'%PID;im.save(p)
    o=subprocess.run(['tesseract',p,'-','--psm','11','tsv'],capture_output=True,text=True).stdout.split('\n')
    R=[]
    for l in o[1:]:
        c=l.split('\t')
        if len(c)>=12 and c[11].strip():R.append((c[11].strip(),int(c[6]),int(c[7]),int(c[8]),int(c[9])))
    return R
def ocr(im,psm,wl=None,scale=1):
    im=im.convert('L')
    if scale!=1:im=im.resize((im.width*scale,im.height*scale),Image.LANCZOS)
    p='/tmp/_z%d.png'%PID;im.save(p)
    cmd=['tesseract',p,'-','--psm',str(psm)]
    if wl:cmd+=['-c','tessedit_char_whitelist='+wl]
    return subprocess.run(cmd,capture_output=True,text=True).stdout.strip()
def num(im,b,wl):
    c=im.crop(b).convert('RGB');out=[]
    px=c.load()
    for th in (215,190,170):
        m=Image.new('L',c.size,255);mp=m.load()
        for x in range(c.width):
            for y in range(c.height):
                r,g,bl=px[x,y]
                if min(r,g,bl)>th and max(r,g,bl)-min(r,g,bl)<40:mp[x,y]=0   # dígito blanco; descarta el dorado de las diagonales
        m=ImageOps.expand(m,border=8,fill=255)
        for psm in (7,10):out.append(ocr(m.convert('RGB'),psm,None,2))
    # lectura con la máscara más estricta en 7 (línea) por si acaso
    return out
res={}
for p in sorted(glob.glob(sys.argv[1]+'/*')):
    try:im=Image.open(p).convert('RGB')
    except:continue
    W,H=im.size
    if W<3000:continue
    id=os.path.basename(p).split('.')[0]
    k=W/1270.0                          # unidades de la vista previa 1270 px
    top=im.crop((0,0,W,int(H*0.40)))
    sm=top.resize((2800,int(top.height*2800/W)),Image.LANCZOS);f=W/2800.0
    T=tsv(sm)
    move=[t for t in T if t[0].upper()=='MOVE' and t[1]*f<400*k]
    wars=[t for t in T if t[0].upper().startswith('WARSCROLL')]
    if not move:   # reintento: solo la zona del emblema, ampliada
        ec=im.crop((0,0,int(330*k),int(320*k)));es=ec.resize((ec.width*2,ec.height*2),Image.LANCZOS)
        T2=tsv(es)
        for t in T2:
            if t[0].upper().strip('.,')=='MOVE':move=[(t[0],t[1]//2*1.0*(W/2800.0)**-1*(1/ (1) ) if False else int(t[1]/2/f),int(t[2]/2/f),int(t[3]/2/f),int(t[4]/2/f))];break
    if not wars:
        wars=[t for t in T if 'SPEARHEAD' in t[0].upper()] or []
    if not move or not wars:continue
    mx=(move[0][1]+move[0][3]/2)*f;my=(move[0][2]+move[0][4]/2)*f   # centro de MOVE en px reales
    r={'id':id}
    def cb(dx,dy,w=34,h=20):return (int(mx+(dx-w/2)*k),int(my+(dy-h/2)*k),int(mx+(dx+w/2)*k),int(my+(dy+h/2)*k))
    r['move']=num(im,cb(0,38,48,24),'0123456789D+"”')
    r['health']=num(im,cb(-43,80,30,24),'0123456789')
    r['save']=num(im,cb(40,80,34,24),'0123456789+')
    r['control']=num(im,cb(0,127,30,24),'0123456789')
    wy=(wars[0][2]+wars[0][4])*f
    r['title']=ocr(im.crop((int(300*k),int(wy+10*k),int(1210*k),int(wy+75*k))),7)
    hdr=[t for t in T if t[0].lower() in ('attacks','range')]
    hy=min([t[2]*f for t in hdr if t[2]*f>wy] or [wy+100*k])
    r['table']=ocr(im.crop((int(270*k),int(hy-22*k),int(1230*k),int(hy+90*k))),6)
    r['kw']=ocr(im.crop((int(270*k),int(H*0.845),int(1240*k),int(H*0.93))),6)
    res[id]=r
json.dump(res,open(sys.argv[2],'w'),ensure_ascii=False,indent=0)
print(len(res))
