/* src/systems/contracts.js — Contratos de cacería y teletransporte entre ciudades */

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

// Teletransporte: te lleva a la plaza de otra ciudad dentro del mundo abierto
function teleportCity(targetId, cost) {
    if (!world) return;
    if (gameState.merchantQuest) { showToast('🚫 Portales bloqueados durante la ruta de Comerciante.', 'error'); return; }
    if (gameState.resources.gold < cost) { showToast(`Necesitas ${cost} 🪙.`, 'error'); return; }
    const c = CITIES[targetId];
    gameState.resources.gold -= cost;
    world.player.x = c.spawn.x; world.player.y = c.spawn.y;
    world.botCenter = { x: c.spawn.x, y: c.spawn.y };
    world.target = null; world.projectiles.length = 0;
    world.hero.lastCity = targetId;
    world.hero.pos = { x: c.spawn.x, y: c.spawn.y };
    saveGame();
    closePanel();
    refreshAllUI();
    showToast(`🌀 Teletransportado a ${c.name}`, 'success');
}
