/* src/ui/panels.js — Sistema de paneles unificado (modales) + Inventario/Equipo, Perfil y Maestrías.
   Un panel = una función que devuelve { title, html, size }. Los sub-vistas (detalle de ítem, selector de slot)
   viven dentro del panel (PANEL.sub) para que refreshAllUI() siempre redibuje lo correcto, en ciudad y en combate. */

let PANEL = null;           // { id, sub, raw, ...estado propio del panel }
const PANELS = {};

function openPanel(id, opts = {}) { PANEL = { id, sub: null, raw: false, ...opts }; renderPanel(); }
function closePanel() { PANEL = null; closeAppModal(); }
function panelSub(sub) { if (PANEL) { PANEL.sub = sub; PANEL.scroll = 0; renderPanel(); } }
function panelBack() { if (PANEL) PANEL.sub = null; }
function panelSet(k, v) { if (PANEL) { PANEL[k] = v; PANEL.scroll = 0; renderPanel(); } }
function renderPanel() {
    if (!PANEL) return;
    const def = PANELS[PANEL.id];
    const hero = getActiveHero();
    if (!def || !hero) return;
    const panelEl = document.getElementById('app-modal').firstElementChild;
    const keep = PANEL.scroll === 0 ? 0 : (panelEl ? panelEl.scrollTop : 0);
    const r = def(PANEL, hero);
    openAppModal(r.title, r.html, r.size || 'tall', true);
    PANEL.raw = false;
    if (panelEl) panelEl.scrollTop = keep;
    PANEL.scroll = undefined;
}

// ---------- componentes ----------
const UI = {
    tabs: (items, active, fn) => `<div class="flex gap-1">${items.map(([id, l]) => `<button type="button" onclick="${fn}('${id}')" class="flex-1 py-1.5 rounded-lg text-[11px] font-bold ${id === active ? 'bg-amber-600 text-stone-950' : 'bg-stone-900 border border-stone-700 text-stone-300'}">${l}</button>`).join('')}</div>`,
    btn: (label, onclick, cls = 'bg-stone-800 text-stone-200 border border-stone-700', dis = false) =>
        `<button type="button" onclick="${onclick}" ${dis ? 'disabled' : ''} class="px-3 py-2 rounded-xl text-[11px] font-bold ${dis ? 'bg-stone-800 text-stone-500' : cls}">${label}</button>`,
    box: (inner, cls = 'border-stone-800') => `<div class="bg-stone-950 border ${cls} rounded-xl p-2.5">${inner}</div>`,
    head: (icon, name, sub) => `<div class="flex items-center gap-2"><span class="text-2xl">${icon}</span><div><div class="text-xs font-extrabold text-amber-300">${name}</div><div class="text-[10px] text-stone-400">${sub}</div></div></div>`
};
const SEAL_ICON = { star: '⭐', moon: '🌙', sun: '☀️' };
const SLOT_ORDER = [
    { k: 'weapon', l: 'Arma', e: '⚔️' }, { k: 'shield', l: 'Escudo', e: '🛡️' }, { k: 'head', l: 'Casco', e: '🪖' }, { k: 'chest', l: 'Pechera', e: '🥋' },
    { k: 'shoulder', l: 'Hombros', e: '🧣' }, { k: 'hands', l: 'Guantes', e: '🧤' }, { k: 'legs', l: 'Pantalón', e: '👖' }, { k: 'feet', l: 'Botas', e: '👢' },
    { k: 'necklace', l: 'Collar', e: '📿' }, { k: 'earring', l: 'Pendientes', e: '✨' }, { k: 'ring1', l: 'Anillo 1', e: '💍' }, { k: 'ring2', l: 'Anillo 2', e: '💍' }
];
function itemCell(it, onclick, badge = '') {
    const t = ITEM_TEMPLATES[it.templateId];
    const border = it.seal === 'sun' ? 'border-amber-400' : it.seal === 'moon' ? 'border-purple-400' : it.seal === 'star' ? 'border-sky-400' : 'border-stone-700';
    return `<button type="button" onclick="${onclick}" class="relative aspect-square rounded-lg bg-stone-950 border ${border} flex items-center justify-center text-xl">${t.icon}
        ${it.plus > 0 ? `<span class="absolute top-0 left-0.5 text-[9px] font-extrabold text-purple-300">+${it.plus}</span>` : ''}
        ${it.qty > 1 ? `<span class="absolute bottom-0 right-0.5 text-[9px] font-bold text-amber-300">${it.qty}</span>` : ''}${badge}</button>`;
}

// ---------- comparación de equipo (stats reales con la pieza puesta) ----------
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
    if (hero.level < tpl.reqLvl) return '<span class="absolute top-0 right-0.5 text-[9px] text-stone-500">🔒</span>';
    const ns = previewEquipStats(hero, it);
    if (!ns) return '<span class="absolute top-0 right-0.5 text-[9px] text-stone-500">✖</span>';
    const d = (gearScore(ns) - curScore) / Math.max(1, curScore);
    return d > 0.005 ? '<span class="absolute top-0 right-0.5 text-[10px] font-extrabold text-emerald-400">▲</span>'
        : d < -0.005 ? '<span class="absolute top-0 right-0.5 text-[10px] font-extrabold text-red-400">▼</span>' : '';
}

// ---------- acciones sobre ítems ----------
function useItem(tplId) {
    if (!world || world.dead) { showToast('Solo puedes usar consumibles en el mundo.', 'info'); return; }
    if (tplId === 'return_scroll') { closePanel(); startReturnScrollChannel(); return; }
    const p = world.player;
    const prev = world.potCd;
    if (tplId.startsWith('pot_hp') || tplId.startsWith('pot_mp')) {
        if (!consumeInvItem(tplId, 1)) return;
        const v = ITEM_TEMPLATES[tplId].val;
        if (tplId.startsWith('pot_hp')) { p.hp = Math.min(p.maxHp, p.hp + v); addWorldText(p.x, p.y - 24, `+${v} HP`, '#f87171'); }
        else { p.mp = Math.min(p.maxMp, p.mp + v); addWorldText(p.x, p.y - 24, `+${v} MP`, '#38bdf8'); }
    } else if (tplId.startsWith('pill_')) { world.potCd = 0; useCombatConsumable(tplId); world.potCd = prev; }
    else if (tplId === 'pet_heal') { world.potCd = 0; useCombatConsumable('pet_hp'); world.potCd = prev; }
    else if (tplId === 'pet_food') { world.potCd = 0; useCombatConsumable('pet_food'); world.potCd = prev; }
    refreshAllUI();
}
function panelEquip(uid) { equipItemFromInv(uid); }
function panelUnequip(slot) { unequipSlot(slot); panelBack(); refreshAllUI(); }
function sellStack(src, uid) {
    const arr = src === 'inv' ? gameState.inventory : gameState.storage;
    const it = arr.find(x => x.uid === uid); if (!it) return;
    const n = it.qty || 1, gain = getItemSellPrice(it) * n;
    arr.splice(arr.findIndex(x => x.uid === uid), 1);
    gameState.resources.gold += gain;
    saveGame(); panelBack(); refreshAllUI();
    showToast(`Vendido x${n} por +${gain} 🪙`, 'info');
}
function moveStack(fromKey, toKey, uid) {
    const fromArr = fromKey === 'inv' ? gameState.inventory : gameState.storage;
    const it = fromArr.find(x => x.uid === uid); if (!it) return;
    let n = it.qty || 1, moved = 0;
    while (n-- > 0 && fromArr.includes(it)) { const before = fromArr.length + (it.qty || 1); moveItemBetweenContainers(fromKey, toKey, uid); if (!fromArr.includes(it) || (it.qty || 1) < before) moved++; else break; }
}
function repairSlot(slot) {
    const h = getActiveHero(), eq = h && h.equipment[slot]; if (!eq) return;
    const cost = getRepairCost(eq);
    if (!cost) return;
    if (gameState.resources.gold < cost) { showToast(`Necesitas ${cost} 🪙.`, 'error'); return; }
    gameState.resources.gold -= cost; eq.dur = eq.maxDur;
    saveGame(); refreshAllUI(); showToast(`Reparado por -${cost} 🪙`, 'success');
}

// ---------- detalle de ítem (compara contra lo equipado) ----------
function itemDetailPanel(P, h) {
    const sub = P.sub;
    const npcCtx = ['armero', 'baul'].includes(P.id) ? P.id : null;
    let it, src = 'inv', equippedSlot = null;
    if (sub.type === 'equipped') { it = h.equipment[sub.slot]; equippedSlot = sub.slot; }
    else { src = sub.src || 'inv'; it = (src === 'inv' ? gameState.inventory : gameState.storage).find(x => x.uid === sub.uid); }
    if (!it) { P.sub = null; return PANELS[P.id](P, h); }
    const tpl = ITEM_TEMPLATES[it.templateId];
    const cur = (tpl.slotType && !equippedSlot) ? (h.equipment[tpl.slotType] || null) : null;
    let body = '', actions = '';
    if (tpl.slotType && !equippedSlot) {
        const base = computeHeroStats(h, combatMods()), ns = previewEquipStats(h, it);
        const rows = [['❤️ HP', 'maxHp'], ['💧 MP', 'maxMp'], ['⚔️ Ataque F.', 'physAtk'], ['🔮 Ataque M.', 'magAtk'], ['🛡️ Def. F.', 'physDef'], ['✨ Def. M.', 'magDef'], ['🎯 Crítico', 'bonusCrit'], ['🧱 Bloqueo', 'bonusBlock']];
        let delta;
        if (!ns) delta = '<p class="text-[11px] text-red-300">No puedes equiparlo ahora (Escudo con arma de 2 manos).</p>';
        else {
            const lines = rows.map(([lab, k]) => {
                const x = Math.round((base[k] || 0) * 10) / 10, y = Math.round((ns[k] || 0) * 10) / 10, d = Math.round((y - x) * 10) / 10;
                return d ? `<div class="flex justify-between"><span>${lab}</span><span>${x} → <b>${y}</b> <span class="${d > 0 ? 'text-emerald-400' : 'text-red-400'} font-bold">(${d > 0 ? '+' : ''}${d})</span></span></div>` : '';
            }).join('');
            delta = UI.box(`<div class="text-[11px] space-y-0.5"><div class="font-bold text-amber-300 mb-1">Cambio total en tus stats</div>${lines || '<span class="text-stone-400">Sin cambios en tus stats.</span>'}</div>`);
        }
        body = `<div class="grid grid-cols-2 gap-2">
            ${UI.box(`<span class="text-[9px] uppercase font-extrabold text-amber-400 block mb-1">Seleccionado</span>${renderItemStatSummary(it, cur)}`, 'border-amber-500/40')}
            ${UI.box(`<span class="text-[9px] uppercase font-extrabold text-stone-400 block mb-1">Equipado</span>${renderItemStatSummary(cur, null)}`)}
        </div>${delta}`;
        const ok = src === 'inv' && h.level >= tpl.reqLvl && ns;
        if (src === 'inv') actions += UI.btn(h.level >= tpl.reqLvl ? 'Equipar' : 'Requiere Nv.' + tpl.reqLvl, `panelEquip('${it.uid}')`, 'bg-emerald-600 text-stone-950', !ok);
    } else {
        body = UI.box(`${renderItemStatSummary(it, null)}${tpl.desc ? `<div class="text-[11px] text-stone-400 pt-1">${tpl.desc}</div>` : ''}${it.qty > 1 ? `<div class="text-[11px] text-amber-300 font-bold">Cantidad: ${it.qty}</div>` : ''}`);
        if (equippedSlot) actions += UI.btn('Quitar', `panelUnequip('${equippedSlot}')`, 'bg-amber-700 text-white');
        else if (tpl.cat === 'consumable' || tpl.cat === 'pet_item') actions += UI.btn('Usar', `useItem('${it.templateId}')`, 'bg-emerald-600 text-stone-950', !world);
        else if (tpl.cat === 'pet' && src === 'inv') actions += UI.btn('🐾 Activar mascota', `activatePetFromInv('${it.uid}')`, 'bg-emerald-600 text-stone-950');
    }
    if (npcCtx === 'armero' && !equippedSlot && src === 'inv') {
        actions += UI.btn(`🪙 Vender 1 (+${getItemSellPrice(it)})`, `sellOneItem('inv','${it.uid}')`, 'bg-amber-600 text-stone-950');
        if ((it.qty || 1) > 1) actions += UI.btn(`Vender todo (+${getItemSellPrice(it) * it.qty})`, `sellStack('inv','${it.uid}')`, 'bg-amber-700 text-white');
    }
    if (npcCtx === 'baul' && !equippedSlot) {
        const to = src === 'inv' ? 'storage' : 'inv';
        actions += UI.btn(src === 'inv' ? '📦 Guardar 1' : '🎒 Sacar 1', `moveItemBetweenContainers('${src}','${to}','${it.uid}')`, 'bg-sky-700 text-white');
        if ((it.qty || 1) > 1) actions += UI.btn(src === 'inv' ? 'Guardar todo' : 'Sacar todo', `moveStack('${src}','${to}','${it.uid}')`, 'bg-sky-800 text-white');
    }
    return {
        title: `${tpl.icon} ${tpl.name}${it.plus ? ' +' + it.plus : ''}`,
        html: `<div class="space-y-2.5 text-xs">${body}<div class="flex flex-wrap gap-2">${actions}${UI.btn('← Volver', 'panelSub(null)')}</div></div>`
    };
}

// ================= INVENTARIO + EQUIPO (vertical, estilo Silkroad) =================
function openInventoryModal(filter) { openPanel('inventory', { filter: filter || 'all' }); }
PANELS.inventory = (P, h) => {
    if (P.sub) return itemDetailPanel(P, h);
    const f = P.filter || 'all';
    const tabs = [['all', 'Todo'], ['gear', 'Equipo'], ['use', 'Usar'], ['mat', 'Mats']];
    const cur = gearScore(computeHeroStats(h, combatMods()));
    let items = gameState.inventory.filter(it => {
        const t = ITEM_TEMPLATES[it.templateId]; if (!t) return false;
        if (f === 'use') return t.cat === 'consumable' || t.cat === 'pet_item' || t.cat === 'pet';
        if (f === 'gear') return !!t.slotType;
        if (f === 'mat') return t.cat === 'material';
        return true;
    });
    if (f === 'gear') {
        const score = it => { const t = ITEM_TEMPLATES[it.templateId]; if (h.level < t.reqLvl) return -1e9; const ns = previewEquipStats(h, it); return ns ? gearScore(ns) : -1e9; };
        items = items.map(it => [it, score(it)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
    }
    const equipGrid = SLOT_ORDER.map(s => {
        const eq = h.equipment[s.k];
        if (!eq) return `<div class="aspect-square rounded-lg border border-dashed border-stone-700 flex flex-col items-center justify-center text-stone-600"><span class="text-lg opacity-40">${s.e}</span><span class="text-[8px]">${s.l}</span></div>`;
        const t = ITEM_TEMPLATES[eq.templateId], dp = t.hasDurability ? (eq.maxDur ? eq.dur / eq.maxDur * 100 : eq.dur) : 100;
        return itemCell(eq, `panelSub({type:'equipped',slot:'${s.k}'})`, dp <= 25 ? '<span class="absolute bottom-0 left-0.5 text-[9px]">🔧</span>' : '');
    }).join('');
    return {
        title: `🎒 ${h.name}`,
        html: `<div class="space-y-2.5 text-xs">
            <div class="flex justify-between text-[11px] font-bold"><span class="text-amber-300">🪙 ${gameState.resources.gold}</span><span class="text-stone-400">🎒 ${gameState.inventory.length}/${MAX_INVENTORY_SLOTS}</span></div>
            <div><div class="text-[10px] font-extrabold uppercase text-amber-400 mb-1">Equipo</div><div class="grid grid-cols-4 gap-1.5">${equipGrid}</div></div>
            <div><div class="text-[10px] font-extrabold uppercase text-amber-400 mb-1">Bolsa</div>${UI.tabs(tabs, f, 'invTab')}
                <div class="grid grid-cols-6 gap-1.5 mt-1.5">${items.map(it => itemCell(it, `panelSub({type:'item',src:'inv',uid:'${it.uid}'})`, compareArrow(h, it, cur))).join('') || '<p class="col-span-6 text-center text-stone-500 py-4">Nada aquí.</p>'}</div>
                <p class="text-[9px] text-stone-500 mt-1.5">Toca un objeto para ver su detalle y compararlo. ▲ mejora • ▼ empeora</p></div>
        </div>`
    };
};
function invTab(id) { panelSet('filter', id); }

// ================= PERFIL / ESTADÍSTICAS =================
function openCharacterModal() { openPanel('character'); }
function addHeroStatN(k, n) { const h = getActiveHero(); for (let i = 0; i < n && h.statPoints > 0; i++) { h.stats[k] += 1; h.statPoints -= 1; } saveGame(); refreshAllUI(); }
PANELS.character = (P, h) => {
    const s = (world && world.active) ? world.stats : computeHeroStats(h);
    const race = HERO_RACES.find(r => r.id === h.raceId) || HERO_RACES[0];
    const job = BASE_JOBS.find(j => j.id === h.jobBonus.jobId), aff = AFFINITIES.find(a => a.id === h.affinityBonus.affId);
    const need = getExpForLevel(h.level), gap = getGapMetrics(h);
    const titles = LEGEND_TEMPLATES.filter(lg => (gameState.titlesUnlocked || []).includes(lg.id)).map(lg => lg.title);
    const attr = (k, label, desc) => `<div class="flex justify-between items-center bg-stone-950 p-2.5 rounded-xl border border-stone-800">
        <span><b>${label}: ${h.stats[k]}</b> <span class="text-stone-500">${desc}</span></span>
        <span class="flex gap-1">${[1, 5, 10].map(n => UI.btn('+' + n, `addHeroStatN('${k}',${n})`, 'bg-amber-600 text-stone-950', h.statPoints <= 0)).join('')}</span></div>`;
    const cell = (lab, v) => `<div class="flex justify-between"><span class="text-stone-400">${lab}</span><b>${v}</b></div>`;
    return {
        title: `📊 ${h.name}`,
        html: `<div class="space-y-2.5 text-xs">
            <div class="flex gap-3 items-center">${renderPortraitSVG(h.raceId, 62)}
                <div class="min-w-0"><div class="font-extrabold text-sm text-amber-200">${h.name} <span class="text-amber-400">${'★'.repeat(h.stars)}</span></div>
                <div class="text-[11px] text-stone-400">${race.name} • Nv.<b class="text-stone-100">${h.level}</b>/80</div>
                <div class="flex flex-wrap gap-1 mt-1"><span class="px-1.5 py-0.5 rounded bg-stone-800 text-[10px]">${job.icon} ${job.name} +${h.jobBonus.pct}%</span><span class="px-1.5 py-0.5 rounded bg-stone-800 text-[10px]">✨ ${aff.name} +${h.affinityBonus.pct}%</span></div></div></div>
            <div><div class="flex justify-between text-[10px] text-stone-400"><span>EXP</span><span>${h.exp}/${need}</span></div><div class="h-2 bg-stone-900 rounded-full overflow-hidden"><div class="h-full bg-sky-500" style="width:${Math.min(100, h.exp / need * 100)}%"></div></div></div>
            ${UI.box(`<div class="flex justify-between items-center"><span class="text-[11px]">Estrellas <b>${h.stars}/5★</b> <span class="text-stone-500">(1 🌟 Esencia, tienes ${gameState.resources.essences})</span></span>${h.stars < 5 ? UI.btn('⭐ Subir', 'ascendHeroStar()', 'bg-purple-700 text-white') : '<span class="text-amber-300 font-bold">Máx</span>'}</div>`)}
            <div class="flex justify-between"><span class="font-extrabold uppercase text-[10px] text-amber-400">Atributos</span><span class="text-[11px]">Puntos: <b class="text-amber-300">${h.statPoints}</b></span></div>
            ${attr('str', 'STR', 'Físico / HP')}${attr('int', 'INT', 'Mágico / MP')}
            ${UI.box(`<div class="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[11px]">${cell('❤️ HP', s.maxHp)}${cell('💧 MP', s.maxMp)}${cell('⚔️ Ataque F.', s.physAtk)}${cell('🔮 Ataque M.', s.magAtk)}${cell('🛡️ Def. F.', s.physDef)}${cell('✨ Def. M.', s.magDef)}${cell('🎯 Crítico', (s.bonusCrit || 0).toFixed(1) + '%')}${cell('🧱 Bloqueo', (s.bonusBlock || 0).toFixed(1) + '%')}${cell('🎯 Precisión', s.accuracyPct + '%')}${cell('👟 Velocidad', Math.round(s.moveSpeed))}</div>`)}
            ${UI.box(`<div class="text-[10px] text-stone-400">Maestría más alta: <b class="text-stone-200">${gap.maxMastery ?? '-'}</b> • Gap con tu nivel: <b class="${gap.gap > 0 ? 'text-orange-300' : 'text-emerald-300'}">${gap.gap}</b> (EXP ×${(gap.expMult).toFixed(2)} • SP ×${(gap.spMult).toFixed(2)})</div>`)}
            ${titles.length ? UI.box(`<div class="text-[10px] text-stone-400">Títulos: <b class="text-amber-300">${titles.join(' • ')}</b></div>`) : ''}
        </div>`
    };
};
function openCombatStatsModal() { openCharacterModal(); }

// ================= MAESTRÍAS Y SKILLS =================
function openMasteryModal(branchId) { openPanel('masteries', { branch: branchId || uiState.combatBranch }); }
function combatToggleBar(skId) {
    const h = getActiveHero(), info = findSkillInfo(skId);
    if (!info || info.skill.bar === 'pas') return;
    const arr = info.skill.bar === 'atk' ? h.atkSlots : h.bufSlots;
    const at = arr.indexOf(skId);
    if (at >= 0) arr[at] = null;
    else { const free = arr.findIndex(x => !x); if (free < 0) { showToast('Barra llena: quita otra skill primero.', 'error'); return; } arr[free] = skId; }
    saveGame(); refreshAllUI();
}
function masteryLevel(bId, n) { for (let i = 0; i < n; i++) { const h = getActiveHero(), b = h.masteries[bId] || 0; levelUpBranch(bId); if ((getActiveHero().masteries[bId] || 0) === b) break; } }
function masteryLearn(bId, skId) { learnOrUpSkill(bId, skId); }
PANELS.masteries = (P, h) => {
    if (P.sub && P.sub.type === 'slot') {
        const { barKey, idx } = P.sub, reqBar = barKey === 'atkSlots' ? 'atk' : 'buf', list = [];
        Object.values(MASTERY_BRANCHES).forEach(b => b.skills.forEach(sk => { if (sk.bar === reqBar && (h.skills[sk.id] || 0) > 0) list.push({ b, sk, rank: h.skills[sk.id] }); }));
        return {
            title: `Asignar ${reqBar === 'atk' ? 'Ataque' : 'Imbue/Bufo'} #${idx + 1}`,
            html: `<div class="space-y-1.5 text-xs">${h[barKey][idx] ? UI.btn('Vaciar slot', `setBarSlot('${barKey}',${idx},null)`) : ''}
                ${list.map(it => `<button type="button" onclick="setBarSlot('${barKey}',${idx},'${it.sk.id}')" class="w-full flex justify-between items-center bg-stone-950 border border-stone-800 rounded-lg px-2.5 py-2"><span>${it.b.icon} <b>${it.sk.name}</b> <span class="text-stone-500">Rango ${it.rank}</span></span><span class="text-sky-300 font-bold">Equipar</span></button>`).join('') || '<p class="text-stone-500">Aprende habilidades de este tipo abajo.</p>'}
                ${UI.btn('← Volver', 'panelSub(null)')}</div>`
        };
    }
    const branches = Object.values(MASTERY_BRANCHES);
    const sel = MASTERY_BRANCHES[P.branch] || branches[0];
    const cur = h.masteries[sel.id] || 0;
    const cost = Math.max(2, Math.floor(2 + cur * 1.25));
    const canLvl = cur < h.level && cur < MAX_LEVEL_CAP && getTotalMasteryUsed(h) < TOTAL_MASTERY_CAP && h.sp >= cost;
    const TYPE_BADGE = { active: 'Activa', buff: 'Bufo', imbue: 'Imbue', passive: 'Pasiva' };
    const wpnNote = sel.reqWeapon ? ` • requiere ${{ sword: 'Espada', spear: 'Lanza', bow: 'Arco' }[sel.reqWeapon]}` : '';
    const gap = getGapMetrics(h);
    return {
        title: `📖 Maestrías • SP ${h.sp}`,
        html: `<div class="space-y-2.5 text-xs">
            ${UI.box(`<div class="text-[10px] font-extrabold uppercase text-amber-400 mb-1">Barras de combate</div>
                <div class="text-[10px] text-stone-500 mb-0.5">Ataques</div><div class="grid grid-cols-6 gap-1">${[0, 1, 2, 3, 4, 5].map(i => renderConfigSlotBtn('atkSlots', i, h)).join('')}</div>
                <div class="text-[10px] text-stone-500 mt-1.5 mb-0.5">Imbue y bufos</div><div class="grid grid-cols-6 gap-1">${[0, 1, 2, 3, 4, 5].map(i => renderConfigSlotBtn('bufSlots', i, h)).join('')}</div>`)}
            <div class="text-[10px] text-stone-400">Total ${getTotalMasteryUsed(h)}/${TOTAL_MASTERY_CAP} • Gap <b class="${gap.gap > 0 ? 'text-orange-300' : 'text-emerald-300'}">${gap.gap}</b> (EXP ×${gap.expMult.toFixed(2)} • SP ×${gap.spMult.toFixed(2)})</div>
            <div class="flex flex-wrap gap-1">${branches.map(b => `<button type="button" onclick="panelSet('branch','${b.id}')" class="px-2 py-1 rounded-lg text-[10px] font-bold ${b.id === sel.id ? 'bg-amber-600 text-stone-950' : 'bg-stone-900 border border-stone-700 text-stone-300'}">${b.icon} ${b.name} ${h.masteries[b.id] || 0}</button>`).join('')}</div>
            <div class="flex justify-between items-center bg-stone-950 p-2.5 rounded-xl border border-stone-800">
                <span>${sel.icon} <b>${sel.name}</b> Nv.${cur} <span class="text-stone-500">(sig. ${cost} SP${wpnNote})</span></span>
                <span class="flex gap-1">${[1, 5].map(n => UI.btn('+' + n, `masteryLevel('${sel.id}',${n})`, 'bg-emerald-600 text-stone-950', !canLvl)).join('')}</span></div>
            <div class="space-y-1.5">${sel.skills.map(sk => {
                const rank = h.skills[sk.id] || 0, pr = getSkillProgression(sk, rank);
                const ok = rank < pr.maxRank && cur >= pr.reqMasteryLvl && h.sp >= pr.spCost;
                const arr = sk.bar === 'atk' ? h.atkSlots : h.bufSlots, onBar = sk.bar !== 'pas' && arr.includes(sk.id);
                const barBtn = (rank > 0 && sk.bar !== 'pas') ? `<button type="button" onclick="combatToggleBar('${sk.id}')" class="px-2 py-1 rounded text-[10px] font-bold ${onBar ? 'bg-amber-700 text-white' : 'bg-stone-800 text-stone-300 border border-stone-600'}">${onBar ? '✓ Barra' : '+ Barra'}</button>` : '';
                return `<div class="bg-stone-950 border ${rank > 0 ? 'border-stone-700' : 'border-stone-800'} rounded-lg px-2 py-1.5 space-y-0.5">
                    <div class="flex items-center justify-between gap-2">
                        <span class="truncate"><b>${sk.name}</b> <span class="text-stone-500">${rank}/${pr.maxRank}</span> <span class="text-[9px] px-1 rounded bg-stone-800 text-stone-400">${TYPE_BADGE[sk.type] || sk.type}</span>${rank < pr.maxRank && cur < pr.reqMasteryLvl ? ` <span class="text-[10px] text-red-300">req. mae. ${pr.reqMasteryLvl}</span>` : ''}</span>
                        <span class="flex gap-1 shrink-0">${barBtn}${UI.btn(rank >= pr.maxRank ? 'MAX' : pr.spCost + ' SP', `masteryLearn('${sel.id}','${sk.id}')`, 'bg-sky-600 text-white', !ok)}</span></div>
                    <p class="text-[10px] text-stone-400">${sk.desc}</p>
                    <p class="text-[10px] text-amber-300/80">${rank === 0 ? 'Rango 1: ' : ''}${skillStatLine(sk, Math.max(1, rank))}</p></div>`;
            }).join('')}</div>
        </div>`
    };
};

// ================= MENÚ =================
function openGameMenu() { openPanel('menu'); }
PANELS.menu = (P, h) => ({
    title: '☰ Menú', size: 'sheet',
    html: `<div class="space-y-2 text-xs">
        <p class="text-[11px] text-stone-400">${h.name} • Nv.${h.level} • posición guardada automáticamente.</p>
        ${UI.btn('🗺️ Mapa del mundo', 'openWorldBigMapModal()', 'bg-stone-800 text-stone-100 border border-stone-700').replace('class="', 'class="w-full ')}
        ${UI.btn('⇄ Cambiar de héroe', 'closePanel(); returnToCharSelect()', 'bg-amber-700 text-white').replace('class="', 'class="w-full ')}
    </div>`
});

// Contratos activos (solo lectura en el campo; se aceptan/reclaman con el Capitán de Cazadores)
function openCombatContractsModal() {
    const cs = gameState.contracts || {}, ids = Object.keys(cs);
    const zi = world ? getZoneInfoAt(world.player.x, world.player.y) : null;
    const card = (c, st) => {
        const z = WORLD_ZONES.find(x => x.id === c.zoneId);
        const k = st ? Math.min(st.kills, c.target) : 0, done = st && k >= c.target, here = zi && !zi.safe && zi.id === c.zoneId;
        return `<div class="bg-stone-950 border ${done ? 'border-emerald-500/50' : 'border-stone-800'} rounded-xl p-2.5 space-y-1">
            <div class="flex justify-between gap-2"><b class="text-stone-100">${c.title}</b><b class="${done ? 'text-emerald-300' : 'text-amber-300'}">${st ? (done ? '✔ Completado' : k + '/' + c.target) : '—'}</b></div>
            <div class="text-[10px] text-stone-400">${z.name} • Nv.${z.minLvl}–${z.maxLvl} • Cazar ${c.target}</div>
            ${st ? `<div class="h-1.5 bg-stone-900 rounded-full overflow-hidden"><div class="h-full ${done ? 'bg-emerald-400' : 'bg-amber-500'}" style="width:${k / c.target * 100}%"></div></div>` : ''}
            <div class="text-[10px] text-amber-300">+${c.rewardGold} 🪙 • +${c.rewardExp} EXP • +${c.rewardMats} materiales</div>
            ${st && !done ? `<div class="text-[10px] ${here ? 'text-emerald-300' : 'text-orange-300'}">${here ? '✔ Estás en su zona: tus muertes cuentan.' : 'Cuenta en ' + z.name + ' (mobs no muy por debajo de tu nivel).'}</div>` : ''}
            ${done ? '<div class="text-[10px] text-emerald-300 font-bold">Reclámalo con el Capitán de Cazadores (ciudad).</div>' : ''}</div>`;
    };
    const active = ids.map(id => HUNTING_CONTRACTS.find(x => x.id === id)).filter(Boolean).map(c => card(c, cs[c.id])).join('');
    openAppModal('📜 Contratos', `<div class="space-y-2 text-xs"><p class="text-[10px] text-stone-500">Se aceptan y reclaman con el Capitán de Cazadores en la ciudad. Aquí ves el progreso.</p>${active || '<p class="text-stone-400 text-center py-3">No tienes contratos activos.</p>'}</div>`, 'sheet');
}
