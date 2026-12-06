"""Pruebas de jugabilidad en combate: modales sin pausa, comparación de ítems, objetivo, bot, segundo plano y contratos.
Uso: npm start &  python3 tests/gameplay.py http://localhost:3000/index.html"""
import sys, json
from playwright.sync_api import sync_playwright
url = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3000/index.html'
errs, fails = [], []
def check(name, cond, extra=''):
    print(('✅' if cond else '❌'), name, extra)
    if not cond: fails.append(name)

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 420, 'height': 860})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(url); pg.wait_for_timeout(500)
    pg.evaluate('''() => {
        document.getElementById('login-user').value = 'gp'; document.getElementById('login-pass').value = 'pass1';
        handleLogin(true); handleLogin(false);
        gameState.resources.scrolls = 3; openSummonModal(); document.getElementById('summon-name-input').value = 'Gameplay';
        uiState.summonWeapon = 'sword'; confirmSummonHero(); closeAppModal();
        const h = gameState.heroes[0]; gameState.selectedHeroId = h.id;
        h.level = 60; h.stats.str = 150; h.stats.int = 60; h.sp = 99999;
        Object.keys(h.masteries).forEach(k => h.masteries[k] = 60);
        Object.values(MASTERY_BRANCHES).forEach(br => br.skills.forEach(s => { if (s.unlockLvl <= 60) h.skills[s.id] = 2; }));
        h.equipment.weapon = makeItemInstance('wpn_sword_d6', 50, 'normal', 0);
        h.atkSlots = [null, null, null, null, null, null]; h.bufSlots = [null, null, null, null, null, null];
        launchOpenWorld('north', 'n_south');
        world.enemies.length = 0; world.spawnCd = 999;
        world.player.x = 3000; world.player.y = 4000; world.player.hp = world.player.maxHp; world.player.mp = world.player.maxMp = 9999;
    }''')
    mk = '''(x, y, o={}) => ({x, y, homeX: x, homeY: y, aggroed: false, aggroRange: 210, zoneId: 2, level: 20, variant: 'normal', archetype: 'melee', mobName: 'Lobo Prueba',
        hp: 5000, maxHp: 5000, spd: 0, dmg: 1, rad: 14, atkCd: 99, debuffs: { freeze: 0, slow: 0, burn: 0, stun: 0, shock: 0, bleed: 0, decay: 0 }, ...o})'''

    # 1) modal NO pausa el juego
    r = pg.evaluate('''() => {
        world.spawnCd = 50; openCombatInventoryModal();
        const m = document.getElementById('app-modal'), panel = m.firstElementChild;
        const before = world.spawnCd; for (let i = 0; i < 20; i++) tickWorld(0.05);
        const out = { running: before - world.spawnCd, sheet: m.classList.contains('pointer-events-none'), panelPE: panel.style.pointerEvents };
        closeAppModal(); out.reset = !m.classList.contains('pointer-events-none') && m.classList.contains('bg-black/80');
        return out;
    }''')
    check('Con el modal abierto el juego sigue corriendo', r['running'] > 0.9, r)
    check('Modal en combate es hoja (no bloquea toques) y se restablece', r['sheet'] and r['panelPE'] == 'auto' and r['reset'])

    # 2) Bot: skills solo con objetivo en alcance
    r = pg.evaluate('''(mk) => {
        const make = eval(mk); const h = getActiveHero();
        h.atkSlots[0] = 'b_soul'; h.atkSlots[1] = 'b_exe'; h.skills.b_exe = 2; h.skills.b_soul = 2;
        const p = world.player; world.enemies.length = 0; world.target = null;
        world.enemies.push(make(p.x + 300, p.y)); world.atkCd = [0, 0, 0, 0, 0, 0];
        let mp0 = p.mp; castActiveBarSlot(0, true); const far = mp0 - p.mp;
        world.enemies[0].x = p.x + 60; world.target = null; mp0 = p.mp; world.atkCd = [0, 0, 0, 0, 0, 0]; castActiveBarSlot(0, true); const near = mp0 - p.mp;
        // ultimate: 1 mob normal -> no; 3 mobs -> sí
        world.atkCd = [0, 0, 0, 0, 0, 0]; mp0 = p.mp; castActiveBarSlot(1, true); const ult1 = mp0 - p.mp;
        world.enemies.push(make(p.x + 70, p.y + 20), make(p.x + 55, p.y - 20)); world.atkCd = [0, 0, 0, 0, 0, 0]; mp0 = p.mp; castActiveBarSlot(1, true); const ult3 = mp0 - p.mp;
        return { far, near, ult1, ult3 };
    }''', mk)
    check('Bot NO lanza skill si el mob está fuera de su alcance', r['far'] == 0, r)
    check('Bot lanza la skill cuando el mob está en alcance', r['near'] > 0)
    check('Bot guarda la ultimate para grupos/jefes', r['ult1'] == 0 and r['ult3'] > 0)

    # 3) Objetivo seleccionado: toque + HUD con nombre, vida y debuffs
    r = pg.evaluate('''(mk) => {
        const make = eval(mk); const p = world.player; world.enemies.length = 0; world.target = null;
        const e1 = make(p.x + 120, p.y + 10, { mobName: 'Lobo Estepario', variant: 'champion' }); const e2 = make(p.x - 150, p.y - 40);
        world.enemies.push(e1, e2); drawWorldCanvas();
        const c = document.getElementById('combat-canvas'), rc = c.getBoundingClientRect();
        const sx = (e1.x - world.camX) * rc.width / c.width + rc.left, sy = (e1.y - world.camY) * rc.height / c.height + rc.top;
        handleCanvasTap(sx, sy); const picked = world.target === e1;
        e1.debuffs.burn = 3.2; e1.hp = 2500; world._hudT = 0; updateCombatHUD(getZoneInfoAt(p.x, p.y));
        const html = document.getElementById('hud-target').innerText;
        handleCanvasTap(rc.left + 5, rc.top + 5); const cleared = world.target === null;
        return { picked, html, cleared };
    }''', mk)
    check('Tocar un enemigo lo selecciona', r['picked'])
    check('HUD muestra nombre, vida y debuff del objetivo', 'Lobo Estepario' in r['html'] and '2500/5000' in r['html'] and '3.2s' in r['html'] and 'CHAMPION' in r['html'], r['html'].replace('\n', ' | '))
    check('Tocar vacío deselecciona', r['cleared'])

    # 4) Comparación de ítems en combate
    r = pg.evaluate('''() => {
        const inv = gameState.inventory; inv.length = 0;
        const better = makeItemInstance('wpn_sword_d6', 100, 'sun', 5), worse = makeItemInstance('wpn_sword_d1', 10, 'normal', 0);
        addItemToContainer(inv, MAX_INVENTORY_SLOTS, better); addItemToContainer(inv, MAX_INVENTORY_SLOTS, worse);
        openCombatInventoryModal('gear');
        const list = document.getElementById('modal-content').innerHTML;
        openCombatItemDetail(inv[0].uid);
        const det = document.getElementById('modal-content').innerText;
        closeAppModal();
        return { up: list.includes('▲'), down: list.includes('▼'), first: ITEM_TEMPLATES[inv.find(i => i.plus === 5).templateId].name, det };
    }''')
    check('Lista de Equipo marca ▲ mejor y ▼ peor', r['up'] and r['down'])
    check('Detalle muestra sello, cambio de stats y equipado', 'Sello Sol' in r['det'] and 'Cambio total en tus stats' in r['det'] and 'Equipado' in r['det'], r['det'][:120].replace('\n', ' | '))

    # 5) Maestrías en combate: descripciones y barra
    r = pg.evaluate('''() => {
        openCombatMasteryModal('blade'); const t = document.getElementById('modal-content').innerText;
        const h = getActiveHero(); h.atkSlots = [null, null, null, null, null, null]; combatToggleBar('b_soul'); const on = h.atkSlots.includes('b_soul');
        combatToggleBar('b_soul'); const off = !h.atkSlots.includes('b_soul'); closeAppModal();
        return { desc: t.includes('Corte frontal') && t.includes('Daño ×'), on, off };
    }''')
    check('Modal de skills muestra descripción y números', r['desc'])
    check('Asignar / quitar skill de la barra desde combate', r['on'] and r['off'])

    # 6) Contratos visibles en combate
    r = pg.evaluate('''() => {
        gameState.contracts = { q2: { kills: 7 } }; world._hudT = 0; updateCombatHUD(getZoneInfoAt(world.player.x, world.player.y));
        const hud = document.getElementById('hud-contracts');
        openCombatContractsModal(); const t = document.getElementById('modal-content').innerText; closeAppModal();
        return { hudVisible: !hud.classList.contains('hidden'), hud: hud.innerText, modal: t.includes('Limpieza en la Niebla') && t.includes('7/') };
    }''')
    check('HUD de contratos con progreso', r['hudVisible'] and '7/' in r['hud'], r['hud'].replace('\n', ' '))
    check('Modal de contratos con progreso', r['modal'])

    # 7) Segundo plano: simulación de tiempo ausente con el bot
    r = pg.evaluate('''(mk) => {
        const make = eval(mk); const p = world.player, h = getActiveHero(); const gm = gameState.miniBotConfig;
        h.stats.str = 500; rebuildWorldStats(); p.hp = p.maxHp;                        // héroe razonable para farmear
        addItemToContainer(gameState.inventory, MAX_INVENTORY_SLOTS, { templateId: 'pot_hp_l', qty: 200 });
        gm.enabled = true; gm.radiusTiles = 8; world.botCenter = { x: p.x, y: p.y };
        h.atkSlots = ['b_soul', 'b_chain', 'b_stun', null, null, null]; h.skills.b_chain = 2; h.skills.b_stun = 2;
        world.enemies.length = 0; world.spawnCd = 0; world.dead = false; world.cu = null; world.catchup = 0;
        window.__k = 0; const ko = killEnemy; killEnemy = function (e) { window.__k++; return ko(e); };
        const t0 = performance.now(); tickWorld(300, 60000); const ms = Math.round(performance.now() - t0);   // 5 min "con la pantalla apagada"
        return { ms, kills: window.__k, alive: !world.dead, left: world.catchup, hp: Math.round(p.hp), cu: world.cu };
    }''', mk)
    check('Simula 5 min en segundo plano: el bot mata mobs y sigue vivo', r['kills'] > 20 and r['alive'] and r['left'] <= 0, r)
    check('El Worker de segundo plano se inicia', pg.evaluate('typeof bgWorker !== "undefined" && bgWorker !== null'))

    print('ERRORES JS:', errs)
    b.close()
sys.exit(1 if (fails or errs) else 0)
