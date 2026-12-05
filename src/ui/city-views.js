/* src/ui/city-views.js — UI de ciudad: subvistas, mundo, Tablón de Cacería, teletransporte */

function renderCitySubViews(hero) {
    // 1. Bolsa 60
    document.getElementById('city-view-inv').innerHTML = `
        <div class="flex items-center justify-between gap-1.5">
            <h3 class="text-xs font-bold uppercase text-amber-400">Bolsa (${gameState.inventory.length}/${MAX_INVENTORY_SLOTS})</h3>
            <div class="flex items-center gap-1">
                <button type="button" onclick="openSellAllNormalModal()" class="px-2 py-1 rounded-lg bg-amber-950/90 border border-amber-500/40 text-[10px] font-bold text-amber-300">🪙 Vender Normales</button>
                <button type="button" onclick="openPickFilterModal()" class="px-2 py-1 rounded-lg bg-stone-800 border border-stone-700 text-[10px] font-bold text-stone-200">🧲 Filtro</button>
            </div>
        </div>
        <div class="grid grid-cols-5 gap-1.5 max-h-[54vh] overflow-y-auto">
            ${gameState.inventory.map(it => {
                const tpl = ITEM_TEMPLATES[it.templateId];
                const seal = SEALS[it.seal || 'normal'];
                return `
                <button type="button" onclick="openItemDetailModal('inv','${it.uid}')" class="relative p-1.5 rounded-xl bg-stone-950 border border-stone-800 ${seal.css} flex flex-col items-center justify-center aspect-square">
                    <span class="text-lg">${tpl.icon}</span>
                    <span class="text-[8px] ${seal.color} truncate w-full text-center mt-0.5">${tpl.name}</span>
                    ${it.plus > 0 ? `<span class="absolute top-0.5 left-1 text-[8px] font-extrabold text-purple-400">+${it.plus}</span>` : ''}
                    ${it.qty > 1 ? `<span class="absolute bottom-0.5 right-1 text-[9px] font-bold text-amber-300">${it.qty}</span>` : ''}
                </button>`;
            }).join('') || '<p class="col-span-5 text-xs text-stone-500 text-center py-6">Bolsa vacía.</p>'}
        </div>
    `;

    // 2. Baúl Storage 120
    document.getElementById('city-view-storage').innerHTML = `
        <div class="flex items-center justify-between">
            <h3 class="text-xs font-bold uppercase text-sky-300">Baúl de Ciudad (${gameState.storage.length}/${MAX_STORAGE_SLOTS})</h3>
            <span class="text-[10px] text-stone-400">Compartido en la cuenta</span>
        </div>
        <div class="grid grid-cols-5 gap-1.5 max-h-[54vh] overflow-y-auto">
            ${gameState.storage.map(it => {
                const tpl = ITEM_TEMPLATES[it.templateId];
                const seal = SEALS[it.seal || 'normal'];
                return `
                <button type="button" onclick="openItemDetailModal('storage','${it.uid}')" class="relative p-1.5 rounded-xl bg-stone-950 border border-stone-800 ${seal.css} flex flex-col items-center justify-center aspect-square">
                    <span class="text-lg">${tpl.icon}</span>
                    <span class="text-[8px] ${seal.color} truncate w-full text-center mt-0.5">${tpl.name}</span>
                    ${it.qty > 1 ? `<span class="absolute bottom-0.5 right-1 text-[9px] font-bold text-amber-300">${it.qty}</span>` : ''}
                </button>`;
            }).join('') || '<p class="col-span-5 text-xs text-stone-500 text-center py-6">Baúl vacío. Toca cualquier ítem en tu Bolsa para guardarlo aquí.</p>'}
        </div>
    `;

    // 3. Tienda por categorías (conserva el scroll al comprar)
    const SHOP_CATS = [
        { id: 'weapon', label: '⚔️ Armas',       eq: true,  f: it => it.slotType === 'weapon' },
        { id: 'shield', label: '🛡️ Escudos',     eq: true,  f: it => it.slotType === 'shield' },
        { id: 'armor',  label: '🥋 Armadura',    eq: true,  f: it => !!it.armorClass },
        { id: 'acc',    label: '📿 Accesorios',  eq: true,  f: it => String(it.id).startsWith('acc_') },
        { id: 'potion', label: '🧪 Consumibles', eq: false, f: it => it.cat === 'consumable' },
        { id: 'misc',   label: '📜 Otros',       eq: false, f: it => it.cat === 'special' }
    ];
    const shopBase = Object.values(ITEM_TEMPLATES).filter(it => !it.noShop && !it.stable && (it.cat === 'consumable' || it.cat === 'special' || (it.degree && it.degree <= 7)));
    const sCat = SHOP_CATS.find(c => c.id === uiState.shopCat) || SHOP_CATS[0];
    const sDeg = uiState.shopDeg === undefined ? Math.min(7, degOfLvl(hero.level)) : uiState.shopDeg;
    const shopItems = shopBase.filter(sCat.f).filter(it => !sCat.eq || sDeg === 0 || it.degree === sDeg);
    document.getElementById('city-view-shop').innerHTML = `
        <h3 class="text-xs font-bold uppercase text-amber-400">Mercader (Equipo al 0% Calidad)</h3>
        <div class="flex flex-wrap gap-1">
            ${SHOP_CATS.map(c => `<button type="button" onclick="setShopCat('${c.id}')" class="px-2.5 py-1 rounded-lg text-[10px] font-bold ${c.id === sCat.id ? 'bg-amber-600 text-stone-950' : 'bg-stone-900 border border-stone-700 text-stone-300'}">${c.label}</button>`).join('')}
        </div>
        ${sCat.eq ? `<div class="flex flex-wrap gap-1">
            ${[0, 1, 2, 3, 4, 5, 6, 7].map(d => `<button type="button" onclick="setShopDeg(${d})" class="px-2 py-0.5 rounded text-[10px] font-bold ${d === sDeg ? 'bg-sky-600 text-white' : 'bg-stone-900 border border-stone-800 text-stone-400'}">${d === 0 ? 'Todos' : 'D' + d}</button>`).join('')}
        </div>` : ''}
        <div id="shop-list" onscroll="uiState.shopScroll=this.scrollTop" class="space-y-2 max-h-[50vh] overflow-y-auto pr-0.5">
            ${shopItems.map(it => `
                <div class="bg-stone-950 border border-stone-800 rounded-xl p-2.5 flex items-center justify-between gap-2">
                    <div class="min-w-0">
                        <span class="text-xs font-bold text-stone-100 block truncate">${it.icon} ${it.name}</span>
                        <span class="text-[10px] text-stone-400 block truncate">${it.reqLvl ? `Nv.${it.reqLvl} • Stats 0%` : it.desc}</span>
                    </div>
                    <button type="button" onclick="openBuyModal('${it.id}')" class="px-3 py-1.5 rounded-lg bg-amber-700 text-white text-xs font-bold shrink-0">🪙 ${it.buyPrice}</button>
                </div>
            `).join('') || '<p class="text-xs text-stone-500 text-center py-4">Nada en esta categoría.</p>'}
        </div>
    `;
    { const sl = document.getElementById('shop-list'); if (sl) sl.scrollTop = uiState.shopScroll || 0; }

    // 4. Establo de Mascotas (0 Oro para testeo)
    const stableItems = Object.values(ITEM_TEMPLATES).filter(it => it.stable);
    document.getElementById('city-view-stable').innerHTML = `
        <h3 class="text-xs font-bold uppercase text-emerald-300">Establo Imperial (Test: 0 Oro)</h3>
        <div class="bg-stone-950 border border-stone-800 rounded-xl p-2.5 space-y-1.5 text-xs">
            <div class="font-bold text-amber-300">Mascotas Activas en ${hero.name}:</div>
            <div>🐒 Grab Pet: <b>${hero.pets.grab ? 'Activo' : 'No equipado'}</b></div>
            <div class="flex justify-between items-center">
                <span>🐪 Transporte: <b>${hero.pets.transport ? (hero.pets.transport.dead ? '💀 Muerto' : `HP ${Math.ceil(hero.pets.transport.hp)}/${hero.pets.transport.maxHp}`) : 'No equipado'}</b></span>
                ${hero.pets.transport?.dead ? `<button type="button" onclick="reviveHeroPet('transport')" class="px-2 py-0.5 rounded bg-amber-600 text-stone-950 font-bold text-[10px]">Revivir</button>` : ''}
            </div>
            <div class="flex justify-between items-center">
                <span>🐅 Ataque: <b>${hero.pets.attack ? (hero.pets.attack.dead ? '💀 Muerto' : `HP ${Math.ceil(hero.pets.attack.hp)} | EN ${Math.ceil(hero.pets.attack.energy)}%`) : 'No equipado'}</b></span>
                ${hero.pets.attack?.dead ? `<button type="button" onclick="reviveHeroPet('attack')" class="px-2 py-0.5 rounded bg-amber-600 text-stone-950 font-bold text-[10px]">Revivir</button>` : ''}
            </div>
        </div>
        <div class="space-y-2">
            ${stableItems.map(it => `
                <div class="bg-stone-950 border border-stone-800 rounded-xl p-2.5 flex items-center justify-between gap-2">
                    <div class="min-w-0">
                        <span class="text-xs font-bold text-stone-100 block">${it.icon} ${it.name}</span>
                        <span class="text-[10px] text-stone-400 block">${it.desc}</span>
                    </div>
                    <button type="button" onclick="buyFromMerchant('${it.id}')" class="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-bold shrink-0">Obtener (0 🪙)</button>
                </div>
            `).join('')}
        </div>
    `;

    // 5. Los 4 Oficios (Asignación + Taller + Alquimia + Comerciante + Engarce D8)
    const wEq = hero.equipment[uiState.workshopSlot];
    const aEq = hero.equipment[uiState.alchemySlot];
    const mq = gameState.merchantQuest;

    document.getElementById('city-view-jobs').innerHTML = `
        <div class="card-sro rounded-2xl p-3.5 space-y-2">
            <h3 class="text-xs font-bold uppercase text-amber-400">Asignación de Héroes a Oficios</h3>
            ${BASE_JOBS.map(j => `
                <div class="flex items-center justify-between gap-2 bg-stone-950 p-2 rounded-xl border border-stone-800 text-xs">
                    <span class="font-bold ${j.color}">${j.icon} ${j.name} (+${getWorkerBonusPct(j.id)}%)</span>
                    <select onchange="assignJobWorker('${j.id}', this.value)" class="bg-stone-900 border border-stone-700 rounded-lg px-2 py-1 text-xs">
                        <option value="">-- Vacío --</option>
                        ${gameState.heroes.map(h => `<option value="${h.id}" ${gameState.baseJobs[j.id] === h.id ? 'selected' : ''}>${h.name} (${h.jobBonus.jobId === j.id ? `+${h.jobBonus.pct}%` : '0%'})</option>`).join('')}
                    </select>
                </div>
            `).join('')}
        </div>

        <!-- TALLER -->
        <div class="card-sro rounded-2xl p-3.5 space-y-2 text-xs">
            <div class="flex justify-between items-center">
                <h4 class="font-bold text-amber-300">🔨 Taller (Reroll % y Bloqueo Permanente)</h4>
                <select onchange="uiState.workshopSlot=this.value; refreshAllUI();" class="bg-stone-950 border border-stone-700 rounded px-2 py-1">
                    ${Object.keys(hero.equipment).filter(k => hero.equipment[k]).map(k => `<option value="${k}" ${uiState.workshopSlot === k ? 'selected' : ''}>${ITEM_TEMPLATES[hero.equipment[k].templateId].name}</option>`).join('')}
                </select>
            </div>
            ${wEq ? `
                <div class="bg-stone-950 p-2.5 rounded-xl border border-stone-800 space-y-1.5">
                    <div>Calidad actual: <b>Stat1: ${wEq.qual.stat1}%</b> | <b>Stat2: ${wEq.qual.stat2}%</b> | <b>Stat3: ${wEq.qual.stat3}%</b></div>
                    <div class="flex gap-1.5">
                        ${['stat1','stat2','stat3'].map(sk => `
                            <button type="button" onclick="workshopLockStat('${sk}')" ${wEq.lockedStat ? 'disabled' : ''} class="flex-1 py-1 rounded text-[10px] font-bold ${wEq.lockedStat === sk ? 'bg-amber-600 text-stone-950' : 'bg-stone-800 text-stone-300'}">
                                ${wEq.lockedStat === sk ? '🔒 Sellada' : `Sellar ${sk}`}
                            </button>
                        `).join('')}
                    </div>
                    <button type="button" onclick="workshopRerollStats()" class="w-full py-2 rounded-xl bg-amber-600 text-stone-950 font-bold">
                        Rerrollear % (${ITEM_TEMPLATES[wEq.templateId].degree} ⛏️ ${matTypeOfTpl(ITEM_TEMPLATES[wEq.templateId]).label} [tienes ${getInvCount('mineral_' + matTypeOfTpl(ITEM_TEMPLATES[wEq.templateId]).id)}] + ${ITEM_TEMPLATES[wEq.templateId].degree * 65} 🪙)
                    </button>
                </div>
            ` : '<p class="text-stone-400">Sin ítem equipado.</p>'}
        </div>

        <!-- ALQUIMIA -->
        <div class="card-sro rounded-2xl p-3.5 space-y-2 text-xs">
            <div class="flex justify-between items-center">
                <h4 class="font-bold text-purple-300">⚗️ Alquimia (+1/+2... y Blues)</h4>
                <select onchange="uiState.alchemySlot=this.value; refreshAllUI();" class="bg-stone-950 border border-stone-700 rounded px-2 py-1">
                    ${Object.keys(hero.equipment).filter(k => hero.equipment[k]).map(k => `<option value="${k}" ${uiState.alchemySlot === k ? 'selected' : ''}>${ITEM_TEMPLATES[hero.equipment[k].templateId].name}</option>`).join('')}
                </select>
            </div>
            ${aEq ? `
                <div class="bg-stone-950 p-2.5 rounded-xl border border-stone-800 space-y-2">
                    <div>Nivel Plus: <b class="text-purple-300">+${aEq.plus} → +${aEq.plus + 1}</b> (Éxito: <b>${Math.round(getAlchemyPlusChance(aEq.plus) * 100)}%</b>)</div>
                    <div class="flex items-center gap-2"><span>Piedra Blue:</span><select onchange="uiState.blueStat=this.value; refreshAllUI();" class="bg-stone-950 border border-stone-700 rounded px-2 py-1">${BLUE_TYPES.map(b => `<option value="${b.id}" ${(uiState.blueStat || 'str') === b.id ? 'selected' : ''}>${b.label} (tienes ${getInvCount('blue_' + b.id)})</option>`).join('')}</select></div>
                    <div class="grid grid-cols-2 gap-2">
                        <button type="button" onclick="alchemyUpgradePlus()" class="py-2 rounded-xl bg-purple-700 text-white font-bold">
                            Subir + (${ITEM_TEMPLATES[aEq.templateId].degree} 🧪 ${matTypeOfTpl(ITEM_TEMPLATES[aEq.templateId]).label} [${getInvCount('elixir_' + matTypeOfTpl(ITEM_TEMPLATES[aEq.templateId]).id)}])
                        </button>
                        <button type="button" onclick="alchemyRollBlues()" class="py-2 rounded-xl bg-sky-700 text-white font-bold">
                            Grabar ${(uiState.blueStat || 'str').toUpperCase()} (${Math.ceil(ITEM_TEMPLATES[aEq.templateId].degree / 2)} 💠)
                        </button>
                    </div>
                </div>
            ` : ''}
        </div>

        <!-- COMERCIANTE Y ENGARCE D8 -->
        <div class="card-sro rounded-2xl p-3.5 space-y-2 text-xs">
            <h4 class="font-bold text-emerald-300">🐪 Comerciante & 💎 Engarce D8 (Nv. 71+)</h4>
            ${mq ? `
                <div class="bg-stone-950 p-2.5 rounded-xl border border-emerald-500/40 space-y-1.5">
                    <div>Ruta activa hacia: <b>${CITIES[mq.toCity].name}</b></div>
                    ${mq.arrived
                        ? `<button type="button" onclick="claimMerchantRun()" class="w-full py-2 rounded-xl bg-emerald-600 text-stone-950 font-bold">Cobrar Mercancía (+${getWorkerBonusPct('merchant')}% Bono)</button>`
                        : `<span class="text-amber-300 block">Viaja caminando con tu Pet de Transporte hasta ${CITIES[mq.toCity].name}.</span>`}
                </div>
            ` : `<button type="button" onclick="startMerchantRun()" class="w-full py-2 rounded-xl bg-emerald-700 text-white font-bold">Iniciar Ruta de Mercancía</button>`}

            <div class="flex items-center gap-2"><span>Engarzar en:</span><select onchange="uiState.socketSlot=this.value; refreshAllUI();" class="bg-stone-950 border border-stone-700 rounded px-2 py-1">${Object.keys(hero.equipment).filter(k => hero.equipment[k]).map(k => `<option value="${k}" ${(uiState.socketSlot || 'weapon') === k ? 'selected' : ''}>${ITEM_TEMPLATES[hero.equipment[k].templateId].name}</option>`).join('')}</select></div>
            <button type="button" onclick="socketD8Item()" ${hero.level < 71 ? 'disabled' : ''} class="w-full py-2 rounded-xl font-bold ${hero.level >= 71 ? 'bg-sky-700 text-white' : 'bg-stone-800 text-stone-500'}">
                ${hero.level >= 71 ? '💎 Engarzar Talismán D8 (1 🔮 según tipo de pieza)' : '💎 Engarce D8 (Se desbloquea al Nv. 71)'}
            </button>
        </div>
    `;
}

function renderWorldTab(hero) {
    const city = CITIES[gameState.currentCityId] || CITIES.north;
    document.getElementById('world-city-hub').innerHTML = `
        <div class="space-y-1">
            <span class="text-[10px] uppercase font-bold text-emerald-400">Ubicación Actual</span>
            <h2 class="text-lg font-bold text-amber-400">🏯 ${city.name}</h2>
            <p class="text-xs text-stone-400">Elige por qué puerta salir al campo abierto (con Safe Zone de 1 cuadro):</p>
        </div>
        <div class="space-y-2">
            ${city.doors.map(d => `
                <button type="button" onclick="confirmExitCityDoor('${city.id}', '${d.id}')" class="w-full p-3 rounded-xl bg-gradient-to-r from-emerald-700 to-teal-700 text-white font-bold text-xs flex items-center justify-between shadow active:scale-95">
                    <span>🚪 ${d.label}</span>
                    <span class="text-[10px] bg-black/30 px-2 py-0.5 rounded">${d.info}</span>
                </button>
            `).join('')}
        </div>
        <div class="pt-2 border-t border-stone-800 space-y-1.5">
            <span class="text-[10px] font-bold uppercase text-amber-300 block">🌀 Portales de Teletransporte (Bloqueados en Ruta Mercante)</span>
            <div class="grid grid-cols-2 gap-2">
                ${city.tpTargets.map(tid => {
                    const target = CITIES[tid];
                    const cost = 320;
                    return `<button type="button" onclick="teleportCity('${tid}', ${cost})" class="py-2 px-2.5 rounded-xl bg-stone-900 border border-amber-500/40 text-amber-200 text-[11px] font-bold">
                        → ${target.name.split(' (')[0]} (${cost} 🪙)
                    </button>`;
                }).join('')}
            </div>
        </div>
    `;

    // Estado de Legends (sin ubicación exacta ni HP)
    document.getElementById('world-legends-card').innerHTML = `
        <h3 class="text-xs font-bold uppercase text-rose-400">🐉 Legends del Continente (Únicos)</h3>
        <div class="space-y-1.5 text-xs">
            ${LEGEND_TEMPLATES.map(lg => {
                const st = legendRuntime[lg.id];
                const alive = !st || st.alive;
                const unlocked = (gameState.titlesUnlocked || []).includes(lg.id);
                return `
                <div class="bg-stone-950 border border-stone-800 rounded-xl p-2 flex items-center justify-between">
                    <div>
                        <span class="font-bold text-stone-200">${lg.name} (Nv.${lg.level})</span>
                        <span class="text-[10px] text-amber-300 block">${unlocked ? '✅ Título obtenido: ' + lg.title : lg.title}</span>
                    </div>
                    <span class="text-[10px] font-extrabold px-2 py-0.5 rounded ${alive ? 'bg-red-950 text-red-300 border border-red-500/40' : 'bg-stone-800 text-stone-400'}">
                        ${alive ? '🔥 VIVO' : `⏳ ${Math.ceil(st.respawnTimer)}s`}
                    </span>
                </div>`;
            }).join('')}
        </div>
    `;

    // Tablón de Cacería (opcional, repetible)
    const cs = gameState.contracts || {};
    const nAct = Object.keys(cs).length;
    document.getElementById('world-quests-card').innerHTML = `
        <h3 class="text-xs font-bold uppercase text-amber-400">📜 Tablón de Cacería <span class="text-[10px] text-stone-400 normal-case font-normal">• opcional • repetible • máx. ${MAX_ACTIVE_CONTRACTS}</span></h3>
        <div class="space-y-2 text-xs">
            ${HUNTING_CONTRACTS.map(c => {
                const z = WORLD_ZONES.find(x => x.id === c.zoneId);
                const st = cs[c.id];
                const kills = st ? st.kills : 0;
                const done = st && kills >= c.target;
                return `
                <div class="bg-stone-950 border ${done ? 'border-emerald-500/50' : 'border-stone-800'} rounded-xl p-2.5 space-y-1.5">
                    <div class="flex items-start justify-between gap-2">
                        <div>
                            <span class="font-bold text-stone-100 block">${c.title}</span>
                            <span class="text-[10px] text-stone-400 block">${z.name} • Nv.${z.minLvl}–${z.maxLvl} • Cazar ${c.target}</span>
                            <span class="text-[10px] text-amber-300 block">+${c.rewardGold} 🪙 • +${c.rewardExp} EXP • +${c.rewardMats} materiales</span>
                        </div>
                        <div class="shrink-0 text-right space-y-1">
                            ${done ? `<button type="button" onclick="claimHuntQuest('${c.id}')" class="px-3 py-1.5 rounded-lg bg-emerald-600 text-stone-950 font-bold">Reclamar</button>`
                                : st ? `<span class="text-amber-300 font-bold block">${kills}/${c.target}</span><button type="button" onclick="abandonContract('${c.id}')" class="text-[10px] text-stone-500 underline">Abandonar</button>`
                                : `<button type="button" onclick="acceptContract('${c.id}')" ${nAct >= MAX_ACTIVE_CONTRACTS ? 'disabled' : ''} class="px-3 py-1.5 rounded-lg font-bold ${nAct >= MAX_ACTIVE_CONTRACTS ? 'bg-stone-800 text-stone-500' : 'bg-stone-800 text-amber-300'}">Aceptar</button>`}
                        </div>
                    </div>
                    ${st ? `<div class="h-1.5 bg-stone-900 rounded-full overflow-hidden"><div class="h-full bg-amber-500" style="width:${Math.min(100, kills / c.target * 100)}%"></div></div>` : ''}
                </div>`;
            }).join('')}
        </div>
    `;
}

function acceptContract(id) {
    gameState.contracts = gameState.contracts || {};
    if (gameState.contracts[id] || Object.keys(gameState.contracts).length >= MAX_ACTIVE_CONTRACTS) return;
    gameState.contracts[id] = { kills: 0 };
    saveGame(); refreshAllUI();
}
function abandonContract(id) {
    if (gameState.contracts) delete gameState.contracts[id];
    saveGame(); refreshAllUI();
}

// Da EXP aplicando subidas de nivel (fuera del mundo abierto)
function grantHeroExp(hero, amt) {
    hero.exp += amt;
    let need = getExpForLevel(hero.level);
    while (hero.exp >= need && hero.level < MAX_LEVEL_CAP) {
        hero.exp -= need; hero.level += 1; hero.statPoints += 3;
        need = getExpForLevel(hero.level);
    }
}

function claimHuntQuest(id) {
    const st = gameState.contracts && gameState.contracts[id];
    const c = HUNTING_CONTRACTS.find(x => x.id === id);
    const h = getActiveHero();
    if (!c || !h || !st || st.kills < c.target) return;
    gameState.resources.gold += c.rewardGold;
    grantHeroExp(h, c.rewardExp);
    const z = WORLD_ZONES.find(x => x.id === c.zoneId);
    const deg = degOfLvl(Math.round((z.minLvl + z.maxLvl) / 2));
    let lost = 0;
    for (let i = 0; i < c.rewardMats; i++) {
        if (!addItemToContainer(gameState.inventory, MAX_INVENTORY_SLOTS, { templateId: pickMaterialDrop(deg), qty: 1 })) lost++;
    }
    delete gameState.contracts[id];
    saveGame();
    refreshAllUI();
    showToast(`🏆 Contrato completado: +${c.rewardGold} 🪙 +${c.rewardExp} EXP${lost ? ' (bolsa llena: perdiste materiales)' : ''}`, lost ? 'info' : 'success');
}

function teleportCity(targetId, cost) {
    if (gameState.merchantQuest) {
        showToast('🚫 Portales bloqueados durante misión de Comerciante.', 'error');
        return;
    }
    if (gameState.resources.gold < cost) {
        showToast(`Necesitas ${cost} 🪙.`, 'error');
        return;
    }
    gameState.resources.gold -= cost;
    gameState.currentCityId = targetId;
    saveGame();
    refreshAllUI();
    showToast(`🌀 Teletransportado a ${CITIES[targetId].name}`, 'success');
}

function confirmExitCityDoor(cityId, doorId) {
    const city = CITIES[cityId];
    const door = city.doors.find(d => d.id === doorId);
    openAppModal('Salir al Mundo Abierto', `
        <div class="space-y-3 text-xs">
            <p class="text-stone-300">Vas a salir por <b>${door.label}</b> (${door.info}). Al cruzar de regreso cualquier puerta entrarás automáticamente a la ciudad.</p>
            <button type="button" onclick="closeAppModal(); launchOpenWorld('${cityId}', '${doorId}');" class="w-full py-3 rounded-xl bg-emerald-600 text-stone-950 font-extrabold text-xs">
                ⚔️ Salir por esta Puerta
            </button>
        </div>
    `);
}
