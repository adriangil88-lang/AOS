# Parches de estado sobre indice_reglas.json: (parte, sección mayor) -> (estado, oráculos, nota). Se aplican en orden; cada ciclo de auditoría añade los suyos.
import json,re,sys
P='audit/indice/indice_reglas.json'
a=json.load(open(P))
PARCHES=[
 ('adv_magia','*',('fuera_alcance',[],'Módulo Magia: Spearhead NO lo usa (p.50: sin unbind, sin miscast, hechizos y rezos como cualquier habilidad); comprobado en oráculo 66')),
 ('core','19',('cubierta',[9,19,67],'Strike-first/last: propiedades de orden sobre elecciones reales (67) + sidebar pile-in (9)')),
 ('core','21',('cubierta',[67],'Heal: reduce daño sin bajar de 0; noHeal')),
 ('core','22',('cubierta',[10,22,67],'Devolver modelos: coherencia 1/2 modelos no devueltos, tope n0, sin solape')),
 ('core','23',('cubierta',[22,26],'Tokens: no son modelos (estado u.tokens aparte de u.models); sin efecto en visibilidad/coherencia')),
 ('core','26',('cubierta',[10,68],'Características aleatorias: se generan al necesitarse; Daño por ataque; modificadores después')),
 ('core','27',('cubierta',[10,68],'Orden de modificadores: fijar→sumar; mínimos; halved redondea abajo (mitad de Move: oráculo 20)')),
 ('core','28',('cubierta',[12,23,25,29,64],'Reglas avanzadas de habilidades, efectos persistentes y Once Per')),
 ('core','29',('cubierta',[68],'Reglas contradictorias: recency')),
 ('core','30',('cubierta',[68,64],'Orden de efectos: activo > rival > neutral')),
 ('core','31',('cubierta',[63,64],'Final de turno: habilidades de fin de turno antes de control y PV')),
 ('core','24',('cubierta',[24,67],'Setting up units/reserva/reemplazo: Lurking Vermintide destruye al final de ronda 3; reemplazo una vez y no sobre reemplazos')),
]
PAG=[
 ((52,52),('cubierta',[55,56,57,58,59,60,69],'Spearhead p.52: terreno (cover, obscuring, unstable) y colocación (oráculo 69)')),
 ((53,53),('cubierta',[2,24,41,67,69],'Spearhead p.53: objetivos (contesting sobre el objetivo), Reinforcements/Call for Reinforcements (24.2)')),
 ((54,55),('no_normativa',[],'Ejemplo ilustrado de una batalla')),
 ((56,56),('cubierta',[7,8,69],'Battleplan Fire and Jade: preparación, despliegue (6"), duración 4 rondas, mazos')),
 ((57,57),('cubierta',[7,41,45,46],'Secuencia de inicio de ronda, twists, tácticas, iniciativa, PV y victoria')),
 ((58,58),('cubierta',[7,41,45,46,69],'Hoja de referencia de Spearhead (resumen de p.51–57)')),
]
for x in a:
    for (p0,p1),(e,o,n) in PAG:
        if p0<=x['p']<=p1 and x['parte'] in('spear_reglas','spear_ref') and x['estado'] in('revisar','cubierta','no_normativa') and not (e=='cubierta' and x['n']<5):
            x['estado']=e;x['orac']=o;x['nota']=n
for x in a:
    m=re.match(r'(\d+)\.',x['sec']);maj=m.group(1) if m else None
    for pt,mj,(e,o,n) in PARCHES:
        if x['parte']==pt and (maj==mj or mj=='*') and x['estado'] in('revisar','cubierta','no_normativa'):
            x['estado']=e;x['orac']=o;x['nota']=n
# Glosario (págs. 60-65): cada entrada acaba con la referencia a su sección; las frases de la entrada heredan la referencia de la siguiente referencia que aparezca (misma entrada).
FR=json.load(open('audit/indice/frases_core.json'))
assert len(FR)==len(a) and all(x['h']==y['h'] for x,y in zip(FR,a))
for x,y in zip(FR,a): y['ref']=x.get('ref',[])
def estado_ref(r):
    nombre,sec=r.split('|');maj=sec.split('.')[0]
    if nombre=='Magic':return('fuera_alcance',[],'Glosario → Magic: módulo no usado en Spearhead (p.50)')
    if nombre=='Army Composition':return('fuera_alcance',[],'Glosario → Army Composition: ejércitos fijos')
    if nombre=='Commands':return('cubierta',[14],'Glosario → Commands (módulo opcional cp.js)')
    if nombre=='Terrain':return('cubierta',[55,56,57,58,59,60],'Glosario → Terrain')
    if nombre=='Battle Tactics':return('cubierta',[4,46],'Glosario → Battle Tactics')
    if nombre=='Core Rules':
        for z in a:
            if z['parte']=='core' and z['sec'].startswith(maj+'.') and z['estado']=='cubierta':return('cubierta',z['orac'],'Glosario → Core '+sec+' ('+z['nota']+')')
        for z in a:
            if z['parte']=='core' and z['sec'].startswith(maj+'.'):return(z['estado'],z['orac'],'Glosario → Core '+sec+' ('+z['nota']+')')
    return None
run=[]
for y in a:
    if y['parte']!='glosario':continue
    run.append(y)
    if y['ref']:
        e=estado_ref(y['ref'][-1])
        if e:
            for z in run:
                if z['estado'] in('revisar',):z['estado'],z['orac'],z['nota']=e
        run=[]
# Cierre de las últimas frases «revisar» (decididas leyendo el texto del glosario)
for y in a:
    if y['estado']!='revisar':continue
    t=y['ini']
    if t.startswith('Cards are discarded face-up'):y['estado'],y['orac'],y['nota']='no_normativa',[],'Física: descartes boca arriba (el motor muestra los descartes)'
    elif t.startswith('Cavalry are fast'):y['estado'],y['orac'],y['nota']='no_normativa',[],'Descripción de palabra clave'
    elif t.startswith('Model’s weapons have +1') or t.startswith('While unit contains any musicians') or t.startswith('Add 1 to the control score of units with'):
        y['estado'],y['orac'],y['nota']='fuera_alcance',[],'Command Models (Champion/Musician/Standard Bearer): módulo avanzado no usado en Spearhead (p.50)'
    elif t.startswith('When setting up a unit, all models') or t.startswith('A unit set up on the battlefield in a'):
        y['estado'],y['orac'],y['nota']='cubierta',[24,67],'Core 24.0: oráculo 67 (unidad colocada no puede usar Move ese turno)'
json.dump(a,open(P,'w'),ensure_ascii=False)
from collections import Counter;print(Counter(x['estado'] for x in a))
