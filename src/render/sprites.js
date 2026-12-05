/* src/render/sprites.js — Sprites de personajes en canvas */

/* ============================================================================
   8. DIBUJO DE PERSONAJES EN CANVAS 2D (SPRITES CON CABEZA, TÚNICA Y ARMA)
   ============================================================================ */

function drawCharacterSprite(ctx, x, y, opts) {
    const {
        scale = 1, bodyColor = '#44403c', skinColor = '#ffedd5', hairColor = '#1c1917',
        horns = false, ears = 'normal', weaponType = 'fist', angle = 0,
        swing = 0, walk = 0, ringColor = null
    } = opts;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Sombra en el suelo
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath(); ctx.ellipse(0, 14, 13, 6, 0, 0, Math.PI * 2); ctx.fill();

    if (ringColor) {
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 2, 21, 0, Math.PI * 2); ctx.stroke();
    }

    // Piernas animadas al caminar
    const legSwing = Math.sin(walk) * 3.5;
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(-6, 6 + legSwing, 4.5, 8);
    ctx.fillRect(1.5, 6 - legSwing, 4.5, 8);

    // Torso / Túnica
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(-10, -4); ctx.lineTo(10, -4); ctx.lineTo(12, 9); ctx.lineTo(-12, 9);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Cabeza
    ctx.fillStyle = skinColor;
    ctx.beginPath(); ctx.arc(0, -11, 8.5, 0, Math.PI * 2); ctx.fill();

    // Cabello y rasgos de raza
    ctx.fillStyle = hairColor;
    ctx.beginPath(); ctx.arc(0, -13, 8.8, Math.PI, Math.PI * 2); ctx.fill();
    if (horns) {
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.moveTo(-6, -18); ctx.lineTo(-10, -25); ctx.lineTo(-2, -19); ctx.fill();
        ctx.beginPath(); ctx.moveTo(6, -18); ctx.lineTo(10, -25); ctx.lineTo(2, -19); ctx.fill();
    } else if (ears === 'elf' || ears === 'beast') {
        ctx.fillStyle = ears === 'elf' ? skinColor : hairColor;
        ctx.beginPath(); ctx.moveTo(-8, -12); ctx.lineTo(-14, -15); ctx.lineTo(-7, -9); ctx.fill();
        ctx.beginPath(); ctx.moveTo(8, -12); ctx.lineTo(14, -15); ctx.lineTo(7, -9); ctx.fill();
    }

    // Ojos
    ctx.fillStyle = '#0c0a09';
    ctx.fillRect(-3.5, -11, 2, 2);
    ctx.fillRect(1.5, -11, 2, 2);

    // Arma equipada con animación de golpe
    ctx.save();
    const swingOffset = swing > 0 ? Math.sin(swing * 18) * 1.1 : 0;
    ctx.rotate(angle + swingOffset);
    if (weaponType === 'sword') {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(8, -2, 20, 3.5);
        ctx.fillStyle = '#d97706';
        ctx.fillRect(7, -5, 3, 9.5);
    } else if (weaponType === 'spear') {
        ctx.fillStyle = '#92400e';
        ctx.fillRect(-6, -1.5, 34, 3);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.moveTo(28, -4); ctx.lineTo(36, 0); ctx.lineTo(28, 4); ctx.fill();
    } else if (weaponType === 'bow') {
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(8, 0, 12, -1.2, 1.2); ctx.stroke();
    }
    ctx.restore();

    ctx.restore();
}
