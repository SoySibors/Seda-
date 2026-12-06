/* src/ui/combat-modals.js — Modales de combate: mapa, bolsa, stats, maestrías, bot, filtros */

/* ============================================================================
   9. MODALES INTERACTIVOS EN COMBATE (MAPA GRANDE, BOLSA, STATS, SP, BOT, FILTRO)
   ============================================================================ */

function openWorldBigMapModal() {
    if (!world) return;
    const p = world.player;
    const zInfo = getZoneInfoAt(p.x, p.y);
    openAppModal('Mapa del Continente (En Vivo)', `
        <div class="space-y-2.5 text-xs">
            <div class="relative w-full max-w-[270px] mx-auto aspect-[9/16] bg-stone-950 rounded-2xl border-2 border-amber-500/60 overflow-hidden shadow-2xl">
                <img src="${WORLD_MAP_URL}" alt="Mapa Imperial" class="w-full h-full object-fill block select-none pointer-events-none">

                <!-- Etiquetas de Regiones -->
                <div class="absolute top-1.5 right-2 bg-stone-950/80 border border-emerald-400/40 px-1.5 py-0.5 rounded text-[9px] font-extrabold text-emerald-300 shadow">NORTE • Nv. 1–40</div>
                <div class="absolute bottom-1.5 left-2 bg-stone-950/80 border border-orange-400/40 px-1.5 py-0.5 rounded text-[9px] font-extrabold text-orange-300 shadow">SUR • Nv. 41–80</div>

                <!-- Marcadores de las 3 Ciudades -->
                <div style="left:${((CITIES.north.x1 + CITIES.north.x2)/2 / WORLD_W)*100}%; top:${((CITIES.north.y1 + CITIES.north.y2)/2 / WORLD_H)*100}%;" class="absolute -translate-x-1/2 -translate-y-1/2 bg-stone-950/85 border border-amber-400/70 px-1.5 py-0.5 rounded text-[8px] font-extrabold text-amber-200 whitespace-nowrap shadow">🏯 Bastión Norte</div>
                <div style="left:${((CITIES.center.x1 + CITIES.center.x2)/2 / WORLD_W)*100}%; top:${((CITIES.center.y1 + CITIES.center.y2)/2 / WORLD_H)*100}%;" class="absolute -translate-x-1/2 -translate-y-1/2 bg-stone-950/85 border border-amber-400/70 px-1.5 py-0.5 rounded text-[8px] font-extrabold text-amber-200 whitespace-nowrap shadow">🏯 Encrucijada</div>
                <div style="left:${((CITIES.south.x1 + CITIES.south.x2)/2 / WORLD_W)*100}%; top:${((CITIES.south.y1 + CITIES.south.y2)/2 / WORLD_H)*100}%;" class="absolute -translate-x-1/2 -translate-y-1/2 bg-stone-950/85 border border-amber-400/70 px-1.5 py-0.5 rounded text-[8px] font-extrabold text-amber-200 whitespace-nowrap shadow">🏯 Fortaleza Sur</div>

                <!-- Posición actual del jugador -->
                <div style="left:${(p.x / WORLD_W) * 100}%; top:${(p.y / WORLD_H) * 100}%;" class="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none">
                    <span class="w-4 h-4 rounded-full bg-sky-400 border-2 border-white shadow-[0_0_10px_#38bdf8] animate-pulse block"></span>
                    <span class="mt-0.5 px-1 rounded bg-sky-950/90 border border-sky-400 text-[8px] font-extrabold text-sky-200 whitespace-nowrap">Tú</span>
                </div>
            </div>
            <div class="bg-stone-950 border border-stone-800 rounded-xl p-2.5 flex items-center justify-between text-[11px]">
                <span>Zona: <b class="text-amber-300">${zInfo.name}</b></span>
                <span>Coords: <b class="text-sky-300">X:${Math.floor(p.x / TILE_SIZE)} Y:${Math.floor(p.y / TILE_SIZE)}</b></span>
            </div>
            <p class="text-[10px] text-stone-400">La ubicación exacta de los Legends no aparece marcada; explora cada región para cazarlos.</p>
        </div>
    `);
}

function openMiniBotModal() {
    const cfg = gameState.miniBotConfig;
    openAppModal('Configurar Mini Bot de Farmeo', `
        <div class="space-y-3 text-xs">
            <p class="text-stone-400">Oscila y ataca dentro de un radio fijo en cuadros sin salirse jamás. No hace misiones ni entra a ciudad: si te quedas sin pociones o aparece un Legend, puedes morir.</p>
            <div class="bg-stone-950 border border-stone-800 rounded-xl p-3 space-y-2">
                <div class="flex justify-between font-bold"><span>Radio de Acción:</span><span id="bot-rad-lbl" class="text-emerald-300">${cfg.radiusTiles} cuadros (${cfg.radiusTiles * 100}m)</span></div>
                <input type="range" min="2" max="10" value="${cfg.radiusTiles}" oninput="gameState.miniBotConfig.radiusTiles=parseInt(this.value); document.getElementById('bot-rad-lbl').textContent=this.value+' cuadros ('+(this.value*100)+'m)'; saveGame();" class="w-full accent-emerald-500">
            </div>
            <button type="button" onclick="toggleMiniBotState()" class="w-full py-3 rounded-xl font-extrabold text-xs ${cfg.enabled ? 'bg-red-700 text-white' : 'bg-emerald-600 text-stone-950'}">
                ${cfg.enabled ? '⏹️ Detener Mini Bot' : '▶️ Iniciar Mini Bot Aquí'}
            </button>
        </div>
    `);
}

function toggleMiniBotState() {
    gameState.miniBotConfig.enabled = !gameState.miniBotConfig.enabled;
    if (world && gameState.miniBotConfig.enabled) {
        world.botCenter = { x: world.player.x, y: world.player.y };
    }
    saveGame();
    closeAppModal();
}

function openAutoPotConfigModal() {
    const c = gameState.autoPotConfig;
    openAppModal('Asistente Auto-Poción y Pets', `
        <div class="space-y-3 text-xs">
            <label class="flex items-center justify-between bg-stone-950 p-3 rounded-xl border border-stone-800 font-bold">
                <span>Activar Auto-Consumo</span>
                <input type="checkbox" ${c.enabled ? 'checked' : ''} onchange="gameState.autoPotConfig.enabled=this.checked; saveGame();" class="w-4 h-4 accent-amber-500">
            </label>
            <div class="bg-stone-950 p-3 rounded-xl border border-stone-800 space-y-2">
                <div>HP Héroe &lt; <b id="ap-hp">${c.hpThresh}%</b> <input type="range" min="15" max="85" value="${c.hpThresh}" oninput="gameState.autoPotConfig.hpThresh=parseInt(this.value); document.getElementById('ap-hp').textContent=this.value+'%'; saveGame();" class="w-full accent-red-500"></div>
                <div>MP Héroe &lt; <b id="ap-mp">${c.mpThresh}%</b> <input type="range" min="15" max="85" value="${c.mpThresh}" oninput="gameState.autoPotConfig.mpThresh=parseInt(this.value); document.getElementById('ap-mp').textContent=this.value+'%'; saveGame();" class="w-full accent-sky-500"></div>
                <div>HP Pet &lt; <b id="ap-php">${c.petHpThresh}%</b> <input type="range" min="15" max="85" value="${c.petHpThresh}" oninput="gameState.autoPotConfig.petHpThresh=parseInt(this.value); document.getElementById('ap-php').textContent=this.value+'%'; saveGame();" class="w-full accent-pink-500"></div>
                <div>Energía Pet &lt; <b id="ap-pfd">${c.petFoodThresh}%</b> <input type="range" min="15" max="85" value="${c.petFoodThresh}" oninput="gameState.autoPotConfig.petFoodThresh=parseInt(this.value); document.getElementById('ap-pfd').textContent=this.value+'%'; saveGame();" class="w-full accent-amber-500"></div>
            </div>
        </div>
    `);
}

function openPickFilterModal() {
    const f = gameState.pickFilter;
    const opts = [
        { k: 'gold', label: '🪙 Monedas de Oro' },
        { k: 'potions', label: '❤️ Pociones y Pills' },
        { k: 'materials', label: '⛏️ Minerales, Elixires y Piedras' },
        { k: 'normalEquip', label: '🗡️ Equipo Normal (% aleatorio)' },
        { k: 'seals', label: '☀️ Sellos (Estrella, Luna, Sol)' }
    ];
    openAppModal('Filtro Global de Pickeo', `
        <div class="space-y-2 text-xs">
            <p class="text-stone-400">Aplica por igual al caminar encima, al Mini Bot y al Grab Pet.</p>
            ${opts.map(o => `
                <label class="flex items-center justify-between bg-stone-950 p-2.5 rounded-xl border border-stone-800 font-bold">
                    <span>${o.label}</span>
                    <input type="checkbox" ${f[o.k] ? 'checked' : ''} onchange="gameState.pickFilter['${o.k}']=this.checked; saveGame();" class="w-4 h-4 accent-amber-500">
                </label>
            `).join('')}
        </div>
    `);
}
