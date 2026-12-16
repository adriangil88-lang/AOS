# Auditoría frase a frase: reglas vs motor
Leyenda: OK = implementado y comprobado; FIX = estaba mal y se corrigió; PEND = por revisar; N/A = no aplica a juego digital (componentes físicos).
Fuentes: libro (reglas/pNN.txt), FAQ/errata abril 2026 (mandan sobre el libro), glosario, cartas.

## Bloque 1 — Spearhead p55 (Fire and Jade: pre-batalla, despliegue, duración, mazos)
| Frase | Veredicto | Dónde |
|---|---|---|
| 1. Roll-off. El ganador elige quién es atacante y quién defensor | FIX (antes: atacante = J1 fijo) | engine/prebattle.js `prebattle` |
| 2. El atacante elige regiment ability y enhancement; luego el defensor | FIX (antes: elegidos en el menú, sin orden) | prebattle.js |
| 3. El defensor elige el lado del campo: Aqshy o Ghyran | FIX (antes: Aqshy fijo) | prebattle.js → cfg.twist |
| 4. El defensor elige 1 de los mapas de despliegue y qué territorio es de cada jugador | FIX (antes: horizontal fijo, J1 arriba) | prebattle.js setMap (horizontal/diagonal, territorio A/B) |
| 5. El defensor coloca terreno, luego el atacante; cada pieza wholly en territorio propio, >6" de otro terreno, >3" de ambos bordes largos y del territorio enemigo, no sobre objetivos | OK + FIX (distancia exacta a semiplano; medidas reales de pieza; diagonal ya admite las 4 piezas) | terrain.js `rectOk`, SIZE |
| Despliegue: no el del Core; el atacante coloca TODAS sus unidades primero, luego el defensor; cada unidad wholly en territorio propio y >6" del territorio enemigo | OK (distTo exacto; recolocación por huella) | terrain.js `deployUnits` |
| Duración: 4 rondas | OK | turn.js runBattle |
| Preparar mazo: un twist deck del lado elegido; cada jugador su mazo de tácticas, barajados | OK | twists.js initTwists, cards.js initCards |
| Ronda 1: el atacante decide quién juega primero | FIX (antes: atacante siempre primero) | turn.js |
## Pendiente de auditar (en este orden)
- Bloque 2: Spearhead p58-59 (variaciones de habilidades universales), underdog, seizing the initiative, robo/descartes de tácticas, VP.
- Bloque 3: Core — movimiento, disparo, carga, combate, ataques (impactar/herir/salvar), rend, ward, mortales, curación, control de objetivos, coherencia, comandos.
- Bloque 4: glosario y FAQ abril 2026.
- Bloque 5: cartas de táctica (3 mazos) y twists (6 mazos).
- Bloque 6: habilidades de ejército (43 manual/NN.js) frente a cada warscroll.
