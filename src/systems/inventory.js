/* src/systems/inventory.js — Inventario, stacks, tienda, mascotas y reparación */

/* ============================================================================
   5. INVENTARIO (60), STORAGE (120), FILTRO DE PICKEO Y LOS 4 OFICIOS
   ============================================================================ */

function getStackMax(tpl) {
    if (!tpl || !tpl.stackable) return 1;
    if (tpl.matKind === 'mineral') return 3000;
    if (tpl.matKind === 'elixir' || tpl.matKind === 'stone') return 1000;
    return 250; // consumibles, items de pet, pergaminos
}

function addItemToContainer(container, maxSlots, itemObj) {
    const tpl = ITEM_TEMPLATES[itemObj.templateId];
    if (!tpl) return false;
    const mkUid = () => 'u_' + Date.now() + '_' + Math.floor(Math.random() * 999999);
    if (!tpl.stackable) {
        if (container.length >= maxSlots) return false;
        container.push({ uid: mkUid(), ...itemObj, qty: 1 });
        return true;
    }
    const max = getStackMax(tpl);
    let left = itemObj.qty || 1;
    const partial = container.filter(i => i.templateId === itemObj.templateId && i.qty < max);
    const room = partial.reduce((a, i) => a + (max - i.qty), 0) + (maxSlots - container.length) * max;
    if (room < left) return false;
    for (const s of partial) {
        const t = Math.min(left, max - s.qty);
        s.qty += t; left -= t;
        if (left <= 0) return true;
    }
    while (left > 0) {
        const t = Math.min(left, max);
        container.push({ uid: mkUid(), ...itemObj, qty: t });
        left -= t;
    }
    return true;
}

function getInvCount(templateId) {
    return gameState.inventory.filter(i => i.templateId === templateId).reduce((a, i) => a + (i.qty || 1), 0);
}

function consumeInvItem(templateId, qty = 1) {
    if (getInvCount(templateId) < qty) return false;
    let left = qty;
    for (let i = gameState.inventory.length - 1; i >= 0 && left > 0; i--) {
        const s = gameState.inventory[i];
        if (s.templateId !== templateId) continue;
        const t = Math.min(left, s.qty);
        s.qty -= t; left -= t;
        if (s.qty <= 0) gameState.inventory.splice(i, 1);
    }
    return true;
}

function getItemSellPrice(it) {
    const tpl = ITEM_TEMPLATES[it.templateId];
    if (!tpl) return 1;
    const sealM = SEALS[it.seal || 'normal'].mult;
    return Math.max(1, Math.floor(tpl.buyPrice * 0.28 * sealM * (1 + (it.plus || 0) * 0.15)));
}

function formatDeltaHtml(newVal, oldVal, suffix = '') {
    const diff = newVal - oldVal;
    if (diff === 0) return `<span class="text-stone-500">(=)</span>`;
    return diff > 0
        ? `<span class="text-emerald-400 font-bold">(+${diff}${suffix})</span>`
        : `<span class="text-rose-400 font-bold">(${diff}${suffix})</span>`;
}

function renderItemStatSummary(it, compareTo = null) {
    if (!it) return `<div class="text-stone-500 italic py-4 text-center">Slot vacío</div>`;
    const tpl = ITEM_TEMPLATES[it.templateId];
    const sealObj = SEALS[it.seal || 'normal'];
    const cTpl = compareTo ? ITEM_TEMPLATES[compareTo.templateId] : null;

    const pAtk = tpl.basePAtk ? Math.round(tpl.basePAtk * getItemEffectiveMult(it, 'stat1')) : 0;
    const mAtk = tpl.baseMAtk ? Math.round(tpl.baseMAtk * getItemEffectiveMult(it, 'stat2')) : 0;
    const pDef = tpl.basePDef ? Math.round(tpl.basePDef * getItemEffectiveMult(it, 'stat1')) : 0;
    const mDef = tpl.baseMDef ? Math.round(tpl.baseMDef * getItemEffectiveMult(it, 'stat2')) : 0;
    const abs  = tpl.baseAbsorb ? Math.round(tpl.baseAbsorb * getItemEffectiveMult(it, 'stat1')) : 0;

    const oPAtk = cTpl?.basePAtk ? Math.round(cTpl.basePAtk * getItemEffectiveMult(compareTo, 'stat1')) : 0;
    const oMAtk = cTpl?.baseMAtk ? Math.round(cTpl.baseMAtk * getItemEffectiveMult(compareTo, 'stat2')) : 0;
    const oPDef = cTpl?.basePDef ? Math.round(cTpl.basePDef * getItemEffectiveMult(compareTo, 'stat1')) : 0;
    const oMDef = cTpl?.baseMDef ? Math.round(cTpl.baseMDef * getItemEffectiveMult(compareTo, 'stat2')) : 0;
    const oAbs  = cTpl?.baseAbsorb ? Math.round(cTpl.baseAbsorb * getItemEffectiveMult(compareTo, 'stat1')) : 0;

    return `
        <div class="space-y-1 text-[11px]">
            <div class="font-bold text-stone-100 truncate">${tpl.icon} ${tpl.name} ${it.plus ? `<span class="text-purple-400">+${it.plus}</span>` : ''}</div>
            ${sealObj.label ? `<div class="font-extrabold text-[10px] ${sealObj.color}">${sealObj.label}</div>` : ''}
            ${tpl.degree ? `<div class="text-stone-400">Grado <b class="text-amber-300">D${tpl.degree}</b> • Nv.${tpl.reqLvl}</div>` : ''}
            ${tpl.basePAtk ? `<div>Físico: <b class="text-red-300">${pAtk}</b> (${it.qual?.stat1 ?? 0}%) ${compareTo ? formatDeltaHtml(pAtk, oPAtk) : ''}</div>` : ''}
            ${tpl.baseMAtk ? `<div>Mágico: <b class="text-purple-300">${mAtk}</b> (${it.qual?.stat2 ?? 0}%) ${compareTo ? formatDeltaHtml(mAtk, oMAtk) : ''}</div>` : ''}
            ${tpl.basePDef ? `<div>Def.F: <b class="text-emerald-300">${pDef}</b> ${compareTo ? formatDeltaHtml(pDef, oPDef) : ''}</div>` : ''}
            ${tpl.baseMDef ? `<div>Def.M: <b class="text-sky-300">${mDef}</b> ${compareTo ? formatDeltaHtml(mDef, oMDef) : ''}</div>` : ''}
            ${tpl.baseAbsorb ? `<div>Absorb: <b class="text-sky-300">${abs}</b> (${it.qual?.stat1 ?? 0}%) ${compareTo ? formatDeltaHtml(abs, oAbs) : ''}</div>` : ''}
            ${tpl.hasDurability ? `<div>Durab: <b class="${it.dur <= 20 ? 'text-red-400' : 'text-stone-300'}">${Math.ceil(it.dur)}/${it.maxDur}</b></div>` : ''}
            ${(it.blues || []).length ? `<div class="pt-1 border-t border-stone-800 space-y-0.5 text-sky-300 font-semibold text-[10px]">${it.blues.map(b => `<div>• +${b.val} ${b.type.toUpperCase()}</div>`).join('')}</div>` : ''}
            ${it.socket ? `<div class="pt-1 border-t border-stone-800 text-amber-300 font-bold text-[10px]">🔮 [${it.socket.tier}] +${it.socket.val}% ${SOCKET_LABELS[it.socket.stat] || it.socket.stat}</div>` : ''}
        </div>
    `;
}

function openItemDetailModal(source, uid) {
    const list = source === 'inv' ? gameState.inventory : gameState.storage;
    const it = list.find(x => x.uid === uid);
    if (!it) return;
    const tpl = ITEM_TEMPLATES[it.templateId];
    const hero = getActiveHero();
    const equippedItem = (tpl.slotType && hero) ? hero.equipment[tpl.slotType] : null;

    let mainAction = '';
    if (tpl.cat === 'pet' && hero) {
        mainAction = `<button type="button" onclick="activatePetFromInv('${uid}')" class="w-full py-2.5 rounded-xl bg-emerald-600 text-stone-950 font-bold text-xs">🐾 Activar Mascota en ${hero.name}</button>`;
    } else if (tpl.slotType && hero) {
        const okLvl = hero.level >= tpl.reqLvl;
        mainAction = `<button type="button" onclick="equipItemFromInv('${uid}')" ${!okLvl ? 'disabled' : ''} class="w-full py-2.5 rounded-xl font-bold text-xs ${okLvl ? 'bg-emerald-600 text-stone-950' : 'bg-stone-800 text-stone-500'}">
            ${okLvl ? `Equipar en ${hero.name}` : `Requiere Nivel ${tpl.reqLvl}`}
        </button>`;
    }

    const moveAction = source === 'inv'
        ? `<button type="button" onclick="moveItemBetweenContainers('inv','storage','${uid}')" class="w-full py-2 rounded-xl bg-stone-800 border border-sky-500/30 text-sky-300 font-bold text-xs">📦 Guardar en Baúl (Storage)</button>`
        : `<button type="button" onclick="moveItemBetweenContainers('storage','inv','${uid}')" class="w-full py-2 rounded-xl bg-stone-800 border border-amber-500/30 text-amber-300 font-bold text-xs">🎒 Sacar a Bolsa</button>`;

    const bodyHtml = tpl.slotType ? `
        <div class="grid grid-cols-2 gap-2">
            <div class="bg-stone-950 border border-amber-500/40 rounded-xl p-2.5">
                <span class="text-[9px] uppercase font-extrabold text-amber-400 block mb-1">Seleccionado</span>
                ${renderItemStatSummary(it, equippedItem)}
            </div>
            <div class="bg-stone-950 border border-stone-800 rounded-xl p-2.5">
                <span class="text-[9px] uppercase font-extrabold text-stone-400 block mb-1">Equipado Actual</span>
                ${renderItemStatSummary(equippedItem, null)}
            </div>
        </div>
    ` : `
        <div class="bg-stone-950 border border-stone-800 rounded-xl p-3 space-y-1">
            ${renderItemStatSummary(it, null)}
            ${tpl.desc ? `<div class="text-stone-400 pt-1">${tpl.desc}</div>` : ''}
        </div>
    `;

    openAppModal(`${tpl.icon} ${tpl.name} ${it.plus ? `+${it.plus}` : ''}`, `
        <div class="space-y-2.5 text-xs">
            ${bodyHtml}
            ${source === 'inv' ? mainAction : ''}
            ${moveAction}
            <button type="button" onclick="sellOneItem('${source}','${uid}')" class="w-full py-2 rounded-xl bg-stone-800 border border-amber-500/30 text-amber-300 font-bold text-xs">
                🪙 Vender 1 (+${getItemSellPrice(it)} Oro)
            </button>
        </div>
    `);
}

function equipItemFromInv(uid) {
    const hero = getActiveHero();
    const it = gameState.inventory.find(x => x.uid === uid);
    if (!hero || !it) return;
    const tpl = ITEM_TEMPLATES[it.templateId];
    if (hero.level < tpl.reqLvl) return;

    // Si es arma de 2 manos (Lanza/Arco), desequipar escudo automáticamente
    if (tpl.slotType === 'weapon' && tpl.hands === 2 && hero.equipment.shield) {
        if (!addItemToContainer(gameState.inventory, MAX_INVENTORY_SLOTS, hero.equipment.shield)) {
            showToast('Bolsa llena para guardar el Escudo.', 'error');
            return;
        }
        hero.equipment.shield = null;
    }
    // Si es escudo y tienes arma de 2 manos, no permite equiparlo
    if (tpl.slotType === 'shield' && hero.equipment.weapon) {
        const wTpl = ITEM_TEMPLATES[hero.equipment.weapon.templateId];
        if (wTpl.hands === 2) {
            showToast('No puedes usar Escudo con Lanza o Arco.', 'error');
            return;
        }
    }

    const prev = hero.equipment[tpl.slotType];
    if (prev) addItemToContainer(gameState.inventory, MAX_INVENTORY_SLOTS, prev);

    const copy = { ...it };
    delete copy.uid; delete copy.qty;
    hero.equipment[tpl.slotType] = copy;
    gameState.inventory = gameState.inventory.filter(x => x.uid !== uid);

    saveGame();
    closeAppModal();
    refreshAllUI();
    showToast(`Equipado: ${tpl.name}`, 'success');
}

function activatePetFromInv(uid) {
    const hero = getActiveHero();
    const it = gameState.inventory.find(x => x.uid === uid);
    if (!hero || !it) return;
    const tpl = ITEM_TEMPLATES[it.templateId];
    if (tpl.petType === 'grab') hero.pets.grab = { active: true };
    if (tpl.petType === 'transport') hero.pets.transport = { hp: 600, maxHp: 600, dead: false };
    if (tpl.petType === 'attack') hero.pets.attack = { hp: 450, maxHp: 450, energy: 100, maxEnergy: 100, dead: false };
    gameState.inventory = gameState.inventory.filter(x => x.uid !== uid);
    saveGame();
    closeAppModal();
    refreshAllUI();
    showToast(`${tpl.icon} ${tpl.name} activado.`, 'success');
}

function moveItemBetweenContainers(fromKey, toKey, uid) {
    const fromArr = fromKey === 'inv' ? gameState.inventory : gameState.storage;
    const toArr = toKey === 'inv' ? gameState.inventory : gameState.storage;
    const maxTo = toKey === 'inv' ? MAX_INVENTORY_SLOTS : MAX_STORAGE_SLOTS;
    const it = fromArr.find(x => x.uid === uid);
    if (!it) return;
    const ok = addItemToContainer(toArr, maxTo, { ...it, qty: 1 });
    if (!ok) { showToast('Destino lleno.', 'error'); return; }
    it.qty = (it.qty || 1) - 1;
    if (it.qty <= 0) {
        const idx = fromArr.findIndex(x => x.uid === uid);
        fromArr.splice(idx, 1);
    }
    saveGame();
    closeAppModal();
    refreshAllUI();
}

function getNormalEquipInBag() {
    return gameState.inventory.filter(it => {
        const tpl = ITEM_TEMPLATES[it.templateId];
        return tpl && tpl.slotType && (it.seal || 'normal') === 'normal';
    });
}

function openSellAllNormalModal() {
    const normals = getNormalEquipInBag();
    if (!normals.length) {
        showToast('No tienes equipo normal (sin Sello) en la bolsa.', 'info');
        return;
    }
    const totalGold = normals.reduce((sum, it) => sum + getItemSellPrice(it), 0);
    openAppModal('🪙 Vender Equipo Normal', `
        <div class="space-y-3 text-xs">
            <p class="text-stone-400">Se venderán todas las piezas de equipo <b>Normal (sin Sello Estrella/Luna/Sol)</b> de tu bolsa:</p>
            <div class="bg-stone-950 border border-stone-800 rounded-xl p-2.5 max-h-56 overflow-y-auto space-y-1">
                ${normals.map(it => {
                    const tpl = ITEM_TEMPLATES[it.templateId];
                    return `<div class="flex justify-between items-center border-b border-stone-900 pb-1 last:border-0">
                        <span class="truncate">${tpl.icon} ${tpl.name} ${it.plus ? `+${it.plus}` : ''} (${it.qual?.stat1 ?? 0}%)</span>
                        <span class="text-amber-300 font-bold shrink-0 ml-2">+${getItemSellPrice(it)} 🪙</span>
                    </div>`;
                }).join('')}
            </div>
            <div class="flex justify-between items-center bg-stone-950 border border-amber-500/40 rounded-xl p-3 font-bold">
                <span>Total (${normals.length} ítems):</span>
                <span class="text-base text-amber-300">+${totalGold} 🪙</span>
            </div>
            <button type="button" onclick="confirmSellAllNormal()" class="w-full py-3 rounded-xl bg-amber-600 text-stone-950 font-extrabold text-xs">
                Confirmar Venta (+${totalGold} 🪙)
            </button>
        </div>
    `);
}

function confirmSellAllNormal() {
    const normals = getNormalEquipInBag();
    if (!normals.length) { closeAppModal(); return; }
    const totalGold = normals.reduce((sum, it) => sum + getItemSellPrice(it), 0);
    const uids = new Set(normals.map(x => x.uid));
    gameState.inventory = gameState.inventory.filter(it => !uids.has(it.uid));
    gameState.resources.gold += totalGold;
    saveGame();
    closeAppModal();
    refreshAllUI();
    showToast(`🪙 Vendidos ${normals.length} ítems normales por +${totalGold} Oro.`, 'success');
}

function sellOneItem(source, uid) {
    const arr = source === 'inv' ? gameState.inventory : gameState.storage;
    const it = arr.find(x => x.uid === uid);
    if (!it) return;
    const gain = getItemSellPrice(it);
    gameState.resources.gold += gain;
    it.qty = (it.qty || 1) - 1;
    if (it.qty <= 0) arr.splice(arr.findIndex(x => x.uid === uid), 1);
    saveGame();
    closeAppModal();
    refreshAllUI();
    showToast(`Vendido por +${gain} 🪙`, 'info');
}

function setShopCat(c) { uiState.shopCat = c; uiState.shopScroll = 0; refreshAllUI(); }
function setShopDeg(d) { uiState.shopDeg = d; uiState.shopScroll = 0; refreshAllUI(); }

function buyFromMerchant(tplId, qty = 1) {
    const tpl = ITEM_TEMPLATES[tplId];
    if (!tpl || tpl.noShop) return;
    qty = Math.max(1, Math.floor(qty));
    const total = tpl.buyPrice * qty;
    if (gameState.resources.gold < total) {
        showToast(`Oro insuficiente (${total} 🪙).`, 'error');
        return;
    }
    let bought = 0;
    if (tpl.id === 'summon_scroll') {
        gameState.resources.scrolls += qty; bought = qty;
    } else if (tpl.slotType) {
        for (let i = 0; i < qty; i++) {
            if (!addItemToContainer(gameState.inventory, MAX_INVENTORY_SLOTS, makeItemInstance(tpl.id, 0, 'normal', 0))) break;
            bought++;
        }
    } else if (addItemToContainer(gameState.inventory, MAX_INVENTORY_SLOTS, { templateId: tpl.id, qty })) {
        bought = qty;
    }
    if (bought <= 0) {
        showToast('Bolsa llena.', 'error');
        return;
    }
    gameState.resources.gold -= tpl.buyPrice * bought;
    saveGame();
    refreshAllUI();
    showToast(bought < qty ? `Bolsa llena: compraste ${bought} de ${qty} ${tpl.name}` : `Comprado: ${bought}× ${tpl.name}`, bought < qty ? 'info' : 'success');
}

function buyQtyMax(tpl) {
    const byGold = Math.floor(gameState.resources.gold / Math.max(1, tpl.buyPrice));
    const cap = tpl.stackable ? getStackMax(tpl) * 2 : Math.max(1, MAX_INVENTORY_SLOTS - gameState.inventory.length);
    return Math.max(1, Math.min(byGold, cap));
}
function openBuyModal(tplId) {
    const tpl = ITEM_TEMPLATES[tplId];
    if (!tpl) return;
    uiState.buyId = tplId; uiState.buyQty = 1;
    const chip = (label, fn) => `<button type="button" onclick="${fn}" class="px-3 py-1.5 rounded-lg bg-stone-800 border border-stone-700 text-xs font-bold">${label}</button>`;
    openAppModal(`${tpl.icon} ${tpl.name}`, `
        <div class="space-y-3 text-xs">
            <div class="text-stone-400">${tpl.desc || (tpl.reqLvl ? `Nv.${tpl.reqLvl} • Stats 0%` : '')}<br>Precio: <b class="text-amber-300">${tpl.buyPrice} 🪙</b> c/u • Tienes: <b class="text-amber-300">${gameState.resources.gold} 🪙</b></div>
            <div class="flex items-center justify-center gap-2">
                ${chip('−10', 'adjBuyQty(-10)')}${chip('−1', 'adjBuyQty(-1)')}
                <input id="buy-qty" type="number" min="1" value="1" oninput="setBuyQty(this.value)" class="w-20 text-center bg-stone-950 border border-amber-500/40 rounded-lg py-2 text-base font-bold text-amber-200">
                ${chip('+1', 'adjBuyQty(1)')}${chip('+10', 'adjBuyQty(10)')}
            </div>
            <div class="flex justify-center gap-2">${chip('1', 'setBuyQty(1)')}${chip('5', 'setBuyQty(5)')}${chip('25', 'setBuyQty(25)')}${chip('Máx', 'setBuyQty(buyQtyMax(ITEM_TEMPLATES[uiState.buyId]))')}</div>
            <div class="flex justify-between items-center bg-stone-950 border border-stone-800 rounded-xl p-3"><span>Total</span><b id="buy-total" class="text-base text-amber-300"></b></div>
            <button type="button" onclick="confirmBuy()" class="w-full py-3 rounded-xl bg-amber-600 text-stone-950 font-extrabold">Comprar</button>
        </div>
    `);
    updateBuyUi();
}
function setBuyQty(v) {
    const tpl = ITEM_TEMPLATES[uiState.buyId];
    uiState.buyQty = Math.max(1, Math.min(Math.floor(Number(v)) || 1, buyQtyMax(tpl)));
    updateBuyUi(true);
}
function adjBuyQty(d) { setBuyQty((uiState.buyQty || 1) + d); }
function updateBuyUi(syncInput) {
    const tpl = ITEM_TEMPLATES[uiState.buyId];
    const inp = document.getElementById('buy-qty');
    if (inp && syncInput && document.activeElement !== inp) inp.value = uiState.buyQty;
    else if (inp && syncInput) inp.value = uiState.buyQty;
    const total = tpl.buyPrice * uiState.buyQty;
    const el = document.getElementById('buy-total');
    if (el) { el.textContent = `${total} 🪙`; el.className = 'text-base ' + (total > gameState.resources.gold ? 'text-red-400' : 'text-amber-300'); }
}
function confirmBuy() {
    const id = uiState.buyId, q = uiState.buyQty || 1;
    closeAppModal();
    buyFromMerchant(id, q);
}

function reviveHeroPet(petKey) {
    const hero = getActiveHero();
    if (!hero || !hero.pets[petKey] || !hero.pets[petKey].dead) return;
    if (!consumeInvItem('pet_revive', 1)) {
        showToast('Necesitas 1 ítem "Revivir Pet" del Establo.', 'error');
        return;
    }
    hero.pets[petKey].dead = false;
    hero.pets[petKey].hp = hero.pets[petKey].maxHp;
    if (petKey === 'attack') hero.pets[petKey].energy = hero.pets[petKey].maxEnergy;
    saveGame();
    refreshAllUI();
    showToast('Mascota revivida con éxito.', 'success');
}

// --- LOS 4 OFICIOS EN BASE ---

function assignJobWorker(jobId, heroId) {
    Object.keys(gameState.baseJobs).forEach(k => { if (gameState.baseJobs[k] === heroId) gameState.baseJobs[k] = null; });
    gameState.baseJobs[jobId] = heroId || null;
    saveGame();
    refreshAllUI();
}

function getWorkerBonusPct(jobId) {
    const hid = gameState.baseJobs[jobId];
    const h = gameState.heroes.find(x => x.id === hid);
    if (!h || h.jobBonus.jobId !== jobId) return 0;
    return h.jobBonus.pct;
}

// 1. TALLER: Reparación proporcional + Reroll general de % + Bloqueo irreversible de 1 stat
function getRepairCost(eq) {
    if (!eq || eq.dur == null || eq.dur >= eq.maxDur) return 0;
    const tpl = ITEM_TEMPLATES[eq.templateId];
    const missingRatio = (eq.maxDur - eq.dur) / eq.maxDur;
    return Math.max(1, Math.round(tpl.buyPrice * 0.25 * missingRatio));
}

function repairAllEquipped() {
    const hero = getActiveHero();
    if (!hero) return;
    let totalCost = 0;
    Object.values(hero.equipment).forEach(eq => { totalCost += getRepairCost(eq); });
    if (totalCost === 0) { showToast('Todo tu equipo está al 100% de durabilidad.', 'info'); return; }
    if (gameState.resources.gold < totalCost) { showToast(`Necesitas ${totalCost} 🪙 para reparar.`, 'error'); return; }
    gameState.resources.gold -= totalCost;
    Object.values(hero.equipment).forEach(eq => { if (eq && eq.dur != null) eq.dur = eq.maxDur; });
    saveGame();
    refreshAllUI();
    showToast(`Equipo reparado por -${totalCost} 🪙`, 'success');
}
