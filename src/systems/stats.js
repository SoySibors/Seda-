/* src/systems/stats.js — Cálculo de stats, pasivas, bufos y reglas de maestría/gap */

/* ============================================================================
   4. CÁLCULO DE ESTADÍSTICAS, DURABILIDAD, SELLOS, BLUES, SOCKETS Y SP GAP
   ============================================================================ */

function getActiveHero() {
    if (!gameState || !gameState.heroes.length) return null;
    let h = gameState.heroes.find(x => x.id === gameState.selectedHeroId);
    if (!h) { h = gameState.heroes[0]; gameState.selectedHeroId = h.id; }
    return h;
}

function getExpForLevel(lvl) {
    return Math.floor(mobExpBase(lvl) * killsPerLevel(lvl));
}

function getTotalMasteryUsed(hero) {
    return Object.values(hero.masteries).reduce((a, b) => a + b, 0);
}

function getGapMetrics(hero) {
    const maxM = Math.max(0, ...Object.values(hero.masteries));
    const gap = Math.max(0, Math.min(9, hero.level - maxM));
    const expMult = Number((1 - gap * 0.08).toFixed(2));
    const spMult = Number((1 + gap * 0.25).toFixed(2));
    return { gap, maxM, expMult, spMult };
}

function getSkillProgression(sk, rank) {
    const maxRank = Math.min(10, Math.floor((MAX_LEVEL_CAP - sk.unlockLvl) / sk.stepLvl) + 1);
    const reqMasteryLvl = sk.unlockLvl + rank * sk.stepLvl;
    const spCost = Math.floor(sk.spBase * Math.pow(1.26, rank) + rank * 4);
    return { maxRank, reqMasteryLvl, spCost };
}

function getItemEffectiveMult(eq, statKey = 'stat1') {
    const q = (eq.qual?.[statKey] ?? 0) / 100;
    const qualFactor = 1 + q * 0.35; // 0% = 1.0x del mínimo, 100% = +35%
    const sealFactor = SEALS[eq.seal || 'normal'].mult;
    const plusFactor = 1 + (eq.plus || 0) * 0.14;
    return qualFactor * sealFactor * plusFactor;
}

const NO_MODS = { dmgRed: 0, hpPct: 0, mpPct: 0, physDmg: 0, magDmg: 0, dmg: 0, physDef: 0, magDef: 0, spd: 0, atkSpd: 0, crit: 0, lifesteal: 0, regenHp: 0, regenMp: 0, mpShield: 0 };

// Suma de pasivas aprendidas (las de arma solo cuentan con esa arma equipada)
function getPassiveMods(hero, wpnSub) {
    const out = {};
    for (const b of Object.values(MASTERY_BRANCHES)) {
        if (b.reqWeapon && b.reqWeapon !== wpnSub) continue;
        for (const sk of b.skills) {
            if (sk.type !== 'passive') continue;
            const r = hero.skills[sk.id] || 0;
            if (!r) continue;
            for (const [k, v] of Object.entries(sk.fx.pas)) out[k] = (out[k] || 0) + v * r;
        }
    }
    return out;
}

// Suma de bufos activos en el mundo (se escalan levemente con el rango)
function getBuffMods(w) {
    const m = { ...NO_MODS };
    let keep = 1;
    for (const [skId, rem] of Object.entries(w.buffs || {})) {
        if (!(rem > 0)) continue;
        const info = findSkillInfo(skId);
        if (!info || !info.skill.fx || !info.skill.fx.mods) continue;
        const rank = w.hero.skills[skId] || 1;
        const sc = Math.min(1.5, 1 + (rank - 1) * 0.06);
        for (const [k, v] of Object.entries(info.skill.fx.mods)) {
            if (k === 'dmgRed') keep *= (1 - Math.min(0.6, v * sc));
            else m[k] += v * sc;
        }
    }
    m.dmgRed = 1 - keep;
    return m;
}

function rebuildWorldStats() {
    if (!world) return;
    const p = world.player;
    const hpR = p.maxHp > 0 ? p.hp / p.maxHp : 1, mpR = p.maxMp > 0 ? p.mp / p.maxMp : 1;
    world.stats = computeHeroStats(world.hero, getBuffMods(world));
    p.maxHp = world.stats.maxHp; p.maxMp = world.stats.maxMp;
    p.hp = Math.min(p.maxHp, Math.max(1, Math.round(p.maxHp * hpR)));
    p.mp = Math.min(p.maxMp, Math.round(p.maxMp * mpR));
}

function computeHeroStats(hero, mods) {
    if (mods === undefined) mods = (typeof world !== 'undefined' && world && world.hero === hero) ? getBuffMods(world) : null;
    const M = mods || NO_MODS;
    let bonusStr = 0, bonusInt = 0, bonusHp = 0, bonusMp = 0, bonusCrit = 5, bonusBlock = 0;
    let pAtkFromEq = 0, mAtkFromEq = 0, pDefFromEq = 0, mDefFromEq = 0, parryFromEq = 0, absorbFromEq = 0;
    let spdBonus = 0, mpCostMult = 1, bossDmgBonus = 0, lifestealPct = 0, cdrPct = 0, sockDef = 0, sockHp = 0;

    // Títulos permanentes desbloqueados por matar Legends
    let titlePhys = 0, titleMag = 0, titleHp = 0;
    (gameState.titlesUnlocked || []).forEach(tid => {
        const lg = LEGEND_TEMPLATES.find(x => x.id === tid);
        if (!lg) return;
        if (lg.bonusStat === 'phys') titlePhys += lg.bonusVal;
        if (lg.bonusStat === 'mag')  titleMag += lg.bonusVal;
        if (lg.bonusStat === 'hp')   titleHp += lg.bonusVal;
        if (lg.bonusStat === 'all') { titlePhys += lg.bonusVal; titleMag += lg.bonusVal; }
    });

    Object.entries(hero.equipment).forEach(([slot, eq]) => {
        if (!eq) return;
        const tpl = ITEM_TEMPLATES[eq.templateId];
        if (!tpl) return;
        // Si tiene durabilidad y llegó a 0%, no aporta stats ni blues
        if (tpl.hasDurability && (eq.dur ?? 100) <= 0) return;

        const m1 = getItemEffectiveMult(eq, 'stat1');
        const m2 = getItemEffectiveMult(eq, 'stat2');

        if (tpl.slotType === 'weapon') {
            pAtkFromEq += tpl.basePAtk * m1;
            mAtkFromEq += tpl.baseMAtk * m2;
            bonusCrit += Math.round(((eq.qual?.stat3 ?? 0) / 100) * 12);
        } else if (tpl.slotType === 'shield') {
            pDefFromEq += tpl.basePDef * m1;
            mDefFromEq += tpl.baseMDef * m2;
            bonusBlock += Math.round(tpl.baseBlock * (0.5 + (eq.qual?.stat3 ?? 0) / 200));
        } else if (tpl.basePDef) {
            pDefFromEq += tpl.basePDef * m1;
            mDefFromEq += tpl.baseMDef * m2;
            parryFromEq += tpl.baseParry * m1;
            const ac = ARMOR_CLASSES.find(c => c.id === tpl.armorClass);
            if (ac) {
                spdBonus += ac.spdBonus / 6;
                mpCostMult *= Math.pow(ac.mpCostM, 1 / 6);
            }
        } else if (tpl.baseAbsorb) {
            absorbFromEq += tpl.baseAbsorb * m1;
        }

        // Blues
        (eq.blues || []).forEach(b => {
            if (b.type === 'str') bonusStr += b.val;
            if (b.type === 'int') bonusInt += b.val;
            if (b.type === 'hp')  bonusHp += b.val;
            if (b.type === 'mp')  bonusMp += b.val;
            if (b.type === 'crit') bonusCrit += b.val;
        });

        // Socket D8
        if (eq.socket) {
            if (eq.socket.stat === 'bossDmg') bossDmgBonus += eq.socket.val;
            if (eq.socket.stat === 'lifesteal') lifestealPct += eq.socket.val;
            if (eq.socket.stat === 'cdr') cdrPct += eq.socket.val;
            if (eq.socket.stat === 'block') bonusBlock += eq.socket.val;
            if (eq.socket.stat === 'defPct') sockDef += eq.socket.val;
            if (eq.socket.stat === 'hpPct') sockHp += eq.socket.val;
            if (eq.socket.stat === 'mpRed') mpCostMult *= (1 - eq.socket.val / 100);
            if (eq.socket.stat === 'critS') bonusCrit += eq.socket.val;
            if (eq.socket.stat === 'spdPct') spdBonus += eq.socket.val / 100;
        }
    });

    const totalStr = hero.stats.str + bonusStr;
    const totalInt = hero.stats.int + bonusInt;
    const starMult = 1 + (hero.stars - 1) * 0.12;

    const wpnEq = hero.equipment.weapon;
    const wpnBroken = !wpnEq || (wpnEq.dur ?? 100) <= 0;
    const wpnTpl = !wpnBroken
        ? ITEM_TEMPLATES[wpnEq.templateId]
        : { subType: 'fist', name: 'A Mano Limpia', icon: '👊', range: 68, cd: 0.85, basePAtk: 0, baseMAtk: 0 };

    // Afinidad de arma aplica solo si llevas esa arma activa
    const affWpnMap = { sword: 'blade', spear: 'dragon', bow: 'wind' };
    let wpnAffMult = 1;
    if (!wpnBroken && hero.affinityBonus.affId === affWpnMap[wpnTpl.subType]) {
        wpnAffMult = 1 + hero.affinityBonus.pct / 100;
    }

    const pas = getPassiveMods(hero, wpnBroken ? 'fist' : wpnTpl.subType);

    let maxHp = Math.floor((140 + totalStr * 15 + bonusHp) * starMult * (1 + titleHp) * (1 + sockHp / 100) * (1 + (pas.hpPct || 0) + M.hpPct));
    let maxMp = Math.floor((95 + totalInt * 14 + bonusMp) * starMult * (1 + (pas.mpPct || 0) + M.mpPct));

    // Si no lleva arma o está rota, pega a mano limpia escalando solo desde STR
    let physAtk = wpnBroken
        ? Math.floor(totalStr * 2.4 * starMult * (1 + titlePhys) * (1 + (pas.physPct || 0) + M.physDmg + M.dmg))
        : Math.floor((pAtkFromEq + totalStr * 3.1) * (1 + (pas.physPct || 0) + M.physDmg + M.dmg) * wpnAffMult * starMult * (1 + titlePhys));

    let magAtk = Math.floor((mAtkFromEq + totalInt * 3.4) * (1 + (pas.magPct || 0) + M.magDmg + M.dmg) * starMult * (1 + titleMag));

    const physDef = Math.floor((pDefFromEq + totalStr * 0.6) * Math.max(0.2, 1 + (pas.physDefPct || 0) + M.physDef) * (1 + sockDef / 100));
    const magDef = Math.floor((mDefFromEq + totalInt * 0.8) * Math.max(0.2, 1 + (pas.magDefPct || 0) + M.magDef));

    const moveSpeed = 225 * (1 + spdBonus + (pas.spdPct || 0) + M.spd);
    const accuracyPct = !wpnBroken ? (wpnEq.qual?.stat2 ?? 0) : 50;

    bonusCrit += (pas.crit || 0) + M.crit;
    lifestealPct += (pas.lifesteal || 0) + M.lifesteal;
    cdrPct = Math.min(40, cdrPct + (pas.cdr || 0));
    bossDmgBonus += (pas.bossDmg || 0);
    mpCostMult *= Math.max(0.4, 1 - (pas.mpRed || 0));

    return {
        atkCdMult: 1 / (1 + M.atkSpd), regenHp: (pas.regenHp || 0) + M.regenHp, regenMp: (pas.regenMp || 0) + M.regenMp,
        dmgRed: M.dmgRed, mpShield: M.mpShield,
        maxHp, maxMp, physAtk, magAtk, physDef, magDef, parry: Math.floor(parryFromEq),
        absorb: Math.floor(absorbFromEq), bonusCrit, bonusBlock, accuracyPct,
        wpnTpl, wpnBroken, moveSpeed, mpCostMult, bossDmgBonus, lifestealPct, cdrPct
    };
}

function isSkillAllowedWithWeapon(hero, branch) {
    const wpnEq = hero.equipment.weapon;
    const wpnBroken = !wpnEq || (wpnEq.dur ?? 100) <= 0;
    if (branch.reqWeapon) {
        if (wpnBroken) return { ok: false, reason: 'Arma rota o sin equipar' };
        const sub = ITEM_TEMPLATES[wpnEq.templateId].subType;
        if (branch.reqWeapon !== sub) {
            const names = { sword: 'Espada', spear: 'Lanza', bow: 'Arco' };
            return { ok: false, reason: `Requiere ${names[branch.reqWeapon]}` };
        }
    }
    if (branch.skills.some(s => s.type === 'imbue') && wpnBroken) {
        return { ok: false, reason: 'Requiere arma en buen estado' };
    }
    return { ok: true, reason: '' };
}
