#!/usr/bin/env python3
# Convierte los modelos OBJ+textura de la rama `modelos` en mallas ligeras con color por vértice para el móvil.
# uso: python3 tools/mk3d.py NN [NN...]   (NN = número de ejército 03..45)  -> ui/models/NN_slug.bin + ui/models/index.json
import sys,os,re,json,glob,struct,math,time
import numpy as np
from PIL import Image

ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));MOD=os.environ.get('MOD','/home/claude/aos/modelos');OUT=ROOT+'/ui/models'
os.makedirs(OUT,exist_ok=True)
def norm(s):
    s=s.lower();s=re.sub(r'[^a-z0-9 ]','',s);w=s.split()
    return ' '.join(x[:-1] if x.endswith('s') and len(x)>3 else x for x in w)
def toks(s):return {w[:4] for w in norm(s).split() if w not in ('the','of','and','on','with')}
def sim(a,b):
    A,B=toks(a),toks(b);return len(A&B)/max(1,len(A|B))
def rot(e):
    x,y,z=[math.radians(v) for v in e]
    cx,sx,cy,sy,cz,sz=math.cos(x),math.sin(x),math.cos(y),math.sin(y),math.cos(z),math.sin(z)
    Rx=np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]]);Ry=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]]);Rz=np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
    return Ry@Rx@Rz
def load_model(d):
    mj=json.load(open(d+'/modelo.json'));parts=[]
    for p in mj['piezas']:
        f=d+'/'+p['obj']
        if not os.path.exists(f):continue
        m=trimesh.load(f,force='mesh',process=False)
        if len(m.faces)==0:continue
        v=np.asarray(m.vertices)*np.array(p['scale']);v=v@rot(p['rot']).T+np.array(p['pos'])
        tex=f.replace('.obj','_difusa.jpg')
        col=np.full((len(v),3),int(255*mj.get('color_base',{}).get('r',.8)),np.uint8)
        uv=getattr(m.visual,'uv',None)
        if os.path.exists(tex) and uv is not None:
            im=Image.open(tex).convert('RGB');im.thumbnail((512,512));a=np.asarray(im)
            h,w=a.shape[:2];u=np.clip((uv[:,0]%1.0)*(w-1),0,w-1).astype(int);vv=np.clip((1-(uv[:,1]%1.0))*(h-1),0,h-1).astype(int);col=a[vv,u]
        parts.append((v,np.asarray(m.faces),col))
    b=d+'/base.obj'
    if os.path.exists(b):
        m=trimesh.load(b,force='mesh',process=False);parts.append((np.asarray(m.vertices),np.asarray(m.faces),np.full((len(m.vertices),3),70,np.uint8)))
    return parts
def build(parts,budget):
    V=[];F=[];C=[];o=0
    for v,f,c in parts:V.append(v);F.append(f+o);C.append(c);o+=len(v)
    V=np.vstack(V);F=np.vstack(F);C=np.vstack(C)
    if len(F)>budget:
        pv,pf=fast_simplification.simplify(V.astype(np.float32),F.astype(np.int32),target_reduction=1-budget/len(F))
        tree=cKDTree(V);dd,ii=tree.query(pv,k=3);pc=C[ii].astype(np.float32).mean(axis=1).astype(np.uint8)
        V,F,C=pv,pf,pc
    return V.astype(np.float32),F.astype(np.uint16 if len(V)<65535 else np.uint32),C
def write(path,V,F,C):
    with open(path,'wb') as fh:
        fh.write(struct.pack('<III',len(V),len(F),2 if F.dtype==np.uint16 else 4));fh.write(V.tobytes());fh.write(C.tobytes());fh.write(F.tobytes())
ALL={}
for ad0 in glob.glob(MOD+'/*/*'):
    if os.path.isdir(ad0):
        for f in sorted(os.listdir(ad0)):
            if os.path.isdir(ad0+'/'+f) and os.path.exists(ad0+'/'+f+'/modelo.json'):ALL.setdefault(norm(f.split('__')[0]),[]).append(ad0+'/'+f)
idx={};HQ=json.load(open(OUT+'/hq.json')) if os.path.exists(OUT+'/hq.json') else {}
for nn in sys.argv[1:]:
    jf=glob.glob(ROOT+'/data/%s_*.json'%nn)[0];d=json.load(open(jf));aname=norm(d['name'])
    # carpeta del ejército: la que termine con el nombre del ejército
    cands=[p for p in glob.glob(MOD+'/*/*') if os.path.isdir(p) and norm(os.path.basename(p)).endswith(aname)]
    if not cands:
        allf=[p for p in glob.glob(MOD+'/*/*') if os.path.isdir(p)]
        best=sorted(allf,key=lambda p:-max(sim(os.path.basename(p),d['name']),sim(os.path.basename(p).split(' - ')[-1],re.sub(r'\(.*\)','',d['name']))))[:1]
        if best and max(sim(os.path.basename(best[0]),d['name']),sim(os.path.basename(best[0]).split(' - ')[-1],re.sub(r'\(.*\)','',d['name'])))>=0.34:cands=best
    if not cands:cands=[None]
    ad=cands[0];folders={}
    if ad:
      for f in sorted(os.listdir(ad)):
        if os.path.isdir(ad+'/'+f):folders.setdefault(norm(f.split('__')[0]),[]).append(ad+'/'+f)
    idx[nn]={}
    for u in d['units']:
        k=norm(u['n']);fs=folders.get(k)
        if not fs:
            fs=next((v for kk,v in folders.items() if kk in k or k in kk),None)
        if not fs:
            fs=ALL.get(k) or next((v for kk,v in ALL.items() if kk==k or (len(kk)>5 and (kk in k or k in kk))),None)
        if not fs:
            b=max(folders,key=lambda kk:sim(kk,u['n']),default=None)
            if b and sim(b,u['n'])>=0.5:fs=folders[b]
        if not fs:print(nn,'sin modelo:',u['n']);continue
        d0=fs[0];rel=os.path.relpath(d0,MOD);mj=json.load(open(d0+'/modelo.json'));ps=[]
        for p in mj['piezas']:
            o=p['obj']
            if not os.path.exists(d0+'/'+o):continue
            st=o[:-4];tex=next((st+'_difusa'+e for e in ('.jpg','.png') if os.path.exists(d0+'/'+st+'_difusa'+e)),None);nr=next((st+'_normal'+e for e in ('.jpg','.png') if os.path.exists(d0+'/'+st+'_normal'+e)),None)
            hd=[l for l in open(d0+'/'+o,errors='ignore').read(600).split('\n') if l.startswith('mtllib')]
            gb=1 if hd and re.search(r'earthgrass|terrain base|60mm|40mm|32mm|25mm|base\.mtl',hd[0],re.I) else 0
            ps.append([o,None if gb else tex,nr,[round(x,5) for x in p['pos']],[round(x,4) for x in p['rot']],[round(x,5) for x in p['scale']],gb])
        base='base.obj' if os.path.exists(d0+'/base.obj') else None
        HQ.setdefault(nn,{})[u['n']]={'d':rel,'p':ps,'b':base};print(nn,u['n'],rel)
json.dump(HQ,open(OUT+'/hq.json','w'),separators=(',',':'))
