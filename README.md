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
tests/smoke.py        # Prueba automática en Chromium headless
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
python3 tests/smoke.py http://localhost:3000/index.html
```
Prueba: login, invocación, todas las skills de las 7 ramas, bufos sobre stats y el Tablón de Cacería.

## Notas
- Tailwind se carga por CDN (cómodo para prototipo). Para producción conviene compilarlo con Tailwind CLI.
- Los saves de versiones anteriores se migran solos (`migrateLegacyItems`).
