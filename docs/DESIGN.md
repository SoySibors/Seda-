# Diseño — notas rápidas

## Skills (src/data/skills.js)
Cada skill es `S(id, nombre, barra, tipo, nivelDesbloqueo, pasoNivel, spBase, mp, cd, duración, fx, descripción)`.
- **Ataques** (`fx.shape`): `cone` (arco frontal), `circle` (alrededor), `line` (estocada), `dash` (embestida), `proj` (proyectil: `count`, `spread`, `pierce`, `splash`), `chain` (rebota), `ground` (zona sobre el objetivo, `leap` salta), `heal`.
  Opciones: `pow` (multiplicador de daño), `hits`/`gap` (golpes múltiples), `debuff`+`chance`, `execute:{below,mult}`.
- **Bufos** (`fx.mods`): `dmgRed, hpPct, mpPct, physDmg, magDmg, dmg, physDef, magDef, spd, atkSpd, crit, lifesteal, regenHp, regenMp, mpShield`. Se suman en `getBuffMods()` y entran a `computeHeroStats()`.
- **Pasivas** (`fx.pas`): `physPct, magPct, hpPct, mpPct, physDefPct, magDefPct, spdPct, crit, cdr, mpRed, regenHp, regenMp, lifesteal, bossDmg`. Las de rama con arma (espada/lanza/arco) solo cuentan con esa arma equipada.
- **Imbues**: añaden daño elemental y debuff a los golpes básicos.
- Para añadir una skill basta una línea en la rama; el motor (`src/world/skills.js`) y las pantallas la toman solas. No cambies IDs existentes: los saves los usan.

## Maestrías
Nivel de rama ≤ nivel del héroe; costo de subir = `2 + 1.25 × nivel` SP; tope total 300. El *gap* entre nivel y maestría penaliza EXP y bonifica SP (`getGapMetrics`).

## Balance (src/data/balance.js)
Todo sale de funciones por nivel: `mobExpBase`, `mobGoldBase`, `mobSpBase`, `killsPerLevel`, `mobHpFor`, `mobDmgFor`. `lvlDiffFactor` castiga la EXP de mobs bajos con dureza (0 a 7 niveles de diferencia) y es más suave para oro/SP (para poder farmear zonas bajas). El nivel del mob depende de la posición en la zona (`mobLevelAt`).

## Contratos (Tablón de Cacería)
Opcionales, repetibles, hasta 3 activos, por zona. Recompensan oro, EXP y materiales con la economía del juego. Nada depende de ellos.

## Simulación en segundo plano (src/world/loop.js)
`tickWorld(elapsed)` avanza el mundo. Si pasó más de 0.25 s entre ticks (pestaña oculta, app suspendida) el tiempo extra va a `world.catchup` y se simula en pasos de `CATCHUP_STEP` con un presupuesto de CPU por frame (sin dibujar ni tocar el DOM: `world.fast`). Al terminar, `finishCatchup()` resume muertes, EXP, oro y niveles.

## Bot (src/world/loop.js + src/world/skills.js)
Elige objetivo priorizando enemigos que ya te atacan y el que seleccionaste. `botShouldCast()` valida alcance real (`getSkillReach`), reserva 10% de MP para bufos y guarda las skills con `pow × hits ≥ 4` para Champion/Giant/Legend o ≥3 enemigos.


## Ciudades físicas 7.0.1 (`src/world/city-world.js`)
- Las murallas están divididas en segmentos; los huecos de puerta son corredores transitables.
- Torres, edificios y NPC forman parte de la geometría sólida.
- Los NPC se seleccionan tocando su marcador en el Canvas y el servicio solo se abre dentro del radio de interacción.
- Las fachadas y puertas son decoración visual; los edificios siguen siendo estructuras cerradas y no tienen interiores transitables en esta entrega.


## Experiencia horizontal 7.0.2

La pantalla de selección es el último paso antes del mundo: `enterCityWithHero()` selecciona al personaje y llama a `launchOpenWorld(currentCityId, 'inside')`. `#main-app` queda desactivado visualmente para que el hub estático no vuelva a mostrarse. La navegación de servicios ocurre mediante NPC físicos y modales de pantalla completa.

La cámara usa `world.cameraZoom` para ampliar el área visible; `handleCanvasTap()` revierte ese zoom al convertir coordenadas de pantalla a coordenadas del mundo. El HUD cambia según `getZoneInfoAt()`: dentro de una ciudad se ocultan controles de combate y se muestran accesos de ciudad. El mapa conserva la orientación vertical de su geografía, pero se presenta junto a un panel informativo horizontal.
