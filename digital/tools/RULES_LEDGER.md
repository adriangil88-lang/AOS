# Libro de cuentas de la auditoría frase a frase de las REGLAS (Core / Spearhead / FAQ abril 2026)
Cada fila: regla → veredicto → prueba en `tools/oracle5.js`. Las FAQ/erratas de abril 2026 mandan sobre el libro.

| Regla (texto) | Veredicto | Prueba |
|---|---|---|
| Core 25.0 Guarded Hero: HERO (no MONSTER/WAR MACHINE) en combat range de unidad amiga no-HERO: −1 a impactar a disparos contra él | **Corregido (v119)**: no estaba implementado | 25.0a,d–h |
| Core 25.0: si es INFANTRY no puede ser objetivo de disparos hechos por modelos a >12" | **Corregido (v119)** (por modelo, también en el reparto de ataques) | 25.0b,c |
| FAQ 25.0: ignorar Guarded Hero al elegir objetivo no evita el −1 | **Cumple** (el −1 se calcula siempre) | 25.0h |
| Spearhead p59 / Core 14.0 Normal Move y Run: «cannot move into combat during any part of that move» | **Corregido (v119)**: solo se comprobaba la posición final; ahora también el trayecto | 14.0a–c |
| Core 15.3 Pile-in: cada modelo ≤3", no más lejos de la unidad objetivo, sigue en combate con todas las unidades que tenía, coherencia | **Corregido (v119)**: era un desplazamiento rígido sin comprobaciones | 15.3a–g |
| Core 22.0 Devolver/añadir modelos: a ½" de modelos no devueltos en la fase (≥2 si 7+), en combate solo con unidades con las que ya hay combate | **Corregido (v119)** | 22.0a–f |
| Core 6.0 Visibilidad: línea recta desde CUALQUIER punto del modelo observador a CUALQUIER punto del objetivo, sin cortar objetos salvo modelos de la unidad observadora; los modelos (enemigos y amigos de otras unidades) bloquean | **Implementado (v122)** con las alturas y formas reales de las mallas originales del mod (`engine/heights.json`, `tools/mk_heights.py`, `engine/los.js`): mapa de alturas por columna de 0,1" y marcha de la línea cada 0,05" | 6.0-mesh, 6.0a–g |
| FAQ Core 16.0: solo atacan los modelos para los que el objetivo es visible (disparo y combate) | **Implementado (v122)** por modelo en `attack()` y en el reparto de ataques | oracle4 P (partidas) |
| Alturas: 17 unidades (Screamers y Flamers of Tzeentch, Crypt Horrors/Flayers, Spirit Torment, Chainghasts, Dreadscythe Harridans, Dreadblade Harrows, Tyrant, Ironblaster, Leadbelchers, Ogor Gluttons, Mournfang Pack, Beast-skewer Killbow, Gothizzar Harvester, Chaos Lord, Vargheists) | **Aproximadas**: en el mod su malla OBJ es una pieza plana (ficha/proxy; el modelo real viene en un asset bundle que no está en la carpeta). Se usa la miniatura real más parecida del mismo tipo y peana (`approx` en heights.json). Mantrappers: el mod solo tiene fichas → Gnoblar | — |
| Terreno: alturas físicas | **Sin cambio**: solo bloquean los terrenos Obscuring por regla de Spearhead; las alturas de los terrenos del mod no están en los datos | — |
| Habilidades con movimiento propio: Careening Destruction, Fight Another Day, Stalk the Prey, Pulled by the Winds («cannot end that move in combat») | **Ajustado (v120)**: usan «solo acabar» (`noCombatEnd`), no el trayecto | MOV-end |
| Murderlust, Grinding Advance («can move D6"/3"» sin restricción de combate) | **Corregido (v120)**: el motor añadía «no entrar en combate» que el texto no tiene | MOV-free |
| Companion of the Hunt, Redeploy, Predicted Strike («cannot move into/through combat ranges») | **Cumple**: trayecto completo | MOV-path |
| FAQ 7.0: retroceder 3" desde contacto peana-peana ⇒ ya no en combate (combat range estricto <3") | **Corregido (v120)**: el motor usaba ≤3" | 7.0a–c |
| FAQ 15.4 / Core 29.0: FLY cruza combat ranges aunque Normal Move lo prohíba | **Corregido (v121)**: la restricción de trayecto no se aplica a FLY (sí no acabar en combate) | 15.4a |
| FAQ 17.0: críticos con 5+ cuando se necesita 6 para impactar (crítico pero no hit; Crit (Mortal) sí) | **Cumple** | 17.0a–c |
| FAQ 20.0 / Spearhead p59: instancias repetidas de la misma Anti-X no se acumulan; Anti-X distintas sí | **Corregido (v121)**: las repetidas se sumaban | 20.0a–c |
| Core 24.1 reservas Deploy destruidas en la 4ª ronda | **No aplica en Spearhead**: las reservas de los ejércitos tienen su propio texto (verificado por oracle4 bloque X) | — |
| Core Advanced: Commands / puntos de mando (4 por ronda…) | **No aplica**: Spearhead no usa Commands avanzados; los commands salen de las cartas de táctica (spec_02) | — |
| Core 32.2 control de objetivos, 12.0 prioridad/underdog, 31.0 fin de turno, Spearhead p56–58 puntos de victoria | **Revisado contra el código**: cumple (oracle3/4 P cubren VP y rondas) | oracle4 P |
