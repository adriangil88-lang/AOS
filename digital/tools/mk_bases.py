#!/usr/bin/env python3
# Peanas REALES de cada unidad: dimensiones del base.obj original del mod (rama `modelos`). Salida engine/bases.json {nombre_unidad:{bx,bz,mm:[x,z]}} (semiejes en pulgadas;
# bx = semieje a lo largo del eje x local de la malla, bz = a lo largo de z local; la miniatura «mira» hacia +z local, como en la vista 3D).
import json,os,sys,numpy as np
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MOD=os.environ.get('MODELOS','/home/claude/aos/modelos')
hq=json.load(open(ROOT+'/ui/models/hq.json'))
EXTRA={('06','Fusil-Major on Ogor War Hulk'):'Grand Alliance Order/Cities of Sigmar - Fusil-Platoon/Fusil-Major on Ogor Warhulk__02',
 ('06','Alchemite War Forger'):'Grand Alliance Order/Cities of Sigmar - Fusil-Platoon/Alchemite Warforger__05',
 ('07','Witch Aelves'):'Grand Alliance Order/Daughters of Khaine - Heartflayer Troupe/Witch Aelf__03',
 ('27','Mantrappers'):'Grand Alliance Destruction/Ogor Mawtribes - Scrapglutt/Gnoblar__01'}
def snap(mm):
    if abs(mm-50.8)<0.05:return 50.8   # peana de 2"
    r=round(mm)
    return float(r) if abs(mm-r)<0.25 else round(mm,1)
def dims(d):
    f=os.path.join(MOD,d,'base.obj')
    if not os.path.exists(f):return None
    V=np.array([[float(x) for x in l.split()[1:4]] for l in open(f) if l.startswith('v ')])
    return snap(np.ptp(V[:,0])*25.4),snap(np.ptp(V[:,2])*25.4)
out={};miss=[]
items=[(nn,u,v['d']) for nn,d in hq.items() for u,v in d.items()]+[(k[0],k[1],v) for k,v in EXTRA.items()]
for nn,u,d in items:
    s=dims(d)
    if not s:miss.append((nn,u));continue
    out.setdefault(u,{'bx':round(s[0]/2/25.4,4),'bz':round(s[1]/2/25.4,4),'mm':list(s),'nn':nn})
json.dump(out,open(ROOT+'/engine/bases.json','w'),indent=0,separators=(',',':'))
print(len(out),'unidades; sin base.obj:',miss)
import collections;print(collections.Counter(tuple(v['mm']) for v in out.values()).most_common())
