/* src/world/combat-hud.js — Daño al jugador, revivir, HUD y regreso a la ciudad */

function applyDamageToPlayer(rawDmg, debuff) {
    const w = world;
    const p = w.player;
    if (w.channelingReturn > 0) {
        w.channelingReturn = 0;
        document.getElementById('channel-bar-box').classList.add('hidden');
    }

    // Bloqueo con Escudo
    if (w.stats.bonusBlock > 0 && Math.random() * 100 < w.stats.bonusBlock) {
        addWorldText(p.x, p.y - 22, '🛡️ ¡Bloqueado!', '#38bdf8');
        return;
    }

    let inc = Math.max(2, rawDmg - w.stats.physDef * 0.45 - w.stats.absorb);
    inc *= (1 - (w.stats.dmgRed || 0));
    if ((w.stats.mpShield || 0) > 0 && p.mp > 10) {
        const ab = inc * w.stats.mpShield;
        p.mp = Math.max(0, p.mp - ab);
        inc -= ab;
    }

    const final = Math.max(1, Math.floor(inc));
    p.hp -= final;
    addWorldText(p.x, p.y - 18, `-${final}`, '#ef4444');

    // Desgaste leve en una pieza de armadura al recibir golpe
    const armKeys = ['head','chest','shoulder','hands','legs','feet'].filter(k => w.hero.equipment[k] && w.hero.equipment[k].dur > 0);
    if (armKeys.length) {
        const rk = armKeys[Math.floor(Math.random() * armKeys.length)];
        w.hero.equipment[rk].dur = Math.max(0, w.hero.equipment[rk].dur - 0.06);
    }

    if (debuff) {
        if (debuff === 'burn') p.debuffs.burn = 5.0;
        if (debuff === 'slow') p.debuffs.slow = 4.0;
        if (debuff === 'shock') p.debuffs.shock = 4.5;
        if (debuff === 'poison') p.debuffs.poison = 6.0;
        if (debuff === 'stun') { p.debuffs.stun = 1.4; addWorldText(p.x, p.y - 30, '💫 ¡STUN!', '#fde047'); }
        if (debuff === 'knockdown') { p.debuffs.knockdown = 1.5; addWorldText(p.x, p.y - 30, '💥 ¡DERRIBADO!', '#fb7185'); }
    }

    if (p.hp <= 0) {
        p.hp = 0;
        w.dead = true;
        w.hero.pos = null;   // si cierras el juego muerto, reaparecerás en la ciudad
        saveGame();
        const phx = getInvCount('phoenix_feather');
        document.getElementById('death-phx-qty').textContent = phx;
        const btn = document.getElementById('btn-phoenix-revive');
        btn.disabled = phx <= 0;
        const ov = document.getElementById('death-overlay');
        ov.classList.remove('hidden');
        ov.classList.add('flex');
    }
}

function usePhoenixRevive() {
    if (!world || !world.dead || !consumeInvItem('phoenix_feather', 1)) return;
    world.dead = false;
    world.player.hp = world.player.maxHp;
    world.player.mp = world.player.maxMp;
    document.getElementById('death-overlay').classList.add('hidden');
    document.getElementById('death-overlay').classList.remove('flex');
}

const DEBUFF_ICONS = { freeze: '❄️', slow: '🐌', burn: '🔥', stun: '💫', shock: '⚡', bleed: '🩸', decay: '☠️', knock: '💥' };

function updateTargetHUD() {
    const el = document.getElementById('hud-target');
    const t = world.target;
    if (!t || t.hp <= 0) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    const name = t.isLegend ? `🐉 ${t.name}` : (t.mobName || 'Monstruo');
    const tag = t.isLegend ? 'LEGEND' : t.variant === 'giant' ? 'GIANT' : t.variant === 'champion' ? 'CHAMPION' : '';
    const tagCol = t.isLegend ? 'text-rose-300' : t.variant === 'giant' ? 'text-orange-300' : 'text-amber-300';
    const pct = Math.max(0, t.hp / t.maxHp * 100);
    const diff = t.level - world.hero.level;
    const lvCol = diff >= 3 ? 'text-red-400' : diff >= 1 ? 'text-orange-300' : diff <= -5 ? 'text-stone-500' : 'text-emerald-300';
    const debs = Object.entries(t.debuffs).filter(([k, v]) => v > 0)
        .map(([k, v]) => `<span class="px-1 rounded bg-red-950/90 border border-red-400/50 text-[8px] font-bold text-red-200">${DEBUFF_ICONS[k] || k} ${v.toFixed(1)}s</span>`).join('');
    const traits = [t.archetype === 'ranged' ? '🏹 Distancia' : '', t.spd > 110 && !t.isLegend ? '💨 Rápido' : ''].filter(Boolean)
        .map(x => `<span class="px-1 rounded bg-stone-800/90 border border-stone-600 text-[8px] font-bold text-stone-300">${x}</span>`).join('');
    el.innerHTML = `
        <div class="flex items-center justify-between gap-1 text-[10px] font-bold">
            <span class="text-stone-100 truncate">${name}</span>
            <span class="${lvCol} shrink-0">Nv.${t.level}</span>
        </div>
        ${tag ? `<div class="text-[8px] font-extrabold ${tagCol}">${tag}</div>` : ''}
        <div class="h-2 bg-stone-900 rounded-full overflow-hidden mt-0.5"><div class="h-full ${t.isLegend ? 'bg-rose-500' : 'bg-red-500'}" style="width:${pct}%"></div></div>
        <div class="flex justify-between text-[8px] font-bold text-red-200"><span>${Math.ceil(t.hp)}/${t.maxHp}</span><span>${pct.toFixed(0)}%</span></div>
        <div class="flex flex-wrap gap-1 mt-0.5">${traits}${debs}</div>`;
}

function updateContractHUD() {
    const el = document.getElementById('hud-contracts');
    const cs = gameState.contracts || {};
    const ids = Object.keys(cs);
    if (!ids.length) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    el.innerHTML = ids.map(id => {
        const c = HUNTING_CONTRACTS.find(x => x.id === id);
        if (!c) return '';
        const k = Math.min(cs[id].kills, c.target), done = k >= c.target;
        return `<div class="text-[9px] font-bold ${done ? 'text-emerald-300' : 'text-amber-200'} flex justify-between gap-1"><span class="truncate">📜 ${c.title}</span><span class="shrink-0">${done ? '✔' : k + '/' + c.target}</span></div>
            <div class="h-1 bg-stone-900 rounded overflow-hidden mb-0.5"><div class="h-full ${done ? 'bg-emerald-400' : 'bg-amber-500'}" style="width:${k / c.target * 100}%"></div></div>`;
    }).join('');
}

function updateAlertsHUD() {
    const h = world.hero, chips = [];
    let minDur = 100;
    Object.values(h.equipment).forEach(it => {
        if (it && ITEM_TEMPLATES[it.templateId].hasDurability) minDur = Math.min(minDur, it.maxDur ? it.dur / it.maxDur * 100 : it.dur);
    });
    if (minDur <= 25) chips.push(`<span class="px-1.5 py-0.5 rounded bg-orange-950/95 border border-orange-400/60 text-[8px] font-bold text-orange-200">🔧 Repara en ciudad (${Math.ceil(minDur)}%)</span>`);
    if (gameState.inventory.length >= MAX_INVENTORY_SLOTS) chips.push(`<span class="px-1.5 py-0.5 rounded bg-stone-800/95 border border-stone-500 text-[8px] font-bold text-stone-200">🎒 Bolsa llena</span>`);
    if (getInvCount('pot_hp_s') + getInvCount('pot_hp_m') + getInvCount('pot_hp_l') === 0) chips.push(`<span class="px-1.5 py-0.5 rounded bg-red-950/95 border border-red-400/60 text-[8px] font-bold text-red-200">❤️ Sin pociones</span>`);
    document.getElementById('hud-alerts').innerHTML = chips.join('');
}

function updateCombatHUD(zInfo) {
    const w = world;
    const p = w.player;
    const need = getExpForLevel(w.hero.level);

    document.getElementById('hud-hero-lvl').textContent = `Nv.${w.hero.level}`;
    document.getElementById('c-hp-txt').textContent = `${Math.ceil(p.hp)}/${p.maxHp}`;
    document.getElementById('c-hp-bar').style.width = `${Math.max(0, (p.hp / p.maxHp) * 100)}%`;
    document.getElementById('c-mp-txt').textContent = `${Math.ceil(p.mp)}/${p.maxMp}`;
    document.getElementById('c-mp-bar').style.width = `${Math.max(0, (p.mp / p.maxMp) * 100)}%`;
    document.getElementById('c-exp-bar').style.width = `${Math.min(100, (w.hero.exp / need) * 100)}%`;

    // Bufos arriba a la izquierda
    const fmtDur = s => s >= 60 ? `${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}` : `${s.toFixed(0)}s`;
    const activeBuffs = [];
    if (w.imbue) activeBuffs.push(`✨${fmtDur(w.imbue.rem)}`);
    Object.entries(w.buffs).forEach(([k, v]) => { if (v > 0) activeBuffs.push(`🛡️${fmtDur(v)}`); });
    document.getElementById('hud-buffs-row').innerHTML = activeBuffs.map(b => `<span class="px-1.5 py-0.5 rounded bg-sky-950/90 border border-sky-400/50 text-[8px] font-bold text-sky-200">${b}</span>`).join('');

    // Debuffs debajo de los bufos
    const activeDebs = [];
    Object.entries(p.debuffs).forEach(([k, v]) => { if (v > 0) activeDebs.push(`${k.toUpperCase()} ${v.toFixed(1)}s`); });
    document.getElementById('hud-debuffs-row').innerHTML = activeDebs.map(d => `<span class="px-1.5 py-0.5 rounded bg-red-950/95 border border-red-400/60 text-[8px] font-bold text-red-200">⚠️${d}</span>`).join('');

    // Coordenadas y zona
    document.getElementById('hud-coords').textContent = `X:${Math.floor(p.x / TILE_SIZE)} Y:${Math.floor(p.y / TILE_SIZE)}`;
    document.getElementById('hud-zone-tag').textContent = zInfo.safe ? '🛡️ Safe Zone' : `${zInfo.name} (${zInfo.minLvl}–${zInfo.maxLvl})`;

    // Barras de Pets debajo del minimapa
    let petHtml = '';
    if (w.hero.pets.transport) {
        const tp = w.hero.pets.transport;
        petHtml += `<div class="bg-stone-950/85 border border-stone-800 rounded px-1.5 py-0.5 text-[8px]">
            <div class="flex justify-between text-amber-300 font-bold"><span>🐪 Transp.</span><span>${tp.dead ? '💀' : Math.ceil(tp.hp)}</span></div>
            <div class="h-1 bg-stone-900 rounded overflow-hidden"><div class="h-full bg-amber-400" style="width:${tp.dead ? 0 : (tp.hp/tp.maxHp)*100}%"></div></div>
        </div>`;
    }
    if (w.hero.pets.attack) {
        const ap = w.hero.pets.attack;
        petHtml += `<div class="bg-stone-950/85 border border-stone-800 rounded px-1.5 py-0.5 text-[8px] space-y-0.5">
            <div class="flex justify-between text-red-300 font-bold"><span>🐅 Ataque</span><span>${ap.dead ? '💀' : Math.ceil(ap.hp)}</span></div>
            <div class="h-1 bg-stone-900 rounded overflow-hidden"><div class="h-full bg-red-500" style="width:${ap.dead ? 0 : (ap.hp/ap.maxHp)*100}%"></div></div>
            <div class="h-1 bg-stone-900 rounded overflow-hidden"><div class="h-full bg-emerald-400" style="width:${ap.dead ? 0 : ap.energy}%"></div></div>
        </div>`;
    }
    document.getElementById('hud-pets-bars').innerHTML = petHtml;

    // Contadores rápidos
    document.getElementById('q-hp').textContent = getInvCount('pot_hp_s') + getInvCount('pot_hp_m') + getInvCount('pot_hp_l');
    document.getElementById('q-mp').textContent = getInvCount('pot_mp_s') + getInvCount('pot_mp_m') + getInvCount('pot_mp_l');
    document.getElementById('q-ps').textContent = getInvCount('pill_s');
    document.getElementById('q-pm').textContent = getInvCount('pill_m');
    document.getElementById('q-pl').textContent = getInvCount('pill_l');
    document.getElementById('q-php').textContent = getInvCount('pet_heal');
    document.getElementById('q-pfd').textContent = getInvCount('pet_food');
    document.getElementById('q-ret').textContent = getInvCount('return_scroll');

    const nowT = performance.now();
    if (!w._hudT || nowT - w._hudT > 120) { w._hudT = nowT; updateTargetHUD(); updateContractHUD(); updateAlertsHUD(); }

    const botBtn = document.getElementById('c-btn-bot');
    botBtn.textContent = gameState.miniBotConfig.enabled ? `🤖 Bot (${gameState.miniBotConfig.radiusTiles}c)` : '🤖 Bot: OFF';
    botBtn.className = gameState.miniBotConfig.enabled
        ? 'px-2.5 py-1.5 rounded-lg bg-emerald-600 text-stone-950 font-extrabold text-[10px] shadow'
        : 'px-2.5 py-1.5 rounded-lg bg-stone-800/95 border border-stone-600 text-[10px] font-extrabold text-stone-200 shadow';
}

// "Volver a la ciudad": Retorno o botón tras caer. El mundo sigue activo; solo te teletransporta a tu última ciudad.
function returnToCityFromWorld(msg) {
    if (!world) return;
    const w = world, h = w.hero, p = w.player;
    const city = CITIES[h.lastCity] || CITIES.north;
    document.getElementById('channel-bar-box').classList.add('hidden');
    document.getElementById('death-overlay').classList.add('hidden');
    document.getElementById('death-overlay').classList.remove('flex');
    closePanel();
    if (w.dead || p.hp <= 0) {
        p.hp = Math.max(1, Math.round(p.maxHp * 0.5));
        p.mp = Math.round(p.maxMp * 0.5);
    }
    w.dead = false; w.channelingReturn = 0; w.target = null;
    w.projectiles.length = 0; w.slashes.length = 0;
    Object.keys(p.debuffs).forEach(k => { p.debuffs[k] = 0; });
    p.x = city.spawn.x; p.y = city.spawn.y;
    w.botCenter = { x: p.x, y: p.y };
    h.pos = { x: Math.round(p.x), y: Math.round(p.y) };
    saveGame();
    refreshAllUI();
    showToast(msg, 'info');
}

// Sale del mundo (cambiar de héroe / cerrar sesión): guarda la posición y detiene la simulación.
function leaveWorld() {
    if (!world) return;
    persistHeroPos();
    document.getElementById('channel-bar-box').classList.add('hidden');
    document.getElementById('death-overlay').classList.add('hidden');
    document.getElementById('death-overlay').classList.remove('flex');
    closePanel();
    document.getElementById('catchup-banner').classList.add('hidden');
    setWakeLock(false); stopBackgroundTicker();
    world.active = false;
    if (worldLoopId) cancelAnimationFrame(worldLoopId);
    world = null;
    joystick.active = false;
    document.getElementById('combat-screen').classList.add('hidden');
}
