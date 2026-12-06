/* src/systems/accounts.js — Cuentas, login y guardado (localStorage) */

/* ============================================================================
   2. GESTIÓN DE CUENTAS (LOGIN) Y ESTADO PERSISTENTE
   ============================================================================ */

let currentAccountId = null;
let gameState = null;

function createFreshAccountState(accountId, pass) {
    return {
        accountId,
        pass,
        resources: { gold: 65, scrolls: 1, essences: 0 },
        inventory: [
            { uid: 'i_hp', templateId: 'pot_hp_s', qty: 6 },
            { uid: 'i_mp', templateId: 'pot_mp_s', qty: 6 },
            { uid: 'i_ps', templateId: 'pill_s',   qty: 4 },
            { uid: 'i_rt', templateId: 'return_scroll', qty: 2 }
        ],
        storage: [],
        heroes: [],
        selectedHeroId: null,
        currentCityId: 'north',
        baseJobs: { workshop: null, alchemy: null, merchant: null, socketing: null },
        titlesUnlocked: [],
        activeQuest: null,
        contracts: {},      // Tablón de Cacería: { qN: { kills } }
        merchantQuest: null, // { fromCity, toCity, rewardGold, done }
        pickFilter: { gold: true, potions: true, materials: true, normalEquip: true, seals: true },
        autoPotConfig: { enabled: true, hpThresh: 55, mpThresh: 40, petHpThresh: 50, petFoodThresh: 35 },
        miniBotConfig: { enabled: false, radiusTiles: 4 }
    };
}

function getAllAccountsMap() {
    try {
        return JSON.parse(localStorage.getItem('senda_imperial_accounts_v5') || '{}');
    } catch (e) { return {}; }
}

function saveGame() {
    if (!currentAccountId || !gameState) return;
    try {
        const all = getAllAccountsMap();
        all[currentAccountId] = gameState;
        localStorage.setItem('senda_imperial_accounts_v5', JSON.stringify(all));
    } catch (e) {}
}

function renderSavedAccountsChips() {
    const all = getAllAccountsMap();
    const ids = Object.keys(all);
    const box = document.getElementById('saved-accounts-box');
    const list = document.getElementById('saved-accounts-list');
    if (!ids.length) { box.classList.add('hidden'); return; }
    box.classList.remove('hidden');
    list.innerHTML = ids.map(id => `
        <button type="button" onclick="quickFillLogin('${id}')" class="px-2.5 py-1 rounded-lg bg-stone-950 border border-stone-700 text-[11px] text-amber-300 font-bold">
            👤 ${id} (${all[id].heroes?.length || 0}/6)
        </button>
    `).join('');
}

function quickFillLogin(id) {
    const all = getAllAccountsMap();
    if (!all[id]) return;
    document.getElementById('login-user').value = id;
    document.getElementById('login-pass').value = all[id].pass || '';
}

function handleLogin(isCreate) {
    const user = document.getElementById('login-user').value.trim();
    const pass = document.getElementById('login-pass').value.trim();
    if (user.length < 2 || pass.length < 2) {
        showToast('Ingresa un ID y clave de al menos 2 caracteres.', 'error');
        return;
    }
    const all = getAllAccountsMap();
    if (isCreate) {
        if (all[user]) {
            showToast('Esa cuenta ya existe. Pulsa ENTRAR.', 'error');
            return;
        }
        all[user] = createFreshAccountState(user, pass);
        localStorage.setItem('senda_imperial_accounts_v5', JSON.stringify(all));
        showToast(`Cuenta "${user}" creada con éxito.`, 'success');
    } else {
        if (!all[user]) {
            showToast('Cuenta no encontrada. Pulsa CREAR CUENTA.', 'error');
            return;
        }
        if (all[user].pass !== pass) {
            showToast('Clave incorrecta.', 'error');
            return;
        }
    }

    currentAccountId = user;
    gameState = { ...createFreshAccountState(user, pass), ...all[user] };
    migrateLegacyItems(gameState);
    document.getElementById('screen-login').classList.add('hidden');
    showCharSelectScreen();
}

function logoutAccount() {
    saveGame();
    currentAccountId = null;
    gameState = null;
    document.getElementById('screen-charselect').classList.add('hidden');
    if (typeof world !== 'undefined' && world && world.active) leaveWorld();
    document.getElementById('combat-screen').classList.add('hidden');
    document.getElementById('screen-login').classList.remove('hidden');
    renderSavedAccountsChips();
}
