/* src/data/balance.js — Balance: exp, oro, SP, vida y daño de mobs, factores por nivel */

/* ===== BALANCE v5.1 — todo ajustable aquí ===== */
const ZONE_TOP = [0,    3900, 5200, 8200, 10000, 11600];  // dónde empieza cada franja (nivel mínimo)
const ZONE_BOT = [3900, 5200, 6500, 10000, 11600, 15000]; // dónde termina (nivel máximo)
const BAL = { hitsNormal: 10, hitsChamp: 30, hitsGiant: 85, legendHits: 650 };
function degOfLvl(L) { return Math.min(8, Math.floor((L - 1) / 10) + 1); }
function refStr(L) { return 10 + 1.5 * (L - 1); }
function refAtk(L) { return 16 * DEGREES[degOfLvl(L) - 1].mult + refStr(L) * 3.1; }   // golpe básico de un héroe "tipo" con gear 0% de su grado
function refHp(L) { return 140 + 15 * refStr(L); }
function mobExpBase(L)  { return Math.round(7 + 0.48 * Math.pow(L, 1.72)); }
function mobGoldBase(L) { return Math.max(4, Math.round(3.5 + 0.34 * Math.pow(L, 1.48))); }
function mobSpBase(L)   { return Math.max(1, Math.round(0.35 + L * 0.015)); }
function killsPerLevel(L) { return 10 + 1.05 * L + 0.00075 * L * L * L; }
function legendHp(L) { return Math.floor(refAtk(L) * BAL.legendHits); }
function mobHpFor(L, variant) {
    const hits = variant === 'giant' ? BAL.hitsGiant : variant === 'champion' ? BAL.hitsChamp : BAL.hitsNormal;
    return Math.max(35, Math.floor(refAtk(L) * hits * (0.94 + Math.random() * 0.14)));
}
function mobDmgFor(L, variant, archetype) {
    const mult = DEGREES[degOfLvl(L) - 1].mult;
    const red = 0.45 * (49 * mult + 0.6 * refStr(L));
    const early = 1 + Math.max(0, 8 - L) * 0.06;
    const hits = (variant === 'giant' ? 4.2 : variant === 'champion' ? 7.5 : 14) * early;
    return Math.floor((red + refHp(L) / hits) * (archetype === 'ranged' ? 0.88 : 1));
}
// Factor por diferencia de nivel: penaliza si te sacan niveles (un Giant +10 niveles te borra de 1 hit)
function lvlDiffFactor(heroLvl, mobLvl, kind) {
    const d = mobLvl - heroLvl;
    if (kind === 'exp') {
        if (d >= 0) return Math.min(1.30, 1 + 0.05 * d);
        const k = -d;
        if (k >= 7) return 0;
        return [1, 0.70, 0.45, 0.25, 0.12, 0.05][k] ?? 0.03;
    }
    if (d >= 0) return Math.min(1.15, 1 + 0.03 * d);
    return Math.max(0.25, 1 + 0.1 * d);
}
// El nivel del mob depende de qué tan adentro de la zona estás (no es aleatorio en toda la franja)
function mobLevelAt(z, y) {
    const top = ZONE_TOP[z.id - 1], bot = ZONE_BOT[z.id - 1];
    const frac = Math.max(0, Math.min(1, (y - top) / (bot - top)));
    const lvl = Math.round(z.minLvl + frac * (z.maxLvl - z.minLvl) + (Math.random() * 3 - 1.5));
    return Math.max(z.minLvl, Math.min(z.maxLvl, lvl));
}
