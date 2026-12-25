# Parches de estado sobre indice_reglas.json: (parte, sección mayor) -> (estado, oráculos, nota). Se aplican en orden; cada ciclo de auditoría añade los suyos.
import json,re,sys
P='audit/indice/indice_reglas.json'
a=json.load(open(P))
PARCHES=[
 ('core','19',('cubierta',[9,19,67],'Strike-first/last: propiedades de orden sobre elecciones reales (67) + sidebar pile-in (9)')),
 ('core','21',('cubierta',[67],'Heal: reduce daño sin bajar de 0; noHeal')),
 ('core','22',('cubierta',[10,22,67],'Devolver modelos: coherencia 1/2 modelos no devueltos, tope n0, sin solape')),
 ('core','23',('cubierta',[22,26],'Tokens: no son modelos (estado u.tokens aparte de u.models); sin efecto en visibilidad/coherencia')),
 ('core','24',('cubierta',[24,67],'Setting up units/reserva/reemplazo: Lurking Vermintide destruye al final de ronda 3; reemplazo una vez y no sobre reemplazos')),
]
for x in a:
    m=re.match(r'(\d+)\.',x['sec']);maj=m.group(1) if m else None
    for pt,mj,(e,o,n) in PARCHES:
        if x['parte']==pt and maj==mj and x['estado'] in('revisar','cubierta'):
            x['estado']=e;x['orac']=o;x['nota']=n
json.dump(a,open(P,'w'),ensure_ascii=False)
from collections import Counter;print(Counter(x['estado'] for x in a))
