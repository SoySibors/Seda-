/* src/world/loop.js — Bucle del mundo: mascotas, auto-bufos, bot y paso de simulación */

function addWorldText(x, y, txt, col = '#fff') {
    if (world.fast) return;
    world.texts.push({ x, y, txt, col, life: 0.72 });
}

function updateLegendTimers(dt) {
    LEGEND_TEMPLATES.forEach(lg => {
        const st = legendRuntime[lg.id];
        if (!st.alive && st.respawnTimer > 0) {
            st.respawnTimer -= dt;
            if (st.respawnTimer <= 0) {
                st.alive = true;
                showToast(`🐉 ¡ALERTA GLOBAL! Ha aparecido ${lg.name} (Nv.${lg.level}) en el mapa.`, 'error');
                if (world) {
                    world.enemies.push({
                        isLegend: true, legendId: lg.id, name: lg.name,
                        x: lg.x, y: lg.y, homeX: lg.x, homeY: lg.y,
                        aggroed: false, aggroRange: 340, level: lg.level, variant: 'legend', archetype: 'legend',
                        hp: legendHp(lg.level), maxHp: legendHp(lg.level),
                        spd: 148, dmg: Math.floor(mobDmgFor(lg.level, 'giant') * 2.15), rad: 28, atkCd: 0,
                        debuffs: { freeze: 0, slow: 0, burn: 0, stun: 0, shock: 0, bleed: 0, decay: 0 }
                    });
                }
            }
        }
    });

}

// Un paso de simulación (mundo + timers de Legends)
function simStep(dt) {
    if (!world) return;
    updateLegendTimers(dt);
    if (world && !world.dead) stepWorld(dt);
}

// Avanza el mundo `elapsed` segundos reales. Si pasó mucho tiempo (app en segundo plano, pantalla apagada,
// pestaña oculta) el tiempo extra se SIMULA en pasos pequeños, con un presupuesto de CPU por llamada.
function tickWorld(elapsed, budgetMs = 10) {
    if (!world || !world.active) return;
    if (elapsed > 0.25) {
        const add = Math.min(elapsed, MAX_CATCHUP_SEC);
        if (!world.cu) world.cu = { sec: 0, kills: 0, exp: 0, gold0: gameState.resources.gold, lvl0: world.hero.level };
        world.cu.sec += add;
        world.catchup = Math.min(MAX_CATCHUP_SEC, (world.catchup || 0) + add);
        elapsed = 0.016;
    }
    if (world.catchup > 0) {
        const t0 = performance.now();
        world.fast = true;
        while (world && world.active && world.catchup > 0 && performance.now() - t0 < budgetMs) {
            simStep(CATCHUP_STEP);
            if (!world) return;
            world.catchup -= CATCHUP_STEP;
            if (world.dead) world.catchup = 0;
        }
        if (world) world.fast = false;
        const bn = document.getElementById('catchup-banner');
        if (world && world.catchup > 0) {
            bn.classList.remove('hidden');
            bn.firstElementChild.textContent = `⏩ Recuperando tiempo en segundo plano… ${Math.ceil(world.catchup / 60)} min`;
        } else if (world) {
            bn.classList.add('hidden');
            finishCatchup();
        }
    }
    if (world && world.active) simStep(Math.min(0.05, elapsed));
    if (world && world.active) {   // pantalla encendida mientras el bot trabaja
        world._wl = (world._wl || 0) + elapsed;
        if (world._wl > 2) { world._wl = 0; syncWakeLock(); }
    }
}

function finishCatchup() {
    const cu = world.cu;
    world.cu = null; world.catchup = 0;
    if (!cu) return;
    const mins = Math.max(1, Math.round(cu.sec / 60));
    const lv = world.hero.level - cu.lvl0;
    showToast(`⏩ ${mins} min simulados: ${cu.kills} muertes, +${cu.exp} EXP, +${gameState.resources.gold - cu.gold0} 🪙${lv > 0 ? `, ¡+${lv} nivel(es)!` : ''}`, 'success');
    saveGame();
}

// --- Segundo plano: un Worker marca el ritmo aunque la pestaña esté oculta; al volver se recupera el resto ---
let bgWorker = null, wakeLock = null;
function startBackgroundTicker() {
    if (bgWorker) return;
    try {
        const blob = new Blob(['setInterval(function(){postMessage(1)},1000)'], { type: 'text/javascript' });
        bgWorker = new Worker(URL.createObjectURL(blob));
        bgWorker.onmessage = () => {
            if (!world || !world.active || !document.hidden) return;   // visible: lo maneja requestAnimationFrame
            const now = performance.now();
            const el = (now - world.lastTime) / 1000;
            world.lastTime = now;
            tickWorld(el, 40);
        };
    } catch (err) { /* sin Worker: solo se recupera al volver */ }
}
function stopBackgroundTicker() { if (bgWorker) { bgWorker.terminate(); bgWorker = null; } }
async function setWakeLock(on) {
    try {
        if (on && !wakeLock && 'wakeLock' in navigator) {
            wakeLock = await navigator.wakeLock.request('screen');
            wakeLock.addEventListener('release', () => { wakeLock = null; });
        } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (err) { wakeLock = null; }
}
function syncWakeLock() {
    const want = !!(world && world.active && gameState.miniBotConfig.enabled);
    if (want !== !!wakeLock) setWakeLock(want);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) persistHeroPos(); else if (world && world.active) syncWakeLock(); });
window.addEventListener('pagehide', () => persistHeroPos());

function runWorldLoop(now) {
    if (!world || !world.active) return;
    const elapsed = (now - world.lastTime) / 1000;
    world.lastTime = now;
    tickWorld(elapsed);
    if (!world || !world.active) return;
    drawWorldCanvas();
    drawMinimapCanvas();
    worldLoopId = requestAnimationFrame(runWorldLoop);
}

function petMoveToward(pt, tx, ty, spd, dt) {
    const d = Math.hypot(tx - pt.x, ty - pt.y);
    if (d < 2) return d;
    const s = Math.min(d, spd * dt);
    pt.x += (tx - pt.x) / d * s;
    pt.y += (ty - pt.y) / d * s;
    return d;
}

const PET_GRAB_RANGE = 450; // 4.5 cuadros alrededor del héroe

function updatePets(w, p, dt, zInfo) {
    // --- Grab Pet: sale a recoger drops (respeta el filtro global) ---
    if (w.hero.pets.grab) {
        if (!w.petG) w.petG = { x: p.x - 26, y: p.y + 16 };
        const g = w.petG;
        let best = null, bd = PET_GRAB_RANGE;
        for (const dr of w.drops) {
            if (!shouldPickDrop(dr)) continue;
            const dd = Math.hypot(p.x - dr.x, p.y - dr.y);
            if (dd < bd) { bd = dd; best = dr; }
        }
        if (best) petMoveToward(g, best.x, best.y, 400, dt);
        else if (Math.hypot(p.x - g.x, p.y - g.y) > 60) petMoveToward(g, p.x - 26, p.y + 16, 300, dt);
        if (Math.hypot(p.x - g.x, p.y - g.y) > 900) { g.x = p.x - 26; g.y = p.y + 16; }
    } else w.petG = null;

    // --- Pet de Ataque: persigue y pega a los enemigos cercanos ---
    const ap = w.hero.pets.attack;
    if (ap && !ap.dead) {
        if (!w.petA) w.petA = { x: p.x + 28, y: p.y + 14, cd: 0 };
        const pa = w.petA;
        pa.cd = Math.max(0, pa.cd - dt);
        const tgt = zInfo.safe ? null : getPreferredTarget(p.x, p.y, 380);
        if (tgt) {
            const reach = tgt.rad + 24;
            const d = Math.hypot(tgt.x - pa.x, tgt.y - pa.y);
            if (d > reach) petMoveToward(pa, tgt.x, tgt.y, 340, dt);
            else if (pa.cd <= 0) {
                pa.cd = 0.9;
                hitEnemy(tgt, Math.max(1, Math.floor(w.stats.physAtk * 0.4)), null);
                addWorldText(tgt.x + 16, tgt.y - tgt.rad - 26, '🐅', '#fb923c');
            }
        } else if (Math.hypot(p.x - pa.x, p.y - pa.y) > 55) petMoveToward(pa, p.x + 28, p.y + 14, 300, dt);
        if (Math.hypot(p.x - pa.x, p.y - pa.y) > 900) { pa.x = p.x + 28; pa.y = p.y + 14; }
    } else w.petA = null;
}

function autoBuffs(w, p) {
    if (!getNearestEnemy(p.x, p.y, 520)) return; // solo cuando hay pelea cerca (no gasta MP en vano)
    for (let i = 0; i < 6; i++) {
        const skId = w.hero.bufSlots[i];
        if (!skId || w.bufCd[i] > 0) continue;
        const info = findSkillInfo(skId);
        if (!info) continue;
        const sk = info.skill;
        if (sk.fx && sk.fx.shape === 'heal') { if (p.hp < p.maxHp * (sk.fx.auto || 0.6)) castActiveBarSlot(i, 'buf'); continue; }
        if (sk.type === 'imbue') { if (w.imbue && w.imbue.rem > 10) continue; }
        else if (sk.type === 'buff') { if ((w.buffs[skId] || 0) > 10) continue; }
        else continue;
        castActiveBarSlot(i, 'buf');
    }
}

function persistHeroPos() {
    if (!world || !world.active) return;
    const h = world.hero;
    if (world.dead) { h.pos = null; }
    else {
        h.pos = { x: Math.round(world.player.x), y: Math.round(world.player.y) };
        const cc = getCityAt(world.player.x, world.player.y);
        if (cc) h.lastCity = cc.id;
    }
    saveGame();
}

function stepWorld(dt) {
    const w = world;
    if (w.target && (w.target.hp <= 0 || !w.enemies.includes(w.target))) w.target = null;
    w._posT = (w._posT || 0) + dt;
    if (w._posT > 4 && !w.fast) { w._posT = 0; persistHeroPos(); }
    const p = w.player;
    const zInfo = getZoneInfoAt(p.x, p.y);
    if (zInfo.insideCity) w.hero.lastCity = zInfo.city.id;

    // Safe Zone: recupera HP/MP y pierde agro
    if (zInfo.safe) {
        p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.25 * dt);
        p.mp = Math.min(p.maxMp, p.mp + p.maxMp * 0.25 * dt);

        // Si entra a la ciudad destino de una ruta de Comerciante
        if (zInfo.insideCity && gameState.merchantQuest && gameState.merchantQuest.toCity === zInfo.city.id && !gameState.merchantQuest.arrived) {
            gameState.merchantQuest.arrived = true;
            showToast(`🐪 ¡Llegaste a ${zInfo.city.name}! Habla con el Gremio de Mercaderes para cobrar.`, 'success');
        }
    }

    // Cooldowns y estados del jugador
    w.potCd = Math.max(0, w.potCd - dt);
    for (let i = 0; i < 6; i++) {
        if (w.atkCd[i] > 0) w.atkCd[i] = Math.max(0, w.atkCd[i] - dt);
        if (w.bufCd[i] > 0) w.bufCd[i] = Math.max(0, w.bufCd[i] - dt);
    }
    Object.keys(w.buffs).forEach(k => { if (w.buffs[k] > 0) w.buffs[k] = Math.max(0, w.buffs[k] - dt); });
    if (w.imbue) { w.imbue.rem -= dt; if (w.imbue.rem <= 0) w.imbue = null; }
    // Bufos que expiran o se lanzan: recalcula stats una sola vez por cambio
    const buffSig = Object.keys(w.buffs).filter(k => w.buffs[k] > 0).join(',');
    if (buffSig !== w._buffSig) { w._buffSig = buffSig; rebuildWorldStats(); }
    if (w.stats.regenHp > 0 && !w.dead) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * w.stats.regenHp * dt);
    if (w.stats.regenMp > 0 && !w.dead) p.mp = Math.min(p.maxMp, p.mp + p.maxMp * w.stats.regenMp * dt);
    // Golpes retardados de habilidades (multi-hit, oleadas)
    for (let ti = w.timers.length - 1; ti >= 0; ti--) {
        const tm = w.timers[ti]; tm.t -= dt;
        if (tm.t <= 0) { w.timers.splice(ti, 1); tm.fn(); }
    }

    // Debuffs sobre el jugador
    Object.keys(p.debuffs).forEach(k => { if (p.debuffs[k] > 0) p.debuffs[k] = Math.max(0, p.debuffs[k] - dt); });
    if (p.debuffs.burn > 0) p.hp -= p.maxHp * 0.025 * dt;
    if (p.debuffs.poison > 0) p.hp -= p.maxHp * 0.02 * dt;

    // Auto-Poción (Jugador + Pets)
    const cfg = gameState.autoPotConfig;
    if (cfg.enabled && w.potCd <= 0) {
        if (p.hp < p.maxHp * (cfg.hpThresh / 100)) useCombatConsumable('hp');
        else if (p.mp < p.maxMp * (cfg.mpThresh / 100)) useCombatConsumable('mp');
        else if (w.hero.pets.attack && !w.hero.pets.attack.dead && w.hero.pets.attack.hp < w.hero.pets.attack.maxHp * (cfg.petHpThresh / 100)) useCombatConsumable('pet_hp');
        else if (w.hero.pets.attack && !w.hero.pets.attack.dead && w.hero.pets.attack.energy < cfg.petFoodThresh) useCombatConsumable('pet_food');
    }

    // ===== Mascotas con movimiento real =====
    const atkPet = w.hero.pets.attack;
    if (atkPet && !atkPet.dead) {
        atkPet.energy = Math.max(0, atkPet.energy - 0.65 * dt);
        if (atkPet.energy <= 0 || atkPet.hp <= 0) {
            atkPet.dead = true;
            showToast('💀 Tu Pet de Ataque ha muerto. Revívelo en el Establo.', 'error');
        }
    }
    updatePets(w, p, dt, zInfo);

    // Movimiento manual o Mini Bot dentro de su radio en cuadros
    let mx = joystick.dx, my = joystick.dy;
    if (mx === 0 && my === 0) {
        if (keysDown['w'] || keysDown['arrowup']) my -= 1;
        if (keysDown['s'] || keysDown['arrowdown']) my += 1;
        if (keysDown['a'] || keysDown['arrowleft']) mx -= 1;
        if (keysDown['d'] || keysDown['arrowright']) mx += 1;
        if (mx !== 0 || my !== 0) { const l = Math.hypot(mx, my); mx /= l; my /= l; }
    }

    const botCfg = gameState.miniBotConfig;
    const maxBotDist = botCfg.radiusTiles * TILE_SIZE;

    if (p.debuffs.stun <= 0 && p.debuffs.knockdown <= 0) {
        if (mx !== 0 || my !== 0) {
            // Movimiento manual actualiza el centro del Mini Bot
            w.botCenter = { x: p.x, y: p.y };
            if (w.channelingReturn > 0) {
                w.channelingReturn = 0;
                document.getElementById('channel-bar-box').classList.add('hidden');
            }
            const slowM = p.debuffs.slow > 0 ? 0.55 : 1.0;
            const bufSpd = 1.0;
            moveWithWalls(p, mx * w.stats.moveSpeed * slowM * bufSpd * dt, my * w.stats.moveSpeed * slowM * bufSpd * dt, 14);
            p.angle = Math.atan2(my, mx);
            p.walkPhase += dt * 10;
        } else if (botCfg.enabled && !zInfo.safe) {
            // Mini Bot: busca objetivos únicamente dentro de maxBotDist desde botCenter
            let target = null, bestScore = Infinity, bestD = Infinity;
            for (const e of w.enemies) {
                const dFromCenter = Math.hypot(e.x - w.botCenter.x, e.y - w.botCenter.y);
                const dFromPlayer = Math.hypot(e.x - p.x, e.y - p.y);
                if (dFromCenter > maxBotDist || dFromPlayer > maxBotDist) continue;
                // Prioriza a quien ya te ataca y al objetivo que seleccionaste
                const score = dFromPlayer - (e.aggroed ? 70 : 0) - (e === w.target ? 90 : 0);
                if (score < bestScore) { bestScore = score; bestD = dFromPlayer; target = e; }
            }
            if (target) {
                w.target = target;
                if (bestD > w.stats.wpnTpl.range * 0.85) {
                    const a = Math.atan2(target.y - p.y, target.x - p.x);
                    const nx = p.x + Math.cos(a) * w.stats.moveSpeed * 0.85 * dt;
                    const ny = p.y + Math.sin(a) * w.stats.moveSpeed * 0.85 * dt;
                    if (Math.hypot(nx - w.botCenter.x, ny - w.botCenter.y) <= maxBotDist) {
                        moveWithWalls(p, nx - p.x, ny - p.y, 14); p.angle = a; p.walkPhase += dt * 9;
                    }
                }
                // Skills en auto: castActiveBarSlot solo las lanza si el objetivo está dentro del alcance de cada una
                for (let i = 0; i < 6; i++) {
                    if (w.hero.atkSlots[i] && w.atkCd[i] <= 0) castActiveBarSlot(i, true);
                }
            } else {
                // Oscilar suavemente de vuelta al centro del radio sin salirse jamás
                const dCenter = Math.hypot(w.botCenter.x - p.x, w.botCenter.y - p.y);
                if (dCenter > 25) {
                    const a = Math.atan2(w.botCenter.y - p.y, w.botCenter.x - p.x);
                    moveWithWalls(p, Math.cos(a) * w.stats.moveSpeed * 0.6 * dt, Math.sin(a) * w.stats.moveSpeed * 0.6 * dt, 14);
                    p.walkPhase += dt * 7;
                }
            }
        }
    }

    if (botCfg.enabled && !zInfo.safe && !w.dead) autoBuffs(w, p);
    // Seguridad del bot: sin pociones de HP y vida baja -> usa un Retorno antes de morir
    if (botCfg.enabled && !zInfo.safe && !w.dead && p.hp < p.maxHp * 0.3 && w.channelingReturn <= 0 &&
        (getInvCount('pot_hp_s') + getInvCount('pot_hp_m') + getInvCount('pot_hp_l')) === 0 && getInvCount('return_scroll') > 0) {
        startReturnScrollChannel();
        addWorldText(p.x, p.y - 44, '🌀 Bot: sin pociones, regresando', '#fbbf24');
    }

    // Canalización de Retorno
    if (w.channelingReturn > 0) {
        w.channelingReturn -= dt;
        document.getElementById('channel-bar-fill').style.width = `${Math.min(100, ((2.5 - w.channelingReturn) / 2.5) * 100)}%`;
        if (w.channelingReturn <= 0) {
            consumeInvItem('return_scroll', 1);
            returnToCityFromWorld(`🌀 Retornaste a ${(CITIES[w.hero.lastCity] || CITIES.north).name}.`);
            return;
        }
    }

    // Ataque básico automático si hay enemigo en rango y no estás en Safe Zone
    p.basicCd = Math.max(0, p.basicCd - dt);
    p.swingAnim = Math.max(0, p.swingAnim - dt);
    if (!zInfo.safe && p.basicCd <= 0 && getPreferredTarget(p.x, p.y, w.stats.wpnTpl.range + 15)) {
        triggerManualBasicAttack();
    }

    // Spawns
    for (let i = w.enemies.length - 1; i >= 0; i--) {
        if (!w.enemies[i].isLegend && Math.hypot(w.enemies[i].x - p.x, w.enemies[i].y - p.y) > 950) {
            w.enemies.splice(i, 1);
        }
    }
    w.spawnCd -= dt;
    if (w.spawnCd <= 0 && w.enemies.length < 22 && !zInfo.safe) {
        spawnEnemyCamp();
        w.spawnCd = 3.0;
    }

    // Proyectiles
    for (let i = w.projectiles.length - 1; i >= 0; i--) {
        const pr = w.projectiles[i];
        pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
        if (pr.fromEnemy) {
            if (!zInfo.safe && Math.hypot(pr.x - p.x, pr.y - p.y) <= 18) {
                applyDamageToPlayer(pr.dmg, pr.debuff);
                pr.life = 0;
            }
        } else {
            for (const e of w.enemies) {
                if (pr.hit.has(e)) continue;
                if (Math.hypot(e.x - pr.x, e.y - pr.y) <= e.rad + 8) {
                    pr.hit.add(e);
                    if (pr.splash > 0) {
                        w.enemies.forEach(sub => { if (Math.hypot(sub.x - pr.x, sub.y - pr.y) <= pr.splash + sub.rad) hitEnemy(sub, pr.dmg, pr.debuff); });
                    } else {
                        hitEnemy(e, pr.dmg, pr.debuff);
                    }
                    pr.life = 0;
                    break;
                }
            }
        }
        if (pr.life <= 0) w.projectiles.splice(i, 1);
    }

    // Enemigos (Melee y Ranged, agro corto, pérdida de agro en Safe Zone)
    for (let i = w.enemies.length - 1; i >= 0; i--) {
        const e = w.enemies[i];
        if (e.hp <= 0) { w.enemies.splice(i, 1); continue; }
        Object.keys(e.debuffs).forEach(k => { if (e.debuffs[k] > 0) e.debuffs[k] = Math.max(0, e.debuffs[k] - dt); });
        if (e.debuffs.burn > 0) { e.hp -= w.stats.magAtk * 0.45 * dt; if (e.hp <= 0) { killEnemy(e); w.enemies.splice(i, 1); continue; } }
        if (e.debuffs.bleed > 0) { e.hp -= w.stats.physAtk * 0.45 * dt; if (e.hp <= 0) { killEnemy(e); w.enemies.splice(i, 1); continue; } }
        if (e.debuffs.freeze > 0 || e.debuffs.stun > 0) continue;

        const dPlayer = Math.hypot(p.x - e.x, p.y - e.y);
        const dHome = Math.hypot(e.x - e.homeX, e.y - e.homeY);

        if (!zInfo.safe && dPlayer <= e.aggroRange) e.aggroed = true;
        const maxChaseHome = e.isLegend ? 760 : 440;
        const maxChasePlayer = e.isLegend ? 720 : 480;
        if (zInfo.safe || dHome > maxChaseHome || dPlayer > maxChasePlayer) e.aggroed = false;

        const slowM = e.debuffs.slow > 0 ? 0.55 : 1;
        e.atkCd = Math.max(0, e.atkCd - dt);
        const lvlAdv = Math.max(0, e.level - w.hero.level);
        const outLevelDmgMult = lvlAdv > 0 ? 1 + lvlAdv * (e.variant === 'giant' || e.isLegend ? 0.26 : 0.14) : 1;
        const scaledMobDmg = Math.floor(e.dmg * outLevelDmgMult);

        if (e.aggroed) {
            const stopDist = e.archetype === 'ranged' ? 190 : e.rad + 18;
            if (dPlayer > stopDist) {
                const a = Math.atan2(p.y - e.y, p.x - e.x);
                const nx = e.x + Math.cos(a) * e.spd * slowM * dt;
                const ny = e.y + Math.sin(a) * e.spd * slowM * dt;
                if (!getZoneInfoAt(nx, ny).safe) moveWithWalls(e, nx - e.x, ny - e.y, e.rad * 0.6);
                // Los Legends lanzan ondas a distancia si intentas kitearlos desde lejos
                if (e.isLegend && e.atkCd <= 0 && dPlayer <= 420) {
                    e.atkCd = 1.25;
                    const deb = Math.random() < 0.35 ? 'shock' : 'burn';
                    fireProj(e.x, e.y, a, 430, Math.floor(scaledMobDmg * 0.85), '#f43f5e', deb, 1, 0, true);
                }
            } else if (e.atkCd <= 0) {
                e.atkCd = e.isLegend ? 1.05 : e.archetype === 'ranged' ? 1.55 : 1.1;
                let deb = null;
                const rDeb = Math.random();
                if (e.isLegend || e.variant === 'giant') {
                    if (rDeb < 0.28) deb = 'knockdown';
                    else if (rDeb < 0.50) deb = 'stun';
                } else if (e.variant === 'champion' && rDeb < 0.28) {
                    deb = Math.random() < 0.5 ? 'burn' : 'slow';
                }

                if (e.archetype === 'ranged') {
                    const a = Math.atan2(p.y - e.y, p.x - e.x);
                    fireProj(e.x, e.y, a, 330, scaledMobDmg, '#fb7185', deb, 1, 0, true);
                } else {
                    if (e.isLegend) {
                        world.slashes.push({ x: e.x, y: e.y, rad: 115, circle: true, life: 0.22, color: '#f43f5e' });
                    }
                    const tp_ = w.hero.pets.transport;
                    const hp_ = w.hero.pets.attack, pa_ = w.petA;
                    if (tp_ && !tp_.dead && gameState.merchantQuest && Math.random() < 0.25) {
                        const td = Math.floor(scaledMobDmg * 0.45);
                        tp_.hp = Math.max(0, tp_.hp - td);
                        addWorldText(p.x - 32, p.y - 28, `🐪-${td}`, '#fbbf24');
                        if (tp_.hp <= 0) { tp_.dead = true; showToast('💀 ¡Tu Pet de Transporte murió!', 'error'); }
                    } else if (hp_ && !hp_.dead && pa_ && Math.hypot(pa_.x - e.x, pa_.y - e.y) < e.rad + 36 && Math.random() < 0.3) {
                        const pd = Math.floor(scaledMobDmg * 0.5);
                        hp_.hp = Math.max(0, hp_.hp - pd);
                        addWorldText(pa_.x, pa_.y - 20, `-${pd}`, '#f472b6');
                    } else applyDamageToPlayer(scaledMobDmg, deb);
                }
            }
        } else if (dHome > 8) {
            const a = Math.atan2(e.homeY - e.y, e.homeX - e.x);
            moveWithWalls(e, Math.cos(a) * e.spd * 0.65 * dt, Math.sin(a) * e.spd * 0.65 * dt, e.rad * 0.6);
        }
    }

    // Recolección de Drops (Manual, MiniBot o Grab Pet según Filtro Global)
    const hasGrabPet = !!w.hero.pets.grab;
    const pickRange = 34;

    for (let i = w.drops.length - 1; i >= 0; i--) {
        const dr = w.drops[i];
        dr.life -= dt;
        if (dr.life <= 0) { w.drops.splice(i, 1); continue; }
        if (!shouldPickDrop(dr)) continue;

        let d = Math.hypot(p.x - dr.x, p.y - dr.y);
        if (hasGrabPet && w.petG && Math.hypot(w.petG.x - dr.x, w.petG.y - dr.y) < 24) d = 0; // lo levantó el Pet
        if (d < pickRange) {
            const a = Math.atan2(p.y - dr.y, p.x - dr.x);
            dr.x += Math.cos(a) * 290 * dt;
            dr.y += Math.sin(a) * 290 * dt;
        }
        if (d < 22) {
            if (dr.type === 'gold') {
                gameState.resources.gold += dr.amount;
                addWorldText(p.x, p.y - 20, `+${dr.amount} 🪙`, '#fbbf24');
            } else if (dr.type === 'item') {
                const ok = addItemToContainer(gameState.inventory, MAX_INVENTORY_SLOTS, { templateId: dr.templateId, qty: 1 });
                addWorldText(p.x, p.y - 24, ok ? `+1 ${ITEM_TEMPLATES[dr.templateId].name}` : '¡Bolsa Llena!', ok ? '#c084fc' : '#f87171');
            } else if (dr.type === 'equip') {
                const inst = makeItemInstance(dr.templateId, dr.qual, dr.seal, 0);
                const ok = addItemToContainer(gameState.inventory, MAX_INVENTORY_SLOTS, inst);
                addWorldText(p.x, p.y - 28, ok ? `✨ ${ITEM_TEMPLATES[dr.templateId].name} (${dr.qual}%)` : '¡Bolsa Llena!', ok ? '#fbbf24' : '#f87171');
            }
            w.drops.splice(i, 1);
        }
    }

    for (let i = w.slashes.length - 1; i >= 0; i--) { w.slashes[i].life -= dt; if (w.slashes[i].life <= 0) w.slashes.splice(i, 1); }
    for (let i = w.texts.length - 1; i >= 0; i--) { w.texts[i].y -= 28 * dt; w.texts[i].life -= dt; if (w.texts[i].life <= 0) w.texts.splice(i, 1); }

    if (!w.fast) {
        updateCombatHUD(zInfo);
        renderBottomSkillSlots();
    }
}
