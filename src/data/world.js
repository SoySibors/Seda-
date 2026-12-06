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

// =====================================================================
// Ciudades dentro del mundo abierto: NPCs, muros sólidos y puertas
// =====================================================================
const NPC_DEFS = [
    { id: 'armero',    name: 'Herrero Armero',        icon: '⚔️', role: 'Armas, armaduras, venta y reparación', panel: 'armero',    body: '#7c2d12' },
    { id: 'refineria', name: 'Maestro Refinador',     icon: '⚒️', role: 'Taller, alquimia y engarce',           panel: 'refineria', body: '#57534e' },
    { id: 'boticario', name: 'Boticaria',             icon: '🧪', role: 'Pociones y consumibles',               panel: 'boticario', body: '#166534' },
    { id: 'establo',   name: 'Maestro del Establo',   icon: '🐾', role: 'Mascotas',                             panel: 'establo',   body: '#92400e' },
    { id: 'baul',      name: 'Guardián del Baúl',     icon: '📦', role: 'Almacén compartido de la cuenta',      panel: 'baul',      body: '#44403c' },
    { id: 'tablon',    name: 'Capitán de Cazadores',  icon: '📜', role: 'Contratos de cacería y Legends',       panel: 'tablon',    body: '#7f1d1d' },
    { id: 'gremio',    name: 'Gremio de Mercaderes',  icon: '🐪', role: 'Oficios y rutas de mercancía',         panel: 'gremio',    body: '#854d0e' },
    { id: 'portal',    name: 'Guía de Portales',      icon: '🌀', role: 'Teletransporte entre ciudades',        panel: 'portal',    body: '#1d4ed8' }
];
const CITY_WALL_T = 26;    // grosor de muralla
const CITY_GATE_W = 150;   // ancho del hueco de cada puerta
const NPC_TOUCH_RANGE = 340;

function buildCityData() {
    const walls = [];
    const h = CITY_WALL_T / 2, g = CITY_GATE_W / 2;
    Object.values(CITIES).forEach(c => {
        const cx = (c.x1 + c.x2) / 2, cy = (c.y1 + c.y2) / 2;
        c.center = { x: cx, y: cy };
        c.spawn = { x: cx, y: cy + 330 };
        c.npcs = NPC_DEFS.map((d, i) => ({ ...d, cityId: c.id, x: cx + ((i % 4) - 1.5) * 210, y: cy - 90 + Math.floor(i / 4) * 190 }));
        const gaps = { top: [], bottom: [], left: [], right: [] };
        c.doors.forEach(d => {
            const dist = { top: Math.abs(d.y - c.y1), bottom: Math.abs(d.y - c.y2), left: Math.abs(d.x - c.x1), right: Math.abs(d.x - c.x2) };
            const edge = Object.keys(dist).sort((a, b) => dist[a] - dist[b])[0];
            d.edge = edge;
            gaps[edge].push(edge === 'top' || edge === 'bottom' ? d.x : d.y);
        });
        const add = (r) => { if ((r.x2 - r.x1) > 1 && (r.y2 - r.y1) > 1) walls.push({ ...r, cityId: c.id }); };
        const horiz = (y, list) => {
            let cur = c.x1 - h;
            list.sort((m, n) => m - n).forEach(gx => { add({ x1: cur, x2: gx - g, y1: y - h, y2: y + h }); cur = gx + g; });
            add({ x1: cur, x2: c.x2 + h, y1: y - h, y2: y + h });
        };
        const vert = (x, list) => {
            let cur = c.y1 - h;
            list.sort((m, n) => m - n).forEach(gy => { add({ x1: x - h, x2: x + h, y1: cur, y2: gy - g }); cur = gy + g; });
            add({ x1: x - h, x2: x + h, y1: cur, y2: c.y2 + h });
        };
        horiz(c.y1, gaps.top); horiz(c.y2, gaps.bottom); vert(c.x1, gaps.left); vert(c.x2, gaps.right);
    });
    return walls;
}
const CITY_WALLS = buildCityData();

function wallsHit(x, y, r) {
    for (let i = 0; i < CITY_WALLS.length; i++) {
        const w = CITY_WALLS[i];
        if (x > w.x1 - r && x < w.x2 + r && y > w.y1 - r && y < w.y2 + r) return true;
    }
    return false;
}
// Mueve una entidad respetando muros (desliza por la pared) y los límites del mundo
function moveWithWalls(ent, dx, dy, r = 14) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 8));
    const sx = dx / n, sy = dy / n;
    const stuck = wallsHit(ent.x, ent.y, r);   // si ya quedó dentro de un muro (empuje, carga vieja), puede salir
    for (let i = 0; i < n; i++) {
        if (stuck || !wallsHit(ent.x + sx, ent.y, r)) ent.x += sx;
        if (stuck || !wallsHit(ent.x, ent.y + sy, r)) ent.y += sy;
    }
    ent.x = Math.max(20, Math.min(WORLD_W - 20, ent.x));
    ent.y = Math.max(20, Math.min(WORLD_H - 20, ent.y));
}
function getCityAt(x, y) {
    for (const c of Object.values(CITIES)) if (x >= c.x1 && x <= c.x2 && y >= c.y1 && y <= c.y2) return c;
    return null;
}
function getHeroCityId() {
    const h = (typeof getActiveHero === 'function') ? getActiveHero() : null;
    const c = (typeof world !== 'undefined' && world) ? getCityAt(world.player.x, world.player.y) : null;
    return c ? c.id : ((h && h.lastCity) || 'north');
}

// 6 Franjas Progresivas de Nivel (Norte = 1-40, Sur = 41-80)
const WORLD_ZONES = [
    { id: 1, name: 'Praderas del Norte',     minLvl: 1,  maxLvl: 13, mobName: 'Bandido Estepa',    color: '#182b18', mult: 1.0,  gold: 3,  exp: 12,  sp: 1 },
    { id: 2, name: 'Bosque de Niebla',       minLvl: 14, maxLvl: 27, mobName: 'Cazador Sombrío',   color: '#132621', mult: 2.5,  gold: 7,  exp: 28,  sp: 2 },
    { id: 3, name: 'Frontera del Imperio',   minLvl: 28, maxLvl: 40, mobName: 'Guardia Renegado',  color: '#291f14', mult: 5.5,  gold: 14, exp: 64,  sp: 3 },
    { id: 4, name: 'Desierto de Ceniza',     minLvl: 41, maxLvl: 54, mobName: 'Escorpión Rojo',    color: '#2b1812', mult: 11.5, gold: 26, exp: 140, sp: 5 },
    { id: 5, name: 'Abismo de Obsidiana',    minLvl: 55, maxLvl: 67, mobName: 'Guerrero Abisal',   color: '#1a1626', mult: 22.0, gold: 46, exp: 300, sp: 8 },
    { id: 6, name: 'Ruinas del Dragón Sur',  minLvl: 68, maxLvl: 80, mobName: 'Coloso Ancestral',  color: '#261224', mult: 40.0, gold: 80, exp: 620, sp: 12 }
];
