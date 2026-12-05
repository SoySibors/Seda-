/* src/data/heroes.js — Razas, oficios base, afinidades, sellos, grados D1-D8, slots de equipo */

// Razas y Sexos con apariencia neutra (misma túnica de iniciado)
const HERO_RACES = [
    { id: 'human_m', name: 'Humano',       skin: '#ffedd5', hair: '#1c1917', eyes: '#292524', horns: false, ears: 'normal', tail: false, longHair: false },
    { id: 'human_f', name: 'Humana',       skin: '#ffedd5', hair: '#3f2e21', eyes: '#292524', horns: false, ears: 'normal', tail: false, longHair: true },
    { id: 'elf_m',   name: 'Elfo',         skin: '#fef3c7', hair: '#fde68a', eyes: '#0284c7', horns: false, ears: 'elf',    tail: false, longHair: false },
    { id: 'elf_f',   name: 'Elfa',         skin: '#fef3c7', hair: '#f59e0b', eyes: '#0284c7', horns: false, ears: 'elf',    tail: false, longHair: true },
    { id: 'beast_m', name: 'Hombre Bestia',skin: '#e0ac69', hair: '#78350f', eyes: '#d97706', horns: false, ears: 'beast',  tail: true,  longHair: false },
    { id: 'beast_f', name: 'Mujer Bestia', skin: '#f1c27d', hair: '#92400e', eyes: '#d97706', horns: false, ears: 'beast',  tail: true,  longHair: true },
    { id: 'demon_m', name: 'Demonio',      skin: '#cbd5e1', hair: '#1e1b4b', eyes: '#ef4444', horns: true,  ears: 'normal', tail: true,  longHair: false },
    { id: 'demon_f', name: 'Demonia',      skin: '#e2e8f0', hair: '#4c1d95', eyes: '#ef4444', horns: true,  ears: 'normal', tail: true,  longHair: true }
];

// 4 Oficios de Base (1% - 35% para mantener riesgo real en Alquimia/Taller)
const BASE_JOBS = [
    { id: 'workshop', name: 'Taller',      icon: '🔨', desc: 'Rerrollea % de calidad de stats y repara durabilidad.', color: 'text-amber-300' },
    { id: 'alchemy',  name: 'Alquimia',    icon: '⚗️', desc: 'Sube +1/+2... con Elixires y graba líneas Blues.', color: 'text-purple-300' },
    { id: 'merchant', name: 'Comerciante', icon: '🐪', desc: 'Aumenta recompensa en misiones de transporte de mercancía.', color: 'text-emerald-300' },
    { id: 'socketing',name: 'Engarce D8',  icon: '💎', desc: 'Engarza Talismanes en equipo Grado 8 (Nv. 71+).', color: 'text-sky-300' }
];

// Afinidades Elementales / Marciales Estrictas (1% - 35%)
const AFFINITIES = [
    { id: 'fire',    name: 'Afinidad de Fuego' },
    { id: 'frost',   name: 'Afinidad de Escarcha' },
    { id: 'thunder', name: 'Afinidad de Trueno' },
    { id: 'qi',      name: 'Afinidad Interna Qi' },
    { id: 'blade',   name: 'Afinidad de Espada' },
    { id: 'dragon',  name: 'Afinidad de Lanza' },
    { id: 'wind',    name: 'Afinidad de Arco' }
];

// Sellos Especiales (1.25x, 1.45x, 1.70x)
const SEALS = {
    normal: { id: 'normal', label: '',                  mult: 1.00, css: '',          color: 'text-stone-200' },
    star:   { id: 'star',   label: '⭐ Sello Estrella', mult: 1.25, css: 'seal-star', color: 'text-sky-300' },
    moon:   { id: 'moon',   label: '🌙 Sello Luna',     mult: 1.45, css: 'seal-moon', color: 'text-purple-300' },
    sun:    { id: 'sun',    label: '☀️ Sello Sol',      mult: 1.70, css: 'seal-sun',  color: 'text-amber-300' }
};

// 8 Grados (D1 a D8) hasta Cap 80
const DEGREES = [
    { deg: 1, reqLvl: 1,  mult: 1.0,  price: 120 },
    { deg: 2, reqLvl: 11, mult: 1.75, price: 480 },
    { deg: 3, reqLvl: 21, mult: 2.8,  price: 1500 },
    { deg: 4, reqLvl: 31, mult: 4.3,  price: 4200 },
    { deg: 5, reqLvl: 41, mult: 6.4,  price: 10500 },
    { deg: 6, reqLvl: 51, mult: 9.2,  price: 24000 },
    { deg: 7, reqLvl: 61, mult: 13.0, price: 52000 },
    { deg: 8, reqLvl: 71, mult: 18.2, price: 110000 }
];

const ARMOR_SLOTS = [
    { key: 'head',     label: 'Casco',      icon: '🪖', mult: 0.85 },
    { key: 'chest',    label: 'Pechera',    icon: '🥋', mult: 1.35 },
    { key: 'shoulder', label: 'Hombreras',  icon: '🛡️', mult: 0.80 },
    { key: 'hands',    label: 'Guantes',    icon: '🧤', mult: 0.70 },
    { key: 'legs',     label: 'Pantalones', icon: '👖', mult: 1.10 },
    { key: 'feet',     label: 'Botas',      icon: '👢', mult: 0.75 }
];

const ARMOR_CLASSES = [
    { id: 'heavy', label: 'Pesada', icon: '🛡️', pDefM: 1.35, mDefM: 0.65, spdBonus: 0,    mpCostM: 1.0 },
    { id: 'light', label: 'Media',  icon: '🦺', pDefM: 1.00, mDefM: 1.00, spdBonus: 0.05, mpCostM: 0.95 },
    { id: 'robe',  label: 'Túnica', icon: '👘', pDefM: 0.65, mDefM: 1.35, spdBonus: 0.10, mpCostM: 0.85 }
];

const ACCESSORY_SLOTS = [
    { key: 'necklace', label: 'Collar',     icon: '📿', mult: 1.2 },
    { key: 'earring',  label: 'Pendientes', icon: '✨', mult: 1.0 },
    { key: 'ring1',    label: 'Anillo I',   icon: '💍', mult: 0.9 },
    { key: 'ring2',    label: 'Anillo II',  icon: '💍', mult: 0.9 }
];
