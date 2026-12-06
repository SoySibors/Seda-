# Senda Imperial 7.0.2 — Reorganización de jugabilidad

## Cambios principales
- Selección de personaje -> entrada directa a la ciudad dentro del mundo abierto.
- Desactivación visual definitiva del antiguo hub estático.
- Cámara más alejada (zoom 0.72) y taps adaptados al nuevo encuadre.
- HUD contextual: accesos esenciales en ciudad; controles de combate ocultos en zona urbana.
- Modales a pantalla completa con cabecera fija y cierre persistente.
- Servicios de NPC rediseñados en paneles horizontales.
- Mapa geográfico vertical dentro de una presentación horizontal con datos laterales.
- Selección de personaje adaptada a una cuadrícula apaisada.

## Validación
- Sintaxis JavaScript: validada con `node --check`.
- Pruebas geométricas de ciudades: validadas.
- Pruebas de layout: validadas.
- Playwright local: no ejecutable en este entorno por bloqueo de navegación local del navegador (`ERR_BLOCKED_BY_ADMINISTRATOR`).
