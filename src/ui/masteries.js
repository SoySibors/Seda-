/* src/ui/masteries.js — UI de maestrías y skills */

const PAS_LABELS = { physPct: 'Daño Fís.', magPct: 'Daño Mág.', hpPct: 'HP', mpPct: 'MP', physDefPct: 'Def. Fís.', magDefPct: 'Def. Mág.', spdPct: 'Vel.', crit: 'Crít.', cdr: 'Enfr.', mpRed: 'Costo MP', regenHp: 'Regen HP/s', regenMp: 'Regen MP/s', lifesteal: 'Rob. vida', bossDmg: 'Daño jefes' };
const MOD_LABELS = { dmgRed: 'Daño recibido −', hpPct: 'HP +', mpPct: 'MP +', physDmg: 'Daño Fís. +', magDmg: 'Daño Mág. +', dmg: 'Daño +', physDef: 'Def. Fís. ', magDef: 'Def. Mág. ', spd: 'Vel. +', atkSpd: 'Vel. ataque +', crit: 'Crít. +', lifesteal: 'Rob. vida +', regenHp: 'Regen HP/s +', regenMp: 'Regen MP/s +', mpShield: 'MP absorbe ' };
function fmtDurSec(s) { return s >= 60 ? `${Math.round(s / 60)} min` : `${s}s`; }
function skillStatLine(sk, rank) {
    const fx = sk.fx || {}, r = Math.max(1, rank), parts = [];
    const pctKeys = ['physPct', 'magPct', 'hpPct', 'mpPct', 'physDefPct', 'magDefPct', 'spdPct', 'mpRed', 'regenHp', 'regenMp'];
    if (sk.type === 'passive') {
        Object.entries(fx.pas || {}).forEach(([k, v]) => {
            const val = v * r, isPct = pctKeys.includes(k);
            parts.push(`${PAS_LABELS[k] || k} +${isPct ? (k.startsWith('regen') ? (val * 100).toFixed(2) : (val * 100).toFixed(1)) + '%' : val.toFixed(1)}`);
        });
        return parts.join(' • ') + (rank ? '' : ' (por rango)');
    }
    if (fx.pow) {
        const tot = fx.pow * (1 + (r - 1) * 0.14) * (fx.hits || 1);
        parts.push(`Daño ×${tot.toFixed(1)}${fx.hits > 1 ? ` (${fx.hits} golpes)` : ''}`);
    }
    if (fx.shape === 'heal') parts.push(`Cura ${Math.round(fx.base * (1 + (r - 1) * 0.14))} + INT×${fx.mag}`);
    if (fx.mods) Object.entries(fx.mods).forEach(([k, v]) => {
        const sc = Math.min(1.5, 1 + (r - 1) * 0.06), val = v * sc;
        const isPlain = ['crit', 'lifesteal'].includes(k);
        parts.push(`${MOD_LABELS[k] || k}${isPlain ? val.toFixed(0) + '%' : (k.startsWith('regen') ? (val * 100).toFixed(1) : Math.round(val * 100)) + '%'}`);
    });
    if (sk.mp) parts.push(`MP ${sk.mp}`);
    if (sk.cd) parts.push(`CD ${sk.cd}s`);
    if (sk.dur) parts.push(`Dura ${fmtDurSec(sk.dur)}`);
    return parts.join(' • ');
}

function levelUpBranch(bId) {
    const h = getActiveHero();
    const cur = h.masteries[bId] || 0;
    const cost = Math.max(2, Math.floor(2 + cur * 1.25));
    if (cur >= h.level || cur >= MAX_LEVEL_CAP || getTotalMasteryUsed(h) >= TOTAL_MASTERY_CAP || h.sp < cost) return;
    h.sp -= cost;
    h.masteries[bId] = cur + 1;
    saveGame();
    refreshAllUI();
}

function learnOrUpSkill(bId, skId) {
    const h = getActiveHero();
    const sk = MASTERY_BRANCHES[bId].skills.find(s => s.id === skId);
    const rank = h.skills[skId] || 0;
    const prog = getSkillProgression(sk, rank);
    if ((h.masteries[bId] || 0) < prog.reqMasteryLvl || h.sp < prog.spCost) return;
    h.sp -= prog.spCost;
    h.skills[skId] = rank + 1;
    if (sk.bar === 'atk' && !h.atkSlots.includes(skId)) {
        const idx = h.atkSlots.indexOf(null);
        if (idx !== -1) h.atkSlots[idx] = skId;
    } else if (sk.bar === 'buf' && !h.bufSlots.includes(skId)) {
        const idx = h.bufSlots.indexOf(null);
        if (idx !== -1) h.bufSlots[idx] = skId;
    }
    saveGame();
    refreshAllUI();
}
