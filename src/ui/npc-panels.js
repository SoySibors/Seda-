/* src/ui/npc-panels.js — Modales de cada NPC de la ciudad (tocar al NPC abre su panel).
   Armero: comprar equipo, vender, reparar • Boticaria: consumibles • Refinador: taller, alquimia, engarce
   Establo • Baúl • Capitán de Cazadores (contratos + Legends) • Gremio (oficios + ruta mercante) • Portales */

const SHOP_CATS = [
    { id: 'weapon', label: '⚔️ Armas',      eq: true,  f: it => it.slotType === 'weapon' },
    { id: 'shield', label: '🛡️ Escudos',    eq: true,  f: it => it.slotType === 'shield' },
    { id: 'armor',  label: '🥋 Armadura',   eq: true,  f: it => !!it.armorClass },
    { id: 'acc',    label: '📿 Accesorios', eq: true,  f: it => String(it.id).startsWith('acc_') },
    { id: 'potion', label: '🧪 Pociones',   eq: false, f: it => it.cat === 'consumable' },
    { id: 'misc',   label: '📜 Otros',      eq: false, f: it => it.cat === 'special' }
];
function shopCat(id) { panelSet('cat', id); }
function shopDeg(d) { panelSet('deg', d); }
function npcTab(id) { panelSet('tab', id); }
function npcHead(P) { const n = NPC_DEFS.find(x => x.id === P.npcId) || {}; return UI.head(n.icon || '🏯', n.name || 'NPC', n.role || ''); }
function chipsFor(items, active, fn) {
    return `<div class="flex flex-wrap gap-1">${items.map(([id, l]) => `<button type="button" onclick="${fn}(${typeof id === 'number' ? id : `'${id}'`})" class="px-2.5 py-1 rounded-lg text-[10px] font-bold ${id === active ? 'bg-amber-600 text-stone-950' : 'bg-stone-900 border border-stone-700 text-stone-300'}">${l}</button>`).join('')}</div>`;
}
function shopSection(P, h, catIds) {
    const cats = SHOP_CATS.filter(c => catIds.includes(c.id));
    const cat = cats.find(c => c.id === P.cat) || cats[0];
    const deg = P.deg === undefined ? Math.min(7, degOfLvl(h.level)) : P.deg;
    const base = Object.values(ITEM_TEMPLATES).filter(it => !it.noShop && !it.stable && (it.cat === 'consumable' || it.cat === 'special' || (it.degree && it.degree <= 7)));
    const items = base.filter(cat.f).filter(it => !cat.eq || deg === 0 || it.degree === deg);
    return `<div class="space-y-2">
        ${cats.length > 1 ? chipsFor(cats.map(c => [c.id, c.label]), cat.id, 'shopCat') : ''}
        ${cat.eq ? chipsFor([0, 1, 2, 3, 4, 5, 6, 7].map(d => [d, d === 0 ? 'Todos' : 'D' + d]), deg, 'shopDeg') : ''}
        <div class="space-y-1.5">${items.map(it => `<div class="flex items-center justify-between gap-2 bg-stone-950 border border-stone-800 rounded-xl px-2.5 py-2">
            <div class="min-w-0"><div class="text-[11px] font-bold text-stone-100 truncate">${it.icon} ${it.name}</div><div class="text-[10px] text-stone-400 truncate">${it.reqLvl ? `Nv.${it.reqLvl} • Stats 0%` : (it.desc || '')}</div></div>
            ${UI.btn('🪙 ' + it.buyPrice, `openBuyModal('${it.id}')`, 'bg-amber-700 text-white')}</div>`).join('') || '<p class="text-center text-stone-500 py-3">Nada en esta categoría.</p>'}</div></div>`;
}

// ---------- Herrero Armero ----------
PANELS.armero = (P, h) => {
    if (P.sub) return itemDetailPanel(P, h);
    const tab = P.tab || 'buy';
    let body;
    if (tab === 'buy') body = shopSection(P, h, ['weapon', 'shield', 'armor', 'acc']);
    else if (tab === 'sell') {
        body = `<div class="space-y-2"><div class="flex justify-between items-center"><span class="text-[10px] text-stone-400">Toca un objeto para venderlo. 🎒 ${gameState.inventory.length}/${MAX_INVENTORY_SLOTS}</span>${UI.btn('🪙 Vender equipo normal', 'openSellAllNormalModal()', 'bg-amber-700 text-white')}</div>
            <div class="grid grid-cols-6 gap-1.5">${gameState.inventory.map(it => itemCell(it, `panelSub({type:'item',src:'inv',uid:'${it.uid}'})`)).join('') || '<p class="col-span-6 text-center text-stone-500 py-4">Bolsa vacía.</p>'}</div></div>`;
    } else {
        let total = 0;
        const rows = SLOT_ORDER.filter(s => h.equipment[s.k]).map(s => {
            const eq = h.equipment[s.k], t = ITEM_TEMPLATES[eq.templateId], cost = getRepairCost(eq); total += cost;
            const dp = t.hasDurability ? Math.ceil(eq.maxDur ? eq.dur / eq.maxDur * 100 : eq.dur) : 100;
            return `<div class="flex items-center justify-between gap-2 bg-stone-950 border border-stone-800 rounded-xl px-2.5 py-2">
                <div class="min-w-0 flex-1"><div class="text-[11px] font-bold truncate">${t.icon} ${t.name}</div>
                <div class="h-1.5 bg-stone-900 rounded-full overflow-hidden mt-1"><div class="h-full ${dp <= 25 ? 'bg-red-500' : 'bg-emerald-500'}" style="width:${dp}%"></div></div></div>
                <span class="text-[10px] text-stone-400 w-9 text-right">${dp}%</span>${UI.btn(cost ? '🔨 ' + cost : 'OK', `repairSlot('${s.k}')`, 'bg-amber-700 text-white', !cost)}</div>`;
        }).join('');
        body = `<div class="space-y-1.5">${rows || '<p class="text-stone-500 text-center py-3">Sin equipo puesto.</p>'}${UI.btn(`🔨 Reparar todo (${total} 🪙)`, 'repairAllEquipped()', 'bg-amber-600 text-stone-950', total === 0).replace('class="', 'class="w-full ')}</div>`;
    }
    return { title: '⚔️ Herrero Armero', html: `<div class="space-y-2.5 text-xs">${npcHead(P)}${UI.tabs([['buy', 'Comprar'], ['sell', 'Vender'], ['repair', 'Reparar']], tab, 'npcTab')}<div class="text-[11px] font-bold text-amber-300">🪙 ${gameState.resources.gold}</div>${body}</div>` };
};

// ---------- Boticaria ----------
PANELS.boticario = (P, h) => ({
    title: '🧪 Boticaria',
    html: `<div class="space-y-2.5 text-xs">${npcHead(P)}<div class="text-[11px] font-bold text-amber-300">🪙 ${gameState.resources.gold}</div>${shopSection({ ...P, cat: P.cat || 'potion' }, h, ['potion', 'misc'])}</div>`
});

// ---------- Maestro Refinador ----------
function slotChips(h, current, uiKey) {
    return `<div class="flex flex-wrap gap-1">${Object.keys(h.equipment).filter(k => h.equipment[k]).map(k => {
        const t = ITEM_TEMPLATES[h.equipment[k].templateId];
        return `<button type="button" title="${t.name}" onclick="uiState.${uiKey}='${k}'; refreshAllUI()" class="px-2 py-1 rounded-lg text-sm ${current === k ? 'bg-amber-600' : 'bg-stone-900 border border-stone-700'}">${t.icon}</button>`;
    }).join('')}</div>`;
}
PANELS.refineria = (P, h) => {
    const tab = P.tab || 'taller';
    let body = '';
    if (tab === 'taller') {
        const k = uiState.workshopSlot, eq = h.equipment[k];
        body = slotChips(h, k, 'workshopSlot') + (eq ? (() => {
            const t = ITEM_TEMPLATES[eq.templateId], mt = matTypeOfTpl(t);
            return UI.box(`<div class="font-bold text-stone-100 mb-1">${t.icon} ${t.name}</div>
                <div class="text-[11px]">Calidad: <b>${eq.qual.stat1}%</b> / <b>${eq.qual.stat2}%</b> / <b>${eq.qual.stat3}%</b></div>
                <div class="flex gap-1 my-1.5">${['stat1', 'stat2', 'stat3'].map(s => UI.btn(eq.lockedStat === s ? '🔒 Sellada' : 'Sellar ' + s, `workshopLockStat('${s}')`, 'bg-stone-800 text-stone-200 border border-stone-700', !!eq.lockedStat)).join('')}</div>
                ${UI.btn(`Rerrollear % (${t.degree} ⛏️ ${mt.label} [tienes ${getInvCount('mineral_' + mt.id)}] + ${t.degree * 65} 🪙)`, 'workshopRerollStats()', 'bg-amber-600 text-stone-950').replace('class="', 'class="w-full ')}`);
        })() : '<p class="text-stone-500 text-center py-3">Elige una pieza equipada.</p>');
    } else if (tab === 'alquimia') {
        const k = uiState.alchemySlot, eq = h.equipment[k];
        body = slotChips(h, k, 'alchemySlot') + (eq ? (() => {
            const t = ITEM_TEMPLATES[eq.templateId], mt = matTypeOfTpl(t), bs = uiState.blueStat || 'str';
            return UI.box(`<div class="font-bold text-stone-100 mb-1">${t.icon} ${t.name} <span class="text-purple-300">+${eq.plus}</span></div>
                <div class="text-[11px]">Siguiente: <b>+${eq.plus + 1}</b> • Éxito <b>${Math.round(getAlchemyPlusChance(eq.plus) * 100)}%</b> <span class="text-stone-500">(si falla vuelve a +0)</span></div>
                <div class="my-1.5">${UI.btn(`Subir + (${t.degree} 🧪 ${mt.label} [${getInvCount('elixir_' + mt.id)}] + ${t.degree * 90} 🪙)`, 'alchemyUpgradePlus()', 'bg-purple-700 text-white').replace('class="', 'class="w-full ')}</div>
                <div class="text-[10px] text-stone-400 mb-1">Piedra Blue a grabar:</div>
                ${chipsFor(BLUE_TYPES.map(b => [b.id, `${b.label} (${getInvCount('blue_' + b.id)})`]), bs, 'setBlueStat')}
                <div class="mt-1.5">${UI.btn(`Grabar ${bs.toUpperCase()} (${Math.ceil(t.degree / 2)} 💠 + ${t.degree * 75} 🪙)`, 'alchemyRollBlues()', 'bg-sky-700 text-white').replace('class="', 'class="w-full ')}</div>`);
        })() : '<p class="text-stone-500 text-center py-3">Elige una pieza equipada.</p>');
    } else {
        const k = uiState.socketSlot || 'weapon', eq = h.equipment[k];
        body = slotChips(h, k, 'socketSlot') + UI.box(`<div class="text-[11px] text-stone-300 mb-1.5">💎 Engarce D8 (Nv. 71+): usa 1 🔮 Talismán del tipo de la pieza (Grado 8).</div>
            ${eq ? `<div class="font-bold mb-1">${ITEM_TEMPLATES[eq.templateId].icon} ${ITEM_TEMPLATES[eq.templateId].name}${eq.socket ? ` <span class="text-sky-300">• Socket ${eq.socket.tier}: +${eq.socket.val}% ${SOCKET_LABELS[eq.socket.stat] || eq.socket.stat}</span>` : ''}</div>` : ''}
            ${UI.btn(h.level >= 71 ? '💎 Engarzar Talismán D8' : '💎 Se desbloquea al Nv. 71', 'socketD8Item()', 'bg-sky-700 text-white', h.level < 71).replace('class="', 'class="w-full ')}`);
    }
    return { title: '⚒️ Maestro Refinador', html: `<div class="space-y-2.5 text-xs">${npcHead(P)}${UI.tabs([['taller', '🔨 Taller'], ['alquimia', '⚗️ Alquimia'], ['engarce', '💎 Engarce']], tab, 'npcTab')}<div class="text-[11px] font-bold text-amber-300">🪙 ${gameState.resources.gold}</div>${body}</div>` };
};
function setBlueStat(id) { uiState.blueStat = id; refreshAllUI(); }

// ---------- Maestro del Establo ----------
PANELS.establo = (P, h) => {
    const pet = (key, icon, label) => {
        const p = h.pets[key];
        const st = p ? (key === 'grab' ? 'Activo' : p.dead ? '💀 Muerto' : (key === 'attack' ? `HP ${Math.ceil(p.hp)} | EN ${Math.ceil(p.energy)}%` : `HP ${Math.ceil(p.hp)}/${p.maxHp}`)) : 'No equipado';
        return `<div class="flex justify-between items-center"><span>${icon} ${label}: <b>${st}</b></span>${p && p.dead ? UI.btn('Revivir', `reviveHeroPet('${key}')`, 'bg-emerald-600 text-stone-950') : ''}</div>`;
    };
    const items = Object.values(ITEM_TEMPLATES).filter(it => it.stable);
    return {
        title: '🐾 Maestro del Establo',
        html: `<div class="space-y-2.5 text-xs">${npcHead(P)}
            ${UI.box(`<div class="text-[10px] uppercase font-extrabold text-amber-400 mb-1">Mascotas de ${h.name}</div><div class="space-y-1">${pet('grab', '🐒', 'Recolector')}${pet('transport', '🐪', 'Transporte')}${pet('attack', '🐅', 'Ataque')}</div>`)}
            <div class="text-[10px] text-stone-500">Las mascotas se obtienen aquí (precio de prueba: 0 🪙) y se activan desde tu Bolsa.</div>
            <div class="space-y-1.5">${items.map(it => `<div class="flex items-center justify-between gap-2 bg-stone-950 border border-stone-800 rounded-xl px-2.5 py-2"><div class="min-w-0"><div class="text-[11px] font-bold truncate">${it.icon} ${it.name}</div><div class="text-[10px] text-stone-400">${it.desc}</div></div>${UI.btn('Obtener', `buyFromMerchant('${it.id}')`, 'bg-emerald-600 text-stone-950')}</div>`).join('')}</div></div>`
    };
};

// ---------- Guardián del Baúl ----------
PANELS.baul = (P, h) => {
    if (P.sub) return itemDetailPanel(P, h);
    const grid = (arr, src, max) => `<div class="grid grid-cols-6 gap-1.5">${arr.map(it => itemCell(it, `panelSub({type:'item',src:'${src}',uid:'${it.uid}'})`)).join('') || `<p class="col-span-6 text-center text-stone-500 py-3">Vacío.</p>`}</div>`;
    return {
        title: '📦 Baúl de la cuenta',
        html: `<div class="space-y-2.5 text-xs">${npcHead(P)}
            <div><div class="flex justify-between text-[10px] font-extrabold uppercase text-amber-400 mb-1"><span>Baúl (compartido)</span><span>${gameState.storage.length}/${MAX_STORAGE_SLOTS}</span></div>${grid(gameState.storage, 'storage')}</div>
            <div><div class="flex justify-between text-[10px] font-extrabold uppercase text-amber-400 mb-1"><span>Tu bolsa</span><span>${gameState.inventory.length}/${MAX_INVENTORY_SLOTS}</span></div>${grid(gameState.inventory, 'inv')}</div>
            <p class="text-[10px] text-stone-500">Toca un objeto para guardarlo o sacarlo.</p></div>`
    };
};

// ---------- Capitán de Cazadores: contratos + Legends ----------
PANELS.tablon = (P, h) => {
    const cs = gameState.contracts || {}, nAct = Object.keys(cs).length;
    const cards = HUNTING_CONTRACTS.map(c => {
        const z = WORLD_ZONES.find(x => x.id === c.zoneId), st = cs[c.id], k = st ? st.kills : 0, done = st && k >= c.target;
        const act = done ? UI.btn('Reclamar', `claimHuntQuest('${c.id}')`, 'bg-emerald-600 text-stone-950')
            : st ? `<div class="text-right"><div class="text-amber-300 font-bold">${k}/${c.target}</div><button type="button" onclick="abandonContract('${c.id}')" class="text-[10px] text-stone-500 underline">Abandonar</button></div>`
            : UI.btn('Aceptar', `acceptContract('${c.id}')`, 'bg-stone-800 text-amber-300 border border-stone-700', nAct >= MAX_ACTIVE_CONTRACTS);
        return `<div class="bg-stone-950 border ${done ? 'border-emerald-500/50' : 'border-stone-800'} rounded-xl p-2.5 space-y-1.5">
            <div class="flex items-start justify-between gap-2"><div><div class="font-bold text-stone-100">${c.title}</div><div class="text-[10px] text-stone-400">${z.name} • Nv.${z.minLvl}–${z.maxLvl} • Cazar ${c.target}</div>
            <div class="text-[10px] text-amber-300">+${c.rewardGold} 🪙 • +${c.rewardExp} EXP • +${c.rewardMats} materiales</div></div>${act}</div>
            ${st ? `<div class="h-1.5 bg-stone-900 rounded-full overflow-hidden"><div class="h-full bg-amber-500" style="width:${Math.min(100, k / c.target * 100)}%"></div></div>` : ''}</div>`;
    }).join('');
    const legends = LEGEND_TEMPLATES.map(lg => {
        const st = legendRuntime[lg.id], alive = !st || st.alive, unlocked = (gameState.titlesUnlocked || []).includes(lg.id);
        return `<div class="flex justify-between items-center bg-stone-950 border border-stone-800 rounded-lg px-2.5 py-1.5"><div><div class="font-bold">${lg.name} <span class="text-stone-500">(Nv.${lg.level})</span></div><div class="text-[10px] text-stone-400">${unlocked ? '✅ Título: ' + lg.title : lg.title}</div></div><span class="text-[10px] font-bold ${alive ? 'text-rose-300' : 'text-stone-400'}">${alive ? '🔥 VIVO' : '⏳ ' + Math.ceil(st.respawnTimer) + 's'}</span></div>`;
    }).join('');
    return {
        title: '📜 Capitán de Cazadores',
        html: `<div class="space-y-2.5 text-xs">${npcHead(P)}
            <div class="text-[10px] font-extrabold uppercase text-amber-400">Contratos <span class="text-stone-500 normal-case font-normal">• opcionales • repetibles • máx. ${MAX_ACTIVE_CONTRACTS}</span></div>
            <div class="space-y-2">${cards}</div>
            <div class="text-[10px] font-extrabold uppercase text-amber-400 pt-1">🐉 Legends del continente</div><div class="space-y-1.5">${legends}</div></div>`
    };
};

// ---------- Gremio de Mercaderes: oficios + ruta mercante ----------
PANELS.gremio = (P, h) => {
    const mq = gameState.merchantQuest;
    const jobs = BASE_JOBS.map(j => `<div class="flex items-center justify-between gap-2"><span>${j.icon} ${j.name} <span class="text-stone-500">(+${getWorkerBonusPct(j.id)}%)</span></span>
        <select onchange="assignJobWorker('${j.id}', this.value)" class="bg-stone-950 border border-stone-700 rounded px-2 py-1 text-[11px]"><option value="">-- Vacío --</option>
        ${gameState.heroes.map(x => `<option value="${x.id}" ${gameState.baseJobs[j.id] === x.id ? 'selected' : ''}>${x.name} (${x.jobBonus.jobId === j.id ? '+' + x.jobBonus.pct + '%' : '0%'})</option>`).join('')}</select></div>`).join('');
    const run = mq
        ? `<div>Ruta activa hacia: <b>${CITIES[mq.toCity].name}</b></div>${mq.arrived ? UI.btn(`Cobrar mercancía (+${getWorkerBonusPct('merchant')}% bono)`, 'claimMerchantRun()', 'bg-emerald-600 text-stone-950') : `<div class="text-[11px] text-stone-400">Viaja caminando con tu Pet de Transporte hasta ${CITIES[mq.toCity].name} y vuelve aquí a cobrar.</div>`}`
        : `<div class="text-[11px] text-stone-400 mb-1.5">Lleva mercancía a otra ciudad con tu Pet de Transporte (bloquea los portales mientras dure). Pagan más rutas largas.</div>${UI.btn('Iniciar ruta de mercancía', 'startMerchantRun()', 'bg-amber-600 text-stone-950')}`;
    return {
        title: '🐪 Gremio de Mercaderes',
        html: `<div class="space-y-2.5 text-xs">${npcHead(P)}
            ${UI.box(`<div class="text-[10px] uppercase font-extrabold text-amber-400 mb-1.5">Héroes asignados a oficios</div><div class="space-y-1.5">${jobs}</div>`)}
            ${UI.box(`<div class="text-[10px] uppercase font-extrabold text-amber-400 mb-1.5">Ruta de mercancía</div>${run}`)}</div>`
    };
};

// ---------- Guía de Portales ----------
PANELS.portal = (P, h) => {
    const city = CITIES[P.cityId] || CITIES.north, cost = 320;
    return {
        title: '🌀 Guía de Portales',
        html: `<div class="space-y-2.5 text-xs">${npcHead(P)}
            <div class="text-[11px] text-stone-400">Estás en <b class="text-amber-300">${city.name}</b>. Los portales se bloquean durante una ruta de mercancía.</div>
            <div class="space-y-1.5">${city.tpTargets.map(tid => `<div class="flex justify-between items-center bg-stone-950 border border-stone-800 rounded-xl px-2.5 py-2"><div><div class="font-bold">${CITIES[tid].name}</div><div class="text-[10px] text-stone-400">${CITIES[tid].zoneRange}</div></div>${UI.btn('🪙 ' + cost, `teleportCity('${tid}', ${cost})`, 'bg-blue-700 text-white', !!gameState.merchantQuest)}</div>`).join('')}</div></div>`
    };
};
