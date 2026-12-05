/* src/data/skills.js — SKILLS v2: ramas de maestría y habilidades definidas por datos (fx) */

// 7 Ramas de Maestría Cap 80 (5 Ataques + 5 Imbue/Bufos + Pasivas)
// =====================================================================
// SKILLS v2 — todo está definido por datos (fx). El motor vive en runSkillEffect().
//  shape: cone | circle | dash | line | proj | chain | ground | heal
//  pow: multiplicador de daño | hits/gap: golpes múltiples | debuff/chance
//  buffs: fx.mods  (dmgRed, hpPct, mpPct, physDmg, magDmg, dmg, physDef, magDef, spd, atkSpd, crit, lifesteal, regenHp, regenMp, mpShield)
//  pasivas: fx.pas (physPct, magPct, hpPct, mpPct, physDefPct, magDefPct, spdPct, crit, cdr, mpRed, regenHp, regenMp, lifesteal, bossDmg)
// =====================================================================
const S = (id, name, bar, type, unlockLvl, stepLvl, spBase, mp, cd, dur, fx, desc) =>
    ({ id, name, bar, type, unlockLvl, stepLvl, spBase, mp, cd, dur, fx, desc });

const MASTERY_BRANCHES = {
    blade: {
        id: 'blade', name: 'Hoja Celestial', icon: '🗡️', reqWeapon: 'sword', tag: 'Espada • STR', color: 'text-red-400',
        skills: [
            S('b_soul',  'Tajo de Alma',        'atk', 'active',  1, 7, 3, 14, 2.5, 0, { shape: 'cone', r: 105, arc: 2.0, pow: 2.2, debuff: 'bleed', chance: 0.6 }, 'Corte frontal. 60% de causar Sangrado.'),
            S('b_pass1', 'Maestría de Filo',    'pas', 'passive',  5, 7, 4, 0, 0, 0, { pas: { physPct: 0.045 } }, 'Pasiva (Espada): +4.5% Daño Físico por rango.'),
            S('b_stun',  'Estocada Rayo',       'atk', 'active', 10, 7, 5, 18, 4.5, 0, { shape: 'dash', dist: 150, w: 46, pow: 2.6, debuff: 'stun', chance: 1 }, 'Embiste hacia el objetivo y lo aturde.'),
            S('b_guard', 'Guardia Hierro',      'buf', 'buff',    14, 7, 6, 28, 8, 180, { mods: { dmgRed: 0.30, physDef: 0.10 } }, 'Bufo (3 min): −30% daño recibido y +10% Def. Física.'),
            S('b_pass2', 'Reflejos de Acero',   'pas', 'passive', 20, 7, 6, 0, 0, 0, { pas: { crit: 1.2, physDefPct: 0.02 } }, 'Pasiva (Espada): +1.2% Crítico y +2% Def. Física por rango.'),
            S('b_chain', 'Espada Cadena',       'atk', 'active',  28, 6, 9, 28, 3.9, 0, { shape: 'cone', r: 110, arc: 2.2, pow: 1.3, hits: 3, gap: 0.13, debuff: 'slow', chance: 0.5 }, 'Golpe triple veloz que puede ralentizar.'),
            S('b_rage',  'Grito de Guerra',     'buf', 'buff',    36, 6, 11, 34, 10, 240, { mods: { physDmg: 0.22, atkSpd: 0.12, physDef: -0.10 } }, 'Bufo (4 min): +22% Daño Físico, +12% Vel. ataque, −10% Defensa.'),
            S('b_sup',   'Filo Supremo',        'atk', 'active',  48, 4, 15, 42, 5.2, 0, { shape: 'proj', speed: 520, pierce: 6, pow: 3.4, debuff: 'bleed', chance: 0.8 }, 'Onda cortante que atraviesa a todos los enemigos.'),
            S('b_exe',   'Ejecución Celestial', 'atk', 'active',  64, 4, 24, 60, 9, 0, { shape: 'cone', r: 125, arc: 1.7, pow: 4.8, execute: { below: 0.35, mult: 1.7 }, debuff: 'bleed', chance: 1 }, 'Golpe devastador: +70% de daño a objetivos bajo 35% de HP.')
        ]
    },
    dragon: {
        id: 'dragon', name: 'Dragón Negro', icon: '🔱', reqWeapon: 'spear', tag: 'Lanza • STR', color: 'text-emerald-400',
        skills: [
            S('d_ghost', 'Lanza Fantasma',      'atk', 'active',  1, 7, 3, 15, 2.7, 0, { shape: 'line', len: 150, w: 36, pow: 2.3, debuff: 'knock', chance: 1 }, 'Estocada larga que empuja a los enemigos.'),
            S('d_pass1', 'Cuerpo Férreo',       'pas', 'passive',  5, 7, 4, 0, 0, 0, { pas: { hpPct: 0.035, physPct: 0.025 } }, 'Pasiva (Lanza): +3.5% HP y +2.5% Daño por rango.'),
            S('d_spin',  'Giro del Dragón',     'atk', 'active', 10, 7, 5, 22, 3.8, 0, { shape: 'circle', r: 150, pow: 1.8 }, 'Barrido circular de 360°.'),
            S('d_vit',   'Aura Vitalidad',      'buf', 'buff',   14, 7, 6, 34, 10, 300, { mods: { hpPct: 0.25, regenHp: 0.004 } }, 'Bufo (5 min): +25% HP máximo y regeneración leve.'),
            S('d_pass2', 'Piel de Dragón',      'pas', 'passive', 20, 7, 6, 0, 0, 0, { pas: { physDefPct: 0.03, regenHp: 0.0006 } }, 'Pasiva (Lanza): +3% Def. Física y regen. por rango.'),
            S('d_quake', 'Impacto Sísmico',     'atk', 'active', 28, 6, 9, 32, 4.8, 0, { shape: 'ground', r: 135, range: 240, pow: 2.3, debuff: 'stun', chance: 0.85 }, 'Golpea el suelo en el objetivo y aturde en área.'),
            S('d_blood', 'Sed del Dragón',      'buf', 'buff',   36, 6, 11, 36, 10, 240, { mods: { lifesteal: 6, physDmg: 0.10 } }, 'Bufo (4 min): +6% Robo de vida y +10% Daño Físico.'),
            S('d_fury',  'Furia del Dragón',    'atk', 'active', 48, 4, 15, 46, 5.5, 0, { shape: 'line', len: 215, w: 42, pow: 2.0, hits: 2, gap: 0.16, debuff: 'knock', chance: 0.7 }, 'Doble estocada perforante de gran alcance.'),
            S('d_ult',   'Descenso del Dragón', 'atk', 'active', 64, 4, 24, 62, 10, 0, { shape: 'ground', r: 170, range: 420, pow: 4.4, debuff: 'stun', chance: 1, leap: true }, 'Salta sobre el objetivo y lo aplasta con un impacto masivo.')
        ]
    },
    wind: {
        id: 'wind', name: 'Viento Cortante', icon: '🏹', reqWeapon: 'bow', tag: 'Arco • STR', color: 'text-sky-400',
        skills: [
            S('w_shot',   'Flecha Certera',          'atk', 'active',  1, 7, 3, 14, 2.4, 0, { shape: 'proj', speed: 560, pow: 2.1 }, 'Disparo rápido y preciso.'),
            S('w_pass1',  'Paso Ligero',             'pas', 'passive',  5, 7, 4, 0, 0, 0, { pas: { physPct: 0.045 } }, 'Pasiva (Arco): +4.5% Daño Físico por rango.'),
            S('w_rain',   'Lluvia de Flechas',       'atk', 'active', 10, 7, 5, 22, 3.5, 0, { shape: 'proj', count: 5, spread: 0.6, speed: 500, pow: 1.15, debuff: 'bleed', chance: 0.4 }, 'Abanico de 5 flechas.'),
            S('w_hawk',   'Ojo de Halcón',           'buf', 'buff',   14, 7, 6, 30, 8, 300, { mods: { atkSpd: 0.20, crit: 10 } }, 'Bufo (5 min): +20% Vel. de ataque y +10% Crítico.'),
            S('w_pass2',  'Pies de Viento',          'pas', 'passive', 20, 7, 6, 0, 0, 0, { pas: { spdPct: 0.02, crit: 0.8 } }, 'Pasiva (Arco): +2% Velocidad y +0.8% Crítico por rango.'),
            S('w_snare',  'Flecha Paralizante',      'atk', 'active', 24, 6, 8, 24, 4.2, 0, { shape: 'proj', speed: 540, pow: 1.8, debuff: 'slow', chance: 1 }, 'Ralentiza fuertemente al objetivo.'),
            S('w_pierce', 'Tiro Perforante',         'atk', 'active', 28, 6, 9, 28, 4.1, 0, { shape: 'proj', speed: 600, pierce: 5, pow: 2.7, debuff: 'bleed', chance: 0.6 }, 'La flecha atraviesa hasta 5 objetivos.'),
            S('w_focus',  'Concentración del Cazador','buf', 'buff',  38, 6, 11, 36, 10, 240, { mods: { physDmg: 0.20, crit: 8 } }, 'Bufo (4 min): +20% Daño Físico y +8% Crítico.'),
            S('w_phx',    'Flecha Fénix',            'atk', 'active', 48, 4, 15, 45, 5.3, 0, { shape: 'proj', speed: 480, splash: 130, pow: 3.5, debuff: 'burn', chance: 1 }, 'Explosión ígnea en área al impactar.'),
            S('w_ult',    'Tormenta de Flechas',     'atk', 'active', 64, 4, 24, 64, 12, 0, { shape: 'ground', r: 185, range: 450, pow: 1.6, hits: 5, gap: 0.2, debuff: 'bleed', chance: 0.5 }, 'Descarga 5 oleadas de flechas sobre una zona.')
        ]
    },
    fire: {
        id: 'fire', name: 'Fuego', icon: '🔥', reqWeapon: null, tag: 'Piromancia • INT', color: 'text-orange-400',
        skills: [
            S('f_imbue', 'Imbue: Llama',      'buf', 'imbue',   1, 7, 2, 22, 4.0, 180, { debuff: 'burn' }, 'Imbue (3 min): Añade daño de Fuego y Quemadura a tus golpes.'),
            S('f_pass1', 'Maestría Ígnea',    'pas', 'passive',  5, 7, 4, 0, 0, 0, { pas: { magPct: 0.045 } }, 'Pasiva: +4.5% Daño Mágico por rango.'),
            S('f_scale', 'Escudo Ígneo',      'buf', 'buff',    10, 7, 5, 30, 8, 300, { mods: { magDef: 0.35, dmgRed: 0.12 } }, 'Bufo (5 min): +35% Def. Mágica y −12% daño recibido.'),
            S('f_ball',  'Bola de Fuego',     'atk', 'active',  14, 7, 7, 26, 3.5, 0, { shape: 'proj', speed: 460, splash: 100, pow: 2.6, debuff: 'burn', chance: 1 }, 'Proyectil explosivo en área con Quemadura.'),
            S('f_pass2', 'Combustión',        'pas', 'passive', 20, 7, 6, 0, 0, 0, { pas: { crit: 1.0, magPct: 0.02 } }, 'Pasiva: +1% Crítico y +2% Daño Mágico por rango.'),
            S('f_wall',  'Muro de Llamas',    'atk', 'active',  28, 6, 10, 34, 4.6, 0, { shape: 'circle', r: 150, pow: 1.9, debuff: 'burn', chance: 1 }, 'Anillo de fuego alrededor de ti.'),
            S('f_meteor','Meteoro',           'atk', 'active',  38, 5, 12, 48, 7, 0, { shape: 'ground', r: 160, range: 420, pow: 3.8, debuff: 'burn', chance: 1 }, 'Un meteoro cae sobre el objetivo.'),
            S('f_phx',   'Llama del Fénix',   'atk', 'active',  48, 4, 16, 52, 6.5, 0, { shape: 'circle', r: 195, pow: 4.0, debuff: 'burn', chance: 1 }, 'Explosión masiva de fuego a tu alrededor.')
        ]
    },
    frost: {
        id: 'frost', name: 'Escarcha', icon: '❄️', reqWeapon: null, tag: 'Hielo • INT', color: 'text-cyan-300',
        skills: [
            S('c_imbue', 'Imbue: Glacial',     'buf', 'imbue',   1, 7, 2, 22, 4.0, 180, { debuff: 'slow' }, 'Imbue (3 min): Daño de Hielo y Ralentización.'),
            S('c_pass1', 'Corazón Helado',     'pas', 'passive',  5, 7, 4, 0, 0, 0, { pas: { physDefPct: 0.04 } }, 'Pasiva: +4% Def. Física por rango.'),
            S('c_armor', 'Armadura Escarcha',  'buf', 'buff',    10, 7, 5, 30, 8, 300, { mods: { physDef: 0.30, dmgRed: 0.12 } }, 'Bufo (5 min): +30% Def. Física y −12% daño recibido.'),
            S('c_lance', 'Lanza de Hielo',     'atk', 'active',  14, 7, 7, 24, 3.4, 0, { shape: 'proj', speed: 520, pow: 2.5, debuff: 'freeze', chance: 0.6 }, 'Proyectil gélido. 60% de congelar.'),
            S('c_pass2', 'Mente Gélida',       'pas', 'passive', 20, 7, 6, 0, 0, 0, { pas: { mpRed: 0.015, magPct: 0.02 } }, 'Pasiva: −1.5% costo de MP y +2% Daño Mágico por rango.'),
            S('c_nova',  'Nova Invernal',      'atk', 'active',  28, 6, 10, 32, 4.5, 0, { shape: 'circle', r: 150, pow: 1.8, debuff: 'slow', chance: 1 }, 'Onda helada que ralentiza a todos.'),
            S('c_snow',  'Muro de Nieve',      'buf', 'buff',    40, 5, 14, 42, 10, 180, { mods: { mpShield: 0.6 } }, 'Bufo (3 min): Absorbe 60% del daño usando MP.'),
            S('c_blizz', 'Ventisca',           'atk', 'active',  56, 4, 20, 58, 11, 0, { shape: 'ground', r: 200, range: 380, pow: 1.5, hits: 4, gap: 0.25, debuff: 'slow', chance: 1 }, 'Tormenta de hielo de 4 pulsos sobre una zona.')
        ]
    },
    thunder: {
        id: 'thunder', name: 'Trueno', icon: '⚡', reqWeapon: null, tag: 'Rayo • INT', color: 'text-yellow-300',
        skills: [
            S('t_imbue', 'Imbue: Relámpago',   'buf', 'imbue',   1, 7, 2, 22, 4.0, 180, { debuff: 'shock' }, 'Imbue (3 min): Daño de Rayo y Shock.'),
            S('t_pass1', 'Espíritu Trueno',    'pas', 'passive',  5, 7, 4, 0, 0, 0, { pas: { spdPct: 0.025 } }, 'Pasiva: +2.5% Velocidad de movimiento por rango.'),
            S('t_walk',  'Paso del Viento',    'buf', 'buff',    10, 7, 5, 26, 6, 300, { mods: { spd: 0.42 } }, 'Bufo (5 min): +42% Velocidad de movimiento.'),
            S('t_chain', 'Cadena Relámpago',   'atk', 'active',  14, 7, 7, 26, 3.4, 0, { shape: 'chain', jumps: 5, range: 240, fall: 0.85, pow: 2.0, debuff: 'shock', chance: 1 }, 'Rebota entre hasta 5 enemigos cercanos.'),
            S('t_conc',  'Concentración',      'buf', 'buff',    20, 6, 9, 34, 8, 300, { mods: { magDmg: 0.30 } }, 'Bufo (5 min): +30% Daño Mágico.'),
            S('t_pass2', 'Sobrecarga',         'pas', 'passive', 26, 6, 8, 0, 0, 0, { pas: { cdr: 2, crit: 0.8 } }, 'Pasiva: +2% Reducción de enfriamiento y +0.8% Crítico por rango.'),
            S('t_bolt',  'Rayo Divino',        'atk', 'active',  36, 5, 12, 40, 6, 0, { shape: 'proj', speed: 900, pow: 4.0, debuff: 'shock', chance: 1 }, 'Un rayo veloz y devastador contra un objetivo.'),
            S('t_storm', 'Tormenta Celestial', 'atk', 'active',  48, 4, 16, 50, 5.6, 0, { shape: 'ground', r: 220, range: 420, pow: 1.7, hits: 4, gap: 0.22, debuff: 'shock', chance: 0.6 }, 'Rayos continuos sobre un área amplia.')
        ]
    },
    qi: {
        id: 'qi', name: 'Artes Internas Qi', icon: '☯️', reqWeapon: null, tag: 'Soporte • INT', color: 'text-purple-300',
        skills: [
            S('q_heal',  'Palma Curativa',     'buf', 'active',   4, 7, 3, 24, 5.0, 0, { shape: 'heal', base: 65, mag: 1.4, auto: 0.6 }, 'Restaura HP escalado con INT.'),
            S('q_pass1', 'Meridianos Qi',      'pas', 'passive',  5, 7, 4, 0, 0, 0, { pas: { mpPct: 0.045 } }, 'Pasiva: +4.5% MP máximo por rango.'),
            S('q_harm',  'Armonía Vital',      'buf', 'buff',    10, 7, 5, 30, 8, 300, { mods: { regenHp: 0.008, regenMp: 0.010 } }, 'Bufo (5 min): Regenera 0.8% HP y 1% MP por segundo.'),
            S('q_decay', 'Sello Debilidad',    'atk', 'active',  18, 6, 8, 28, 6.0, 0, { shape: 'circle', r: 140, pow: 0.9, debuff: 'decay', chance: 1 }, 'Reduce la Defensa de los enemigos cercanos.'),
            S('q_pass2', 'Flujo Vital',        'pas', 'passive', 24, 6, 7, 0, 0, 0, { pas: { regenHp: 0.0008, mpRed: 0.01 } }, 'Pasiva: regeneración de HP y −1% costo de MP por rango.'),
            S('q_aegis', 'Égida Qi',           'buf', 'buff',    32, 6, 10, 38, 10, 240, { mods: { dmgRed: 0.20, magDef: 0.25, regenMp: 0.006 } }, 'Bufo (4 min): −20% daño recibido, +25% Def. Mágica y regen. de MP.'),
            S('q_mend',  'Sanación Mayor',     'buf', 'active',  44, 5, 14, 70, 14, 0, { shape: 'heal', base: 220, mag: 3.0, auto: 0.45 }, 'Curación mayor escalada con INT.')
        ]
    }
};
