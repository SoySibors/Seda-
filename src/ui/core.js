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

// Los servicios se presentan como paneles de pantalla completa, con cabecera fija.
// Así se aprovecha el formato horizontal y nunca quedan tapados por la barra de habilidades.
function openAppModal(title, html) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-content').innerHTML = html;
    const m = document.getElementById('app-modal');
    m.classList.remove('hidden');
    m.classList.add('flex');
    document.body.classList.add('modal-open');
}

function closeAppModal() {
    const m = document.getElementById('app-modal');
    m.classList.add('hidden');
    m.classList.remove('flex');
    document.body.classList.remove('modal-open');
}

window.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        const modal = document.getElementById('app-modal');
        if (modal && !modal.classList.contains('hidden')) closeAppModal();
    }
});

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
