# Spec reglas AoS (Core) — notas de implementación [fuente: p6-9 del PDF de 67 págs]
- Distancias en pulgadas, entre puntos más cercanos de las peanas. "within" = alguna parte de la peana; "wholly within" = toda la peana de todos los modelos.
- Dados D6; nD6 suman; D3 = D6/2 redondeando arriba; "N+" = N o más. Re-roll una sola vez y ANTES de modificadores. Roll-off: gana el mayor, empate se repite.
- Warscroll: Move, Health, Control, Save, tipo de unidad, keywords, armas (melee/ranged), habilidades.
- Habilidades: Timing, Declare, Effect, keywords. Uso: 1) Declarar (resolver Declare) 2) Reacciones alternando desde quien usa la habilidad; pasar; dos pasadas seguidas cierran 3) Resolver Effect.
- Regla de uno: una unidad no usa >1 habilidad Command por fase (14.0); misma habilidad no >1 vez por fase salvo que se diga; pasiva no se aplica 2 veces a la vez.
- Pasivas: no se declaran, siempre aplican si se cumple la condición.
- Visibilidad: línea recta desde cualquier punto del modelo observador a cualquier punto del objetivo sin cruzar objetos salvo modelos de la propia unidad del observador. Unidad visible si algún modelo es visible a algún modelo. Un modelo es visible a sí mismo. Los modelos enemigos sí bloquean.
- Reacciones Advanced (All-out Attack/Defence) NO se usan en Spearhead (no necesita Advanced Rules).

# p10-13
- Combat range: 3" horizontal desde la peana de cada modelo, vertical infinito. Unidades enemigas dentro del combat range mutuo y VISIBLES entre sí están "in combat". Una unidad no en combate que entra en combat range de enemiga visible "moves into combat". Un modelo está en combate con una unidad si esa unidad está en su combat range y visible.
- Battlefield map dividido en cuartos; objetivos en círculos dorados; territorios: roll-off, el ganador decide qué territorio es de quién, el rival decide quién empieza a desplegar. Neutral = ni de uno ni de otro. (Spearhead puede especificar otra cosa: ver sus págs.)
- Fase de despliegue (una vez por batalla): 1) faction terrain (D T) 2) desplegar ejércitos alternando con habilidades "Deploy" (Deploy Unit: wholly within territorio propio y >9" del territorio enemigo; Deploy Regiment: sin alternar hasta desplegar el regimiento) — cuando uno no tiene más, el otro sigue 3) otras habilidades Deployment Phase (primero quien empezó el despliegue).
- Inicio de ronda: 1) Active player: 1ª ronda, quien terminó de desplegar primero decide quién va primero (salvo battleplan); resto de rondas: priority roll (roll-off), el ganador decide quién va primero; empate -> decide quien fue primero la ronda anterior. 2) Underdog = menos VP (empate = ninguno). 3) Habilidades Start of Battle Round: primero el jugador activo, luego el rival.
- Turno = 7 fases: Start of Turn, Hero, Movement, Shooting, Charge, Combat, End of Turn. Cada fase: jugador activo usa habilidades "Your X Phase"/"Any X Phase" en el orden que quiera, luego el rival "Enemy X Phase"/"Any X Phase".
- Combat Phase: primero habilidades no-Fight (activo, luego rival); luego alternan eligiendo 1 unidad elegible para Fight empezando por el activo; cada unidad en combate DEBE usar Fight si puede; cuando uno no tiene más, el otro sigue hasta agotar.

# p14-17 Habilidades universales Core y movimiento
- Command (C) abilities: máx 1 por unidad y fase.
- NORMAL MOVE (Your Movement Phase; keywords C,M): unidad NO en combate; mueve hasta su Move; no puede entrar en combate en ningún punto del movimiento.
- RUN (Your Movement; C,M,R): unidad no en combate; tirada de run D6; mueve hasta Move + run roll; no puede entrar en combate.
- RETREAT (Your Movement; C,M,R): unidad EN combate; inflige D3 mortal damage a esa unidad; mueve hasta Move; puede atravesar combat ranges enemigos pero NO puede terminar dentro del combat range de una unidad enemiga.
- SHOOT (Your Shooting; C,A,S): unidad que no ha usado Run ni Retreat este turno; elige 1+ unidades enemigas objetivo; ataques de disparo (16.0).
- CHARGE (Your Charge Phase; C,M,C): unidad no en combate y que no ha usado Run/Retreat este turno; charge roll 2D6; mueve hasta el valor; puede atravesar combat ranges enemigos y DEBE terminar a ≤½" de una unidad enemiga visible; si lo hace, "has charged".
- FIGHT (Any Combat Phase; C,A,F): unidad en combate o que cargó este turno; pile-in (hasta 3"); si está en combate, elegir 1+ unidades enemigas objetivo; resolver ataques de combate.
- Movimiento: cada modelo se mueve uno a uno, puede pivotar; ninguna parte de la peana mueve más del máximo; no fuera del campo ni a través de modelos; no acaba encima de otro modelo.
- Coherencia (15.1): al colocarse o terminar un movimiento la unidad debe ser un grupo único; cada modelo a ≤½" horizontal de al menos 1 otro (≥7 modelos: de al menos 2 otros). Si no es posible, el movimiento no se puede hacer.
- Terreno: sobre terreno ≤1" de altura se ignora; más alto: se escala contando distancia vertical; no se acaba mid-climb. Saltar abajo (jump down): termina el movimiento.
- FLY: ignora modelos, terreno y combat ranges enemigos al moverse; no puede terminar en combate salvo que lo permita la habilidad; ignora distancia vertical.
- PILE-IN (15.3): en combate: elegir unidad enemiga objetivo; cada modelo hasta 3", no más lejos del objetivo; al final sigue en combate con todas las unidades con las que lo estaba. Sin combate: cada modelo 3" en cualquier dirección (puede acabar en combat ranges enemigos).

# p18-19 Ataques
- Objetivos se eligen al declarar la habilidad A (Attack). Nº de ataques por modelo = Attacks de cada arma usada. Si hay >1 ataque se pueden repartir entre objetivos elegibles.
- Unidad EN combate: solo puede atacar unidades con las que está en combate. Combat attacks: armas melee, objetivo en combat range del modelo atacante y visible; el modelo debe atacar con TODAS sus armas melee. Shooting: armas ranged, objetivo visible y dentro de Range del arma; no se puede disparar si la unidad está en combate salvo excepción (Shoot in Combat).
- Secuencia por ataque: 1) Hit roll: d6 >= Hit; 1 sin modificar siempre falla; 6 sin modificar = critical hit. 2) Wound roll: d6 >= Wound; 1 sin modificar siempre falla. 3) Save roll: el dueño del objetivo tira d6 restando Rend; 1 sin modificar siempre falla; si >= Save falla el ataque. 4) Damage: se añaden Damage puntos al damage pool de la unidad.
- Si hay varios objetivos: resolver todos los ataques contra una unidad antes de pasar a la siguiente (orden a elección).
- Modificadores a hit/wound: sumar todos y limitar a máx +1 / mín -1. Save: sumar y limitar a máx +1; SIN tope por abajo.
- Mortal damage: añade esos puntos al damage pool de la unidad para esa habilidad (sin tiradas de ataque; ward saves se tiran primero según 18.1).
- Fast dice rolling: solo cambia el procedimiento físico (misma semántica).

# p20-21 Daño
- Tras resolver una habilidad que inflige daño: por cada unidad afectada (activo primero; cada comandante asigna a sus unidades): 1) ward saves de TODOS los puntos del damage pool; 2) asignar puntos y retirar modelos muertos.
- Ward (keyword WARD (X+)): por cada punto de daño del pool, d6; si >= ward value, se elimina ese punto. Con varios wards solo aplica el de menor valor.
- Asignación: de uno en uno; cada vez que los puntos asignados igualan Health de la unidad, 1 modelo muere y el contador vuelve a 0. Puntos restantes se conservan en la unidad: "damaged" mientras tenga puntos asignados (el contador persiste entre habilidades).
- Modelos muertos: los elige el comandante de la unidad; tras cada retirada la unidad debe ser un único grupo coherente; si no, retirar el mínimo nº de modelos adicional hasta serlo.
- Unidad destruida: al morir el último modelo; los puntos sobrantes no tienen efecto.

# p22-23 (ejemplo) y p24 inicio
- Ejemplo confirma: modificador Rend se resta de la tirada de salvación; Crit (Mortal) con 6 sin modificar añade mortal damage directamente al pool (el ataque no sigue wound/save); ward se tira por cada punto del pool y el resto se asigna.
- Strike-First / Strike-Last (19.0): si tras habilidades no-Fight hay unidades Strike-First en combate, ninguna otra puede ser elegida para Fight hasta que esas hayan luchado; unidades Strike-Last no pueden ser elegidas mientras haya unidades en combate sin Strike-Last que aún no hayan usado Fight. Con ambas keywords = como si no tuviera ninguna.
- Weapon abilities (20.0): si un arma tiene varias que se activan con crítico, el atacante elige 1 ANTES de que empiece la secuencia de ataque.
- Heal(N) (21.0): quitar N puntos de daño asignados a la unidad.
- Anti-X (+1 Rend): +1 Rend si el objetivo tiene la keyword X o cumple la condición; acumulativo (Anti-charge + Anti-Hero = +2 vs Hero que cargó).
- Charge (+1 Damage): +1 Damage del arma si la unidad atacante cargó este turno.

# p24-25 Weapon abilities universales y reglas especiales
- Companion: salvo que se diga otra cosa, los ataques de esta arma NO están afectados por habilidades amigas que modifiquen hit/wound o características del arma, EXCEPTO las que apliquen modificadores negativos (p. ej. 'Covering Fire').
- Crit (2 Hits): crítico = el ataque cuenta como 2 hits; wound roll por cada hit.
- Crit (Auto-wound): crítico = hiere automáticamente; se hace save roll normal.
- Crit (Mortal): crítico = mortal damage igual al Damage del arma y la secuencia del ataque termina.
- Shoot in Combat: el arma puede disparar aunque la unidad esté en combate.
- Strike-First/Last: sin efecto si la unidad no estaba en combate al inicio de la fase y entra después por pile-in. Habilidades que dan un Fight inmediato no anulan las restricciones S-First/S-Last.
- Returning/Adding models (22.0): colocar de uno en uno en coherencia con modelos de la unidad NO devueltos/añadidos esta fase (con ≥7 modelos incluyendo el que se coloca: a ≤½" de al menos 2 de ellos). Solo pueden colocarse en combate con un enemigo si su unidad ya está en combate con él.
- Tokens (23.0): no son modelos; ignorables para visibilidad/coherencia; no son objetivo de habilidades; se colocan junto a la unidad cada vez que termina un movimiento o es colocada.
- Setting up units (24.0): hay que colocar TODOS los modelos o no se puede usar la habilidad. Una unidad colocada fuera de la fase de despliegue no puede usar habilidades M (Move) en la fase de movimiento del mismo turno.
- Reserve (24.1): unidades en reserva puestas con habilidad Deploy; al inicio de la 4ª ronda las que sigan en reserva son destruidas.

# p26-27 Características aleatorias, modificadores, orden
- Random characteristics: el comandante genera el valor cada vez que una habilidad lo requiere. Armas con Attacks aleatorio: generar un Attacks por modelo atacante cada vez que se declara la habilidad A; Damage aleatorio: generar una tirada por CADA ataque al infligir daño.
- Modificadores a características/tiradas: nunca por debajo de 1 salvo que se diga; excepción Rend que puede bajar a 0 ('-'). Características aleatorias: aplicar modificadores DESPUÉS de generarla. Redondeo siempre hacia abajo. Orden: 1) fijar valor, 2) multiplicar/dividir, 3) sumar/restar. Varios del mismo tipo: según Order of Effects (30.0). Si una regla reemplaza una tirada por un valor fijo, se reemplaza ANTES de tirar.
- Habilidades: unidades usadas/elegidas deben estar en el campo salvo que se diga. "can" = elección del comandante; "must" = obligatorio; si es imposible, ningún efecto se aplica pero la habilidad cuenta como usada. "this unit" = la unidad que usa la habilidad. Si afecta a varias unidades, quien la usa elige el orden; si hay que tirar dados, resolver unidad por unidad. Si pide elegir >1 unidad, deben ser distintas salvo indicación.
- Persisting effects (28.1): cuentan como pasivas durante su duración.
- Once Per Phase/Turn/Battle (28.2): una vez por unidad que la use; si la usa el jugador, una vez por jugador. "(Army)": una vez en total con independencia de cuántas unidades del ejército puedan.
- Contradicciones (29.0): "cannot" prevalece sobre "can/must" salvo que la segunda anule específicamente la restricción (p. ej. Fly ignora combat ranges aunque Normal Move prohíba entrar en combate). Si no, prevalece el efecto de la habilidad usada más recientemente.
- Orden de efectos (30.0): las pasivas se consideran aplicadas más recientemente que otras habilidades; pasivas del jugador activo > del rival > neutrales (el activo ordena las neutrales). Efectos retardados simultáneos: primero el activo, en el orden que elija, luego el rival.
- Habilidades dadas por mejoras (enhancements) a una unidad: las usa esa unidad. Habilidades que no están en warscroll ni piden elegir unidad: las usa el jugador.

# p28 Fin de turno, objetivos
- Fin de turno: 1) activo usa habilidades End of Your Turn / End of Any Turn (orden a elección), luego el rival End of Enemy Turn / End of Any Turn; 2) determinar control de objetivos; 3) el jugador activo puntúa VP según battleplan.
- Objetivo = marcador redondo 40mm (salvo indicación); los modelos pueden pasar/acabar encima; en el borde entre territorios está "within" todos pero "wholly within" ninguno; no bloquea visibilidad.
- Contesting: si el objetivo está en el combat range del modelo, el modelo lo disputa; una unidad lo disputa si algún modelo lo hace. Para determinar control cada unidad cuenta como disputando UN solo objetivo (si disputa ≥2, el jugador activo elige uno para cada una de sus unidades, luego el rival). Para otros fines puede disputar varios.
- Control (32.2): empezando por el activo, control score de cada unidad = suma de Control de sus modelos que disputan; mínimo 1 tras modificadores. Army control score = suma de las unidades. Gana el objetivo quien tenga mayor total; el control PERSISTE hasta que el rival lo gane. Empate: nadie cambia el control.
- Se evalúa tras la fase de despliegue (cuando se han usado todas las Deployment Phase abilities) y al final de cada turno, en el orden que elija el jugador activo.
- Terrain control (32.3): igual pero NO persiste si ya no hay unidades disputándolo. Cada unidad puede disputar 1 objetivo y 1 terrain feature a la vez.
- Fin de ronda (33.0): activo usa End of Battle Round, luego el rival; si se completó el nº de rondas, la batalla termina y se aplica el battleplan.

# p25 Replacement units, Guarded Heroes
- Replacement unit (24.2): misma warscroll, opciones de armas y nº de modelos que el original salvo que la habilidad diga otra cosa (a menudo una proporción: el jugador elige qué modelos). Es una unidad NUEVA: keywords/habilidades ganadas y efectos persistentes del original no se aplican. Cada unidad solo puede reemplazarse una vez; no se reemplazan reemplazos. Puede usar habilidades Once Per Battle de nuevo.
- GUARDED HERO (25.0, pasiva): todo HERO que no sea MONSTER ni WAR MACHINE: si está en el combat range de una unidad amiga que no es Hero: -1 a hit rolls de ataques de disparo contra él; si además es INFANTRY, no puede ser objetivo de ataques de disparo hechos por modelos a más de 12" de él.
