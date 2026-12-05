/* src/data/items.js — Catálogo de ítems, materiales por tipo, drops y migración de saves */

const ITEM_TEMPLATES = {};

function initItemCatalog() {
    const weapons = [
        { sub: 'sword', name: 'Espada', icon: '🗡️', hands: 1, pAtk: 16, mAtk: 12, range: 92,  cd: 0.74 },
        { sub: 'spear', name: 'Lanza',  icon: '🔱', hands: 2, pAtk: 21, mAtk: 17, range: 132, cd: 0.86 },
        { sub: 'bow',   name: 'Arco',   icon: '🏹', hands: 2, pAtk: 18, mAtk: 14, range: 310, cd: 0.76 }
    ];

    DEGREES.forEach(d => {
        weapons.forEach(w => {
            const id = `wpn_${w.sub}_d${d.deg}`;
            ITEM_TEMPLATES[id] = {
                id, slotType: 'weapon', subType: w.sub, hands: w.hands,
                degree: d.deg, reqLvl: d.reqLvl, name: `${w.name} D${d.deg}`, icon: w.icon,
                basePAtk: Math.round(w.pAtk * d.mult),
                baseMAtk: Math.round(w.mAtk * d.mult),
                range: w.range, cd: w.cd, buyPrice: d.price, stackable: false, hasDurability: true
            };
        });

        // Escudo (1 mano)
        const shId = `shield_d${d.deg}`;
        ITEM_TEMPLATES[shId] = {
            id: shId, slotType: 'shield', degree: d.deg, reqLvl: d.reqLvl,
            name: `Escudo D${d.deg}`, icon: '🛡️',
            basePDef: Math.round(10 * d.mult), baseMDef: Math.round(8 * d.mult), baseBlock: 14,
            buyPrice: Math.round(d.price * 0.75), stackable: false, hasDurability: true
        };

        // 6 Piezas de Armadura en 3 estilos (Pesada, Media, Túnica)
        ARMOR_CLASSES.forEach(ac => {
            ARMOR_SLOTS.forEach(as => {
                const aId = `arm_${ac.id}_${as.key}_d${d.deg}`;
                ITEM_TEMPLATES[aId] = {
                    id: aId, slotType: as.key, armorClass: ac.id, degree: d.deg, reqLvl: d.reqLvl,
                    name: `${as.label} ${ac.label} D${d.deg}`, icon: as.icon,
                    basePDef: Math.round(7 * d.mult * as.mult * ac.pDefM),
                    baseMDef: Math.round(7 * d.mult * as.mult * ac.mDefM),
                    baseParry: Math.round(6 * d.mult * as.mult),
                    buyPrice: Math.round(d.price * 0.42 * as.mult), stackable: false, hasDurability: true
                };
            });
        });

        // 4 Accesorios (sin durabilidad)
        ACCESSORY_SLOTS.forEach(acc => {
            const cId = `acc_${acc.key}_d${d.deg}`;
            ITEM_TEMPLATES[cId] = {
                id: cId, slotType: acc.key, degree: d.deg, reqLvl: d.reqLvl,
                name: `${acc.label} D${d.deg}`, icon: acc.icon,
                baseAbsorb: Math.round(4 * d.mult * acc.mult),
                buyPrice: Math.round(d.price * 0.55 * acc.mult), stackable: false, hasDurability: false
            };
        });
    });

    // Consumibles, Pills, Pets, Materiales Universales y Talismanes D8
    const extras = [
        // Pociones HP/MP
        { id: 'pot_hp_s', cat: 'consumable', name: 'Poción HP Small',  icon: '❤️', val: 140,  buyPrice: 8,  stackable: true, desc: 'Recupera 140 HP (CD 1s).' },
        { id: 'pot_hp_m', cat: 'consumable', name: 'Poción HP Medium', icon: '💖', val: 460,  buyPrice: 26,  stackable: true, desc: 'Recupera 460 HP (CD 1s).' },
        { id: 'pot_hp_l', cat: 'consumable', name: 'Poción HP Large',  icon: '❣️', val: 1450, buyPrice: 80, stackable: true, desc: 'Recupera 1,450 HP (CD 1s).' },
        { id: 'pot_mp_s', cat: 'consumable', name: 'Poción MP Small',  icon: '💧', val: 120,  buyPrice: 9,  stackable: true, desc: 'Recupera 120 MP (CD 1s).' },
        { id: 'pot_mp_m', cat: 'consumable', name: 'Poción MP Medium', icon: '💠', val: 400,  buyPrice: 28,  stackable: true, desc: 'Recupera 400 MP (CD 1s).' },
        { id: 'pot_mp_l', cat: 'consumable', name: 'Poción MP Large',  icon: '🔷', val: 1200, buyPrice: 85, stackable: true, desc: 'Recupera 1,200 MP (CD 1s).' },
        // Pills por segundos (no quitan stun/empuje/derribo)
        { id: 'pill_s',   cat: 'consumable', name: 'Pill Small (-2s)',  icon: '💊', sec: 2,    buyPrice: 12,  stackable: true, desc: 'Reduce 2s de debuffs activos (no stun/derribo).' },
        { id: 'pill_m',   cat: 'consumable', name: 'Pill Medium (-5s)', icon: '💊', sec: 5,    buyPrice: 30, stackable: true, desc: 'Reduce 5s de debuffs activos (no stun/derribo).' },
        { id: 'pill_l',   cat: 'consumable', name: 'Pill Large (-10s)', icon: '💊', sec: 10,   buyPrice: 70, stackable: true, desc: 'Reduce 10s de debuffs activos (no stun/derribo).' },
        // Retorno y Fénix
        { id: 'return_scroll',   cat: 'consumable', name: 'Pergamino Retorno',  icon: '🌀', buyPrice: 25,  stackable: true, desc: 'Vuelve a la ciudad guardada (2.5s).' },
        { id: 'phoenix_feather', cat: 'consumable', name: 'Pluma de Fénix',     icon: '🪶', buyPrice: 600, noShop: true, stackable: true, desc: 'Solo Drop. Revive al instante en combate.' },
        // Pets & Consumibles de Pet (0 oro en establo para testeo)
        { id: 'pet_grab',      cat: 'pet', petType: 'grab',      name: 'Grab Pet (Recolección)', icon: '🐒', buyPrice: 0, stable: true, stackable: false, desc: 'Recoge drops según tu filtro global.' },
        { id: 'pet_transport', cat: 'pet', petType: 'transport', name: 'Pet de Transporte',      icon: '🐪', buyPrice: 0, stable: true, stackable: false, desc: 'Con HP, inmune a debuffs. Necesario para Comerciante.' },
        { id: 'pet_attack',    cat: 'pet', petType: 'attack',    name: 'Pet de Ataque (Tigre)',  icon: '🐅', buyPrice: 0, stable: true, stackable: false, desc: 'Ataca enemigos. Tiene HP y Energía.' },
        { id: 'pet_heal',      cat: 'pet_item', name: 'Cura de Pet',    icon: '🩹', val: 350, buyPrice: 0, stable: true, stackable: true, desc: 'Recupera HP del Pet de Transporte o Ataque.' },
        { id: 'pet_food',      cat: 'pet_item', name: 'Comida de Pet',  icon: '🍖', val: 40,  buyPrice: 0, stable: true, stackable: true, desc: 'Recupera Energía del Pet de Ataque.' },
        { id: 'pet_revive',    cat: 'pet_item', name: 'Revivir Pet',    icon: '💖', buyPrice: 0, stable: true, stackable: true, desc: 'Revive a un Pet caído desde el Establo.' },
        // Materiales Universales (consumen más según DG)
        { id: 'lock_stone',    cat: 'material', name: 'Piedra de Sello Taller',icon: '🔒', buyPrice: 600, noShop: true, stackable: true, matKind: 'stone', desc: 'Taller: Bloquea 1 stat permanentemente.' },
        { id: 'summon_scroll', cat: 'special',  name: 'Pergamino Invocación',  icon: '📜', buyPrice: 4500, stackable: true, desc: 'Invoca un nuevo discípulo.' }
    ];
    extras.forEach(x => { ITEM_TEMPLATES[x.id] = x; });

    // Materiales por TIPO de equipo (sirven para todos los grados; el grado solo cambia la cantidad)
    MAT_TYPES.forEach(t => {
        ITEM_TEMPLATES['mineral_' + t.id]  = { id: 'mineral_' + t.id,  cat: 'material', matKind: 'mineral', matType: t.id, name: `Mineral de ${t.label}`,   icon: '⛏️', buyPrice: 180, noShop: true, stackable: true, desc: `Taller: rerrollea % de ${t.plural}. Sirve para todos los grados.` };
        ITEM_TEMPLATES['elixir_' + t.id]   = { id: 'elixir_' + t.id,   cat: 'material', matKind: 'elixir',  matType: t.id, name: `Elixir de ${t.label}`,    icon: '🧪', buyPrice: 450, noShop: true, stackable: true, desc: `Alquimia: sube el + de ${t.plural}. Sirve para todos los grados.` };
        ITEM_TEMPLATES['talisman_' + t.id] = { id: 'talisman_' + t.id, cat: 'material', matKind: 'stone',   matType: t.id, name: `Talismán D8 de ${t.label}`, icon: '🔮', buyPrice: 900, noShop: true, stackable: true, desc: `Engarce D8 (Nv.71+) en ${t.plural}.` };
    });
    BLUE_TYPES.forEach(b => {
        ITEM_TEMPLATES['blue_' + b.id] = { id: 'blue_' + b.id, cat: 'material', matKind: 'stone', name: `Piedra Blue de ${b.label}`, icon: '💠', buyPrice: 300, noShop: true, stackable: true, desc: `Alquimia: graba una línea azul de ${b.label}.` };
    });
}
const MAT_TYPES = [
    { id: 'weapon', label: 'Arma',      plural: 'armas' },
    { id: 'shield', label: 'Escudo',    plural: 'escudos' },
    { id: 'armor',  label: 'Protector', plural: 'protectores (armadura)' },
    { id: 'acc',    label: 'Accesorio', plural: 'accesorios' }
];
const BLUE_TYPES = [
    { id: 'str', label: 'STR' }, { id: 'int', label: 'INT' }, { id: 'hp', label: 'HP' },
    { id: 'mp', label: 'MP' }, { id: 'crit', label: 'Crítico' }
];
function matTypeOfTpl(tpl) {
    if (tpl.slotType === 'weapon') return MAT_TYPES[0];
    if (tpl.slotType === 'shield') return MAT_TYPES[1];
    if (String(tpl.id).startsWith('acc_')) return MAT_TYPES[3];
    return MAT_TYPES[2];
}
function pickMaterialDrop(deg) {
    const r = Math.random();
    const t = MAT_TYPES[Math.floor(Math.random() * 4)].id;
    if (deg === 8 && r < 0.10) return 'talisman_' + t;
    if (r < 0.50) return 'mineral_' + t;
    if (r < 0.75) return 'elixir_' + t;
    return 'blue_' + BLUE_TYPES[Math.floor(Math.random() * BLUE_TYPES.length)].id;
}
function pickPotionDrop(L) {
    let tier = L <= 22 ? 's' : L <= 52 ? 'm' : 'l';
    if (tier !== 's' && Math.random() < 0.25) tier = tier === 'l' ? 'm' : 's';
    const r = Math.random();
    return r < 0.45 ? `pot_hp_${tier}` : r < 0.85 ? `pot_mp_${tier}` : `pill_${tier}`;
}
function migrateLegacyItems(gs) {
    gs.contracts = gs.contracts || {};
    if (gs.activeQuest && gs.activeQuest.contractId) { gs.contracts[gs.activeQuest.contractId] = { kills: gs.activeQuest.kills || 0 }; gs.activeQuest = null; }
    const map = { uni_mineral: 'mineral_weapon', uni_elixir: 'elixir_weapon', blue_stone: 'blue_str', d8_talisman: 'talisman_weapon' };
    [gs.inventory, gs.storage].forEach(c => (c || []).forEach(i => { if (map[i.templateId]) i.templateId = map[i.templateId]; }));
    (gs.heroes || []).forEach(h => {
        if (!Array.isArray(h.atkSlots)) h.atkSlots = [];
        if (!Array.isArray(h.bufSlots)) h.bufSlots = [];
        while (h.atkSlots.length < 6) h.atkSlots.push(null);
        while (h.bufSlots.length < 6) h.bufSlots.push(null);
    });
}
initItemCatalog();
