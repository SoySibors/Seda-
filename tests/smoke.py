"""Smoke test: crea cuenta y héroe, prueba TODAS las skills, bufos y el Tablón en Chromium headless.
Uso:  pip install playwright && playwright install chromium
      npm start &   python3 tests/smoke.py http://localhost:3000/index.html
"""
import sys, json
from playwright.sync_api import sync_playwright
url = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3000/index.html'
errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 420, 'height': 860})
    pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e)))
    pg.on('console', lambda m: errs.append('CONSOLE: ' + m.text) if m.type == 'error' and 'tailwind' not in m.text.lower() and 'net::' not in m.text and 'Failed to load' not in m.text else None)
    pg.goto(url)
    pg.wait_for_timeout(600)
    r = pg.evaluate('''() => {
        const out = {};
        document.getElementById('login-user').value = 'tester'; document.getElementById('login-pass').value = 'pass1';
        handleLogin(true); handleLogin(false);
        gameState.resources.scrolls = 3;
        openSummonModal(); document.getElementById('summon-name-input').value = 'Probador';
        uiState.summonWeapon = 'sword'; confirmSummonHero(); closeAppModal();
        const h = gameState.heroes[0]; gameState.selectedHeroId = h.id;
        out.hero = h.name;
        // héroe nivel 80 con todo aprendido
        h.level = 80; h.stats.str = 120; h.stats.int = 120; h.sp = 99999; h.statPoints = 0;
        Object.keys(h.masteries).forEach(k => h.masteries[k] = 80);
        Object.values(MASTERY_BRANCHES).forEach(br => br.skills.forEach(s => { h.skills[s.id] = 3; }));
        h.equipment.weapon = makeItemInstance('wpn_sword_d8', 50, 'normal', 0);
        out.skillsCount = Object.values(MASTERY_BRANCHES).reduce((a, b) => a + b.skills.length, 0);
        refreshAllUI();
        out.masteryHTML = document.getElementById('mastery-skills-box').innerHTML.length;
        uiState.selectedMastery = 'blade'; refreshAllUI();
        out.statLineSample = document.getElementById('mastery-skills-box').innerText.slice(0, 300);
        return out;
    }''')
    print(json.dumps(r, ensure_ascii=False)[:900])

    # Probar TODAS las skills por rama con su arma
    res = pg.evaluate('''() => {
        const log = [];
        const wp = { blade: 'wpn_sword_d8', dragon: 'wpn_spear_d8', wind: 'wpn_bow_d8', fire: 'wpn_sword_d8', frost: 'wpn_sword_d8', thunder: 'wpn_sword_d8', qi: 'wpn_sword_d8' };
        const h = getActiveHero();
        launchOpenWorld('north', 'n_south');
        for (const br of Object.values(MASTERY_BRANCHES)) {
            h.equipment.weapon = makeItemInstance(wp[br.id], 50, 'normal', 0);
            h.equipment.shield = null;
            rebuildWorldStats();
            world.stats = computeHeroStats(h);
            const acts = br.skills.filter(s => s.bar !== 'pas');
            for (const sk of acts) {
                // reset de combate
                world.player.x = 3000; world.player.y = 4500; world.player.hp = world.player.maxHp = 99999; world.player.mp = world.player.maxMp = 99999;
                world.enemies.length = 0; world.timers.length = 0;
                for (let i = 0; i < 6; i++) world.enemies.push({ x: 3000 + 60 + i * 25, y: 4500 + (i % 2 ? 20 : -20), homeX: 3000, homeY: 4500, aggroed: false, aggroRange: 210, zoneId: 2, level: 20, variant: 'normal', archetype: 'melee', hp: 1e7, maxHp: 1e7, spd: 0, dmg: 1, rad: 14, atkCd: 99, debuffs: { freeze: 0, slow: 0, burn: 0, stun: 0, shock: 0, bleed: 0, decay: 0 } });
                const slotsKey = sk.bar === 'atk' ? 'atkSlots' : 'bufSlots';
                h[slotsKey][0] = sk.id; world.hero = h;
                world.atkCd[0] = 0; world.bufCd[0] = 0;
                world.barPage = sk.bar === 'atk' ? 'atk' : 'buf';
                const hp0 = world.enemies.reduce((a, e) => a + e.hp, 0);
                let err = null;
                try {
                    castActiveBarSlot(0, false);
                    for (let t = 0; t < 40; t++) stepWorld(0.1);
                } catch (e) { err = e.message; }
                const hp1 = world.enemies.reduce((a, e) => a + e.hp, 0) + 0;
                const dealt = Math.round(hp0 - hp1);
                log.push([br.id, sk.id, sk.type, err ? 'ERR ' + err : 'ok', dealt, Object.keys(world.buffs).filter(k => world.buffs[k] > 0).join('|') || (world.imbue ? 'imbue' : '')]);
                world.dead = false;
            }
        }
        return log;
    }''')
    bad = [x for x in res if x[3] != 'ok']
    for x in res: print(x)
    print('FALLOS:', bad)
    # buffs: efecto en stats
    st = pg.evaluate('''() => {
        const h = getActiveHero(); h.equipment.weapon = makeItemInstance('wpn_sword_d8', 50, 'normal', 0);
        world.buffs = {}; rebuildWorldStats(); const a = { ...world.stats };
        world.buffs = { b_rage: 100, b_guard: 100, d_vit: 100, t_walk: 100, t_conc: 100, c_snow: 100 }; rebuildWorldStats(); const b = { ...world.stats };
        return { phys: [a.physAtk, b.physAtk], hp: [a.maxHp, b.maxHp], spd: [Math.round(a.moveSpeed), Math.round(b.moveSpeed)], mag: [a.magAtk, b.magAtk], dmgRed: [a.dmgRed, b.dmgRed], shield: b.mpShield, atkCd: [a.atkCdMult, b.atkCdMult] };
    }''')
    print('BUFFS', st)
    # tablon de cacería
    q = pg.evaluate('''() => {
        returnToCityFromWorld('x');
        acceptContract('q1'); acceptContract('q2');
        gameState.contracts.q1.kills = 999;
        const g0 = gameState.resources.gold;
        claimHuntQuest('q1');
        refreshAllUI();
        return { activos: Object.keys(gameState.contracts), oro: gameState.resources.gold - g0, card: document.getElementById('world-quests-card').innerText.slice(0, 160) };
    }''')
    print('TABLON', q)
    print('ERRORES JS:', errs)
    b.close()

sys.exit(1 if (bad or errs) else 0)
