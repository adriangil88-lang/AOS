# Habilidades pendientes de sonda individual en el oráculo (generado de DBGS=1; se tachan al cubrirlas)

Formato: ejército|unidad|habilidad|texto (OCR con 's' perdidas)

09|-|Fated Arrival|Your Tzaangor Enlightened unit i  not  et up during the deployment pha e. In tead, from the  econd battle round onward , it can u e thi  ability. Effect: Set up
13|-|Under the Light of the Bad Moon|Declare: Pick a territory (either friendly territory or enemy territory) to be under the Light of the Bad Moon. If both player  can u e thi  ability, the player
23|-|The Infectious Hosts|One of your Pu goyle Blightlord  and one of your Plaguebearer  unit  are not  et up during the deployment pha e. In tead, from the third battle round onward , t
27|-|Better Late Than Never|A unit of Irongut  with 4 model  i  not  et up during the deployment pha e. In tead, in the third battle round, that unit can u e the following ability: LET'S G
29|-|A Proper Ruckus|Effect: All friendly unit  on the battlefield that were not  et up thi  turn are the target  of that ability in tead.
35|-|Sunblood Pack composition|The model  in Sunblood Pack unit are 1 Sunblood and 2 Sauru  Bodyguard. Each model i  armed with Cele tite Weapon . Sunblood Pack unit'  Venomite  are a token. 
35|-|Blessed by the Old Ones|Declare: Your general mu t u e thi  ability if it ha  been de troyed. Roll a dice. Effect: On a 2+, you can  et up a replacement unit with 1 Sunblood model anyw
44|-|Scions of the Storm|Yndra ta and your Annihilator  unit are not  et up during the deployment pha e. In tead, from the third battle round onward , they can u e the following ability
44|Yndrasta, The Celestial Spear|Champion of Sigmar|Effect: Thi  unit ha  WARD (5+) thi  pha e.
44|-|Hawk of the Celestial Skies|Effect: Until the end of the pha e, add 1 to hit roll  for attack  made by friendly unit  while they are wholly within 12" of your general.
45|-|Strike and Fade|Declare: Pick a friendly unit that u ed a FIGHT ability thi  turn and i  within 3" of any terrain feature , then roll a dice. Effect: On a 2+, remove that unit 
45|Tree-Revenants|Martial Memories|Effect: Pick 1 of the following effect  to apply to thi  unit thi  pha e: • Memorie  of War: Add 1 to hit roll  for attack  made by thi  unit. • Memorie  of Pea
45|-|Walkers of the Hidden Paths|Declare: Pick a friendly unit that i  within 3" of any terrain feature  and not in combat. Effect: Remove that unit from the battlefield and  et it up again mor
45|-|Treesong|Declare: Pick a vi ible friendly unit wholly within 12" of your general to be the target, then make a ca ting roll of 2D6. Effect: On a 7+, add 1 to the Rend ch

## Notas de cobertura (v083)
- Fold Reality (09): las cotas de la búsqueda de colocación (>6" y ≤12") se verifican con anillo de enemigos; los mutantes de umbral exacto (>5, ≤13) son equivalentes en la práctica porque la búsqueda en espiral acepta la primera posición válida y no hay un candidato determinista en el borde.
- Companion of the Hunt (11): la condición 'general no en combate' es equivalente a la de g.translate(...,'noCombat'), que ya impide mover desde combate; no distinguible.
- Magmic Tunnels (12): el tope de 'hasta 2 unidades' lo aplica el agente que elige (pickUnits(...,2)); la sonda usa un agente de prueba que devuelve 2, así que el mutante 2→3 es equivalente en la sonda.
- Nightshade Mushroom (13): can() siempre es verdadero porque el propio general está a 0" de sí mismo; el mutante de ≤3→≤4 en can() es equivalente (el filtro de run() sí está probado). Under the Light of the Bad Moon (13) queda pendiente de sonda.
- Grinding Advance (16): el tope de 2 unidades es equivalente si el ejército tiene ≤2 unidades Infernal Cohort. Strike the Gongs (16): la comprobación de gong dentro de run() es equivalente (can() ya la filtra).
Nota v090: Mind Flare `can()` (enemigo en combate con el general) equivalente en la sonda (el harness ejecuta run directamente).
Nota v091: Rapid Relocation can() (FLY) equivalente en la sonda (el harness ejecuta run directamente).
Nota v093: Leap into the Storm — mutante «dEdge+r<=5» y quitar la guarda inCombat son indetectables por muestreo (primer punto válido ya está dentro de 3"; el banco respeta can()). Real: ahora exige estar COMPLETAMENTE a ≤3" (antes solo el borde cercano) y prueba formaciones en línea/columna.
Nota v094: Keep Counting (orden de opciones, equivalente), Unholy Visage (guarda inCombat antes de retreat, equivalente: sin enemigo en combate retreat no mueve). Phantasmal Discorporation >6" verificado con mutación manual (mut.sh no la detectó por un fallo del script).
Nota v095: Spectral Procession probado por Cackling Arrival (llegada >6", ronda>=2); la reserva inicial (1 Bladegheist + 1 Dreadscythe) no se prueba (el banco reinicia reserve).
Nota v100: ejército 32 cubierto (Relentless Discipline/Peerless Cohesion, Refined Creations, Switch Aspects, Helm of Tyranny); Heralds of Nagash pendiente.
Nota v101: ejércitos 32 (Heralds) y 33 cubiertos; arreglo real: Contingent Arrival nunca podía desplegar (formación hexagonal/línea incoherente y punto fijo al borde); mutante '>6→>5' de Contingent Arrival sobrevive (hueco de sonda de distancia).
Nota v102: ejército 34 cubierto (10 mutaciones detectadas).
Nota v103: ejército 35 cubierto salvo Sunblood Pack composition y Blessed by the Old Ones (10 mutaciones detectadas).
Nota v104: ejército 36 cubierto (9/10 mutaciones; sobrevive Gnawhole Ambush >9→>8 por falta de caso de margen).
Nota v105: ejército 37 cubierto (sobrevive Skitterleap >6→>5: falta caso de margen).
Nota v106: ejército 38 y On the Mawpath cubiertos; arreglos reales: Dreaded Arrival y Bellowing Arrival (despliegue en borde con formación completa). Sobreviven por falta de caso de margen: Dreaded Arrival >6, Mark of Tzeentch ≤6.
Nota v107: ejército 39 cubierto (10 mutaciones detectadas).
Nota v108: ejército 40 cubierto (10 mutaciones detectadas); el oráculo admite solo:true (ejército de una unidad) y regName.
Nota v109: ejército 41 cubierto (9/12 mutaciones; sobreviven Swoop Down >6 y Cloud of Bats >6 por falta de caso de margen y Endless Legions territorio porque el agente del juego elige el punto).
Nota v110: ejército 42 cubierto (+ The Rising Dead); sonda halló fallo real (The Rising Dead nunca volvía: 10 esqueletos no caben en 3" con formación por defecto) y arreglado; el oráculo aísla ahora los agentes por partida. Sobreviven por margen/equivalentes: Rising Dead >6, Propelled can 12→13, Soul-drain can sobre cualquier unidad.
Nota v111: ejército 43 cubierto (26/26 mutaciones detectadas tras reforzar). Ajustes de exactitud: Storm Charge y Deliver Judgement ya no exigen más de lo que dice el texto (antes: haber corrido / estar en combate); por defecto se prefiere la unidad útil.
