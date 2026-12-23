# Digitalización AoS Spearhead — progreso
Fuentes: reglas/*.txt (67 págs, abril 2026, Reference, Doubles). Datos de unidades: descripciones del mod Malkavich y cartas del mod magik930.
Pasos: 1) leer reglas Spearhead (págs 43-58 + Core/Glosario) -> reglas_spearhead.md  2) datos de unidades -> units.json  3) motor JS  4) IA 3 niveles autoaprendizaje  5) UI 3D  6) auditoría frase a frase
Hecho: fuentes localizadas y subidas.
Hecho: spec_01_core.md hasta p13. Siguiente: leer reglas/c14.txt .. c28.txt (core), luego c45-c59 (Spearhead), c60-65 glosario, abril 2026, Reference; luego datos de unidades.
Hecho: spec_01_core hasta p17. Siguiente: c18 (atributos modificadores 17.1), c19-c28.
Hecho: spec_01_core hasta p27. Siguiente: c28 (resto 24.2 replacement units, 31-33 objetivos/terreno/control), luego Spearhead c45-c59.
Hecho: spec_01_core completa (p6-28). Siguiente: spec_02_spearhead.md leyendo c51-c59 (battlefield, terreno, objetivos, batalla, secuencia ronda), luego c60-65 glosario, abril 2026, Reference.
Hecho: spec_02_spearhead (págs 45-59 leídas salvo mapas de despliegue (imagen) y cartas twist/tactic). Siguiente: abril 2026 (reglas/AoS_Actualizaciones...txt) -> spec_03; glosario c60-65; Reference; luego cartas del mod.
Hecho: spec_02_spearhead.md, spec_03_faq_core_abril2026.md (reglas generales). PENDIENTE errata de ejército de abril 2026 (en spec_03_errata_abril2026_fuente.txt, aplicar al cargar datos de cada ejército). Siguiente: glosario c60-c65 -> spec_04_glosario.md; cartas twist/tactic (mod); luego datos de unidades.
Hecho: cartas_fire_and_jade.md (OCR, falta verificar 2 frases visualmente: BLOODMARKED y MOUNT THE ATTACK). Siguiente: deployment maps (imagen p-50/51 del libro), luego datos de unidades (cartas de ejército) -> units.json
Hecho: cartas_twists_resto.md, cartas_sand_and_bone.md, cartas_city_of_ash.md (OCR; verificación visual pendiente en frases marcadas). Siguiente: mapas de despliegue (libro p.54-55) y datos de unidades de los 55 ejércitos (buscar warscroll cards en mod.bin: Decks/Cards/Custom_Tile) -> units.json
Datos de unidades: transcribiendo páginas 3..45 del PDF LuckyGoat (imágenes /home/claude/work/cs/pg-NN.png a 170dpi) a digital/data/NN_*.json. Hechas: 03,04. (page 2 = índice: 3 Gore Pilgrims,4 Fangs,5 Castelite,6 Fusil,7 Heartflayers,8 Fluxblade,9 Tzaangor,10 Carrion,11 Charnel,12 Saga Axeband,13 Madmob,14 Snarlpack,15 Lurid Dream,16 Helforge,17 Akhelian,18 Soulraid,19 Grundstok,20 Skyhammer,21 Glittering,22 Hurakan,23 Bleak Host,24 Bubonic,25 Shacklehorde,26 Slasher,27 Scrapglutt,28 Tyrant's Bellow,29 Ironjawz,30 Swampskulka,31 Kavalos,32 Mortisan,33 Tithe-Reaper,34 Starscale,35 Sunblooded,36 Gnawfeast,37 Warpspark,38 Bloodwind,39 Darkoath,40 Wallsmasher,41 Bloodcrave,42 Deathrattle,43 Vigilant,44 Yndrasta,45 Bitterbark). Reglas: aplicar errata abril 2026 después.
Hechas: 03,04,05,06
Hechas: 03-07
Hechas: 03-08
Hechas: 03-09
Hechas: 03-10
Hechas: 03-11
Hechas: 03-12
Hechas: 03-13
Hechas: 03-14
Hechas: 03-15
Hechas: 03-16
Hechas: 03-17
Hechas: 03-18
Hechas: 03-19
Hechas: 03-20
Hechas: 03-21
Hechas: 03-22
Hechas: 03-23
Hechas: 03-24
Hechas: 03-25
Hechas: 03-26
Hechas: 03-27
Hechas: 03-28
Hechas: 03-29
Hechas: 03-30
Hechas: 03-31
Hechas: 03-32
Hechas: 03-33
Hechas: 03-34
Hechas: 03-35
Hechas: 03-36
Hechas: 03-37
Hechas: 03-38
Hechas: 03-39
Hechas: 03-40
Hechas: 03-41
Hechas: 03-42
Hechas: 03-43
Hechas: 03-44
Hechas: 03-45 (COMPLETO: 43 ejércitos)
Erratas abril 2026 aplicadas a data/*.json (script tools/apply_errata.py). Pendiente: Dolorum Survivor's Grief + Monument of Living Bone en cartas; mapas despliegue; motor.

## Motor (engine/) — iniciado
- engine/rng.js (RNG determinista + dados), engine/geom.js (peanas circulares, coherencia, formación), engine/game.js (unidades, modificadores, secuencia de ataque hit/wound/save/daño, wards, bajas) — v0.
- data_maps.json: mapas de despliegue (horizontal/diagonal) y 5 objetivos (coordenadas estimadas de la imagen; verificar).
- PRÓXIMO: bucle de fases/turnos (movimiento Normal/Run/Retreat/Charge/Pile-in/Fight con Strike-first/last), puntuación VP, mazos twist/táctica a JSON, compilador de habilidades (texto→efectos; informe de cobertura), IA (3 niveles, autoaprendizaje), UI.
- Radios de peana provisionales (infantería 0.63", etc.) → sustituir por peanas reales del mod.
- engine/turn.js: bucle de ronda/turno, movimiento (normal/run/retreat), carga (Spearhead: sin visibilidad), disparo, pile-in, orden de Fight con Strike-first/last + FAQ 19.0, control de objetivos persistente, VP por turno. engine/sim_test.js: batalla de prueba con IA heurística; 43 ejércitos cargan desde data/*.json. Pruebas OK (ataques, bajas, VP).
- PENDIENTE motor: cartas twist/táctica, habilidades de warscroll/regimiento/enhancements/battle traits (compilador texto→efectos), reinforcements, reservas, terreno, cobertura, Guarded Hero, popups de decisión, IA con autoaprendizaje.
- tools/compile_abilities.js: compilador texto→DSL (compiled/abilities.json). Cobertura v1: 178 ok / 52 parciales / 307 pendientes de 537 habilidades. Las pendientes se codifican a mano (abilities_manual/) con el texto original al lado; informe de cobertura = auditoría.
- Plan inmediato: (1) mazos twist/táctica → JSON, (2) cortar una rebanada jugable de extremo a extremo (motor + IA básica + UI cozy en HTML/PWA GitHub Pages) con stats base y reglas Core, (3) ir completando habilidades por ejército con el informe de cobertura, (4) IA 3 niveles autoaprendida + auditoría IA vs IA.
- cards.json: /home/claude/work/digital cartas (twists+tácticas) parseadas desde md (texto OCR; 'verify' marca dudosas).
- engine/abilities.js: intérprete de ops compiladas (objetivos legales, roll/ifroll/mortal/heal/ward/flags/fx/return/teleport). Falta: frases 'until..., subtract 1 from wound rolls for attacks that target that unit' (fx contra objetivo) y manuales.
- Compilador v1.2: 215 ok/71 parciales/251 pendientes. TODO motor: expirar fx 'nextturn' al inicio del siguiente turno del dueño; 'phase' al acabar fase.
- fx 'nextturn' y 'phase' ya caducan en el motor.
- PENDIENTES_HABILIDADES.md: lista por ejército de lo que falta codificar.
- engine/events.js (bus de eventos) + engine/manual/03.js (Gore Pilgrims completo, texto citado). Patrón para el resto de ejércitos: manual/NN.js con install(g,owner). Faltan los demás 42.
- manual/04.js (Fangs of the Blood God) codificado + eventos startRound/startFight/damaged/endTurn en motor; test_manual.js (node test_manual.js NN seed, ENH/REG env). Sin errores; falta cablear activas de fase héroe/carga (g.abilities) en turn.js. Siguiente: 05.
- manual/05.js (Castelite Company) hecho. Motor TODO detectado: evento 'beforeShoot' (opts.choose perfil arma), fx 'rerollOne' (Glimmering), fx 'sfirst' con cond, g.cards.officar (Officar's Order), g.choose para opciones. Siguiente: 06.
- manual/06.js (Fusil-Platoon) hecho; motor: rend_against, critMortal fx, evento 'shot'. TODO motor: fx 'shootInCombat', deployPoint/retreatDest de agentes. Siguiente: 07.
- manual/07.js (Heartflayers Troupe) hecho; motor: fx wardRoll. tools/show.py NN imprime reglas de un ejército. Siguiente: 08.
- manual/08.js (Fluxblade Coven) hecho; motor: g.roll(owner,kind,n)+rollHooks (dados del destino), fx crit2, evento 'moved'(from). Agente: useDestiny(g,kind,n,dice) opcional (autoaprendizaje). Siguiente: 09.
- manual/09.js (Tzaangor Warflock) hecho; motor: g.cast(owner,unit)+evento castBonus, g.isUnderdog (underdogP al inicio de ronda), eventos hitRoll/afterFight. Cartas (g.cards.predict/toBottom/discarded, evento commandUsed) pendientes de implementar. Siguiente: 10.
- manual/10.js (Carrion Retainers) hecho; motor: fx cloak (visibilidad), noRetreatMortal, retreatThenCharge. Siguiente: 11.
- manual/11.js (Charnel Watch) hecho; motor: turn.js ahora carga abilities.js (returnModels no estaba cargado: corregido), evento chargeRoll(raw), fx chargeKeep, _forceTarget en doFight (desafío). returnModels coloca modelos junto al centroide (TODO: colocación legal ≤1" coherencia). Siguiente: 12.
- manual/12.js (Saga Axeband) hecho (runas ur-gold: IA elige runa con ag.choose, re-roll Spirit con ag.decide). Siguiente: 13.
- manual/13.js (Bad Moon Madmob) hecho; motor: fx shootInCombat y noShootTarget en shootTargets. Siguiente: 14.
- manual/14.js (Snarlpack Huntaz) hecho; motor: evento beforeDestroy, noShootTarget con ctx att. NOTA: g.translate no emite 'moved' (las habilidades que mueven deben emitirlo). Siguiente: 15.
- manual/15.js (Blades of the Lurid Dream) hecho; motor: g.failHook(kind,unit,att,tgt) (tiradas fallidas sustituibles: tentaciones), separación noShootT/noChargeT (runThenShoot/Charge, retreatThenShoot/Charge), rerollCharge, evento endRound, mortal sin src. Agentes: decide('Offer temptation'|'Accept temptation') -> popup humano / autoaprendizaje. A VERIFICAR en reglas: 6 natural siempre acierta/hiere? (motor: hr+hmod>=need). Siguiente: 16.
- manual/16.js (Helforge Host) hecho; motor: fx v función, ignoreFirst (ignorar 1er daño por fase), noCharge, chargeDice negativo. Agente: choose('Allocate DPP'). NOTA: claves g.unitAbilities usan nombre completo del warscroll (def.n). Siguiente: 17.
- manual/17.js (Akhelian Tide Guard) hecho (fx until:'round' expira en endRound). Siguiente: 18.
- manual/18.js (Soulraid Hunt) hecho; motor: fx hitOnly6, ignoreSaveMods (VERIFICAR si Rend cuenta como modificador en Steelshell Armour). Siguiente: 19.
- manual/19.js (Grundstok Trailblazers) hecho; motor: retreatMortalMod, noWard. Siguiente: 20.
- manual/20.js (Skyhammer Task Force) hecho; motor: evento beforeMove, fx atk con set (fija Attacks), rerollCharge once. Siguiente: 21.
- manual/21.js (Glittering Phalanx) hecho; motor: elección de perfiles de arma 'Grupo: Perfil' (evento chooseProfile, ag.chooseProfile), weapon.noSequence (ataque sin secuencia), fx range, g.fightDouble (Lightning Reactions: 2 unidades), evento lightning; 05 migrado de beforeShoot a chooseProfile. Siguiente: 22.
- manual/22.js (Hurakan Vanguard) hecho (borde de sotavento g.leeward[owner]). TODO motor: consumir fx moveTowardEdge (Roaring Headwind) y g.curvedShots (medir alcance/visibilidad desde borde), terreno T.large. Siguiente: 23.
- manual/23.js (Bleak Host) hecho; motor: evento 'crit', modelSlain trae model; CORREGIDO: removeModel ya no elimina modelos extra por coherencia (era un fallo de reglas; la coherencia se exige al mover). Siguiente: 24.
- manual/24.js (Bubonic Cell) hecho; motor: fx noHeal (returnModels lo respeta; curación directa de Nurglings también), ciclo g.cycle[owner]. TODO: la curación de otros ejércitos debería pasar por un g.heal que respete noHeal. Siguiente: 25.
- manual/25.js (Cursed Shacklehorde) hecho; motor: fx ignoreNegSave (aprox: usa la suma de modificadores), noChargeEndNear (carga no puede acabar a ≤½" si tirada sin modificar <7; aprox. por candidato de movimiento). TODO: Tales of Horror marca flags.talesOfHorror pero Call for Reinforcements aún no la lee. Siguiente: 26.
- manual/26.js (Slasher Host) hecho; motor: fx oneAttacker + g.oaBlocked (Cloaked in Shadow: 1 unidad atacante por fase; en disparo y combate). Ethereal aquí: ignoreSaveMods (texto fuente ambiguo, VERIFICAR). Siguiente: 27.
- manual/27.js (Scrapglutt) hecho. CORREGIDO datos/motor: unidades con unit_sizes (Ironguts 2|2|4 = 3 unidades) ahora se crean bien en sim_test.army (antes u.n0 era string). Motor: evento wardSaved, beforeMove con cancel (también cargas, kind 'charge'), g.fightReactions (Savage Instincts), g.ctlOf + fx ignoreNegCtl, chargeRoll trae target. VERIFICAR Frenzied Artillery (texto dice 'target's Companion weapons'). Siguiente: 28.
- manual/28.js (Tyrant's Bellow) hecho; motor: evento attackDeclared{att,tgt,mode} (reacciones), fx dmgSet (set de Damage). Siguiente: 29.
- manual/29.js (Ironjawz Bigmob) hecho; motor: fx rendSet, noContest (contested/updateControl), regla de translate 'mustCombat'. Mighty Destroyers mueve con ag.moveDest(g,u,3) o hacia el enemigo más cercano (agente por defecto, mejorar con autoaprendizaje). Siguiente: 30.
- manual/30.js (Swampskulka Gang) hecho; motor: fx egomaniak en applyDamage (redirige puntos de daño 4+ a otra unidad en combat range antes de ward). Cover in Mud y Noisy Racke dieron resultados idénticos en test (comprobar que cloak y wound fx se aplican). Siguiente: 31.
- manual/31.js (Kavalos Vanguard) hecho; motor: fx flyMove (translate). Bone-deep Savagery/Wheel About mueven con ag.moveDest/retreatDest o heurística por defecto (a sustituir por autoaprendizaje). Siguiente: 32.
- manual/32.js (Mortisan Elite) hecho; motor: fx noWardAtk (applyDamage con src), CAMBIO: turn.js emite endTurn ANTES de scoreTurn (habilidades 'End of Turn' influyen en puntuación; TODO dejar elegir orden al jugador activo). Relentless Discipline implementada con contador de uso por fase + Peerless Cohesion. Siguiente: 33.
- manual/33.js (Tithe-Reaper Cohort / Ossiarch Command) hecho; motor: eventos 'charged'{unit,from,target} y afterFight trae dealt/slain; puntos de mando Ossiarch g.ossCP (2 al inicio de ronda, 0 al final, 1 mando/unidad/fase; unitAbilities con command:true consumen en run). Siguiente: 34.
- manual/34.js (Starscale Warhost) hecho. Temple-City Guardians depende de g.cfg.territory (en el test no hay territorio, sin efecto: comprobar en partida real). Ancient Strategist mueve con ag.moveDest o hacia el objetivo más cercano no controlado (heurística). Siguiente: 35.
- manual/35.js (Sunblooded Vanguard) hecho; motor: fx critAW (Crit Auto-wound por efecto), evento saveRoll{unit,roll,att}. Sunblood Pack: se asume que el Sunblood sigue en la unidad mientras viva (VERIFICAR). Siguiente: 36.
- manual/36.js (Gnawfeast Clawpack) hecho; motor: fx atk con set string ('2D6'). Lurking Vermintide aproximada en startRound 1 (u.tunnels, u.reserve); Gnawhole Ambush coloca cerca de esquina; unidades en túneles destruidas al final de la ronda 3. 'Call for Reinforcements' NO está en el motor: g.reinfAlt[owner] queda para Lead the Seething Horde. Siguiente: 37.
- manual/37.js (Warpspark Clawpack) hecho; motor: fx critD6 (crítico = D6 impactos), fx hitMortal (cada impacto = 1 daño mortal sin wound/save). Skitterleap bloquea movimientos de la ronda siguiente via beforeMove cancel. Siguiente: 38.
- manual/38.js (Bloodwind Legion) hecho. La tabla 'Eye of the Gods' NO estaba en el JSON: leída de la imagen del PDF pg38 y guardada en data/38 ('tables'). OJO: otros ejércitos podrían tener tablas/reglas que se perdieron en la extracción (revisar PDF imágenes si algún texto remite a una tabla). Siguiente: 39.
- manual/39.js (Darkoath Raiding Party) hecho; motor: g.rerollHook(kind,unit,v)+g.rerollFns (relanzar impactar/herir/salvar/correr con fichas; sirve también para 'Glimmering' rerollOne pendiente). Oaths of Darkness y Fell Ritualist dependen del SISTEMA DE CARTAS (g.hand[owner], eventos tacticScored/commandUsed) que AÚN NO existe: queda máquina de estados (g.oath). Visions of Glory: se asume Godspeaker vivo mientras viva la unidad (VERIFICAR). Siguiente: 40.
- manual/40.js (Wallsmasher Horde) hecho; CORREGIDO sim_test.army: con count_units>1 solo la primera copia es general (antes ambos Gargants eran general). Timber! usa beforeDestroy + tirada enfrentada (ag.choose del ganador o heurística). Siguiente: 41.
- manual/41.js (Bloodcrave Hunt) hecho. The Hunger via afterFight(dealt); Vargheists en reserva (Swoop Down desde ronda 3); Endless Legions revive la unidad con D6 modelos en territorio; Ruinous Chargers: cruce aproximado por segmento centroide inicial→final (VERIFICAR); Riders of Ruin fx flyMove con cond (el motor aún no lee cx.blockers); Aura of Night con cond heurística de disparo (VERIFICAR). Siguiente: 42.
- manual/42.js (Deathrattle Wight King) hecho. Unquiet Dead: un Skeletons en reserva, Rising Dead desde ronda 3 (borde ≤3", >6" enemigos). Guardians of the King: ward 5 con cond por rango de combate. Stolen Animus escucha afterFight/afterShoot/shot (el evento de disparo real no verificado: VERIFICAR). Legion/Cursed to Rise: se devuelven siempre al final de cualquier turno (opcional 'puede': pendiente decide por autoaprendizaje). Siguiente: 43.
- manual/43.js (Vigilant Brotherhood) hecho; motor: evento 'wardOne' (tirada de ward sin modificar = 1), fx 'twoFights' (doFight→_twoFights: segundo ataque con STRIKE-LAST). 'chanting roll' sin sistema propio: D6 simple (VERIFICAR modificadores de canto). Heralds of Righteousness = chargeDice +1 (VERIFICAR si suma 3D6). Strike Where Needed usa beforeMove kind retreat (VERIFICAR que el mortal se calcula después). Siguiente: 44.
- manual/44.js (Yndrasta's Wrath) hecho; motor: dmgSet acepta expresión string ('2D6'). Yndrasta y Annihilators en reserva hasta Lightning-Strike Arrival (ronda 3+). Todas las opciones REG/ENH dieron resultado idéntico en el test (VERIFICAR que se activan). Siguiente: 45.
- manual/45.js (Bitterbark Copse) hecho: ¡LOS 43 EJÉRCITOS TIENEN manual/NN.js! Motor: beforeDestroy ahora admite bd.cancel (deja la unidad con hp-1 de daño; Seed of Rebirth). Strike and Fade/Walkers reubican con el terreno de g.terrain (en el test puede estar vacío). Siguiente fase: cablear habilidades al bucle de turno, sistema de cartas, Call for Reinforcements, IA con autoaprendizaje, UI.
- CABLEADO: engine/dispatch.js (useAbilities por fase: hero/movement/shooting/charge pre+post/combat) llamado desde runTurn; defaults pickUnits/pickTarget; ag.decide(g,nombre,ctx) para decisiones opcionales (autoaprendizaje pendiente); once* por batalla/turno/fase. test_manual: REG ahora se aplica ANTES de instalar. tools/sweep.sh SEED barre todas las opciones: sin excepciones; 04 y 22 dan resultado idéntico en las 6 opciones (REVISAR). Siguiente: revisar 04/22, luego sistema de cartas y Call for Reinforcements.
- CARTAS fase 1: engine/cards.js (mazos F&J/S&B/CoA desde cards.json, mano 3, robo/descarte por ronda con ag.discardCards, seguimiento por turno g.tt, condiciones de 27 tácticas, puntuación en scoreTurn con ag.decide). Tácticas con objetivos con nombre/reliquias/terreno grande requieren g.objNames/g.relics/g.largeTerrain (aún sin datos de mapa: nunca se completan). FALTA fase 2: commands (reacciones/fases) y twist cards; seizing the initiative (no roba cartas).
- CARTAS fase 2: engine/commands.js (≈30 commands de los 3 mazos; ventanas de fase own/enemy/any, End of Any Turn, reacciones attack/shoot/charge/retreat vía attackDeclared/beforeMove). Motor: fx failLow (Translucent Flesh), ctlMax (Unleash Bloodlust), temp objectives (Monument of Living Bone), twoFights (Grind Them to Dust). Decisión command: ag.decide o 30% al azar (SUSTITUIR por autoaprendizaje). Pendientes: RACE FOR THE LOOT y FOOL'S GOLD (sin reliquias), Call Reinforcements/Final Breath simplificados (reemplazo=revivir la unidad), Redeploy 'no pasar por rango de combate' (CoA) no distingue, Go Down Fighting listener sin fin (VERIFICAR). Siguiente: twist cards (6 mazos), Call for Reinforcements, mapa (objetivos con nombre, reliquias, terreno grande).
- TWISTS: engine/twists.js (6 mazos, 1 por ronda al empezar la ronda tras priority roll/underdog; cfg.twist). Implementadas ~26; SIN DATOS DE MAPA (sin efecto): Secured Supply Lines, Take the Land, Darkened Skies, Haunted Locus, Crux Point, Stockpiling Drive, Rapid Manoeuvres, Equivalent Escalades, Cursed Treasure, We'll Have That!. Motor: orden de ronda corregido (priority roll → underdog → twist → cartas → startRound), g.active=firstPlayer en startRound, expire('round') al final de ronda, o.lockRound (objetivo bloqueado), twistScore/twistAfter en scoreTurn. Uncompromising Invasion: 'no wholly within territory' aproximado por el centro (VERIFICAR). Siguiente: Call for Reinforcements, datos de mapa (reliquias, terreno grande, carreteras, objetivos con nombre), pre-batalla/despliegue, IA autoaprendizaje.
- CALL FOR REINFORCEMENTS: engine/reinforce.js (ability 'Call for Reinforcements' once per turn, movement; unidad NUEVA con makeUnit replacement, territorio propio ≤6" del borde, fuera de combate; respeta g.reinfAlt (Lead the Seething Horde) y flags.talesOfHorror (mitad de modelos)). Siguiente: datos de mapa (reliquias, terreno grande, carreteras, objetivos con nombre), pre-batalla/despliegue, IA autoaprendizaje.
- MAPA/REGLAS: CORREGIDO contesting de objetivos (Spearhead 6.1: modelo SOBRE el objetivo, círculo de radio 2", no 3" de combat range) en motor y 15 manuales (sed). engine/terrain.js: pre-batalla de terreno (defensor 1 grande+1 pequeño, luego atacante; reglas p55), Cover (-1 hit) y objNames (centro=Dracothion; los otros 4 nombres NO están en el libro: VERIFICAR con imagen del tablero del mod). Tamaños terreno 6x4/3x3 VERIFICAR. Seizing the Initiative implementado (noDraw). Pendiente: reliquias/carreteras/objetos de los otros battleplans (Sand and Bone, City of Ash, Shattered Crossroads, Ashen Bastion) si se quieren jugar; despliegue; IA autoaprendizaje 3 niveles y auto-juego auditoría; UI.
- IA AUTOAPRENDIZAJE v0: engine/ai.js (Brain REINFORCE softmax lineal, features por decisión; decide/choose/pickUnits/pickTarget/shoot/fight/charge/moveOrder macros/deployPoint/terrainPoint/goFirst/discardCards), engine/terrain.js deployUnits, tools/train.js nivel [N], tools/eval.js A B [N], pesos ai_weights_{easy,medium,hard}.json (40/400/2000 partidas, T 2.5/0.8/0.25). PRIMERA EVALUACIÓN: sin diferencia de nivel (hard 37/80 vs easy; hard 28/80 vs medium) → la señal de aprendizaje es débil. SIGUIENTE: mejorar aprendizaje (recompensa por turno/VP, lr, features, entrenar en espejo con mismo ejército, comparar contra heurística base de sim_test) hasta que difícil>medio>fácil de forma medible.
- IA v1: prior heurístico (feature 10) + recompensa mezcla (resultado final + VP ganados desde la decisión) + entrenamiento 50% vs heur/50% self-play en espejo; tools/train_best.js (checkpoints, conserva el mejor vs heur). Niveles = misma política aprendida (ai_weights_hard.json) con temperatura de juego distinta: easy T10, medium T1.6, hard T0.15. Eval (100 partidas vs heurística): easy 27%, medium 44%, hard 47%; hard vs easy 56%, hard vs medium 50% (la brecha medio–difícil es pequeña: TODO más señal/features, p. ej. lookahead o simulación rápida). El aprendizaje sigue siendo ruidoso (±6%).
- Auditoría: ver tools/RULESAUDIT.md (excepciones y solapes corregidos)
- 2026-12-16 auditoría semillas 2-4 (300 partidas): 0 excepciones; solo INV-DEPLOY residual (franja 5"). Siguiente: invariantes PV tácticas/giros, pendientes del motor, UI.
- Invariante PV por turno añadido (<=8); semillas 5-6 limpias salvo INV-DEPLOY. Siguiente: pendientes del motor (PROGRESO), luego UI.
- g.heal central (respeta noHeal) usado en 24 curaciones de manuales; sweep sin excepciones. Quedan 4 curaciones con patrón distinto (10,15,20,27). Siguiente: Go Down Fighting listener, Heralds, Riders of Ruin, Stolen Animus; luego UI.
- Curaciones 10/15/20 con g.heal; Go Down Fighting ahora caduca (turno capturado). Siguiente: Heralds (3D6), Riders of Ruin flyMove, Stolen Animus; luego UI.
- Heralds: lectura literal (3D6 suma) ya en engine; Stolen Animus ok; Riders of Ruin: translate ahora bloquea el paso por modelos enemigos sin FLY y flyMove recibe blockers. Motor: pendientes menores restantes (chanting, curvedShots, moveTowardEdge, moved event). Siguiente: UI (3D, popups, dados, cozy, PWA).
- UI v1 (ui/): carátula cozy, PWA auto-actualizable (sw.js V='aos-v001', subir V en cada push), motor empaquetado (node ui/build.js; esbuild en /tmp/bundler: npm i --prefix /tmp/bundler esbuild), reproducción IA vs IA en canvas 2D. Probado vertical/horizontal sin errores. Siguiente: humano vs IA (el motor es síncrono: plan = Worker + XHR síncrono a un fetch del SW que espera la respuesta de la UI), popups arrastrables, dados visibles, vista 3D (modelos rama modelos), activar GitHub Pages (el usuario debe hacerlo en Settings>Pages: rama main, carpeta /).
- Humano vs IA (núcleo): engine/human.js = agente humano por REEJECUCIÓN DETERMINISTA (ranuras numeradas; NeedDecision con {slot,type:note|yn|list|units|move|tap,...}); g.note('table'|'dice') en attack() (tabla con números necesarios y dados de cada arma); g.humanSeats; resetIds() para determinismo. ui/entry.js: AOS.playHuman(o,answers)->{need,snap,log}|{done}. Prueba auto (/tmp/auto.js): partida completa en 195 reejecuciones, 2 s. FALTA en UI: popups arrastrables (yn/list/units/note table/dice con animación), toque en tablero para tap/move/deploy, avisos de acciones automáticas ANTES (dispatch: g.note('auto') en traits/automáticas), ward rolls en dice, modo rápido opcional.
- UI humano vs IA v002 FUNCIONA (playwright: partida completa, popups arrastrables, tabla antes de tirar, dados rodando, taps de despliegue/terreno/mover). Modo rápido opcional (⚡). Despliegue ahora prueba varias formas (anillo/filas) por toque. Falta: g.note('auto') para acciones automáticas del motor (avisar ANTES con OK), ward en dados, etiqueta de fase en la barra, vista 3D, tabla para cargas/conjuros/otras tiradas (charge roll), partidas guardadas.
- v004: avisos 'auto' (IA usa habilidades/commands, traits automáticos) antes de ocurrir; tabla2+dados para carga y ward; etiqueta de fase. Siguiente: vista 3D (modelos rama modelos), partidas guardadas, mortales/conjuros con tabla.
- v005: partidas guardadas (localStorage aos_save_v1 = opciones+respuestas; válidas mientras el motor sea determinista igual: si se cambia el motor, las guardadas pueden desincronizarse). Siguiente: vista 3D.
- v006: vista 3D (ui/view3d.js + three, modelos en ui/models/*.bin generados con tools/mk3d.py desde rama modelos: color por vértice, 2500 caras; 9 MB; faltan modelos de armies 33,35,40,42 y unas pocas unidades -> cilindro). Botón 3D/2D en la barra; taps en 3D por raycast. Siguiente: carátula con modelos 3D girando; modelos de las armies sin carpeta (buscar en Malkavich); tabla+dados para conjuros/mortales; ajustes de cámara (pan).
- v008: carátula 3D con piezas girando (View3D.coverInit), modelos a 5000/12000 caras (18 MB). mk3d.py usa worktree /tmp/mwt (git -C /home/claude/aos worktree add -f /tmp/mwt modelos; MOD=/tmp/mwt/modelos). Pendiente: colores algo lavados (vertex colors sRGB→lineal), modelos de armies 33,35,40,42, tabla+dados conjuros/mortales.
- v010: modelos para armies 33,35,40,42 (fallback por nombre de unidad entre todas las armies); sin modelo solo: Fusil-Major on Ogor War Hulk, Alchemite War Forger, Witch Aelves, Mantrappers. Conjuros: tabla+dados; daño mortal: aviso. Color vertex en lineal (exp 1.6).
- moveTowardEdge (translate) y curvedShots (shootTargets + attack con edgePt) implementados; PENDIENTES_HABILIDADES.md está OBSOLETO (generado antes de los manuales; no usar). Siguiente: datos de mapa, IA medium vs hard.
- IA: eval 60 partidas vs heurística: easy 21, medium 22, hard 19 (ruido); hard>easy 44/80, hard<medium 35/80. train_best hard 6x1200: sin mejora (46 mejor, oscila 23/40). Niveles solo difieren en temperatura. Idea: aprendizaje más estable (lr menor, baseline por contexto), features de lookahead; o easy con X% decisiones aleatorias.
- IA: añadido eps (decisiones aleatorias) easy .45 / medium .12 / hard 0. Eval 150: hard>easy 82-61, medium>easy 88-53, hard≈medium 77-72. UI v011.
- Fix addFx(undefined) (Roaring Headwind), oráculo INV-VP afinado (twists por unidad pueden dar >2; falso positivo). Audit 21-23: 0 excepciones. UI v012.
- Mapa: data_maps.json ya tiene nombres de objetivos (Dracothion, Vulcatrix, Nagendra, Ignax, Behemat) y coordenadas estimadas (VERIFICAR). Sin fuente adicional en proyecto/mods para reliquias/tamaños. CIERRE de ciclo automático; pendientes: ver lista.
- AUDITORÍA FRASE A FRASE (inicio): hallazgos del libro p55 (pre-batalla). CORREGIDO: secuencia completa (engine/prebattle.js): roll-off con dados visibles → ganador elige atacante/defensor → atacante y luego defensor eligen regimiento y mejora → defensor elige lado (Aqshy/Ghyran → mazo de twists), mapa (horizontal/diagonal) y territorio → terreno (defensor primero) → despliegue (atacante primero) → ronda 1: el ATACANTE decide quién juega primero. Antes todo estaba fijado (atacante J1, horizontal, Aqshy, picks del menú). Terreno: medidas reales del mod (Ruined Domicile ≈6,0×2,0", Ravaged Shrine ≈3,2×1,5", giro 90° permitido) — con 6×4 el mapa diagonal no admitía las 4 piezas. Distancias a territorio enemigo exactas (semiplano). Despliegue: recolocación por huella si no cabe. IA deploy/terreno genérica en cualquier mapa. UI: territorios dibujados desde el mapa elegido (2D y 3D), el menú ya no pide regimiento/mejora. INV-DEPLOY residual eliminado (0 en 400 partidas). UI v013.

## Modo GH 2026-27 (en curso)
- engine/gh.js: datos de los 12 battleplans (objetivos y territorios 4×4 por rectificación de fotos, tolerancia <0,5"), puntuación por plan, furia/rabia (Raising the Heat, Simmering Rage, Eruption of Fury, Fight Through the Pain, Ignite Fury).
- Pendiente: tablero 60×44 en game.js/terrain.js/ai.js, twists como popups, Battle Tactics, oráculo (límites: terreno del mod sin orientación verificable respecto a los objetivos; nº de rondas GH tomado del Core, no de las fotos; frase cortada del plan 6).

## Modo GH 2026-27 (estado 22-dic)
- 12 planes de batalla (60×44, 5 rondas), terreno del mod Poro, territorios/objetivos de las fotos, furia/rabia, twists, Place of Power, Battle Tactics (6 cartas, hideout/fugitivo, 5 VP, iniciativa), IA con autoaprendizaje en decisiones `choose`.
- Corregido: el tablero interno estaba en 30×22 en GH (ahora `ghSetup` fija W/H/BOARD).
- UI: selector «Campo de batalla» (clásico o plan GH 1-12), vista 3D escalada; sw `aos-v129`.
- Oráculo: `audit/gh_oracle.js` (invariantes + lista de LÍMITES dentro del propio oráculo).
- Pendiente: tácticas nunca cumplidas (1A,1C,2B,3B,3C,5A,5C,6B), elección de cartas por autoaprendizaje, popups GH arrastrables en la UI, carátula cozy, recálculo completo de puntuaciones especiales en el oráculo.
- 22-dic: el oráculo GH (puntuación recalculada de los 12 planes) halló un fallo real: los «pares de objetivos» (planes 4, 7 y Violent Tremor del 10) comparaban objetivos del mapa y no los de la partida → nunca puntuaban. Corregido (sw aos-v132).
- 22-dic: Oráculo 2 GH (`audit/gh_oracle2.js`, independiente): geometría, movimiento, carga, disparo, lucha, daño/hp, control de objetivos recalculado, despliegue, furia/rabia, Place of Power, tácticas y tabla de dados (impactar/herir/salvar/perforación/ward/daño, estadística). Halló que los objetivos de GH se disputaban a ≤2" (círculo) en vez de «marcador de 40 mm a ≤3"» (Core 32.1 + actualización abril 2026): corregido con `cr` (sw aos-v134).

## Oráculo 3 GH (audit/gh_oracle3.js) — por experimento
Habilidades de arma (Crit Auto-wound/Mortal/2 Hits, Charge, Anti-X, Anti-charge) vs fórmula analítica; Eruption of Fury, Fight Through the Pain y Activate Place of Power repetidos miles de veces; territorio/distTo vs cuadrícula del libro (96000 puntos); control de objetivos por fuzz (11812); fuzz diferencial de 12 tácticas; χ² de d6 y 2D6. Resultado: sin violaciones (falso positivo 3B: la base entera fuera del territorio, el motor ya era correcto). Límites impresos dentro del oráculo.

## Oráculo 4 GH (audit/gh_oracle4.js) — geometría independiente + prueba de mutación
Cover (5800 casos: wholly on, behind, FLY, carga, Place of Power), control de terreno Core 32.3 (4539), frontera estricta de 3", tácticas 1B/1C/3A/3C/5C/6C (9000 cada una, 4 planes). 0 violaciones reales; 13 mutantes (reglas rotas a propósito) detectados. Hueco hallado en el oráculo 3: el ejército rival tenía bases ovaladas y quedaba fuera del fuzz → corregido (se tratan como redondas) y 2A recalculado con "wholly fuera" exacto. Pendiente anotado: el motor asigna el terreno que disputa una unidad al más cercano (Core 32.3 deja elegir al jugador) — 180 casos ambiguos en 500 estados.
Corrección derivada del oráculo 4: el control de terreno (Core 32.3) ya no asigna siempre el elemento más cercano; si una unidad está a ≤3" de varios, su jugador (humano por popup, IA por autoaprendizaje) elige cuál disputa. sw aos-v135.

## Oráculo 5 GH (audit/gh_oracle5.js) — cartas, 6A/2B, bordes exactos, mutación automática
- Las 6 cartas de Battle Tactics releídas de sus imágenes originales: texto sin diferencias con lo implementado.
- Motor corregido: 2B Outpost Resupply exige dos unidades DISTINTAS (una sin MOVE, "otra" que cargó); 6A Daring Rescue exige ataque de combate = arma cuerpo a cuerpo (antes valía cualquier baja en fase de combate, incluidos mortales de habilidades); fronteras "within 3/9/12" y "more than 6/9" robustas a error de coma flotante (1e-9).
- Cover: la errata de abril 2026 (TERRAIN, "Add the following") añade la definición por puntos más cercanos; la unión con Core 1.1 equivale a la errata, ya implementada; la altura no interviene (la regla habla de pasar sobre la huella).
- Mutación automática de gh_tactics.js: 113/123 mutantes detectados (91.9%), supervivientes equivalentes o de medida cero listados en el oráculo. Escenarios de borde exacto (≤X incluye X, "más de X" lo excluye) para 2A,2C,3A,3B,5A,5B,6B.
- sw aos-v136.

## Oráculo 6 GH (audit/gh_oracle6.js) — twists y Place of Power por experimento
Los twists de los 12 battleplans no tenían oráculo. Ahora, con dados y decisiones guionizadas: Channel Wrath, Collapsing Pass (250), Echoes of Blight City (150), coveted/All the Rage, ash-clouds, Tread Carefully/Violent Tremor, To the Ships, Arcane Charge (396, geometría independiente), Determined Defenders (1200), Spreading Warpfire (200), Emberstone (plan 2) y nuggets (plan 9). Mutantes de prueba detectados (radio de Arcane Charge, bonus de chanting, umbral 8+).
Motor corregido: (1) Channel Wrath ahora suma +1 también a las tiradas de CANTO (chanting) y solo al héroe que activó el Place of Power (antes: a cualquier mago/sacerdote y solo a lanzar); los 4 cantos del juego usan g.chant(); (2) Arcane Charge: "cruza un objetivo" usa el radio real del marcador (40 mm), no 2", y con varios Places of Power controlados elige el jugador (antes aleatorio); (3) Spreading Warpfire: "a 12" de un terreno en llamas" por distancia exacta entre rectángulos. Dizzying Rage no existe en Spearhead (sin unbind ni manifestaciones). sw aos-v137.

## Oráculo 7 (flujo de ronda: prioridad, iniciativa, underdog, final)
- `audit/gh_oracle7.js`: 40 partidas GH reales + 12 escenarios con dados/PV forzados (11 PV, empates, elegir ir segundo, underdog por PV). Recalcula desde el texto de GH 2026-27 (Wahapedia): iniciativa no cuenta si el rival lleva ≥11 PV; quien la toma no completa tácticas ese turno; su rival es SIEMPRE underdog hasta que él la tome; 5 rondas; victoria menor/empate por tácticas.
- FALLO REAL corregido en `engine/turn.js`: el underdog se recalculaba por PV cada ronda; ahora se bloquea (`_udLock`) tras una iniciativa tomada.
- Mutantes detectados: quitar el bloqueo (7 violaciones) y umbral 11→5 (5 violaciones).
- Límites impresos en el oráculo: sin puntos de mando en el motor, ronda 1 decide el atacante, texto GH parcial de Wahapedia.

## Oráculo 8 (preparación: terreno, objetivos, despliegue, fury inicial)
- `audit/gh_oracle8.js`: objetivos = libro en los 12 planes; terreno (>3" borde, >6" entre elementos como AVISOS de datos del mod; plan 7 ≤12"); despliegue de 12 planes × semillas × 2 atacantes: orden alternado desde el atacante, wholly en territorio propio, >9" del territorio enemigo, sin solape; banda 6–9" con agente adversario; fury inicial atacante 1 / defensor 2.
- FALLOS REALES corregidos (Core 10.0/10.1): (1) el despliegue GH no alternaba (colocaba todo el atacante y luego el defensor) → ahora alterna unidad a unidad, el jugador elige la unidad; (2) distancia mínima 6" (Spearhead) → 9" del territorio enemigo; (3) «wholly within» solo miraba el centro de cada peana → ahora toda la peana (cfg.distOut).
- Mutantes detectados: 9"→6", sin alternar, solo centros.
- Límites impresos en el oráculo (ovaladas excluidas, cajas del mod para terreno, orientación del terreno sin segunda fuente, etc.).

## Oráculo 9 (reglas centrales: movimiento, carga, retirada, coherencia, pile-in, orden de combate)
- `audit/gh_oracle9.js`: 60 partidas GH observadas (envuelve doMove/doCharge/pileIn/fightPhase) + experimentos dirigidos (probabilidad de carga por distancia, retirada D3, correr, normal move). Comprueba: no mover en combate, fin fuera de rango de combate (combate = ≤3" Y visibles, Core 7.0), distancias máximas, coherencia ½" (2 vecinos con 7+), solape/tablero, carga acaba a ≤½", pile-in ≤3" / sigue en combate / no más lejos, alternancia de Fight, Strike-first/last, «cada unidad en combate debe luchar».
- FALLO REAL corregido (Core 14.3): la carga exigía recorrer distancia−0,3" (tirada ≥ gap−0,3) cuando la regla solo pide acabar a ≤½" (tirada ≥ gap−0,5"). Ej.: a 7,4" el motor pedía 8+ (15/36) en vez de 7+ (21/36). Ahora necesita gap−0,5". Nueva línea base sim_test 0 1 1: {"w":0,"vp":[14,8]}.
- Mutantes detectados: carga 0,3", mover en combate, retirada D3+1.
- Límites en el oráculo: ovaladas, camino del movimiento no verificado (solo posición final), visibilidad del motor, objetivo del pile-in aceptado si existe uno válido.

## Oráculo 10 (secuencia de ataque, modificadores y topes, daño, objetivos de ataque, Guarded Hero, devolver modelos)
- `audit/gh_oracle10.js`: probabilidades recalculadas del texto del Core: impactar/herir con suma de modificadores y tope ±1 (13 combinaciones × 5 valores), salvación con tope +1 y sin mínimo + Rend (220 combinaciones), 1 sin modificar siempre falla; secuencia de daño (salud, bajas, residuo, destrucción, ward por punto, mortales); rango de cuerpo a cuerpo (<3") y disparo (≤Rango); disparo prohibido en combate / tras correr o retirarse / solo contra unidades en combate; Guarded Hero (−1, 12", Monster, guardián Hero); coherencia tras bajas (18.3); devolver modelos (22.0).
- Sin fallos del motor encontrados (el motor ya cumplía todas). 7 mutantes manuales detectados (tope de salvación, tope de impactar, ward >, 12"→9", sin fixCoherence, melee ≤3", herir sin tope).
- Límites impresos en el oráculo.

## Oráculo 11 (audit/gh_oracle11.js) — movimiento por trayecto y Regla de Uno
- Envuelve translate/pileIn/doCharge/doMove/doShoot/doFight en 30 partidas GH reales + escenarios dirigidos (enemigo en el camino, rozando <3", FLY, retirada con enemigo detrás/al lado, carga con enemigo en medio, borde, distancia exacta).
- Verifica por trayecto (muestreo 0.05"): no entrar en combate en ninguna parte de Normal Move/Run, no atravesar modelos enemigos (carga, retirada, pile-in), no acabar en combate (normal/run/FLY), retirada acaba a ≥3", carga acaba a ≤½", tablero, solapes, distancia ≤ Move. Regla de Uno (Core 5.3/28.2): una habilidad de movimiento por fase, un disparo, una carga, una lucha (salvo doble lucha), sin disparar/cargar tras correr/retirarse salvo fx, Once Per Phase/Turn/Battle.
- Resultado: sin violaciones; el motor no cambió. Mutantes detectados: sin dEnter, FLY apagado, retirada sin comprobar combate, tablero, correr+disparar, acabar en combate, carga atravesando modelos (pathBlocked off).
- Límites dentro del oráculo (9): trayecto rectilíneo rígido, modelos propios atravesados = AVISO (215 en 30 partidas; el motor deja esquivar a los propios), sin verticalidad, solo bases redondas, habilidades de colocación/teletransporte, banderas oncePer* del motor, reservas.

## Oráculos 11–13 y exactitud de movimiento (22-dic-2026)
- **Movimiento por trayecto de cada modelo** (`engine/paths.js`): grafo de visibilidad + Dijkstra alrededor de modelos de otras unidades (propias y enemigas, Core 15.0); peanas redondas y ovaladas; `pathCheck`, `modelPathOK` (pile-in), `whollyWithin`. `translate`/`doCharge`/`pileIn` usan los desvíos; el coste del desvío cuenta para el movimiento y la tirada de carga.
- **Verticalidad**: muestreo del coste vertical cada 0.05" (antes 0.25").
- **Errores reales corregidos**: refuerzos medían el borde con un tablero fijo de 30×22 (en GH 60×44); «totalmente dentro del territorio» solo miraba el centro de la peana (refuerzos y 6 habilidades de despliegue: manual 08, 09, 13, 27, 34, 38).
- **Oráculo 11** ampliado (trayectos, vertical, ovales, colocación por habilidad, D1–D11). **Oráculo 12**: banderas «Once Per» de las habilidades de los 43 ejércitos contra `compiled/abilities.json`. **Oráculo 13**: visibilidad 3D independiente con las mallas OBJ originales (Möller–Trumbore): 0 casos permisivos; el motor es ~5% más restrictivo por la rasterización.
- Límites declarados dentro de cada oráculo. SW `aos-v141`.
- **Puntos de mando de GH**: no aplican. Core p.28: sin la sección Commands se ignoran las habilidades con símbolo de CP; Spearhead no usa Advanced Rules. Los comandos de las cartas de battle tactic ya están en `commands.js`. Declarado como límite en el oráculo 12.
- **Módulo opcional «Reglas avanzadas: Comandos»** (`engine/cp.js`, casilla en Opciones de la partida; desactivado por defecto): 4 CP por ronda (+1 underdog, se pierden al acabar la ronda), 1 comando por unidad y fase, 1 vez por ejército y fase; Rally, Redeploy, At the Double, Magical Intervention, Covering Fire, Counter-charge, Forward to Victory, All-out Attack (+1 impactar/−1 salvación, GH 2026-27) y All-out Defence. El humano decide con popup; la IA con el selector de autoaprendizaje. Oráculo 14 (7 mutantes detectados). Power Through no figura en el glosario GH 2026-27: no implementado. SW `aos-v142`.

## Comandos CP (módulo opcional) — verificación frase a frase (22-dic-2026)
- Fuentes: Wahapedia (Core Rules, «Commands 2026-27»), Rules Update nov-2026, Core Advanced p.29-30.
- Power Through implementado (D3 mortales al objetivo con menor Health + movimiento hasta su Move; puede atravesar/acabar en el combat range solo de las unidades que estaban en combate con ella: regla `noCombatExcept`). Oráculo 14 D8/D8b con mutantes detectados.
- All-out Attack: +1 impactar (incl. Companion) solo para esa habilidad; −1 salvación hasta fin de turno sin acumular. All-out Defence: +1 salvación hasta resolverse la habilidad.
- Ventanas de comandos «Enemy…» al FINAL de la fase (Core 12.0: primero actúa el jugador activo); oráculo 14 `CP-orden` y cobertura de todos los comandos.
- Regresión: oráculos 1–14 sin violaciones; sim_test base idéntico.

## Oráculo 15 — fidelidad de perfiles (22-dic-2026)
- A) motor vs data/*.json en los 43 ejércitos (modelos, Move, Health, Save, Control, Ward, keywords, armas, peanas, general): 213 unidades, 359 armas, 2088 comprobaciones, sin violaciones. B) contraste independiente con el PDF original por OCR (audit/ocr15): 192 armas confirmadas del todo, 96 parciales, 5 conflictos revisados a mano (OCR), sin errores de dato. Mutantes (Health, Ward, arma del PDF) detectados. Límites listados en el propio oráculo.

## Oráculo 15 — contraste con tarjetas oficiales del mod (v7.1.0) · 23-dic-2026
- Partes C/D/E: estadísticas, palabras clave, texto de habilidades y tablas de armas contra 354 tarjetas oficiales (OCR zonal, `audit/tools/mod_cards.py`, `audit/ocr_mod*/`). Estadísticas confirmadas 649/664, 0 conflictos; armas sin errores reales.
- 6 diferencias reales de texto (tarjeta más nueva que el PDF de marzo) corregidas en datos y motor: The Quarry (cualquier unidad enemiga, también en reserva), Savagery Upon Savagery (sin condición de Ataques), Sustained by Gore (muerte de modelos → Heal D3), Black-hearted Conqueror (0 DPP cuenta como 1 DPP a ≤6"+3"/DPP y visible), Discorporate de Cursed Shacklehorde (Once Per Turn (Army), 3+, resto del turno), Glorious Death (sin condición de 12" del general). Parte F del oráculo vigila que no se reviertan.
- Pendiente: 71 frases no confirmadas por OCR ilegible (`audit/frases_no_confirmadas.json`) y 134 cabeceras de temporización a revisar (`audit/diferencias_temporizacion.json`, casi todas ruido de OCR).
- Regresión: oráculos 1–15 sin violaciones; sim_test base idéntico. sw `aos-v144`.
- 7.ª diferencia corregida: Great Snarlin' Howl (Snarlpack Huntaz) suma también +1 a Rend (tarjeta oficial); Summon Loyal Subjects: texto «of this unit» alineado con la tarjeta (el motor ya medía desde el HEROE). Revisadas a mano las 71 frases pendientes: el resto son ruido de OCR o formato, sin diferencias. sw `aos-v145`.

## Oráculo 16 — erratas oficiales de Spearhead (PDF Warhammer Community, oct/nov 2026) · 23-dic-2026
- Fuente oficial descargada y leída: «Rules Updates» oct (28-oct) y nov (18-nov) 2026, y abril 2026 (Fangs). Mi dato (PDF de marzo + erratas de abril parciales) iba por detrás: el OCR de las tarjetas no mostraba muchos cambios.
- Corregidos en datos+motor: Scent of Blood (+1 impactar y +1 herir, «este turno»), Sustained by Gore (Heal D3 sin condición; revierte un error mío anterior), Blessing of Khaine / Mounting Dread / Death Stalkers / Covered in Mud / Scaled Aegis / Followers of Huanchi / Aura of Antiquity (Once Per Turn (Army), Your Combat Phase) / Cursed to Rise Once More (End of Your Turn) / Locus of Diversion (sin Once Per Turn) en temporización, Frazzleburned Scrap (pasiva), Harness Daemonic Power (+1 DPP), Thrashing Desperation (5+), Visions of Glory (4+), Rage of Arkhar (nombre y +1 Ataques y Rend), King of Shambling Bones (cualquier unidad), Great Snarlin' Howl (+1 Rend), Glorious Death (attacking model), REINFORCEMENTS en Dominator Engine, Grundstok Thunderers, Rotmire Creed, Brute Ragerz, Saurus Warriors 5+5.
- `audit/gh_oracle16.js` + `audit/errata_spearhead_nov2026.json`: 82 aserciones. Pendiente: PDF de diciembre 2026 no localizado. sw `aos-v146`.

## Oráculo 17 — PDF oficiales por ejército (Warhammer Community)
- Fuente independiente: un PDF oficial gratuito por ejército Spearhead (API de descargas de Warhammer Community, 49 PDF; 41 coinciden con ejércitos digitalizados). Analizador propio `audit/tools/parse_official.py` (PyMuPDF) → `oficial_snapshot.json` + `oficial_manifest.json`.
- `audit/gh_oracle17.js` compara ~4300 campos: reglas de ejército, composición, estadísticas, keywords, armas (cifras y habilidades), habilidades de unidad (nombre, tiempo, texto). Autoprueba: 10 mutaciones sobre 60 sitios cada una, todas detectadas.
- Errores reales corregidos: Noisy Racket, Rotwood Staff, Jaggedy Blade, Sharp Stuff, Snarlfangs' (Wheelas), Murderlust (point), Brazier of Holy Flame (friendly), Decisive Commander, Pestilent Breath (roll), Gardener of Nurgle (texto + motor: se retira al ganar el rival el control, Ward mientras contesta), Pack Hunters (Any Combat Phase), Wither (within, no wholly; motor), Predatory Fighters, Skilled Manipulator, Infested with Wonders, Pulverising Girth, Deathmarch, Oaths of Darkness, Lead the Seething Horde.
- 68 diferencias revisadas a mano (límites de lectura del PDF / estructura) listadas con `--rev`; 56 explicadas por erratas posteriores; 40 de PDF anterior a la fuente de datos (no juzgables).
- Límites (también dentro del oráculo): 8 ejércitos oficiales no digitalizados; sin «Rules Updates» de diciembre; categoría de regla no verificada; texto normalizado.

## 10 ejércitos oficiales nuevos (46–55) · 23-dic-2026
Sylvaneth Spitewing Flight, Cities of Sigmar Zenestra's Zealots, Khazalite Holds (Drakkblud's Clanguard, Magmic Fyrd), Sons of Behemat Stone Lobbas, Seraphon Claws of Tepok, Ogor Mawtribes (Warglutt Marauders, Mawseeker Mob), Daughters of Khaine Khainite Shadow Coven, Hedonites of Slaanesh Epicurean Revellers. Datos generados desde los PDF oficiales; un manual de motor por ejército (engine/manual/46–55).
Motor nuevo: evento afterShoot, fase 'start' de habilidades, ventana de disparo posterior, chargeLow, mustCharge, runFloor, pileExtra, hitFailMax, wardRollBy, armas por papel de modelo, rerollHook con objetivo, marcadores.
Oráculo 11: falso positivo CHARGE-end corregido (objetivo reliquia o peana no circular) y declarado como límite. Límites y dudas de los nuevos ejércitos incluidos en el oráculo 17. Todos los oráculos salen 0.

## Oráculo 18 — verificación independiente de los ejércitos 46–55 contra los PDF · 23-dic-2026
Lee los PDF con `pdftotext` (no PyMuPDF, no el snapshot del oráculo 17, no el generador) y compara: 56 armas (alcance, A, impactar, herir, rend, daño, habilidad), Move/Health/Save/Control y palabras clave de 39 unidades, tamaños de unidad, y el texto y el tiempo de 130 habilidades palabra por palabra; todas las habilidades existen en su manual; 160 partidas con cada regimiento y mejora; sondas de reserva (47 ronda ≥2 a ≤6" del enemigo; 49/52/53 a ≤1" del borde y >6" de todo enemigo). 13 autopruebas de mutación, todas detectadas.
Resultado: sin errores de datos en 46–55 (también 49 y 53, que el oráculo 17 no comparaba). Diferencias explicadas: «Setup» vs «Set up», regla sin título en el PDF (49), etiquetas «Note»/«Setup». Límites y dudas (borde de 49/53 = algún modelo, 52 = todos), habilidades sin ejercitar en partidas: dentro del propio oráculo.

## Oráculo 19 — pruebas dirigidas de reglas de los ejércitos 46–55 · 23-dic-2026
29 grupos / 197 comprobaciones con valores esperados escritos a mano desde el texto del PDF (sin leer los manuales): control, ward, impactar, herir, rend, ataques, carrera/carga, movimiento, coherencia, Crit, marcadores, cauldron y reservas del recuento de Favour Most Fickle, en casos frontera (dentro/fuera del radio, con/sin la condición, con otra opción de regimiento/mejora). Resultado: sin fallos del motor. 6 autopruebas de mutación del motor, todas detectadas (una se reforzó: el control mínimo 1 ocultaba el −3 de Toad Stink y el radio 9"/10" no se medía en 9,3"). Límites y dudas dentro del oráculo (no prueba efectos con dados ni movimiento).

## Oráculo 20 — habilidades con dados (ejércitos 46–55), dados forzados · 23-dic-2026
21 grupos / 106 comprobaciones: se sustituye el generador de dados por una cola y se verifican, con los valores del PDF, umbral (2+/3+/4+/6+ con el valor justo por debajo y por encima), cantidad de dados tirados, efecto exacto (mortales, curación, modificadores, ward, control, Strike-last, Move) y bonos a la tirada (+1 si es el quarry, +1 con Blot Toad a ≤3", +2 con cauldron lleno…). Resultado: sin fallos del motor (los 9 avisos iniciales fueron errores de la propia escena: unidad equivocada, enemigo cercano de más, can() no consultado). 6 autopruebas de mutación detectadas (una exigió comprobar el nº de objetivos ofrecidos). Límites y dudas en el propio oráculo; no prueba movimientos/colocaciones ni Scoff Down Fresh Flesh ni Lady of the Wheel.
