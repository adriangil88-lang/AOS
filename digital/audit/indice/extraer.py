# Extrae las frases del reglamento (PDF oficial en documentos/reglas) con página, sección y huella. No guarda el texto completo: huella + primeras palabras.
import fitz,re,json,hashlib,sys,warnings
warnings.filterwarnings('ignore')
PDF=sys.argv[1] if len(sys.argv)>1 else '/home/claude/aos/documentos/reglas/AoS_Reglas_Core_Advanced_Spearhead_67pags.pdf'
d=fitz.open(PDF)
def norm(t):
    t=t.replace('\ufb01','fi').replace('\ufb02','fl').replace('ﬁ ','fi').replace('ﬀ ','ff')
    t=re.sub(r'\s+',' ',t).strip()
    return t
out=[];sec='(inicio)'
SECRE=re.compile(r'^(\d{1,2}\.\d(?:\.\d)?)\s+([A-Z][A-Z \'’&\-/,]+)$')
for pn in range(len(d)):
    page=d[pn];W=page.rect.width
    blocks=[b for b in page.get_text('blocks') if b[6]==0]
    # columnas: bloques cuyo x0 < W*0.5 → izquierda; si no, derecha (los anchos ocupan ambas y se ordenan por y)
    def key(b):
        wide=(b[2]-b[0])>W*0.6
        col=0 if (b[0]<W*0.5) else 1
        return (0 if wide else 1+col, b[1]) if False else (col if not wide else -1, b[1])
    left=[b for b in blocks if (b[2]-b[0])<=W*0.6 and b[0]<W*0.5];right=[b for b in blocks if (b[2]-b[0])<=W*0.6 and b[0]>=W*0.5];wide=[b for b in blocks if (b[2]-b[0])>W*0.6]
    ordered=sorted(wide,key=lambda b:b[1])+sorted(left,key=lambda b:b[1])+sorted(right,key=lambda b:b[1])
    for b in ordered:
        txt=norm(b[4])
        if not txt or len(txt)<3:continue
        for line in b[4].split('\n'):
            l=norm(line)
            m=SECRE.match(l)
            if m:sec=m.group(1)+' '+m.group(2).title()
        # frases
        parts=re.split(r'(?<=[\.\?\!:])\s+(?=[A-Z•“"‘\'(])|\s•\s',txt)
        for s in parts:
            s=s.strip(' •')
            if len(s)<12:continue
            h=hashlib.sha1(re.sub(r'[^a-z0-9]','',s.lower()).encode()).hexdigest()[:12]
            refs=[ (m.group(1).strip(),m.group(2)) for m in re.finditer(r'\(([A-Za-z][A-Za-z ]*?),\s*(\d+(?:\.\d+)*)\)',s)]
            out.append({'p':pn+1,'sec':sec,'h':h,'ini':' '.join(s.split()[:9]),'n':len(s.split()),'ref':[f'{a}|{b}' for a,b in refs],**({'txt':s} if __import__('os').environ.get('AOS_TXT') else {})})
json.dump(out,open(sys.argv[2] if len(sys.argv)>2 else '/home/claude/aos/digital/audit/indice/frases_core.json','w'),ensure_ascii=False)
print(len(out),'frases')
from collections import Counter
c=Counter((x['p']) for x in out);print(sorted(c.items())[:70])
