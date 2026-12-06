/* src/ui/charselect.js — Selección de héroe, invocación y sacrificio */

/* ============================================================================
   3. PANTALLA DE SELECCIÓN, INVOCACIÓN Y SACRIFICIO DE HÉROES (MÁX 6)
   ============================================================================ */

let uiState = {
    activeTab: 'heroes',
    citySubTab: 'inv',
    invFilter: 'all',
    selectedMastery: 'blade',
    summonRace: 'human_m',
    summonWeapon: 'sword',
    workshopSlot: 'weapon',
    alchemySlot: 'weapon',
    shopCat: 'weapon',
    shopDeg: undefined,
    shopScroll: 0,
    blueStat: 'str',
    socketSlot: 'weapon',
    buyId: null,
    buyQty: 1,
    combatInvFilter: 'all',
    combatBranch: 'blade'
};

function renderPortraitSVG(raceId, size = 56) {
    const r = HERO_RACES.find(x => x.id === raceId) || HERO_RACES[0];
    return `
    <svg width="${size}" height="${size}" viewBox="0 0 80 80" class="rounded-2xl border border-stone-700 bg-stone-900 shrink-0 pointer-events-none">
        <rect width="80" height="80" rx="14" fill="#1c1917"/>
        ${r.horns ? `<path d="M26 24 L20 11 L32 20 Z M54 24 L60 11 L48 20 Z" fill="#dc2626"/>` : ''}
        ${r.ears === 'elf' ? `<path d="M25 34 L15 29 L26 39 Z M55 34 L65 29 L54 39 Z" fill="${r.skin}"/>` : ''}
        ${r.ears === 'beast' ? `<path d="M26 23 L23 11 L34 19 Z M54 23 L57 11 L46 19 Z" fill="${r.hair}"/>` : ''}
        <!-- Misma túnica neutra de iniciado -->
        <path d="M15 78 C15 56, 65 56, 65 78 Z" fill="#44403c"/>
        <path d="M29 57 L40 73 L51 57" fill="none" stroke="#d6d3d1" stroke-width="2.5"/>
        <rect x="35" y="45" width="10" height="11" rx="3" fill="${r.skin}"/>
        <circle cx="40" cy="35" r="14.5" fill="${r.skin}"/>
        <circle cx="34.5" cy="35" r="1.8" fill="${r.eyes}"/>
        <circle cx="45.5" cy="35" r="1.8" fill="${r.eyes}"/>
        <path d="M37 42 Q40 43.5 43 42" fill="none" stroke="#78350f" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M25 34 C25 18, 55 18, 55 34 C51 24, 29 24, 25 34 Z" fill="${r.hair}"/>
        ${r.longHair ? `<path d="M25 32 L22 52 M55 32 L58 52" stroke="${r.hair}" stroke-width="4" stroke-linecap="round"/>` : ''}
    </svg>`;
}

function showCharSelectScreen() {
    // La selección de personaje es la única pantalla previa al mundo; nunca mostramos el hub estático.
    document.getElementById('main-app').classList.add('hidden');
    document.getElementById('combat-screen').classList.add('hidden');
    if (typeof closeAppModal === 'function') closeAppModal();
    if (world) { world.active = false; }
    if (worldLoopId) { cancelAnimationFrame(worldLoopId); worldLoopId = null; }
    document.getElementById('screen-charselect').classList.remove('hidden');

    document.getElementById('cs-account-name').textContent = gameState.accountId;
    document.getElementById('cs-slot-count').textContent = `${gameState.heroes.length}/${MAX_HEROES_PER_ACCOUNT}`;
    document.getElementById('cs-scrolls').textContent = gameState.resources.scrolls;
    document.getElementById('cs-essences').textContent = gameState.resources.essences;

    const list = document.getElementById('cs-heroes-list');
    if (gameState.heroes.length === 0) {
        list.innerHTML = `
            <div class="card-sro rounded-2xl p-6 text-center space-y-3 mt-4">
                <span class="text-4xl block">📜</span>
                <h3 class="text-base font-bold text-amber-400">Sin Discípulos en esta Cuenta</h3>
                <p class="text-xs text-stone-400">Usa tu <b>Pergamino Inicial</b> para invocar tu primer discípulo.</p>
                <button type="button" onclick="openSummonModal()" class="w-full py-3 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 text-stone-950 font-imperial font-extrabold text-xs">
                    📜 INVOCAR PRIMER DISCÍPULO
                </button>
            </div>
        `;
        return;
    }

    list.innerHTML = gameState.heroes.map(h => {
        const race = HERO_RACES.find(r => r.id === h.raceId) || HERO_RACES[0];
        const job = BASE_JOBS.find(j => j.id === h.jobBonus.jobId);
        const aff = AFFINITIES.find(a => a.id === h.affinityBonus.affId);
        const wpn = h.equipment.weapon ? ITEM_TEMPLATES[h.equipment.weapon.templateId] : null;
        const workingJob = Object.keys(gameState.baseJobs).find(k => gameState.baseJobs[k] === h.id);

        return `
        <div class="card-sro rounded-2xl p-3.5 space-y-2.5">
            <div class="flex items-center gap-3">
                ${renderPortraitSVG(h.raceId, 60)}
                <div class="flex-1 min-w-0">
                    <div class="flex items-center justify-between">
                        <span class="font-bold text-sm text-amber-300 truncate">${h.name}</span>
                        <span class="text-xs text-amber-400 font-bold">${'★'.repeat(h.stars)}</span>
                    </div>
                    <span class="text-[11px] text-stone-400 block">${race.name} • Nv.<b>${h.level}</b>/80 • ${wpn ? `${wpn.icon} ${wpn.name}` : '👊 Sin Arma'}</span>
                    <div class="flex flex-wrap gap-1 mt-1">
                        <span class="text-[10px] bg-stone-950 border border-stone-800 px-1.5 py-0.5 rounded ${job.color}">${job.icon} ${job.name} +${h.jobBonus.pct}%</span>
                        <span class="text-[10px] bg-stone-950 border border-stone-800 px-1.5 py-0.5 rounded text-amber-300">✨ ${aff.name} +${h.affinityBonus.pct}%</span>
                    </div>
                </div>
            </div>
            <div class="flex items-center gap-2 pt-1 border-t border-stone-800/80">
                <button type="button" onclick="enterCityWithHero('${h.id}')" class="flex-1 py-2.5 rounded-xl bg-emerald-600 text-stone-950 font-extrabold text-xs active:scale-95">
                    ⚔️ Entrar al Mundo
                </button>
                <button type="button" onclick="confirmSacrificeHero('${h.id}')" ${workingJob ? 'disabled' : ''} class="px-3 py-2.5 rounded-xl text-xs font-bold ${workingJob ? 'bg-stone-900 text-stone-600' : 'bg-red-950/90 border border-red-500/40 text-red-200 active:scale-95'}">
                    ${workingJob ? 'En Oficio' : '🔥 Sacrificar'}
                </button>
            </div>
        </div>`;
    }).join('');
}

function enterCityWithHero(heroId) {
    gameState.selectedHeroId = heroId;
    gameState.currentCityId = CITIES[gameState.currentCityId] ? gameState.currentCityId : 'north';
    saveGame();
    document.getElementById('screen-charselect').classList.add('hidden');
    document.getElementById('main-app').classList.add('hidden');
    // Entrar directamente al mundo: el personaje aparece dentro de su última ciudad.
    launchOpenWorld(gameState.currentCityId, 'inside');
}

function returnToCharSelect() {
    saveGame();
    showCharSelectScreen();
}

function confirmSacrificeHero(heroId) {
    const h = gameState.heroes.find(x => x.id === heroId);
    if (!h) return;
    openAppModal('Sacrificar Discípulo', `
        <div class="space-y-3 text-xs">
            <p class="text-stone-300">¿Deseas sacrificar a <b>${h.name}</b> (Nv.${h.level})? El discípulo desaparecerá de la cuenta y obtendrás <b>+1 Esencia de Estrella (🌟)</b>, el único material para subir estrellas a tu héroe principal.</p>
            <button type="button" onclick="executeSacrificeHero('${heroId}')" class="w-full py-3 rounded-xl bg-red-700 text-white font-bold text-xs">
                🔥 Confirmar Sacrificio (+1 🌟)
            </button>
        </div>
    `);
}

function executeSacrificeHero(heroId) {
    gameState.heroes = gameState.heroes.filter(x => x.id !== heroId);
    if (gameState.selectedHeroId === heroId) {
        gameState.selectedHeroId = gameState.heroes[0]?.id || null;
    }
    gameState.resources.essences += 1;
    saveGame();
    closeAppModal();
    showCharSelectScreen();
    showToast('Has obtenido +1 🌟 Esencia de Estrella.', 'success');
}

function openSummonModal() {
    if (gameState.heroes.length >= MAX_HEROES_PER_ACCOUNT) {
        openAppModal('Límite de Discípulos (6/6)', `
            <div class="space-y-3 text-xs">
                <p class="text-amber-300 font-bold">Tu cuenta ya alcanzó el máximo de 6 discípulos.</p>
                <p class="text-stone-300">Para invocar uno nuevo, primero <b>sacrifica</b> un discípulo libre en la pantalla de selección (obtendrás <b>+1 🌟 Esencia de Estrella</b>).</p>
                <button type="button" onclick="closeAppModal()" class="w-full py-2.5 rounded-xl bg-stone-800 text-stone-200 font-bold">Entendido</button>
            </div>
        `);
        return;
    }
    if (gameState.resources.scrolls <= 0) {
        showToast('No tienes Pergaminos de Invocación.', 'error');
        return;
    }

    uiState.summonRace = HERO_RACES[0].id;
    uiState.summonWeapon = 'sword';

    openAppModal('Altar de Invocación', `
        <div class="space-y-3">
            <p class="text-xs text-stone-400">Todos los iniciados llevan la misma túnica básica, las mismas stats y <b>2 SP iniciales</b>. El destino asigna 1 Oficio y 1 Afinidad estricta.</p>

            <div>
                <label class="text-[11px] font-bold uppercase text-amber-300 block mb-1">1. Nombre Obligatorio</label>
                <input id="summon-name-input" oninput="validateSummonName()" type="text" maxlength="16" placeholder="Escribe un nombre..." class="w-full bg-stone-950 border border-stone-700 focus:border-amber-400 rounded-xl px-3 py-2 text-sm text-white outline-none">
                <p id="summon-name-warn" class="text-[10px] text-rose-400 mt-1">Escribe al menos 2 letras para invocar.</p>
            </div>

            <div>
                <label class="text-[11px] font-bold uppercase text-amber-300 block mb-1">2. Raza y Sexo (Apariencia Neutra)</label>
                <div class="grid grid-cols-4 gap-1.5">
                    ${HERO_RACES.map(r => `
                        <button type="button" data-race="${r.id}" onclick="selectSummonRace('${r.id}')" class="race-opt p-1.5 rounded-xl border flex flex-col items-center gap-1 ${uiState.summonRace === r.id ? 'border-amber-400 bg-amber-500/20' : 'border-stone-800 bg-stone-950'}">
                            ${renderPortraitSVG(r.id, 38)}
                            <span class="text-[9px] font-bold text-center leading-tight pointer-events-none">${r.name}</span>
                        </button>
                    `).join('')}
                </div>
            </div>

            <div>
                <label class="text-[11px] font-bold uppercase text-amber-300 block mb-1">3. Arma Inicial (Grado 1 - 0%)</label>
                <div class="grid grid-cols-3 gap-2">
                    ${[
                        { id: 'sword', label: 'Espada D1', icon: '🗡️' },
                        { id: 'spear', label: 'Lanza D1',  icon: '🔱' },
                        { id: 'bow',   label: 'Arco D1',   icon: '🏹' }
                    ].map(w => `
                        <button type="button" data-wpn="${w.id}" onclick="selectSummonWeapon('${w.id}')" class="wpn-opt p-2 rounded-xl border text-center ${uiState.summonWeapon === w.id ? 'border-amber-400 bg-amber-500/20 text-amber-200' : 'border-stone-800 bg-stone-950 text-stone-400'}">
                            <span class="text-base block pointer-events-none">${w.icon}</span>
                            <span class="text-[11px] font-bold pointer-events-none">${w.label}</span>
                        </button>
                    `).join('')}
                </div>
            </div>

            <button type="button" id="btn-confirm-summon" onclick="confirmSummonHero()" disabled class="w-full py-3 rounded-xl bg-stone-800 text-stone-500 font-imperial font-extrabold text-xs cursor-not-allowed">
                📜 INVOCAR (1 PERGAMINO)
            </button>
        </div>
    `);
}

function selectSummonRace(raceId) {
    uiState.summonRace = raceId;
    document.querySelectorAll('.race-opt').forEach(btn => {
        const active = btn.dataset.race === raceId;
        btn.className = active
            ? 'race-opt p-1.5 rounded-xl border flex flex-col items-center gap-1 border-amber-400 bg-amber-500/20'
            : 'race-opt p-1.5 rounded-xl border flex flex-col items-center gap-1 border-stone-800 bg-stone-950';
    });
}

function selectSummonWeapon(wpnId) {
    uiState.summonWeapon = wpnId;
    document.querySelectorAll('.wpn-opt').forEach(btn => {
        const active = btn.dataset.wpn === wpnId;
        btn.className = active
            ? 'wpn-opt p-2 rounded-xl border text-center border-amber-400 bg-amber-500/20 text-amber-200'
            : 'wpn-opt p-2 rounded-xl border text-center border-stone-800 bg-stone-950 text-stone-400';
    });
}

function validateSummonName() {
    const inp = document.getElementById('summon-name-input');
    const warn = document.getElementById('summon-name-warn');
    const btn = document.getElementById('btn-confirm-summon');
    if (!inp || !btn) return;
    const ok = inp.value.trim().length >= 2;
    warn.classList.toggle('hidden', ok);
    btn.disabled = !ok;
    btn.className = ok
        ? 'w-full py-3 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 text-stone-950 font-imperial font-extrabold text-xs shadow-lg active:scale-95'
        : 'w-full py-3 rounded-xl bg-stone-800 text-stone-500 font-imperial font-extrabold text-xs cursor-not-allowed';
}

function makeItemInstance(templateId, qualPct = 0, seal = 'normal', plus = 0, blues = [], socket = null) {
    const tpl = ITEM_TEMPLATES[templateId];
    return {
        templateId,
        qual: { stat1: qualPct, stat2: qualPct, stat3: qualPct },
        lockedStat: null, // 'stat1' | 'stat2' | 'stat3' bloqueada permanentemente
        seal,
        plus,
        blues, // [{ type: 'str'|'int'|'hp'|'mp'|'crit', val: number }]
        socket, // { tier: 'Bajo'|'Medio'|'Alto', stat: 'bossDmg'|'lifesteal'|'cdr', val: number }
        dur: tpl.hasDurability ? 100 : null,
        maxDur: tpl.hasDurability ? 100 : null
    };
}

function confirmSummonHero() {
    const name = document.getElementById('summon-name-input')?.value.trim() || '';
    if (name.length < 2 || gameState.resources.scrolls <= 0 || gameState.heroes.length >= MAX_HEROES_PER_ACCOUNT) return;

    const job = BASE_JOBS[Math.floor(Math.random() * BASE_JOBS.length)];
    const jobPct = Math.floor(Math.random() * 35) + 1; // 1% - 35%
    const aff = AFFINITIES[Math.floor(Math.random() * AFFINITIES.length)];
    const affPct = Math.floor(Math.random() * 35) + 1; // 1% - 35%

    const eq = {
        weapon: makeItemInstance(`wpn_${uiState.summonWeapon}_d1`, 0, 'normal', 0),
        shield: uiState.summonWeapon === 'sword' ? makeItemInstance('shield_d1', 0, 'normal', 0) : null,
        head: null, chest: makeItemInstance('arm_light_chest_d1', 0, 'normal', 0),
        shoulder: null, hands: null, legs: makeItemInstance('arm_light_legs_d1', 0, 'normal', 0), feet: null,
        necklace: null, earring: null, ring1: null, ring2: null
    };

    const hero = {
        id: 'h_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        name,
        raceId: uiState.summonRace,
        level: 1,
        exp: 0,
        stars: 1,
        sp: 2, // Suficiente para el primer imbue/skill
        statPoints: 3,
        stats: { str: 10, int: 10 },
        equipment: eq,
        pets: {
            grab: null,      // instancia o null
            transport: null, // { hp, maxHp, dead }
            attack: null     // { hp, maxHp, energy, maxEnergy, dead }
        },
        jobBonus: { jobId: job.id, pct: jobPct },
        affinityBonus: { affId: aff.id, pct: affPct },
        masteries: { blade: 0, dragon: 0, wind: 0, fire: 0, frost: 0, thunder: 0, qi: 0 },
        skills: {},
        atkSlots: [null, null, null, null, null, null], // 6 slots de ataque
        bufSlots: [null, null, null, null, null, null]  // 6 slots de imbue/bufos
    };

    gameState.resources.scrolls -= 1;
    gameState.heroes.push(hero);
    saveGame();

    openAppModal('¡Discípulo Invocado!', `
        <div class="text-center space-y-3">
            <div class="flex justify-center">${renderPortraitSVG(hero.raceId, 72)}</div>
            <div>
                <h4 class="text-lg font-bold text-amber-300">${hero.name}</h4>
                <p class="text-xs text-stone-400">Nivel 1 / Cap 80 • ★ • 2 SP Iniciales</p>
            </div>
            <div class="bg-stone-950 border border-stone-800 rounded-xl p-3 text-left space-y-1.5 text-xs">
                <div class="flex justify-between"><span class="text-stone-400">Oficio:</span><b class="${job.color}">${job.icon} ${job.name} (+${jobPct}%)</b></div>
                <div class="flex justify-between"><span class="text-stone-400">Afinidad Estricta:</span><b class="text-amber-300">✨ ${aff.name} (+${affPct}%)</b></div>
            </div>
            <button type="button" onclick="closeAppModal(); showCharSelectScreen();" class="w-full py-3 rounded-xl bg-emerald-600 text-stone-950 font-bold text-xs">
                Volver a Selección de Personajes
            </button>
        </div>
    `);
}
