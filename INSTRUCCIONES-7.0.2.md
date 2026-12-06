# Cómo instalar Senda Imperial 7.0.2

## Opción A — GitHub Pages (si utilizas el repositorio con el workflow de ZIP)

1. Descarga `senda-imperial-7.0.2.zip` y conserva una copia de `7.0.1` como respaldo.
2. Abre el repositorio de Senda Imperial en GitHub.
3. Sube el ZIP a la raíz del repositorio o a la carpeta `incoming/`.
4. En **Actions**, abre **Desempaquetar ZIP** y espera a que termine correctamente. El workflow reemplaza el contenido del juego por el del ZIP; no subas una carpeta anidada manualmente.
5. Cuando termine, abre **Publicar en GitHub Pages** y espera el despliegue.
6. Abre la web del juego en el teléfono, recarga completamente y gira el dispositivo a horizontal.

## Opción B — Ejecución local

1. Descomprime el ZIP.
2. Entra a la carpeta `senda-imperial/`.
3. Ejecuta `python3 -m http.server 3000`.
4. Abre `http://localhost:3000` en un navegador.

## Qué comprobar

- Tras iniciar sesión y elegir un personaje, apareces directamente dentro de la última ciudad guardada.
- Ya no aparece el hub estático entre la selección y el mundo.
- Dentro de la ciudad desaparecen las barras de combate y aparecen accesos compactos.
- Al acercarte a un NPC y tocarlo se abre un panel de pantalla completa con cabecera y botón de cierre fijos.
- El mapa grande mantiene su geografía vertical, con la información a un lado en horizontal.
- La cámara muestra más entorno y los toques siguen seleccionando NPC/enemigos correctamente.
- Al salir de la ciudad, vuelven los controles de combate.

No borres los datos del navegador ni el almacenamiento local: la actualización está diseñada para conservar las partidas.
