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

## Bloque 2 (Spearhead p57-59 / Core 12.0 inicio de ronda)
- Priority roll, empate: Core 12.0 decide quien fue primero la ronda anterior → CORREGIDO (antes se repetía la tirada).
- Orden inicio de ronda: robo de twist → robo de táctica → habilidades Start of Battle Round (primero el jugador activo) → CORREGIDO con prioridades en el bus de eventos.
- Underdog: menos VP, empate ninguno → OK.
- Seizing the Initiative: VERIFICADO con Wahapedia (Spearhead Doubles/Spearhead): quien lo toma no roba cartas salvo que sea el underdog con diferencia de PV >= 5; motor idéntico (turn.js).
- Visibilidad Core 6.0: el motor usa obscuring rectangular y FLY; aceptable. Combate (in combat) exige visibilidad mutua → OK.
- Secuencia de ataque (Core 17.0): 1 sin modificar falla; 6 = crítico; mods hit/wound ±1; save máx +1 sin tope inferior; Rend resta → OK.
- Seizing the Initiative (p57): "no roba" pero el descarte previo sigue permitido → CORREGIDO (cards.js); excepción underdog con ≥5 VP → OK.
- Companion (p58): el motor NO lo aplicaba → CORREGIDO: en `fx()` las armas Companion ignoran modificadores positivos/fijos/flags de habilidades amigas sobre hit/wound/ataques/rend/crit/daño; solo cuentan los negativos.
- CHARGE (p58): termina a ≤½" de unidad enemiga (sin exigir visibilidad) → OK; no tras Run/Retreat → OK.
- Core 18.2 bajas: tras retirar un modelo la unidad debe quedar en un único grupo coherente; si no, se retiran modelos adicionales (cuentan como bajas) → CORREGIDO (`removeModel` prefiere el que mantiene coherencia; `fixCoherence`).
- Ward (18.1): una tirada por punto, solo el valor menor → OK. Retirada: D3 mortales, no acabar en combat range → OK.
- Movimiento (Core 15.1): las unidades se trasladan rígidamente → la coherencia se conserva por construcción → OK.
- Control (Core 32.2): puntuación de unidad = suma de Control de modelos que disputan; mínimo 1 tras modificadores (ctlOf) → CORREGIDO (antes podía ser 0/negativo); control persiste hasta que el rival supere → OK; cada unidad disputa un solo objetivo → OK.
## Bloque 4/5 (FAQ abril 2026 y cartas de táctica)
- Críticos con 5+ sin modificar pero hit fallido: Crit (Mortal) se dispara, 2 Hits/Auto-wound no → OK.
- Strike-first/Strike-last (FAQ 19.0): orden y quién elige el primer Strike-last → OK; Counter-charge 2CP en fase de carga enemiga → OK; modificadores mínimo 1 (Rend a 0) → OK.
- Contesting (FAQ): una unidad no disputa más de 1 objetivo → OK (asigna al más cercano; los círculos de 2" no se solapan).
- PITILESS MURDER: exigía solo "2 unidades con un único objetivo"; la carta pide el MISMO enemigo como objetivo de todos los ataques de 2+ unidades → CORREGIDO.
- MORBID CONSECRATION / THE GRIP OF DEATH: "not wholly within friendly territory" ahora comprueba el círculo completo del objetivo (antes solo el centro) → CORREGIDO.
- TAKE THE FLANKS (bordes cortos) y RAZE (borde largo en territorio enemigo) válidos también en el mapa diagonal (tablero 30×22 con territorios genéricos) → OK.
- Cover / "behind a terrain feature" (FAQ abril 2026, Fire and Jade): antes bastaba que CUALQUIER par de modelos tuviera línea bloqueada; ahora se evalúa por modelo atacante contra su modelo objetivo más cercano → CORREGIDO.
- Tácticas restantes (F&J, S&B, City of Ash) y twists comprobadas contra cartas_*.md: OK salvo las correcciones indicadas.
## Bloque 6 (ejércitos)
- Cobertura por nombre: las 537 habilidades/mejoras/rasgos de los 43 ejércitos están en compiled/abilities.json o citadas en manual/NN.js (0 sin implementar por nombre). 251 'todo' del compilador se resuelven en manual/NN.js (cada bloque cita el texto).
- Errata abril 2026: aplicada a los datos de 18 ejércitos (tools/apply_errata.py). Verificación semántica habilidad por habilidad: PENDIENTE (se hace al tocar cada ejército / con partidas del oráculo).
- Skirmishers (Stormcast, coherency range 2"): `G.coherent` ignoraba `u.coh` → CORREGIDO (usa el rango de la unidad, también al retirar bajas).
- Comprobación mecánica Bloque 6: las 43 `manual/NN.js` se ejecutan sin errores (test_manual); 18 habilidades sin cita literal revisadas a mano: todas implementadas con su texto citado.

## Verificación profunda ejércitos (texto data vs manual/NN.js, palabra por palabra)
- 03 Gore Pilgrims: OK. 04 Fangs of the Blood God: OK (Killing Pounce: 3D6 suma, solo contra la presa). 05 Castelite Company: OK (errata Cavaliers/Cannon/Steelhelms 5+5 coherente). 06 Fusil Platoon: OK.
- 07 Heartflayers: CORREGIDO Blood Rites R3/R4 (Zealot's Rage / Slaughterer's Strength) aplicaban a todos los ataques; ahora solo combat attacks (melee).
- 08 Fluxblade Coven: OK (destiny dice enganchados en g.roll para casting/run/charge/hit/wound/save).
- 09 Warflock: CORREGIDO Destined Quarry (+1 hit solo ataques de combate) y Mutative Aura (solo tiradas de 1 en ataques de combate; evento hitRoll ahora lleva mode).
- 10 Carrion Retainers: OK.
- 11 Charnel Watch: CORREGIDO Delusion of the Knightly Host y of the Hunter (solo ataques de combate).
- 12 Saga Axeband: CORREGIDO Rune of Fury (solo ataques de combate) y límite 'una vez por ronda' por jugador.
- 13 Bad Moon Madmob: OK.
- 14 Snarlpack Huntaz: OK. Companion: las 3 habilidades que lo mencionan expresamente (Great Snarlin' Howl, Frenzied Artillery, Followers of Huanchi) ahora marcan `comp:true` para saltarse la regla general; Frenzied Artillery aplicaba el +3 a la unidad ENEMIGA objetivo de la carga → CORREGIDO (ahora al Scraplauncher).
- 15 Blades of the Lurid Dream: OK.
- 16 Helforge Host: OK.
- 17 Akhelian Tide Guard: OK.
- 18 Soulraid Hunt: Bloodthirsty Predators (Allopex), y en 28 Rhinox Charge y 34 Battle Damaged: son pasivas de la propia warscroll que nombran un arma Companion → marcadas `comp:true` para que la regla general de Companion no las anule. Resto OK.
- 19 Grundstok Trailblazers: OK.
- 20 Skyhammer Task Force: OK. 'Contesting': Spearhead 6.1 (modelo sobre el objetivo) prevalece por ser específica; la errata solo reescribe la definición de Core (ya incluida en el glosario del libro) → sin cambios.
- 21 Glittering Phalanx: OK.
- 22 Hurakan Vanguard: OK.
- 23 Maggotkin (Rotbringers): OK.
- 24 Plague Marauders / Rotbringer Cycle: OK.
- 25 Nighthaunt (Spectral Procession): OK.
- 26 Nighthaunt (Death Stalkers/second army): OK.
- 27 Gutbusters: OK (Frenzied Artillery corregido a la unidad Scraplauncher).
- 28 Ogor Mawtribes: OK.
- 29 Bonesplitterz/Ironjawz (Mighty Destroyers): OK.
- 30 Kruleboyz: OK.
- 31 Flesh-eater Courts/Ossiarch: OK salvo Cold Savagery (explícitamente 'incluidas Companion') → comp:true corregido.
- 32 Ossiarch/Relentless Discipline: OK.
- 33 Ossiarch (Ossiarch Commands): OK.
- 34 Seraphon: Gargantuan Jaws usaba daño mortal (con ward); ahora g.slayModel (nueva mecánica 'modelo eliminado' sin daño/ward); mismo arreglo en 27 It's a Hard Life y 40 Stuff 'Em in Me Bag.
- 35 Seraphon (Sunblood): Savage Bellow 'incluidas Companion' → comp:true. Resto OK (Scaled Protectors no distingue el modelo Sunblood: limitación conocida).
- 36 Skaven: OK.
- 37 Skaven (Pestilens/Skryre): OK.
- 38 Slaves to Darkness: OK (tabla Eye of the Gods verificada contra data).
- 39 Darkoath: OK (Visions of Glory no distingue si el Godspeaker sigue vivo: sin identidad de modelo; limitación conocida).
- 40 Gloomspite? (Gargant): OK (Stuff 'Em ahora con slayModel).
- 41 Soulblight: OK.
- 42 Soulblight Deathrattle: King of Shambling Bones nunca se aplicaba (la palabra clave DEATHRATTLE no está en los datos) → añadida al instalar. 19 Gunhauler Escort: mismo fallo con KHARADRON OVERLORDS → corregido. Barrido de todas las palabras clave de los manual vs datos: sin más huecos.
- 43 Stormcast: Stalwart Defenders exigía solo el centro del objetivo en territorio propio; ahora 'wholly' = círculo completo. Resto OK.
- 44 Stormcast (Yndrasta): OK.
- 45 Sylvaneth: OK. ==> Los 43 ejércitos verificados palabra por palabra (03–45).

## Twists (revisión final)
- Implementadas con datos reales de terreno: SECURED SUPPLY LINES (control de terrain feature según Core 32.3 + FAQ: control score de unidades a ≤3", empate = nadie, no persiste; ward 5+ del underdog) y EQUIVALENT ESCALADES (gran terreno en territorio enemigo). Sin implementar el objeto "Barrel of Emberstone" (efecto no incluido en el texto disponible).
- SIN EFECTO por falta de datos del mapa (reliquias, objetos colocables, carreteras, icono): TAKE THE LAND, DARKENED SKIES, HAUNTED LOCUS, CRUX POINT, STOCKPILING DRIVE, RAPID MANOEUVRES, CURSED TREASURE, WE'LL HAVE THAT! y las tácticas/comandos con reliquias (COMB THE AREA, TAKE WHAT'S THEIRS, MATERIAL GAINS, RIGGED EXPLOSIONS, RACE FOR THE LOOT, FOOL'S GOLD, COVETOUS FRENZY, MOTIVATED BY GREED, PROTECT THE LOOT). Las reglas de reliquias no están en el reglamento Core/Spearhead: están en las cartas de mapa del mod (imágenes).

## Motor exacto: mapas por tablero, reliquias, Icon, Crypt, Unstable (UI v025)
Petición del usuario: «todo exacto frase a frase al 100 %; haz los cambios necesarios en el motor».

### Datos medidos / textos exactos (fuente: mod `mod.json`, imágenes de tablero, mallas OBJ, libro p.52)
- **Objetivos por tablero** (`data_maps.json › boards`): Aqshy, Ghyran, Ossia, Dolorum, Shattered Crossroads, Ashen Bastion; coordenadas medidas sobre las imágenes 9000×6720 (300 px/in) escaladas a 30×22; **radio propio por objetivo** (6.0: «el objetivo es todo el círculo»; disco completo medido: 3,0" F&J, 2,45" Ossia/Dolorum, 3,4" centro Dolorum/junction, 1,9" paneles SC, 2,1" AB). Antes: radio 2 y una sola lista de coordenadas estimadas.
- Nombres Fire and Jade por emblema del libro p.52 (Dracothion = centro; Ignax = fénix; Behemat = calavera; Vulcatrix = dragón; Nagendra = serpiente).
- Reliquias (textos exactos del mod): Inconspicuous Manhole, Ulguan Steel Caltrops, Crate of Aqua Ghyranis, Barrel of Emberstone, Battered Barricade; Icon of Nulahmia (Cover, Inspiring/Veiled Promises, Unstable); Crypt of Blood (Unholy Draught, Cover, Unstable). Huellas y alturas medidas en las mallas del mod.
- Errata abril 2026 Sand and Bone: «si el campo es Ossia, Crypt of Blood en el centro» → `setupCrypt` (antes de colocar el terreno).

### Implementado (engine/relics.js + twists/commands/turn)
- Reliquias con huella, colocación (agente / popup `relicPoint` en humanos), control como terrain feature (Core 32.3: **cada unidad disputa solo 1 terrain feature**, la más cercana ≤3"), `relicCount`.
- Habilidades: Manhole (teleport a territorio propio, >6" de enemigos), Caltrops (obligatoria, D3 mortal a 2+ a unidades que cargaron), Crate (ward 5+ wholly 6"), Barrel (+1 herir), Barricade (no objetivo de disparo wholly 3" salvo atacante a ≤3"), Veiled Promises, Unholy Draught.
- Twists nuevos: TAKE THE LAND, DARKENED SKIES (unidad ficticia control 1), HAUNTED LOCUS, CRUX POINT, STOCKPILING DRIVE, CURSED TREASURE, WE'LL HAVE THAT!, RAPID MANOEUVRES; y las cláusulas de colocación que faltaban en GOT YOUR BACK (Crate), EQUIVALENT ESCALADES (Barrel), ASSASSINATE (Manhole).
- Commands de City of Ash con reliquias: RIGGED EXPLOSIONS, MOTIVATED BY GREED, COVETOUS FRENZY, RACE FOR THE LOOT (la reliquia cuenta como objetivo de carga a ½"), FOOL'S GOLD. Tácticas COMB THE AREA, TAKE WHAT'S THEIRS, MATERIAL GAINS, PROTECT THE LOOT ya evaluables (g.relics existe).
- **UNSTABLE** aplicado a movimiento normal/run/retreat/carga, despliegue, refuerzos, devolver modelos, colocación genérica (`place`).
- **Fallo encontrado y corregido**: las habilidades con `phase:'end'` (End of Your/Any Turn; 9 ejércitos + Veiled Promises) **nunca se ejecutaban** (faltaba `useAbilities('end')`). Ahora se ejecutan antes de puntuar.
- Fallo corregido: los twists cuyo nombre lleva paréntesis (Survivor's Grief «con errata…») no se encontraban en la tabla → sin efecto. Ahora normalizado.
- Fallo corregido: Slaangor «Slaughter at Any Cost» (dest indefinido → excepción).
- Colocación de terreno: 800 reintentos (el mapa diagonal de Ossia con Crypt solo cabe en ~4 % de los intentos).
- Oráculo (`tools/audit.js`): radios de objetivo, INV-UNSTABLE, INV-RELIC, INV-BARRICADE, carga contra reliquia.

### Lo que NO se puede dar por exacto con los archivos disponibles (INFERIDO, documentado)
1. **Hoja del battleplan City of Ash / mapas de despliegue de Sand and Bone y City of Ash**: no está en ningún texto. Se usan los mismos territorios horizontal/diagonal; reliquia inicial genérica (1 por jugador, wholly en su territorio) para «the relic placed in enemy territory at the start of the battle».
2. **Reglas de colocación de reliquias**: no hay texto; se copian las condiciones de Haunted Locus (>3" de terrain features y unidades, sin tocar objetivo).
3. **Nombres de objetivos Sand and Bone / City of Ash** (Dais of Blood, Dais of the Necropolis, Ghal Maraz, Twin-Tailed Comet): asignados por emblema (marcados `nameInferred`).
4. **Carreteras de Shattered Crossroads**: dos franjas de 4" giradas 14,5° (medidas a ojo sobre la imagen).
5. **Altura por zonas** de las mallas: Unstable se aplica a toda la huella del elemento.
6. Las decisiones de colocación de reliquias por la IA son aleatorias (aún sin autoaprendizaje).

### Identidad de modelo (Sunblood / Godspeaker)
No se modela la identidad por modelo: el motor retira siempre antes otros modelos (el dueño protegería al líder), así que Scaled Protectors y Visions of Glory se mantienen mientras la unidad viva. Es exacto salvo que un jugador quisiera sacrificar al líder o una regla obligue a retirarlo; la elección de bajas no se pregunta al jugador en ninguna parte del motor (pendiente general, no solo de estas dos).


## Actualización: datos oficiales de City of Ash (sustituyen las inferencias anteriores)
Fuentes: Wahapedia (reglas City of Ash), FAQ abril 2026 (9.1.1), script Lua del mod (REALM_DIAGONAL, zoneSetByRealm) y medición de las imágenes de tablero (50 px/pulgada).
- Reliquias de inicio fijas por tablero (Ashen Bastion: Barricade/Manhole; Shattered Crossroads: Barrel/Crate), elegidas por el defensor, colocadas en el territorio propio; colocación: a >3" de enemigos y >6" de otras reliquias.
- Objetivos con su forma real (círculo, rectángulos rotados, rectángulo "ruina", glorieta circular); control por distancia a la forma.
- 2 ruinas grandes (Cover + Unstable, sin Obscuring) sobre la esquina de un objetivo rectangular; objetivos fortificados dan Cover.
- Diagonal del campo según reino (Sand and Bone / Ashen Bastion: tl-br).
- Selector de battlepack en el menú (mazo y lados del campo).
Siguen inferidos: correspondencia nombre de objetivo↔emblema, ancho/ángulo de carreteras (medidos de la imagen), huellas de las ruinas como cajas alineadas, Sand and Bone sin verificar contra su página oficial.

## Verificación de objetivos de Fire and Jade y Sand and Bone (16-dic)
La página oficial de Sand and Bone no da posiciones de objetivos (están impresas en el tablero). Superpuestos los círculos del motor sobre las 4 imágenes (Aqshy, Ghyran, Ossia, Dolorum): coinciden con los discos impresos (Ossia 4 objetivos; Dolorum 5, el central grande r=3,4"). Reglas de colocación de terreno de Sand and Bone (1 grande + 1 pequeño por jugador, >6" de otro terreno, >3" de bordes largos y de territorio enemigo, no sobre objetivo, Obscuring solo en grande) coinciden con el motor.

## Implementado el 16-dic (pendientes cerrados)
- **Elección de bajas (Core 18.2)**: el propietario elige qué modelo es baja. Humano: popup + toque sobre el modelo en 3D (botón «Automático» para el resto de bajas del mismo ataque); IA: decisión de autoaprendizaje (`pickCasualty`, aprende junto con las demás decisiones). También al restaurar la coherencia (modelos adicionales retirados).
- **Identidad de modelo**: `m.role`. Sunblood Pack = 1 Sunblood + 2 Saurus Bodyguard (Scaled Protectors e ignorar el primer daño dependen de que la unidad *incluya* un Sunblood); Darkoath Savagers = 1 Godspeaker (Visions of Glory solo si incluye Godspeaker). Aro dorado en 3D para modelos con función propia. La unidad de reemplazo de Blessed by the Old Ones es 1 Sunblood.
- **Nombres de objetivos de City of Ash**: verificados contra los emblemas impresos (martillo = Ghal Maraz, «S» con cola doble = Twin-Tailed Comet, rueda = Great Wheel, estrella = High Star) sobre ambos tableros.
- **Carreteras y glorieta** de Shattered Crossroads dibujadas en 3D (franjas de 4" recortadas al tablero + disco de la glorieta).
- **Solo vista 3D**: eliminada la vista 2D.

## Más datos oficiales (16-dic, tarde)
- Objetivos de Sand and Bone: Dolorum 5 (central de 7", resto de 5"), Ossia 4 (todos de 5") — Goonhammer review; radios corregidos a 2,5" y 3,5" (antes 2,45/3,4 medidos de la imagen). Nombres Dais of Blood / Dais of the Necropolis: siguen asignados por emblema (cráneo con corona de espinas = Blood, cráneo osiarca = Necropolis; mismo emblema en ambos tableros), ninguna fuente los ubica.
- La IA coloca reliquias e icono por autoaprendizaje (`relicPoint`: elige entre candidatos legales según cercanía a objetivos, profundidad en su territorio, distancia al enemigo y centralidad).

## Segundo oráculo independiente (16-dic) — `tools/oracle2.js`
Método distinto de `tools/audit.js`: calcula analíticamente (desde spec_01_core.md y los perfiles JSON, sin reutilizar código del motor) el daño esperado de cada arma de los 43 ejércitos (Ataques, Impacto, Herida, Salvación con 1 sin modificar siempre falla, Rend, Daño con dados, Crit Mortal/2 Hits/Auto-wound, Anti-X +1 Rend) con 1 y 3 modelos y Salvación 3+/5+, y lo contrasta con el motor por test estadístico (5σ). Además: datos JSON vs unidad del motor (movimiento, salud, salvación, control, ward, rangos, tamaños), RNG (chi² d6/d3, medias de expresiones), estructura de partida (4 rondas, 2 turnos por ronda, orden de fases, disparo/carga en su fase, Counter-charge), contabilidad de PV por turno (objetivos 1/≥2/más que el rival + tácticas + giro), salud máxima y unidades sin modelos.
- Resultado: 1.122 pruebas de arma y 172 unidades revisadas sin discrepancias; prueba de mutación (Crit Mortal +1) detectada con 72 violaciones.
- **Fallo real hallado y corregido:** Blissbarb Archers (Blades of the Lurid Dream) tenía `models` como texto y `count_units`, por lo que aparecían unidades con 0 modelos. Ahora `unit_sizes:[6,5]` (5 arqueros + 1 Blissbrew Homunculus; otra unidad de 5).
- Falsos positivos del oráculo (ajustados): tirada de carga con 1D6–3D6 según efectos; Counter-charge en turno ajeno; "Perfect Strike" con perfil textual.
- Omitido: 22 armas con Charge/Anti-charge (dependen del contexto) o perfil textual; las cubre `tools/audit.js` y las pruebas por ejército.

## Revisión frase a frase (16-dic, tarde) — hallazgos y correcciones
- **Core 16.0 «split the attacks between eligible targets as you wish»**: el motor mandaba todos los ataques de una unidad a UN objetivo. Nuevo `engine/split.js`: los Ataques se generan una vez por modelo y arma, cada modelo solo puede atacar a objetivos a su alcance (combat range / Range del arma), se reparten entre objetivos (jugador: popups; IA: autoaprendizaje `split1:`/`splitfrac:`), todos los ataques se hacen (los que solo alcanzan a un objetivo son obligatorios) y se resuelve unidad por unidad (17.0). Probado: conservación exacta de ataques.
- **03 Gore Pilgrims**: faltaban las 4 mejoras (Resanguination, The Crimson Plate, Headhunter, Unholy Flames) → implementadas (Headhunter fuerza el objetivo: «all attacks must target that enemy HERO»).
- **04 Fangs**: The Scent of Blood también daba +1 a disparos (solo «combat attacks») → corregido; Sustained by Gore contaba disparos y mortales de habilidades (solo «combat attacks») → ahora usa afterFight del general; Savagery Upon Savagery comparaba mal Ataques aleatorios (2D6→2) y exigía «más que todas» (el texto dice «any … any») → media del dado y lectura literal; Stalk the Prey: la presa en reserva ya no cuenta como «on the battlefield».
- **05 Castelite Company**: Glimmering no hacía nada (marca sin consumidor) → `rerollHook` ahora aplica «1 re-roll por fase» al general (decisión del dueño).
- **16 Helforge**: Scroll of Petrification: `noAbilities` no tenía consumidor → ahora el general no puede Move/Shoot/Charge/Fight/habilidades de unidad ni ser elegido por habilidades amigas.
- **Armas compartidas entre unidades** (`makeUnit` compartía el array de armas de la warscroll: Blood-Drenched y otras mutaciones afectaban a todas las unidades iguales y a partidas posteriores) → copia por unidad.
- **Unidades de reemplazo (Core 24.2)** no recibían los efectos de preparación de su warscroll/regimiento/rasgos → `replayInstall` repite el instalador del ejército limitado a la unidad nueva (sin registrar eventos otra vez) y conserva las armas de inicio de batalla.
- Cobertura por nombre: 537/537 habilidades citadas en manual/NN.js (antes 4 de 03 no lo estaban aunque el compilador las tenía: `compiled/abilities.json` NO se carga en ejecución).

## Revisión frase a frase (16-dic, noche): ejércitos 06–20
- 06 Mark Targets usa `_tgtLog` (objetivos reales con ataques repartidos); Blazing Weapons y 07 Doomfire usan `g.cast`; Adept Tactician reinstala habilidades con `replayInstall`.
- 08 Transient Forms mide 9" desde el modelo caído; regla de dados del destino: una tirada sustituida no recibe modificadores ni repeticiones (salvo Rend).
- 10 Noble Deeds contabiliza por `afterFight`.
- 12 Runas: una unidad de refuerzo/reemplazo que llega con la runa activa la recibe («your units»).
- 16 Ruinous Bombardment: objetivos reales de los ataques repartidos (`_tgtLog`), y los objetivos adicionales los elige el dueño (antes los elegía el rival).
- 19 Propeller Downdraught también afecta a unidades enemigas de reemplazo; Bewilderblast Rounds exige daño de ESA unidad, no de cualquier Thunderers.
- 20 Timed Charges: la retirada es opcional («can»).
- Revisados sin cambios: 13, 14, 15, 17, 18.

## Revisión frase a frase (16-dic, noche II): ejércitos 21–33
- Efectos pasivos sobre unidades ENEMIGAS (22 Scattered to the Winds, 24 Cycle of Corruption, 25 Harrowing Shrieks, 29 You Messin'?, 30 Noisy Racke, 19 Propeller Downdraught) ahora también alcanzan a unidades enemigas que llegan por Call for Reinforcements (evento `reinforced`).
- 25 Thrashing Desperation: «contests an objective» usa la geometría real del objetivo (`objDist`), no un radio fijo. 
- 31 Bone-deep Savagery: «If it can move into combat, it must» — si hay un enemigo alcanzable con 3" de movimiento, el destino se fuerza hacia él.
- 32 Helm of Tyranny: la limitación «una vez por batalla» es por jugador (antes compartía bandera global).
- Revisados sin cambios: 21, 23, 26, 27, 28, 33.

## Revisión frase a frase (16-dic, noche III): ejércitos 34–45 (fin de la pasada)
- 39 Oaths of Darkness: el juramento estaba desconectado del sistema de cartas (los eventos usan `player`, no `owner`). Ahora `cards.js` aparta la carta cumplida (`g.aside[p]`, no cuenta para las 3 cartas de la mano), `commands.js` permite usar su command desde ahí y se descarta al usarlo; el juramento se limpia al inicio del turno siguiente (después de puntuar). Prueba: 114 juramentos, 13–15 cumplidos en 30 partidas.
- 39 Fell Ritualist: implementado en `drawCards` (roba 1 extra y devuelve 1 al fondo del mazo si el general está en el campo). 66 usos en 30 partidas.
- 35 Sun Acolytes: «if this unit has no Sun Acolytes, it has a maximum control score of 1» (`ctlMax`).
- 34/35/38/40/43/44/45: «contesting an objective» usa `objDist` (círculo o rectángulo) en lugar de radio fijo; 43 Stalwart Defenders usa `objOutline` para «wholly within friendly territory».
- 36 Warpstone Charm y otros efectos sobre enemigos alcanzan a refuerzos enemigos.
- 41 Skeleton Legion: «Your Combat Phase» (solo propio), antes también en el turno rival.
- Revisados sin cambios: 37, 38, 40, 42, 44, 45.
- Pasada completa 03–45 terminada.

## Oráculo 2 ampliado (16-dic)
- Nuevos bloques en `tools/oracle2.js`: **DESTINO** (los dados del destino cuentan como sin modificar en hit/wound/save: +1/−1 no los alteran; 6 es crítico; 1 nunca acierta), **SPLIT** (120 reparticiones entre 2 objetivos: ataques generados = asignados + perdidos, ninguno asignado fuera de alcance, ninguno obligatorio perdido, `_tgtLog` completo), **CARTAS** (conservación de cartas por jugador, sin duplicados, mano ≤3 al empezar la ronda, táctica puntuada va al descarte, juramento cumplido queda apartado y no en el descarte, máximo 1 apartada).
- Pruebas de mutación: romper el destino, el reparto obligatorio o el apartado de juramentos hace saltar el oráculo. Sin mutación: 0 violaciones en 800 pruebas × varias semillas.

## Tercer oráculo (16-dic) — `tools/oracle3.js` (uso: `node tools/oracle3.js [semilla] [partidas]`)
Independiente de `audit.js` y `oracle2.js`. Bloques: **(T)** temporización de las 248 habilidades activas del JSON (fase, «Your/Any/Enemy», «Once Per Battle» con y sin «(Army)») frente al registro del motor; **(C)** armas con Charge (+1 Damage) / Anti-charge (+1 Rend); **(P)** pasivas con texto plantilla (ward, coherencia, dados de carga, control, strike-first…) y **(M)** pasivas que modifican ataques, probadas con ataques reales contra expectativa por enumeración de dados; **(D)** despacho («Your/Any/Enemy», «Once Per Phase/Battle», `can()`); **(G)** partidas IA vs IA con geometría propia: velocidad de normal/run/retreat, no terminar en combate, coherencia, solapes y tablero, cargas (tirada, ≤½", tras correr/retirarse), disparo (alcance, Shoot in Combat), pile-in ≤3", control de objetivos recalculado (con enumeración de asignaciones) y fase/quién/límites de cada habilidad usada.
**Fallos reales hallados y corregidos:**
- Habilidades de unidad «Enemy … Phase» (15 Slaughter at Any Cost, 19 Cloudweaving Skyfarers) **nunca se ejecutaban** (el despacho las saltaba); `can()` de unidad nunca se evaluaba. Corregido en `dispatch.js`.
- «Any … Phase» ejecutadas solo en el turno propio: 04 Stalk the Prey, 05 Devastating Charge, 11 Holy Blades of Bone (`who:'any'`).
- «Once Per Phase» se podía usar antes y después de las cargas (06 Pulverising Girth): el límite por fase ya no depende de la ventana pre/post.
- **Coherencia (Core 15.1)**: las formaciones de ≥7 modelos (y las cuadrículas con fila final de 1) no cumplían «≥2 modelos a ≤½»; `formation()` usa ahora retícula hexagonal coherente (1–40 modelos, probado).
- **Modelos devueltos** (Return slain model): se colocaban hasta a 1" (fuera de coherencia) y podían quedar en combate sin estarlo; ahora entran en coherencia y solo en combate si su unidad ya lo estaba.
- **Retirada** sin destino legal: terminaba dentro del combat range enemigo tras infligir mortales; ahora la habilidad no puede usarse si no hay destino legal (se prueban 17 direcciones).
- La repetición de tirada de carga no emitía el evento (Frenzied Artillery y el oráculo veían la tirada vieja): emite `chargeRoll` de nuevo.
- **Control de objetivos (Core 32.2)**: cada unidad que disputa 2+ objetivos elige UNO (el jugador activo primero, luego el rival; humano: popup, IA: autoaprendizaje); antes se asignaba siempre el más cercano.
**Interpretaciones resueltas con la fuente oficial:**
- 27 Frenzied Artillery: el texto oficial (April 2026, Warhammer Community/Wahapedia) dice literalmente «add 3 the Attacks characteristic of the target's Companion weapons»; no hay «target» definido (la habilidad no tiene Declare); se aplica a las armas Companion del Scraplauncher que carga (Rhinox's Sharp Horns, A 2→5). Una repetición de la tirada sustituye el efecto anterior.
- 37 Skitterleap: «the following movement phase» = la fase de movimiento que sigue a esta fase de héroe (mismo turno), no la de la ronda siguiente.
**Pruebas de mutación detectadas:** despacho «Enemy», retirada sin comprobar destino.
**Cobertura y límites honestos:** 248 habilidades activas comprobadas en temporización y límites; 45 pasivas con ataques/valores reales; ~170 pasivas y las habilidades activas con efectos condicionales complejos (declaraciones con objetivos, efectos de estado entre fases, cartas twist/command) siguen verificadas solo por la auditoría manual frase a frase y las partidas de `audit.js`; el oráculo no las prueba una a una.

## Oráculo 3 — bloque de EFECTOS de habilidades activas (16-dic)
- Ejecuta `run()` de cada habilidad activa elegible ~1500 veces contra un objetivo ficticio y compara la media con la esperanza analítica leída del TEXTO (umbral de tirada, D3/D6/D3+1, un dado por miniatura, STRIKE-FIRST/LAST y WARD con tirada), con caso «condición cumplida» y «condición no cumplida» (alcance/carga/combate).
- Cubiertas: 51 habilidades (mortales con tirada, mortales directos, dados por miniatura, curación a sí mismo, estados STRIKE/WARD). Mutaciones detectadas: Cleansing Fires (5+→4+) y Overripe Death's Heads (4+→3+).
- Falsos positivos corregidos en el oráculo (no en el motor): estado no reiniciado entre iteraciones, curación de unidad amiga, efectos diferidos (Mutative Aura), «within N" of them», tirada previa en dados por miniatura.
- SIN sondeo aún (~300 habilidades activas): efectos con objetivos declarados complejos, fichas/tokens, movimiento/colocación, devolver miniaturas, modificadores condicionales, cartas twist/tactic/command. Siguen verificadas por la auditoría manual y las partidas `audit.js`.

### Oráculo 3 — Commands (16-dic, tarde)
- Bloque (K): para las 33 cartas Command de `cartas_*.md` compara la cabecera «Command (…)» (fase, lado, End of Any Turn, Reaction ATTACK/SHOOT/CHARGE/RETREAT) con la ventana `w` del motor, en ambos sentidos (faltantes y sobrantes) y comandos implementados sin carta. Resultado: 33/33 coinciden. Mutación (STAND GUARD enemy→any) detectada. `Game.CMD` exportado para ello.
- `tools/audit.js` INV-CONTROL: el cálculo «unidad disputa el objetivo más cercano» era anterior a la regla 32.2; ahora se omite cuando una unidad toca ≥2 objetivos (esos casos los enumera oracle3 con todas las asignaciones posibles). Era falso positivo del auditor, no del motor.
- Aún sin sondeo de EFECTO: los efectos de los 33 commands, las cartas tactic (condiciones de puntuación) y twist, y ~300 habilidades activas complejas.

### Oráculo 3 — condiciones de cartas Tactic (16-dic)
- Revisión frase a frase de las 36 cartas Tactic (F&J, Sand and Bone, City of Ash) contra `T` en `engine/cards.js`: sin discrepancias de texto.
- Bloque (T2): 3600 comparaciones motor vs evaluador independiente escrito desde el texto (estados aleatorios, posiciones sesgadas cerca de los umbrales de 3" y del centro) para TAKE THE FLANKS, RAID, RAZE, HOLD THE CENTRE, WAR OF ATTRITION, DO NOT WAVER, ATTACK ON TWO FRONTS, CUT OFF THE HEAD (1ª rama) y DIG TWO GRAVES. Mutaciones detectadas: HOLD THE CENTRE ≥2→≥1, DO NOT WAVER sin «ninguna destruida», WAR OF ATTRITION «más»→«igual o más». Mutante de RAZE (3"→4" en el 2º predicado) equivalente con unidades en fila: no detectable.
- Sin sondeo automático: tácticas con reliquias/objetivos con nombre/terreno grande (cubiertas por revisión de texto), efectos de los Commands y las cartas Twist.

### Oráculo 3 — efectos de Commands (16-dic)
- Revisión frase a frase de los 33 Commands. **Fallos reales del motor encontrados y corregidos:**
  1. AURA OF ENDING nunca podía usarse: `g.touchObj` no existía (el `can` lo comprobaba y devolvía siempre falso). Definido `P.touchObj` (modelo dentro del rango del objetivo, igual que el control 32.2).
  2. GO DOWN FIGHTING infligía el mortal al instante y también ante ataques a distancia. Texto: «combat attack … after the FIGHT ability has been resolved». Ahora solo ataques cuerpo a cuerpo (el evento `saveRoll` lleva `mode`) y los mortales se aplican al terminar la FIGHT del atacante.
- Bloque (K2): INSPIRING PRESENCE, TERRIFYING ASSAULT, DETERMINED EFFORT, AURA OF ENDING, RIGGED EXPLOSIONS (enemigas y propias), MOTIVATED BY GREED, RISE TO THE CHALLENGE, SCROLL OF ARCANE BOLT y GO DOWN FIGHTING ejecutados 3000 veces contra la esperanza del texto. Mutaciones detectadas: AURA 4+→3+, GO DOWN FIGHTING sin comprobar «melee».
- Pendiente de sondeo de efecto: SPEED OF DEATH, FRANTIC SCRAMBLE, COUNTER-CHARGE, FINAL BREATH/LAST-DITCH EFFORT, CALL REINFORCEMENTS, FALL BACK AND RALLY, RE-FORM THE LINE, REDEPLOY, SLIP AWAY, RACE FOR THE LOOT, FOOL'S GOLD, MONUMENT OF LIVING BONE, reacciones STEEL DEFENCE/FIGHT TO THE LAST/TRANSLUCENT FLESH/GO TO GROUND/FORWARD TO VICTORY, y las cartas Twist.

### Oráculo 3 — Commands restantes (16-dic)
- Bloque (K3): FALL BACK AND RALLY (5+ por baja), RE-FORM THE LINE (sin daño: retorno; con daño: cura 5+ por punto), FINAL BREATH/LAST-DITCH (Health combinada ≤4 / 1 modelo con Health−4 de daño, a >6" de enemigos), CALL REINFORCEMENTS (D3), SPEED OF DEATH (>6" de todo enemigo, mismos modelos, coherencia), FRANTIC SCRAMBLE (3", usa los 3"), SLIP AWAY (5", no acaba en combate), REDEPLOY (≤D6", nunca en combate) y las reacciones STEEL DEFENCE, FIGHT TO THE LAST, TRANSLUCENT FLESH y GO TO GROUND con ataques reales (g.attack + applyDamage) contra la esperanza analítica. Sin violaciones; mutaciones detectadas: FALL BACK 5+→4+, FIGHT TO THE LAST 5+→6+, FINAL BREATH floor(4/hp)→floor(5/hp), SLIP AWAY 5"→6".
- Nota de método: `g.attack` devuelve el pool previo a la salvación de protección (ward); el ward se aplica en `applyDamage`. Las sondas con ward usan ambos.
- Sin sondeo de efecto: COUNTER-CHARGE, FORWARD TO VICTORY, STAND GUARD/PREPARED RIPOSTE (STRIKE-FIRST, ya cubiertos en partidas), UNLEASH BLOODLUST, GRIND THEM TO DUST, MONUMENT OF LIVING BONE, RACE FOR THE LOOT, FOOL'S GOLD, COVETOUS FRENZY, cartas Twist y ~300 habilidades activas complejas.

### Oráculo 3 — cartas Twist (16-dic)
- Revisión frase a frase de las twists de `engine/twists.js` contra `cartas_*.md`. **Fallos reales corregidos:**
  1. RING OF FIRE infligía D3 mortales a TODAS las unidades al final de cada turno; el texto dice «each unit that has any models on it» (el objetivo elegido). Ahora solo a las unidades con algún modelo sobre ese objetivo.
  2. UNCOMPROMISING INVASION decidía «not wholly within their territory» con el centro del objetivo; ahora usa el contorno completo (un objetivo a caballo de la frontera cuenta como no wholly within).
  3. AGGRESSIVE VALUATION y STAGING POSTS: la tirada del underdog para forzar al rival es opcional («can roll»); ahora se pregunta al agente (`decide`) en vez de tirar siempre.
- Bloque (W): 4753 comprobaciones motor vs evaluador independiente (estados aleatorios, objetivos cerca de la frontera de territorios) para LET THE BLOOD FLOW, MOUNT THE ATTACK, BANISH YOUR FEARS, RECLAIM AQSHY, DISCIPLINED CONQUEST, STAGING POSTS, LIFESPRING, UNCOMPROMISING INVASION, A TIMELY EXIT y el daño de RING OF FIRE. Mutaciones detectadas (ring a todas las unidades; centro del objetivo).
- Sin sondeo de efecto automático: twists con reliquias/terreno/carreteras/objetos colocables, WREATHED IN SMOKE, INVINCIBLE REDOUBTS (texto de «Dissent in the Ranks» cortado en el OCR), efectos de ward/ctl/wound/save por ronda (cubiertos por revisión de texto y partidas).

### Oráculo 3 — Commands (resto) (16-dic)
- **Fallo real corregido:** MONUMENT OF LIVING BONE (errata abril 2026) creaba un objetivo circular de 2" en el centro de un terreno elegido al azar. Texto: «pick a terrain feature within friendly territory … the target is also treated as an objective for the rest of the turn». Ahora el jugador elige el terreno (agente), basta que alguna parte esté en su territorio (no «wholly»), y el objetivo es la huella rectangular del terreno; desaparece al acabar el turno.
- Sondas nuevas: UNLEASH BLOODLUST (+1 Ataques cuerpo a cuerpo y control máximo 1), COVETOUS FRENZY (+1 impactar solo a ≤3" de la reliquia), GRIND THEM TO DUST (D3 mortales una sola vez tras la 1ª lucha + STRIKE-LAST), FOOL'S GOLD (>3" de enemigos, >6" de otras reliquias), MONUMENT. Mutaciones detectadas (huella→círculo, +1→+0, D3→D6, 3"→9").
- Sin sondeo de efecto: COUNTER-CHARGE, FORWARD TO VICTORY, RACE FOR THE LOOT (necesitan carga completa), efectos por ronda de twists (wound/save/ward/ctl) y ~300 habilidades activas complejas.

### Oráculo 3 — familia «Heal» de habilidades activas (16-dic)
- El sondeo de efectos cubre ahora las curaciones simples («Heal (D3/D6/2D3/n) your general / this unit / that unit», con o sin tirada previa y con objetivo amigo elegido por el agente): se ponen 50 puntos de daño en todas las unidades propias y se mide lo curado frente a P(tirada)·media. Mutación (Blood-river Chalice 2D3→D3) detectada. Falso positivo descartado: Vile Transference (la curación depende de dados por la Health del objetivo; no es una curación simple).
- Resumen de cobertura de EFECTO de habilidades activas (345 únicas): ~56 sondeadas con ejecución real. Siguen solo con auditoría manual/partidas: devolver miniaturas (23), movimiento/colocación (58), modificadores condicionales (69), WARD/STRIKE con condiciones (≈25), el resto «otros» (65), y los mortales con condiciones especiales.

### Oráculo 3 — familia «return models» (16-dic)
- Sonda de EFECTO para «return [up to] D3/D6/n slain models to this/that/the target unit» (con o sin tirada previa) y «roll a dice for each slain model … for each N+, return 1»: 12 modelos de plantilla con 6 caídos, unidades separadas para que la recolocación tenga sitio, media medida frente a la esperanza del texto. Sin violaciones; mutaciones detectadas (Seething Swarm D3→D6, Leave No Duardin Behind 4+→3+). Cobertura de efectos de habilidades activas: 60 casos con ejecución real.
- Descartadas por no ser simples (siguen con auditoría manual): devolver con condición de distancia/estado («If this unit is within 8" of your general»), por puntos (noble deeds, bone-tithe), «each friendly unit», y las que combinan retorno con otros efectos.

### Oráculo 3 — familias «Move» (16-dic)
- Sondas de EFECTO nuevas: (a) «add N" to the target's Move characteristic» con/sin tirada (Imperious Commander 3+, Unstoppable Commander 2+…): suma de fx `move` frente a P(tirada)·N; (b) «can move D6"/2D6"/n"» con restricciones del tipo «cannot end that move in combat» (Predicted Strike, Stalk the Prey…): desplazamiento medio frente a la esperanza del dado, con destino lejano y sin enemigos cerca. Las unidades se colocan en anillo alrededor del general (el rango «wholly within 12"» se cumple) y se desmarcan de reserva (algunas unidades de ejército arrancan en reserva y la sonda anterior las ignoraba: p. ej. Mortek Guard).
- Mutaciones detectadas: Imperious Commander +2→+3, Predicted Strike D6→D3. 64 casos de efecto probados con ejecución real.
- Siguen solo con auditoría manual: movimientos con condiciones (cargar antes, quarry, daño recibido), «Normal Move como si fuera tu movimiento» (cubierto por la sonda de movimiento de partidas), set-up/teletransportes con reglas propias, modificadores condicionales y WARD/STRIKE condicionados.

## Oráculo 3 — Set-up / teletransportes (aos-v045)
`setupOracle`: para ~80 habilidades que "quitan y vuelven a colocar" o colocan desde reserva, se leen del texto las restricciones (más de N" de enemigos, wholly en territorio, within N" de un borde / esquina / del general) y se verifica sobre colocaciones reales (25 iteraciones por habilidad, posiciones aleatorias de enemigos): distancia, coherencia, dentro del tablero, mismo número de modelos. Mutación Skitterleap 6"→3" detectada. Límite: no cubre las que dependen de estado previo (unidades destruidas, túneles) ni "no puede usar MOVE".

## Oráculo 3 — Modificadores de tirada de habilidades activas (aos-v046)
`modFxOracle`: ejecuta las habilidades activas cuyo Effect (sin «Pick 1») dice «Add/Subtract N to/from hit|wound|save rolls» y compara los fx creados (clave, signo, magnitud) con el texto. Solo ~5 habilidades entran en esta forma simple (el resto son condicionales, ya cubiertas por el motor con `cond` y por la auditoría manual). Mutación Glare of Frazzlegit −1→+1 detectada. Límite: no verifica las condiciones `cond` de cada fx.

## Oráculo 3 — COUNTER-CHARGE y FORWARD TO VICTORY (aos-v047)
Probabilidad real de cargar (2D6 ≥ distancia−0,3") con cargas a 6/8/10 contra la analítica: COUNTER-CHARGE = p; FORWARD TO VICTORY = 1−(1−p)² (una sola repetición). Fallo real hallado y corregido: el fx `rerollCharge` de FORWARD TO VICTORY no se consumía (faltaba `once:true`), permitiendo repeticiones posteriores en el mismo turno. Mutaciones (quitar `once`, repetir con 1D6) detectadas. Pendiente: RACE FOR THE LOOT (acabar carga a ½" de la reliquia), WARD/STRIKE condicionales y efectos de twists por ronda.

## Oráculo 3 — Twists con efecto por ronda sobre tiradas (aos-v048)
`twistRoundOracle`: ataques reales (2500 por caso) contra la analítica para WREATHED IN SMOKE (solo 6 naturales aciertan contra unidades que disputan el objetivo), CO-ORDINATED BOMBARDMENT (−1 a impactar al rival del underdog mientras disputa) y GOT YOUR BACK (+1 salvación a ≤3" de otra unidad amiga), con casos «cumple» y «no cumple» (amigo a 4,5" no da bonus). Mutaciones detectadas: Bombardment −1→0, Got Your Back 3"→6", Wreathed 6→5+. Sin cubrir aún: TAKE THE LAND (+1 herir del underdog, necesita terreno grande), INVINCIBLE REDOUBTS, RACE FOR THE LOOT, WARD/STRIKE condicionales.

## Oráculo 3 — INVINCIBLE REDOUBTS y TAKE THE LAND (aos-v049)
INVINCIBLE REDOUBTS: unidades de 2 modelos colocadas dentro, a caballo y fuera del territorio; Precision Strike (STRIKE-FIRST) y Dissent in the Ranks (STRIKE-LAST) solo con TODOS los modelos wholly en territorio. Mutaciones every→some detectadas (ambas). Nota: el texto de Dissent está truncado en el OCR; el motor usa el territorio de la propia unidad enemiga (incertidumbre abierta). TAKE THE LAND: +1 a herir del underdog solo contra unidades a ≤3" de terreno grande (8 combinaciones underdog/cerca/grande con ataques reales); mutación «cualquier terreno» detectada. Pendiente: RACE FOR THE LOOT, WARD/STRIKE condicionales.

## Oráculo 3 — RACE FOR THE LOOT (aos-v050)
Cargas reales a una reliquia (necesita 6 y 8): probabilidad 2D6 ≥ distancia−0,3" y distancia final ≤½" de la reliquia. Mutación (reliquia no válida como objetivo de carga) detectada. Pendiente: WARD/STRIKE condicionales (~25 habilidades) y el resto de la lista de «Qué no cubre».

## Oráculo 3 — Pasivas condicionales de WARD / STRIKE (aos-v051)
`wardStrikeOracle`: 4 plantillas con condición cumplida y NO cumplida sobre el motor real: «STRIKE-FIRST si cargó» (Brute Ragerz, For Sigmar Charge!, filtro por keyword), «general WARD mientras está a ≤1" de esta unidad» (Drawn to War), «mientras el general está (wholly) en rango de combate, ambos WARD» (Duty Unto Death, Guardians, Guardians of the King…) y WARD por ronda (Hallucinogenic Fungus Brew). 7 habilidades cubiertas. Mutaciones detectadas: Drawn to War 1"→3", Hallucinogenic ronda 2→3. Sin cubrir: las que dependen de fichas/DPP/otros estados (Staying Useful, Daemonic Resilience, Temple Guardians con INFANTRY en rango, Wolfgit Retinue con Snarlboss, Blood-woken Runes) y el resto de pasivas sin plantilla.

## Oráculo 3 — WARD condicionales (resto) (aos-v052)
Añadidas 3 plantillas a `wardStrikeOracle`: Temple Guardians (general + INFANTRY a ≤3" del general; INFANTRY a 4,5" y no-INFANTRY sin ward), I Got Dis, Boss (Snarlboss a ≤3"), Blood-woken Runes (ward 5+ solo a la unidad que usó FIGHT). Total 10 habilidades. Mutaciones Temple Guardians 3"→6" y Blood-woken 5+→4+ detectadas. Sin cubrir: Staying Useful (fichas) y Daemonic Resilience (DPP), pasivas sin plantilla.

## Oráculo 3 — Daemonic Resilience (aos-v053)
Con 0/1/2/3 DPP: ward null/6+/5+/5+ y «ignorar el primer punto de daño de cada fase» solo con 3 DPP, comprobado también con daño real (`applyDamage`). Mutaciones (umbral 2→3 DPP; no restar el primer punto) detectadas. Sin cubrir: Staying Useful (fichas) y pasivas sin plantilla.

## Oráculo 3 — Pasivas «Add N to the Rend…» y Control del general (aos-v054)
`rendPassiveOracle`: 15 comprobaciones con ataques reales (2500 por caso, condición cumplida y NO cumplida: «si cargó», «wholly within 12" del general») para Heirloom Blade, Blade of Realities, Mark of Khorne, Frenzied Fervour, Impaling Charge, Fuelled by Revenge, Eternal Conflagration, Way of the Cresting Wave; incluye el bonus de armas con Charge (+1 Damage/Rend). Control del general (Trophy Skulls) comprobado. Mutaciones detectadas: Impaling Charge +1→+2, Frenzied Fervour sin condición de carga. Falso positivo del oráculo corregido (Charge +1 Damage). Sin cubrir aún: Health del general (Massive Bulk), Move del general (Longstrider), resto de pasivas por familias (Attacks/Damage/Crit/Ignore…).

## Oráculo 3 — Pasivas por familia (aos-v055)
`familyPassiveOracle` (11 comprobaciones): Whirlwind of Destruction (+1 Attacks si cargó), Sweeping Blows (+1 Damage vs MONSTER, Lanmari), Lightning Strikes (+1 Damage vs ≥5 modelos), Long-planned Strike (Crit 2 Hits solo wholly en territorio enemigo) con ataques reales, condición sí/no; Massive Bulk (Health +2), Longstrider (Move 8) y Talisman of Obsidian (ignorar primer punto de daño). Mutaciones detectadas: Massive Bulk +3, Longstrider 9", Talisman sin fx, Long-planned territorio propio, Sweeping Blows contra otro keyword. Falsos positivos del oráculo corregidos (Anti-INFANTRY del objetivo; alcance de melee con varios modelos). Sin cubrir: Feeding Frenzy (puntos de hazañas), Bloodthirsty Predators, Staying Useful, Bred for Toughness y el resto (~119 pasivas son descripciones de rasgo sin efecto directo).

## Oráculo 3 — Pasivas con estado (aos-v056)
`statePassiveOracle` (10 comprobaciones sobre el motor): Bloodthirsty Predators (+1 Attacks solo a Ferocious Bite, dentro de 6" de enemigos dañados o con bajas ese turno; casos a 4"/8", sin daño, bajas de otro turno), Feeding Frenzy (+1 Attacks melee wholly a ≤12" de un HEROE con 6 puntos de hazañas; 5 puntos o 14" → 0) y Bred for Toughness (Health +1 a Ironblaster y Mournfang Pack). Mutaciones detectadas: 6"→9", deeds ≥6→≥5, +1→+2. Sin cubrir: Staying Useful (fichas), habilidades «other» y mortales con condiciones; las ~119 pasivas restantes son descripciones de rasgo sin efecto numérico directo.

## Oráculo 3 — Daño mortal por dados / ronda (aos-v057)
`mortalFamilyOracle` (8 comprobaciones, 2500 ejecuciones cada una sobre el motor real): Daemonheart (mortales = nº de ronda, rondas 1–4), Pestilent Breath (1 mortal por 5+ por modelo), Shield Bash (1 mortal por 6, solo modelos a ≤3"), Biovoltaic Blast (4-5 → 1, 6+ → D3, +1 a cada dado si el objetivo tiene más modelos). Mutaciones detectadas: Pestilent 5+→4+, Shield Bash 6→5+, Biovoltaic D3→D6, y sin el +1 por más modelos. Listado de lo no sondeado por `abilityEffectOracle` (288 habilidades únicas): 135 «otras», 42 de movimiento, 31 mortales (resto con condiciones de estado: «pasó por encima», terreno/leeward…), 29 ward/strike, 22 modificadores, 15 retorno de modelos, 14 curación. Nota: parte del texto de datos tiene OCR dañado («u e», «thi » = «use», «this»); no afecta al motor (implementado leyendo el texto original) pero conviene limpiar.

## Oráculo 3 — Concesiones de «Normal Move» (aos-v058)
`normalMoveOracle` (5 habilidades, 1500 ejecuciones cada una): Expert Trackers, Slaughter at Any Cost (solo con daño recibido ese turno), Cloudweaving Skyfarers (3+ → 2/3), Instinctive Commander (3+ → 2/3), Always Three Clawsteps Ahead; frecuencia de mover vs esperada y distancia ≤ Move de la unidad. Mutación Cloudweaving 3+→4+ detectada. No cubre el caso «sin daño» de Slaughter ni Ancient Strategist (no implementada con esta forma), movimientos de 3" fijos (Companion of the Hunt, Grinding Advance, Mighty Destroyers, Bone-deep Savagery), Speed of Hysh, Putrefied Ground ni Deathmarch.

## Oráculo 3 — Efectos de Move/control de héroe (aos-v059)
`moveFxOracle`: Deathmarch (+1" Move y +3 control a un no-HERO, 200 repeticiones), Putrefied Ground (−1 Move y −1 run solo a enemigos), Speed of Hysh (duplica Move con casting 2D6 ≥5, p=30/36 sobre 1500 ejecuciones), Mighty Destroyers y Bone-deep Savagery (mover hasta 3" exactos). Mutaciones detectadas: Deathmarch +3→+2, Putrefied run −1→0, Speed of Hysh 5+→6+. Sin cubrir: Companion of the Hunt, Grinding Advance, Rune of Relentless Zeal, Relentless Discipline y el resto de grupos (retorno de modelos y curación condicionados, ward/strike activas, «otras»).

## Oráculo 3 — Retorno de modelos y curación con condiciones (aos-v060)
`returnHealOracle` (7 casos, 2000 ejecuciones cada uno): Frenzied Devotion (D3 a ≤8" del general; a 9,5" → 0), Dutiful Souls (D3 si INFANTRY, 1 si no), Endless Swarm (Heal D3), Beacon of Nagashizzar (1 modelo a cada unidad), Skeleton Legion (cada 6 devuelve 1). Mutaciones detectadas: Dutiful Souls 1→2, Frenzied 8"→12", Skeleton 6→5+. Observación: Frenzied Devotion devuelve modelos siempre («you can return»): la decisión opcional no pasa por el agente; devolver modelos es estrictamente beneficioso, pero queda anotado por la norma de decisiones opcionales. Sin cubrir: Soul Stealer, Delicious Morsels, Ley Lines, Soulfire Ring, Blubbergrub, Horn of Grimnir, Dazzling Radiance, Reknit Construct, Banner of the Reforged, Verdurous Harmony, Repair Construct, Delusion of the Great Feast y el resto de grupos.

## v061 — Curación y retorno (2ª parte) + Frenzied Devotion como decisión
- Oráculo: Soul Stealer (D3 si el general está en combate), Soulfire Ring (D6 si el general mató modelos), Delicious Morsels (1 a CAVALRY a ≤3" del general), Horn of Grimnir (3+ por unidad con bajas, general fuera de combate). Mutaciones detectadas (D3→D6, D6→D3, 3"→6", 3+→2+).
- Motor: «you can return» de Frenzied Devotion pasa ahora por `ag.decide` (decisión del jugador/IA, no automática).
- Pendiente: Ley Lines, Blubbergrub, Dazzling Radiance, Reknit/Repair Construct, Banner of the Reforged, Verdurous Harmony, Delusion of the Great Feast; ward/strike activas y modificadores restantes; «otras».

## v062 — Curación y retorno (3ª parte)
- Oráculo: Dazzling Radiance (general colocado este turno; 1 modelo por unidad a ≤12"; caso negativo sin colocación) y Repair Construct (tirada 4+ por ficha de hueso a Mortek Guard a ≤6"; caso a 8" sin efecto). Mutaciones detectadas (+2 modelos, condición de turno, 6"→12", 4+→5+).
- Pendiente: Ley Lines, Blubbergrub, Reknit Construct (orden + lanzamiento), Banner of the Reforged, Verdurous Harmony (conjuro), Delusion of the Great Feast; ward/strike activas, modificadores restantes, «otras».

## v063 — Curación (4ª parte)
- Oráculo: Blubbergrub (D6 a Ironblaster/Mournfang a ≤3" del general; caso a 4,5" sin efecto) y Ley Lines (1 a unidades a ≤3" de terreno; caso a 4,5" sin efecto). Mutaciones detectadas (D6→D3, 3"→6", +1→+2).
- Pendiente: Reknit Construct (orden), Banner of the Reforged, Verdurous Harmony (conjuro), Delusion of the Great Feast; ward/strike activas, modificadores, «otras».

## v064 — Curación (5ª parte)
- Oráculo: Banner of the Reforged (cura D3 a unidad completamente a ≤12"; caso fuera sin efecto). Mutaciones detectadas (D3→D6, 12"→24"). El bono de control +3 hasta el siguiente turno NO se verifica (efecto acumulativo en la sonda).
- Auditoría 20 partidas semilla 7021: sin violaciones de invariantes.
- Pendiente: Reknit Construct (orden), Verdurous Harmony (conjuro), Delusion of the Great Feast; ward/strike activas, modificadores, «otras».

## v065 — Curación (6ª parte)
- Oráculo: Reknit Construct (cura D3 a unidad dañada completamente a ≤12" fuera de combate; si no tiene daño devuelve floor(D3/hp) modelos; a >12" sin efecto; consume 1 PC) y Verdurous Harmony (conjuro 7+ ⇒ P=21/36, devuelve 1 modelo a unidad no Tree-Revenants; el caso Tree-Revenants D3 no se prueba). Mutaciones detectadas (cast 8+, 12"→6", D3→D6, hp+1).
- Pendiente: Delusion of the Great Feast; ward/strike activas (29), modificadores (22), «otras» (135).

## v066 — Curación (7ª parte, cierre)
- Oráculo: Delusion of the Great Feast (si se cree la Delusion: SERFS devuelve D3; resto cura 1; con otra Delusion sin efecto). Mutaciones detectadas (D3→D6, cura 2, sin condición). Con esto queda cubierta toda la curación/retorno planificada salvo Verdurous Harmony para Tree-Revenants (D3) y el bono de control del Banner.
- Auditoría 20 partidas semilla 7023: sin violaciones de invariantes.
- Pendiente: ward/strike activas (29), modificadores (22), «otras» (135).

## v067 — Concesión de efectos (ward / salvación / ataques / tirada de ward)
- Nuevo bloque T (`grantFxOracle`, 15 comprobaciones): Blessing of Khaine (+1 tirada de ward), Knight of Shrouds Discorporate (WARD 5+ a ≤9"), Plant the Icon (WARD 5+ a ≤12"), Scroll of Petrification (WARD 2+ y sin habilidades), Mork's Eye Pebble (WARD 5+ solo fase de disparo y a ≤12"), Discorporate de regimiento (2+ ⇒ +1 salvación), Get Stuck In, Ladz! (2+ ⇒ +1 Ataques solo cuerpo a cuerpo, ≤12"), Protection of Hysh (conjuro 7+ ⇒ WARD 5+). Mutaciones detectadas en las 10 probadas (valor, distancia, probabilidad, condición de fase).
- No cubierto aquí: Flask of Stonehorn Blood (oncePerBattle interno a la partida), Raiders' Resolve, Shield of Fate, Rune of Fiery Determination, Consecrate the Land, Gardener of Nurgle, Scroll… (siguiente tanda).

## v068 — Concesión de efectos (2ª parte, +19 comprobaciones; total bloque T = 34)
- Nuevas: Raiders' Resolve (3+ ⇒ +1 salvación, completamente a ≤3"), Kunnin' as a Snarlfang (+1 Perforación solo melé, completamente a ≤12" del portador), Gift of Febrile Frenzy (+1 Ataques melé, ≤7"), Captured Soul Energy (3+ ⇒ +1 herir melé, ≤12"), Another Link in the Chain (3+ con +1 si hay Spirit Torment ≤12"; +1 impactar melé), Veteran Hunter (+1 Perforación melé solo contra el objetivo elegido, enemigo ≤12"), Rain of Scrap (−1 impactar a enemigo marcado), The Spear of Asphoren (+1 carga, solo unidad fuera de combate), Death Stalkers (ronda 1: +1 Perforación melé del dueño contra el enemigo marcado).
- Mutaciones detectadas: umbrales de dado, distancias (3"→6", 12"→24", 7"→12"), condición de melé, bono de Spirit Torment, objetivo concreto, −1→−2, +1→+2, ronda 1.
- Falso negativo corregido en el propio oráculo: el caso negativo de Raiders' Resolve ahora busca la distancia exacta donde deja de ser «completamente a ≤3"» (la función de la ficha mide cada modelo contra el modelo más cercano).
- No cubierto aquí: Shield of Fate, Heads Must Roll, Unholy Flames, Well Provisioned, Choirmaster, Mark Targets, Destined Quarry, Bewilderblast Rounds, Celestium-burst Bomblets, Deranged Transformation, Sound the Pursuit!, Flask of Stonehorn Blood.

## v069 — Concesión de efectos (3ª parte, +18 comprobaciones; total bloque T = 52)
- Nuevas: Shield of Fate (conjuro 6+ ⇒ WARD 6+, o +1 tirada de ward si ya tenía ward; completamente a ≤18"), Deranged Transformation (6+ ⇒ +2 Movimiento y +1 herir, ≤18"), Sound the Pursuit! (6+ ⇒ conservar la carga, ≤12"), All-out Slaughter (+1 Ataques melé, ≤12", no a sí mismo), Gestalt Sorcery (6+ ⇒ +1 Perforación solo Sorcerous Bolts), Celestium-burst Bomblets (3+ ⇒ sin tiradas de ward; solo enemigo en combate con el general), Mark Targets (+1 impactar solo disparos contra el objetivo marcado), Destined Quarry (+1 impactar solo melé contra el marcado), Bewilderblast Rounds (−D6 control, media 3,5).
- 15 mutaciones detectadas (umbral de conjuro, valor de ward, distancias, +2→+3, condición de modo/arma/objetivo, D6→D3).
- No cubierto aquí: Heads Must Roll, Unholy Flames, Well Provisioned, Choirmaster, Flask of Stonehorn Blood, Blood Rites, Savagery Upon Savagery.

## v070 — Concesión de efectos (4ª parte, +7; total bloque T = 59)
- Nuevas: Heads Must Roll (3 puntos de diezmo gastados, +1 Perforación melé; con 2 no se puede), Unholy Flames (4+ ⇒ +1 Perforación melé, completamente a ≤16"), Well Provisioned (3+ ⇒ +1 herir solo disparos, unidad no HERO), Choirmaster (+1 Daño solo disparos contra el enemigo visible a ≤6" del general).
- 8 mutaciones detectadas (gasto 3→2, umbral 3→2, 4+→5+, sin condición de arma/modo/objetivo, 6"→12").
- No cubierto: Flask of Stonehorn Blood, Blood Rites, Savagery Upon Savagery y las «otras» restantes.

## v071 — Concesión de efectos (5ª parte, +13; total bloque T = 72)
- Nuevas: Favoured of Khorne (inicio de turno, 2+ ⇒ 1 punto de diezmo), Twisted Mirror (4+ ⇒ −1 salvación, enemigo a ≤9" del general), Darkness of the Soul (3+ ⇒ −D6 control, ≤12"), Sceptre of Domination (5+ ⇒ ataca el último, enemigos en combate con el general), Rousing Oration (5+ por unidad completamente a ≤12" ⇒ +1 hecho noble), Netters (2+ ⇒ −1 impactar, solo INFANTRY en combate), Biovoltaic Barrier (3+ ⇒ −1 Ataques).
- 11 mutaciones detectadas (umbrales, −1→−2, distancias, D6→D3, filtro INFANTRY). Rousing Oration: caso negativo reforzado para distinguir 12" de 24".
- Pendiente: Flask of Stonehorn Blood, Blood Rites, Savagery Upon Savagery y el resto de «otras» (movimientos, mortales con estado, fichas, efectos de ronda).

## v072 — Mortales con estado, retorno y marcas (6ª parte, +17; total bloque T = 89)
- Nuevas: Furious Bites (D3 mortales a la presa solo si está en combate con el general), Cacophonic Choir (conjuro 6+, coro D6 > Control del enemigo, D3 mortales a ≤6"), Slashing Fins (4+ por modelo que pasó, solo si pasó este turno), Boing! Boing! Boing!, Relentless Attackers (1 mortal por modelo a ≤3" si D6 > Salud, solo INFANTRY; daño medido con un espía sobre `g.mortal`), Hurricane Winds (3+ ⇒ ataca el último, enemigo marcado), Victory Feast (cura D6 si mató modelos este turno), Ritual of the Creeping Mist (3+ ⇒ −1 herir contra la unidad, ≤12").
- 14 mutaciones detectadas (D3→D6, condiciones de combate/turno, umbrales, ≤6"→12", Control < vs ≤, D6>Salud vs ≥). Relentless Attackers: distancia 3"→6" solo se detectó tras colocar al enemigo para que parte de los modelos queden a más de 3".
- Pendiente: Flask of Stonehorn Blood, Blood Rites, Savagery Upon Savagery, Great Snarlin' Howl (arma Companion), Lifted Debris, Corruption of the Land, Decisive Commander, Glimpse the Future y el resto de «otras».

## v073 — Sotavento / Montar el huracán (7ª parte, +13; total bloque T = 102)
- Nuevas: Pulled by the Winds (mueve D6" hacia el borde de sotavento, comprobado en los 4 bordes; después el sotavento rota en sentido horario top→right→bottom→left), Wind Whisperer (cambia el sotavento al borde elegido), Roaring Headwind (efecto de movimiento hacia el sotavento propio), Lifted Debris (dados = ronda, 3+ ⇒ 1 mortal; solo enemigos más cerca del sotavento que el terreno grande propio; rota el sotavento; sin objetivo válido no se usa).
- Mutaciones detectadas: orden de bordes, D6+1, signo en cada borde, sin rotación, 3+→4+, comparación de distancia, borde del efecto de Headwind.
- No cubierto: Gale Force (reacción con decisión del jugador), Storm Brewing (elección al inicio), Great Snarlin' Howl, Corruption of the Land, Decisive Commander, Glimpse the Future, Flask of Stonehorn Blood, Blood Rites, Savagery Upon Savagery, llegadas desde reserva.

## v074 — Corruption of the Land, Glimpse the Future, Decisive Commander (+7; total bloque T = 110)
- Nuevas: Corruption of the Land (fin de turno propio, enemigos a ≤3" del terreno elegido, 4+ ⇒ D3 mortales), Glimpse the Future (conjuro 7+ añade un dado del destino, solo con <6 dados; valor D6), Decisive Commander (2+, Steelhelms completamente a ≤12" ⇒ On Your Feet! devuelve D3; caso «solo en parte» con distancia adaptativa).
- Mutaciones detectadas: 4+→3+, D3→D6, conjuro 7+→6+, límite de 6 dados, valor del dado, D3→D6, 2+→3+, «completamente»→«alguno». Corruption of the Land: el cambio 3"→6" solo se detecta si se aplica a la vez en la lista de terrenos candidatos y en el reparto del daño (mutaciones por separado son equivalentes).
- Ayuda de la sonda corregida: `slain` ya no recoloca la unidad (conservaba mal las posiciones).
- No cubierto: Gale Force, Storm Brewing, Great Snarlin' Howl (arma Companion), Consecrate the Land, Gardener of Nurgle, Ironweld Discipline, Cycle of Corruption, Flask of Stonehorn Blood, Blood Rites, Savagery Upon Savagery, llegadas desde reserva.

## v075 — Objetivos consagrado / desecrado (+9; total bloque T = 119)
- Nuevas: Consecrate the Land (objetivo controlado y no disputado, 3+ ⇒ consagrado; WARD 6+ solo mientras se dispute un objetivo consagrado propio) y Gardener of Nurgle (general disputando objetivo sin enemigos, 3+ ⇒ desecrado; WARD 4+ solo mientras se dispute). Casos negativos: objetivo del rival, enemigo disputando, objetivo consagrado/desecrado pero unidad lejos.
- 9 mutaciones detectadas (umbral, control, disputa, valor de ward, condición de tocar el objetivo).
- Ayuda de la sonda: las fx permanentes de la carga del ejército (`until:'battle'`) se conservan entre iteraciones (línea base por unidad).
- No cubierto: Gale Force, Storm Brewing, Great Snarlin' Howl, Ironweld Discipline, Cycle of Corruption, Flask of Stonehorn Blood, Blood Rites, Savagery Upon Savagery, llegadas desde reserva.

## v076 — Blood Rites y Cycle of Corruption (+13; total bloque T = 132)
- Nuevas: Blood Rites (rondas 1–4: +1 carrera, +1 carga, +1 impactar solo melé, +1 herir solo melé; se acumulan y no se repiten), Cycle of Corruption (ronda 1: ciclo 1–4 con probabilidad 1/4 y nunca 5/6; después 1→2→3→4→1).
- 11 mutaciones detectadas (valores, orden, filtro de melé, repetición, repetición de tirada 5+, vuelta del ciclo, ronda de inicio).
- Las llegadas desde reserva / set-up (Fated Arrival, Squigalanche, 'Ere We Go!, On the Mawpath, Spectral Procession, Infectious Hosts) ya están en el bloque S (setupOracle, v045).
- No cubierto: Gale Force, Storm Brewing, Great Snarlin' Howl (arma Companion), Ironweld Discipline (disparo fuera de fase), Flask of Stonehorn Blood, Savagery Upon Savagery.

## v077 — última tanda de «otras» del oráculo (oracle3.js)
Nuevas sondas (todas con mutaciones detectadas): Savagery Upon Savagery (04; arma enemiga con más Ataques que ALGUNA arma propia, HERO D3, +1 si no) · Great Snarlin' Howl (14; 3+, rango de combate 3", ambas unidades, solo armas Companion melé) · Ironweld Discipline (05; 3+, sin objetivos no dispara; el mutante «sin guarda de objetivos» es equivalente) · Flask of Stonehorn Blood (28; bloque propio `flaskOracle`, partida nueva por caso porque «una vez por batalla» es por partida: ataque al general ⇒ WARD 3+ esa fase; no ante ataque a otra unidad ni propio; solo una vez).
Sin sonda, y por qué (honestidad de cobertura):
- Gale Force / Storm Brewing (22): dependen de la decisión del agente (borde elegido por autoaprendizaje; Gale Force se activa dentro del flujo real de ataque con `ag.decide`). Se vigilan solo con las partidas IA vs IA de `audit.js` (invariantes), no con valor esperado exacto.
- Las ~280 líneas restantes de `DBGS=1` son habilidades cuyo efecto se resuelve dentro del flujo de combate/disparo ya cubierto por oráculos de ataque reales (pasivas, mods, rend, mortales, movimiento, retorno/cura, ward) o por el audit de partidas; no tienen sonda individual de valor esperado.
- Banner of the Reforged (+3 control hasta el próximo turno) y Verdurous Harmony (Tree-Revenants D3) siguen sin probar; texto OCR dañado en INVINCIBLE REDOUBTS «Dissent in the Ranks».
Regresión: oracle3 semillas 1,4,5,6 sin violaciones; `efectos-concedidos` 136+Flask 5.

## v079 — modelos originales del mod en el juego (3D)
La vista 3D carga ahora la malla completa y las texturas originales (rama `modelos` del repositorio, vía raw.githubusercontent.com) con los modelos simplificados (.bin) como respaldo mientras cargan; caché offline `aos-hq` en el service worker. `ui/models/hq.json` (generado por `tools/mk_hq_index.py`) indica carpeta y piezas de cada unidad. Texturas a 2048 por defecto (opción 1024/2048/4096 en Opciones); las peanas genéricas «earthgrass/terrain base» llevan una textura equivocada en la extracción y se pintan de color tierra; las líneas sueltas de los OBJ (fibras) no se dibujan. Sin cambios en el motor ni en reglas.

## v080 — oráculo: vientos (22), Banner (+3 control), Verdurous (Tree-Revenants D3)
Nuevas sondas con mutaciones detectadas: Gale Force (4 bordes, más cerca/más lejos/igual, una vez por turno, mismo ataque, sin sotavento, el agente decide, rotación horaria, RIDE), Storm Brewing (4 bordes, solo ronda 1, orden horario, reinicio del contador), Banner of the Reforged (+3 control hasta el siguiente turno, ≤12"), Verdurous Harmony (Tree-Revenants D3). Quedan 191 habilidades sin sonda individual: `tools/PENDIENTES_ORACULO.md` (se cubren por tandas).

## v081 — oráculo
Tanda 1 (ejércitos 03/04): Headhunter, Murderlust, The Quarry, Blood-Drenched, Sustained by Gore, Killing Pounce — sondas con mutaciones detectadas (17).

## v082 — oráculo
Tanda 2 (05–07): The Officar's Order, Adept Tactician, Blazing Weapons, Can't Stop, Respected Leader, Murderous Epiphany, Flask of Shademist — mutaciones detectadas (OffOwner/OffRound, ATcan/n0/enemigo, cast/melé/12"/until, ficha, REINFORCEMENTS, ronda/can, distancia/valor/until).

## v083 — oráculo
Lote 08-10: Masters of Destiny, Predict the Future, Cheat Destiny, Mutative Aura, Fold Reality, Mutagenic Sorcery, Summon Loyal Subjects (sondas con valor analítico y mutaciones)

## v084 — oráculo
Ejército 11: Delusions and Madness, Almost Lucid, Lie of the Land, Unholy Chorus, Companion of the Hunt, A Worthy Challenge

## v085 — oráculo
Ejército 12: Awaken the Runes (4 runas, estándar y mejorado, una vez por ronda/batalla), Magmic Tunnels

## v086 — oráculo
Ejército 13: I'm da Boss, The Hand of Gork, Nightshade Mushroom, Fight Another Day, Squigalanche (con muestreo reducido en sondas deterministas)

## v087 — oráculo
Ejército 14: Flankin' Force, Glare of Frazzlegit, Sunsteala Shard, Careening Destruction. CORRECCIÓN DEL MOTOR: Careening Destruction ahora puede atravesar modelos enemigos («can pass through other models»); antes quedaba bloqueada

## v088 — oráculo
Ejército 15: Temptations of Slaanesh (dados, rechazo/aceptación, umbrales de PD 12/18/24), Vision of Damnation, Locus of Diversion

## v089 — oráculo
Ejército 16: Harness Daemonic Power, Grinding Advance, Suppressive Bombardment, Amulet of Burning Hate, Ruinous Bombardment, Strike the Gongs

## v090 — oráculo
Oráculo: armas 17 (Royal Imperative, Shield of Ulchiss) y 18 (Ethersea Predators, Mind Flare) con sondas y mutaciones

## v091 — oráculo
Oráculo: ejército 19 (Rapid Relocation, Emergency Fuel Injection Pods, Endrinmaster Extraordinaire) con sondas y mutaciones

## v092 — oráculo
Oráculo: ejército 20 (Ply the Skies, Assault Boat, Always Take What You Are Owed, Disengage, There's No Reward Without Risk)

## v093 — oráculo
Oráculo: armas 21 y 22 (Facets of War, Power of Hysh, Overwhelming Heat, Waystone, Lofted Shots, Guide the Gusts, Leap into the Storm, Wall of Blades). Corrección de motor: Leap into the Storm exige estar completamente a ≤3" del borde y puede colocarse en línea/columna

## v094 — oráculo
Oráculo: armas 23-25 (Keep Counting, Fleshy Abundance, Gaseous Emanation, Spectral Howl, Phantasmal Discorporation, Unholy Visage)

## v095 — oráculo
Oráculo: ejército 25 completo (Cackling Arrival, Mounting Dread, Tales of Horror, Deathly Possessor)

## v096 — oráculo
Oráculo: ejército 27 (It's a Hard Life, Savage Instincts, No Slacking!, Nasty Trap)

## v097 — oráculo
Oráculo: ejército 28 (Pulverising Girth, Bully of the First Degree, Booming Roar)

## v098 — oráculo
Oráculo: armas 29 ('Ere We Go!) y 30 (Kruleboyz Waaagh!, All Part of da Plan, Breath of the Mire-drakes, Scare Taktikz, Cover in Mud, Kunnin' Plan, Eye-Biter Ash)

## v099 — oráculo
Oráculo: ejército 31 (Kavalos Lance, Feigned Retreat, Signal the Advance, Wheel About, Reinforced Constructs, Cold Savagery)

## v100 — oráculo
Oráculo: ejército 32 (Relentless Discipline, Peerless Cohesion, Refined Creations, Switch Aspects, Helm of Tyranny)

## v101 — oráculo
Oráculo: ejércitos 32-33 completos; arreglo real: Contingent Arrival (Mortek Guard) ahora puede desplegarse

## v102 — oráculo
Oráculo: ejército 34 (Seraphon) completo

## v103 — oráculo
Oráculo: ejército 35 (Seraphon Fangs of Sotek) casi completo

## v104 — oráculo
Oráculo: ejército 36 (Skaven) completo

## v105 — oráculo
Oráculo: ejército 37 (Skaven Pestilens/Skryre) completo

## v106 — oráculo
Oráculo: ejército 38 + On the Mawpath; arreglo real: Dreaded Arrival y Bellowing Arrival ahora pueden desplegarse

## v107 — oráculo
Oráculo: ejército 39 (Slaves to Darkness) completo

## v108 — oráculo
Oráculo: ejército 40 (Sons of Behemat) completo

## v109 — oráculo
Oráculo: ejército 41 (Soulblight Gravelords) completo

## v110 — oráculo
Oráculo: ejército 42 completo; arreglado The Rising Dead (no volvía a la mesa)

## v111 — oráculo
Oráculo: ejército 43 (Stormcast) completo; Storm Charge y Deliver Judgement según texto

## v112 — oráculo
Oráculo: ejército 44 (Stormcast Vigilant/Yndrasta) completo

## v113 — oráculo
Oráculo: ejército 45 (Sylvaneth) completo

## v114 — oráculo
Oráculo: ejércitos 09, 13, 23, 27; arreglados Fated Arrival y Let's Get Stuck In

## v115 — oráculo
Oráculo: A Proper Ruckus, Sunblood Pack, Blessed by the Old Ones (reintento cada turno)

## v116 — oráculo
Dissent in the Ranks: territorio amigo = el de quien elige (texto limpio)

## v117 — oráculo
Cuarto oráculo independiente (armas, datos, texto, partidas) y citas literales en manuales

## v118 — oráculo
Oraculo 4: citas literales al 100 por cien (sin umbral)

## v119 — oráculo
Auditoría de reglas (oracle5): Guarded Hero (Core 25.0), trayecto del Normal Move/Run, pile-in (15.3) y devolver modelos (22.0) ahora exactos; libro de cuentas tools/RULES_LEDGER.md

## v120 — oráculo
Auditoría de reglas: habilidades de movimiento con su texto literal; combat range estricto (FAQ 7.0); Guarded Hero, trayecto, pile-in, devolver modelos (oracle5)

## v120 — oráculo
Auditoría de reglas v120

## v121 — oráculo
Auditoría de reglas: FLY cruza combat ranges (FAQ 15.4), Anti-X repetidas no se acumulan (FAQ 20.0), pruebas de críticos 5+ (FAQ 17.0); oracle5 con 37 pruebas y mutaciones detectadas

## v122 — oráculo
Visibilidad 3D (Core 6.0) con alturas y formas reales de las mallas del mod: los modelos bloquean la línea de visión; solo atacan los modelos que ven el objetivo (FAQ 16.0); heights.json + los.js + mk_heights.py; 17 unidades con malla plana aproximadas

## v123 — oráculo
Peanas reales (bases.json, GJK), orientacion, alturas exactas

## v124 — alturas reales
Mallas reales para Chainghasts, Harridans, Harrows, Screamers, Crypt Horrors, Gothizzar; Ironblaster aprox. con Scraplauncher

## v125 — Vargheists reales
Malla real de Vargheists (2,22-2,33"); escaneo de ~2000 mods de Steam: Mournfang y Killbow sin malla real

## v126 — auditoría frase a frase
Secciones Core 15–33 y Spearhead 7.0 revisadas contra el texto; 9 desviaciones corregidas (ver RULES_LEDGER).
