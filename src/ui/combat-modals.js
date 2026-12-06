/* src/ui/combat-modals.js — Modales de combate: mapa, bolsa, stats, maestrías, bot, filtros */

/* ============================================================================
   9. MODALES INTERACTIVOS EN COMBATE (MAPA GRANDE, BOLSA, STATS, SP, BOT, FILTRO)
   ============================================================================ */

function openWorldBigMapModal() {
    if (!world) return;
    const p = world.player;
    const zInfo = getZoneInfoAt(p.x, p.y);
    openAppModal('Mapa del Continente', `
        <div class="modal-map-layout">
            <div class="modal-map-frame">
                <div class="modal-map-portrait">
                    <img src="${WORLD_MAP_URL}" alt="Mapa Imperial" class="w-full h-full object-fill block select-none pointer-events-none">
                    <div class="absolute top-2 right-2 bg-stone-950/90 border border-emerald-400/50 px-2 py-1 rounded text-[9px] font-extrabold text-emerald-200">NORTE · Nv. 1–40</div>
                    <div class="absolute bottom-2 left-2 bg-stone-950/90 border border-orange-400/50 px-2 py-1 rounded text-[9px] font-extrabold text-orange-200">SUR · Nv. 41–80</div>
                    <div style="left:${((CITIES.north.x1 + CITIES.north.x2)/2 / WORLD_W)*100}%; top:${((CITIES.north.y1 + CITIES.north.y2)/2 / WORLD_H)*100}%;" class="absolute -translate-x-1/2 -translate-y-1/2 bg-stone-950/90 border border-amber-400 px-1.5 py-0.5 rounded text-[8px] font-bold text-amber-100 whitespace-nowrap">Bastión Norte</div>
                    <div style="left:${((CITIES.center.x1 + CITIES.center.x2)/2 / WORLD_W)*100}%; top:${((CITIES.center.y1 + CITIES.center.y2)/2 / WORLD_H)*100}%;" class="absolute -translate-x-1/2 -translate-y-1/2 bg-stone-950/90 border border-amber-400 px-1.5 py-0.5 rounded text-[8px] font-bold text-amber-100 whitespace-nowrap">Encrucijada</div>
                    <div style="left:${((CITIES.south.x1 + CITIES.south.x2)/2 / WORLD_W)*100}%; top:${((CITIES.south.y1 + CITIES.south.y2)/2 / WORLD_H)*100}%;" class="absolute -translate-x-1/2 -translate-y-1/2 bg-stone-950/90 border border-amber-400 px-1.5 py-0.5 rounded text-[8px] font-bold text-amber-100 whitespace-nowrap">Fortaleza Sur</div>
                    <div style="left:${(p.x / WORLD_W) * 100}%; top:${(p.y / WORLD_H) * 100}%;" class="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none">
                        <span class="w-3.5 h-3.5 rounded-full bg-sky-400 border-2 border-white shadow-[0_0_10px_#38bdf8] animate-pulse block"></span><span class="mt-0.5 px-1 rounded bg-sky-950/95 border border-sky-400 text-[8px] font-extrabold text-sky-100">Tú</span>
                    </div>
                </div>
            </div>
            <aside class="modal-map-info">
                <div class="bg-stone-950 border border-stone-700 rounded-xl p-3"><div class="text-[9px] uppercase tracking-widest text-stone-500">Tu ubicación</div><div class="text-lg font-bold text-amber-300 mt-1">${zInfo.name}</div><div class="text-xs text-sky-300 mt-1">X: ${Math.floor(p.x / TILE_SIZE)} · Y: ${Math.floor(p.y / TILE_SIZE)}</div></div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div class="map-city-chip"><b>Bastión Norte</b><small>Niveles 1–40</small></div>
                    <div class="map-city-chip"><b>Encrucijada</b><small>Centro imperial</small></div>
                    <div class="map-city-chip"><b>Fortaleza Sur</b><small>Niveles 41–80</small></div>
                </div>
                <p class="text-xs text-stone-400 leading-relaxed">El mapa conserva su orientación geográfica vertical. El panel se adapta al formato horizontal del teléfono para que puedas consultar tu posición sin reducir el mapa a una miniatura.</p>
                <p class="text-[10px] text-stone-500">La ubicación exacta de los Legends no aparece marcada; explora cada región para encontrarlos.</p>
            </aside>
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

// ---- Comparación de equipo: se recalculan los stats REALES del héroe con la pieza puesta ----
function gearScore(s) { return s.physAtk + s.magAtk * 0.8 + (s.physDef + s.magDef) * 0.7 + s.maxHp * 0.15 + s.maxMp * 0.05; }
function combatMods() { return (typeof world !== 'undefined' && world) ? getBuffMods(world) : NO_MODS; }
function previewEquipStats(hero, it) {
    const tpl = ITEM_TEMPLATES[it.templateId];
    if (!tpl.slotType) return null;
    const eq = { ...hero.equipment };
    if (tpl.slotType === 'weapon' && tpl.hands === 2) eq.shield = null;
    if (tpl.slotType === 'shield' && eq.weapon && ITEM_TEMPLATES[eq.weapon.templateId].hands === 2) return null;
    eq[tpl.slotType] = it;
    return computeHeroStats({ ...hero, equipment: eq }, combatMods());
}
function compareArrow(hero, it, curScore) {
    const tpl = ITEM_TEMPLATES[it.templateId];
    if (!tpl.slotType) return '';
    if (hero.level < tpl.reqLvl) return '<span class="text-stone-600" title="Nivel insuficiente">🔒</span>';
    const ns = previewEquipStats(hero, it);
    if (!ns) return '<span class="text-stone-600">✖</span>';
    const d = (gearScore(ns) - curScore) / Math.max(1, curScore);
    return d > 0.005 ? '<span class="text-emerald-400 font-extrabold">▲</span>' : d < -0.005 ? '<span class="text-red-400 font-extrabold">▼</span>' : '<span class="text-stone-500">＝</span>';
}
const SEAL_ICON = { star: '⭐', moon: '🌙', sun: '☀️' };

function openCombatItemDetail(uid) {
    const h = getActiveHero();
    const it = gameState.inventory.find(x => x.uid === uid);
    if (!it) return;
    const tpl = ITEM_TEMPLATES[it.templateId];
    const cur = tpl.slotType ? (h.equipment[tpl.slotType] || null) : null;
    let body = '', actions = '';
    if (tpl.slotType) {
        const base = computeHeroStats(h, combatMods());
        const ns = previewEquipStats(h, it);
        const rows = [['❤️ HP', 'maxHp'], ['💧 MP', 'maxMp'], ['⚔️ Ataque F.', 'physAtk'], ['🔮 Ataque M.', 'magAtk'], ['🛡️ Def. F.', 'physDef'], ['✨ Def. M.', 'magDef'], ['🎯 Crítico', 'bonusCrit'], ['🧱 Bloqueo', 'bonusBlock']];
        let deltaHtml = '';
        if (!ns) deltaHtml = '<p class="text-[11px] text-red-300">No puedes equiparlo ahora (Escudo con arma de 2 manos).</p>';
        else {
            const lines = rows.map(([lab, k]) => {
                const x = Math.round((base[k] || 0) * 10) / 10, y = Math.round((ns[k] || 0) * 10) / 10, d = Math.round((y - x) * 10) / 10;
                if (!d) return '';
                return `<div class="flex justify-between"><span>${lab}</span><span>${x} → <b>${y}</b> <span class="${d > 0 ? 'text-emerald-400' : 'text-red-400'} font-bold">(${d > 0 ? '+' : ''}${d})</span></span></div>`;
            }).join('');
            deltaHtml = `<div class="bg-stone-950 border border-stone-800 rounded-xl p-2.5 text-[11px] space-y-0.5"><div class="font-bold text-amber-300 mb-1">Cambio total en tus stats</div>${lines || '<span class="text-stone-400">Sin cambios en tus stats.</span>'}</div>`;
        }
        body = `<div class="grid grid-cols-2 gap-2">
                <div class="bg-stone-950 border border-amber-500/40 rounded-xl p-2"><span class="text-[9px] uppercase font-extrabold text-amber-400 block mb-1">Seleccionado</span>${renderItemStatSummary(it, cur)}</div>
                <div class="bg-stone-950 border border-stone-800 rounded-xl p-2"><span class="text-[9px] uppercase font-extrabold text-stone-400 block mb-1">Equipado</span>${renderItemStatSummary(cur, null)}</div>
            </div>${deltaHtml}`;
        const ok = h.level >= tpl.reqLvl && ns;
        actions = `<button type="button" onclick="combatEquip('${uid}')" ${ok ? '' : 'disabled'} class="flex-1 py-2.5 rounded-xl font-bold text-xs ${ok ? 'bg-emerald-600 text-stone-950' : 'bg-stone-800 text-stone-500'}">${h.level >= tpl.reqLvl ? 'Equipar' : 'Requiere Nv.' + tpl.reqLvl}</button>`;
    } else {
        body = `<div class="bg-stone-950 border border-stone-800 rounded-xl p-3 space-y-1 text-[11px]">${renderItemStatSummary(it, null)}${tpl.desc ? `<div class="text-stone-400 pt-1">${tpl.desc}</div>` : ''}${it.qty > 1 ? `<div class="text-amber-300 font-bold">Cantidad: ${it.qty}</div>` : ''}</div>`;
        if (tpl.cat === 'consumable' || tpl.cat === 'pet_item') actions = `<button type="button" onclick="combatUse('${it.templateId}')" class="flex-1 py-2.5 rounded-xl bg-emerald-600 text-stone-950 font-bold text-xs">Usar</button>`;
    }
    openAppModal(`${tpl.icon} ${tpl.name}${it.plus ? ' +' + it.plus : ''}`, `
        <div class="space-y-2.5 text-xs">${body}
            <div class="flex gap-2">${actions}<button type="button" onclick="openCombatInventoryModal()" class="flex-1 py-2.5 rounded-xl bg-stone-800 border border-stone-700 text-stone-200 font-bold text-xs">← Volver</button></div>
        </div>`);
}

function openCombatInventoryModal(filter) {
    if (filter) uiState.combatInvFilter = filter;
    const f = uiState.combatInvFilter;
    const h = getActiveHero();
    const mods = combatMods();
    const cur = gearScore(computeHeroStats(h, mods));
    const tabs = [['all', 'Todo'], ['use', 'Usar'], ['gear', 'Equipo'], ['mat', 'Mats']];
    let items = gameState.inventory.filter(it => {
        const t = ITEM_TEMPLATES[it.templateId];
        if (!t) return false;
        if (f === 'use') return t.cat === 'consumable' || t.cat === 'pet_item';
        if (f === 'gear') return !!t.slotType;
        if (f === 'mat') return t.cat === 'material';
        return true;
    });
    const score = it => { const t = ITEM_TEMPLATES[it.templateId]; if (!t.slotType || h.level < t.reqLvl) return -1e9; const ns = previewEquipStats(h, it); return ns ? gearScore(ns) : -1e9; };
    if (f === 'gear') items = items.map(it => [it, score(it)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);   // lo mejor primero
    const eqRows = Object.entries(h.equipment).filter(([k, v]) => v).map(([k, v]) => {
        const t = ITEM_TEMPLATES[v.templateId], dp = t.hasDurability ? (v.maxDur ? v.dur / v.maxDur * 100 : v.dur) : 100;
        return `<div class="flex items-center justify-between gap-2 bg-stone-950 border border-stone-800 rounded-lg px-2 py-1.5">
            <span class="truncate">${t.icon} ${t.name} ${SEAL_ICON[v.seal] || ''} ${v.plus ? '+' + v.plus : ''} ${t.hasDurability ? `<span class="text-[10px] ${dp <= 25 ? 'text-red-400' : 'text-stone-500'}">${Math.ceil(dp)}%</span>` : ''}</span>
            <button type="button" onclick="combatUnequip('${k}')" class="px-2 py-1 rounded bg-stone-800 text-[10px] font-bold shrink-0">Quitar</button></div>`;
    }).join('');
    openAppModal(`🎒 Bolsa (${gameState.inventory.length}/${MAX_INVENTORY_SLOTS})`, `
        <div class="flex gap-1">${tabs.map(([id, l]) => `<button type="button" onclick="openCombatInventoryModal('${id}')" class="flex-1 py-1.5 rounded-lg text-[11px] font-bold ${f === id ? 'bg-amber-600 text-stone-950' : 'bg-stone-900 border border-stone-700 text-stone-300'}">${l}</button>`).join('')}</div>
        <p class="text-[10px] text-stone-500">Toca un ítem para ver su detalle y compararlo con lo que llevas. ▲ mejora • ▼ empeora</p>
        <div class="space-y-1.5 text-xs">
            ${items.map(it => {
                const t = ITEM_TEMPLATES[it.templateId];
                const usable = t.cat === 'consumable' || t.cat === 'pet_item';
                const right = usable
                    ? `<button type="button" onclick="combatUse('${it.templateId}')" class="px-3 py-1.5 rounded-lg bg-emerald-600 text-stone-950 text-[11px] font-bold shrink-0">Usar</button>`
                    : t.slotType ? `<button type="button" onclick="combatEquip('${it.uid}')" ${h.level < t.reqLvl ? 'disabled' : ''} class="px-3 py-1.5 rounded-lg text-[11px] font-bold shrink-0 ${h.level >= t.reqLvl ? 'bg-sky-600 text-white' : 'bg-stone-800 text-stone-500'}">${h.level >= t.reqLvl ? 'Equipar' : 'Nv.' + t.reqLvl}</button>` : '';
                const meta = t.slotType ? `<span class="text-[10px] text-stone-500">D${t.degree || '?'} • ${it.qual?.stat1 ?? 0}%</span> ${compareArrow(h, it, cur)}` : '';
                return `<div class="flex items-center justify-between gap-2 bg-stone-950 border border-stone-800 rounded-lg px-2 py-1.5">
                    <div class="min-w-0 flex-1 cursor-pointer" onclick="openCombatItemDetail('${it.uid}')">
                        <div class="truncate">${t.icon} ${t.name} ${SEAL_ICON[it.seal] || ''}${it.plus ? ' <b class="text-purple-400">+' + it.plus + '</b>' : ''}${it.qty > 1 ? ` <b class="text-amber-300">x${it.qty}</b>` : ''}</div>
                        <div>${meta}</div>
                    </div>${right}</div>`;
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

function combatToggleBar(skId) {
    const h = getActiveHero();
    const info = findSkillInfo(skId);
    if (!info || info.skill.bar === 'pas') return;
    const arr = info.skill.bar === 'atk' ? h.atkSlots : h.bufSlots;
    const at = arr.indexOf(skId);
    if (at >= 0) arr[at] = null;
    else {
        const free = arr.findIndex(x => !x);
        if (free < 0) { showToast('Barra llena: quita otra skill primero.', 'error'); return; }
        arr[free] = skId;
    }
    saveGame(); renderBottomSkillSlots(); openCombatMasteryModal();
}

function openCombatMasteryModal(branchId) {
    if (branchId) uiState.combatBranch = branchId;
    const h = getActiveHero();
    if (!h) return;
    const branches = Object.values(MASTERY_BRANCHES);
    const sel = MASTERY_BRANCHES[uiState.combatBranch] || branches[0];
    const cur = h.masteries[sel.id] || 0;
    const cost = Math.max(2, Math.floor(2 + cur * 1.25));
    const canLvl = cur < h.level && cur < MAX_LEVEL_CAP && getTotalMasteryUsed(h) < TOTAL_MASTERY_CAP && h.sp >= cost;
    const TYPE_BADGE = { active: 'Activa', buff: 'Bufo', imbue: 'Imbue', passive: 'Pasiva' };
    const wpnNote = sel.reqWeapon ? ` • requiere ${{ sword: 'Espada', spear: 'Lanza', bow: 'Arco' }[sel.reqWeapon]}` : '';
    openAppModal(`📖 Maestrías • SP: ${h.sp} • Gap ${getGapMetrics(h).gap}`, `
        <div class="flex flex-wrap gap-1">${branches.map(b => `<button type="button" onclick="openCombatMasteryModal('${b.id}')" class="px-2 py-1 rounded-lg text-[10px] font-bold ${b.id === sel.id ? 'bg-amber-600 text-stone-950' : 'bg-stone-900 border border-stone-700 text-stone-300'}">${b.icon} ${b.name} ${h.masteries[b.id] || 0}</button>`).join('')}</div>
        <div class="flex justify-between items-center bg-stone-950 p-2.5 rounded-xl border border-stone-800 text-xs">
            <span>${sel.icon} <b>${sel.name}</b> Nv.${cur} <span class="text-stone-500">(sig. ${cost} SP${wpnNote})</span></span>
            <span class="flex gap-1">${[1, 5].map(n => `<button type="button" onclick="combatLevelBranch('${sel.id}', ${n})" ${!canLvl ? 'disabled' : ''} class="px-2.5 py-1 rounded font-bold text-[11px] ${canLvl ? 'bg-emerald-600 text-stone-950' : 'bg-stone-800 text-stone-500'}">+${n}</button>`).join('')}</span>
        </div>
        <div class="space-y-1.5 text-xs">
            ${sel.skills.map(sk => {
                const rank = h.skills[sk.id] || 0;
                const pr = getSkillProgression(sk, rank);
                const ok = rank < pr.maxRank && cur >= pr.reqMasteryLvl && h.sp >= pr.spCost;
                const arr = sk.bar === 'atk' ? h.atkSlots : h.bufSlots;
                const onBar = sk.bar !== 'pas' && arr.includes(sk.id);
                const barBtn = (rank > 0 && sk.bar !== 'pas')
                    ? `<button type="button" onclick="combatToggleBar('${sk.id}')" class="px-2 py-1 rounded text-[10px] font-bold ${onBar ? 'bg-amber-700 text-white' : 'bg-stone-800 text-stone-300 border border-stone-600'}">${onBar ? '✓ En barra' : '+ Barra'}</button>` : '';
                return `<div class="bg-stone-950 border ${rank > 0 ? 'border-stone-700' : 'border-stone-800'} rounded-lg px-2 py-1.5 space-y-0.5">
                    <div class="flex items-center justify-between gap-2">
                        <span class="truncate"><b>${sk.name}</b> <span class="text-stone-500">${rank}/${pr.maxRank}</span> <span class="text-[9px] px-1 rounded bg-stone-800 text-stone-400">${TYPE_BADGE[sk.type] || sk.type}</span>${rank < pr.maxRank && cur < pr.reqMasteryLvl ? ` <span class="text-[10px] text-red-300">req. mae. ${pr.reqMasteryLvl}</span>` : ''}</span>
                        <span class="flex gap-1 shrink-0">${barBtn}<button type="button" onclick="combatLearnSkill('${sel.id}', '${sk.id}')" ${!ok ? 'disabled' : ''} class="px-2.5 py-1 rounded text-[11px] font-bold ${ok ? 'bg-sky-600 text-white' : 'bg-stone-800 text-stone-500'}">${rank >= pr.maxRank ? 'MAX' : pr.spCost + ' SP'}</button></span>
                    </div>
                    <p class="text-[10px] text-stone-400">${sk.desc}</p>
                    <p class="text-[10px] text-amber-300/80">${rank === 0 ? 'Rango 1: ' : ''}${skillStatLine(sk, Math.max(1, rank))}</p>
                </div>`;
            }).join('')}
        </div>
    `);
}

function openCombatContractsModal() {
    const cs = gameState.contracts || {};
    const ids = Object.keys(cs);
    const zi = world ? getZoneInfoAt(world.player.x, world.player.y) : null;
    const card = (c, st) => {
        const z = WORLD_ZONES.find(x => x.id === c.zoneId);
        const k = st ? Math.min(st.kills, c.target) : 0, done = st && k >= c.target;
        const here = zi && !zi.safe && zi.id === c.zoneId;
        return `<div class="bg-stone-950 border ${done ? 'border-emerald-500/50' : 'border-stone-800'} rounded-xl p-2.5 space-y-1">
            <div class="flex justify-between gap-2"><b class="text-stone-100">${c.title}</b><b class="${done ? 'text-emerald-300' : 'text-amber-300'}">${st ? (done ? '✔ Completado' : k + '/' + c.target) : '—'}</b></div>
            <div class="text-[10px] text-stone-400">${z.name} • Nv.${z.minLvl}–${z.maxLvl} • Cazar ${c.target}</div>
            ${st ? `<div class="h-1.5 bg-stone-900 rounded-full overflow-hidden"><div class="h-full ${done ? 'bg-emerald-400' : 'bg-amber-500'}" style="width:${k / c.target * 100}%"></div></div>` : ''}
            <div class="text-[10px] text-amber-300">+${c.rewardGold} 🪙 • +${c.rewardExp} EXP • +${c.rewardMats} materiales</div>
            ${st && !done ? `<div class="text-[10px] ${here ? 'text-emerald-300' : 'text-orange-300'}">${here ? '✔ Estás en su zona: tus muertes cuentan.' : 'Cuenta en ' + z.name + ' (mobs no muy por debajo de tu nivel).'}</div>` : ''}
            ${done ? '<div class="text-[10px] text-emerald-300 font-bold">Reclámalo en el Tablón de Cacería (en la ciudad).</div>' : ''}
        </div>`;
    };
    const active = ids.map(id => HUNTING_CONTRACTS.find(x => x.id === id)).filter(Boolean).map(c => card(c, cs[c.id])).join('');
    const free = HUNTING_CONTRACTS.filter(c => !cs[c.id]).map(c => card(c, null)).join('');
    openAppModal('📜 Contratos', `
        <div class="space-y-2 text-xs">
            <p class="text-[10px] text-stone-500">Los contratos se aceptan y reclaman en el Tablón de Cacería (ciudad). Aquí ves su progreso.</p>
            ${active || '<p class="text-stone-400 text-center py-3">No tienes contratos activos.</p>'}
            ${free ? `<details><summary class="cursor-pointer font-bold text-amber-300 py-1">Disponibles en el Tablón (${HUNTING_CONTRACTS.length - ids.length})</summary><div class="space-y-2 pt-1.5">${free}</div></details>` : ''}
        </div>`);
}
