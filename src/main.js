/* src/main.js — Arranque */

window.addEventListener('resize', () => {
    if (world && world.active) {
        const c = document.getElementById('combat-canvas');
        c.width = window.innerWidth;
        c.height = window.innerHeight;
    }
});

window.onload = () => {
    renderSavedAccountsChips();
};
