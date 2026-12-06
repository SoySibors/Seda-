# ⚔️ Senda Imperial: Cap 80

ARPG móvil de **mundo libre** estilo Silkroad Online, hecho en HTML5 + Canvas, sin framework.
Sin historia obligatoria ni misiones que bloqueen el avance: subes de nivel, farmeas, equipas y exploras como quieras.

## Estructura

```
index.html            # Marcado de la UI + carga de scripts (el orden importa)
css/styles.css
assets/world-map.jpg  # Arte del mapa mundial
src/
  data/               # Solo datos: ítems, skills, zonas, balance, legends
  systems/            # Lógica sin UI: cuentas, stats, inventario, oficios
  ui/                 # Paneles (inventario, perfil, maestrías), modales de NPC, selección de héroe
  world/              # Mundo abierto: skills, mobs, bucle, HUD de combate
  render/             # Dibujo en canvas (sprites, mundo, minimapa)
  main.js             # Arranque
docs/DESIGN.md        # Cómo funcionan skills, balance y contratos
tests/smoke.py        # Skills, bufos y contratos en Chromium headless
tests/gameplay.py     # Modales, comparación de ítems, objetivo, bot y segundo plano
tests/city.py         # Ciudad en el mundo: muros, NPCs, paneles, guardado de posición y respawn
```

Todos los scripts comparten el ámbito global (scripts clásicos), así que los `onclick="..."` del HTML siguen funcionando. **El orden de `<script>` en `index.html` es el orden de ejecución**: los archivos de `data/` primero.

## Correr en local

```bash
npm install
npm run dev          # http://localhost:3000
```
Sin Node: `python3 -m http.server 3000` dentro de esta carpeta.

## Desplegar en Railway

1. Sube esta carpeta a un repo de GitHub.
2. En Railway: **New Project → Deploy from GitHub repo**.
3. Railway detecta Node y ejecuta `npm start` (sirve los archivos estáticos con `serve` en `$PORT`). No hace falta configurar nada más.

> Hoy todo el progreso vive en `localStorage` del navegador (y las claves en texto plano). El plan de la **fase 2** es agregar un backend (Node + Postgres) con login real y saves en la nube; el front solo cambiaría la capa de `src/systems/accounts.js`.

## GitHub: subir, ver y actualizar

**Primera vez** (desde la carpeta del proyecto):
```bash
git init -b main
git add .
git commit -m "Senda Imperial v6.0"
git remote add origin https://github.com/TU_USUARIO/senda-imperial.git
git push -u origin main
```
**Ver el juego:** `Settings → Pages → Source: GitHub Actions`. En ~1 minuto queda en `https://TU_USUARIO.github.io/senda-imperial/` (repos privados requieren plan de pago para Pages).

**Actualizar con un .zip:** sube un `.zip` del proyecto a la raíz del repo (o a `incoming/`) con *Add file → Upload files*. El workflow `Desempaquetar ZIP` lo descomprime, deja el repo igual al zip, **borra el .zip** y hace commit; luego `Publicar en GitHub Pages` redespliega solo.
- `MIRROR: 'true'` (en `.github/workflows/unpack-zip.yml`) borra del repo lo que ya no esté en el zip; ponlo en `'false'` para solo agregar/actualizar.
- Los workflows no pueden modificarse a sí mismos: la carpeta `.github/` del zip se ignora. Cambia los workflows editándolos directo en GitHub.

## Pruebas

```bash
pip install playwright && playwright install chromium
npm start &
python3 tests/smoke.py http://localhost:3000/index.html      # skills, bufos, Tablón
python3 tests/gameplay.py http://localhost:3000/index.html   # jugabilidad en combate
python3 tests/city.py http://localhost:3000/index.html       # ciudad en el mundo
```
`gameplay.py` prueba: modales sin pausa, comparación de ítems, selección de objetivo, bot que solo lanza skills a su alcance, HUD de contratos y simulación en segundo plano.

## La ciudad es parte del mundo (v7)
- **No hay pantalla de ciudad**: eliges héroe y apareces en el mundo donde te quedaste. Si estabas muerto (o es un héroe nuevo) apareces en la plaza de tu última ciudad.
- **Muros sólidos**: solo se entra y sale por las puertas. Los datos (rectángulo, puertas, NPCs) están en `src/data/world.js`; los muros se generan solos.
- **NPCs**: toca al NPC (a menos de ~340 px) y se abre su modal. Herrero Armero (comprar/vender/reparar), Boticaria, Maestro Refinador (taller, alquimia, engarce), Establo, Baúl, Capitán de Cazadores (contratos y Legends), Gremio de Mercaderes (oficios y rutas) y Guía de Portales.
- **Paneles unificados** (`src/ui/panels.js`): inventario + equipo en un modal vertical, perfil, maestrías y menú; funcionan igual en ciudad y en combate. Comprar, vender, reparar, refinar y reclamar contratos solo se hace con su NPC.
- La posición se guarda cada 4 s, al ocultar la app y al cambiar de héroe.

## Jugabilidad en el mapa de combate
- **Los modales no pausan el juego**: son una hoja inferior translúcida; la cámara sube al jugador para que sigas viendo la acción y el joystick sigue funcionando.
- **Todo se puede ver y hacer desde el mapa**: bolsa (usar/equipar/comparar), perfil, maestrías (descripciones, números y asignar a la barra) y contratos. Solo comprar, reparar, oficios y reclamar contratos requieren al NPC de la ciudad.
- **Comparar equipo**: ▲/▼ en la lista y detalle con el cambio real en tus stats (sello, +N, calidad, blues, socket y durabilidad incluidos).
- **Objetivo**: toca un enemigo para seleccionarlo (anillo + panel con nombre, vida y debuffs). Skills y ataques básicos prefieren tu objetivo.
- **Bot**: solo lanza una skill si el objetivo está dentro de su alcance, guarda las ultimates para jefes/grupos y usa un Retorno si se queda sin pociones.
- **Segundo plano**: mientras el bot está activo se pide mantener la pantalla encendida (Wake Lock). Un Worker mantiene el ritmo con la pestaña oculta y, si el navegador suspende la app (pantalla apagada, otra app), al volver se **simulan hasta 2 h** de lo que habría pasado (`MAX_CATCHUP_SEC`). Un juego 100 % en segundo plano real requiere servidor (fase 2).

## Notas
- Tailwind se carga por CDN (cómodo para prototipo). Para producción conviene compilarlo con Tailwind CLI.
- Los saves de versiones anteriores se migran solos (`migrateLegacyItems`).
