/* src/ui/hero-actions.js — Acciones del héroe y refresco general de la interfaz */

// Actualiza el HUD de recursos, recalcula stats del mundo y redibuja el panel abierto (si hay uno)
function refreshAllUI() {
    if (!gameState) return;
    const hero = getActiveHero();
    if (!hero) return;
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set('res-gold', gameState.resources.gold); set('res-sp', hero.sp); set('res-ess', gameState.resources.essences);
    if (typeof world !== 'undefined' && world && world.active) { rebuildWorldStats(); renderBottomSkillSlots(); }
    if (typeof PANEL !== 'undefined' && PANEL) renderPanel();
}

function renderConfigSlotBtn(barKey, idx, hero) {
    const skId = hero[barKey][idx];
    const info = skId ? findSkillInfo(skId) : null;
    if (!info) {
        return `<button type="button" onclick="openBarSlotPicker('${barKey}', ${idx})" class="p-2 rounded-xl bg-stone-950 border border-dashed border-stone-700 text-center text-[10px] text-stone-500">+<br>#${idx+1}</button>`;
    }
    const chk = isSkillAllowedWithWeapon(hero, info.branch);
    return `
    <button type="button" onclick="openBarSlotPicker('${barKey}', ${idx})" class="p-2 rounded-xl bg-stone-950 border ${chk.ok ? 'border-amber-500/40' : 'border-rose-500'} text-center">
        <span class="text-sm block">${info.branch.icon}</span>
        <span class="text-[8px] text-stone-200 truncate block">${info.skill.name.split(' ')[0]}</span>
    </button>`;
}

function openBarSlotPicker(barKey, idx) {
    if (typeof PANEL !== 'undefined' && PANEL && PANEL.id === 'masteries') { panelSub({ type: 'slot', barKey, idx }); return; }
    const hero = getActiveHero();
    if (!hero) return;
    const reqBar = barKey === 'atkSlots' ? 'atk' : 'buf';
    const list = [];
    Object.values(MASTERY_BRANCHES).forEach(b => {
        b.skills.forEach(sk => {
            if (sk.bar === reqBar && (hero.skills[sk.id] || 0) > 0) list.push({ branch: b, skill: sk, rank: hero.skills[sk.id] });
        });
    });

    openAppModal(`Asignar ${reqBar === 'atk' ? 'Ataque' : 'Imbue/Bufo'} #${idx + 1}`, `
        <div class="space-y-2 text-xs">
            ${hero[barKey][idx] ? `<button type="button" onclick="setBarSlot('${barKey}', ${idx}, null)" class="w-full py-2 rounded-xl bg-red-950 text-red-200 font-bold">Vaciar Slot</button>` : ''}
            ${list.length === 0 ? `<p class="text-stone-400 text-center py-4">Aprende habilidades de este tipo en <b>Maestrías</b>.</p>` : list.map(it => `
                <button type="button" onclick="setBarSlot('${barKey}', ${idx}, '${it.skill.id}')" class="w-full p-2.5 rounded-xl bg-stone-950 border border-stone-800 flex items-center justify-between text-left">
                    <span>${it.branch.icon} <b>${it.skill.name}</b> (Rango ${it.rank})</span>
                    <span class="text-emerald-400 font-bold">Equipar</span>
                </button>
            `).join('')}
        </div>
    `);
}

function setBarSlot(barKey, idx, skId) {
    const hero = getActiveHero();
    if (!hero) return;
    if (skId) {
        const dup = hero[barKey].indexOf(skId);
        if (dup !== -1) hero[barKey][dup] = null;
    }
    hero[barKey][idx] = skId;
    saveGame();
    panelBack();
    refreshAllUI();
}

function addHeroStat(k) {
    const h = getActiveHero();
    if (!h || h.statPoints <= 0) return;
    h.stats[k] += 1;
    h.statPoints -= 1;
    saveGame();
    refreshAllUI();
}

function ascendHeroStar() {
    const h = getActiveHero();
    if (!h || h.stars >= 5) return;
    if (gameState.resources.essences <= 0) {
        showToast('Necesitas 1 🌟 Esencia de Estrella (sacrifica un discípulo en Selección).', 'error');
        return;
    }
    gameState.resources.essences -= 1;
    h.stars += 1;
    saveGame();
    refreshAllUI();
    showToast(`¡${h.name} subió a ${h.stars}★!`, 'success');
}

function unequipSlot(slotKey) {
    const h = getActiveHero();
    const eq = h?.equipment[slotKey];
    if (!eq) return;
    if (!addItemToContainer(gameState.inventory, MAX_INVENTORY_SLOTS, eq)) {
        showToast('Bolsa llena (60/60).', 'error');
        return;
    }
    h.equipment[slotKey] = null;
    saveGame();
    refreshAllUI();
}
