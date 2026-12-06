/* Pruebas geométricas de las ciudades físicas de Senda Imperial 7.0. */
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = path.resolve(__dirname, '..');
const context = vm.createContext({
  console, Math,
  Image: class { set src(v) { this._src = v; } },
  window: { addEventListener() {} }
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
