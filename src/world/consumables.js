/* src/world/consumables.js — Consumibles en combate, proyectiles y utilidades */

function useCombatConsumable(kind) {
    if (!world || world.dead || world.potCd > 0) return;
    const p = world.player;

    if (kind === 'hp') {
        for (const id of ['pot_hp_l', 'pot_hp_m', 'pot_hp_s']) {
            if (consumeInvItem(id, 1)) {
                world.potCd = 1.0;
                const v = ITEM_TEMPLATES[id].val;
                p.hp = Math.min(p.maxHp, p.hp + v);
                addWorldText(p.x, p.y - 24, `+${v} HP`, '#f87171');
                return;
            }
        }
    } else if (kind === 'mp') {
        for (const id of ['pot_mp_l', 'pot_mp_m', 'pot_mp_s']) {
            if (consumeInvItem(id, 1)) {
                world.potCd = 1.0;
                const v = ITEM_TEMPLATES[id].val;
                p.mp = Math.min(p.maxMp, p.mp + v);
                addWorldText(p.x, p.y - 24, `+${v} MP`, '#38bdf8');
                return;
            }
        }
    } else if (kind.startsWith('pill_')) {
        if (consumeInvItem(kind, 1)) {
            world.potCd = 1.0;
            const sec = ITEM_TEMPLATES[kind].sec;
            // Reduce tiempo de estados negativos (NO quita stun ni knockdown)
            ['burn', 'slow', 'shock', 'poison'].forEach(d => {
                if (p.debuffs[d] > 0) p.debuffs[d] = Math.max(0, p.debuffs[d] - sec);
            });
            addWorldText(p.x, p.y - 24, `💊 -${sec}s Debuffs`, '#34d399');
        }
    } else if (kind === 'pet_hp') {
        if (consumeInvItem('pet_heal', 1)) {
            world.potCd = 1.0;
            if (world.hero.pets.attack && !world.hero.pets.attack.dead) {
                world.hero.pets.attack.hp = Math.min(world.hero.pets.attack.maxHp, world.hero.pets.attack.hp + 350);
            }
            if (world.hero.pets.transport && !world.hero.pets.transport.dead) {
                world.hero.pets.transport.hp = Math.min(world.hero.pets.transport.maxHp, world.hero.pets.transport.hp + 350);
            }
            addWorldText(p.x, p.y - 24, '🩹 +350 Pet HP', '#f472b6');
        }
    } else if (kind === 'pet_food') {
        if (consumeInvItem('pet_food', 1)) {
            world.potCd = 1.0;
            if (world.hero.pets.attack && !world.hero.pets.attack.dead) {
                world.hero.pets.attack.energy = Math.min(100, world.hero.pets.attack.energy + 40);
            }
            addWorldText(p.x, p.y - 24, '🍖 +40% Energía Pet', '#fbbf24');
        }
    }
}

function startReturnScrollChannel() {
    if (!world || world.dead || world.channelingReturn > 0) return;
    if (getInvCount('return_scroll') <= 0) {
        showToast('Sin Pergaminos de Retorno. Cruza una puerta de ciudad.', 'error');
        return;
    }
    world.channelingReturn = 2.5;
    document.getElementById('channel-bar-box').classList.remove('hidden');
}

function fireProj(x, y, ang, spd, dmg, color, debuff = null, pierce = 1, splash = 0, fromEnemy = false) {
    world.projectiles.push({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        dmg: Math.floor(dmg), color, debuff, pierce, splash, fromEnemy,
        hit: new Set(), life: 1.4
    });
}

// Objetivo seleccionado: se prefiere al elegido (si está al alcance); si no, el más cercano.
function getPreferredTarget(x, y, maxRange = Infinity) {
    if (!world) return null;
    const t = world.target;
    if (t && t.hp > 0 && Math.hypot(t.x - x, t.y - y) - t.rad <= maxRange) return t;
    const n = getNearestEnemy(x, y, maxRange);
    if (n && (!t || t.hp <= 0)) world.target = n;
    return n;
}
function selectEnemyAt(wx, wy) {
    if (!world) return;
    let best = null, bd = 46;
    for (const e of world.enemies) {
        const d = Math.hypot(e.x - wx, e.y - wy) - e.rad;
        if (d < bd) { bd = d; best = e; }
    }
    world.target = best;   // tocar el vacío deselecciona
}
function handleCanvasTap(cx, cy) {
    if (!world || !world.active) return;
    const c = document.getElementById('combat-canvas'), r = c.getBoundingClientRect();
    const wx = (cx - r.left) * c.width / r.width + world.camX, wy = (cy - r.top) * c.height / r.height + world.camY;
    const npc = findNpcAt(wx, wy);
    if (npc) { openNpc(npc); return; }
    selectEnemyAt(wx, wy);
}
function findNpcAt(wx, wy) {
    for (const c of Object.values(CITIES)) for (const n of c.npcs) if (Math.hypot(n.x - wx, n.y - 6 - wy) < 44) return n;
    return null;
}
function openNpc(npc) {
    if (!world || world.dead) return;
    const d = Math.hypot(npc.x - world.player.x, npc.y - world.player.y);
    if (d > NPC_TOUCH_RANGE) { showToast(`Acércate a ${npc.name}.`, 'info'); return; }
    openPanel(npc.panel, { npcId: npc.id, cityId: npc.cityId });
}

function getNearestEnemy(x, y, maxRange = Infinity) {
    let best = null, minD = maxRange;
    for (const e of world.enemies) {
        const d = Math.hypot(e.x - x, e.y - y);
        if (d < minD) { minD = d; best = e; }
    }
    return best;
}
