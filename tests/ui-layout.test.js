/* Pruebas de regresión para la experiencia horizontal 7.0.2. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const charselect = read('src/ui/charselect.js');
const core = read('src/ui/core.js');
const canvas = read('src/render/world-canvas.js');
const taps = read('src/world/consumables.js');
const html = read('index.html');
const css = read('css/styles.css');
const checks = [
  ['Seleccionar personaje lanza el mundo directamente', /function enterCityWithHero\(heroId\)[\s\S]*?launchOpenWorld\(gameState\.currentCityId, 'inside'\)/.test(charselect)],
  ['La entrada ya no muestra el hub estático', !/function enterCityWithHero\(heroId\)[\s\S]*?main-app'\)\.classList\.remove\('hidden'\)/.test(charselect) && /#main-app \{ display:none !important; \}/.test(css)],
  ['Los modales usan una cabecera fija y contenido independiente', /app-modal-header/.test(html) && /app-modal-content/.test(html) && /position:relative; z-index:3; flex:0 0 auto/.test(css)],
  ['La cámara usa zoom menor que uno', /cameraZoom: 0\.72/.test(read('src/world/launch.js')) && /ctx\.scale\(zoom, zoom\)/.test(canvas)],
  ['Los toques revierten el zoom de cámara', /\) \/ zoom \+ world\.camX/.test(taps) && /\) \/ zoom \+ world\.camY/.test(taps)],
  ['El mapa conserva el formato vertical en un panel horizontal', /modal-map-layout/.test(html + read('src/ui/combat-modals.js')) && /aspect-ratio:9\/16/.test(css)],
  ['El HUD de ciudad oculta controles de combate', /combat-controls/.test(html) && /#combat-screen\.in-city \.combat-controls \{ display:none !important; \}/.test(css)],
  ['La ciudad muestra accesos esenciales contextuales', /city-quick-actions/.test(html) && /cityActions\.classList\.toggle\('hidden', !zInfo\.insideCity\)/.test(canvas)]
];
let failed = false;
for (const [name, ok] of checks) { console.log(`${ok ? '✅' : '❌'} ${name}`); if (!ok) failed = true; }
if (failed) process.exitCode = 1;
