/* src/ui/core.js — Utilidades de UI: modales y avisos */

/* ============================================================================
   10. UTILIDADES Y ARRANQUE
   ============================================================================ */

function findSkillInfo(skId) {
    for (const b of Object.values(MASTERY_BRANCHES)) {
        const sk = b.skills.find(s => s.id === skId);
        if (sk) return { branch: b, skill: sk };
    }
    return null;
}

// En combate los modales son una "hoja" inferior translúcida: el juego sigue corriendo y se puede seguir jugando.
// size: 'sheet' (chica) | 'tall' (paneles grandes). fromPanel=true cuando lo dibuja el gestor de paneles.
function openAppModal(title, html, size, fromPanel) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-content').innerHTML = html;
    const m = document.getElementById('app-modal');
    const panel = m.firstElementChild;
    const sheet = typeof world !== 'undefined' && world && world.active;
    m.classList.toggle('pointer-events-none', sheet);
    m.classList.toggle('bg-black/80', !sheet);
    m.classList.toggle('backdrop-blur-xs', !sheet);
    panel.style.cssText = sheet
        ? `pointer-events:auto;max-height:${size === 'tall' ? '72vh' : '42vh'};margin-bottom:172px;padding:12px;border-radius:18px;background:rgba(28,25,23,.97)`
        : '';
    if (!fromPanel && typeof PANEL !== 'undefined' && PANEL) PANEL.raw = true;   // modal suelto sobre un panel: al cerrarlo, vuelve el panel
    m.classList.remove('hidden');
    m.classList.add('flex');
}

function closeAppModal() {
    if (typeof PANEL !== 'undefined' && PANEL && PANEL.raw) { PANEL.raw = false; renderPanel(); return; }
    if (typeof PANEL !== 'undefined') PANEL = null;
    const m = document.getElementById('app-modal');
    m.classList.add('hidden');
    m.classList.remove('flex', 'pointer-events-none');
    m.classList.add('bg-black/80', 'backdrop-blur-xs');
    m.firstElementChild.style.cssText = '';
}

function showToast(msg, type = 'info') {
    const box = document.getElementById('toast-container');
    if (!box) return;
    const el = document.createElement('div');
    const bg = type === 'error' ? 'bg-red-950/95 border-red-500 text-red-100'
             : type === 'success' ? 'bg-emerald-950/95 border-emerald-500 text-emerald-100'
             : 'bg-stone-900/95 border-amber-500/50 text-amber-100';
    el.className = `px-3.5 py-2 rounded-xl border text-xs font-semibold shadow-lg transition-all duration-300 ${bg}`;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 300); }, 2500);
}
