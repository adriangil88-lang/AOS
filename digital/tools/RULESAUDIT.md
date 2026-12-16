# Oráculo de reglas AoS Spearhead (tools/audit.js)
Uso: `node tools/audit.js [partidas] [semilla]` → AUDITORIA.md. Varía ejército, REG/ENH, nivel IA, mazo de tácticas y de giros.
## Cubierto
Modelos ≤ tamaño inicial, daño < salud, tablero, solapes (tras mover/cargar/combatir/disparar/reforzar/devolver modelos), mano ≤3 y 3 cartas en la ronda 1, una vez por batalla, carga acaba ≤½" (según spec), movimiento no acaba en combate, reemplazos (territorio propio, ≤6" del borde, no se reemplaza un reemplazo), control de objetivos (modelo en el círculo de 2", recalculado), PV no negativos, despliegue (territorio propio y >6" del enemigo), terreno (4 piezas, >6" entre sí, >3" de bordes largos, no sobre objetivos), excepciones, partidas lentas.
## Corregido por la auditoría
- pickTarget con unidad nula (ai.js); manual/19 moveOrder sin dest.
- returnModels colocaba modelos solapando: ahora a ≤1" de la unidad, sin solapar, a >½" de enemigos.
- Despliegue: formaciones en filas además de en anillo; muestreo libre si la política no encuentra hueco; terreno siempre 4 piezas.
## Falsos positivos
- INV-HAND en startRound (la mano se roba después): ahora se comprueba en startTurn.
## Pendiente / sin verificar
- INV-DEPLOY residual (~9-18 por 80 partidas): franja de 5" de fondo; el motor loguea «despliegue relajado» cuando una unidad grande no cabe. Verificar mapa real y tamaños de peana.
- Coordenadas de objetivos, tamaños de terreno, nombres de objetivos y reliquias (VERIFICAR).
- Prueba de mutación: radio de contestación 2"→0.5" detectado (INV-CONTROL). Faltan mutaciones de PV de tácticas/giros.
