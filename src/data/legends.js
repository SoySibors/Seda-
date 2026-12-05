/* src/data/legends.js — Legends (únicos) y Tablón de Cacería */

// Legends (Únicos estilo Silkroad: puntos fijos, no desaparecen hasta morir, timer tras morir)
const LEGEND_TEMPLATES = [
    { id: 'leg_tiger',  name: 'Tigre Blanco Ancestral', level: 20, x: 1500, y: 3900, title: 'Cazador del Tigre (+3% Físico)',    bonusStat: 'phys', bonusVal: 0.03, respawnSec: 90 },
    { id: 'leg_uruchi', name: 'General Uruchi',          level: 40, x: 4600, y: 6600, title: 'Azote de Uruchi (+3% Mágico)',      bonusStat: 'mag',  bonusVal: 0.03, respawnSec: 120 },
    { id: 'leg_isy',    name: 'Isyutaru de Hielo',       level: 60, x: 1300, y: 10700, title: 'Conquistador Glacial (+5% HP)',     bonusStat: 'hp',   bonusVal: 0.05, respawnSec: 150 },
    { id: 'leg_lord',   name: 'Señor Yarkan Cap 80',     level: 80, x: 2600, y: 14400, title: 'Leyenda Imperial (+4% Todo Daño)',  bonusStat: 'all',  bonusVal: 0.04, respawnSec: 180 }
];

// Tablón de Cacería (v6): contratos OPCIONALES y REPETIBLES. No bloquean nada ni hay historia que seguir.
// Las recompensas escalan con la economía del juego. Máx. 3 contratos activos a la vez.
const MAX_ACTIVE_CONTRACTS = 3;
const CONTRACT_TITLES = ['Patrulla del Norte', 'Limpieza en la Niebla', 'Defensa de la Frontera', 'Plaga de Ceniza', 'Amenaza Abisal', 'Purga de las Ruinas'];
const HUNTING_CONTRACTS = WORLD_ZONES.map(z => {
    const mid = Math.round((z.minLvl + z.maxLvl) / 2);
    const target = 24 + z.id * 4;
    return {
        id: 'q' + z.id, zoneId: z.id, title: CONTRACT_TITLES[z.id - 1], target,
        rewardGold: Math.round(target * mobGoldBase(mid) * 2.2),
        rewardExp: Math.round(target * mobExpBase(mid) * 1.1),
        rewardMats: 2 + Math.floor(z.id / 2)
    };
});
