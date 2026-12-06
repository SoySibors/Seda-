/* src/world/mobs.js — Tipos de mob, spawn, daño, muertes y drops */

// Campamentos ordenados: Nv 1-20 solo Normales y Champions (sin Giants); arquetipos melee y ranged
// Variedad de mobs por zona (v5.5): w = peso de aparición; icon = bestia (emoji) en vez de humanoide
const MOB_TYPES = [
    [ // Z1 Praderas del Norte
        { name: 'Bandido Estepa',    arch: 'melee',  hpM: 1.0,  dmgM: 1.0,  spd: 1.0,  w: 5, body: '#3f3f46', skin: '#d6d3d1' },
        { name: 'Lobo Estepario',    arch: 'melee',  hpM: 0.75, dmgM: 0.95, spd: 1.45, w: 3, icon: '🐺', sc: 0.95, pack: 1 },
        { name: 'Arquero Bandido',   arch: 'ranged', hpM: 0.7,  dmgM: 1.0,  spd: 1.0,  w: 3, body: '#365314', skin: '#d6d3d1' }
    ],
    [ // Z2 Bosque de Niebla
        { name: 'Cazador Sombrío',   arch: 'ranged', hpM: 0.75, dmgM: 1.05, spd: 1.0,  w: 4, body: '#134e4a', skin: '#a8a29e' },
        { name: 'Jabalí Cerril',     arch: 'melee',  hpM: 1.55, dmgM: 0.9,  spd: 0.85, w: 3, icon: '🐗', sc: 1.1, aggro: 0.9 },
        { name: 'Araña de Niebla',   arch: 'melee',  hpM: 0.6,  dmgM: 0.9,  spd: 1.4,  w: 3, icon: '🕷️', sc: 0.85, pack: 1, aggro: 1.15 }
    ],
    [ // Z3 Frontera del Imperio
        { name: 'Guardia Renegado',  arch: 'melee',  hpM: 1.2,  dmgM: 1.0,  spd: 1.0,  w: 4, body: '#78350f', skin: '#d6d3d1' },
        { name: 'Ballestero Renegado', arch: 'ranged', hpM: 0.7, dmgM: 1.1,  spd: 1.0,  w: 3, body: '#713f12', skin: '#d6d3d1' },
        { name: 'Perro de Guerra',   arch: 'melee',  hpM: 0.8,  dmgM: 1.05, spd: 1.4,  w: 3, icon: '🐕', sc: 1.0, pack: 1 }
    ],
    [ // Z4 Desierto de Ceniza
        { name: 'Escorpión Rojo',    arch: 'melee',  hpM: 1.35, dmgM: 1.1,  spd: 0.9,  w: 4, icon: '🦂', sc: 1.1 },
        { name: 'Nómada del Desierto', arch: 'ranged', hpM: 0.7, dmgM: 1.1,  spd: 1.0,  w: 3, body: '#9a3412', skin: '#fdba74' },
        { name: 'Serpiente de Arena', arch: 'melee', hpM: 0.7,  dmgM: 1.2,  spd: 1.45, w: 3, icon: '🐍', sc: 0.9, aggro: 1.1 }
    ],
    [ // Z5 Abismo de Obsidiana
        { name: 'Guerrero Abisal',   arch: 'melee',  hpM: 1.25, dmgM: 1.05, spd: 1.0,  w: 4, body: '#312e81', skin: '#c4b5fd' },
        { name: 'Hechicero Abisal',  arch: 'ranged', hpM: 0.7,  dmgM: 1.2,  spd: 1.0,  w: 3, body: '#4c1d95', skin: '#c4b5fd' },
        { name: 'Murciélago Abisal', arch: 'melee',  hpM: 0.6,  dmgM: 1.0,  spd: 1.5,  w: 3, icon: '🦇', sc: 0.9, pack: 2 }
    ],
    [ // Z6 Ruinas del Dragón Sur
        { name: 'Coloso Ancestral',  arch: 'melee',  hpM: 1.6,  dmgM: 1.0,  spd: 0.8,  w: 3, body: '#57534e', skin: '#a8a29e', sc: 1.12 },
        { name: 'Sacerdote del Dragón', arch: 'ranged', hpM: 0.7, dmgM: 1.25, spd: 1.0, w: 3, body: '#7f1d1d', skin: '#fecaca' },
        { name: 'Cría de Dragón',    arch: 'melee',  hpM: 1.0,  dmgM: 1.2,  spd: 1.3,  w: 3, icon: '🐲', sc: 1.15 }
    ]
];
function pickMobType(zoneId) {
    const list = MOB_TYPES[zoneId - 1] || MOB_TYPES[0];
    let r = Math.random() * list.reduce((a, m) => a + m.w, 0);
    for (const m of list) { r -= m.w; if (r <= 0) return m; }
    return list[0];
}

function spawnEnemyCamp() {
    if (!world) return;
    const p = world.player;
    const a = Math.random() * Math.PI * 2;
    const dist = 360 + Math.random() * 260;
    const cx = Math.max(80, Math.min(WORLD_W - 80, p.x + Math.cos(a) * dist));
    const cy = Math.max(80, Math.min(WORLD_H - 80, p.y + Math.sin(a) * dist));

    const z = getZoneInfoAt(cx, cy);
    if (z.safe) return;

    const mt = pickMobType(z.id);   // todo el grupo es del mismo tipo (manada, patrulla...)
    const count = 1 + Math.floor(Math.random() * 2) + (z.id >= 3 ? 1 : 0) + (mt.pack || 0);
    for (let k = 0; k < count; k++) {
        const ox = cx + (Math.random() - 0.5) * 90;
        const oy = cy + (Math.random() - 0.5) * 90;
        if (getZoneInfoAt(ox, oy).safe) continue;

        const mobLvl = mobLevelAt(z, oy);
        const r = Math.random();
        // Nv. 1-20 no tiene Giants; Champions baja frecuencia, Giants aún menor
        let variant = 'normal';
        if (mobLvl >= 21 && r < 0.05) variant = 'giant';
        else if (r < 0.18) variant = 'champion';

        const archetype = mt.arch;
        const hpMult = variant === 'giant' ? 5.6 : variant === 'champion' ? 2.4 : 1.0;
        const dmgMult = variant === 'giant' ? 2.3 : variant === 'champion' ? 1.55 : 1.0;

        // Balanceado para que un mob de tu nivel NO muera de 1 hit con equipo de tienda 0% y sí pegue duro
        const baseHp = Math.max(35, Math.floor(mobHpFor(mobLvl, variant) * mt.hpM));
        const baseDmg = Math.floor(mobDmgFor(mobLvl, variant, archetype) * mt.dmgM);

        world.enemies.push({
            x: ox, y: oy, homeX: ox, homeY: oy,
            aggroed: false, aggroRange: Math.round(210 * (mt.aggro || 1)),
            zoneId: z.id, level: mobLvl, variant, archetype,
            mobName: mt.name, icon: mt.icon || null, body: mt.body || null, skin: mt.skin || null, scMul: mt.sc || 1,
            hp: baseHp, maxHp: baseHp,
            spd: (variant === 'giant' ? 78 : 95) * mt.spd,
            dmg: baseDmg,
            rad: Math.round((variant === 'giant' ? 22 : variant === 'champion' ? 17 : 14) * (mt.sc || 1)),
            atkCd: 0.8 + Math.random(),
            debuffs: { freeze: 0, slow: 0, burn: 0, stun: 0, shock: 0, bleed: 0, decay: 0 }
        });
    }
}

function hitEnemy(e, amt, debuff) {
    if (!world || e.hp <= 0) return;
    e.aggroed = true;
    if (!world.target || world.target.hp <= 0) world.target = e;
    let mult = 1;
    if (e.debuffs.shock > 0) mult += 0.20;
    if (e.debuffs.decay > 0) mult += 0.25;
    if (e.variant === 'giant' || e.isLegend) mult += world.stats.bossDmgBonus / 100;
    if (Math.random() * 100 < world.stats.bonusCrit) mult *= 1.65;

    const lvlGapUp = Math.max(0, e.level - world.hero.level);
    const levelDefMult = lvlGapUp > 0 ? 1 / (1 + lvlGapUp * (e.isLegend ? 0.16 : 0.09)) : 1;
    const final = Math.max(1, Math.floor(amt * mult * levelDefMult));
    e.hp -= final;

    if (world.stats.lifestealPct > 0) {
        world.player.hp = Math.min(world.player.maxHp, world.player.hp + final * (world.stats.lifestealPct / 100));
    }

    // Desgaste leve de durabilidad del arma al golpear
    if (world.hero.equipment.weapon && world.hero.equipment.weapon.dur > 0) {
        world.hero.equipment.weapon.dur = Math.max(0, world.hero.equipment.weapon.dur - 0.04);
        if (world.hero.equipment.weapon.dur === 0) {
            world.stats = computeHeroStats(world.hero);
            addWorldText(world.player.x, world.player.y - 32, '⚠️ ¡Arma Rota (0%)!', '#ef4444');
        }
    }

    addWorldText(e.x, e.y - e.rad - 12, `-${final}`, '#fef08a');

    if (debuff) {
        if (debuff === 'freeze') e.debuffs.freeze = 2.0;
        if (debuff === 'slow') e.debuffs.slow = 3.0;
        if (debuff === 'burn') e.debuffs.burn = 3.5;
        if (debuff === 'stun') e.debuffs.stun = 1.6;
        if (debuff === 'shock') e.debuffs.shock = 3.5;
        if (debuff === 'bleed') e.debuffs.bleed = 3.5;
        if (debuff === 'decay') e.debuffs.decay = 5.0;
        if (debuff === 'knock') {
            const ang = Math.atan2(e.y - world.player.y, e.x - world.player.x);
            moveWithWalls(e, Math.cos(ang) * 45, Math.sin(ang) * 45, e.rad * 0.6);
        }
    }
    if (e.hp <= 0) killEnemy(e);
}

function killEnemy(e) {
    const hero = world.hero;
    const z = WORLD_ZONES.find(x => x.id === e.zoneId) || WORLD_ZONES[0];

    // Manejo especial de Legends (Únicos): EXP masiva, insumos y chance de Seal +2 Degrees superior
    if (e.isLegend) {
        const lg = LEGEND_TEMPLATES.find(x => x.id === e.legendId);
        legendRuntime[lg.id].alive = false;
        legendRuntime[lg.id].respawnTimer = lg.respawnSec;
        if (!gameState.titlesUnlocked.includes(lg.id)) {
            gameState.titlesUnlocked.push(lg.id);
        }
        const legExp = Math.round(mobExpBase(lg.level) * 32 * world.gap.expMult);
        const legSp = Math.max(8, Math.round(mobSpBase(lg.level) * 24 * world.gap.spMult));
        hero.exp += legExp;
        hero.sp += legSp;

        showToast(`🏆 ¡LEYENDA CAÍDA: ${lg.name}! +${legExp} EXP • +${legSp} SP`, 'success');
        world.drops.push({ x: e.x, y: e.y, type: 'gold', amount: lg.level * 18, icon: '🪙', life: 55 });
        for (let k = 0; k < 2; k++) {
            const elId = 'elixir_' + MAT_TYPES[Math.floor(Math.random() * 4)].id;
            const mnId = 'mineral_' + MAT_TYPES[Math.floor(Math.random() * 4)].id;
            world.drops.push({ x: e.x + (k ? 22 : -22), y: e.y - 12, type: 'item', templateId: elId, icon: '🧪', life: 55 });
            world.drops.push({ x: e.x + (k ? 22 : -22), y: e.y + 12, type: 'item', templateId: mnId, icon: '⛏️', life: 55 });
        }
        world.drops.push({ x: e.x, y: e.y - 24, type: 'item', templateId: 'lock_stone', icon: '🔒', life: 55 });

        // Probabilidad (42%) de soltar ítem Seal of Star/Moon/Sun hasta +2 Degrees superior al nivel del Legend
        if (Math.random() < 0.42) {
            const baseDeg = degOfLvl(lg.level);
            const sealDeg = Math.min(8, baseDeg + 2);
            const sRoll = Math.random();
            const seal = sRoll < 0.14 ? 'sun' : sRoll < 0.42 ? 'moon' : 'star';
            const pool = [
                `wpn_sword_d${sealDeg}`, `wpn_spear_d${sealDeg}`, `wpn_bow_d${sealDeg}`,
                `shield_d${sealDeg}`, `arm_heavy_chest_d${sealDeg}`, `arm_light_chest_d${sealDeg}`,
                `arm_robe_chest_d${sealDeg}`, `acc_necklace_d${sealDeg}`
            ];
            const tplId = pool[Math.floor(Math.random() * pool.length)];
            world.drops.push({
                x: e.x, y: e.y + 24, type: 'equip', templateId: tplId,
                qual: 55 + Math.floor(Math.random() * 46), seal,
                icon: SEALS[seal].label.split(' ')[0], life: 60
            });
        }
        return;
    }

    // Penalización progresiva por diferencia de nivel
    const fExp = lvlDiffFactor(hero.level, e.level, 'exp');
    const penalty = lvlDiffFactor(hero.level, e.level, 'soft');

    // Contratos del Tablón: cuentan los mobs de su zona que no estén muy por debajo de tu nivel
    Object.keys(gameState.contracts || {}).forEach(cid => {
        const c = HUNTING_CONTRACTS.find(x => x.id === cid), st = gameState.contracts[cid];
        if (c && st.kills < c.target && c.zoneId === e.zoneId && e.level >= hero.level - 10) {
            st.kills += 1;
            if (st.kills >= c.target) showToast(`📜 Contrato completado: ${c.title}. Reclámalo en el Tablón (ciudad).`, 'success');
        }
    });

    if (penalty <= 0) return;

    const varMult = e.variant === 'giant' ? 6.0 : e.variant === 'champion' ? 2.6 : 1.0;
    const expGain = Math.round(mobExpBase(e.level) * varMult * world.gap.expMult * fExp);
    const spGain = Math.max(1, Math.round(mobSpBase(e.level) * varMult * world.gap.spMult * penalty));
    const goldGain = Math.max(1, Math.round(mobGoldBase(e.level) * varMult * penalty * (0.85 + Math.random() * 0.3)));

    hero.exp += expGain;
    hero.sp += spGain;
    if (world.cu) { world.cu.kills++; world.cu.exp += expGain; }

    // Drops (con filtro de pickeo global)
    world.drops.push({ x: e.x, y: e.y, type: 'gold', amount: goldGain, icon: '🪙', life: 30 });

    const deg = degOfLvl(e.level);
    const dropBoost = e.variant === 'giant' ? 3.5 : e.variant === 'champion' ? 1.8 : 1.0;

    // Chequeo independiente de materiales / elixires / piedras (mucho más orgánico)
    if (Math.random() < Math.min(0.85, 0.24 * dropBoost * penalty)) {
        const mId = pickMaterialDrop(deg);
        world.drops.push({ x: e.x - 14, y: e.y - 8, type: 'item', templateId: mId, icon: ITEM_TEMPLATES[mId].icon, life: 34 });
    }

    // Chequeo de equipo (Sellos muy raros vs. Normal)
    const eqRoll = Math.random();
    if (eqRoll < 0.005 * dropBoost * penalty) {
        const sRoll = Math.random();
        const seal = sRoll < 0.12 ? 'sun' : sRoll < 0.38 ? 'moon' : 'star';
        const pool = [`wpn_sword_d${deg}`, `wpn_spear_d${deg}`, `wpn_bow_d${deg}`, `shield_d${deg}`, `arm_heavy_chest_d${deg}`, `acc_necklace_d${deg}`];
        const tplId = pool[Math.floor(Math.random() * pool.length)];
        world.drops.push({ x: e.x + 14, y: e.y - 10, type: 'equip', templateId: tplId, qual: 40 + Math.floor(Math.random() * 61), seal, icon: SEALS[seal].label.split(' ')[0], life: 38 });
    } else if (eqRoll < 0.036 * dropBoost * penalty) {
        const pool = [`wpn_sword_d${deg}`, `wpn_spear_d${deg}`, `wpn_bow_d${deg}`, `arm_light_chest_d${deg}`, `arm_robe_head_d${deg}`, `acc_ring1_d${deg}`];
        const tplId = pool[Math.floor(Math.random() * pool.length)];
        world.drops.push({ x: e.x + 12, y: e.y - 8, type: 'equip', templateId: tplId, qual: Math.floor(Math.random() * 101), seal: 'normal', icon: ITEM_TEMPLATES[tplId].icon, life: 32 });
    }
    const potChance = Math.min(0.92, 0.44 * (e.variant === 'giant' ? 2.2 : e.variant === 'champion' ? 1.5 : 1.0) * penalty);
    if (Math.random() < potChance) {
        const pot = pickPotionDrop(e.level);
        world.drops.push({ x: e.x - 10, y: e.y + 10, type: 'item', templateId: pot, icon: ITEM_TEMPLATES[pot].icon, life: 32 });
        if (e.variant !== 'normal' && Math.random() < 0.65) {
            const pot2 = pickPotionDrop(e.level);
            world.drops.push({ x: e.x + 10, y: e.y + 12, type: 'item', templateId: pot2, icon: ITEM_TEMPLATES[pot2].icon, life: 32 });
        }
    }

    // Level Up
    let need = getExpForLevel(hero.level);
    while (hero.exp >= need && hero.level < MAX_LEVEL_CAP) {
        hero.exp -= need;
        hero.level += 1;
        hero.statPoints += 3;
        world.stats = computeHeroStats(hero);
        world.gap = getGapMetrics(hero);
        world.player.maxHp = world.stats.maxHp;
        world.player.maxMp = world.stats.maxMp;
        world.player.hp = world.player.maxHp;
        world.player.mp = world.player.maxMp;
        addWorldText(world.player.x, world.player.y - 36, `¡NIVEL ${hero.level}!`, '#34d399');
        need = getExpForLevel(hero.level);
    }
}

function shouldPickDrop(dr) {
    const f = gameState.pickFilter;
    if (dr.type === 'gold') return f.gold;
    if (dr.type === 'equip') return dr.seal !== 'normal' ? f.seals : f.normalEquip;
    const tpl = ITEM_TEMPLATES[dr.templateId];
    if (!tpl) return true;
    if (tpl.cat === 'consumable') return f.potions;
    return f.materials;
}
