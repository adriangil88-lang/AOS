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

## Oráculo 21 — movimiento, colocación y dados restantes (ejércitos 46–55) · 23-dic-2026
23 grupos / 142 comprobaciones, dados forzados y escenas montadas desde el texto del PDF: Stoke the Fire (D3+4 sólo en Roaring Fyrestream; un D3 por cada 1 del general al disparar, sin ward), Halo of Flames (ward 4+ ese turno, −1 a las salvaciones desde el siguiente), Fyrespawn, Hungry Gobbler, Lucky Rock, Drop/Toss/Roll, Bowled Over (3+), Scoff Down Fresh Flesh (las 3 opciones), Brutish Barging (2D6, no acaba en combate), Hunger Pangs (D3/D6 y 9"), Bleed Them Pale (6"), Dance of Death (2D6, acaba en combate), Stand Fast, Excess of Violence, y colocaciones: Sudden Ambush, Fiery Reinforcements, More Ogors (cada unidad en reserva), Shadow Leap, Guided By Inghilde, Irresistible Soul-Musk, Circling Flocks (D3 modelos, a ≤6" del borde), Harmless Hopping y Blot Toad de despliegue.
**Fallo real encontrado y corregido:** Hunger Pangs (53) evaluaba «entera a ≤9" del general» unidad por unidad DURANTE el movimiento, así que si el general avanzaba hacia una unidad lejana ésta pasaba a tirar D6 en vez de D3. Ahora se calcula antes de mover a nadie. La prueba (unidad a 9"–12" con el general moviéndose hacia ella) lo vigila.
12 autopruebas de mutación, todas detectadas. Límites y dudas dentro del propio oráculo.

## Oráculo 22 — alcance y caducidad de modificadores (ejércitos 46–55) · 23-dic-2026
15 grupos / 76 comprobaciones: para Bold Spirit, Leaves on the Wind, Heartwood Hunting Horn, Fervent Rush, Ardent Demand, Fanatical Followers, Honour Those with Gazul, Well-Honed Tactics, Close One Eye!, Surly Sorts, Peppered with Hallucinogens, Fury of the Flock, Swooping Assault, Shadowmasked y Shadow Avatar se verifica QUIÉN recibe el efecto (a ≤3"/≤12", no Héroes, no el general…), QUÉ ataques (sólo CC / sólo disparo / todos / sólo una arma), cuándo se puede usar (can()), cuántas veces (turno/batalla) y CUÁNDO caduca (turno, inicio del turno propio, al salir del combate). Sin fallos del motor. 12 autopruebas de mutación, todas detectadas. Límites y dudas (Bold Spirit 3", Fury of the Flock sobre el general) dentro del oráculo.

## Oráculo 23 — temporización y límites de uso en partidas reales (46–55) + determinismo · 23-dic-2026
88 partidas (todas las combinaciones regimiento×mejora de los 10 ejércitos) y ~1.090 usos reales de habilidades comparados con el campo «t» del PDF: fase, quién (Your/Enemy/Any), Once Per Battle/Turn y (Army). Determinismo (misma semilla ⇒ mismo resultado y mismos usos) en 4 ejércitos.
**Fallo real encontrado y corregido (motor, `dispatch.js`):** el despachador NO aplicaba «Once Per Turn» / «Once Per Turn (Army)» a las habilidades de UNIDAD (sólo a las de ejército), así que p. ej. Peppered with Hallucinogens (51) se usaba 2 veces en el mismo turno. Afecta también a Can't Stop (06), Great Snarlin' Howl (14), Ruinous Bombardment (16), Oathkeeper Apprentice Runestriker (48) y Dance of Death (54). Corregido en el despachador (por unidad / por ejército y turno).
10 autopruebas de mutación detectadas (1 mutante equivalente declarado). Habilidades sin ejercer en partidas y límites dentro del propio oráculo.

## Oráculo 24 — invariantes de estado y ciclo de vida de los efectos (55 ejércitos, ambos jugadores con manual) · 23-dic-2026
59 partidas GH de 5 rondas, 5.300 fronteras de fase, ~105.000 efectos y ~586.000 comprobaciones: caducidad de efectos (phase/turn/nextturn/round, sin «until» inválido), modelos ≤ tamaño inicial, daño < heridas, destruida ⇒ sin modelos, coordenadas finitas y dentro del tablero, sin solapes, coherencia al empezar el movimiento, PV enteros y no decrecientes, ganador = PV, ≤5 rondas, determinismo.
**Fallos reales encontrados y corregidos:**
1. Manual 07 (Blood Rites): `grant(round)` se llamaba en la ronda 5 de las partidas GH (5 rondas) y reventaba (`RITE[5]` no existe); el texto sólo define las rondas 1–4. Ahora la ronda 5 no concede nada. Antes toda partida GH con el ejército 07 se caía en la ronda 5.
2. Manual 16 (Grinding Advance): ponía además un efecto «noCharge» de un turno redundante con el de batalla (ronda 1); retirado (el efecto de batalla ya cubre la primera ronda entera).
8 autopruebas de mutación (en procesos hijo: motor y manuales) detectadas. Límites y dudas dentro del propio oráculo.

## Oráculo 25 — temporización y límites en partidas reales, ejércitos 1–55
`node audit/gh_oracle25.js [--selftest]`. Extiende el oráculo 23 a los 55 ejércitos: 220 partidas (cada regimiento y cada mejora al menos una vez), 3204 usos de habilidades comparados con el campo `t` del PDF (fase, quién, Once Per Battle/Turn/Phase, Army), incluidas las habilidades embebidas en el texto de una regla (p. ej. CACKLING ARRIVAL, LET'S GET STUCK IN). 371 habilidades temporizadas, 307 ejercidas. Sin violaciones; sin fallos reales de motor en 1–45. Autoprueba: 10 mutantes detectados. Límites (reservas «Setup», habilidades sin ejercer, mutante equivalente) dentro del propio oráculo.

## Oráculo 26 — ancla numérica por habilidad (estático, 55 ejércitos) · 23-dic-2026
`node audit/gh_oracle26.js [--selftest]`. Para cada una de las 667 habilidades del PDF localiza su bloque en el manual (cabecera «// Nombre — …» + definiciones auxiliares que usa) y exige que cada distancia N", umbral N+, «N mortal», bonificador y tirada D3/D6/2D6 del texto aparezca en ese bloque. 667/667 con bloque; 21 cantidades implementadas fuera del bloque quedan como exenciones, cada una con su ancla dirigida en el motor (comprobada; si deja de coincidir vuelve a ser violación). Sin violaciones ni fallos de motor. Autoprueba: 312 mutaciones sobre los ficheros de manual, 312 detectadas, 19 equivalentes declarados. Es ancla, no prueba de lógica (límites dentro del oráculo).

## Oráculo 27 — simetría de asiento y aislamiento de jugador (55 ejércitos) · 23-dic-2026
`node audit/gh_oracle27.js [--selftest]`. Juega cada ejército en los dos asientos (467 partidas), más espejos con dos manuales (17/17, 18/18, 17/18…) y bandas hermanas con unidades homónimas. Comprueba: sin crash, sin fugas (el rival sin manual no usa habilidades del ejército), fx con propietario válido, simetría de usos entre asientos, determinismo por asiento y escáner estático de literales de asiento. **Fallo real encontrado y corregido:** `g.unitAbilities` era un diccionario por «Unidad:Habilidad» sin propietario; con ejércitos que comparten unidad y habilidad (espejo, 17/18, 31/32…) la segunda instalación pisaba a la primera y la unidad del otro jugador ejecutaba el código con el `owner` equivocado (o una unidad rival sin manual usaba la habilidad ajena). Ahora el registro es por asiento instalador (`engine/dispatch.js`, proxy con `_curOwner`) y el despachador sólo la aplica a las unidades de ese asiento. Autoprueba: 2 mutantes detectados. `ui/sw.js` → aos-v152. Regresión: los 27 oráculos exit 0; baseline sin cambios.

## Oráculo 28 — aislamiento entre partidas y fuentes de no determinismo · 23-dic-2026
`node audit/gh_oracle28.js [--selftest]`. 58 escenarios (cada ejército con manual en un asiento + espejos y hermanas) jugados en 4 órdenes (directo, inverso, 2 barajados), un 5.º pase sin reiniciar los ids de unidad (como en la app), 8 en proceso nuevo, trampas de Math.random/Date.now y escáner estático de estado global. **Fallo real corregido:** las heurísticas de movimiento (`ai.js`, `sim_test.js`) repartían posiciones con `u.id%5`/`u.id%3`; como el id de unidad es un contador global que la app no reinicia, el resultado dependía de cuántas partidas se hubieran jugado antes (21 de 58 escenarios cambiaban). Ahora usan `g.ord(u)` (ordinal estable por partida, `engine/game.js`). Autoprueba: 4 mutantes detectados. `ui/sw.js` → aos-v153. Regresión: 28 oráculos exit 0; baseline sin cambios.

## Oráculo 29 — declaración estática de fase / quién / límite (55 manuales) · 23-dic-2026
`node audit/gh_oracle29.js [--selftest]`. Lee, sin ejecutar nada, las 340 declaraciones de habilidades de los manuales (`name:…,phase:…,who:…,oncePer…` y `unitAbilities['U:A']={…}`) y las compara con el `t` del PDF de las 381 habilidades con fase/turno fijado (incluidas las embebidas y las 64 que la IA no ejerce en el oráculo 25): fase, quién y límite (Battle/Turn/Round, «Army» exacto en unidades). Sin discrepancias ni fallos de motor. Autoprueba dirigida: 457 mutaciones en el texto de los manuales (fase, quién, límite quitado, Army cambiado), 457 detectadas. 43 habilidades con tiempo de fin de turno/Setup quedan listadas como sin declaración localizable (pasivas/hooks) dentro del oráculo; límites y equivalencias aceptadas también.

## Oráculo 30 — protocolo humano por reejecución (app real)
- Carga el mismo bundle que la app (`ui/engine.js`) y juega partidas completas con un jugador aleatorio respondiendo cada petición (note, yn, list, units, tap, move, casualty) como hace `ui/app.js`: protocolo válido, determinismo de la reejecución, prefijo del registro monótono, reintentos de posición acotados, PV/ganador coherentes.
- Resultado: 2 partidas completas (GH, asientos 1 y 2; 546 decisiones), 0 violaciones. Sin cambios en el motor.
- Autoprueba (`--selftest`): 8 mutantes del validador + 2 del bundle (hueco sin contar, respuesta no determinista) detectados, bundle restaurado.
- Límites dentro del oráculo (aviso auto antes del efecto no verificado, jugador aleatorio, UI real sin medir).

## Oráculo 31 — dados visibles en partida humana
- Instrumenta RNG.d6 y Game.note en 56 partidas con un asiento «humano»; atribuye cada tirada a su línea de código y exige un aviso de dados/tabla que la cubra (o `_rec` activo).
- FALLO REAL 1 (norma «los dados deben verse rodar»): ~15 sitios de habilidades (esqueletos, Regeneración, Pulled by the Winds, Signal the Advance, No Slacking, Always Take What You Are Owed…), movimiento D6 y mortales de retirada tiraban dados sin aviso (15 % de las tiradas). Corregido de forma central: `Game._wrapDice/_autoDie` emite un aviso `dice` (con el nombre de la habilidad) antes de aplicar el efecto; roll-off y prioridad usan `d6raw` (ya tienen su aviso). La UI omite «→» si no hay objetivo.
- FALLO REAL 2: la IA (`makeAgent`) caía al colocar los marcadores Blot Toad del ejército 51 (`deployPoint` y `pickTarget` suponían unidades con modelos) y `pickable` fallaba con marcadores sin `fx`. Corregido en `ai.js`, `game.js`; etiqueta de marcador en `human.js`.
- Resultado final: 56 partidas, 15 756 tiradas en 134 sitios, 100 % cubiertas, 0 caídas. Autoprueba (sin avisos / tirada oculta inyectada / control) OK. Límites declarados dentro del oráculo. `ui/sw.js` → aos-v154.

## Oráculo 32 — efectos automáticos anunciados antes de ocurrir
- Instrumenta heal, returnModels, translate, addFx y mortal en 56 partidas con asiento «humano» y exige un aviso (auto/tabla/dados/decisión) desde que acabó la última habilidad/evento de nivel superior hasta el efecto.
- FALLO REAL (norma «las acciones automáticas se anuncian ANTES con popup»): las pasivas disparadas por eventos (The Hunger, Bathed in Blood, Blood-woken Runes, Companion of the Hunt, mortales tras luchar…) se aplicaban sin aviso (3 % de los efectos; 4 sitios por completo). Corregido en el motor: `Game._ann` emite un aviso `auto` dentro de manejadores de evento (heal, returnModels, addFx, translate, mortal sin humano implicado); `events.js` cuenta `_inH`.
- Resultado: 1309 efectos en 209 sitios, 100 % anunciados. Autoprueba (sin avisos, control, `_ann` desactivado) OK. Límites dentro del oráculo (cobertura por «algún aviso», solo esas 5 primitivas, agente humano decide con IA). `ui/sw.js` → aos-v155.

## Oráculo 33 — tablas de ataque mostradas vs secuencia de dados real
- Modelo independiente (solo del reglamento): reproduce, con los números MOSTRADOS en la tabla (`note table`), la secuencia hit→wound→save/ward de cada ataque registrada en el aviso de dados; exige límites visibles (modificadores ±1, números 2..7), éxito→siguiente etapa, fallo→fin, y tabla antes de los dados. 56 partidas, 914 tablas, 905 reproducidas sin discordancia, 9 no concluyentes explicadas (mortales por impacto, críticos 5+, tentaciones), 0 violaciones tras corregir.
- FALLO REAL 1: con «Crit (Auto-wound)» el motor tiraba y MOSTRABA un dado de herir que no se usa (el jugador veía un herir fallado que aun así hería). Ahora no se muestra ni cuenta (el dado se consume para conservar la secuencia aleatoria); además el antiguo dado fantasma podía anular el auto-herir con «failLow».
- FALLO REAL 2: la tabla mostraba el modificador a impactar sin acotar (p. ej. +2) y el Cover como si afectara a todos los atacantes (la regla/FAQ lo evalúa por modelo). Ahora el número mostrado es el acotado y, si el Cover afecta solo a algunos modelos, la tabla indica cuántos y su número (`hitCov`); la UI lo muestra.
- Autoprueba: 7 casos del modelo + mutante «número mostrado +1» detectados. Límites dentro del oráculo. `ui/sw.js` → aos-v156.

## Oráculo 34 — prueba visual en navegador (Chromium headless, iPhone)
- `audit/gh_oracle34.py` (+ envoltorio `.js`): sirve `ui/`, arranca la app real, sustituye `AOS.playHuman` por una galería extrema con las formas reales del protocolo (table, dice de 62 dados, table2 de 14 filas, auto largo, yn largo, list de 16, units) y mide en 390×844, 844×390 y 320×568: ventana dentro de pantalla, scroll, fuente ≥12 px, botones ≥32 px, último botón alcanzable, arrastre, arrastre al extremo, dados que acaban mostrando su valor, menú sin desbordes y errores de consola.
- FALLOS REALES: (1) en ventanas largas la cabecera (asa de arrastre) se desplazaba fuera de vista con el contenido y la ventana dejaba de poder moverse → cabecera `sticky`; (2) tras arrastrar una ventana al borde, la siguiente aparecía allí, casi fuera de pantalla → `fitPop()` recoloca cada ventana dentro de la pantalla al mostrarla y al girar el móvil, y devuelve el scroll arriba.
- Resultado: 9 ventanas × 3 tamaños, 0 violaciones. Autoprueba con 4 mutantes CSS (ventana alta, sin arrastre, fuente pequeña, botones minúsculos) detectados. Límites dentro del oráculo (sin dispositivo real, galería sintética, sin 3D). `ui/sw.js` → aos-v157.

## Oráculo 35 — rendimiento de la reejecución (`audit/gh_oracle35.js`)
Mide el tiempo de cada toque (`AOS.playHuman`, que reejecuta la partida desde el inicio) con un jugador aleatorio sobre el mismo paquete que la app. Comprueba: P1 latencia por toque ≤ 3 s; P2 crecimiento no cuadrático (último tercio ≤ 25× el primero; lineal ≈ 5×); P3 partida ≤ 15 min; P4 sin pasos cuello de botella; P5 ningún error del motor tragado (`console.error`). Autoprueba de 6 comprobaciones (incluye un mutante de motor lento).
Fallos reales encontrados y corregidos:
- **Error tragado**: en `ghTacticsScore` (y en `reinforce`) un `try/catch` ignoraba la petición de decisión del jugador (elegir el elemento de terreno que disputa una unidad, Core 32.3) → la táctica Ambuscade se evaluaba como no cumplida. Ahora se relanza la petición.
- **Lentitud**: pasos de 4-6 s (13 vs 31) por el cálculo de rutas y las distancias entre unidades. Optimizaciones exactas (36 partidas comparadas antes/después: mismo resultado): caja envolvente y descarte por círculo en `crosses`, poda de vértices en `shortest`, caché de la forma de obstáculos, `unitWithin` con salida temprana y cota inferior. Máximo por toque en la pareja más pesada: 2,5 s (antes 4-6 s).
Límites (dentro del oráculo): se mide en Node, no en iPhone; pocas parejas de ejércitos; no se mide el dibujo 3D; la reejecución completa sigue siendo lineal en el avance (puntos de control no implementados).

## Oráculo 36 — integridad de la PWA y de lo publicado (`audit/gh_oracle36.js`)
Comprueba lo que llega al iPhone: W1 recursos de index.html y lista de caché del service worker coherentes y existentes; W2 versión V subida si cambió cualquier fichero cacheado (confirmado o no); W3 engine.js/data.js/view3d.bundle.js idénticos a lo que produce `build.js` desde las fuentes; W4 service worker ejecutado en entorno simulado (instala, borra cachés viejas salvo aos-hq, claim, GET desde caché con ignoreSearch, ignora no-GET, guarda modelos); W5 registro y aviso «Hay una versión nueva» (updateViaCache none, visibilitychange/pageshow/30 min, solo si había controlador, Actualizar/✕, safe-area); W6 manifest e índice de modelos. Autoprueba de 17 comprobaciones (16 mutantes + caso sano) pasa.
Resultado: sin violaciones; la publicación actual (aos-v158) es coherente. Límites dentro del oráculo: sin navegador/iPhone real, GitHub Pages no verificable desde aquí, modelos 3D no precargados sin conexión, texturas HQ remotas no verificadas, icono no cuadrado.

## Oráculo 37 — la IA decide por autoaprendizaje y los 3 niveles son reales (`audit/gh_oracle37.js`)
A1 cobertura dinámica (cada método de decisión del agente consulta a Brain.select en partidas reales), A2 el destino de retirada se aprende (≥3 opciones en moveC), A3 el motor no llama a métodos que la IA no define, A6 ni a métodos que el humano no define, A4 parámetros y pesos de los niveles, A5 fuerza (difícil>fácil, medio>fácil, difícil no peor que medio, pesos invertidos pierden). Autoprueba de 12 comprobaciones (incluye mutante real en partidas).
Fallos reales corregidos (norma: decisiones opcionales = autoaprendizaje o popup al jugador):
- **Perfil de arma** (Core 16.0, p. ej. Perfect Strike/Flurry de los Swordmasters, Cannonball/Grapeshot): el motor usaba siempre la primera opción para humano e IA. Ahora la IA lo aprende (`chooseProfile`) y el humano recibe un popup.
- **Dados de Destino** (Seraphon-like, ejército 08): decisión de uso por defecto → IA aprendida (`useDestiny`), humano elige qué dados con popup.
- **Blot Toad / Harmless Hopping** (ejército 51): el motor elegía el mejor punto por heurística; ahora el humano toca el punto (≤ d") y la IA elige entre los 6 mejores por aprendizaje (`pickPoint`).
- **Destino de retirada**: antes fijo (directo opuesto al enemigo); ahora la IA aprende entre alejarse, ir a un objetivo propio o a su zona de despliegue (pesos nuevos heredan los de «retirarse»).
Límites/dudas dentro del oráculo: la diferencia difícil–medio es pequeña (≈52-60 %); pregunta para una persona: ¿hacer el medio más flojo o reentrenar? Los pesos no se han reentrenado tras ampliar las opciones. `sw.js` aos-v159.

## Oráculo 38 — dependencias muertas y libertades de elección (`audit/gh_oracle38.js`)
B1 (estático): todo miembro de `g` que usa un manual debe estar definido en el motor/manuales. B2: toda habilidad cuyo texto da una elección («pick/choose/you can/you may/if you wish», 325 de 667) debe consultar al agente en su bloque o tener exención revisada con ancla en el motor (19, con motivo escrito). Autoprueba de 6 comprobaciones (incluye mutantes: definición eliminada, ag.choose eliminado, ancla rota, habilidad nueva sin decisión).
Fallo real corregido: `g.cards` NO EXISTÍA, así que Predict the Future (09), Cheat Destiny (09), The Officar's Order (05) e Infernal Gateway con descartes (09) estaban muertas (protegidas por `g.cards&&g.cards.x`, no fallaban: no funcionaban). Implementado en `cards.js`: `g.cards.predict` (mira hasta 3 cartas y las devuelve arriba/abajo en el orden elegido; popup al humano, aprendizaje a la IA), `toBottom`, `discarded`, `officar` (aparta una carta; su command la devuelve a la mano y no se puede usar en la misma fase; `commands.js`). `sw.js` aos-v160.
Límites dentro del oráculo: B1 léxico (no prueba que la definición se ejecute), B2 por palabras clave del texto en inglés, exenciones = revisión humana.

## Oráculo 39 — determinismo, guardar/continuar y navegador (`audit/gh_oracle39.js`)
Comprueba que la partida es una función pura de (opciones, respuestas): R1 mismo resultado al repetir (misma instancia, orden inverso e instancia recién cargada), R2 el registro solo crece, R3 las respuestas sobreviven a guardar→JSON→cargar, R4 ranuras = respuestas y no se modifica el array, R5 sin estado global entre partidas, R6 sensibilidad a semilla/respuestas, R7 sin Math.random/Date en el motor, R8 huella del motor en lo guardado, R9 sin Buffer/Node desprotegido (el motor corre en el iPhone). Autoprueba: 9 mutantes detectados.
Fallos reales corregidos:
- Lo guardado no llevaba versión del motor: tras actualizar la app, «Continuar» reejecutaba con otro motor y podía desincronizarse. Ahora `AOS.ver` (huella sha1 de motor+datos, inyectada por `ui/build.js`) se guarda en `ev`; si no coincide, la app avisa («puede no coincidir, toca para intentarlo») y ofrece descartar la partida.
- `engine/relics.js` usaba `Buffer.from` sin protección: en el navegador (iPhone) fallaba con ReferenceError al calcular alturas de terreno en Spearhead. Ahora usa `atob` si no hay Buffer (mismos bytes).
- Generador de respuestas del oráculo 30 producía taps NaN en Spearhead (polígonos de despliegue de otra forma): corregido (solo el oráculo).
Límites (dentro del oráculo): V8 vs JavaScriptCore (Math transcendente), 3 parejas con prefijos de 60 pasos, R7/R9 léxicos, huella no cubre cambios de app.js, sin migración entre versiones.

## Oráculo 40 — texto visible al jugador (`audit/gh_oracle40.js`)
Revisa en partidas humanas (7 parejas, ~460 decisiones/avisos y el registro) todo texto que llega a pantalla: T1 residuos de código (undefined, NaN, [object…), T2 vacíos, T3 opciones indistinguibles, T4 ruido de coma flotante, T5 longitud, T6 estructura de tablas, T7 texto acorde al tipo de decisión, T8 registro. Autoprueba: 13 casos sintéticos + mutante de motor en vivo.
Fallo real corregido: listas y selecciones con dos unidades de igual etiqueta (p. ej. «Arkanaut Company (5/5)» ×2) eran indistinguibles hasta pulsarlas. `engine/human.js` (`distinguish`) añade ahora « · en (x, y)» a las etiquetas repetidas de unidades distintas.
Límites en el propio oráculo: no renderiza el HTML de app.js (cubre el 34), no juzga idioma ni traducción, detección léxica, 7 parejas y 70–150 pasos, T3 solo para unidades distintas.

## Oráculo 41 — libro de puntos de victoria (`audit/gh_oracle41.js`)
Intercepta el array de PV y anota cada escritura en 106 partidas (53 ejércitos × General's Handbook y Spearhead, con manuales; 966 sucesos): V1 solo puntúan scoreTurn/ghScore (más el +1 de los Twists de Spearhead al final de ronda, auditado aparte), V2 enteros ≥0 al jugador activo, V3 exactamente 2 sucesos por ronda en orden de turno y 4/5 rondas, V4 delta = objetivos+giro+tácticas (Spearhead recalculado desde el control de objetivos), V5 registro = libro, V6 total y ganador recalculados (con desempate GH por tácticas), V7 underdog al empezar cada ronda, V8 cotas. Autoprueba: 2 partidas sanas + 8 mutantes detectados.
Sin fallos reales del motor esta vez; único ajuste: los Twists puntúan fuera de ghScore/scoreTurn por regla (se declaran como origen válido).
DUDA dentro del oráculo: desempate en GH por Battle Tactics, no verificado contra el texto oficial. Límites: GH solo por descomposición y cota (no recalculado por plan; eso es de los oráculos 5, 7, 8 y 10), IA vs IA con heurística, una semilla por pareja.

## Oráculo 42 — dados: generador, expresiones y tiradas reales (`audit/gh_oracle42.js`)
D1 uniformidad D6/D3 (600 000 tiradas, χ², p=0,001), D2 primera tirada con semillas consecutivas 1…60 000, D3 independencia (pares, autocorrelación 1–3, rachas), D4 sumas 2D6/3D6 contra convolución exacta, D5 las 17 cadenas de ataques/daño de data/*.json cumplen la gramática de dados y expr devuelve su rango, media, varianza y valores alcanzables exactos, D6 determinismo, D7 en 60 partidas (GH y Spearhead con manual; 25 440 dados crudos, 17 653 tiradas simples hit/wound/save): uniformidad cruda y de pares, rango entero 1–6, y suerte equilibrada entre jugadores (z=−1,17). Autoprueba: 9 mutantes (dado sesgado, correlación, semillas, D3, sumas, 2D6 mal hecho, constante, gramática, jugador con dados recortados). Sin fallos del motor.
Límites dentro del oráculo: un contraste no prueba perfección (sensibilidad ≈0,3 %), mulberry32 solo se audita en lo perceptible, solo tiradas simples dentro de partida, IA contra IA, sin presentación visual de dados.

## Oráculo 43 — robustez ante respuestas mal formadas (`audit/gh_oracle43.js`)
F1: los 24 métodos de decisión del agente humano con 45 respuestas hostiles cada uno (índices negativos/fuera de rango/decimales/NaN/cadenas/objetos/duplicados, movimientos sin destino, puntos nulos…) devuelven siempre un valor válido de su dominio; F2: las respuestas válidas no cambian; F3: 114 respuestas hostiles inyectadas en partidas completas (3 parejas, GH y Spearhead) no lanzan, son deterministas, dejan el estado sano y permiten ≥10 decisiones más. Autoprueba: 9 casos (7 mutantes del agente y 2 del paquete).
Fallos reales corregidos en `engine/human.js` (antes: 150 violaciones; ahora 0): pickFighter/pickUnits/splitTargets/chargeTarget/pickCasualty con índices inválidos devolvían undefined o más unidades que el tope (duplicados), moveOrder devolvía la respuesta cruda (tipo desconocido o sin destino → excepción), los puntos nulos o cadenas lanzaban excepción, decide aceptaba cualquier valor «verdadero» (−1, 'x'…) como «sí», useDestiny/discardCards fallaban con respuestas no listas. Ahora una respuesta inválida se traduce de forma determinista y segura (primera opción, «no mover», punto inválido que el motor ya vuelve a pedir, sí solo con `true`).
Límites dentro del oráculo: la normalización elige un valor seguro, no «la intención»; unidades sintéticas en F1; F3 cubre list/tap/yn/move de 3 parejas; la UI no envía respuestas malas (se protege el motor ante guardados manipulados o versiones antiguas).

## Oráculo 44 — información oculta (la IA no hace trampas)
`audit/gh_oracle44.js`: H1 estático (ai.js no nombra mano/mazo/apartadas ni el estado del generador), H2 metamórfico (cada decisión del agente IA se repite con la mano/mazo/apartadas del rival permutadas y con el estado de los dados cambiado: debe salir igual; solo la colocación aleatoria deployPoint depende del generador, por diseño), H3 el instrumento no altera la partida. 24 partidas, 22 421 decisiones, 13 278 con información oculta permutada: sin violaciones. Autoprueba: 4 estáticos + 2 mutantes de trampa detectados. Límites dentro del oráculo. Sin cambios de motor.

## Oráculo 45 — desempate de Glorious Victory (GH 2026-27)
`audit/gh_oracle45.js`: texto del Handbook (Wahapedia) y Warhammer Guild: empate de PV → victoria menor para quien completó más battle tactics; mismo número → empate. W1 ganador por partida, W3 Spearhead no desempata, W4 contador = registro, W5 ejecuta la expresión REAL de fin de partida (turn.js) con 800 estados. Autoprueba 8 casos con mutantes. Sin violaciones. La duda del oráculo 41 se mantiene declarada (fuente secundaria, no el PDF). Límites dentro del oráculo.

## Oráculo 46 — Battle Tactics (reglas generales, erratas y FAQ)
`audit/gh_oracle46.js`: recalcula sin `checks()` las condiciones 2C, 3C, 4A, 4B, 4C, 5B, 6B y compara con lo que completa el motor (439 comprobaciones en 60 partidas con las 15 parejas de cartas forzadas y progreso adelantado para llegar a Strike/Domination); B1 orden/1 por carta/2 por turno/5 PV/contador, B3 sin tácticas al tomar la iniciativa, B4 errata de Ambuscade (solo terreno no FACTION), FAQ de 6" (todos los modelos) y de HÉROES en reserva, B5 2 cartas distintas. Sin violaciones en el motor. Hallazgos: (1) la 7ª carta Scorched Earth (dic. 2026) no está implementada: DUDA declarada con la pregunta concreta; (2) medido: la IA real elige cartas variadas (solo el agente de prueba elige siempre 1 y 2). Un falso positivo propio de 6B (peanas poligonales) corregido en el oráculo reutilizando G.unitGap.

## Scorched Earth (7ª carta de Battle Tactics) implementada — texto del PDF oficial de Warhammer Community (10-dic-2026)
Set Ablaze (Once Per Turn (Army), End of Your Turn): hasta 3 unidades amigas sin habilidad ATTACK este turno (≤1 desplegada), cada una prende un terreno NO FACTION u objetivo que disputa; el jugador elige con popup (la IA por autoaprendizaje); permanece en llamas toda la batalla. Smoulder (3 distintos y ≥2 fuera del territorio propio), Ignite (controlas todos los Place of Power y usaste Activate Place of Power este turno), Incinerate (todo terreno no FACTION y objetivo fuera del territorio propio en llamas). Se ofrece como 7ª opción en la elección de 2 cartas. Oráculo 46 ampliado (B6 y 7A–7C, 21 parejas de cartas). Regresión completa: 44 oráculos exit 0, oráculo 30 sin violaciones, simulación base sin cambios. sw `aos-v164`. Dudas declaradas dentro del oráculo 46 (orden Set Ablaze/puntuar, terreno en territorio por centro, disputa ≤3", legalidad en juego igualado).

## Oráculo 46 ampliado (B7): condiciones de Battle Tactics en escenarios dirigidos
Recoloca las unidades en esquinas, cuadrantes, centro, borde del territorio y objetivos y compara motor e independiente en 17 condiciones (2A–7C salvo 1A–1C y 6A), 1600 evaluaciones cada una con casos positivos reales (solo 7B sin positivos): 0 discrepancias. Sin cambios de motor.
Oráculo 46 (B7 ampliado): 1A (daño en 3 fases), 1B/1C, 4B y 6A también recalculados con oyentes propios (1089 comprobaciones en partidas, 0 discrepancias). Límite declarado: 1C y 6A sin casos positivos observados (solo coincidencia en negativos).
Oráculo 46 (B8): casos positivos reales de 6A (rescate), 1B/1C (hideout y dos bajas) y 7B (Ignite) con el motor real (76 y 18 escenarios): 0 discrepancias. El rastreador independiente de 6A pasó a detectar el rescate por «último ataque de combate + baja posterior» (antes comprobaba la baja justo tras el ataque, pero el daño se aplica después). Sin cambios de motor.

## Oráculo 47 — geometría de peanas ovaladas (cierra el límite «solo bases redondas» del oráculo 9)
Recalcula con otro método (contorno muestreado a 1440 puntos + ecuación de la elipse) gap, overlap, ptGap, ext, unitGap y withinC con las 5 formas ovaladas reales (1.02x1.77, 0.69x1.18, 0.83x1.48, 1.38x2.07, 1.81x2.36) y orientaciones aleatorias, más 106 pares de unidades reales. Autoprueba con 6 mutantes: todos detectados. Resultado: 0 violaciones, motor sin cambios. Límites (dentro del oráculo): tolerancia 2e-3", solo elipses (0 polígonos en los datos), la orientación th viene de la malla del mod, la muestra de formas es la de las partidas observadas.

## Oráculo 48 — coherencia, formación y rango de combate con peanas ovaladas (cierra el límite «solo bases redondas» de los oráculos 9 y 11)
Usa la geometría independiente (audit/lib_oval.js, contorno a 360 puntos, auditada en el 47). Comprueba: C1 coherencia (0,5"; ≥7 modelos: 2 vecinos; grafo conexo) en 62 unidades ovaladas reales, 6 perturbaciones cada una y 150 grupos sintéticos con las formas reales; C2 formation() para las 5 formas ovaladas × 11 tamaños × 3 disposiciones (coherente y sin solapes); C3 rango de combate (<3" estricto) en 159 pares reales; C4 sin solapes tras el despliegue. Autoprueba: 6 mutantes detectados (los de coherencia hicieron falta los grupos sintéticos: las unidades reales ovaladas son pocas y siempre coherentes). Resultado: 0 violaciones, motor sin cambios. Hallazgo informativo: formation() de 7 óvalos 1.81x2.36 no puede ser coherente (el motor lo sabe, coherent()=false), pero esa combinación no existe en los datos (esa forma solo aparece con 1 modelo). Límites dentro del oráculo.

## Oráculo 49 — consolidación (pile-in) con peanas ovaladas (cierra «PILE-closer-skip-oval» y las unidades con u.shape omitidas en los oráculos 9 y 11)
Escenas dirigidas sobre estados reales: una unidad con óvalos (o contra un enemigo con óvalos) se acerca a 0,2–2,8" de un enemigo y se llama al g.pileIn real; con la geometría independiente (lib_oval, auditada en el 47) se verifica Core 15.3: ≤3" por modelo (+pileExtra), coherencia, sin solapes, sigue en combate con todas las unidades de partida (hueco <3" y visibilidad), existe un objetivo respecto al que ningún modelo acaba más lejos, dentro del tablero. 60 partidas: 337 escenas, 171 válidas, 144 con movimiento y combate, 0 violaciones; motor sin cambios. Autoprueba: 5 mutantes detectados. Límites dentro del oráculo (escenas sintéticas, modelPathOK no re-verificado, modelos a >6" comparados con G.gap del motor).

## Oráculo 50 — movimiento, retirada y carga con peanas ovaladas (cierra el límite «el resto usa distancias circulares» del oráculo 11)
Escenas dirigidas sobre estados reales (unidad con óvalos o enemigo con óvalos, a distancia de movimiento, de retirada o de carga) con los doMove/doCharge reales y la geometría independiente (lib_oval, auditada en el 47): distancia por modelo ≤ máximo, dentro del tablero (extensión real de la peana), sin solapes, coherente, normal/run no acaba en combate, retirada acaba a ≥3", carga acaba a ≤½". 40 partidas: 436 escenas, 194 con movimiento, 0 violaciones; motor sin cambios. Autoprueba: 5 mutantes detectados. Límites dentro del oráculo (escenas sintéticas, trayecto sigue en el 11, carga acotada a 13", FLY/fx por g.maxMove).

## Oráculo 51 — control de objetivos con peanas ovaladas (cierra el límite del oráculo 2: «se omiten los objetivos con unidades ovaladas a ≤4"»)
Escenas dirigidas sobre despliegues reales del General's Handbook (12 mapas): una unidad con óvalos (y a veces un enemigo) se coloca con su modelo más cercano alrededor del umbral de 3" del objetivo (rango 3,7874" desde el centro); se llama al g.updateControl() real y se compara con un recálculo independiente (contorno a 360 puntos, auditado en el 47): modelos en rango, suma de control por unidad (mín. 1, un solo objetivo por unidad), ganador/empate conserva, bloqueo de ronda. 120 partidas: 998 escenas, 5314 comparaciones, 0 violaciones; motor sin cambios. Autoprueba: 4 mutantes detectados. Límites dentro del oráculo (escenas sintéticas, solo objetivos circulares, ctlOf y noContest del motor, unidades en 2 objetivos descartadas, frontera <2e-3").

## Oráculo 52 — alcance de disparo y de combate por modelo con peanas ovaladas (cierra el límite del oráculo 10: su arena sustituía las ovaladas por redondas)
Escenas dirigidas sobre despliegues reales (12 mapas GH): una unidad con óvalos (o un objetivo con óvalos) se coloca con el hueco más cercano alrededor de 6/9/12/18/24" o de 3", en campo abierto. Con la geometría independiente (lib_oval, auditada en el 47) se compara con el motor real: g.reach por modelo en disparo (hueco ≤ alcance) y en cuerpo a cuerpo (hueco <3" estricto), g.shootTargets(u) y unitGap. 24 partidas: 372 escenas, 1410 comparaciones, 0 violaciones; motor sin cambios. Autoprueba: 4 mutantes detectados. Límites dentro del oráculo (visibilidad forzada: la cubre el 13; armas sintéticas; Guarded Hero descartado; escenas sintéticas; frontera <2e-3").

## Oráculo 53 — «no atravesar modelos» en el movimiento con peanas ovaladas (cierra el límite «solo bases redondas» del trayecto del oráculo 11)
Escenas dirigidas: una unidad con óvalos (o un bloqueador con óvalos) se coloca delante de otra y se llama al g.doMove real con destino más allá. En el trayecto real del motor (u._paths o segmento) se muestrea cada 0,05" la peana (óvalo girado) y se comprueba con la geometría independiente (lib_oval, 47): sin solape con ningún modelo de otra unidad (T1), longitud ≤ movimiento (T2), posición final sin solape y coherente (T3), dentro del tablero (T4). 40 partidas: 468 escenas, 327 con movimiento, 1175 contactos probados en trayecto, 0 violaciones; motor sin cambios. Autoprueba: 4 mutantes detectados.
DUDA nueva (declarada dentro del oráculo, para una persona): con interpolación lineal del ángulo aparecían 4 «atravesados» por giros >2 rad de ovalados junto a un modelo propio; el motor (pathCheck) usa la orientación final durante todo el trayecto (se levanta, se gira y se coloca). El reglamento no habla del barrido del giro de una peana ovalada sobre su sitio (2 casos de 468 escenas en que girar en el sitio de salida chocaría con un vecino). El motor tampoco lo exige. Pregunta: ¿debe exigirse que el giro no choque con vecinos?

## Oráculo 54 — despliegue con peanas ovaladas (cierra el límite del oráculo 8: «peanas ovaladas no se comprueban en territorio, 9" ni solape»)
144 despliegues reales (12 mapas GH × 2 atacantes × 6 semillas) con ejércitos con peanas ovaladas: 296 unidades, 739 modelos (44 de despliegue especial eximidos como en el 8). Con la geometría independiente (lib_oval, 47): wholly dentro del territorio propio y del tablero (D1), a >9" del territorio enemigo con el hueco real de la peana a las celdas (D2), sin solapes (D3). 0 violaciones; motor sin cambios. Autoprueba: 4 mutantes detectados. Límites dentro del oráculo.

## Oráculo 55 — cobertura (Cover) con peanas ovaladas (cierra el límite del oráculo 4: «Cover: solo bases redondas»). FALLO REAL DEL MOTOR CORREGIDO
Escenas dirigidas sobre despliegues reales: atacante y objetivo (al menos uno con óvalos) a 3–14° con un terreno rectangular entre ellos o rodeando al objetivo; g.cover real contra la regla recalculada con geometría independiente (lib_oval): «wholly on» con la extensión real del óvalo girado y «behind» con el segmento entre los puntos más cercanos (recorte Liang-Barsky propio), más FLY/carga/noCover.
**Fallo real:** G.closestPts (engine/geom.js) usaba un punto fijo de 8 iteraciones que NO convergía en peanas ovaladas: devolvía un par de puntos a 3,5" cuando el hueco real era 1,8". Afectaba a Cover (cobertura falsa o ausente) y al bloqueo de visibilidad por terreno «obscuring» (_terrBlocks) con óvalos. Corrección: con formas separadas el GJK da el vector del par más cercano y los puntos son los soportes en esa normal (exacto); peanas que se tocan o solapan devuelven el punto de contacto (sin segmento). Sin estado global (parámetro de salida de convexDist; el oráculo 28 lo exigió).
Resultado: 12 partidas, 921 comparaciones de cobertura + 133 pares de puntos más cercanos, 0 violaciones tras la corrección (antes: 5 en 4 partidas y pares con +1,7" de error). Autoprueba: 6 mutantes detectados (closestPts con centros o cruzado, cobertura siempre falsa/verdadera, medida con el centro, sin FLY/carga). Regresión completa tras el cambio: 53/53 oráculos exit 0, oráculo 30 «Sin violaciones», baseline sim_test idéntico. ui/engine.js reconstruido, sw.js aos-v165. Límites dentro del oráculo (terreno sin altura, solo rectangular, peanas solapadas descartadas, frontera 0,02").

## Oráculo 56 — terreno «obscuring» (bloqueo de visibilidad) con peanas ovaladas (cierra el límite del oráculo 5: sin segundo cálculo independiente de la visibilidad por terreno)
Escenas dirigidas (≥1 unidad con óvalos, terreno rectangular obscuring/no obscuring, FLY aleatorio): g._terrBlocks por par de modelos contra la regla de la FAQ de abril 2026 (segmento entre puntos más cercanos de las peanas contra el rectángulo) recalculada con lib_oval (contorno a 360 puntos) y recorte de segmento propio; además modelSees y visible deben dar «no visible» si todos los pares están bloqueados, e «ignorar terreno» nunca bloquea.
Resultado: 6 partidas, 1718 comparaciones, 257 modelos y 86 unidades totalmente bloqueadas, 0 violaciones (el motor ya estaba bien tras la corrección de closestPts del 55). Autoprueba: 7 mutantes detectados. Motor sin cambios.
Límites dentro del oráculo: terreno 2D sin altura, solo rectangular, solapes y fronteras ±0,02" omitidos, de «visible» solo la implicación hacia «no visible». DUDA ABIERTA nueva: la errata podría ignorar el terreno dentro del combat range; el motor no lo aplica y no hay texto oficial a mano para confirmarlo.

### Oráculo 56 — FALLO REAL DEL MOTOR CORREGIDO (FLY en Obscuring)
Al localizar el texto oficial (Spearhead Reference: «A unit cannot be targeted by shooting attacks if it is behind or wholly on this terrain feature, unless IT has the Fly keyword»; Core 1.3 igual) se vio que g._terrBlocks eximía por FLY del ATACANTE. Corregido: la exención es por FLY del OBJETIVO (_terrBlocks recibe B; la clave de caché de visibilidad incluye el FLY del objetivo). El oráculo 56 ahora aleatoriza FLY en ambos y tiene un mutante «FLY del atacante» que detecta el error antiguo. Regresión completa 54/54 exit 0, oráculo 30 sin violaciones, baseline idéntico; sw.js aos-v166.
DUDA nueva (dentro del oráculo 56): Core 1.3 añade «not within its combat range» (atacante en combat range sí dispara); la Spearhead Reference no lo dice y el motor sigue la Spearhead.

## Oráculo 57 — «Unstable» (Core 1.2: no poner ni terminar un movimiento sobre la parte del terreno de más de 1" de alto) con peanas redondas y ovaladas. FALLO REAL DEL MOTOR CORREGIDO
g.unstableHit contra la regla recalculada con lib_oval: U1 terrenos GH sin malla (golpe si la peana toca/solapa el rectángulo; hueco independiente por contorno) y U2 terrenos con malla de alturas (Ruined Manor/Domicile/Shrine/Crypt, colocados al azar; golpe si algún punto de la huella tiene altura >1"; peana ±0,06" para la frontera).
**Fallo real:** en engine/relics.js (hfOf) la rama `else if(R.kind==='crypt')key='Crypt_of'` estaba dentro de un comentario de línea; la Crypt of Blood no usaba su malla de alturas y era Unstable entera aunque solo una parte supera 1". Corregido (rama en su propia línea).
Resultado: 10 partidas, 7502 comparaciones U1 + 2400 U2 (980 con altura bajo la peana), 0 violaciones tras la corrección (antes 60+). Autoprueba: 6 mutantes detectados (siempre falso/verdadero, centro, óvalo como círculo, umbral 2", umbral 0"). Regresión completa 55/55 exit 0, oráculo 30 sin violaciones, baseline idéntico; ui reconstruida, sw aos-v167.
Límites en el oráculo: alturas = rasterización g.featH (no contrastada con las mallas OBJ: pendiente), terrenos GH sin malla tratados como Unstable (DUDA: no confirmado con texto oficial), «set up/end move» solo como predicado, frontera ±0,06".

## Oráculo 58 — alturas del terreno contra las mallas OBJ originales (cierra el límite del oráculo 57)
Las 8 mallas OBJ del mod (copia comprimida en audit/terr_obj/*.obj.gz, 3,5 MB) se leen con código propio y se calcula la altura exacta de la superficie superior (baricéntrico + rejilla de triángulos). A) cada celda de 0,25" de engine/terrain_hf.js frente a la malla en el centro de celda; B) g.featH>1" frente a la malla en puntos aleatorios con las dos orientaciones; C) emparejado entrada↔malla por dimensiones.
Resultado: 1647 celdas de raster con 0 fuera de tolerancia (0,026"), 658 puntos del motor contrastados (1348 omitidos por frontera de 1"), emparejado 8/8: 0 violaciones; motor sin cambios. Autoprueba: 7 mutantes detectados (raster alterado, desplazado, filas invertidas, ancho erróneo, altura ×0,5, ejes traspuestos, todo 2").
Límites dentro del oráculo: escalas (Crypt ×4,65, Diagonal ×0,6) y rotación de colocación vienen de mk_hf.py y no se contrastan con el guardado del mod; la asignación pieza-del-juego→malla concreta (jugador A/B) no es verificable con las mallas; paredes <0,25" no se resuelven; orientación del rectángulo = convención del motor.

## Oráculo 59 — OBSCURING DEL GENERAL'S HANDBOOK 2026-27 (tarjeta de terreno del GH, pág. 51). FALLO REAL DEL MOTOR CORREGIDO Y MECÁNICA NUEVA IMPLEMENTADA
Al buscar las reglas de terreno oficiales se encontró en el mod la tarjeta del GH (mesa_poro/reglas_GH2026-27/originales/1100x768_x_6e7e0efc.png) cuyo Obscuring NO es el de Spearhead/Core: «While every model in a non-Monster unit that does not have the Fly keyword is within 1" of this terrain feature: • That unit is only visible to enemy units that are within its combat range. • The Range characteristic of that unit's ranged weapons is halved (rounding down to the nearest inch).» El motor aplicaba en modo GH la línea de visión que cruza el terreno (regla de Spearhead/Core).
Implementado (engine/game.js, split.js, turn.js): g.ghObscured(u) (todos los modelos a ≤1" del rectángulo, no MONSTER, no FLY), g.ghHidden(A,B) (visible/modelSees/shootTargets), g.wRange(u,w) = floor(Range/2)+modificadores (Core 27.0: primero dividir, luego sumar) en los 3 puntos donde se calculaba el alcance, y _terrBlocks desactivado en modo GH; el modo Spearhead (cfg.gh=0) sigue con la regla anterior (el oráculo 56 apaga cfg.gh en sus escenas). Cover/Unstable/Impassable/Place of Power de la tarjeta coinciden con el Core ya auditado (oráculos 55 y 57).
Oráculo 59: 8 partidas, 819 pares, 261 con objetivo obscurecido, 133 ocultos, 2685 alcances comparados, 74 disparos comprobados, 0 violaciones; autoprueba de 12 mutantes (obscuridad nunca/siempre, sin FLY, sin MONSTER, 2" en vez de 1", basta un modelo, ocultación dentro del combat range, sin ocultación, alcance sin dividir/suma antes de dividir/redondeo hacia arriba, terreno que sigue bloqueando por línea) todos detectados. Regresión completa 57/57 exit 0, oráculo 30 sin violaciones, baseline idéntico; sw aos-v168.
Límites en el oráculo: tarjeta solo como foto transcrita (sin PDF oficial); qué piezas GH tienen Obscuring y su tamaño (fichas 2,0"×escala) vienen de gh_terrain.js sin verificar; modificadores de alcance leídos del motor; hechizos/habilidades con alcance propio no afectados.

## Oráculo 60 — tipos de terreno del GH y sus habilidades (Core 1.4 + tarjeta GH pág. 51). 3 FALLOS REALES DEL MOTOR CORREGIDOS
Obstacle = Cover+Unstable; Obscuring Terrain = Cover+Obscuring+Unstable; Area Terrain = solo Cover; Place of Power = Cover+Place of Power+Unstable; Unstable solo la parte de más de 1" de alto.
Fallos: (1) los Places of Power no daban Cover (gh_terrain.js noCover:true) → corregido; (2) el Area Terrain y las fichas planas (h≤1") eran Unstable → P.terrUnstable en relics.js (Area Terrain no; en GH solo piezas de h>1"); (3) hallado por la regresión (oráculo 11, PILE-through): el pile-in comprobaba un camino con desvío (modelPathOK) pero el modelo se desplazaba en línea recta atravesando un modelo propio por ~0,1"; ahora usa P.modelPath y expone el camino más corto en u._paths como el resto de movimientos (el oráculo 11 verifica ese camino).
Oráculo 60: 12 planes, 228 piezas (24 Area, 32 Place of Power, 101 Obscuring, 71 Obstacle), 2736 comprobaciones Unstable y 6683 de Cover, 0 violaciones; autoprueba de 7 mutantes detectados. Oráculo 57 ajustado a la tabla de tipos. Regresión completa 58/58 exit 0, oráculo 30 sin violaciones, baseline idéntico; sw aos-v169.
Límites en el oráculo: tipo de cada pieza = etiqueta del mod (el Core dice que lo acuerdan los jugadores), altura uniforme por pieza, Impassable no implementada (ningún tipo del Core la trae), solo modelos únicos en Cover.

## Oráculo 61 — Activate Place of Power y Eruption of Fury (tarjetas GH originales)
Contrasta el motor con las fotos `769x344_x_fdc93f0a.png` y `792x645_x_967f4467.png`. **Fallos reales corregidos en `engine/gh.js`:** (1) Activate Place of Power medía «≤3"» desde el CENTRO del terreno; la tarjeta dice «within 3" of this terrain feature» → ahora distancia a la huella (`rectGapM`). (2) Eruption of Fury aplicaba los D3 mortales por cada 6 a todos los enemigos a ≤3" sin comprobar combate; ahora a «each enemy unit in combat with the unit using this ability» (`enemiesInCombat`). Pruebas: héroes con peanas redondas/ovaladas a distancias aleatorias de piezas Place of Power; erupciones con tiradas inyectadas (6s y 1s) y enemigos dentro/fuera de combate; 5 mutantes detectados. Límites (dentro del oráculo): tarjetas solo como foto; huella = caja alineada a ejes; Channel Wrath/Dizzying Rage los audita el oráculo 6.

### Oráculo 62 (contraste con imágenes, sin cambios de motor)
Contrastadas las fotos originales con el motor, frase a frase: Season Rules (Raising the Heat: atacante furia 1, defensor 2 → `fury0`; Simmering Rage: dados = furia al inicio de ronda, los no gastados se pierden al final → `simmering`/`endRound`; furia máx. 7), Fight Through the Pain (`ghFightThroughPain`: −1 furia por dado, 3+ quita 1 de daño, mín. furia 0), Activate Place of Power (1 → D3 mortales al héroe; 2+ Ignite Fury/Channel Wrath/Dizzying Rage). Coinciden; ya las vigilan los oráculos 2, 3, 6 y 8 y ahora el 61. Sigue abierto, y solo lo puede resolver el usuario: rotación en sitio de peanas ovaladas (oráculo 53), dudas de Scorched Earth (carta oficial), combat range de Obscuring en Spearhead (oráculo 56).

### Oráculo 63 (cierre de límites automatizables)
El límite «peanas ovaladas tratadas como redondas» de los oráculos 3 y 4 queda cubierto por los oráculos con geometría ovalada independiente (`lib_oval.js`): 47–56 (distancias, combate, visibilidad, control de objetivos —51—, cobertura —55—, Obscuring —56—), 57 (Unstable), 60 (tipos de terreno) y 61 (Place of Power). Los oráculos 3 y 4 siguen usando redondas a propósito. No quedan límites automatizables: solo preguntas al usuario (rotación en sitio de ovaladas; carta de Scorched Earth y legalidad en juego igualado; combat range de Obscuring en Spearhead).

### Resolución de las 3 dudas abiertas (fuentes oficiales, sin cambios de motor)
1. **Peanas ovaladas, giro en sitio**: Core 15.0 solo limita que «ninguna parte de la peana se mueva más del máximo» y que no se atraviesen modelos; no regula el barrido del giro. Por filosofía de diseño (juego físico: se levanta y se coloca la peana) se mantiene la comprobación con la orientación final. Duda cerrada por diseño.
2. **Scorched Earth**: ya implementada desde la carta oficial de Warhammer Community (10-dic-2026, descarga gratuita; se añade a la app con el Battlescroll trimestral). Es una 7ª carta de batalla opcional del GH 2026-27, utilizable en juego igualado.
3. **Obscuring en Spearhead**: el texto de Spearhead (Reference y secciones Spearhead del Core, págs. con «Large Terrain Feature») NO tiene la excepción de combat range; esa excepción solo está en las reglas Core/GH (1.3, y tarjeta GH de oráculo 59). El motor ya aplica cada versión en su modo (`cfg.gh`). Correcto, sin cambio.

## Oráculo 62 — Activate Place of Power, efectos completos (carta 769x344_x_fdc93f0a.png)
Dados inyectados: 1 → D3 mortales al HÉROE y nada más (consume el uso); 2+ → Ignite Fury (2 dados de rabia y luego +2 furia, máx 7; no toca al rival; 315 casos con furia 0/3/5/6/7), Channel Wrath solo ofrecida a WIZARD/PRIEST y con +1 EXACTO a lanzar y a cantar de ese héroe, no de otros héroes/unidades, no del rival y no en otro turno; una vez por turno y ejército (también con 1), de nuevo disponible el turno siguiente. Sin fallos del motor. 6 mutantes detectados. Límites dentro del oráculo: Dizzying Rage no verificable (Spearhead no tiene unbind/banish: Core «no unbinding rolls»), carta solo en foto, llamadas de cast/chant por habilidad las cubren otros oráculos.

## Oráculo 63 — Eruption of Fury: temporización y uso (tarjeta 792x645_x_967f4467.png)
**Fallo real corregido:** el motor ofrecía Eruption of Fury al empezar la lucha de CADA unidad propia (turno propio, sin límite de una vez por turno, sumada a los ataques normales). La tarjeta dice «Once Per Turn (Army), End of Any Turn» y es una habilidad ATTACK/FIGHT propia. Ahora `ghEruptionEnd(p)` (gh.js) se llama al final de CADA turno para ambos ejércitos (activo primero) desde turn.js, una vez por turno y ejército (declinar con 0 dados no consume el uso), solo con una unidad con arma cuerpo a cuerpo y enemigo en combate, y la unidad queda marcada como que ha usado una habilidad ATTACK (interacción con Set Ablaze de Scorched Earth). doFight ya no la dispara. Oráculo: escenas dirigidas (T1–T9) y partidas completas (ghEruption solo en fase 'end', ≤1 por turno y ejército, llamada a ambos ejércitos cada turno); 6 mutantes detectados. Límites (dentro del oráculo): tarjeta en foto; orden entre habilidades de fin de turno es de diseño; decisión de la IA no evaluada.

## Oráculo 64 — momento y límite de uso de las habilidades de los battleplans (tras el fallo de Eruption of Fury)
Instrumenta partidas completas de los 12 planes y comprueba, para Emberstone Cache (Your Hero Phase, 1/turno), Emberstone-Augmented Weapons (Any Combat Phase), Navigate the Tunnels (Your Movement Phase, 1/turno), Search the Ruin (End of Your Turn), Back to Base Camp (End of Your Turn, 1/turno), Eruption of Fury (End of Any Turn, 1/turno y ejército), Activate Place of Power (Start of Any Turn, 1/turno y ejército) y Set Ablaze (End of Your Turn): fase, jugador activo y límite por turno. 60 usos observados en 12 partidas, sin violaciones; 5 mutantes detectados. Límites dentro del oráculo (tabla transcrita de fotos; solo habilidades que el motor registra en el log; twists de inicio de ronda por los oráculos 6 y 46).

### Oráculo 65 (contraste de la transcripción de tácticas con las fotos originales)
Leídas una a una las 6 imágenes de cartas de battle tactics (Blazing Onslaught, Siege of Ashes, Flanking Firestorm, Smokescreen, Burning for Vengeance, Legend of the Parch) y comparadas con `battle_tactics_GH2026-27.md`, que es la fuente de los oráculos 4 y 46: las 18 tácticas (Affray/Strike/Domination), las condiciones de inicio de batalla (hideout, fugitive «after using all Deployment Phase abilities but before determining which player will take the first turn»), los 5 PV y «at the end of your turn» coinciden. Sin diferencias; no hay cambios de motor. Scorched Earth se contrastó antes con el PDF oficial (oráculo 46, B6). Límite: Scorched Earth no tiene foto en originales/ (solo PDF).

## Oráculo 65 — Fight Through the Pain (tarjeta GH + FAQ oficial «all at once»)
**Fallos reales corregidos en `engine/gh.js`:** (1) la pasiva no se ofrecía con furia 0 y limitaba el gasto al daño por asignar; la tarjeta dice «spend any number of rage dice… reduce your fury level by 1, to a minimum of 0, then roll a dice» → se puede gastar hasta toda la rabia, la furia se queda en 0 y se tira igualmente (todos a la vez; lo que quita se limita al daño). (2) El daño mortal autoinfligido por los 1 de Eruption of Fury estaba excluido de la pasiva (`_noFTP`) sin que la tarjeta ni la FAQ lo digan → eliminada la excepción (solo no hay ward, como dice la tarjeta). Oráculo: 8 situaciones × partidas con dados inyectados + caso del daño mortal propio; 6 mutantes detectados. Límites: orden respecto a salvaciones/wards (la FAQ no lo precisa: se aplica antes, como el motor), fuentes de la FAQ por web.
**También:** el oráculo 2 daba 2 avisos POP porque comprobaba el héroe DESPUÉS de activar (si moría por el 1 ya no estaba): ahora comprueba la elegibilidad antes. Ojo: el oráculo 2 NO falla por código de salida con violaciones; la regresión debe además buscar «VIOLACIONES» o « · ej:» en los registros.

### Oráculo 66 (barrido de restricciones sin fuente en las reglas GH, sin cambios de motor)
Revisadas frase a frase `ghEruptionEnd/ghEruption`, `ghActivate`, `ghFightThroughPain`, `simmering/endRound` y las decisiones del jugador en `gh_twists.js` contra tarjetas y battleplans: tras corregir `_noFTP` y los topes de Fight Through the Pain (oráculo 65) no quedan excepciones ni topes que las tarjetas no den (Eruption: máx 3 dados, 1 arma elegida, ≥1 enemigo en combate, 6→D3 a cada enemigo en combate y furia rival +1, 1→D3 propio sin ward tras la secuencia; Activate: 1/2+ y efectos; decisiones de twists = ask/yesno del jugador). Los oráculos 6, 46 y 64 vigilan twists y momentos. Nota de método: para este tipo de fallos (restricción añadida por el motor) no hay forma automática de buscarlas fuera de la lectura frase a frase de cada carta.

## Auditoría frase a frase del reglamento (25-dic-2026)
- **Oráculo 66** (`audit/gh_oracle66.js`): índice de 2.334 frases del PDF oficial (Core + Advanced + Spearhead, 67 págs.) con huella, sección, página y estado (cubierta / no_normativa / revisar / fuera_alcance); se regenera con `audit/indice/extraer.py` y se ajusta con `audit/indice/parches_estado.py`. Re-extrae el PDF y falla si una frase cambia, aparece o desaparece, si un estado es inválido o si un oráculo citado no existe; autoprueba con 8 corrupciones. Los límites (cubierta = por sección, heurística de «no normativa», lista de «revisar») están dentro del oráculo y salen en cada ejecución.
- **Oráculo 67** (`audit/gh_oracle67.js`): Core 19.0 Strike-first/last (propiedades de orden sobre 333 elecciones reales), 21.0 Heal, 22.0 devolver modelos, 24.1/24.2 reservas y reemplazos; 6 mutantes detectados.
- **Fallo real corregido (Core 22.0):** `returnModels` exigía que TODA la unidad quedara coherente tras colocar el modelo; el reglamento solo pide coherency range de 1 modelo no devuelto (≥2 con 7+). Con 6 modelos en fila no se recuperaba el 7.º. Ahora prefiere una posición que mantenga la coherencia, busca puntos de anidamiento entre pares y, si no hay, coloca en la primera legal.
- Pendiente (lista «revisar» del oráculo 66): Core 26, 28–31; magia (Advanced p34–36); Spearhead p52–58; glosario.
- Regresión (engine v173): 65/65 oráculos exit 0, oracle 30 limpio, simulación base idéntica; oracle 15 mantiene su nota declarada de OCR.

### Auditoría frase a frase — ciclo 2 (25-dic-2026)
- Índice completo: 2.334 frases, **0 pendientes** («cubierta» 1.339, «no_normativa» 729, «fuera_alcance» 266). El glosario hereda el estado de la sección que cita; Spearhead p.52–58 se mapea por página; todo está en `audit/indice/parches_estado.py` y los límites salen en el oráculo 66.
- **Magia (Advanced p.34–36), Command Models y composición de ejército: fuera de alcance** porque el propio reglamento (p.50) dice que Spearhead no usa el módulo de Magia (sin unbind, sin miscast) ni las Reglas Avanzadas; el oráculo 66 comprueba que el PDF lo sigue diciendo.
- **Oráculo 68** (Core 27.0 orden de modificadores, 29.0/30.0 recencia): fallo real corregido — `dmgVal` sumaba Charge (+1 Daño) ANTES de fijar el Daño (ahora fijar → sumar); Ataques fijados mínimo 1.
- **Fallo real corregido (Core 27.0, «halved» redondea hacia abajo):** «halve the Move» (Boiling Blood, Overwhelming Heat) dejaba ceil(Move/2) (5" → 3"); ahora floor (5" → 2"). Oráculo 20 ampliado con Move impar.
- **Oráculo 69** (Spearhead p.52–56): terreno 2+2 (1+1 por jugador), a >6" entre sí, >3" de bordes largos y de territorio enemigo, no sobre objetivos; despliegue entero en territorio propio y >6" del enemigo. **Límite medido:** en ~10% de las partidas el terreno elegido por la IA deja sin hueco legal a una unidad grande y el motor despliega «relajado» (se loguea).
- Oráculo 67 ampliado: Core 24.0 (unidad colocada no puede moverse ese turno).
- Regresión (engine v174): 67/67 oráculos exit 0 (oracle 15 con su nota de OCR declarada), oracle 30 limpio, simulación base idéntica.

## Oráculo 70 — FAQ/erratas de abril 2026 (mandan sobre el libro)
- Re-extrae el PDF y exige las 43 preguntas «Q:» exactas, cada una con estado (T probada 8, O otro oráculo 13, E estructural 6, N no aplica 16) y razón; autoprueba con 5 corrupciones del inventario + 5 mutantes del motor.
- Pruebas: Anti-X repetido/distinto, Companion vs +Ataques, crítico a 5+ con 6 para impactar (Crit Mortal), Rend ≥0, 3" exactos fuera de combat range, Guarded Hero con −1, bajas por coherencia, aserciones de Seed of Rebirth, reemplazos (tamaño nuevo, sin mejora), Endless Legions.
- Fallos reales corregidos: Seed of Rebirth con noHeal (unidad destruida), crit5 en re-tirada de impactar, tamaño n0 de unidades de reemplazo / Endless Legions, efectos persistentes al volver, despliegue (empaquetado sistemático: relajado ~7%).
- Límites (dentro del oráculo): erratas de ejércitos fuera de Spearhead, Doubles 2v2 no implementado, estados N/E/O declarados.
- Regresión: 68 oráculos + 40 + 30 + 66 + 69 limpios; sim base idéntica; app aos-v175.

## Oráculo 71 — invariantes de partida completa (independiente, solo lee estado)
- 24 partidas completas auditadas turno a turno: tablero, solapes, coherencia (redondas), daño<vida, destruidas sin modelos, tamaño, PV monótonos y ≤60, ronda ≤5, conservación de modelos, vencedor=PV. Autoprueba con 7 mutantes de estado. Sin violaciones; límites dentro del oráculo.
- Oráculo 69: nueva evidencia R1 (ocupación 0.29–0.36 en los despliegues relajados; el límite no se debe a falta de superficie).

## Oráculo 72 — índice frase a frase de FAQ abril 2026, Spearhead Reference y Doubles
- 484 frases (283+108+93) con huella, estado y oráculos vigilantes (`audit/indice/indice_extra.json`, generado por `parches_extra.py`); re-extrae los 3 PDFs y falla ante frase nueva/distinta. Autoprueba con 8 corrupciones. Con el 66, las 4 fuentes de reglas (Core+Spearhead 2334, FAQ, Reference, Doubles) tienen índice completo: 0 frases pendientes de clasificar.
- Límites declarados en el oráculo: cubierta por sección/bloque (no por aserción propia), erratas por ejército sin implementación (oráculo 70), Doubles 2v2 fuera de alcance.

## Oráculo 73 — matriz de vigilancia regla ↔ prueba (método distinto: huella textual)
- Cruza el texto de las 1339 frases normativas «cubiertas» con el código de las 71 pruebas (cita literal ≥6 palabras; términos distintivos + sección en una misma prueba; solo sección; sin rastro). Resultado: A 69 · B 284 · C 694 · D 292 → 353 frases con huella textual propia (A+B) y 986 sin ella (lista en `audit/indice/vigilancia_sin_rastro.json`). Trinquete `base73.json`: ninguna frase con huella puede perderla.
- Es el mapa de trabajo para anclar frases; límites (huella ≠ verificación, secciones pegajosas en la parte de Spearhead) dentro del oráculo.

## Oráculo 74 — anclas frase→aserción (cierra el límite «ninguna frase tiene ancla propia»)
- 11 anclas / 20 frases del reglamento con aserción numérica propia escrita desde el texto (impactar, herir, salvar con Rend, damage pool, ward, 1 sin modificar siempre falla, suelos de modificadores y Rend 0, combat range 3" desde el borde, within/wholly within, asignación de daño y modelos caídos, unidad destruida). Cada frase se localiza una sola vez en el PDF re-extraído (si cambia, falla). Autoprueba: 4 mutantes del modelo + 2 del motor + comprobación de PDF.
- Oráculo 73 cuenta las anclas (`indice/anclas74.json`). Quedan ~1.320 frases sin ancla propia: lista de trabajo en `indice/vigilancia_sin_rastro.json`; se ampliará por bloques (objetivos 32.x, coherencia 15.1, orden de efectos 30.0, deployment 10.1, visibilidad 6.0).
- Oráculo 74, lote 2: +3 anclas / 10 frases (14 anclas / 30 frases): contestar objetivos (32.1: marcador dentro de 3" del borde de la peana), puntuación de control y retención (32.2: suma de Control, mínimo 1 por unidad, mayor gana, empate conserva, sin nadie no se pierde) y coherencia (15.1: ½" horizontal, 7+ modelos necesitan 2 vecinos, un solo grupo, rango propio de la warscroll). Mutantes del motor: coherencia +0,1" y objetivo +0,5" detectados. Límite: el borde exacto de 3,0" del marcador no se prueba (ambiguo entre «within» y combat range estricto).
- Oráculo 74, lote 3: +4 anclas / 15 frases (18 anclas / 45 frases): topes de modificadores (impactar y herir ±1; salvación +1 sin tope negativo, 17.1), orden de modificadores (fijar antes de sumar, 27.0), características aleatorias (se generan por ataque y los modificadores se aplican después, 26.0) y Guarded Hero (25.0: −1 a distancia, 12" para Infantry, no Monstruos ni War Machines, no si la unidad amiga cercana es Héroe). Motor sano; mutante del modelo (tope) detectado.

### Oráculo 74 · lote 4 (curación 21.0 y modelos retirados por coherencia 18.3)
- Anclas L1 (Heal: quita solo puntos asignados, nunca por debajo de 0, «no se puede curar» respetado) y L2 (tras una baja se retira el mínimo de modelos para quedar en un solo grupo coherente). Total: 20 anclas / 49 frases. Autoprueba con 9 mutantes del modelo y 4 del motor: OK.
- Pendiente (lotes siguientes): 30.0 orden de efectos, 28.x persistencia/Once Per, 10.1/9.1.x despliegue y territorios, 6.0 visibilidad, 15.x movimiento (terreno, FLY, retirada), 14.3 carga.

### Oráculo 74 · lote 5 (carga 14.3, retirada 14.1)
- V1: carga = 2D6 contra distancia−½" (éxito = P(2D6≥n) con z-test, acaba a ≤½", imposible por encima de 12,5"; a <3" ya está en combate y no puede cargar). V2: Retreat solo en combate, Normal/Run no en combate, D3 mortales uniformes 1–3, tras Retreat/Run no se carga ni dispara. 22 anclas / 54 frases. Autoprueba: 9 mutantes del modelo + 6 del motor OK.
- Límite: Run roll D6 y terreno/FLY/visibilidad/30.0/28.x/despliegue siguen sin ancla propia (lote 6).

### Oráculo 74 · lote 6 (Run 14.1, pile-in 15.3)
- V3: Run = Move + D6 (distancia entera 7–12 con Move 6, D6 uniforme, z-test). V4: pile-in ≤3" por modelo, acaba no más lejos del objetivo, sigue en combate, sin solapar. 24 anclas / 56 frases; autoprueba 9 mutantes de modelo + 8 del motor OK.
- Límite: terreno/FLY, orden de efectos 30.0, persistencia 28.x, despliegue 9.1.x/10.1 y visibilidad 6.0 siguen sin ancla propia (lote 7); pile-in sin combate (3" libres) no lo usa el motor.

### Oráculo 74 · lote 7 (despliegue 10.1)
- D2: 8 partidas GH desplegadas: toda peana dentro del territorio propio (16 puntos del borde) y a >9" del territorio enemigo (rejilla de 0,25", tolerancia 0,4"). 25 anclas / 57 frases; autoprueba con mutante de modelo (umbral 14") OK.
- Límite: D2 cubre «Deploy unit»; faction terrain (>3" de objetivos/terreno), Deploy regimiento, territorios 9.1.2 (tirada de elección), visibilidad 6.0, terreno/FLY y 30.0/28.x siguen sin ancla propia.

### Oráculo 74 · lote 8 (alternancia del despliegue 10.1)
- D3: en 6 partidas GH empieza el atacante y se alterna unidad a unidad mientras ambos tienen unidades. 26 anclas / 58 frases; autoprueba (10 mutantes de modelo, 8 del motor) OK.
- DUDA/límite dentro del oráculo: «Deploy regimiento» (¿Spearhead = un regimiento sin alternancia?) y faction terrain (no existe en el motor) — pregunta para una persona. Pendiente lote 9: visibilidad 6.0, FLY 15.4, orden de efectos 30.0, persistencia 28.x.

### Oráculo 74 · lote 9 (visibilidad 6.0)
- V5: visible para sí mismo; visibilidad simétrica en campo abierto. 27 anclas / 59 frases; autoprueba OK (11 mutantes de modelo, 8 del motor).
- Hallazgo de lectura (declarado en LIMITS): el motor bloquea con modelos de otras unidades, amigas y enemigas, según la frase principal de 6.0; la frase «bloqueada por modelos enemigos» es leyenda del ejemplo (el reglamento no es explícito). Los bloqueos son mallas 3D reales (oráculo 5), no se anclan con peanas simuladas.
- Pendiente lote 10: FLY 15.4, orden de efectos 30.0, persistencia 28.x.

### Oráculo 74 · lote 10 (FLY 15.4)
- V6: sin FLY no se atraviesa el combat range enemigo ni se acaba en combate; con FLY se cruza y no se termina el movimiento en combate. 28 anclas / 61 frases; autoprueba con mutante del motor «FLY sin efecto» detectado.
- Pendiente: orden de efectos 30.0, persistencia 28.x (Once Per), terreno (escalar/saltar), territorios 9.1.2. FLY ignora modelos/terreno: solo se prueba el combat range (los demás obstáculos son mallas 3D, oráculo 5).

### Oráculo 74 · lote 11 (Once Per 28.2)
- P1: con habilidades de ejército sintéticas, Once Per Battle (y Army) = 1 uso en 3 rondas; Once Per Turn ≤1 por turno; Once Per Phase ≤1 por fase. 29 anclas / 63 frases; autoprueba (incluido mutante del motor «sin memoria») OK.
- Límite: solo habilidades de ejército (dispatch.js); las de unidad usan otro registro (no ancladas). Pendiente: orden de efectos 30.0 (pasivas vs activas, delayed), territorios 9.1.2, strike-first/last (oráculo 67 ya lo cubre por propiedades).

### Oráculo 74 · lote 12 (dados 2.2)
- R2: D3 = D6 a la mitad redondeando arriba (1/3 cada valor, «2+» = 2/3), 2D6 con distribución triangular exacta, 3D6 media 10,5 (z-test 4,5σ). 30 anclas / 65 frases; autoprueba: mutantes de modelo y del motor («D6 sin el 6») detectados.
- Límite dentro del oráculo: no se ancla «re-tirar solo una vez / antes de modificadores» ni el roll-off con empate. Pendiente: Once Per de unidades, orden de efectos 30.0, 3.0, 5.4, 18.4.

### Oráculo 74 · lote 13 (re-tiradas 2.2)
- R3: re-tirar impactos fallidos (Hit 4+: 1-(1/2)²; con +1 al impactar: 1-(1/3)², la nueva tirada recibe el modificador y el 1 sin modificar falla) = una sola re-tirada. 31 anclas / 67 frases; autoprueba (mutante de modelo y del motor «re-tiradas ignoradas») OK.
- Límite: solo re-tirada de impactos; herir/salvar y roll-off con empate no anclados. Pendiente: Once Per de unidades, orden de efectos 30.0, 3.0, 5.4, 18.4.

### Oráculo 74 · lote 14 (re-tiradas de herir/salvar y Once Per de unidad)
- R3 ampliado: re-tirada de heridas (Wound 4+ → 1-(1/2)²) y de salvaciones (Save 4+ → éxito 3/4). P2: habilidades de unidad (registro por propietario) Once Per Battle = 1, Once Per Turn = 1 por turno y Once Per Phase = 1 por fase. 32 anclas / 68 frases; autoprueba OK (mutante del motor «sin memoria»).
- Límite: variantes (Army) de unidad no probadas (requieren varias unidades del mismo nombre). Pendiente: orden de efectos 30.0, 3.0, 5.4, 18.4.

### Oráculo 74 · lote 15 (inventario del resto)
- Sin cambios de aserciones. Inventario declarado en LIMITS: sin rastro (D) = 149 Core, 85 Spearhead, 36 avanzadas (muchas no usadas en GH); con solo sección (C) = 228 Core, 356 Spearhead, 34 avanzadas. Los ejemplos de 5.4/18.4 son ilustrativos (no normativos). Siguiente: Core D (149) por secciones 16.0/17.0/20.0 (armas), 18.x, 12.x.

### Oráculo 74 · lote 16 (habilidades de arma 20.0)
- W1b: Crit (2 Hits) = (1/2+1/6) impactos; Crit (Auto-wound); Crit (Mortal) = mortales = Damage sin herir/salvar; Charge (+1 Damage) con/sin carga; Anti-X (+1 Rend) y acumulación. 33 anclas / 69 frases (solo Crit (Mortal) tiene frase única en el PDF; el resto de frases están duplicadas y se declaran en LIMITS). Autoprueba: mutantes de motor «Crit (Mortal) sin efecto» y «Anti-X sin efecto» detectados.
- Pendiente: Companion, Shoot in Combat, 16.0 (objetivos y alcance), 17.2 mortales, 18.2 asignación, 12.x/13.x.

### Oráculo 74 · lote 17 (mortales 17.2 y Companion 20.0)
- M4: el daño mortal añade exactamente su cantidad al pool sin salvación y con Ward 6+ se tira ward por punto. W2: Companion ignora +1 a impactar amigo pero sí aplica el −1; controles sin Companion. 35 anclas / 71 frases; autoprueba (mutantes de motor «Companion sin efecto» y «mortal con salvación») OK. Nota: el ID 'M3' ya existía (características aleatorias): el nuevo se llama M4.
- Pendiente: Shoot in Combat, 16.0 (objetivos/alcance), 18.2 asignación, 12.x/13.x, 9.1.2, 32.x.

### Oráculo 74 · lote 18 (disparos 16.0 y Shoot in Combat 20.0)
- S2: shootTargets respeta alcance (8" sí, 13" con arma 12" no), en combate un arma sin Shoot in Combat no dispara, con Shoot in Combat solo contra unidades en combate con ella (un tercero a 8" no es objetivo), fuera de combate ambas son objetivos. 36 anclas / 73 frases; autoprueba con mutante del motor «disparar en combate sin Shoot in Combat» OK.
- Nota: el campo de alcance del arma es `rng`. Pendiente: 18.2 asignación, 12.x/13.x, 9.1.2, 32.x, roll-off con empate, orden de efectos 30.0.

### Oráculo 74 · lote 19 (fases del turno 13.0)
- T2: en 4 partidas GH completas cada turno recorre exactamente start>hero>movement>shooting>charge>combat>end y en cada ronda 1–5 juegan los dos jugadores un turno. 37 anclas / 74 frases; autoprueba (mutante de modelo con orden invertido) OK.
- Pendiente: 18.2 asignación, 9.1.2 (territorios con óvalos), 32.x contested, roll-off con empate, orden de efectos 30.0, 5.2 reacciones alternas.

### Oráculo 74 · lote 20 (tirada de prioridad 12.0)
- T3: en 12 partidas GH (≥20 tiradas, con empates observados) decide la tirada más alta y, si hay empate, quien jugó primero la ronda anterior. 38 anclas / 76 frases; autoprueba (mutante de modelo «empate decide el otro») OK.
- Límite: no se ancla la repetición del roll-off genérico 2.2 (el motor usa la regla de 12.0 para prioridad; despliegue/territorios usan otros caminos).

### Oráculo 74 · lote 21 (objetivos contestados 32.1)
- O3: una unidad que contesta dos objetivos solo cuenta para uno (no gana ambos con Control 2 contra Control 1) y gana el que elija. 39 anclas / 78 frases; autoprueba con mutante del motor «unidad cuenta en todos los objetivos» OK.
- Hallazgo de inventario: el motor no implementa reacciones genéricas de 5.2 (solo Command abilities con ventana react:…, en commands.js); queda como límite. Pendiente: 18.2 asignación, 30.0 orden de efectos, 9.1.2 con óvalos, 15.2 terreno (saltar), 4.0 warscrolls, 31.0 fin de turno.

### Oráculo 74 · lote 22 (fin de turno 31.0)
- E1: en 4 partidas GH cada turno con puntuación hace: habilidades de fin de turno → control de objetivos → puntos, y el rival del jugador activo casi nunca puntúa en esa ronda (<15%, solo efectos concretos). 40 anclas / 80 frases; autoprueba OK. LIMITS declara: reacciones genéricas 5.2 no implementadas (solo mando) y orden fijo de habilidades de fin de turno (TODO del motor: dejar elegir al jugador activo).
- Posible mejora del motor (decisión para una persona): 30.0/31.0 dicen que el jugador activo elige el orden de sus habilidades; el motor usa orden fijo.

### Oráculo 74 · lote 23 (óvalos)
- T1b: 70 parejas de óvalos aleatorios (elipses puras, rotadas): hueco del motor (GJK) = mínimo entre 540 puntos del contorno (±0,035") y farDist = punto más lejano muestreado; solapes → hueco 0. Autoprueba con mutante «+0,2"» OK. Límites: esquinas redondeadas (sh>0) y polígonos no probados aquí.
- Pendiente: 15.2 terreno (saltar), 18.2 asignación, 4.0 warscrolls, 17.3.

## Oráculo 74 · lote 24
- Ancla V7 (5.1: «Charge» no puede usarse tras Run o Retreat en el mismo turno; control: tras movimiento normal sí). Mutante: motor sin bloqueo de carga.
- T1c (óvalos con esquinas redondeadas, sh>0) descartado: `sh` del motor es solo tolerancia interna de solape y ningún dato lo usa; declarado en LIMITS (límite 11).
- 42 anclas / 81 frases con aserción propia. Motor sin cambios.

## Oráculo 74 · lote 25
- Ancla Z1 (9.1.2: zona que no es territorio de ningún jugador): territorios disjuntos, zona neutral existente, ambos con territorio (rejilla 0,5"). Sin mutante propio (declarado en LIMITS). Motor sin cambios.
- Pendiente: 15.2 terreno, 18.0 asignación de daño, 17.3 fast dice, 30.0 orden de efectos.

## Oráculo 74 · lote 26
- Ancla K2 (ward: solo vale el menor si hay varios; casos base+efectos). Mutante del motor «ward: el mayor» detectado. Motor sin cambios.
- Pendiente: 15.2 terreno, 18.0 asignación por orden/coherencia al retirar bajas, 17.3 fast dice, 30.0 orden de efectos.

## Oráculo 74 · lote 27
- Ancla Q3 (18.3: al caer el último modelo la unidad se destruye, todos sus modelos salen y el daño sobrante no tiene efecto). Mutante del motor «destruida conserva daño». Motor sin cambios.
- Pendiente: 15.2 terreno, 17.3 fast dice, 30.0 orden de efectos.

## Oráculo 74 · lote 28
- Ancla O4 (30.0: entre efectos «set» gana el aplicado más recientemente: pasivos del jugador activo > rival > neutrales, en 6 órdenes de inserción). Mutante del motor «rango de efectos invertido». Motor sin cambios.
- Límite: la elección del jugador activo del orden de efectos neutrales y de efectos retardados no se implementa como popup (orden fijo); pendiente de decisión del usuario.
- Pendiente: 15.2 terreno, 17.3 fast dice.

## Oráculo 74 · lote 29
- 17.3 (fast dice) y 15.2 (saltar/escalar) declarados como límites dentro del oráculo (no observables / no implementados en Spearhead). Límite de 30.0 actualizado. Sin anclas nuevas; motor sin cambios.

## Oráculo 74 · lote 30
- Ancla Z2 (Spearhead 4.0: el campo del reino mide 30" × 22"): mutante de modelo «bf» detectado. Autoprueba OK. Motor sin cambios.
- Frases de puntuación (3.0/4.0 «Score 1 victory point…») aparecen 3 veces en el PDF: no admiten ancla de frase única; las cubre E1 y los oráculos de sección.

## Oráculo 74 · lote 31
- Ancla I1 (iniciativa tomada: noDraw ronda a ronda en 3 partidas reales; sin mutante propio, declarado en LIMITS). Autoprueba OK (ahora tarda ~18 min: ejecutarla en segundo plano con nohup y sondear). Motor sin cambios.

## Oráculo 74 · lote 32
- Tactical Gambit / Battle Tactics avanzadas (p. 41) declaradas como límite con duda para una persona (Spearhead usa su propio sistema de cartas, p. 51). Sin anclas nuevas; motor sin cambios.

## Oráculo 74 · lote 33
- Ancla D4 (Spearhead 4.0 despliegue: el atacante coloca todas sus unidades primero, luego el defensor; 2 partidas con atacante J1 y J2; frase duplicada en el PDF, sin ancla de frase). Mutante «dep2» detectado. En modo mutante solo se ejecuta con dep2 (tarda ~2,5 min). Autoprueba OK (~20 min). Motor sin cambios.
- Sin anclas: defensor coloca terreno primero, ronda 1 el atacante elige quién va primero, twist cards (frases duplicadas o dependientes de cartas del mazo); declarado en LIMITS por categoría.

## Oráculo 74 · lote 34 (petición: «todo 100% exacto frase a frase»)
- Ancla OB2 (32.0: marcadores de objetivo redondos de 40 mm = radio 0,7874"); mutante «o40» detectado. Autoprueba OK. 50 anclas / 89 frases. Motor sin cambios.
- Pendiente de anclar (Core D): 13.0 abilities de fase (activo y luego rival), 23.0 tokens, 26.0 características aleatorias, 28.1 efectos persistentes, 32.0/32.1 objetivo en frontera de territorios, 9.1.2 territorios.

## Oráculo 74 · lote 35 — CORRECCIÓN DE MOTOR (Core 9.1.2 / 32.0)
- Frase: «If an objective marker is on the border between territories, it is within all those territories but wholly within none of them.» El motor usaba el CENTRO del marcador/terreno para «en su territorio» (Tread Carefully, tácticas 7A/7C de Scorched Earth). Ahora `objWithinTerr(o,p,wholly)` (game.js): within = alguna parte dentro; wholly = todo dentro; usado en gh_twists.js y gh_tactics.js.
- Ancla OB3 (marcadores en frontera, referencia por muestreo propio) con mutante del motor «within por el centro» detectado; 51 anclas / 90 frases.
- Regresión completa tras el cambio (ui/engine.js reconstruido, sw aos-v176, baseline sim_test idéntico): 70 oráculos + 40 OK salvo 46 (su modelo independiente usaba el centro: actualizado a la regla; OK) y 52 (escenas con atacante a ≤1" de terreno Obscuring GH: se descartan y se declara límite; OK).

## Oráculo 74 · lote 36 — CORRECCIÓN DE MOTOR (Core 9.1.2, unidades)
- Frases: «A unit is within a territory if any part of the base of any model in the unit is within that territory» / «wholly within… every part of the base of every model…». Las tácticas de carta (cards.js whollyIn/anyIn), el efecto de Tread Carefully/Control 3 (gh_twists) y las tácticas 2B, 4C, 1 y el recuento de terreno en territorio enemigo comparaban el CENTRO del modelo/objetivo. Ahora `unitWithinTerr(u,p,wholly)` (peana real por soporte, 48 direcciones) y `objWithinTerr` (any/wholly de marcador y terreno).
- Ancla U3 (peana en la frontera, referencia por muestreo de 360 puntos; frase «wholly within a territory if every part of the base of every» única en el PDF) con mutante del motor «unidad within por el centro» detectado. 53 anclas.
- Regresión completa (ui/engine.js reconstruido, sw aos-v177, baseline idéntico): 70 oráculos + 40 OK; el 46 (modelo independiente con objetivos por el centro) actualizado a la regla.
- Límite: no se ha releído el texto de cada carta de táctica/twist; se aplica la definición general de 9.1.2/32.0.

## Oráculo 74 · lote 37
- Ancla X1 (13.0: en cada fase el jugador activo usa sus habilidades «Your/Any … Phase» y después el rival las «Enemy/Any … Phase»; 2 escenas, activo J1 y J2). Mutante «ph13» detectado. 54 anclas / 93 frases. Motor sin cambios (cumple la regla).
- 23.0 (tokens) y 28.1 (persistentes como pasivas) declarados como límites: sin aserción observable; 26.0 ya cubierto por M3.

## Oráculo 74 lote 38: orden de habilidades elegido por el jugador
- Motor (dispatch.js `useAbilities`): Core 13.0/30.0 «en el orden de su elección». Se reúnen las habilidades elegibles del propietario (ejército + unidad) y, si hay más de una, el agente elige cuál va antes (popup en humano, política aprendida en IA); se recalcula tras cada una. Baseline sim_test idéntico.
- Ancla X2 + mutante ord13. Tactical Gambit resuelto: no se usa en Spearhead ni GH 2026-27 (Warhammer Community, wahapedia).
- Límite: orden de efectos neutrales en conflicto y de efectos retardados no implementado (no observable).
- sw aos-v178. Regresión completa OK (oráculo 73 actualizado tras cambiar anclas).

## Oráculo 74 lote 39: orden de efectos neutrales (30.0)
- Motor (game.js `fx`): si hay efectos «set» neutrales en conflicto y ninguno del activo/rival los pisa, el jugador activo elige cuál se aplica en último lugar (popup / IA aprendida; cacheado por turno). Ancla N1 + mutante «neutros: orden fijo». Efectos retardados: solo existen los de afterFight (mortales que se suman), orden sin efecto; límite declarado.
- sw aos-v179; regresión completa OK; autoprueba OK.

## Oráculo 74 lote 40: características aleatorias y disputa de objetivos
- R4 (Core 26.0/Spearhead glosario): Attacks aleatorio se genera por modelo y por Attack ability; Damage aleatorio por cada ataque (varianza contra el modelo teórico); mutantes «Attacks/Damage aleatorio compartido».
- O5 (Spearhead 6.1): un modelo sobre el objetivo, entero o en parte, lo disputa; fuera sin tocar no; mutante «disputado solo entero».
- Motor sin cambios; autoprueba OK.

## Oráculo 74 lote 41: within/wholly within y secuencia de batalla
- WU (Core 2.1.1): within de unidad = alguna parte de alguna peana; wholly within = toda peana entera (referencia con peanas circulares, 400 escenas); mutantes de unidad y farDist.
- BS (Core 11.0): partida GH real: por ronda un turno por jugador, el primero es el de la prioridad, el activo es el del turno; solo en pasada sana y mutante «bs».
- LIMITS: 18.0 orden de asignación entre comandantes; número de rondas (5) no anclado. Motor sin cambios; autoprueba OK.

## Oráculo 74 lote 42: palabras clave singular/plural
- SP (Core 5.1): los datos no mezclan formas singular/plural de palabras clave ni Anti-X con otra forma (el motor compara texto exacto); mutante «plural».
- LIMITS: 1.7 scenery pieces, 9.1.1 colocación libre, Spearhead 2.0 realm/terrain descriptivo. Motor sin cambios; autoprueba OK. Queda solo lo declarado como límite o descriptivo.

## Oráculo 75 (nuevo, método metamórfico): propiedades en vez de frases
- G1/G2: hueco entre peanas simétrico, no negativo e invariante por traslación/giro/reflejo (redondas y ovaladas; convención th en sentido horario), within monótono y coherente con el hueco, farDist y objDist invariantes.
- C1–C3: mejorar Hit/Wound/Rend/Attacks/Damage/Save/Ward nunca reduce el daño medio (4,5σ); duplicar Attacks duplica el daño; intercambiar bandos no cambia el daño (sin ventaja oculta).
- Autoprueba con 3 mutantes (asimetría, traslación, monotonía): OK. Motor sin cambios. Límite: no sustituye al texto; monotonía estadística.

## Oráculo 75 lote 2: propiedades de partida completa
- P1 los PV nunca bajan; P2 tras mover no hay solapes ni modelos fuera del tablero; P3 el control de objetivos no depende del orden de las unidades (4 partidas GH reales). Mutantes vpdown/ovl/perm detectados; autoprueba OK. Motor sin cambios.
- LIMITES (dentro del oráculo): espejo del tablero no probado (mapas/despliegue no simétricos); guardar/cargar y reejecución en oráculos 30/39; distancia máxima de movimiento en 11/50.

## Oráculo 75 lote 3: cierre de los límites de espejo, movimiento y guardar/cargar
- M1: espejo (x, y, 180°) del estado real de partidas GH (modelos, th, objetivos, terreno y territorios) → control, combate, coherencia y cobertura por pares idénticos. Mutantes mirror y asimx (engine) detectados.
- V1: cota independiente de movimiento desde Move base + fx positivos (+6 Run); mutante mvmax.
- D39/D11/D50 incluidos en el veredicto del 75 (guardar/cargar, reejecución, movimiento). Autoprueba OK (≈7 min). Motor sin cambios.

## Oráculo 76 (nuevo, mutación del motor): lote 1
- Método: copia del motor con un cambio mínimo (comparación, &&/||, ±1) en línea elegida por semilla; muerto = algún oráculo falla; superviviente = hueco real si cambia el resultado de partidas, o equivalente. Autoprueba exige que el entorno sin mutar pase (los primeros lotes daban muertos falsos por falta de archivos: corregido). 
- Lote 1 (8 mutantes en game/turn/gh_tactics): 8 muertos (oráculos 28 y 36), 0 supervivientes. Orden de ejecución por historial de kills, 2 en paralelo.

## Oráculo 76: corrección de método y estado
- Hallazgo: el oráculo 36 (integridad PWA) mata cualquier mutante (ui/engine.js deja de coincidir), así que la puntuación 100% de los lotes 1-12 es engañosa. Nueva opción --sin 36,28 (resultados en audit/indice/mutacion76_sin.json).
- Lote sin 36/28: 2 supervivientes (game.js:63 y :212) clasificados EQUIVALENTES (operando siempre definido). Continúan los lotes con --sin 36,28 (cada superviviente cuesta ~15 min de oráculos).

## Oráculo 76 (mutación sin 36,28) — lote 2
- Superviviente REAL: gh_terrain.js:28 (`>`→`>=` en control de terreno; empate/nadie daba control al jugador 0). Las 6 partidas de sim_test no lo ejercitan.
- Nueva ancla TC en oráculo 74 (Core 32.3: sin unidades que disputen, nadie controla el terreno) + mutante del motor; autoprueba OK (63 ✔).

## Oráculo 76 lote 3 (parcial)
- Equivalente: game.js:194 (`>1`→`>=1`, guard propio en fixCoherence).
- HUECO REAL: geom.js:25 (GJK, origen dentro del símplex triángulo → distancia 0; `||`→`&&` daba hueco >0 con peanas ovaladas solapadas). Nueva propiedad en oráculo 75 G1 (peanas solapadas → hueco 0); verificada contra el mutante (30 violaciones) y restaurado geom.js.
- Lote 3: game.js:23 (_ann) = UI, límite anotado. HUECO REAL game.js:120 (`gf&&`→`gf||`: tope de 12" aplicado a todo disparo, no solo a Héroe infantería guardado). Nueva ancla GF en oráculo 74 (Guarded Hero, Core 25.0) + mutante; autoprueba OK (64 ✔).
- Lote 3 (cont.): equivalente geom.js:23 (`>=1`→`>1`). HUECO REAL game.js:149: ningún oráculo probaba disparos (medir era solo melee) → ancla RS (hit/herir con arma a distancia) + mutante. HUECO REAL turn.js:49 (noCombat/noCombatEnd) → ancla NE (no acabar movimiento en combate) + mutante. Autoprueba 74: 66 ✔.
- Lote 4 (parcial): HUECOS REALES split.js:8 (reach: guarda 12") → GF ampliada con reach; turn.js:49 (`&&`→`||`, movimiento bloqueado siempre) → control de movimiento libre en NE. Frontera abilities.js:42 (gap 3" exacto) anotada como límite. Hallazgo del ejecutor: un oráculo matado por timeout cuenta como superviviente. Autoprueba 74: 66 ✔.
- Lote 5 (parcial): HUECO REAL game.js:35 (`live()` sin argumento, `||`→`&&`): ningún oráculo lo notaba (≥12 llamadores). Propiedad L1 en oráculo 75 + mutante 'live' en su autoprueba (pendiente de ejecutar la autoprueba completa cuando no haya lote en marcha).
- Lote 5: HUECO REAL gh_tactics.js:42 (4C `L.length>0`→`>=0`): el oráculo 46 nunca probaba tácticas sin objetivos en el campo → ahora 1 de cada 5 escenarios dirigidos (B7) se evalúa sin objetivos; detecta el mutante (6 violaciones); autoprueba 46 OK.
- Lote 5: HUECO REAL gh_twists.js:27 (Hidden Under Ash-Clouds `ud<0`→`<=0`: el jugador 0 como underdog no elegía): oráculo 6 P6-low ahora prueba underdog J1 y J2; detecta el mutante.
- Lote 5: HUECO REAL gh_twists.js:46 (Place of Power `<=3` en el límite exacto) → ancla PP (74) con mutante, autoprueba 74 OK (67 ✔). HUECO REAL gh_twists.js:102 (Navigate the Tunnels con exactamente 2 pasajes) → bloque E12 en oráculo 6, detecta el mutante. HALLAZGO: la comprobación P1-DD del oráculo 6 usaba el centro de la peana (no «wholly outside»): 40 falsas violaciones corregidas (y el oráculo 6 no devuelve rc≠0 al fallar: lo vigila la regresión por texto).
- HALLAZGO GRAVE DEL EJECUTOR (oráculo 76): los oráculos 1–6 y 15 NUNCA devolvían código de salida ≠0, así que ni la regresión ni la mutación podían detectar fallos en ellos. Ahora todos salen con código 1 si hay violaciones. Al activarlo salieron 3 fallos ocultos ya corregidos: (1) oráculo 3 evaluaba 4C/2B con el centro del objetivo (no «alguna parte»: Core 32.0) → 8 discrepancias falsas; (2) oráculo 6 P1-DD usaba el centro de la peana para «wholly fuera» → 40 falsas; (3) oráculo 15 marcaba como violación 10 fichas de datos con página >45 del PDF (sin fuente OCR) → ahora LÍMITE declarado. Motor sin cambios.
- Lote 5: 6 de 8 mutantes evaluados (el proceso murió); l5_7 y l5_8 sin evaluar. Lote 6 lanzado con los oráculos 1-6 y 15 ya midiendo.
- Lote 6: HUECO REAL cards.js:71 (táctica «Comb the Area», `&&`→`||`): propiedad CB en oráculo 75 (consultas), detecta el mutante (3 violaciones). Las tácticas de las cartas de facción (cards.js) no tenían oráculo propio salvo estas; LÍMITE declarado: solo se prueba esta.
- **ERROR GRAVE DEL EJECUTOR CORREGIDO (oráculo 76)**: `mutar()` no devolvía el archivo (`f`), así que `sandbox()` escribía `engine/undefined.js` y los mutantes de los lotes recientes NUNCA se aplicaron (todos los «supervivientes» eran el motor sano; `partidas_distintas_de_6` siempre 0). Los huecos de los lotes 2–6 se encontraron por mi verificación manual de cada mutante (aplicado a mano sobre el motor y comprobando que la prueba nueva lo detecta), pero se descartan las clasificaciones de «equivalente» sin razonamiento propio y todas las medidas de supervivencia. Ahora el sandbox lanza error si el mutante no indica archivo o no difiere del original (autoprueba OK). Se repiten los lotes desde el 1 (oráculos 36 y 28 excluidos; 1–6 y 15 ya con código de salida).
- Lote 1 (real): l1_1 muerto (oráculo 5), l1_3 muerto (oráculo 9); HUECO REAL game.js:212 (casualtyIndex ignoraba el agente: `&&`→`||`): propiedad CI en oráculo 75, detecta el mutante. game.js:63 ya no es «equivalente».

- Oráculo 76, lote 1 (ejecutor corregido): l1_4 (game.js:192 `p>0&&this.emit`→`||`) HUECO REAL: se emitía «damaged» con 0 de daño. Cubierto con la propiedad DM del oráculo 75 (ward anula todo el daño → no hay evento; verificado contra el mutante real y restaurado).
- Oráculo 76, lote 1 completo (8 mutantes, ejecutor corregido): 5 muertos (l1_1,3,5,6,7), 2 huecos reales cubiertos (l1_2 CI, l1_4 DM, oráculo 75), 1 frontera de medida cero (l1_8 gh_twists.js:111, anotada). Sin supervivientes sin clasificar. Siguiente: lote 2.
- Oráculo 76 lote 2: l2_1 (gh_terrain.js:28 `s[0]>s[1]`→`>=`, empate = nadie) HUECO REAL: el ancla TC no probaba empate con ambos disputando (el bloque era un no-op). Cubierto en oráculo 74 (empate real y empate forzado 3 vs 3 → -1); verificado con el mutante real.
- Oráculo 76 lote 2: l2_5 (split.js:44 `e!==t&&`→`||`, candidatos a objetivos adicionales) HUECO REAL: nada probaba que el objetivo principal, destruidas, reserva y fuera de alcance quedasen excluidos. Cubierto con la propiedad SP del oráculo 75 (verificado con el mutante real en copia). Anotados además l2_1 (cubierto por TC, oráculo 74), l2_2 frontera, l2_3 y l2_4 equivalentes.
- Oráculo 76 lote 2: l2_6 (game.js:189 `ward&&`→`ward||`) HUECO REAL de interfaz: con jugador humano y sin ward salía igualmente la tabla de Protección. Cubierto con la propiedad WN del oráculo 75 (sin ward → ninguna tabla; con ward 5+ → exactamente una); verificado con el mutante real en copia.
- Oráculo 76, lote 2 completo (8 mutantes): 1 muerto (l2_8), 2 huecos reales cubiertos (l2_5 SP, l2_6 WN en oráculo 75), l2_1 cubierto por TC (oráculo 74), l2_2 frontera, l2_3/l2_4/l2_7 equivalentes. Sin supervivientes sin clasificar. Siguiente: lote 3.
- Oráculo 76, lote 3 completo (8 mutantes, ejecutor corregido): muertos l3_2 (67), l3_4 (10), l3_6 (10), l3_7 (9), l3_8 (3); supervivientes l3_1 (game.js:194), l3_3 (game.js:23 UI), l3_5 (geom.js:23), los tres ya clasificados como equivalente/UI en gh_oracle76.js. Sin supervivientes sin clasificar. Siguiente: lote 4.
- Oráculo 76 lote 4: l4_5 (gh_twists.js:90 `ud>=0`→`>0`, Shifting Passages) HUECO REAL: con el jugador 1 como underdog no se usaba la habilidad. Cubierto con E13 (P4-shift) en el oráculo 6 (underdog -1/J1/J2; verificado con el mutante real en copia). l4_2 = frontera abilities.js:42 ya anotada.
- Oráculo 76, lote 4 completo (8 mutantes): muertos l4_1,3,4,7; fronteras l4_2 (abilities.js:42) y l4_6 (gh.js:98) anotadas; huecos reales cubiertos l4_5 (E13, oráculo 6) y l4_8 (cards.js:69 Pitiless Murder, propiedad PM del oráculo 75; verificado con el mutante real en copia). Sin supervivientes sin clasificar. Siguiente: lote 5.
- Oráculo 76, lote 5 completo (8 mutantes): muertos l5_1,2,3,6,7,8; l5_4 (turn.js:27, heurística anotada) y l5_5 (gh_twists.js:46, cubierto por PP del oráculo 74). Sin huecos nuevos ni supervivientes sin clasificar. Siguiente: lote 6.
- Oráculo 76 lote 6: l6_2 (split.js:34 `take>0`→`>=0`) HUECO REAL: se resolvía un ataque contra un objetivo al que no se había asignado ninguno. Cubierto con SD del oráculo 75 (reparto con 0 para el primer objetivo; verificado con el mutante real en copia). l6_1 (cards.js:71 Comb the Area) cubierto por CB del oráculo 75 (fuera del ejecutor).
- Oráculo 76 lote 6: l6_4 (gh_twists.js:100 `T.pop&&`→`||`, Secure the Gateway) HUECO REAL: cualquier Place of Power contaba aunque no estuviera en mi territorio ni bajo mi control. Cubierto con E14 (P1-gateway) en el oráculo 6; verificado con el mutante real en copia. l6_3 (terrain.js:100) heurística de despliegue anotada; l6_5 y l6_6 muertos (7 y 3).
- Oráculo 76, lote 6 completo (8 mutantes): muertos l6_5,6,7; huecos reales cubiertos l6_2 (SD, oráculo 75) y l6_4 (E14, oráculo 6); l6_1 cubierto por CB; l6_3 heurística de despliegue; l6_8 (abilities.js:33) código no alcanzable (ningún "todo" en los datos). Sin supervivientes sin clasificar. Siguiente: lote 7.
- Oráculo 76, lote 7 completo (8 mutantes): muertos l7_1,2,3,4,6,7,8; l7_5 (geom.js:106 `i<4`→`i<=4`, rectObjDist) HUECO REAL: ningún oráculo ejercitaba la distancia rectángulo–objetivo rectangular. Cubierto con RO (6 casos exactos: separado, solapado, esquina, girado 45°, cruce de aristas, por debajo) en el oráculo 75; verificado con el mutante real en copia. Siguiente: lote 8.
- Oráculo 76 lote 8: l8_2 (cards.js:68 `&&`→`||`, The Grip of Death) HUECO REAL: cubierto con GD del oráculo 75 (2 fuera → sí; 1 wholly dentro → no; rival o nadie controla → no; 1 solo → no); verificado con el mutante real en copia. l8_1 muerto (67).

### Oráculo 76 — lote 8 (mutación, --sin 36,28)
8 mutantes: muertos l8_1 (67), l8_4 (6), l8_7 (67), l8_8 (24). Hueco real: l8_2 (Grip of Death, cards.js:68) → cubierto por GD en oráculo 75, verificado con mutante real. Clasificados sin efecto: l8_3 (variable `hv` sin uso), l8_5 (gh_twists.js:111, frontera medida cero), l8_6 (geom.js:27 GJK, equivalente). Motor sin cambios.

### Oráculo 76 — lote 9 (mutación, --sin 36,28)
8 mutantes: muertos l9_1 (6), l9_4 (3), l9_6 (37), l9_8 (10). Hueco real: l9_3 (War of Attrition, cards.js:56 `&&`→`||`) → cubierto por WA en oráculo 75, verificado con mutante real sobre copia. Sin efecto: l9_5 (geom.js:41 frontera medida cero), l9_7 (dispatch.js:78 tope de seguridad). l9_2 sin entrada propia en la salida (relanzamientos); se repasa en la autoprueba final. Motor sin cambios.

### Oráculo 76 — lote 10 (mutación, --sin 36,28)
8 mutantes: muertos l10_2 (25), l10_4 (24). Huecos reales cubiertos en oráculo 75 y verificados con mutante real sobre copia: l10_1 RL (carga sin Race for the Loot, turn.js:218; además lo detectan las partidas de 74/75), l10_3 HC (Hold the Centre, cards.js:70), l10_6 OT (oncePerTurn/oncePerTurnArmy, dispatch.js:41), l10_7 MC (Morbid Consecration, cards.js:66), l10_8 TR (margen de 3" a bordes largos, terrain.js:24). Sin efecto: l10_5 (terrain.js:48, guarda defensiva de agente null). Motor sin cambios.
Balance lotes 1-10: huecos reales hallados por mutación y cubiertos: CI, DM, TC, SP, WN, E13, PM, SD, E14, RO, GD, WA, RL, HC, OT, MC, TR; resto clasificado como equivalente, frontera de medida cero, heurística, código no alcanzable/no usado o cubierto por 74/75.

### Oráculo 77 — tácticas de cartas (cards.js), modelo independiente desde el texto de las cartas
Nuevo oráculo `audit/gh_oracle77.js`: 19 tácticas + 7 objetivos con nombre (Daises). Escenas aleatorias (posiciones, objetivos, reliquias, terreno grande, eventos reales del turno: startTurn/destroyed/fought/modelSlain/attackDeclared) comparadas con un modelo propio escrito solo desde el texto de cada carta (cards.json), con geometría propia; escenas inestables (±0,02") descartadas y casos EXACTOS en el borde de 3" aparte. Autoprueba por mutación de la tabla T de cards.js: 43 mutantes, 42 detectados + 1 equivalente (línea 56, `>0`→`>=0`). La autoprueba halló 2 huecos del propio oráculo (HOLD GROUND y RAZE a 3" justos, y RAZE solo probado para un jugador) → casos exactos añadidos, ahora mueren.
Resultados sobre el motor: 0 violaciones. Divergencia inalcanzable anotada en LIMITES: DESOLATE LANDSCAPES no exige «on the battlefield» (reserva = unidad sin desplegar; no puede haber combatido).
Ejecutor del 76: un tiempo agotado (rc null) ya NO cuenta como oráculo superado (estado INCONCLUSIVO); nueva opción `--hasta N`. l9_2 revisado: equivalente (texto del registro).

## Oráculo 78 (comandos de cartas) y arreglo de huella de reliquias (hallado por el 77)
- Fallo real (oráculo 77): «a 3" de una reliquia» y «reliquia en territorio enemigo» (COMB THE AREA, TAKE WHAT'S THEIRS, PROTECT THE LOOT) se medían al CENTRO de la reliquia; las reliquias son rectángulos. Corregido en `engine/cards.js` (`nearRel`, `relWithin`). SW aos-v180.
- Oráculo 78 (`audit/gh_oracle78.js`): A 36 cartas (comando y ventana), B 1620 casos de ventana de uso, C 135 comprobaciones de condición y efecto con dados guionizados. Autoprueba por mutación de la tabla CMD: 5 de 27 mutantes vivos en la última pasada, todos equivalentes (documentados en la cabecera). LIMITES en la cabecera (movimiento solo en destino y distancia máxima).
- Regresión: baseline sim_test idéntico; oráculos 74 --anclas, 6, 75 --sin-delegados, 77 y 78 sin violaciones.

## Oráculo 79 (twists de Spearhead, `audit/gh_oracle79.js`)
- Modelo independiente de las 36 twists (6 mazos) escrito solo desde el texto de cada carta: A inventario y forma (score/endRound/after), B puntuación con escenas aleatorias y casos exactos (bordes de 3", combate < 3" por FAQ 7.0), C efectos de inicio de ronda con agentes y dados guionizados (elecciones del underdog / tirada enfrentada, alcance «esta ronda», solo cuerpo a cuerpo, WARD, ctlMax, orden de ADRENALINE RUSH, AGGRESSIVE VALUATION con 3+, etc.).
- Resultado: sin fallos reales del motor. Autoprueba por mutación de la tabla TW: 4 de 88 mutantes vivos, todos equivalentes (texto del registro / sobrescritura), documentados en la cabecera.
- DUDA D1 dentro del oráculo: INVINCIBLE REDOUBTS, «Dissent in the Ranks» dice «while wholly within friendly territory» sin aclarar de quién; el motor usa el territorio de quien elige (unidad enemiga dentro de mi territorio). Pregunta para una persona: ¿«friendly» es del que elige o de la unidad afectada?
