/* src/data/world.js — Ciudades y zonas del mundo */

// 3 Ciudades Verticales en Mapa 4200 x 8400 (cuadros de 100px) con Safe Zone de 1 cuadro (100px) alrededor
const CITIES = {
    north: {
        id: 'north',
        name: 'Bastión del Norte (C1)',
        zoneRange: 'Nv. 1 – 40',
        x1: 3100, y1: 1200, x2: 5300, y2: 2700,
        safePad: 100,
        doors: [
            { id: 'n_south', label: 'Puerta Sur (Zona Nv. 1–40)',  x: 4000, y: 2700, outX: 4000, outY: 2880, info: 'Mobs Nv. 1–5' },
            { id: 'n_west',  label: 'Puerta Oeste (Zona Nv. 1–40)',x: 3100, y: 1950, outX: 2920, outY: 1950, info: 'Mobs Nv. 1–3' }
        ],
        tpTargets: ['center']
    },
    center: {
        id: 'center',
        name: 'Encrucijada Imperial (C2)',
        zoneRange: 'Divide 1–40 y 41–80',
        // Ciudad central en el mapa: X: 1800..4200, Y: 6500..8200
        x1: 1800, y1: 6500, x2: 4200, y2: 8200,
        safePad: 100,
        doors: [
            { id: 'c_north', label: 'Puerta Norte → Zona Nv. 1–40',  x: 3000, y: 6500, outX: 3000, outY: 6320, info: 'Mobs Nv. 38–40' },
            { id: 'c_south', label: 'Puerta Sur → Zona Nv. 41–80',   x: 3000, y: 8200, outX: 3000, outY: 8380, info: 'Mobs Nv. 41–43' }
        ],
        tpTargets: ['north', 'south']
    },
    south: {
        id: 'south',
        name: 'Fortaleza del Sur (C3)',
        zoneRange: 'Nv. 41 – 80',
        x1: 3700, y1: 11800, x2: 5700, y2: 13600,
        safePad: 100,
        doors: [
            { id: 's_north', label: 'Puerta Norte (Zona Nv. 41–80)', x: 4700, y: 11800, outX: 4700, outY: 11620, info: 'Mobs Nv. 77–80' },
            { id: 's_west',  label: 'Puerta Oeste (Zona Nv. 41–80)', x: 3700, y: 12700, outX: 3520, outY: 12700, info: 'Mobs Nv. 77–80' }
        ],
        tpTargets: ['center']
    }
};

// 6 Franjas Progresivas de Nivel (Norte = 1-40, Sur = 41-80)
const WORLD_ZONES = [
    { id: 1, name: 'Praderas del Norte',     minLvl: 1,  maxLvl: 13, mobName: 'Bandido Estepa',    color: '#182b18', mult: 1.0,  gold: 3,  exp: 12,  sp: 1 },
    { id: 2, name: 'Bosque de Niebla',       minLvl: 14, maxLvl: 27, mobName: 'Cazador Sombrío',   color: '#132621', mult: 2.5,  gold: 7,  exp: 28,  sp: 2 },
    { id: 3, name: 'Frontera del Imperio',   minLvl: 28, maxLvl: 40, mobName: 'Guardia Renegado',  color: '#291f14', mult: 5.5,  gold: 14, exp: 64,  sp: 3 },
    { id: 4, name: 'Desierto de Ceniza',     minLvl: 41, maxLvl: 54, mobName: 'Escorpión Rojo',    color: '#2b1812', mult: 11.5, gold: 26, exp: 140, sp: 5 },
    { id: 5, name: 'Abismo de Obsidiana',    minLvl: 55, maxLvl: 67, mobName: 'Guerrero Abisal',   color: '#1a1626', mult: 22.0, gold: 46, exp: 300, sp: 8 },
    { id: 6, name: 'Ruinas del Dragón Sur',  minLvl: 68, maxLvl: 80, mobName: 'Coloso Ancestral',  color: '#261224', mult: 40.0, gold: 80, exp: 620, sp: 12 }
];
