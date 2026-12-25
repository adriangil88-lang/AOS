# Construye indice_extra.json: estado por frase de las 3 fuentes que el índice principal no cubría (FAQ/erratas abril 2026, Spearhead Reference, Spearhead Doubles).
import json,re
D='/home/claude/aos/documentos/reglas/'
def cargar(f,pdf):
    out=json.load(open(f));
    for x in out:x['pdf']=pdf
    return out
ab=cargar('frases_abril.json','AoS_Actualizaciones_Reglas_Abril_2026.pdf');rf=cargar('frases_ref.json','Spearhead_Reference_2pags.pdf');db=cargar('frases_doubles.json','Spearhead_Doubles_rules.pdf')
def st(x,e,o=None,n=None):x['estado']=e;x['orac']=o or [];
def nota(x,n):x['nota']=n
# ---- Doubles: modo 2v2, no implementado (decisión de diseño: producto 1 contra 1 contra la IA)
for x in db:st(x,'fuera_alcance');nota(x,'Spearhead Doubles (2 contra 2) no implementado: el producto es 1v1 contra la IA')
# ---- Reference (por índice de frase)
R=lambda a,b:range(a,b+1)
mapa=[(R(0,8),['8','69'],'preparación'),(R(10,11),['69'],'despliegue'),([12],['7'],'iniciativa'),(R(13,16),['7','64'],'cartas de táctica'),(R(17,21),['7','64'],'puntos de victoria'),(R(23,29),['7'],'secuencia de ronda'),(R(30,36),['55','57','58','69'],'terreno'),(R(37,41),['67','70'],'Call for Reinforcements'),(R(43,59),['10','70'],'habilidades de arma universales'),(R(64,67),['9','11'],'Normal Move'),(R(70,74),['9'],'Run'),(R(77,81),['9'],'Retreat'),(R(88,91),['2','10'],'Shoot'),(R(94,99),['9','11'],'Charge'),(R(102,106),['9','67'],'Fight')]
for i,x in enumerate(rf):x['estado']='no_normativa';x['orac']=[];x['nota']='encabezado, palabra clave, fase o copyright'
for r,o,t in mapa:
    for i in r:rf[i]['estado']='cubierta';rf[i]['orac']=o;rf[i]['nota']=t
rf[9]['nota']=rf[22]['nota']=rf[83]['nota']='encabezado/copyright'
# ---- Abril: págs 1-5 erratas por ejército; 6-10 FAQ del Core por sección
SEC={'2.2 Dice':['70'],'4.0 Warscrolls':['16','70'],'5.0 Abilities':['12','23','25','29','70'],'5.1 Keywords':['16','26','70'],'5.2 Using Abilities':['12','23','25','29','70'],'5.3 The Rules Of One':['12','29','70'],'6.0 Visibility':['55','56','57','70'],'10.1 Universal Deployment Phase Abilities':['8','69','70'],'12.0 Start Of Battle Round':['7','70'],'14.3 Charge Phase':['9','70'],'15.2 Moving Across Terrain':['9','57','60','70'],'15.4 Flying':['9','11','70'],'16.0 Picking Targets':['2','10','70'],'17.0 The Attack Sequence':['2','10','70'],'18.3 Slain Models':['2','70'],'7.0 Combat Range':['9','70'],'9.1.1 Setting Up Objectives And':['8','69','70'],'9.1.2 Territories':['8','69','70'],'19.0 Strike-First And Strike-Last':['9','19','67','70'],'20.0 Weapon Abilities':['10','70'],'21.0 Healing':['67','70'],'24.0 Setting Up Units':['67','70'],'24.2 Replacement Units':['67','70'],'25.0 Guarded Heroes':['70'],'26.0 Random Characteristics':['70'],'28.0 Advanced Ability Rules':['12','23','25','29','70']}
for x in ab:
    if x['p']<=5:st(x,'cubierta',['16','26']);nota(x,'errata por ejército (datos/composición/habilidades): oráculos 16 y 26; las de reglas sin implementación en Spearhead están en el oráculo 70')
    elif x['sec']=='(inicio)':st(x,'no_normativa');nota(x,'título, pregunta suelta o encabezado de la FAQ')
    else:st(x,'cubierta',SEC[x['sec']]);nota(x,'FAQ '+x['sec'])
json.dump(ab+rf+db,open('indice_extra.json','w'),ensure_ascii=False)
import collections;print(collections.Counter((x['pdf'][:12],x['estado']) for x in ab+rf+db))
