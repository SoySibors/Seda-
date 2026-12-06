/* src/systems/crafting.js — Oficios: taller, alquimia, comerciante y engarce D8 */

function workshopRerollStats() {
    const hero = getActiveHero();
    const eq = hero?.equipment[uiState.workshopSlot];
    if (!eq) return;
    const tpl = ITEM_TEMPLATES[eq.templateId];
    const mt = matTypeOfTpl(tpl);
    const mid = 'mineral_' + mt.id;
    const reqMinerals = tpl.degree;
    const goldCost = tpl.degree * 65;

    if (getInvCount(mid) < reqMinerals || gameState.resources.gold < goldCost) {
        showToast(`Requiere ${reqMinerals} ${ITEM_TEMPLATES[mid].name} y ${goldCost} 🪙.`, 'error');
        return;
    }
    consumeInvItem(mid, reqMinerals);
    gameState.resources.gold -= goldCost;

    const workerPct = getWorkerBonusPct('workshop');
    const successRate = Math.min(0.98, Math.max(0.55, 0.98 - tpl.degree * 0.04 + workerPct * 0.005));
    if (Math.random() <= successRate) {
        ['stat1', 'stat2', 'stat3'].forEach(k => {
            if (eq.lockedStat !== k) eq.qual[k] = Math.floor(Math.random() * 101);
        });
        showToast(`🔨 ¡Taller exitoso! Nuevos %: ${eq.qual.stat1}% / ${eq.qual.stat2}%`, 'success');
    } else {
        showToast('💥 El intento de Taller falló; se conservaron las stats actuales.', 'error');
    }
    saveGame();
    refreshAllUI();
}

function workshopLockStat(statKey) {
    const hero = getActiveHero();
    const eq = hero?.equipment[uiState.workshopSlot];
    if (!eq || eq.lockedStat) return;
    if (!consumeInvItem('lock_stone', 1)) {
        showToast('Necesitas 1 🔒 Piedra de Sello Taller.', 'error');
        return;
    }
    eq.lockedStat = statKey;
    saveGame();
    refreshAllUI();
    showToast(`🔒 Estadística ${statKey} sellada permanentemente.`, 'success');
}

// 2. ALQUIMIA: Tabla +1/+2 100%, +3 80%, +4 60%, +5 40%... + Blues
function getAlchemyPlusChance(curPlus) {
    const table = [1.0, 1.0, 0.80, 0.60, 0.40, 0.25, 0.15, 0.08, 0.04];
    const base = table[Math.min(table.length - 1, curPlus)];
    if (base >= 1.0) return 1.0;
    const workerPct = getWorkerBonusPct('alchemy');
    const boosted = base + (workerPct / 100) * 0.28;
    // Nunca garantiza 100% desde +5 (curPlus >= 4) en adelante
    const cap = curPlus >= 4 ? 0.85 : 0.96;
    return Math.min(cap, boosted);
}

function alchemyUpgradePlus() {
    const hero = getActiveHero();
    const eq = hero?.equipment[uiState.alchemySlot];
    if (!eq) return;
    const tpl = ITEM_TEMPLATES[eq.templateId];
    const eid = 'elixir_' + matTypeOfTpl(tpl).id;
    const reqElixirs = tpl.degree;
    const goldCost = tpl.degree * 90;

    if (getInvCount(eid) < reqElixirs || gameState.resources.gold < goldCost) {
        showToast(`Requiere ${reqElixirs} ${ITEM_TEMPLATES[eid].name} y ${goldCost} 🪙.`, 'error');
        return;
    }
    consumeInvItem(eid, reqElixirs);
    gameState.resources.gold -= goldCost;

    const chance = getAlchemyPlusChance(eq.plus);
    if (Math.random() <= chance) {
        eq.plus += 1;
        showToast(`⚗️ ¡Éxito! Encantado a +${eq.plus}`, 'success');
    } else {
        eq.plus = 0;
        showToast('💀 ¡Alquimia fallida! El ítem volvió a +0.', 'error');
    }
    saveGame();
    refreshAllUI();
}

function alchemyRollBlues() {
    const hero = getActiveHero();
    const eq = hero?.equipment[uiState.alchemySlot];
    if (!eq) return;
    const tpl = ITEM_TEMPLATES[eq.templateId];
    const stat = uiState.blueStat || 'str';
    const stoneId = 'blue_' + stat;
    const reqStones = Math.ceil(tpl.degree / 2);
    const goldCost = tpl.degree * 75;

    if (getInvCount(stoneId) < reqStones || gameState.resources.gold < goldCost) {
        showToast(`Requiere ${reqStones} ${ITEM_TEMPLATES[stoneId].name} y ${goldCost} 🪙.`, 'error');
        return;
    }
    consumeInvItem(stoneId, reqStones);
    gameState.resources.gold -= goldCost;

    const workerPct = getWorkerBonusPct('alchemy');
    const chance = Math.min(0.95, 0.72 + workerPct * 0.005);
    if (Math.random() <= chance) {
        const scale = tpl.degree * (stat === 'hp' || stat === 'mp' ? 35 : stat === 'crit' ? 1.5 : 3);
        const val = Math.max(1, Math.round(scale * (0.6 + Math.random() * 0.6)));
        eq.blues = eq.blues || [];
        const ex = eq.blues.find(b => b.type === stat);
        if (ex) ex.val = val;                                   // ya tenía esa línea: la re-rolea
        else if (eq.blues.length < 3) eq.blues.push({ type: stat, val });
        else eq.blues[Math.floor(Math.random() * 3)] = { type: stat, val }; // 3 líneas llenas: reemplaza una al azar
        showToast(`💠 ¡Línea azul grabada: +${val} ${stat.toUpperCase()}!`, 'success');
    } else {
        showToast('💥 Falló el grabado de Blues.', 'error');
    }
    saveGame();
    refreshAllUI();
}

// 3. COMERCIANTE: Ruta de Mercancía con Pet de Transporte (bloquea portales TP)
function startMerchantRun() {
    const hero = getActiveHero();
    if (!hero) return;
    if (!hero.pets.transport || hero.pets.transport.dead) {
        showToast('Activa un Pet de Transporte vivo en el Establo para iniciar ruta.', 'error');
        return;
    }
    const fromCity = (typeof PANEL !== 'undefined' && PANEL && PANEL.cityId) || getHeroCityId();
    const toCity = fromCity === 'north' ? 'center' : fromCity === 'center' ? 'south' : 'center';
    const baseReward = fromCity === 'center' || toCity === 'south' ? 1400 : 650;
    gameState.merchantQuest = { fromCity, toCity, baseReward, arrived: false };
    saveGame();
    refreshAllUI();
    showToast(`🐪 Ruta iniciada hacia ${CITIES[toCity].name}. ¡Sin portales TP!`, 'success');
}

function claimMerchantRun() {
    const mq = gameState.merchantQuest;
    if (!mq || !mq.arrived) return;
    const bonusPct = getWorkerBonusPct('merchant');
    const totalGold = Math.round(mq.baseReward * (1 + bonusPct / 100));
    gameState.resources.gold += totalGold;
    addItemToContainer(gameState.inventory, MAX_INVENTORY_SLOTS, { templateId: 'mineral_' + MAT_TYPES[Math.floor(Math.random() * 4)].id, qty: 2 });
    gameState.merchantQuest = null;
    saveGame();
    refreshAllUI();
    showToast(`🐪 ¡Entrega completada! +${totalGold} 🪙 (+${bonusPct}% bono) y +2 Minerales.`, 'success');
}

// 4. ENGARCE D8 (Desbloqueado al Nv. 71+)
const SOCKET_POOLS = {
    weapon: [{ stat: 'bossDmg', base: 6 }, { stat: 'lifesteal', base: 2 }, { stat: 'cdr', base: 4 }],
    shield: [{ stat: 'block', base: 4 },   { stat: 'defPct', base: 5 },    { stat: 'hpPct', base: 4 }],
    armor:  [{ stat: 'defPct', base: 5 },  { stat: 'hpPct', base: 4 },     { stat: 'mpRed', base: 5 }],
    acc:    [{ stat: 'critS', base: 3 },   { stat: 'spdPct', base: 3 },    { stat: 'cdr', base: 3 }]
};
const SOCKET_LABELS = { bossDmg: 'Daño a Jefes', lifesteal: 'Robo de Vida', cdr: 'Enfriamiento', block: 'Bloqueo', defPct: 'Defensa', hpPct: 'HP', mpRed: 'Costo MP', critS: 'Crítico', spdPct: 'Velocidad' };

function socketD8Item() {
    const hero = getActiveHero();
    const slot = uiState.socketSlot || 'weapon';
    const eq = hero?.equipment[slot];
    if (!eq || ITEM_TEMPLATES[eq.templateId].degree < 8) {
        showToast('Elige una pieza Grado 8 (Nv. 71+) para engarzar.', 'error');
        return;
    }
    const mt = matTypeOfTpl(ITEM_TEMPLATES[eq.templateId]);
    if (!consumeInvItem('talisman_' + mt.id, 1)) {
        showToast(`Necesitas 1 🔮 ${ITEM_TEMPLATES['talisman_' + mt.id].name} (drop de mobs Nv. 71+).`, 'error');
        return;
    }
    const workerPct = getWorkerBonusPct('socketing');
    const chance = Math.min(0.92, 0.55 + workerPct * 0.008);
    if (Math.random() <= chance) {
        const r = Math.random();
        const tier = r < 0.15 ? 'Alto' : r < 0.50 ? 'Medio' : 'Bajo';
        const mult = tier === 'Alto' ? 3 : tier === 'Medio' ? 2 : 1;
        const pool = SOCKET_POOLS[mt.id];
        const pick = pool[Math.floor(Math.random() * pool.length)];
        eq.socket = { tier, stat: pick.stat, val: pick.base * mult };
        showToast(`🔮 ¡Socket engarzado! Rango ${tier} (+${eq.socket.val}% ${SOCKET_LABELS[pick.stat]})`, 'success');
    } else {
        showToast('💥 El Talismán D8 se quebró al intentar engarzar.', 'error');
    }
    saveGame();
    refreshAllUI();
}
