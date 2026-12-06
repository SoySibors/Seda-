/* src/world/launch.js — Entrada al mundo abierto y barra de habilidades de combate */

function launchOpenWorld(cityId, doorId) {
    try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (_) {}
    const hero = getActiveHero();
    const city = CITIES[cityId];
    const door = doorId === 'inside' ? CITY_LAYOUTS[cityId].spawn : city.doors.find(d => d.id === doorId);
    if (!city || !door) { showToast('No se pudo localizar la entrada a la ciudad.', 'error'); return; }

    document.getElementById('main-app').classList.add('hidden');
    document.getElementById('combat-screen').classList.remove('hidden');
    document.getElementById('death-overlay').classList.add('hidden');
    document.getElementById('death-overlay').classList.remove('flex');
    document.getElementById('channel-bar-box').classList.add('hidden');

    const canvas = document.getElementById('combat-canvas');
    resizeWorldCanvas();
    if (!canvas.dataset.bound) {
        bindWorldTouch(canvas);
        canvas.dataset.bound = '1';
    }

    const stats = computeHeroStats(hero);
    const gap = getGapMetrics(hero);

    document.getElementById('hud-hero-portrait').innerHTML = renderPortraitSVG(hero.raceId, 40);
    document.getElementById('hud-hero-name').textContent = hero.name;

    world = {
        active: true,
        dead: false,
        hero,
        stats,
        gap,
        barPage: 'atk', // 'atk' | 'buf'
        player: {
            x: doorId === 'inside' ? door.x : door.outX, y: doorId === 'inside' ? door.y : door.outY,
            hp: stats.maxHp, maxHp: stats.maxHp,
            mp: stats.maxMp, maxMp: stats.maxMp,
            basicCd: 0, angle: Math.PI / 2, walkPhase: 0, swingAnim: 0,
            debuffs: { burn: 0, slow: 0, shock: 0, poison: 0, stun: 0, knockdown: 0 }
        },
        botCenter: { x: doorId === 'inside' ? door.x : door.outX, y: doorId === 'inside' ? door.y : door.outY },
        atkCd: [0, 0, 0, 0, 0, 0],
        bufCd: [0, 0, 0, 0, 0, 0],
        timers: [],
        potCd: 0,
        buffs: {},
        imbue: null,
        channelingReturn: 0,
        enemies: [],
        projectiles: [],
        slashes: [],
        drops: [],
        texts: [],
        spawnCd: 0,
        lastTime: performance.now(),
        target: null, catchup: 0, viewShift: 0, cameraZoom: 0.72, fast: false, cu: null, camX: 0, camY: 0
    };

    // Instanciar Legends vivos en el mapa (Unicos reales: alto alcance, daño devastador y area)
    LEGEND_TEMPLATES.forEach(lg => {
        if (legendRuntime[lg.id].alive) {
            world.enemies.push({
                isLegend: true, legendId: lg.id, name: lg.name,
                x: lg.x, y: lg.y, homeX: lg.x, homeY: lg.y,
                aggroed: false, aggroRange: 340,
                level: lg.level, variant: 'legend', archetype: 'legend',
                hp: legendHp(lg.level),
                maxHp: legendHp(lg.level),
                spd: 148, dmg: Math.floor(mobDmgFor(lg.level, 'giant') * 2.15),
                rad: 28, atkCd: 0,
                debuffs: { freeze: 0, slow: 0, burn: 0, stun: 0, shock: 0, bleed: 0, decay: 0 }
            });
        }
    });

    for (let i = 0; i < 10; i++) spawnEnemyCamp();
    renderBottomSkillSlots();
    if (worldLoopId) cancelAnimationFrame(worldLoopId);
    startBackgroundTicker();
    worldLoopId = requestAnimationFrame(runWorldLoop);
}

function toggleCombatSkillBarPage() {
    if (!world) return;
    world.barPage = world.barPage === 'atk' ? 'buf' : 'atk';
    const btn = document.getElementById('btn-bar-page');
    btn.innerHTML = world.barPage === 'atk' ? '⚔️<br>ATQ' : '✨<br>BUF';
    renderBottomSkillSlots();
}

function renderBottomSkillSlots() {
    if (!world) return;
    const isAtk = world.barPage === 'atk';
    const slots = isAtk ? world.hero.atkSlots : world.hero.bufSlots;
    const cds = isAtk ? world.atkCd : world.bufCd;

    document.getElementById('basic-atk-icon').textContent = world.stats.wpnTpl.icon;

    document.getElementById('c-bottom-slots').innerHTML = slots.map((skId, i) => {
        const info = skId ? findSkillInfo(skId) : null;
        if (!info) return `<div class="h-11 rounded-xl bg-stone-900/70 border border-stone-800 flex items-center justify-center text-[10px] text-stone-600">${i + 1}</div>`;
        const chk = isSkillAllowedWithWeapon(world.hero, info.branch);
        const cd = cds[i];
        return `
        <button type="button" onclick="castActiveBarSlot(${i}, false)" class="relative h-11 rounded-xl bg-stone-900 border ${!chk.ok ? 'border-rose-500/60 opacity-50' : 'border-amber-500/50'} flex flex-col items-center justify-center overflow-hidden active:scale-90">
            <span class="text-sm leading-none">${info.branch.icon}</span>
            <span class="text-[7px] text-stone-300 truncate max-w-[42px]">${info.skill.name.split(' ')[0]}</span>
            ${!chk.ok ? `<div class="absolute inset-0 bg-black/70 flex items-center justify-center text-[10px]">🚫</div>` : ''}
            ${chk.ok && cd > 0 ? `<div class="absolute inset-0 bg-black/75 flex items-center justify-center text-[10px] font-bold text-amber-300">${cd.toFixed(1)}</div>` : ''}
        </button>`;
    }).join('');
}


function resizeWorldCanvas() {
    const canvas = document.getElementById('combat-canvas');
    if (!canvas) return;
    canvas.width = Math.max(1, Math.floor(window.innerWidth));
    canvas.height = Math.max(1, Math.floor(window.innerHeight));
    canvas.style.width = '100vw'; canvas.style.height = '100dvh';
    const mini = document.getElementById('minimap-canvas');
    if (mini) { mini.width = 156; mini.height = 92; }
}
window.addEventListener('resize', () => { if (world && world.active) resizeWorldCanvas(); });
