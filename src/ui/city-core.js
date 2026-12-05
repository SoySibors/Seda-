/* src/ui/city-core.js — UI de ciudad: pestañas, refresco general, barras de skills, stats */

/* ============================================================================
   6. RENDERIZADO DE INTERFAZ DE CIUDAD
   ============================================================================ */

function switchMainTab(tab) {
    uiState.activeTab = tab;
    document.querySelectorAll('.tab-section').forEach(s => s.classList.add('hidden'));
    document.getElementById(`tab-view-${tab}`).classList.remove('hidden');
    document.querySelectorAll('.bnav-btn').forEach(b => {
        b.className = 'bnav-btn flex flex-col items-center justify-center py-1.5 rounded-xl text-stone-400';
    });
    document.getElementById(`nav-${tab}`).className = 'bnav-btn flex flex-col items-center justify-center py-1.5 rounded-xl text-amber-400 bg-amber-500/10';
    refreshAllUI();
}

function switchCitySubTab(sub) {
    uiState.citySubTab = sub;
    ['inv', 'storage', 'shop', 'stable', 'jobs'].forEach(k => {
        document.getElementById(`city-view-${k}`).classList.toggle('hidden', k !== sub);
        document.getElementById(`city-sub-${k}`).className = k === sub
            ? 'py-2 rounded-lg text-[10px] font-bold bg-amber-600 text-stone-950'
            : 'py-2 rounded-lg text-[10px] font-bold text-stone-400';
    });
    refreshAllUI();
}

function refreshAllUI() {
    if (!gameState) return;
    const hero = getActiveHero();
    if (!hero) return;

    document.getElementById('res-gold').textContent = gameState.resources.gold;
    document.getElementById('res-sp').textContent = hero.sp;
    document.getElementById('res-ess').textContent = gameState.resources.essences;
    document.getElementById('top-hero-name').textContent = `${hero.name} (Nv.${hero.level})`;
    document.getElementById('top-hero-avatar').innerHTML = renderPortraitSVG(hero.raceId, 28);

    const stats = computeHeroStats(hero);
    const race = HERO_RACES.find(r => r.id === hero.raceId) || HERO_RACES[0];
    const job = BASE_JOBS.find(j => j.id === hero.jobBonus.jobId);
    const aff = AFFINITIES.find(a => a.id === hero.affinityBonus.affId);
    const expNeed = getExpForLevel(hero.level);

    // 1. Ficha Héroe
    document.getElementById('hero-summary-card').innerHTML = `
        <div class="flex items-center gap-3">
            ${renderPortraitSVG(hero.raceId, 62)}
            <div class="flex-1 min-w-0">
                <div class="flex justify-between items-center">
                    <h2 class="text-base font-bold text-amber-300 truncate">${hero.name}</h2>
                    <span class="text-xs text-amber-400 font-bold">${'★'.repeat(hero.stars)}</span>
                </div>
                <p class="text-[11px] text-stone-400">${race.name} • Nv.<b>${hero.level}</b>/80 (${hero.exp}/${expNeed} EXP)</p>
                <div class="flex flex-wrap gap-1 mt-1">
                    <span class="text-[10px] bg-stone-950 border border-stone-800 px-1.5 py-0.5 rounded ${job.color}">${job.icon} ${job.name} +${hero.jobBonus.pct}%</span>
                    <span class="text-[10px] bg-stone-950 border border-stone-800 px-1.5 py-0.5 rounded text-amber-300">✨ ${aff.name} +${hero.affinityBonus.pct}%</span>
                </div>
            </div>
        </div>
        <div class="grid grid-cols-4 gap-1.5 pt-2 border-t border-stone-800 text-center text-[10px]">
            <div class="bg-stone-950 p-1.5 rounded-lg"><span class="text-stone-400 block text-[8px]">HP / MP</span><b class="text-red-300">${stats.maxHp}</b>/<b class="text-sky-300">${stats.maxMp}</b></div>
            <div class="bg-stone-950 p-1.5 rounded-lg"><span class="text-stone-400 block text-[8px]">FÍSICO / PREC</span><b class="text-amber-200">${stats.physAtk}</b> <span class="text-stone-400">(${stats.accuracyPct}%)</span></div>
            <div class="bg-stone-950 p-1.5 rounded-lg"><span class="text-stone-400 block text-[8px]">MÁGICO</span><b class="text-purple-300">${stats.magAtk}</b></div>
            <div class="bg-stone-950 p-1.5 rounded-lg"><span class="text-stone-400 block text-[8px]">DEF P / M</span><b class="text-emerald-300">${stats.physDef}/${stats.magDef}</b></div>
        </div>
        <div class="flex items-center justify-between pt-1">
            <span class="text-[11px] text-stone-400">Estrellas: <b class="text-amber-400">${hero.stars}/5★</b> (Req. 1 🌟 Esencia)</span>
            ${hero.stars < 5 ? `<button type="button" onclick="ascendHeroStar()" class="px-2.5 py-1 rounded-lg bg-amber-600 text-stone-950 font-bold text-[11px]">⭐ Subir Estrella</button>` : `<span class="text-xs text-emerald-400 font-bold">Máx</span>`}
        </div>
    `;

    // 2. Stats STR / INT
    document.getElementById('hero-stats-card').innerHTML = `
        <div class="flex items-center justify-between">
            <h3 class="text-xs font-bold uppercase text-amber-400">Atributos (STR / INT)</h3>
            <span class="text-xs font-bold ${hero.statPoints > 0 ? 'text-emerald-400 animate-pulse' : 'text-stone-500'}">Disponibles: ${hero.statPoints}</span>
        </div>
        <div class="grid grid-cols-2 gap-2">
            <div class="bg-stone-950 border border-stone-800 rounded-xl p-2.5 flex items-center justify-between">
                <div><span class="text-xs font-bold text-red-400 block">STR: ${hero.stats.str}</span><span class="text-[10px] text-stone-400">Físico / HP</span></div>
                <button type="button" onclick="addHeroStat('str')" ${hero.statPoints <= 0 ? 'disabled' : ''} class="w-8 h-8 rounded-lg font-bold ${hero.statPoints > 0 ? 'bg-amber-600 text-stone-950' : 'bg-stone-800 text-stone-600'}">+</button>
            </div>
            <div class="bg-stone-950 border border-stone-800 rounded-xl p-2.5 flex items-center justify-between">
                <div><span class="text-xs font-bold text-sky-400 block">INT: ${hero.stats.int}</span><span class="text-[10px] text-stone-400">Mágico / MP</span></div>
                <button type="button" onclick="addHeroStat('int')" ${hero.statPoints <= 0 ? 'disabled' : ''} class="w-8 h-8 rounded-lg font-bold ${hero.statPoints > 0 ? 'bg-amber-600 text-stone-950' : 'bg-stone-800 text-stone-600'}">+</button>
            </div>
        </div>
    `;

    // 3. Equipo de 11 Slots + Durabilidad
    const slotOrder = [
        { k: 'weapon', l: 'Arma' }, { k: 'shield', l: 'Escudo' },
        { k: 'head', l: 'Casco' }, { k: 'chest', l: 'Pechera' }, { k: 'shoulder', l: 'Hombreras' },
        { k: 'hands', l: 'Guantes' }, { k: 'legs', l: 'Pantalones' }, { k: 'feet', l: 'Botas' },
        { k: 'necklace', l: 'Collar' }, { k: 'earring', l: 'Pendientes' }, { k: 'ring1', l: 'Anillo 1' }, { k: 'ring2', l: 'Anillo 2' }
    ];
    let repairTotal = 0;
    Object.values(hero.equipment).forEach(eq => { repairTotal += getRepairCost(eq); });

    document.getElementById('hero-equip-card').innerHTML = `
        <div class="flex items-center justify-between">
            <h3 class="text-xs font-bold uppercase text-amber-400">Equipo (11 Slots + Escudo)</h3>
            <button type="button" onclick="repairAllEquipped()" class="px-2.5 py-1 rounded-lg bg-stone-800 border border-amber-500/40 text-[10px] font-bold text-amber-300">
                🔨 Reparar Todo (${repairTotal} 🪙)
            </button>
        </div>
        <div class="grid grid-cols-3 gap-1.5">
            ${slotOrder.map(s => {
                const eq = hero.equipment[s.k];
                if (!eq) return `<div class="p-2 rounded-xl bg-stone-950/60 border border-stone-800 text-[10px] text-stone-600 text-center">${s.l}<br>Vacío</div>`;
                const tpl = ITEM_TEMPLATES[eq.templateId];
                const seal = SEALS[eq.seal || 'normal'];
                const broken = tpl.hasDurability && eq.dur <= 0;
                return `
                <button type="button" onclick="unequipSlot('${s.k}')" class="p-2 rounded-xl bg-stone-950 border ${broken ? 'border-red-500' : 'border-stone-800'} ${seal.css} text-left">
                    <div class="flex justify-between text-[9px] font-bold">
                        <span class="${seal.color} truncate">${tpl.icon} ${tpl.name}</span>
                        ${eq.plus > 0 ? `<span class="text-purple-400">+${eq.plus}</span>` : ''}
                    </div>
                    <div class="text-[8px] text-stone-400 mt-0.5 flex justify-between">
                        <span>${eq.qual?.stat1 ?? 0}%</span>
                        ${tpl.hasDurability ? `<span class="${broken ? 'text-red-400 font-bold' : ''}">Dur:${Math.ceil(eq.dur)}%</span>` : '<span>∞</span>'}
                    </div>
                </button>`;
            }).join('')}
        </div>
    `;

    // 4. Configuración de las 2 Barras (6 Ataques + 6 Imbue/Bufos)
    document.getElementById('hero-skillbars-card').innerHTML = `
        <h3 class="text-xs font-bold uppercase text-amber-400">Barras de Combate (6 Ataques + 6 Imbue/Bufos)</h3>
        <div class="space-y-2">
            <div>
                <span class="text-[10px] font-bold text-red-300 block mb-1">Barra 1: 6 Slots de Ataques Activos</span>
                <div class="grid grid-cols-6 gap-1">
                    ${[0,1,2,3,4,5].map(i => renderConfigSlotBtn('atkSlots', i, hero)).join('')}
                </div>
            </div>
            <div>
                <span class="text-[10px] font-bold text-sky-300 block mb-1">Barra 2: 6 Slots de Imbue y Bufos</span>
                <div class="grid grid-cols-6 gap-1">
                    ${[0,1,2,3,4,5].map(i => renderConfigSlotBtn('bufSlots', i, hero)).join('')}
                </div>
            </div>
        </div>
    `;

    renderMasteryTab(hero);
    renderCitySubViews(hero);
    renderWorldTab(hero);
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
    closeAppModal();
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
