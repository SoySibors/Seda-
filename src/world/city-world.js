/* Senda Imperial 7.0 — Ciudades físicas dentro del mundo abierto.
   Las murallas son geometría sólida; las puertas son huecos reales en esa geometría. */

const CITY_LAYOUTS = {
    north: { spawn: {x:4000,y:1900},
        buildings: [
            { x: 3380, y: 1450, w: 360, h: 230, name: 'Cuartel', icon: '🏯' },
            { x: 4300, y: 1450, w: 430, h: 260, name: 'Mercado', icon: '🏪' },
            { x: 3420, y: 2110, w: 330, h: 250, name: 'Herrería', icon: '⚒️' },
            { x: 4380, y: 2110, w: 370, h: 250, name: 'Almacén', icon: '📦' }
        ],
        npcs: [
            { id:'n_guard', name:'Guardia de la Puerta', role:'Guardia', icon:'🛡️', x:3970, y:2520, service:'guard' },
            { id:'n_blacksmith', name:'Maestro Herrero', role:'Reparación y equipo', icon:'⚒️', x:3590, y:2010, service:'blacksmith' },
            { id:'n_merchant', name:'Mercader Imperial', role:'Tienda y suministros', icon:'🧑‍🌾', x:4510, y:1830, service:'merchant' },
            { id:'n_storage', name:'Almacenista', role:'Baúl personal', icon:'📦', x:4560, y:2390, service:'storage' },
            { id:'n_stable', name:'Cuidador de Mascotas', role:'Establo y mascotas', icon:'🐪', x:4780, y:2050, service:'stable' },
            { id:'n_master', name:'Instructor', role:'Maestrías y habilidades', icon:'📜', x:3650, y:1770, service:'mastery' },
            { id:'n_hunt', name:'Oficial de Cacería', role:'Contratos regionales', icon:'🎯', x:4070, y:1790, service:'hunt' },
            { id:'n_alchemist', name:'Alquimista', role:'Fabricación y alquimia', icon:'⚗️', x:4140, y:2300, service:'alchemy' }
        ]
    },
    center: { spawn: {x:3000,y:7350},
        buildings: [
            { x:2150, y:6810, w:420, h:270, name:'Palacio', icon:'🏯' },
            { x:3200, y:6810, w:420, h:270, name:'Gran Mercado', icon:'🏪' },
            { x:2180, y:7560, w:390, h:300, name:'Herrería', icon:'⚒️' },
            { x:3210, y:7560, w:420, h:300, name:'Almacén', icon:'📦' }
        ],
        npcs: [
            { id:'c_guard', name:'Capitán de Guardia', role:'Guardia', icon:'🛡️', x:2960, y:6650, service:'guard' },
            { id:'c_blacksmith', name:'Gran Herrero', role:'Reparación y equipo', icon:'⚒️', x:2370, y:7460, service:'blacksmith' },
            { id:'c_merchant', name:'Mercader de la Ruta', role:'Tienda y suministros', icon:'🧑‍🌾', x:3400, y:7410, service:'merchant' },
            { id:'c_storage', name:'Guardián del Baúl', role:'Baúl personal', icon:'📦', x:3420, y:7890, service:'storage' },
            { id:'c_stable', name:'Cuidador Imperial', role:'Establo y mascotas', icon:'🐪', x:3670, y:7300, service:'stable' },
            { id:'c_master', name:'Maestro Imperial', role:'Maestrías y habilidades', icon:'📜', x:2820, y:7200, service:'mastery' },
            { id:'c_hunt', name:'Maestro de Misiones', role:'Contratos regionales', icon:'🎯', x:3100, y:7200, service:'hunt' },
            { id:'c_alchemist', name:'Alquimista Imperial', role:'Fabricación y alquimia', icon:'⚗️', x:2780, y:7890, service:'alchemy' }
        ]
    },
    south: { spawn: {x:4700,y:12700},
        buildings: [
            { x:4050, y:12080, w:390, h:260, name:'Cuartel', icon:'🏯' },
            { x:4900, y:12080, w:430, h:260, name:'Mercado', icon:'🏪' },
            { x:4050, y:13000, w:390, h:280, name:'Herrería', icon:'⚒️' },
            { x:4900, y:13000, w:430, h:280, name:'Almacén', icon:'📦' }
        ],
        npcs: [
            { id:'s_guard', name:'Guardia de la Fortaleza', role:'Guardia', icon:'🛡️', x:4670, y:11950, service:'guard' },
            { id:'s_blacksmith', name:'Herrero de Guerra', role:'Reparación y equipo', icon:'⚒️', x:4240, y:12860, service:'blacksmith' },
            { id:'s_merchant', name:'Mercader del Sur', role:'Tienda y suministros', icon:'🧑‍🌾', x:5110, y:12700, service:'merchant' },
            { id:'s_storage', name:'Almacenista', role:'Baúl personal', icon:'📦', x:5100, y:13380, service:'storage' },
            { id:'s_stable', name:'Cuidador de Monturas', role:'Establo y mascotas', icon:'🐪', x:5310, y:12600, service:'stable' },
            { id:'s_master', name:'Instructor del Sur', role:'Maestrías y habilidades', icon:'📜', x:4380, y:12300, service:'mastery' },
            { id:'s_hunt', name:'Oficial de Cacería', role:'Contratos regionales', icon:'🎯', x:4790, y:12300, service:'hunt' },
            { id:'s_alchemist', name:'Alquimista', role:'Fabricación y alquimia', icon:'⚗️', x:4650, y:13370, service:'alchemy' }
        ]
    }
};

function cityGateForEdge(city, edge) {
    return city.doors.filter(d => {
        if (edge === 'top') return Math.abs(d.y - city.y1) < 2;
        if (edge === 'bottom') return Math.abs(d.y - city.y2) < 2;
        if (edge === 'left') return Math.abs(d.x - city.x1) < 2;
        return Math.abs(d.x - city.x2) < 2;
    });
}

function getCityWallRects(city, thickness = 42, gateWidth = 190) {
    const rects = [];
    const edges = [
        { key:'top', x1:city.x1, x2:city.x2, fixed:city.y1, horizontal:true },
        { key:'bottom', x1:city.x1, x2:city.x2, fixed:city.y2, horizontal:true },
        { key:'left', x1:city.y1, x2:city.y2, fixed:city.x1, horizontal:false },
        { key:'right', x1:city.y1, x2:city.y2, fixed:city.x2, horizontal:false }
    ];
    edges.forEach(edge => {
        const gates = cityGateForEdge(city, edge.key).map(d => ({ center: edge.horizontal ? d.x : d.y, half: gateWidth / 2 }));
        const cuts = gates.sort((a,b) => a.center-b.center);
        let cursor = edge.x1;
        cuts.forEach(g => {
            const a = Math.max(edge.x1, g.center-g.half), b = Math.min(edge.x2, g.center+g.half);
            if (a > cursor) rects.push(edge.horizontal
                ? {x:cursor,y:edge.fixed-thickness/2,w:a-cursor,h:thickness}
                : {x:edge.fixed-thickness/2,y:cursor,w:thickness,h:a-cursor});
            cursor = Math.max(cursor,b);
        });
        if (cursor < edge.x2) rects.push(edge.horizontal
            ? {x:cursor,y:edge.fixed-thickness/2,w:edge.x2-cursor,h:thickness}
            : {x:edge.fixed-thickness/2,y:cursor,w:thickness,h:edge.x2-cursor});
    });
    return rects;
}

function getCitySolidRects() {
    const solids = [];
    Object.values(CITIES).forEach(city => {
        solids.push(...getCityWallRects(city));
        const layout = CITY_LAYOUTS[city.id];
        (layout?.buildings || []).forEach(b => solids.push({x:b.x,y:b.y,w:b.w,h:b.h}));
    });
    return solids;
}

function circleHitsRect(x, y, radius, r) {
    const nx = Math.max(r.x, Math.min(x, r.x + r.w));
    const ny = Math.max(r.y, Math.min(y, r.y + r.h));
    return Math.hypot(x - nx, y - ny) < radius;
}

function canOccupyWorldPoint(x, y, radius = 18) {
    if (x < radius || y < radius || x > WORLD_W-radius || y > WORLD_H-radius) return false;
    for (const r of getCitySolidRects()) if (circleHitsRect(x, y, radius, r)) return false;
    return true;
}

function moveWorldEntity(entity, dx, dy, radius = 18) {
    const nx = entity.x + dx;
    if (canOccupyWorldPoint(nx, entity.y, radius)) entity.x = nx;
    const ny = entity.y + dy;
    if (canOccupyWorldPoint(entity.x, ny, radius)) entity.y = ny;
}

function findNearbyCityNpc(x, y, maxDist = 105) {
    let found = null, best = maxDist;
    Object.entries(CITY_LAYOUTS).forEach(([cityId, layout]) => (layout.npcs || []).forEach(npc => {
        const d = Math.hypot(npc.x-x, npc.y-y);
        if (d < best) { best = d; found = { ...npc, cityId, distance:d }; }
    }));
    return found;
}

function drawOpenWorldCities(ctx) {
    Object.values(CITIES).forEach(city => {
        const layout = CITY_LAYOUTS[city.id];
        // Suelo urbano integrado al terreno: no es una pantalla ni un área de transición.
        ctx.fillStyle = '#66513a';
        ctx.fillRect(city.x1, city.y1, city.x2-city.x1, city.y2-city.y1);
        ctx.fillStyle = 'rgba(238,208,153,.12)';
        for (let x=city.x1+80; x<city.x2; x+=180) {
            ctx.fillRect(x, city.y1+55, 3, city.y2-city.y1-110);
        }
        // Plazas y calles principales.
        ctx.fillStyle = '#a88b60';
        ctx.fillRect((city.x1+city.x2)/2-95, city.y1+45, 190, city.y2-city.y1-90);
        ctx.fillRect(city.x1+45, (city.y1+city.y2)/2-75, city.x2-city.x1-90, 150);
        // Edificios sólidos.
        (layout?.buildings || []).forEach(b => {
            ctx.fillStyle = '#382a22'; ctx.fillRect(b.x,b.y,b.w,b.h);
            ctx.fillStyle = '#8b5e34'; ctx.fillRect(b.x+9,b.y+9,b.w-18,b.h-18);
            ctx.strokeStyle = '#d6a75e'; ctx.lineWidth = 5; ctx.strokeRect(b.x,b.y,b.w,b.h);
            ctx.fillStyle = '#f5deb3'; ctx.font = '24px sans-serif'; ctx.textAlign='center';
            ctx.fillText(b.icon, b.x+b.w/2, b.y+b.h/2+8);
            ctx.font = 'bold 13px Inter'; ctx.fillStyle='#fff0ce'; ctx.fillText(b.name,b.x+b.w/2,b.y+b.h+20);
        });
        // Murallas gruesas y torres en las esquinas; las puertas quedan abiertas de verdad.
        ctx.fillStyle = '#65584b';
        getCityWallRects(city).forEach(r => ctx.fillRect(r.x,r.y,r.w,r.h));
        ctx.strokeStyle = '#c8a66a'; ctx.lineWidth = 5;
        ctx.strokeRect(city.x1,city.y1,city.x2-city.x1,city.y2-city.y1);
        [[city.x1,city.y1],[city.x2,city.y1],[city.x1,city.y2],[city.x2,city.y2]].forEach(([x,y]) => {
            ctx.fillStyle='#47382c'; ctx.fillRect(x-45,y-45,90,90);
            ctx.strokeStyle='#d6b477'; ctx.lineWidth=4; ctx.strokeRect(x-45,y-45,90,90);
        });
        city.doors.forEach(d => {
            ctx.fillStyle='#d6a75e'; ctx.font='bold 13px Inter'; ctx.textAlign='center';
            ctx.fillText('PUERTA',d.x,d.y-20);
            ctx.fillStyle='#f3d59b'; ctx.font='18px sans-serif'; ctx.fillText('⬇',d.x,d.y+3);
        });
        ctx.fillStyle='#fff0ce'; ctx.font='bold 25px Cinzel'; ctx.textAlign='center';
        ctx.fillText(city.name,(city.x1+city.x2)/2,city.y1+35);
        // NPC con marcador de interacción.
        (layout?.npcs || []).forEach(npc => {
            ctx.save(); ctx.textAlign='center';
            ctx.fillStyle='rgba(0,0,0,.55)'; ctx.beginPath(); ctx.ellipse(npc.x,npc.y+13,19,8,0,0,Math.PI*2); ctx.fill();
            ctx.fillStyle='#f7d58b'; ctx.beginPath(); ctx.arc(npc.x,npc.y,17,0,Math.PI*2); ctx.fill();
            ctx.strokeStyle='#4a2f18'; ctx.lineWidth=2; ctx.stroke();
            ctx.font='22px sans-serif'; ctx.fillText(npc.icon,npc.x,npc.y+8);
            ctx.font='bold 12px Inter'; ctx.fillStyle='#fff'; ctx.fillText(npc.name,npc.x,npc.y-25);
            ctx.restore();
        });
    });
}

function interactWithCityNpc(npc) {
    const actions = {
        blacksmith: `<p>Repara el equipo equipado de tu personaje.</p><button onclick="repairAllEquipped(); closeAppModal();" class="w-full py-2 rounded-lg bg-amber-700 text-white font-bold">🔨 Reparar todo</button>`,
        merchant: `<p>Compra suministros para tu viaje.</p><div class="grid grid-cols-2 gap-2"><button onclick="openBuyModal('pot_hp_s')" class="py-2 rounded-lg bg-red-900 text-white">❤️ Poción HP</button><button onclick="openBuyModal('pot_mp_s')" class="py-2 rounded-lg bg-sky-900 text-white">💧 Poción MP</button></div>`,
        storage: `<p>Tu baúl está compartido entre los personajes de esta cuenta.</p><button onclick="openStorageNpcModal()" class="w-full py-2 rounded-lg bg-sky-900 text-white font-bold">📦 Abrir baúl personal</button>`,
        stable: `<p>Gestiona tus mascotas, transporte y compañeros de combate.</p><button onclick="openStableNpcModal()" class="w-full py-2 rounded-lg bg-emerald-900 text-white font-bold">🐪 Abrir establo</button>`,
        mastery: `<p>Consulta tus maestrías y habilidades.</p><button onclick="closeAppModal(); openCombatMasteryModal()" class="w-full py-2 rounded-lg bg-indigo-900 text-white font-bold">📜 Abrir maestrías</button>`,
        hunt: `<p>Consulta y administra tus contratos de cacería.</p><button onclick="closeAppModal(); openCombatContractsModal()" class="w-full py-2 rounded-lg bg-amber-800 text-white font-bold">🎯 Ver contratos</button>`,
        alchemy: `<p>Accede a los oficios, fabricación y alquimia.</p><button onclick="openCraftingNpcModal()" class="w-full py-2 rounded-lg bg-emerald-900 text-white font-bold">⚗️ Abrir talleres</button>`,
        guard: `<p>Las murallas protegen la ciudad. Solo puedes entrar o salir por las puertas abiertas.</p><p class="text-amber-300">Región: ${CITIES[npc.cityId].zoneRange}</p>`
    };
    openAppModal(`${npc.icon} ${npc.name}`, `<div class="space-y-3 text-sm"><p class="text-amber-300 font-bold">${npc.role}</p>${actions[npc.service] || '<p>Bienvenido, viajero.</p>'}</div>`);
}

function handleCityNpcTap(wx, wy) {
    const npc = findNearbyCityNpc(wx, wy, 62);
    if (!npc) return false;
    interactWithCityNpc(npc);
    return true;
}


function openStorageNpcModal() {
    const inv = gameState.inventory || [], box = gameState.storage || [];
    const render = (arr, source) => arr.map(it => { const tpl=ITEM_TEMPLATES[it.templateId]; return `<button onclick="openItemDetailModal('${source}','${it.uid}')" class="p-2 rounded-lg bg-stone-950 border border-stone-700 text-center"><span class="text-lg">${tpl?.icon || '📦'}</span><small class="block text-[9px]">${tpl?.name || 'Objeto'}</small>${it.qty>1?`<b class="text-amber-300 text-[9px]">x${it.qty}</b>`:''}</button>`; }).join('') || '<p class="text-xs text-stone-500 col-span-4">Vacío</p>';
    openAppModal('📦 Baúl personal', `<div class="space-y-3"><div><b class="text-amber-300 text-xs">Bolsa (${inv.length}/${MAX_INVENTORY_SLOTS})</b><div class="grid grid-cols-4 gap-1 mt-2">${render(inv,'inv')}</div></div><div class="border-t border-stone-700 pt-2"><b class="text-sky-300 text-xs">Baúl (${box.length}/${MAX_STORAGE_SLOTS})</b><div class="grid grid-cols-4 gap-1 mt-2">${render(box,'storage')}</div></div><p class="text-[10px] text-stone-500">Toca un objeto para guardarlo o retirarlo.</p></div>`);
}


function openStableNpcModal() {
    renderCitySubViews(getActiveHero());
    openAppModal('🐪 Establo Imperial', document.getElementById('city-view-stable').innerHTML);
}
function openCraftingNpcModal() {
    renderCitySubViews(getActiveHero());
    openAppModal('⚗️ Talleres y oficios', document.getElementById('city-view-jobs').innerHTML);
}
