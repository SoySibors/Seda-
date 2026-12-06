/* Pruebas geométricas de las ciudades físicas de Senda Imperial 7.0. */
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = path.resolve(__dirname, '..');
const context = vm.createContext({
  console, Math,
  Image: class { set src(v) { this._src = v; } },
  window: { addEventListener() {} },
  openAppModal: (...args) => { context._lastModal = args; },
  showToast: (...args) => { context._lastToast = args; }
});
for (const file of ['src/data/config.js', 'src/data/world.js', 'src/world/city-world.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename:file });
}
const check = (name, expression) => {
  const ok = vm.runInContext(expression, context);
  console.log(`${ok ? '✅' : '❌'} ${name}`);
  if (!ok) process.exitCode = 1;
};
check('La puerta sur del Bastión del Norte es transitable', 'canOccupyWorldPoint(4000, 2700, 18)');
check('La puerta oeste del Bastión del Norte es transitable', 'canOccupyWorldPoint(3100, 1950, 18)');
check('La muralla sur del Bastión bloquea el paso fuera de la puerta', '!canOccupyWorldPoint(3500, 2700, 18)');
check('La muralla oeste del Bastión bloquea el paso fuera de la puerta', '!canOccupyWorldPoint(3100, 2200, 18)');
check('Un edificio interior tiene colisión sólida', '!canOccupyWorldPoint(3560, 1565, 18)');
check('La plaza interior permanece transitable', 'canOccupyWorldPoint(4000, 1900, 18)');
check('Los NPC se pueden localizar por proximidad', "findNearbyCityNpc(3590, 2010, 10).service === 'blacksmith'");

// Interacción física con NPC: tocar el marcador y estar cerca del personaje.
context.world = { player: { x: 3590, y: 2010 } };
check('Un NPC ocupa espacio y no puede atravesarse', '!canOccupyWorldPoint(3590, 2010, 18)');
check('Tocar al herrero desde cerca abre su servicio', "handleCityNpcTap(3590, 2010) && !!_lastModal && _lastModal[0].includes('Maestro Herrero')");
context._lastModal = null;
context.world = { player: { x: 4000, y: 1900 } };
check('Tocar un NPC lejano pide acercarse y no abre el servicio', "handleCityNpcTap(3590, 2010) && !_lastModal && !!_lastToast");
check('Todos los NPC tienen espacio libre frente a edificios y murallas', "Object.values(CITY_LAYOUTS).every(l => l.npcs.every(n => getCitySolidRects().every(r => !circleHitsRect(n.x,n.y,12,r))))");
check('Las seis puertas y sus salidas exteriores son transitables', 'Object.values(CITIES).every(c => c.doors.every(d => canOccupyWorldPoint(d.x,d.y,18) && canOccupyWorldPoint(d.outX,d.outY,18)))');
check('Las tres plazas de aparición están libres', 'Object.entries(CITY_LAYOUTS).every(([id,l]) => canOccupyWorldPoint(l.spawn.x,l.spawn.y,18))');
