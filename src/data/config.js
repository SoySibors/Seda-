/* src/data/config.js — Constantes globales (niveles, slots, tamaño del mundo) y mapa */

/* ============================================================================
   1. CATÁLOGOS COMPLETOS (RAZAS/SEXOS, D1-D8, 11 SLOTS, OFICIOS, PETS, LEGENDS)
   ============================================================================ */

const MAX_LEVEL_CAP = 80;
const TOTAL_MASTERY_CAP = 300;
const MAX_HEROES_PER_ACCOUNT = 6;
const MAX_INVENTORY_SLOTS = 60;
const MAX_STORAGE_SLOTS = 120;

// Mundo Vertical: más largo que ancho (6000 x 15000) con cuadrícula de 100px por celda
const TILE_SIZE = 100;
const WORLD_W = 6000; // 60 cuadros de ancho
const WORLD_H = 15000; // 150 cuadros de alto

// Arte del Mapa Mundial (v5.4)
const WORLD_MAP_URL = 'assets/world-map.jpg';
const worldMapImg = new Image();
let worldMapImgReady = false;
worldMapImg.onload = () => { worldMapImgReady = true; };
worldMapImg.src = WORLD_MAP_URL;

// Simulación en segundo plano: máximo de tiempo que se recupera al volver a la app (segundos)
const MAX_CATCHUP_SEC = 2 * 60 * 60;   // 2 horas
const CATCHUP_STEP = 0.05;
