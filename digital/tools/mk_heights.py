#!/usr/bin/env python3
# Alturas reales de TODAS las miniaturas: mapa de alturas por columna (mín/máx de y) rasterizado desde las mallas ORIGINALES del mod (rama `modelos`).
# Salida: engine/heights.json  {nn:{unidad:{S,c,N,H,lo,hi,src}}}  (pulgadas; y arriba; origen en el centro de la peana; lo/hi uint16 base64 en unidades de 0.01")
import json,os,sys,math,base64,numpy as np
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MOD=os.environ.get('MODELOS','/home/claude/aos/modelos')
hq=json.load(open(ROOT+'/ui/models/hq.json'))
EXTRA={('06','Fusil-Major on Ogor War Hulk'):'Grand Alliance Order/Cities of Sigmar - Fusil-Platoon/Fusil-Major on Ogor Warhulk__02',
 ('06','Alchemite War Forger'):'Grand Alliance Order/Cities of Sigmar - Fusil-Platoon/Alchemite Warforger__05',
 ('07','Witch Aelves'):'Grand Alliance Order/Daughters of Khaine - Heartflayer Troupe/Witch Aelf__03',
 ('27','Mantrappers'):'Grand Alliance Destruction/Ogor Mawtribes - Scrapglutt/Gnoblar__01'}   # Mantrappers: el mod no tiene su miniatura (solo fichas) → aproximado con Gnoblar
APPROX=set()
# En el mod de Spearhead la malla de estas unidades es una peana vacía (marcador). Se usa la miniatura REAL de otro lugar:
#  - exactas: la misma miniatura en otro ejército del mod (Tyrant de Warglutt Marauders) o en el mod de Malkavich (Crypt Flayer, Spirit Torment, Mantrapper Gnoblars)
#  - aproximadas (approx): la miniatura más parecida (mismo cuerpo/escala): Ogor Irongut para Ogor Gluttons y Leadbelchers, Exalted Flamer para Flamers, Exalted Hero of Chaos para Chaos Lord
MAL=os.environ.get('MALK','/home/claude/aos_modelos/modelos_malkavich')
XT=os.environ.get('XTRA','/home/claude/aos_modelos/modelos_extra')  # mallas reales de mods antiguos de Steam (Nighthaunt/Tzeentch/FEC), escala TTS del propio objeto
OVR={('28','Tyrant'):[(MOD,'Grand Alliance Destruction/Ogor Mawtribes - Warglutt Marauders/Tyrant__03')],
 ('11','Crypt Flayers'):[(MAL,'Flesh Eater Courts/Crypt Flayer__01')],
 ('25','Spirit Torment'):[(MAL,'Nighthaunt/Spirit Torment__01')],
 ('27','Mantrappers'):[(MAL,'Ogor Mawtribes/Mantrapper Gnoblars__01'),(MAL,'Ogor Mawtribes/Mantrapper Gnoblars__02')],
 ('28','Ogor Gluttons'):[(MOD,'Grand Alliance Destruction/Ogor Mawtribes - Warglutt Marauders/Irongut__02'),(MOD,'Grand Alliance Destruction/Ogor Mawtribes - Warglutt Marauders/Irongut__07')],
 ('28','Leadbelchers'):[(MOD,'Grand Alliance Destruction/Ogor Mawtribes - Warglutt Marauders/Irongut__08'),(MOD,'Grand Alliance Destruction/Ogor Mawtribes - Warglutt Marauders/Irongut__02')],
 ('08','Flamers of Tzeentch'):[(MAL,'Disciples of Tzeentch/Exalted Flamer of Tzeentch__01')],
 ('38','Chaos Lord'):[(MAL,'Slaves to Darkness/Exalted Hero of Chaos__01')]}
OVR.update({('25','Chainghasts'):[(XT,'Chainghasts__01'),(XT,'Chainghasts__02')],('25','Dreadscythe Harridans'):[(XT,'Dreadscythe Harridans__01'),(XT,'Dreadscythe Harridans__02')],('25','Dreadblade Harrows'):[(XT,'Dreadblade Harrows__01'),(XT,'Dreadblade Harrows__02')],('08','Screamers of Tzeentch'):[(XT,'Screamers of Tzeentch__01'),(XT,'Screamers of Tzeentch__02')],('11','Crypt Horrors'):[(XT,'Crypt Horrors__01')],('33','Gothizzar Harvester'):[(XT,'Gothizzar Harvester__01')],('28','Ironblaster'):[(XT,'Ironblaster__01')],('41','Vargheists'):[(XT,'Vargheists__01'),(XT,'Vargheists__02'),(XT,'Vargheists__03')]})
OVR_APPROX={('28','Ironblaster'):'Gnoblar Scraplauncher (misma caja)',('28','Ogor Gluttons'):'Ogor Irongut',('28','Leadbelchers'):'Ogor Irongut',('08','Flamers of Tzeentch'):'Exalted Flamer of Tzeentch',('38','Chaos Lord'):'Exalted Hero of Chaos'}
def load_obj(f):
    V=[];F=[]
    for l in open(f,errors='ignore'):
        if l.startswith('v '):V.append(l.split()[1:4])
        elif l.startswith('f '):
            ix=[int(t.split('/')[0]) for t in l.split()[1:]]
            for k in range(1,len(ix)-1):F.append((ix[0],ix[k],ix[k+1]))
    V=np.array(V,dtype=np.float64);F=np.array(F,dtype=np.int64)
    F=np.where(F>0,F-1,F+len(V))
    return V,F
def rot_yxz(e):  # grados, orden YXZ como three.js
    x,y,z=[math.radians(a) for a in e]
    cx,sx,cy,sy,cz,sz=math.cos(x),math.sin(x),math.cos(y),math.sin(y),math.cos(z),math.sin(z)
    Rx=np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]]);Ry=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]]);Rz=np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
    return Ry@Rx@Rz
def tris_of(d,root=None):
    root=root or MOD
    mj=json.load(open(os.path.join(root,d,'modelo.json')));T=[]
    for p in mj['piezas']:
        V,F=load_obj(os.path.join(root,d,p['obj']))
        V=V*np.array(p['scale']);V=V@rot_yxz(p['rot']).T+np.array(p['pos']);T.append(V[F])
    if os.path.exists(os.path.join(root,d,'base.obj')):
        V,F=load_obj(os.path.join(root,d,'base.obj'));T.append(V[F])
    return np.concatenate(T)
def raster(T,cell):
    S=math.ceil(max(np.abs(T[:,:,0]).max(),np.abs(T[:,:,2]).max())/cell)*cell;N=int(round(2*S/cell))
    lo=np.full(N*N,65535,np.uint16);hi=np.zeros(N*N,np.uint16)
    e=np.maximum.reduce([np.linalg.norm(T[:,1]-T[:,0],axis=1),np.linalg.norm(T[:,2]-T[:,1],axis=1),np.linalg.norm(T[:,0]-T[:,2],axis=1)])
    n=np.clip(np.ceil(e/(cell/2)).astype(int),1,40)
    for k in np.unique(n):
        sel=T[n==k];
        for i in range(k+1):
            for j in range(k+1-i):
                a=i/k;b=j/k;P=sel[:,0]*(1-a-b)[None] if False else sel[:,0]*(1-a-b)+sel[:,1]*a+sel[:,2]*b
                ix=np.clip(((P[:,0]+S)/cell).astype(int),0,N-1);iz=np.clip(((P[:,2]+S)/cell).astype(int),0,N-1);c=iz*N+ix
                y=np.clip(np.round(P[:,1]*100),0,65534).astype(np.uint16)
                np.minimum.at(lo,c,y);np.maximum.at(hi,c,y)
    lo[hi==0]=0
    return S,N,lo,hi
out={};cnt=0
items=[(nn,u,v['d']) for nn,d in hq.items() for u,v in d.items()]+[(k[0],k[1],v) for k,v in EXTRA.items()]
def variants(d):
    par,leaf=os.path.split(d);pre=leaf.split('__')[0]
    sib=sorted(x for x in os.listdir(os.path.join(MOD,par)) if x.split('__')[0]==pre and os.path.exists(os.path.join(MOD,par,x,'modelo.json')))
    return [os.path.join(par,x) for x in sib]
for nn,u,d in items:
    cands=[]
    for dv in ([None] if (nn,u) in OVR else variants(d)):
        T=None
        if dv is None:
            for rt,dd in OVR[(nn,u)]:
                T=tris_of(dd,rt);cell=0.1
                S,N,lo,hi=raster(T,cell)
                while N>90: cell+=0.05;S,N,lo,hi=raster(T,cell)
                cands.append({'S':round(S,3),'c':round(cell,3),'N':N,'H':int(hi.max()),'lo':base64.b64encode(lo.tobytes()).decode(),'hi':base64.b64encode(hi.tobytes()).decode(),'src':('K:' if rt==MAL else 'X:' if rt==XT else '')+dd})
            continue
        T=tris_of(dv);cell=0.1
        S,N,lo,hi=raster(T,cell)
        while N>90: cell+=0.05;S,N,lo,hi=raster(T,cell)
        cands.append({'S':round(S,3),'c':round(cell,3),'N':N,'H':int(hi.max()),'lo':base64.b64encode(lo.tobytes()).decode(),'hi':base64.b64encode(hi.tobytes()).decode(),'src':dv})
    real=[c for c in cands if c['H']>=60]   # las mallas planas (<0,6") son fichas/proxies del mod, no la miniatura
    use=real or cands;seen=set();vs=[]
    for c in use:
        k=(c['H'],c['S'])
        if k in seen:continue
        seen.add(k);vs.append(c)
        if len(vs)==3:break
    if not real:
        for c in vs:c['flat']=True
    if (nn,u) in OVR_APPROX:
        for c in vs:c['approx']=True;c['like']=OVR_APPROX[(nn,u)]
    out.setdefault(nn,{})[u]=vs;cnt+=1
    print(nn,u,['%.2f'%(c['H']/100) for c in vs],'flat' if not real else '',file=sys.stderr)
# Unidades cuya malla del mod es plana en todas las variantes (proxy/ficha: la miniatura real del mod viene en un asset bundle que no está en la carpeta):
# se aproximan con la miniatura real más parecida del mismo tipo (INFANTRY/CAVALRY/MONSTER/WAR MACHINE/BEAST) y de peana más cercana. Marcadas {"approx":true,"like":"nn unidad"}.
import glob
kw={}
for f in sorted(glob.glob(ROOT+'/data/*_*.json')):
    nn=os.path.basename(f)[:2]
    if not nn.isdigit() or int(nn)<3:continue
    for u in json.load(open(f))['units']:kw[(nn,u['n'])]=u.get('kw',[])
def cls(k):
    for c in ('MONSTER','WAR MACHINE','CAVALRY','BEAST'):
        if c in k:return c
    return 'INFANTRY'
def basesize(d):
    f=os.path.join(MOD,d,'base.obj')
    if not os.path.exists(f):return 0.6
    V,_=load_obj(f);return float(np.abs(V[:,[0,2]]).max())
bs={(nn,u):basesize(d) for nn,u,d in items}
real=[(k,v) for nn,d in out.items() for u,v in d.items() for k in [(nn,u)] if not v[0].get('flat')]
for nn,d in out.items():
    for u,v in d.items():
        if not v[0].get('flat'):continue
        c=cls(kw.get((nn,u),[]));pool=[(abs(bs[k]-bs[(nn,u)]),k,vv) for k,vv in real if cls(kw.get(k,[]))==c]
        pool.sort(key=lambda t:t[0]);_,k2,v2=pool[0]
        out[nn][u]=[{**x,'approx':True,'like':k2[0]+' '+k2[1]} for x in v2]
        print('APROX',nn,u,'~',k2,'H=%.2f'%(v2[0]['H']/100),file=sys.stderr)
json.dump(out,open(ROOT+'/engine/heights.json','w'),separators=(',',':'))
print(cnt,'unidades',os.path.getsize(ROOT+'/engine/heights.json')//1024,'KB')
