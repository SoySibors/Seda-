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
  ui/                 # Pantallas de ciudad, maestrías, modales de combate
  world/              # Mundo abierto: skills, mobs, bucle, HUD de combate
  render/             # Dibujo en canvas (sprites, mundo, minimapa)
  main.js             # Arranque
docs/DESIGN.md        # Cómo funcionan skills, balance y contratos
tests/smoke.py        # Skills, bufos y contratos en Chromium headless
tests/gameplay.py     # Modales, comparación de ítems, objetivo, bot y segundo plano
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
```
`gameplay.py` prueba: modales sin pausa, comparación de ítems, selección de objetivo, bot que solo lanza skills a su alcance, HUD de contratos y simulación en segundo plano.

## Jugabilidad en el mapa de combate
- **Los modales no pausan el juego**: son una hoja inferior translúcida; la cámara sube al jugador para que sigas viendo la acción y el joystick sigue funcionando.
- **Todo se puede ver y hacer desde el mapa**: bolsa (usar/equipar/comparar), stats, maestrías (descripciones, números y asignar a la barra) y contratos. Solo comprar, reparar, oficios y reclamar contratos requieren ciudad.
- **Comparar equipo**: ▲/▼ en la lista y detalle con el cambio real en tus stats (sello, +N, calidad, blues, socket y durabilidad incluidos).
- **Objetivo**: toca un enemigo para seleccionarlo (anillo + panel con nombre, vida y debuffs). Skills y ataques básicos prefieren tu objetivo.
- **Bot**: solo lanza una skill si el objetivo está dentro de su alcance, guarda las ultimates para jefes/grupos y usa un Retorno si se queda sin pociones.
- **Segundo plano**: mientras el bot está activo se pide mantener la pantalla encendida (Wake Lock). Un Worker mantiene el ritmo con la pestaña oculta y, si el navegador suspende la app (pantalla apagada, otra app), al volver se **simulan hasta 2 h** de lo que habría pasado (`MAX_CATCHUP_SEC`). Un juego 100 % en segundo plano real requiere servidor (fase 2).

## Notas
- Tailwind se carga por CDN (cómodo para prototipo). Para producción conviene compilarlo con Tailwind CLI.
- Los saves de versiones anteriores se migran solos (`migrateLegacyItems`).

## Senda Imperial 7.0.1 — Ciudades habitadas y accesibles

Esta primera entrega de la rama 7.0 inicia la transición desde la ciudad como menú separado hacia ciudades físicas dentro del mismo mapa:

- Las ciudades norte, central y sur se representan como espacios urbanos dentro del Canvas.
- Murallas segmentadas con huecos reales para las puertas existentes.
- Colisión sólida para murallas y edificios; el personaje y los enemigos no pueden atravesarlos.
- Calles, plazas, edificios y NPC con servicios interactivos (herrero, mercader, almacenista, instructor, cacería, alquimista y cuidador de mascotas).
- El jugador entra al mundo en la plaza de su ciudad actual y puede cruzar las puertas caminando, sin transición de escena.
- Las fachadas urbanas incorporan techos, ventanas, puertas decorativas, plazas, adoquines, torres y umbrales de acceso.
- Las puertas se dibujan como corredores abiertos; el contorno visual de la muralla ya no dibuja una línea atravesando el hueco.
- Los NPC se representan como personajes, ocupan espacio y muestran una indicación de interacción al acercarse.
- Tocar el marcador de un NPC abre su servicio solo si el personaje está físicamente cerca; si está lejos, el juego solicita acercarse.
- Al entrar por una puerta se actualiza la ciudad actual; el pergamino de retorno y el regreso tras morir reposicionan al personaje dentro de la ciudad sin abandonar el mundo.
- La experiencia de combate solicita orientación horizontal en móviles, bloquea la orientación cuando el navegador lo permite y adapta HUD, controles y zonas seguras al formato apaisado.
- Los toques sobre NPC se procesan una sola vez aunque el navegador emita también un evento `click` sintético.

### Pruebas

`node tests/world-cities.test.js` verifica huecos de puertas, colisiones de murallas/torres/edificios/NPC, localización e interacción con NPC por proximidad. Las pruebas de navegador existentes (`tests/smoke.py` y `tests/gameplay.py`) se mantienen para validar regresiones cuando Chromium/Playwright esté disponible.


## Senda Imperial 7.0.2 — Mundo primero y experiencia horizontal

- La selección de personaje entra directamente al mundo abierto y aparece dentro de la última ciudad guardada.
- El antiguo hub de gestión queda desactivado; los servicios se abren hablando con NPC físicos en las ciudades.
- Cámara alejada (zoom 0.72) y conversión de coordenadas táctiles adaptada al zoom.
- HUD contextual: en ciudad se ocultan barras de combate y aparecen accesos compactos a Bolsa, Personaje, Maestrías y selección de personaje.
- Modales de pantalla completa con cabecera fija y botón de cierre persistente.
- El mapa conserva su orientación vertical, presentado en un diseño de panel horizontal con información lateral.
- Los servicios de NPC se rediseñan en dos columnas para aprovechar el formato apaisado.

### Pruebas 7.0.2

Ejecutar `node tests/world-cities.test.js` y `node tests/ui-layout.test.js`. Las pruebas Playwright requieren un navegador Chromium disponible en el entorno de ejecución.
