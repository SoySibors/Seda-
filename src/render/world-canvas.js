/* src/render/world-canvas.js — Dibujo del mundo y minimapa */

function drawWorldCanvas() {
    const w = world;
    if (!w) return;
    const canvas = document.getElementById('combat-canvas');
    const ctx = canvas.getContext('2d');
    const p = w.player;
    const zInfo = getZoneInfoAt(p.x, p.y);

    // Si hay un modal abierto, el jugador sube en pantalla para seguir viendo la acción
    const sheetOpen = !document.getElementById('app-modal').classList.contains('hidden');
    w.viewShift = (w.viewShift || 0) + ((sheetOpen ? canvas.height * 0.2 : 0) - (w.viewShift || 0)) * 0.15;
    const camX = p.x - canvas.width / 2;
    const camY = p.y - canvas.height / 2 + w.viewShift;
    w.camX = camX; w.camY = camY;

    ctx.fillStyle = zInfo.color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(-camX, -camY);

    // Cuadrícula de celdas visibles (100px = 1 cuadro)
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    const sx = Math.floor(camX / TILE_SIZE) * TILE_SIZE;
    const sy = Math.floor(camY / TILE_SIZE) * TILE_SIZE;
    for (let x = sx; x <= camX + canvas.width + TILE_SIZE; x += TILE_SIZE) {
        ctx.beginPath(); ctx.moveTo(x, camY); ctx.lineTo(x, camY + canvas.height); ctx.stroke();
    }
    for (let y = sy; y <= camY + canvas.height + TILE_SIZE; y += TILE_SIZE) {
        ctx.beginPath(); ctx.moveTo(camX, y); ctx.lineTo(camX + canvas.width, y); ctx.stroke();
    }

    // ===== Ciudades: zona segura, suelo, muros sólidos, puertas y NPCs =====
    ctx.textAlign = 'center';
    Object.values(CITIES).forEach(c => {
        if (c.x2 < camX - 300 || c.x1 > camX + canvas.width + 300 || c.y2 < camY - 300 || c.y1 > camY + canvas.height + 300) return;
        ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
        ctx.fillRect(c.x1 - c.safePad, c.y1 - c.safePad, (c.x2 - c.x1) + c.safePad * 2, (c.y2 - c.y1) + c.safePad * 2);
        ctx.fillStyle = '#3a342e';
        ctx.fillRect(c.x1, c.y1, c.x2 - c.x1, c.y2 - c.y1);
        ctx.fillStyle = '#4a4239';
        ctx.fillRect(c.center.x - 520, c.center.y - 200, 1040, 520);
        ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1;
        ctx.strokeRect(c.center.x - 520, c.center.y - 200, 1040, 520);
        ctx.fillStyle = 'rgba(251,191,36,0.6)'; ctx.font = 'bold 24px Cinzel';
        ctx.fillText(`🏯 ${c.name}`, c.center.x, c.y1 + 90);

        // Caminos hacia las puertas
        ctx.strokeStyle = 'rgba(120,100,70,0.45)'; ctx.lineWidth = 46; ctx.lineCap = 'round';
        c.doors.forEach(d => {
            ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(c.center.x, c.center.y + 60); ctx.stroke();
        });
        ctx.lineCap = 'butt';

        // Muros (sólidos: no se atraviesan)
        CITY_WALLS.forEach(wl => {
            if (wl.cityId !== c.id) return;
            ctx.fillStyle = '#6b6259'; ctx.fillRect(wl.x1, wl.y1, wl.x2 - wl.x1, wl.y2 - wl.y1);
            ctx.strokeStyle = '#292524'; ctx.lineWidth = 2; ctx.strokeRect(wl.x1, wl.y1, wl.x2 - wl.x1, wl.y2 - wl.y1);
        });
        // Puertas: postes y letrero
        c.doors.forEach(d => {
            const horiz = d.edge === 'top' || d.edge === 'bottom';
            const g = CITY_GATE_W / 2;
            ctx.fillStyle = '#a16207';
            if (horiz) { ctx.fillRect(d.x - g - 12, d.y - 22, 24, 44); ctx.fillRect(d.x + g - 12, d.y - 22, 24, 44); }
            else { ctx.fillRect(d.x - 22, d.y - g - 12, 44, 24); ctx.fillRect(d.x - 22, d.y + g - 12, 44, 24); }
            ctx.fillStyle = '#fde68a'; ctx.font = 'bold 11px Inter';
            ctx.fillText('🚪 PUERTA', d.x, d.y + (horiz ? (d.edge === 'top' ? -34 : 44) : 4));
        });
        // NPCs
        c.npcs.forEach(n => {
            const near = Math.hypot(n.x - p.x, n.y - p.y) <= NPC_TOUCH_RANGE;
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath(); ctx.ellipse(n.x, n.y + 16, 24, 9, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = n.body; ctx.beginPath(); ctx.arc(n.x, n.y - 2, 21, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = near ? '#fbbf24' : '#a8a29e'; ctx.lineWidth = near ? 3 : 2; ctx.stroke();
            ctx.font = '24px sans-serif'; ctx.fillStyle = '#fff';
            ctx.fillText(n.icon, n.x, n.y + 7);
            ctx.font = 'bold 11px Inter'; ctx.fillStyle = near ? '#fde68a' : '#e7e5e4';
            ctx.fillText(n.name, n.x, n.y - 30);
            if (near) { ctx.font = '9px Inter'; ctx.fillStyle = '#a8a29e'; ctx.fillText('Toca para hablar', n.x, n.y + 34); }
        });
    });

    // Radio del Mini Bot si está activo
    if (gameState.miniBotConfig.enabled) {
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(w.botCenter.x, w.botCenter.y, gameState.miniBotConfig.radiusTiles * TILE_SIZE, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
    }

    // Drops en el suelo
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    w.drops.forEach(dr => {
        if (dr.seal && dr.seal !== 'normal') {
            ctx.fillStyle = dr.seal === 'sun' ? 'rgba(251,191,36,0.4)' : dr.seal === 'moon' ? 'rgba(192,132,252,0.4)' : 'rgba(56,189,248,0.4)';
            ctx.beginPath(); ctx.arc(dr.x, dr.y, 16, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillText(dr.icon, dr.x, dr.y + 5);
    });

    // Mascotas del Héroe dibujadas alrededor
    ctx.save(); ctx.textAlign = 'center';
    if (w.hero.pets.grab) {
        const g = w.petG || { x: p.x - 26, y: p.y + 16 };
        ctx.font = '16px sans-serif';
        ctx.fillText('🐒', g.x, g.y + 5);
    }
    if (w.hero.pets.transport && !w.hero.pets.transport.dead) {
        ctx.font = '20px sans-serif';
        ctx.fillText('🐪', p.x - 32, p.y - 16);
    }
    if (w.hero.pets.attack && !w.hero.pets.attack.dead) {
        const a = w.petA || { x: p.x + 28, y: p.y + 14 };
        ctx.font = '19px sans-serif';
        ctx.fillText('🐅', a.x, a.y + 6);
    }
    ctx.restore();

    // Enemigos con Sprites de Personaje (Melee / Ranged / Champion / Giant / Legend)
    w.enemies.forEach(e => {
        const sc = (e.isLegend ? 1.55 : e.variant === 'giant' ? 1.38 : e.variant === 'champion' ? 1.15 : 0.95) * (e.scMul || 1);
        const bodyCol = e.isLegend ? '#7f1d1d' : e.variant === 'giant' ? '#7c2d12' : e.variant === 'champion' ? '#92400e' : (e.body || '#3f3f46');
        const ringCol = e.isLegend ? '#f43f5e' : e.variant === 'giant' ? '#fb923c' : e.variant === 'champion' ? '#fbbf24' : null;
        const wpnMob = e.archetype === 'ranged' ? 'bow' : 'sword';

        if (e.icon) {
            ctx.save(); ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            ctx.beginPath(); ctx.ellipse(e.x, e.y + e.rad * 0.7, e.rad * 0.9, e.rad * 0.4, 0, 0, Math.PI * 2); ctx.fill();
            ctx.font = `${Math.round(26 * sc)}px sans-serif`; ctx.fillStyle = '#fff';
            ctx.fillText(e.icon, e.x, e.y + 9 * sc);
            if (ringCol) { ctx.strokeStyle = ringCol; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, e.rad + 4, 0, Math.PI * 2); ctx.stroke(); }
            ctx.restore();
        } else drawCharacterSprite(ctx, e.x, e.y, {
            scale: sc, bodyColor: bodyCol, skinColor: e.isLegend ? '#fecaca' : (e.skin || '#d6d3d1'),
            hairColor: '#18181b', horns: e.isLegend || e.variant === 'giant',
            weaponType: wpnMob, angle: Math.atan2(p.y - e.y, p.x - e.x), ringColor: ringCol
        });

        // Barra de vida y nivel del mob
        const bw = e.isLegend ? 54 : 34;
        ctx.fillStyle = '#09090b'; ctx.fillRect(e.x - bw / 2, e.y - e.rad - 16, bw, 4);
        ctx.fillStyle = e.isLegend ? '#f43f5e' : e.variant === 'giant' ? '#fb923c' : e.variant === 'champion' ? '#fbbf24' : '#ef4444';
        ctx.fillRect(e.x - bw / 2, e.y - e.rad - 16, bw * Math.max(0, e.hp / e.maxHp), 4);

        ctx.fillStyle = e.isLegend ? '#fda4af' : '#e7e5e4';
        ctx.font = 'bold 9px Inter';
        const tag = e.isLegend ? `🐉 ${e.name} [Nv.${e.level}]` : `${e.variant === 'giant' ? '[G] ' : e.variant === 'champion' ? '[C] ' : ''}${e.mobName ? e.mobName + ' ' : ''}Nv.${e.level}`;
        ctx.fillText(tag, e.x, e.y - e.rad - 20);
    });

    // Anillo del objetivo seleccionado
    if (w.target && w.target.hp > 0) {
        const t = w.target, pulse = 1 + Math.sin(performance.now() / 160) * 0.08;
        ctx.save(); ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.arc(t.x, t.y, (t.rad + 9) * pulse, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }

    // Jugador con Sprite Detallado (Raza + Túnica + Arma Visible)
    const race = HERO_RACES.find(r => r.id === w.hero.raceId) || HERO_RACES[0];
    drawCharacterSprite(ctx, p.x, p.y, {
        scale: 1.05,
        bodyColor: '#57534e',
        skinColor: race.skin,
        hairColor: race.hair,
        horns: race.horns,
        ears: race.ears,
        weaponType: w.stats.wpnTpl.subType,
        angle: p.angle,
        swing: p.swingAnim,
        walk: p.walkPhase,
        ringColor: w.imbue ? '#fbbf24' : null
    });

    // Efectos de corte y proyectiles
    w.slashes.forEach(s => {
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 3;
        if (s.from) {
            ctx.beginPath(); ctx.moveTo(s.from.x, s.from.y); ctx.lineTo(s.to.x, s.to.y); ctx.stroke();
        } else if (s.circle) {
            ctx.beginPath(); ctx.arc(s.x, s.y, s.rad, 0, Math.PI * 2); ctx.stroke();
        } else {
            ctx.beginPath(); ctx.arc(s.x, s.y, s.rad, s.ang - 0.85, s.ang + 0.85); ctx.stroke();
        }
    });

    w.projectiles.forEach(pr => {
        ctx.fillStyle = pr.color;
        ctx.beginPath(); ctx.arc(pr.x, pr.y, 4.5, 0, Math.PI * 2); ctx.fill();
    });

    ctx.font = 'bold 11px Inter';
    w.texts.forEach(t => {
        ctx.fillStyle = t.col;
        ctx.fillText(t.txt, t.x, t.y);
    });

    ctx.restore();

    // Joystick virtual flotante
    if (joystick.active) {
        ctx.save();
        ctx.beginPath(); ctx.arc(joystick.originX, joystick.originY, joystick.maxRadius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill();
        ctx.strokeStyle = 'rgba(251,191,36,0.45)'; ctx.lineWidth = 2; ctx.stroke();
        ctx.beginPath(); ctx.arc(joystick.currX, joystick.currY, 18, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(251,191,36,0.75)'; ctx.fill();
        ctx.restore();
    }
}

function drawMinimapCanvas() {
    if (!world) return;
    const mc = document.getElementById('minimap-canvas');
    const ctx = mc.getContext('2d');
    const sx = mc.width / WORLD_W;
    const sy = mc.height / WORLD_H;

    if (worldMapImgReady) {
        ctx.drawImage(worldMapImg, 0, 0, mc.width, mc.height);
        ctx.fillStyle = 'rgba(12, 10, 9, 0.16)';
        ctx.fillRect(0, 0, mc.width, mc.height);
    } else {
        ctx.fillStyle = '#14532d';
        ctx.fillRect(0, 0, mc.width, mc.height / 2);
        ctx.fillStyle = '#451a03';
        ctx.fillRect(0, mc.height / 2, mc.width, mc.height / 2);
    }

    // Contorno sutil de las 3 Ciudades / Safe Zones
    Object.values(CITIES).forEach(c => {
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
        ctx.lineWidth = 1;
        ctx.strokeRect(c.x1 * sx, c.y1 * sy, (c.x2 - c.x1) * sx, (c.y2 - c.y1) * sy);
    });

    // Radio del MiniBot si está activo
    if (gameState.miniBotConfig.enabled) {
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.9)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(world.botCenter.x * sx, world.botCenter.y * sy, Math.max(3, gameState.miniBotConfig.radiusTiles * TILE_SIZE * sx), 0, Math.PI * 2);
        ctx.stroke();
    }

    // Punto del jugador con halo luminoso
    const px = world.player.x * sx;
    const py = world.player.y * sy;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(px, py, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
}
