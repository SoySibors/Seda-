# Senda Imperial 7.0.1

## Ciudades habitadas y accesibles
- Fachadas de edificios con techos, ventanas, puertas decorativas y rótulos.
- Plazas, calles de adoquín, torres de vigilancia y umbrales de puerta mejorados.
- Las murallas se dibujan por segmentos; el hueco de cada puerta permanece visual y físicamente abierto.
- Torres, edificios y NPC participan en las colisiones del mundo.
- Los NPC se dibujan como personajes y muestran una indicación de interacción al acercarse.
- Tocar el marcador de un NPC abre el servicio solo dentro del radio de interacción; si está lejos, se solicita acercarse.
- Se evita la doble interacción por eventos `touchend` y `click` sintético.
- Se ajusta la meta viewport y las zonas seguras para móviles apaisados.

## Validación
- `node --check` en todos los archivos JavaScript de `src/`.
- `node tests/world-cities.test.js`: pruebas geométricas, seis puertas, puntos de aparición, colisiones e interacción de NPC.
- Las pruebas de navegador `tests/smoke.py` y `tests/gameplay.py` no pudieron completarse en este entorno: Chromium bloqueó la navegación local con `ERR_BLOCKED_BY_ADMINISTRATOR`.
