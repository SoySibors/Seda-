"""Ciudad como parte del mundo: muros sólidos, NPCs que abren su modal, paneles unificados, posición guardada y respawn.
Uso: npm start &  python3 tests/city.py http://localhost:3000/index.html"""
import sys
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

    r = pg.evaluate('''() => {
        document.getElementById('login-user').value = 'cty'; document.getElementById('login-pass').value = 'pass1';
        handleLogin(true); handleLogin(false);
        gameState.resources.scrolls = 3; gameState.resources.gold = 200000; openSummonModal(); document.getElementById('summon-name-input').value = 'Ciudadano';
        uiState.summonWeapon = 'sword'; confirmSummonHero(); closeAppModal();
        const h = gameState.heroes[0]; enterWorldWithHero(h.id);
        const z = getZoneInfoAt(world.player.x, world.player.y);
        return { inCity: !!getCityAt(world.player.x, world.player.y), safe: z.safe, last: h.lastCity, main: document.getElementById('main-app'), gold: document.getElementById('res-gold').textContent };
    }''')
    check('El héroe nuevo aparece en la plaza de la ciudad (zona segura)', r['inCity'] and r['safe'] and r['last'] == 'north', r)
    check('Ya no existe la pantalla de ciudad (main-app)', r['main'] is None)
    check('HUD muestra el oro', r['gold'] == '200000')

    # Muros sólidos y puertas
    r = pg.evaluate('''() => {
        const c = CITIES.north, d = c.doors.find(x => x.edge === 'bottom');
        const a = { x: d.x - 400, y: c.y2 - 100 }; moveWithWalls(a, 0, 300, 14);          // contra el muro
        const g = { x: d.x, y: c.y2 - 100 }; moveWithWalls(g, 0, 300, 14);                // por la puerta
        const w = { x: c.x1 + 300, y: c.y1 + 100 }; moveWithWalls(w, 0, -400, 14);        // muro norte
        const sl = { x: d.x - 300, y: c.y2 - 40 }; moveWithWalls(sl, 200, 200, 14);        // desliza a lo largo
        // por input real de movimiento
        world.player.x = d.x - 400; world.player.y = c.y2 - 60; joystick.active = true; joystick.dx = 0; joystick.dy = 1;
        for (let i = 0; i < 60; i++) tickWorld(0.05); joystick.active = false; joystick.dx = joystick.dy = 0;
        return { wallY: Math.round(a.y), wallLimit: c.y2 - CITY_WALL_T / 2 - 14, gateY: Math.round(g.y), northY: Math.round(w.y), slid: sl.x > d.x - 300, joyY: Math.round(world.player.y), walls: CITY_WALLS.length };
    }''')
    check('El muro sur bloquea el paso', r['wallY'] <= r['wallLimit'] + 1, r)
    check('La puerta deja pasar', r['gateY'] > 2700 + 50, r)
    check('El muro norte bloquea', r['northY'] >= 1200 + 13)
    check('Se desliza a lo largo del muro', r['slid'])
    check('Con el joystick tampoco se atraviesa', r['joyY'] <= r['wallLimit'] + 1, r)

    # NPCs: tocar abre su panel
    res = pg.evaluate('''() => {
        const out = [], c = CITIES.north;
        for (const n of c.npcs) {
            closePanel(); world.player.x = n.x; world.player.y = n.y + 70; drawWorldCanvas();
            const cv = document.getElementById('combat-canvas'), rc = cv.getBoundingClientRect();
            const sx = (n.x - world.camX) * rc.width / cv.width + rc.left, sy = (n.y - 6 - world.camY) * rc.height / cv.height + rc.top;
            handleCanvasTap(sx, sy);
            out.push([n.id, PANEL && PANEL.id, document.getElementById('modal-title').textContent, document.getElementById('modal-content').innerText.length]);
        }
        closePanel();
        const far = c.npcs[0]; world.player.x = far.x + 900; world.player.y = far.y; openNpc(far);
        out.push(['lejos', PANEL && PANEL.id]);
        return out;
    }''')
    for n in res[:-1]:
        check(f'NPC {n[0]} abre su modal', n[1] == n[0] or (n[0] == 'armero' and n[1] == 'armero'), n)
    check('Tocar un NPC lejano no abre nada', res[-1][1] is None, res[-1])

    # Paneles unificados
    r = pg.evaluate('''() => {
        const h = getActiveHero(); world.player.x = CITIES.north.spawn.x; world.player.y = CITIES.north.spawn.y;
        const t = {};
        openInventoryModal(); t.inv = document.getElementById('modal-content').innerText; closePanel();
        openCharacterModal(); t.chr = document.getElementById('modal-content').innerText; closePanel();
        openMasteryModal('blade'); t.mas = document.getElementById('modal-content').innerText; closePanel();
        openGameMenu(); t.menu = document.getElementById('modal-content').innerText; closePanel();
        return { inv: /Equipo/.test(t.inv) && /Bolsa/.test(t.inv), chr: /Atributos/.test(t.chr) && /STR/.test(t.chr), mas: /Barras de combate/.test(t.mas) && /Tajo de Alma/.test(t.mas), menu: /Cambiar de héroe/.test(t.menu) };
    }''')
    check('Inventario + Equipo en un solo modal', r['inv'])
    check('Perfil con atributos', r['chr'])
    check('Maestrías con barras y skills', r['mas'])
    check('Menú con cambiar de héroe', r['menu'])

    # Armero: comprar (modal de cantidad y vuelta al panel), vender, reparar
    r = pg.evaluate('''() => {
        const h = getActiveHero(), n = CITIES.north.npcs.find(x => x.id === 'armero');
        world.player.x = n.x; world.player.y = n.y + 70;
        openNpc(n); const tabs = document.getElementById('modal-content').innerText.includes('Comprar');
        const tpl = Object.values(ITEM_TEMPLATES).find(i => i.slotType === 'weapon' && i.degree === 1);
        const g0 = gameState.resources.gold, n0 = gameState.inventory.length;
        openBuyModal(tpl.id); const rawTitle = document.getElementById('modal-title').textContent; adjBuyQty(1); confirmBuy();
        const back = PANEL && PANEL.id === 'armero', bought = gameState.inventory.length - n0, spent = g0 - gameState.resources.gold;
        const it = gameState.inventory[gameState.inventory.length - 1];
        panelSet('tab', 'sell'); panelSub({ type: 'item', src: 'inv', uid: it.uid });
        const detail = document.getElementById('modal-content').innerText;
        const g1 = gameState.resources.gold; sellOneItem('inv', it.uid);
        const afterSell = PANEL && PANEL.id === 'armero' && !PANEL.sub, gain = gameState.resources.gold - g1;
        h.equipment.weapon = makeItemInstance(tpl.id, 0, 'normal', 0); h.equipment.weapon.dur = 5;
        panelSet('tab', 'repair'); const rep = document.getElementById('modal-content').innerText.includes('Reparar todo');
        repairAllEquipped();
        return { tabs, rawTitle, back, bought, spent, price: tpl.buyPrice * 2, detail: detail.includes('Vender'), afterSell, gain: gain > 0, rep, fixed: h.equipment.weapon.dur === h.equipment.weapon.maxDur };
    }''')
    check('Armero: compra con modal de cantidad y vuelve al panel', r['tabs'] and r['back'] and r['bought'] == 2 and r['spent'] == r['price'], r)
    check('Armero: vender desde el detalle y quedarse en el panel', r['detail'] and r['afterSell'] and r['gain'])
    check('Armero: reparar equipo', r['rep'] and r['fixed'])

    # Refinería (3 pestañas), Boticaria, Establo, Baúl, Tablón, Gremio
    r = pg.evaluate('''() => {
        const h = getActiveHero(), c = CITIES.north, out = {};
        const open = id => { const n = c.npcs.find(x => x.id === id); world.player.x = n.x; world.player.y = n.y + 70; openNpc(n); return document.getElementById('modal-content').innerText; };
        h.equipment.weapon = makeItemInstance('wpn_sword_d1', 0, 'normal', 0);
        open('refineria'); for (const t of ['taller', 'alquimia', 'engarce']) { npcTab(t); out['ref_' + t] = document.getElementById('modal-content').innerText.length > 80; }
        out.bot = /Poci|HP/i.test(open('boticario'));
        out.est = /Recolector/.test(open('establo'));
        addItemToContainer(gameState.inventory, MAX_INVENTORY_SLOTS, { templateId: 'pot_hp_s', qty: 5 });
        open('baul'); const it = gameState.inventory.find(i => i.templateId === 'pot_hp_s');
        panelSub({ type: 'item', src: 'inv', uid: it.uid }); moveStack('inv', 'storage', it.uid);
        out.baul = gameState.storage.some(i => i.templateId === 'pot_hp_s') && !gameState.inventory.some(i => i.templateId === 'pot_hp_s');
        open('tablon'); acceptContract('q1'); out.tab = !!gameState.contracts.q1 && /Patrulla del Norte/.test(document.getElementById('modal-content').innerText);
        out.grem = /Gremio|Ruta/.test(open('gremio'));
        return out;
    }''')
    check('Refinería: taller, alquimia y engarce', r['ref_taller'] and r['ref_alquimia'] and r['ref_engarce'], r)
    check('Boticaria / Establo', r['bot'] and r['est'])
    check('Baúl: guardar pila completa', r['baul'])
    check('Tablón: aceptar contrato desde el panel', r['tab'])
    check('Gremio de Mercaderes', r['grem'])

    # Portal, posición guardada, muerte
    r = pg.evaluate('''() => {
        const h = getActiveHero(), n = CITIES.north.npcs.find(x => x.id === 'portal');
        world.player.x = n.x; world.player.y = n.y + 70; openNpc(n);
        const g0 = gameState.resources.gold; teleportCity('center', 320);
        const tp = { city: getCityAt(world.player.x, world.player.y)?.id, last: h.lastCity, cost: g0 - gameState.resources.gold, closed: PANEL === null };
        // salir al campo, guardar, salir del mundo y volver a entrar
        world.player.x = 3000; world.player.y = 4400; persistHeroPos();
        returnToCharSelect(); const left = world === null && document.getElementById('combat-screen').classList.contains('hidden');
        enterWorldWithHero(h.id); const back = { x: Math.round(world.player.x), y: Math.round(world.player.y) };
        // muerte: al volver aparece en la ciudad
        applyDamageToPlayer(1e9); const deadPos = h.pos;
        leaveWorld(); enterWorldWithHero(h.id);
        const afterDeath = { inCity: !!getCityAt(world.player.x, world.player.y), city: getCityAt(world.player.x, world.player.y)?.id };
        // botón "Volver a la ciudad" tras caer
        world.player.x = 3000; world.player.y = 4400; applyDamageToPlayer(1e9);
        returnToCityFromWorld('x'); const rc = { alive: !world.dead, hp: world.player.hp > 0, city: getCityAt(world.player.x, world.player.y)?.id, overlay: document.getElementById('death-overlay').classList.contains('hidden') };
        return { tp, left, back, deadPos, afterDeath, rc };
    }''')
    check('Portal: teletransporta dentro del mundo y cobra', r['tp']['city'] == 'center' and r['tp']['last'] == 'center' and r['tp']['cost'] == 320 and r['tp']['closed'], r['tp'])
    check('Salir del mundo guarda la posición y al volver reaparece ahí', r['left'] and r['back'] == {'x': 3000, 'y': 4400}, r['back'])
    check('Si moriste, al volver apareces en la ciudad', r['deadPos'] is None and r['afterDeath']['inCity'], r['afterDeath'])
    check('"Volver a la ciudad" tras caer revive en la ciudad', r['rc']['alive'] and r['rc']['hp'] and r['rc']['city'] == 'center' and r['rc']['overlay'], r['rc'])

    print('ERRORES JS:', errs)
    b.close()
sys.exit(1 if (fails or errs) else 0)
