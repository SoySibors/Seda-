/* src/world/skills.js — MOTOR DE SKILLS: efectos, lanzamiento y ataque básico */

const SKILL_COLORS = { blade: '#f87171', dragon: '#34d399', wind: '#7dd3fc', fire: '#fb923c', frost: '#67e8f9', thunder: '#fde047', qi: '#c084fc' };

function scheduleWorld(delay, fn) { if (world) world.timers.push({ t: delay, fn }); }
function angDiff(a, b) { return ((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI; }

function skillHit(e, dmg, fx) {
    let d = dmg;
    if (fx.execute && e.hp / e.maxHp < fx.execute.below) d *= fx.execute.mult;
    const deb = (fx.debuff && Math.random() < (fx.chance ?? 1)) ? fx.debuff : null;
    hitEnemy(e, d, deb);
}

function runSkillEffect(sk, info, rank, scale, p) {
    const fx = sk.fx || {};
    const isMag = ['fire', 'frost', 'thunder', 'qi'].includes(info.branch.id);
    let base = isMag ? world.stats.magAtk : world.stats.physAtk;
    if (world.hero.affinityBonus.affId === info.branch.id) base *= (1 + world.hero.affinityBonus.pct / 100);
    const dmg = Math.max(1, Math.floor(base * (fx.pow || 1.5) * scale));
    const col = SKILL_COLORS[info.branch.id] || '#ffffff';
    const near = getPreferredTarget(p.x, p.y, Math.max(400, fx.range || 0));
    const ang = near ? Math.atan2(near.y - p.y, near.x - p.x) : p.angle;
    p.angle = ang;
    const cos = Math.cos(ang), sin = Math.sin(ang);
    const hits = fx.hits || 1, gap = fx.gap || 0.12;

    // Centro fijo para habilidades de zona (se decide al lanzar)
    let center = null;
    if (fx.shape === 'ground') {
        const reach = fx.range || 380;
        center = near ? { x: near.x, y: near.y } : { x: p.x + cos * reach * 0.55, y: p.y + sin * reach * 0.55 };
        if (fx.leap) {
            p.x = Math.max(20, Math.min(WORLD_W - 20, center.x - cos * 55));
            p.y = Math.max(20, Math.min(WORLD_H - 20, center.y - sin * 55));
        }
    }

    const pass = (i) => {
        if (!world || world.dead) return;
        switch (fx.shape) {
            case 'cone': {
                world.slashes.push({ x: p.x, y: p.y, rad: fx.r, ang, circle: false, life: 0.16, color: col });
                world.enemies.forEach(e => {
                    const dx = e.x - p.x, dy = e.y - p.y;
                    if (Math.hypot(dx, dy) <= fx.r + e.rad && Math.abs(angDiff(Math.atan2(dy, dx), ang)) <= fx.arc / 2) skillHit(e, dmg, fx);
                });
                break;
            }
            case 'circle': {
                world.slashes.push({ x: p.x, y: p.y, rad: fx.r, circle: true, life: 0.22, color: col });
                world.enemies.forEach(e => { if (Math.hypot(e.x - p.x, e.y - p.y) <= fx.r + e.rad) skillHit(e, dmg, fx); });
                break;
            }
            case 'line': {
                const x2 = p.x + cos * fx.len, y2 = p.y + sin * fx.len;
                world.slashes.push({ from: { x: p.x, y: p.y }, to: { x: x2, y: y2 }, life: 0.18, color: col });
                world.enemies.forEach(e => {
                    const dx = e.x - p.x, dy = e.y - p.y;
                    const t = dx * cos + dy * sin, perp = Math.abs(-dx * sin + dy * cos);
                    if (t >= -e.rad && t <= fx.len + e.rad && perp <= fx.w / 2 + e.rad) skillHit(e, dmg, fx);
                });
                break;
            }
            case 'dash': {
                if (i > 0) break;
                const dNear = near ? Math.hypot(near.x - p.x, near.y - p.y) - near.rad - 16 : fx.dist;
                const travel = Math.max(0, Math.min(fx.dist, dNear));
                const sx = p.x, sy = p.y;
                const ex = Math.max(20, Math.min(WORLD_W - 20, sx + cos * travel)), ey = Math.max(20, Math.min(WORLD_H - 20, sy + sin * travel));
                world.slashes.push({ from: { x: sx, y: sy }, to: { x: ex, y: ey }, life: 0.2, color: col });
                world.enemies.forEach(e => {
                    const dx = e.x - sx, dy = e.y - sy;
                    const t = dx * cos + dy * sin, perp = Math.abs(-dx * sin + dy * cos);
                    if (t >= -e.rad && t <= travel + e.rad + 30 && perp <= fx.w / 2 + e.rad) skillHit(e, dmg, fx);
                });
                p.x = ex; p.y = ey;
                break;
            }
            case 'proj': {
                const c = fx.count || 1, spread = fx.spread || 0;
                for (let k = 0; k < c; k++) {
                    const a = ang + (c > 1 ? (k / (c - 1) - 0.5) * spread : 0);
                    const deb = (fx.debuff && Math.random() < (fx.chance ?? 1)) ? fx.debuff : null;
                    fireProj(p.x, p.y, a, fx.speed || 460, dmg, col, deb, fx.pierce || 1, fx.splash || 0);
                }
                break;
            }
            case 'chain': {
                let src = { x: p.x, y: p.y };
                const vis = new Set();
                for (let j = 0; j < (fx.jumps || 4); j++) {
                    let nxt = null, best = fx.range || 240;
                    for (const e of world.enemies) {
                        if (vis.has(e)) continue;
                        const d = Math.hypot(e.x - src.x, e.y - src.y);
                        if (d < best) { best = d; nxt = e; }
                    }
                    if (!nxt) break;
                    vis.add(nxt);
                    world.slashes.push({ from: { x: src.x, y: src.y }, to: { x: nxt.x, y: nxt.y }, life: 0.2, color: col });
                    skillHit(nxt, dmg * Math.pow(fx.fall || 0.85, j), fx);
                    src = nxt;
                }
                break;
            }
            case 'ground': {
                world.slashes.push({ x: center.x, y: center.y, rad: fx.r, circle: true, life: 0.24, color: col });
                world.enemies.forEach(e => { if (Math.hypot(e.x - center.x, e.y - center.y) <= fx.r + e.rad) skillHit(e, dmg, fx); });
                break;
            }
        }
    };
    pass(0);
    for (let i = 1; i < hits; i++) scheduleWorld(i * gap, () => pass(i));
}

// Alcance real de cada skill (el bot solo la lanza si el objetivo está dentro)
function getSkillReach(sk) {
    const fx = sk.fx || {};
    switch (fx.shape) {
        case 'cone': return fx.r;
        case 'circle': return fx.r * 0.92;
        case 'line': return fx.len * 0.92;
        case 'dash': return fx.dist + 30;
        case 'proj': return fx.range || 380;
        case 'chain': return fx.range || 240;
        case 'ground': return fx.range || 380;
        default: return 380;
    }
}
function botShouldCast(sk, p) {
    const fx = sk.fx || {};
    const reach = getSkillReach(sk);
    const tgt = getPreferredTarget(p.x, p.y, Math.max(400, fx.range || 0));
    if (!tgt) return false;
    if (Math.hypot(tgt.x - p.x, tgt.y - p.y) - tgt.rad > reach) return false;   // fuera de alcance: no gastes MP
    if (p.mp < p.maxMp * 0.10) return false;                                    // reserva para bufos
    const strong = (fx.pow || 0) * (fx.hits || 1) >= 4;                         // ultimates: mobs duros o grupos
    if (strong && tgt.variant === 'normal' && !tgt.isLegend) {
        let n = 0;
        for (const e of world.enemies) if (Math.hypot(e.x - p.x, e.y - p.y) <= reach + e.rad) n++;
        if (n < 3) return false;
    }
    return true;
}

function castActiveBarSlot(idx, isAuto = false) {
    if (!world || world.dead) return;
    const p = world.player;
    if (p.debuffs.stun > 0 || p.debuffs.knockdown > 0) return;

    const isAtk = isAuto === 'buf' ? false : (isAuto ? true : world.barPage === 'atk');
    const slots = isAtk ? world.hero.atkSlots : world.hero.bufSlots;
    const cds = isAtk ? world.atkCd : world.bufCd;
    const skId = slots[idx];
    if (!skId || cds[idx] > 0) return;

    const info = findSkillInfo(skId);
    if (!info) return;
    const chk = isSkillAllowedWithWeapon(world.hero, info.branch);
    if (!chk.ok) {
        if (!isAuto) addWorldText(p.x, p.y - 28, `🚫 ${chk.reason}`, '#fb7185');
        return;
    }

    const sk = info.skill;
    const rank = world.hero.skills[skId] || 0;
    const mpCost = Math.ceil(sk.mp * world.stats.mpCostMult);
    if (rank <= 0 || p.mp < mpCost) return;
    if (isAuto === true && sk.type === 'active' && !botShouldCast(sk, p)) return;

    p.mp -= mpCost;
    cds[idx] = sk.cd * (1 - world.stats.cdrPct / 100);
    p.swingAnim = 0.25;

    const scale = 1 + (rank - 1) * 0.14;
    if (sk.type === 'imbue') {
        world.imbue = { skillId: skId, branchId: info.branch.id, debuff: sk.fx.debuff, rank, rem: sk.dur };
        addWorldText(p.x, p.y - 26, `✨ ${sk.name}`, '#fbbf24');
        return;
    }
    if (sk.type === 'buff') {
        world.buffs[skId] = sk.dur;
        addWorldText(p.x, p.y - 26, `🛡️ ${sk.name}`, '#38bdf8');
        rebuildWorldStats();
        return;
    }
    if (sk.fx && sk.fx.shape === 'heal') {
        const heal = Math.floor((sk.fx.base + world.stats.magAtk * sk.fx.mag) * scale);
        p.hp = Math.min(p.maxHp, p.hp + heal);
        addWorldText(p.x, p.y - 24, `+${heal} HP`, '#34d399');
        return;
    }
    runSkillEffect(sk, info, rank, scale, p);
}

function triggerManualBasicAttack() {
    if (!world || world.dead) return;
    const p = world.player;
    if (p.basicCd > 0 || p.debuffs.stun > 0 || p.debuffs.knockdown > 0) return;
    const wpn = world.stats.wpnTpl;
    const near = getPreferredTarget(p.x, p.y, wpn.range + 20);
    if (near) p.angle = Math.atan2(near.y - p.y, near.x - p.x);

    p.basicCd = wpn.cd * (world.stats.atkCdMult || 1);
    p.swingAnim = 0.22;

    // Estabilidad de daño según Precisión (0% = pega cerca del mínimo, 100% = cerca del máximo)
    const minFactor = 0.72 + (world.stats.accuracyPct / 100) * 0.28;
    const rollFactor = minFactor + Math.random() * (1.0 - minFactor);
    let dmg = Math.floor(world.stats.physAtk * rollFactor);
    let deb = null;

    if (world.imbue && !world.stats.wpnBroken) {
        let elem = world.stats.magAtk * (0.55 + world.imbue.rank * 0.08);
        if (world.hero.affinityBonus.affId === world.imbue.branchId) elem *= (1 + world.hero.affinityBonus.pct / 100);
        dmg += Math.floor(elem);
        deb = world.imbue.debuff;
    }

    if (wpn.subType === 'bow') {
        fireProj(p.x, p.y, p.angle, 500, dmg, deb ? '#fbbf24' : '#e7e5e4', deb, 1);
    } else {
        world.slashes.push({ x: p.x, y: p.y, rad: wpn.range, ang: p.angle, circle: false, life: 0.16, color: '#f5f5f4' });
        world.enemies.forEach(e => {
            if (Math.hypot(e.x - p.x, e.y - p.y) <= wpn.range + e.rad) hitEnemy(e, dmg, deb);
        });
    }
}
