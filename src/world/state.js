/* src/world/state.js — Estado del mundo abierto, controles táctiles y zonas */

/* ============================================================================
   7. MOTOR DE MUNDO ABIERTO (SPRITES DIBUJADOS, LEGENDS, PETS, MINIBOT, HUD)
   ============================================================================ */

let world = null;
let worldLoopId = null;
const keysDown = {};
const legendRuntime = {};
LEGEND_TEMPLATES.forEach(lg => { legendRuntime[lg.id] = { alive: true, respawnTimer: 0 }; });

const joystick = { active: false, touchId: null, originX: 0, originY: 0, currX: 0, currY: 0, dx: 0, dy: 0, maxRadius: 48 };

window.addEventListener('keydown', e => {
    keysDown[e.key.toLowerCase()] = true;
    if (world && world.active && ['1','2','3','4','5','6'].includes(e.key)) {
        castActiveBarSlot(parseInt(e.key) - 1, false);
    }
});
window.addEventListener('keyup', e => { keysDown[e.key.toLowerCase()] = false; });

const tapInfo = {};
let lastWorldTouchTapAt = 0;
function bindWorldTouch(canvas) {
    canvas.addEventListener('touchstart', e => {
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            tapInfo[t.identifier] = { t0: performance.now(), x: t.clientX, y: t.clientY, moved: false };
            if (!joystick.active && t.clientX < window.innerWidth * 0.65) {
                joystick.active = true;
                joystick.touchId = t.identifier;
                joystick.originX = t.clientX; joystick.originY = t.clientY;
                joystick.currX = t.clientX; joystick.currY = t.clientY;
                joystick.dx = 0; joystick.dy = 0;
            }
        }
    }, { passive: false });

    canvas.addEventListener('touchmove', e => {
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            const ti = tapInfo[t.identifier];
            if (ti && Math.hypot(t.clientX - ti.x, t.clientY - ti.y) > 14) ti.moved = true;
            if (joystick.active && t.identifier === joystick.touchId) {
                const rdx = t.clientX - joystick.originX;
                const rdy = t.clientY - joystick.originY;
                const dist = Math.hypot(rdx, rdy);
                const clamp = Math.min(dist, joystick.maxRadius);
                const ang = Math.atan2(rdy, rdx);
                joystick.currX = joystick.originX + Math.cos(ang) * clamp;
                joystick.currY = joystick.originY + Math.sin(ang) * clamp;
                joystick.dx = dist > 6 ? Math.cos(ang) * (clamp / joystick.maxRadius) : 0;
                joystick.dy = dist > 6 ? Math.sin(ang) * (clamp / joystick.maxRadius) : 0;
            }
        }
    }, { passive: false });

    const endFn = e => {
        for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            const ti = tapInfo[t.identifier];
            if (ti && !ti.moved && performance.now() - ti.t0 < 300) { lastWorldTouchTapAt = performance.now(); handleCanvasTap(t.clientX, t.clientY); }   // toque corto = seleccionar
            delete tapInfo[t.identifier];
            if (joystick.active && t.identifier === joystick.touchId) {
                joystick.active = false; joystick.touchId = null; joystick.dx = 0; joystick.dy = 0;
            }
        }
    };
    canvas.addEventListener('touchend', endFn);
    canvas.addEventListener('touchcancel', endFn);
    canvas.addEventListener('click', e => { if (performance.now() - lastWorldTouchTapAt < 450) return; handleCanvasTap(e.clientX, e.clientY); });   // escritorio; evita doble activación táctil
}

// Verifica si (x,y) está dentro de una Ciudad o de su Safe Zone de 1 cuadro (100px)
function getZoneInfoAt(x, y) {
    for (const c of Object.values(CITIES)) {
        const insideCity = x >= c.x1 && x <= c.x2 && y >= c.y1 && y <= c.y2;
        const insideSafe = x >= c.x1 - c.safePad && x <= c.x2 + c.safePad && y >= c.y1 - c.safePad && y <= c.y2 + c.safePad;
        if (insideCity || insideSafe) {
            return { safe: true, insideCity, city: c, name: `${c.name} (Safe Zone)`, color: '#292524' };
        }
    }
    for (let i = 0; i < 5; i++) if (y < ZONE_BOT[i]) return WORLD_ZONES[i];
    return WORLD_ZONES[5];
}
