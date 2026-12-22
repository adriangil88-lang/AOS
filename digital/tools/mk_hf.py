# Mapas de altura (superficie superior) de las piezas de terreno del mod de Spearhead (mallas OBJ de la Workshop), celdas de 0,25", altura en 0,05".
# uso: python3 tools/mk_hf.py <carpeta con los .obj> > engine/terrain_hf.js
import numpy as np,glob,sys,json,base64,os
C=0.25
def load(f):
    V=[];F=[]
    for l in open(f):
        if l.startswith('v '):V.append(list(map(float,l.split()[1:4])))
        elif l.startswith('f '):
            idx=[int(t.split('/')[0])-1 for t in l.split()[1:]]
            for i in range(1,len(idx)-1):F.append((idx[0],idx[i],idx[i+1]))
    return np.array(V),np.array(F)
def hf(f,scale=1.0):
    V,F=load(f);V=V*scale;V[:,1]-=V[:,1].min()
    x0,x1=V[:,0].min(),V[:,0].max();z0,z1=V[:,2].min(),V[:,2].max()
    nx=int(np.ceil((x1-x0)/C)),;nx=nx[0];nz=int(np.ceil((z1-z0)/C))
    H=np.zeros((nz,nx))
    for a,b,c in F:
        P=V[[a,b,c]];xs=P[:,0];zs=P[:,2]
        i0=max(0,int((xs.min()-x0)/C)-0);i1=min(nx-1,int((xs.max()-x0)/C))
        j0=max(0,int((zs.min()-z0)/C));j1=min(nz-1,int((zs.max()-z0)/C))
        d=(P[1,0]-P[0,0])*(P[2,2]-P[0,2])-(P[2,0]-P[0,0])*(P[1,2]-P[0,2])
        for j in range(j0,j1+1):
            for i in range(i0,i1+1):
                px=x0+(i+.5)*C;pz=z0+(j+.5)*C
                if abs(d)<1e-12:continue
                u=((px-P[0,0])*(P[2,2]-P[0,2])-(P[2,0]-P[0,0])*(pz-P[0,2]))/d
                v=((P[1,0]-P[0,0])*(pz-P[0,2])-(px-P[0,0])*(P[1,2]-P[0,2]))/d
                if u>=-1e-9 and v>=-1e-9 and u+v<=1+1e-9:
                    y=P[0,1]+u*(P[1,1]-P[0,1])+v*(P[2,1]-P[0,1])
                    if y>H[j,i]:H[j,i]=y
    q=np.clip(np.round(H/0.05),0,255).astype(np.uint8)
    return {'w':round(float(x1-x0),3),'d':round(float(z1-z0),3),'nx':nx,'nz':nz,'cx':round(float((x0+x1)/2),3),'cz':round(float((z0+z1)/2),3),'h':base64.b64encode(q.tobytes()).decode()}
d=sys.argv[1];out={}
for f in sorted(glob.glob(d+'/*.obj')):
    n=os.path.basename(f).split('_')[0]+'_'+os.path.basename(f).split('_')[1]
    sc=4.65 if 'Crypt' in f else (0.6 if 'Diagonal' in f else 1.0)
    out.setdefault(n,[]).append(hf(f,sc))
print("'use strict';\n// Generado por tools/mk_hf.py a partir de las mallas del mod. Mapas de altura (0,05\") de la superficie superior; celdas de 0,25\"; x=ancho, z=fondo.\nmodule.exports="+json.dumps(out)+";")
