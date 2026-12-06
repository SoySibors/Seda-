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
            { id:'s_master', name:'Instructor del Sur', role:'Maestrías y habilidades', icon:'📜', x:4510, y:12350, service:'mastery' },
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

let CITY_SOLID_RECTS_CACHE = null;
function getCitySolidRects() {
    if (CITY_SOLID_RECTS_CACHE) return CITY_SOLID_RECTS_CACHE;
    const solids = [];
    Object.values(CITIES).forEach(city => {
        solids.push(...getCityWallRects(city));
        // Torres de esquina: además de decorar, son obstáculos físicos.
        [[city.x1,city.y1],[city.x2,city.y1],[city.x1,city.y2],[city.x2,city.y2]].forEach(([x,y]) =>
            solids.push({x:x-45,y:y-45,w:90,h:90,kind:'tower'}));
        const layout = CITY_LAYOUTS[city.id];
        (layout?.buildings || []).forEach(b => solids.push({x:b.x,y:b.y,w:b.w,h:b.h,kind:'building'}));
    });
    CITY_SOLID_RECTS_CACHE = solids;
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
    // Los NPC ocupan espacio: evita que el personaje o los mobs los atraviesen.
    for (const layout of Object.values(CITY_LAYOUTS)) {
        for (const npc of layout.npcs || []) {
            if (Math.hypot(x - npc.x, y - npc.y) < radius + 11) return false;
        }
    }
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

// Busca el NPC que el jugador ha tocado en pantalla, no simplemente el más cercano al jugador.
function findCityNpcAtPoint(x, y, maxDist = 42) {
    return findNearbyCityNpc(x, y, maxDist);
}

function drawCityBuilding(ctx, b) {
    const roof = 30;
    // Sombra y plataforma.
    ctx.fillStyle = 'rgba(0,0,0,.30)'; ctx.fillRect(b.x+12,b.y+18,b.w,b.h);
    ctx.fillStyle = '#4a382a'; ctx.fillRect(b.x-5,b.y-5,b.w+10,b.h+10);
    // Fachada.
    ctx.fillStyle = '#9a7047'; ctx.fillRect(b.x,b.y,b.w,b.h);
    ctx.fillStyle = '#b88a58'; ctx.fillRect(b.x+12,b.y+12,b.w-24,b.h-24);
    // Techo a dos aguas.
    ctx.fillStyle = '#553126'; ctx.beginPath();
    ctx.moveTo(b.x-18,b.y+10); ctx.lineTo(b.x+b.w/2,b.y-roof); ctx.lineTo(b.x+b.w+18,b.y+10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#c89a5a'; ctx.lineWidth = 4; ctx.stroke();
    // Vigas, ventanas y puerta decorativa.
    ctx.fillStyle = '#3b251c';
    [b.x+38,b.x+b.w-62].forEach(wx => { ctx.fillRect(wx,b.y+66,25,34); ctx.fillStyle='#e7bd75'; ctx.fillRect(wx+4,b.y+70,17,26); ctx.fillStyle='#3b251c'; });
    const doorW = 34, doorH = 54;
    ctx.fillStyle = '#39251c'; ctx.fillRect(b.x+b.w/2-doorW/2,b.y+b.h-doorH,doorW,doorH);
    ctx.fillStyle = '#c99b5e'; ctx.fillRect(b.x+b.w/2-2,b.y+b.h-doorH+7,4,doorH-7);
    ctx.strokeStyle = '#e3bd7a'; ctx.lineWidth = 3; ctx.strokeRect(b.x,b.y,b.w,b.h);
    // Rótulo legible, anclado al edificio.
    ctx.fillStyle = 'rgba(20,14,10,.82)'; ctx.fillRect(b.x+b.w/2-58,b.y+b.h+7,116,22);
    ctx.font = 'bold 12px Inter'; ctx.fillStyle='#fff0ce'; ctx.textAlign='center';
    ctx.fillText(b.name,b.x+b.w/2,b.y+b.h+22);
}

function drawCityGate(ctx, city, door) {
    const horizontal = Math.abs(door.y-city.y1)<2 || Math.abs(door.y-city.y2)<2;
    ctx.save();
    // Camino de acceso que continúa a ambos lados del muro.
    ctx.fillStyle = '#b99b6d';
    if (horizontal) ctx.fillRect(door.x-78,door.y-155,156,310);
    else ctx.fillRect(door.x-155,door.y-78,310,156);
    // Umbral de piedra, sin hoja que cierre el paso.
    ctx.fillStyle='#514438';
    if (horizontal) ctx.fillRect(door.x-92,door.y-22,184,44);
    else ctx.fillRect(door.x-22,door.y-92,44,184);
    const posts = horizontal ? [[door.x-92,door.y],[door.x+92,door.y]] : [[door.x,door.y-92],[door.x,door.y+92]];
    posts.forEach(([x,y]) => {
        ctx.fillStyle='#514438'; ctx.fillRect(x-13,y-39,26,78);
        ctx.fillStyle='#c8a66a'; ctx.fillRect(x-17,y-43,34,9);
        ctx.fillStyle='#9c7b4f'; ctx.fillRect(x-9,y-34,18,66);
    });
    // Dintel alto: deja libre el corredor a nivel del personaje.
    ctx.fillStyle='#574332';
    if (horizontal) ctx.fillRect(door.x-105,door.y-48,210,13);
    else ctx.fillRect(door.x-48,door.y-105,13,210);
    ctx.fillStyle='#f4d49a'; ctx.font='bold 12px Inter'; ctx.textAlign='center';
    ctx.fillText(door.label || 'PUERTA',door.x,horizontal ? door.y-60 : door.y-115);
    ctx.restore();
}

function drawCityNpc(ctx, npc) {
    const player = world?.player;
    const near = player && Math.hypot(player.x-npc.x,player.y-npc.y) < 115;
    const colors = {
        guard:'#64748b', blacksmith:'#b45309', merchant:'#a16207', storage:'#0e7490',
        stable:'#15803d', mastery:'#4338ca', hunt:'#9a3412', alchemy:'#7e22ce'
    };
    ctx.save();
    if (near) {
        ctx.strokeStyle='rgba(251,191,36,.65)'; ctx.lineWidth=2; ctx.setLineDash([4,4]);
        ctx.beginPath(); ctx.arc(npc.x,npc.y,31,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]);
    }
    if (typeof drawCharacterSprite === 'function') {
        drawCharacterSprite(ctx,npc.x,npc.y,{scale:.78,bodyColor:colors[npc.service]||'#57534e',skinColor:'#e7c39b',hairColor:'#29201b',weaponType:npc.service==='guard'||npc.service==='blacksmith'?'sword':'fist',angle:Math.PI/2});
    } else {
        ctx.fillStyle=colors[npc.service]||'#57534e'; ctx.beginPath(); ctx.arc(npc.x,npc.y,13,0,Math.PI*2); ctx.fill();
    }
    ctx.textAlign='center'; ctx.font='18px sans-serif'; ctx.fillText(npc.icon,npc.x,npc.y-28);
    ctx.font='bold 12px Inter';
    const width = Math.max(76,ctx.measureText(npc.name).width+14);
    ctx.fillStyle='rgba(12,10,9,.88)'; ctx.fillRect(npc.x-width/2,npc.y-55,width,18);
    ctx.fillStyle=near?'#fcd34d':'#fff0ce'; ctx.fillText(npc.name,npc.x,npc.y-42);
    if (near) {
        ctx.font='bold 10px Inter'; ctx.fillStyle='#fef3c7';
        ctx.fillText('TOCAR PARA HABLAR',npc.x,npc.y+35);
    }
    ctx.restore();
}

function drawOpenWorldCities(ctx) {
    Object.values(CITIES).forEach(city => {
        const layout = CITY_LAYOUTS[city.id];
        // Suelo de adoquín: una superficie urbana integrada al terreno.
        ctx.fillStyle='#756047'; ctx.fillRect(city.x1,city.y1,city.x2-city.x1,city.y2-city.y1);
        ctx.strokeStyle='rgba(238,211,166,.12)'; ctx.lineWidth=1;
        for(let x=city.x1+24;x<city.x2;x+=64){ctx.beginPath();ctx.moveTo(x,city.y1+8);ctx.lineTo(x,city.y2-8);ctx.stroke();}
        for(let y=city.y1+24;y<city.y2;y+=64){ctx.beginPath();ctx.moveTo(city.x1+8,y);ctx.lineTo(city.x2-8,y);ctx.stroke();}
        // Calles principales y plaza central.
        ctx.fillStyle='#b69a70';
        ctx.fillRect((city.x1+city.x2)/2-100,city.y1+8,200,city.y2-city.y1-16);
        ctx.fillRect(city.x1+8,(city.y1+city.y2)/2-76,city.x2-city.x1-16,152);
        ctx.strokeStyle='rgba(70,48,29,.35)'; ctx.lineWidth=4;
        ctx.strokeRect((city.x1+city.x2)/2-100,city.y1+8,200,city.y2-city.y1-16);
        // Plazoleta y fuente/sello central.
        ctx.fillStyle='#c5a77a'; ctx.beginPath(); ctx.arc((city.x1+city.x2)/2,(city.y1+city.y2)/2,82,0,Math.PI*2); ctx.fill();
        ctx.strokeStyle='#806343'; ctx.lineWidth=7; ctx.stroke();
        ctx.fillStyle='#5d91a0'; ctx.beginPath(); ctx.arc((city.x1+city.x2)/2,(city.y1+city.y2)/2,29,0,Math.PI*2); ctx.fill();
        ctx.fillStyle='rgba(255,255,255,.38)'; ctx.beginPath(); ctx.arc((city.x1+city.x2)/2-8,(city.y1+city.y2)/2-8,8,0,Math.PI*2); ctx.fill();
        // Edificios y sus fachadas diferenciadas.
        (layout?.buildings||[]).forEach(b=>drawCityBuilding(ctx,b));
        // Murallas: dibujar cada tramo individualmente para no pintar una línea sobre las puertas.
        getCityWallRects(city).forEach(r=>{
            ctx.fillStyle='rgba(0,0,0,.25)'; ctx.fillRect(r.x+5,r.y+7,r.w,r.h);
            ctx.fillStyle='#66584a'; ctx.fillRect(r.x,r.y,r.w,r.h);
            ctx.strokeStyle='#c5a77b'; ctx.lineWidth=3; ctx.strokeRect(r.x,r.y,r.w,r.h);
            ctx.fillStyle='#8c7964';
            if(r.w>r.h){ for(let x=r.x+18;x<r.x+r.w-8;x+=54) ctx.fillRect(x,r.y-5,25,8); }
            else { for(let y=r.y+18;y<r.y+r.h-8;y+=54) ctx.fillRect(r.x-5,y,8,25); }
        });
        // Torres de vigilancia en las cuatro esquinas.
        [[city.x1,city.y1],[city.x2,city.y1],[city.x1,city.y2],[city.x2,city.y2]].forEach(([x,y])=>{
            ctx.fillStyle='#3f332a'; ctx.fillRect(x-45,y-45,90,90);
            ctx.fillStyle='#75614d'; ctx.fillRect(x-34,y-34,68,68);
            ctx.strokeStyle='#d6b477'; ctx.lineWidth=4; ctx.strokeRect(x-45,y-45,90,90);
            ctx.fillStyle='#34261e'; ctx.fillRect(x-13,y-13,26,26);
        });
        // Accesos con umbral, pilares y camino abierto.
        city.doors.forEach(d=>drawCityGate(ctx,city,d));
        ctx.fillStyle='#fff0ce'; ctx.font='bold 25px Cinzel'; ctx.textAlign='center';
        ctx.fillText(city.name,(city.x1+city.x2)/2,city.y1+35);
        (layout?.npcs||[]).forEach(npc=>drawCityNpc(ctx,npc));
    });
}

function interactWithCityNpc(npc) {
    const services = {
        blacksmith: { desc:'Mantén tu equipo en condiciones antes de salir a combatir.', action:`<button onclick="repairAllEquipped(); closeAppModal();" class="npc-service-button bg-amber-800">🔨 Reparar todo el equipo</button>` },
        merchant: { desc:'Abastécete de consumibles para tu próximo viaje.', action:`<div class="npc-service-button-grid"><button onclick="openBuyModal('pot_hp_s')" class="npc-service-button bg-red-900">❤️ Poción HP</button><button onclick="openBuyModal('pot_mp_s')" class="npc-service-button bg-sky-900">💧 Poción MP</button></div>` },
        storage: { desc:'Guarda objetos y organiza el baúl compartido de tu cuenta.', action:`<button onclick="openStorageNpcModal()" class="npc-service-button bg-sky-900">📦 Abrir baúl personal</button>` },
        stable: { desc:'Administra tus mascotas, transporte y compañeros de combate.', action:`<button onclick="openStableNpcModal()" class="npc-service-button bg-emerald-900">🐪 Abrir establo</button>` },
        mastery: { desc:'Consulta tus ramas de maestría y administra tus habilidades.', action:`<button onclick="closeAppModal(); openCombatMasteryModal()" class="npc-service-button bg-indigo-900">📜 Abrir maestrías y habilidades</button>` },
        hunt: { desc:'Acepta contratos y revisa tus objetivos de cacería.', action:`<button onclick="closeAppModal(); openCombatContractsModal()" class="npc-service-button bg-amber-800">🎯 Ver contratos de cacería</button>` },
        alchemy: { desc:'Accede a fabricación, alquimia y oficios.', action:`<button onclick="openCraftingNpcModal()" class="npc-service-button bg-emerald-900">⚗️ Abrir talleres y oficios</button>` },
        guard: { desc:`Las murallas protegen la ciudad. Solo puedes entrar o salir por las puertas abiertas.`, action:`<div class="npc-service-note">Región protegida: <b>${CITIES[npc.cityId].zoneRange}</b></div>` }
    };
    const service = services[npc.service] || { desc:'Bienvenido, viajero. Que el camino te sea favorable.', action:'' };
    openAppModal(`${npc.icon} ${npc.name}`, `
        <div class="npc-service-layout">
            <div class="npc-service-intro"><div class="text-[9px] uppercase tracking-[.2em] text-amber-500/70">Servicio de ciudad</div><h4 class="text-xl font-bold text-amber-200 mt-2">${npc.role}</h4><p class="text-sm text-stone-300 leading-relaxed mt-3">${service.desc}</p><div class="npc-service-note mt-5">Acércate a los personajes del mundo para utilizar los servicios de la ciudad.</div></div>
            <div class="npc-service-actions">${service.action}</div>
        </div>
    `);
}

function handleCityNpcTap(wx, wy) {
    const npc = findCityNpcAtPoint(wx, wy, 48);
    if (!npc) return false;
    const player = world?.player;
    const distance = player ? Math.hypot(player.x-npc.x,player.y-npc.y) : Infinity;
    if (distance > 112) {
        showToast(`Acércate a ${npc.name} para hablar.`, 'info');
        return true;
    }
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
