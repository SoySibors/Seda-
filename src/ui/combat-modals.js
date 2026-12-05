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

function combatRefreshStats() {
    if (!world) return;
    const h = getActiveHero();
    world.stats = computeHeroStats(h);
    world.gap = getGapMetrics(h);
    world.player.maxHp = world.stats.maxHp; world.player.maxMp = world.stats.maxMp;
    world.player.hp = Math.min(world.player.hp, world.player.maxHp);
    world.player.mp = Math.min(world.player.mp, world.player.maxMp);
    renderBottomSkillSlots();
}

function combatEquip(uid) { equipItemFromInv(uid); combatRefreshStats(); openCombatInventoryModal(); }
function combatUnequip(slot) { unequipSlot(slot); combatRefreshStats(); openCombatInventoryModal(); }

function combatUse(tplId) {
    if (!world || world.dead) return;
    if (tplId === 'return_scroll') { closeAppModal(); startReturnScrollChannel(); return; }
    const p = world.player;
    if (tplId.startsWith('pot_hp') || tplId.startsWith('pot_mp')) {
        if (!consumeInvItem(tplId, 1)) return;
        const v = ITEM_TEMPLATES[tplId].val;
        if (tplId.startsWith('pot_hp')) { p.hp = Math.min(p.maxHp, p.hp + v); addWorldText(p.x, p.y - 24, `+${v} HP`, '#f87171'); }
        else { p.mp = Math.min(p.maxMp, p.mp + v); addWorldText(p.x, p.y - 24, `+${v} MP`, '#38bdf8'); }
    } else if (tplId.startsWith('pill_')) {
        const prev = world.potCd; world.potCd = 0; useCombatConsumable(tplId); world.potCd = prev;
    } else if (tplId === 'pet_heal') { const prev = world.potCd; world.potCd = 0; useCombatConsumable('pet_hp'); world.potCd = prev; }
    else if (tplId === 'pet_food') { const prev = world.potCd; world.potCd = 0; useCombatConsumable('pet_food'); world.potCd = prev; }
    openCombatInventoryModal();
}

function openCombatInventoryModal(filter) {
    if (filter) uiState.combatInvFilter = filter;
    const f = uiState.combatInvFilter;
    const h = getActiveHero();
    const tabs = [['all', 'Todo'], ['use', 'Usar'], ['gear', 'Equipo'], ['mat', 'Mats']];
    const items = gameState.inventory.filter(it => {
        const t = ITEM_TEMPLATES[it.templateId];
        if (!t) return false;
        if (f === 'use') return t.cat === 'consumable' || t.cat === 'pet_item';
        if (f === 'gear') return !!t.slotType;
        if (f === 'mat') return t.cat === 'material';
        return true;
    });
    const eqRows = Object.entries(h.equipment).filter(([k, v]) => v).map(([k, v]) => {
        const t = ITEM_TEMPLATES[v.templateId];
        return `<div class="flex items-center justify-between gap-2 bg-stone-950 border border-stone-800 rounded-lg px-2 py-1.5">
            <span class="truncate">${t.icon} ${t.name} ${v.plus ? '+' + v.plus : ''} ${t.hasDurability ? `<span class="text-[10px] ${v.dur <= 20 ? 'text-red-400' : 'text-stone-500'}">${Math.ceil(v.dur)}%</span>` : ''}</span>
            <button type="button" onclick="combatUnequip('${k}')" class="px-2 py-1 rounded bg-stone-800 text-[10px] font-bold shrink-0">Quitar</button></div>`;
    }).join('');
    openAppModal(`🎒 Bolsa (${gameState.inventory.length}/${MAX_INVENTORY_SLOTS}) • ⏸ Juego en pausa`, `
        <div class="flex gap-1">${tabs.map(([id, l]) => `<button type="button" onclick="openCombatInventoryModal('${id}')" class="flex-1 py-1.5 rounded-lg text-[11px] font-bold ${f === id ? 'bg-amber-600 text-stone-950' : 'bg-stone-900 border border-stone-700 text-stone-300'}">${l}</button>`).join('')}</div>
        <div class="space-y-1.5 max-h-72 overflow-y-auto text-xs">
            ${items.map(it => {
                const t = ITEM_TEMPLATES[it.templateId];
                const usable = t.cat === 'consumable' || t.cat === 'pet_item';
                const btn = usable ? `<button type="button" onclick="combatUse('${it.templateId}')" class="px-3 py-1.5 rounded-lg bg-emerald-600 text-stone-950 text-[11px] font-bold shrink-0">Usar</button>`
                    : t.slotType ? `<button type="button" onclick="combatEquip('${it.uid}')" ${h.level < t.reqLvl ? 'disabled' : ''} class="px-3 py-1.5 rounded-lg text-[11px] font-bold shrink-0 ${h.level >= t.reqLvl ? 'bg-sky-600 text-white' : 'bg-stone-800 text-stone-500'}">${h.level >= t.reqLvl ? 'Equipar' : 'Nv.' + t.reqLvl}</button>` : '';
                return `<div class="flex items-center justify-between gap-2 bg-stone-950 border border-stone-800 rounded-lg px-2 py-1.5">
                    <span class="truncate">${t.icon} ${t.name}${it.plus ? ' +' + it.plus : ''}${it.qty > 1 ? ` <b class="text-amber-300">x${it.qty}</b>` : ''}${t.slotType ? ` <span class="text-[10px] text-stone-500">${it.qual?.stat1 ?? 0}%</span>` : ''}</span>${btn}</div>`;
            }).join('') || '<p class="text-xs text-stone-500 text-center py-4">Nada aquí.</p>'}
        </div>
        <details class="text-xs"><summary class="cursor-pointer font-bold text-amber-300 py-1">Equipado (${Object.values(h.equipment).filter(Boolean).length})</summary><div class="space-y-1.5 pt-1.5">${eqRows || '<p class="text-stone-500">Nada equipado.</p>'}</div></details>
    `);
}

function combatAddStat(k, n) {
    const h = getActiveHero();
    for (let i = 0; i < n && h.statPoints > 0; i++) addHeroStat(k);
    combatRefreshStats();
    openCombatStatsModal();
}

function openCombatStatsModal() {
    const h = getActiveHero();
    if (!h) return;
    const s = world ? world.stats : computeHeroStats(h);
    const row = (k, label, desc) => `<div class="flex justify-between items-center bg-stone-950 p-2.5 rounded-xl border border-stone-800">
        <span><b>${label}: ${h.stats[k]}</b> <span class="text-stone-500">(${desc})</span></span>
        <span class="flex gap-1">${[1, 5, 10].map(n => `<button type="button" onclick="combatAddStat('${k}', ${n})" ${h.statPoints <= 0 ? 'disabled' : ''} class="px-2.5 py-1 rounded font-bold text-[11px] ${h.statPoints > 0 ? 'bg-amber-600 text-stone-950' : 'bg-stone-800 text-stone-500'}">+${n}</button>`).join('')}</span></div>`;
    openAppModal(`📊 ${h.name} Nv.${h.level} • Puntos: ${h.statPoints}`, `
        <div class="space-y-2 text-xs">
            ${row('str', 'STR', 'Físico / HP')}${row('int', 'INT', 'Mágico / MP')}
            <div class="grid grid-cols-2 gap-1.5 bg-stone-950 p-2.5 rounded-xl border border-stone-800">
                <span>❤️ HP: <b>${s.maxHp}</b></span><span>💧 MP: <b>${s.maxMp}</b></span>
                <span>⚔️ Ataque F.: <b>${s.physAtk}</b></span><span>🔮 Ataque M.: <b>${s.magAtk}</b></span>
                <span>🛡️ Def. F.: <b>${s.physDef}</b></span><span>✨ Def. M.: <b>${s.magDef}</b></span>
                <span>🎯 Crítico: <b>${s.bonusCrit}%</b></span><span>🧱 Bloqueo: <b>${s.bonusBlock}%</b></span>
            </div>
        </div>
    `);
}

function combatLevelBranch(bId, n) {
    const h = getActiveHero();
    for (let i = 0; i < n; i++) {
        const before = h.masteries[bId] || 0;
        levelUpBranch(bId);
        if ((h.masteries[bId] || 0) === before) break;
    }
    combatRefreshStats();
    openCombatMasteryModal();
}
function combatLearnSkill(bId, skId) { learnOrUpSkill(bId, skId); combatRefreshStats(); openCombatMasteryModal(); }

function openCombatMasteryModal(branchId) {
    if (branchId) uiState.combatBranch = branchId;
    const h = getActiveHero();
    if (!h) return;
    const branches = Object.values(MASTERY_BRANCHES);
    const sel = MASTERY_BRANCHES[uiState.combatBranch] || branches[0];
    const cur = h.masteries[sel.id] || 0;
    const cost = Math.max(2, Math.floor(2 + cur * 1.25));
    const canLvl = cur < h.level && cur < MAX_LEVEL_CAP && getTotalMasteryUsed(h) < TOTAL_MASTERY_CAP && h.sp >= cost;
    openAppModal(`📖 Maestrías • SP: ${h.sp} • Gap ${getGapMetrics(h).gap}`, `
        <div class="flex flex-wrap gap-1">${branches.map(b => `<button type="button" onclick="openCombatMasteryModal('${b.id}')" class="px-2 py-1 rounded-lg text-[10px] font-bold ${b.id === sel.id ? 'bg-amber-600 text-stone-950' : 'bg-stone-900 border border-stone-700 text-stone-300'}">${b.icon} ${b.name} ${h.masteries[b.id] || 0}</button>`).join('')}</div>
        <div class="flex justify-between items-center bg-stone-950 p-2.5 rounded-xl border border-stone-800 text-xs">
            <span>${sel.icon} <b>${sel.name}</b> Nv.${cur} <span class="text-stone-500">(sig. ${cost} SP)</span></span>
            <span class="flex gap-1">${[1, 5].map(n => `<button type="button" onclick="combatLevelBranch('${sel.id}', ${n})" ${!canLvl ? 'disabled' : ''} class="px-2.5 py-1 rounded font-bold text-[11px] ${canLvl ? 'bg-emerald-600 text-stone-950' : 'bg-stone-800 text-stone-500'}">+${n}</button>`).join('')}</span>
        </div>
        <div class="space-y-1.5 max-h-60 overflow-y-auto text-xs">
            ${sel.skills.map(sk => {
                const rank = h.skills[sk.id] || 0;
                const pr = getSkillProgression(sk, rank);
                const ok = rank < pr.maxRank && cur >= pr.reqMasteryLvl && h.sp >= pr.spCost;
                return `<div class="flex items-center justify-between gap-2 bg-stone-950 border border-stone-800 rounded-lg px-2 py-1.5">
                    <span class="truncate"><b>${sk.name}</b> <span class="text-stone-500">${rank}/${pr.maxRank}${rank < pr.maxRank && cur < pr.reqMasteryLvl ? ` • req. mae. ${pr.reqMasteryLvl}` : ''}</span></span>
                    <button type="button" onclick="combatLearnSkill('${sel.id}', '${sk.id}')" ${!ok ? 'disabled' : ''} class="px-2.5 py-1 rounded text-[11px] font-bold shrink-0 ${ok ? 'bg-sky-600 text-white' : 'bg-stone-800 text-stone-500'}">${rank >= pr.maxRank ? 'MAX' : pr.spCost + ' SP'}</button></div>`;
            }).join('')}
        </div>
    `);
}
