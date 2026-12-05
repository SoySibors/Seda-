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
