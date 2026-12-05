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

function renderMasteryTab(hero) {
    const totalM = getTotalMasteryUsed(hero);
    const gap = getGapMetrics(hero);

    document.getElementById('mastery-header-card').innerHTML = `
        <div class="flex items-center justify-between">
            <div>
                <span class="text-xs font-bold text-amber-300 block">Maestría Total: ${totalM} / ${TOTAL_MASTERY_CAP}</span>
                <span class="text-[11px] text-emerald-300">SP Gap ${gap.gap} • EXP ${Math.round(gap.expMult * 100)}% • SP ×${gap.spMult}</span>
            </div>
            <span class="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-sm font-extrabold text-amber-300">${hero.sp} SP</span>
        </div>
    `;

    document.getElementById('mastery-pills').innerHTML = Object.values(MASTERY_BRANCHES).map(b => `
        <button type="button" onclick="uiState.selectedMastery='${b.id}'; refreshAllUI();" class="px-3 py-2 rounded-xl text-xs font-bold shrink-0 flex items-center gap-1.5 ${uiState.selectedMastery === b.id ? 'bg-amber-600 text-stone-950' : 'bg-stone-900 border border-stone-800 text-stone-300'}">
            <span>${b.icon}</span><span>${b.name}</span><span class="text-[10px]">(${hero.masteries[b.id] || 0})</span>
        </button>
    `).join('');

    const b = MASTERY_BRANCHES[uiState.selectedMastery];
    const bLvl = hero.masteries[b.id] || 0;
    const bCost = Math.max(2, Math.floor(2 + bLvl * 1.25));
    const canUp = bLvl < MAX_LEVEL_CAP && bLvl < hero.level && totalM < TOTAL_MASTERY_CAP && hero.sp >= bCost;

    document.getElementById('mastery-skills-box').innerHTML = `
        <div class="flex items-center justify-between border-b border-stone-800 pb-3">
            <div>
                <h3 class="text-base font-bold ${b.color}">${b.icon} ${b.name}</h3>
                <p class="text-[11px] text-stone-400">${b.tag} • Nivel Rama: <b class="text-white">${bLvl}</b> / ${Math.min(MAX_LEVEL_CAP, hero.level)}</p>
            </div>
            <button type="button" onclick="levelUpBranch('${b.id}')" ${!canUp ? 'disabled' : ''} class="px-3 py-2 rounded-xl text-xs font-bold ${canUp ? 'bg-emerald-600 text-stone-950' : 'bg-stone-800 text-stone-500'}">
                Subir Rama (${bCost} SP)
            </button>
        </div>
        <div class="space-y-2">
            ${b.skills.map(sk => {
                const rank = hero.skills[sk.id] || 0;
                const prog = getSkillProgression(sk, rank);
                const unlocked = bLvl >= prog.reqMasteryLvl;
                const ok = rank < prog.maxRank && unlocked && hero.sp >= prog.spCost;
                return `
                <div class="bg-stone-950 border border-stone-800 rounded-xl p-3 space-y-1.5">
                    <div class="flex justify-between items-start">
                        <div>
                            <span class="text-xs font-bold text-stone-100">${sk.name}</span>
                            <span class="ml-1 text-[9px] px-1.5 py-0.5 rounded bg-stone-800 text-amber-300 uppercase">${sk.bar === 'pas' ? 'PASIVA' : sk.bar === 'buf' ? 'IMBUE/BUFO' : 'ATAQUE'}</span>
                            <p class="text-[11px] text-stone-400 mt-0.5">${sk.desc}</p>
                            <p class="text-[10px] text-amber-300/80 mt-0.5">${skillStatLine(sk, rank)}</p>
                        </div>
                        <span class="text-xs font-bold text-amber-400">R${rank}/${prog.maxRank}</span>
                    </div>
                    <div class="flex justify-between items-center pt-1">
                        <span class="text-[10px] ${unlocked ? 'text-emerald-400' : 'text-stone-500'}">Req. Rama Nv.${prog.reqMasteryLvl}</span>
                        ${rank < prog.maxRank ? `<button type="button" onclick="learnOrUpSkill('${b.id}','${sk.id}')" ${!ok ? 'disabled' : ''} class="px-3 py-1.5 rounded-lg text-xs font-bold ${ok ? 'bg-amber-600 text-stone-950' : 'bg-stone-800 text-stone-500'}">${rank === 0 ? 'Aprender' : 'Subir'} (${prog.spCost} SP)</button>` : ''}
                    </div>
                </div>`;
            }).join('')}
        </div>
    `;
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
