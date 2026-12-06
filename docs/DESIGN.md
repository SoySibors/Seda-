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

## Ciudades, muros y NPCs (src/data/world.js)
`CITIES` define cada ciudad (rectángulo y puertas). `buildCityData()` calcula `spawn`, la fila de NPCs (`NPC_DEFS`) y los muros (`CITY_WALLS`) con un hueco de `CITY_GATE_W` en cada puerta. `moveWithWalls()` mueve cualquier entidad deslizándola por los muros (jugador, bot, enemigos, empujes y dash). Para cambiar un servicio de NPC, edita `NPC_DEFS`; su panel vive en `src/ui/npc-panels.js`.

## Paneles (src/ui/panels.js)
`openPanel(id, opts)` guarda `PANEL` y `renderPanel()` lo dibuja con `PANELS[id]`. Las sub-vistas (detalle de ítem, selector de slot) son `PANEL.sub`. `refreshAllUI()` redibuja el panel abierto, así que las acciones no necesitan cerrar ni reabrir modales. Un modal suelto (p. ej. cantidad de compra) abierto sobre un panel devuelve al panel al cerrarse.

## Guardado de posición
`persistHeroPos()` guarda `hero.pos` (null si estás muerto) y `hero.lastCity`. `launchWorld()` restaura la posición o usa el `spawn` de la última ciudad.
