import { CHARACTERS, SILHOUETTES, placeholderTextureKey } from '../data/characters.js';
import { TILE_SIZE, GAME_WIDTH, GAME_HEIGHT } from '../core/constants.js';

/**
 * Genera por código todas las texturas provisionales (personajes, tiles, UI, fondos).
 * Cuando exista arte real, PreloadScene cargará los archivos y este módulo
 * dejará de usarse para esa textura (ver `sprite` en data/characters.js).
 *
 * Todos los personajes se dibujan mirando a la derecha.
 */

const EYE = 0x14161c;
const NOSE = 0x1a1a1a;

// ─── Siluetas de mascotas ───────────────────────────────────────────────

function drawDachshund(g, { main, secondary, detail }) {
  // 34x18: cuerpo largo y patas cortas.
  g.fillStyle(main);
  g.fillRect(0, 5, 5, 2);            // cola
  g.fillRect(4, 6, 23, 8);           // cuerpo
  g.fillRect(23, 2, 8, 8);           // cabeza
  g.fillRect(30, 5, 4, 4);           // hocico
  g.fillStyle(secondary);
  g.fillRect(23, 3, 3, 7);           // oreja caída
  g.fillRect(6, 12, 19, 2);          // panza sombreada
  g.fillRect(6, 14, 3, 4);           // patas
  g.fillRect(11, 14, 3, 4);
  g.fillRect(19, 14, 3, 4);
  g.fillRect(24, 14, 3, 4);
  g.fillStyle(EYE);
  g.fillRect(28, 4, 2, 2);
  g.fillStyle(NOSE);
  g.fillRect(33, 5, 1, 2);
  g.fillStyle(detail);
  g.fillRect(22, 10, 3, 1);          // collar
}

function drawDog(g, { main, secondary, detail }) {
  // 30x24: perro mediano de patas largas.
  g.fillStyle(main);
  g.fillRect(0, 6, 4, 3);            // cola
  g.fillRect(3, 9, 19, 8);           // cuerpo
  g.fillRect(19, 2, 9, 9);           // cabeza
  g.fillRect(19, 0, 3, 3);           // oreja
  g.fillRect(25, 0, 3, 3);
  g.fillRect(5, 17, 3, 7);           // patas
  g.fillRect(10, 17, 3, 7);
  g.fillRect(15, 17, 3, 7);
  g.fillRect(19, 17, 3, 7);
  g.fillStyle(secondary);
  g.fillRect(25, 6, 5, 4);           // hocico
  g.fillRect(18, 10, 5, 6);          // pecho
  g.fillRect(23, 2, 1, 5);           // franja frontal
  g.fillRect(5, 22, 3, 2);           // "medias"
  g.fillRect(19, 22, 3, 2);
  g.fillStyle(EYE);
  g.fillRect(25, 4, 2, 2);
  g.fillStyle(NOSE);
  g.fillRect(29, 6, 1, 2);
  g.fillStyle(detail);
  g.fillRect(19, 11, 1, 1);          // detalle de collar
}

function drawCat(g, { main, secondary, detail, grumpy }) {
  // 28x22: cuerpo compacto, orejas triangulares y cola alzada.
  g.fillStyle(main);
  g.fillRect(0, 2, 3, 12);           // cola alzada
  g.fillRect(2, 11, 17, 7);          // cuerpo
  g.fillRect(16, 4, 10, 9);          // cabeza
  g.fillTriangle(16, 4, 19, 0, 21, 4); // orejas
  g.fillTriangle(22, 4, 25, 0, 26, 4);
  g.fillRect(4, 18, 3, 4);           // patas
  g.fillRect(9, 18, 3, 4);
  g.fillRect(13, 18, 3, 4);
  g.fillRect(17, 18, 3, 4);
  g.fillStyle(secondary);
  g.fillRect(0, 2, 3, 3);            // punta de cola
  g.fillRect(4, 11, 3, 2);           // rayas / manchas
  g.fillRect(9, 11, 3, 2);
  g.fillRect(18, 4, 2, 2);
  g.fillStyle(detail);               // ojos de color
  g.fillRect(19, 7, 2, 2);
  g.fillRect(23, 7, 2, 2);
  g.fillStyle(EYE);
  g.fillRect(20, 7, 1, 2);
  g.fillRect(24, 7, 1, 2);
  g.fillStyle(0xe88a9a);
  g.fillRect(22, 10, 1, 1);          // naricita
  if (grumpy) {
    // Cejas fruncidas: actitud agria de Poli.
    g.fillStyle(EYE);
    g.fillRect(18, 5, 3, 1);
    g.fillRect(19, 6, 1, 1);
    g.fillRect(23, 5, 3, 1);
    g.fillRect(24, 6, 1, 1);
  }
}

const SILHOUETTE_DRAWERS = {
  [SILHOUETTES.DACHSHUND]: { draw: drawDachshund, width: 34, height: 18 },
  [SILHOUETTES.DOG]: { draw: drawDog, width: 30, height: 24 },
  [SILHOUETTES.CAT]: { draw: drawCat, width: 28, height: 22 },
};

function generatePetTextures(scene) {
  Object.values(CHARACTERS).forEach((character) => {
    const key = placeholderTextureKey(character.id);
    if (scene.textures.exists(key)) return;
    const { draw, width, height } = SILHOUETTE_DRAWERS[character.placeholder.silhouette];
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    draw(g, character.placeholder);
    g.generateTexture(key, width, height);
    g.destroy();
  });
}

// ─── Tiles ───────────────────────────────────────────────────────────────

function generateTileTextures(scene) {
  const s = TILE_SIZE;
  let g = scene.make.graphics({ x: 0, y: 0 }, false);

  // Tierra con pasto (superficie de suelo).
  g.fillStyle(0x7a4e2d).fillRect(0, 0, s, s);
  g.fillStyle(0x8f5d36).fillRect(2, 8, 3, 2).fillRect(10, 12, 3, 2).fillRect(7, 5, 2, 2);
  g.fillStyle(0x5aa838).fillRect(0, 0, s, 4);
  g.fillStyle(0x7ccf4a).fillRect(0, 0, s, 2);
  g.fillStyle(0x3f8a2a).fillRect(3, 4, 2, 1).fillRect(11, 4, 2, 1);
  g.generateTexture('tile-grass', s, s);
  g.clear();

  // Tierra interior.
  g.fillStyle(0x7a4e2d).fillRect(0, 0, s, s);
  g.fillStyle(0x6a4226).fillRect(3, 3, 3, 2).fillRect(10, 9, 3, 2).fillRect(5, 12, 2, 2);
  g.generateTexture('tile-dirt', s, s);
  g.clear();

  // Plataforma de madera (flotante).
  g.fillStyle(0xb5814a).fillRect(0, 0, s, s);
  g.fillStyle(0xd19a5c).fillRect(0, 0, s, 2);
  g.fillStyle(0x8a5e33).fillRect(0, 7, s, 1).fillRect(0, s - 2, s, 2).fillRect(7, 0, 1, 7);
  g.fillStyle(0x5c3d22).fillRect(2, 3, 1, 1).fillRect(12, 10, 1, 1);
  g.generateTexture('tile-wood', s, s);
  g.destroy();
}

// ─── UI ──────────────────────────────────────────────────────────────────

const HEART_MAP = [
  '.XX.XX.',
  'XooXooX',
  'XoooooX',
  'XoooooX',
  '.XoooX.',
  '..XoX..',
  '...X...',
];

function drawPixelMap(g, rows, palette) {
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (palette[ch] === undefined) return;
      g.fillStyle(palette[ch]).fillRect(x, y, 1, 1);
    });
  });
}

function generateUiTextures(scene) {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  drawPixelMap(g, HEART_MAP, { X: 0x2b0d14, o: 0xe8475f });
  g.generateTexture('ui-heart-full', 7, 7);
  g.clear();
  drawPixelMap(g, HEART_MAP, { X: 0x2b0d14, o: 0x4a3a44 });
  g.generateTexture('ui-heart-empty', 7, 7);
  g.destroy();
}

// ─── Fondos (parallax) ───────────────────────────────────────────────────

function generateBackgroundTextures(scene) {
  const w = GAME_WIDTH;
  const h = GAME_HEIGHT;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);

  // Colinas lejanas: curva senoidal repetible (período = ancho de textura).
  const drawHills = (color, baseY, amplitude, frequency) => {
    g.fillStyle(color);
    for (let x = 0; x < w; x += 2) {
      const y = baseY + Math.sin((x / w) * Math.PI * 2 * frequency) * amplitude;
      g.fillRect(x, Math.round(y), 2, h - Math.round(y));
    }
  };

  drawHills(0x9cc9d9, 190, 26, 2);
  g.generateTexture('bg-hills-far', w, h);
  g.clear();

  drawHills(0x6fae6a, 235, 18, 3);
  // Molinos estilo Villa Patitas (silueta simple).
  [120, 430].forEach((mx) => {
    g.fillStyle(0x4f8a52).fillRect(mx, 185, 8, 50);
    g.fillStyle(0xf1e3c4).fillRect(mx - 14, 182, 36, 3).fillRect(mx + 2, 168, 3, 32);
  });
  g.generateTexture('bg-hills-near', w, h);
  g.clear();

  // Nubes.
  g.fillStyle(0xffffff, 0.9);
  [[60, 50], [260, 80], [470, 40]].forEach(([cx, cy]) => {
    g.fillRect(cx, cy, 48, 10).fillRect(cx + 8, cy - 6, 26, 8).fillRect(cx + 18, cy - 10, 14, 6);
  });
  g.generateTexture('bg-clouds', w, h);
  g.destroy();
}

// ─── Objetos de nivel ───────────────────────────────────────────────────

const PAW_MAP = [
  '.X.X.',
  'X...X',
  '.XXX.',
  '.XXX.',
];

function generateLevelObjectTextures(scene) {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  // Meta: mástil con bandera de huella (16x48).
  g.fillStyle(0x5c3d22).fillRect(2, 2, 2, 46);
  g.fillStyle(0xffd24a).fillRect(1, 0, 4, 3);
  g.fillStyle(0xe8475f).fillRect(4, 4, 12, 10);
  g.fillStyle(0xb02a44).fillRect(4, 13, 12, 1);
  g.translateCanvas(8, 6);
  drawPixelMap(g, PAW_MAP, { X: 0xfff7e6 });
  g.translateCanvas(-8, -6);
  g.generateTexture('goal-flag', 16, 48);
  g.clear();

  // Destello circular para efectos (cambio de mascota).
  g.fillStyle(0xffffff).fillCircle(8, 8, 8);
  g.generateTexture('fx-puff', 16, 16);
  g.destroy();
}

// ─── Obstáculos de habilidades (Fase 3) ─────────────────────────────────

function generateAbilityObstacleTextures(scene) {
  const s = TILE_SIZE;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);

  // Pared agrietada (Alma la rompe).
  g.fillStyle(0x9a8f86).fillRect(0, 0, s, s);
  g.fillStyle(0xb3a99f).fillRect(0, 0, s, 2).fillRect(0, 8, s, 1);
  g.fillStyle(0x6e645c).fillRect(0, 7, s, 1).fillRect(7, 0, 1, 7).fillRect(3, 8, 1, 8);
  g.fillStyle(0x3a322c).fillRect(9, 2, 1, 3).fillRect(10, 5, 1, 2).fillRect(11, 7, 1, 4).fillRect(10, 11, 1, 3);
  g.generateTexture('tile-crack', s, s);
  g.clear();

  // Plataforma oculta (Zulu la revela): cristal azulado.
  g.fillStyle(0x7fd0ff).fillRect(0, 0, s, s);
  g.fillStyle(0xc8ecff).fillRect(0, 0, s, 2).fillRect(2, 4, 2, 2);
  g.fillStyle(0x3f8fc8).fillRect(0, s - 2, s, 2);
  g.generateTexture('tile-ghost', s, s);
  g.clear();

  // Reja (Paloma la abre con un receptor).
  g.fillStyle(0x2b2d3a).fillRect(0, 0, s, s);
  g.fillStyle(0x8c90a8).fillRect(2, 0, 3, s).fillRect(10, 0, 3, s);
  g.fillStyle(0xc4c8de).fillRect(2, 0, 1, s).fillRect(10, 0, 1, s);
  g.fillStyle(0x5a5e74).fillRect(0, 6, s, 2);
  g.generateTexture('tile-gate', s, s);
  g.clear();

  // Puerta de piedra (se abre con las misiones principales).
  g.fillStyle(0x5d5a66).fillRect(0, 0, s, s);
  g.fillStyle(0x7a7784).fillRect(0, 0, s, 1).fillRect(0, 8, s, 1);
  g.fillStyle(0x3e3c46).fillRect(0, 7, s, 1).fillRect(8, 0, 1, 7).fillRect(4, 8, 1, 8);
  g.generateTexture('tile-door', s, s);
  g.clear();

  // Pared trepable (Poli): piedra violácea con arañazos.
  g.fillStyle(0x6c5a86).fillRect(0, 0, s, s);
  g.fillStyle(0x857199).fillRect(0, 0, s, 1);
  g.fillStyle(0xe8dcf5);
  [[3, 2], [4, 3], [5, 4], [6, 2], [7, 3], [8, 4], [9, 2], [10, 3], [11, 4]].forEach(([x, y]) => g.fillRect(x, y, 1, 1));
  [[3, 9], [4, 10], [5, 11], [6, 9], [7, 10], [8, 11], [9, 9], [10, 10], [11, 11]].forEach(([x, y]) => g.fillRect(x, y, 1, 1));
  g.generateTexture('tile-climb', s, s);
  g.clear();

  // Zarzas con espinas (peligro; sin violencia gráfica).
  g.fillStyle(0x2f5a2a).fillRect(0, 10, s, 6);
  g.fillStyle(0x3f7a36).fillTriangle(0, 10, 3, 3, 6, 10).fillTriangle(5, 10, 8, 2, 11, 10).fillTriangle(10, 10, 13, 4, 16, 10);
  g.fillStyle(0xf4f0e0).fillRect(3, 3, 1, 1).fillRect(8, 2, 1, 1).fillRect(13, 4, 1, 1);
  g.generateTexture('hazard-thorns', s, s);
  g.clear();

  // Receptor de huella (apagado / encendido).
  const receptor = (key, plate, paw) => {
    g.fillStyle(0x5c3d22).fillRect(3, 10, 10, 6);
    g.fillStyle(plate).fillRect(1, 6, 14, 5);
    g.translateCanvas(5, 1);
    drawPixelMap(g, PAW_MAP, { X: paw });
    g.translateCanvas(-5, -1);
    g.generateTexture(key, s, s);
    g.clear();
  };
  receptor('receptor-off', 0x6b6f76, 0x9a9ea6);
  receptor('receptor-on', 0xffc94a, 0xfff7e6);

  // Cartel de madera.
  g.fillStyle(0x5c3d22).fillRect(5, 6, 2, 10);
  g.fillStyle(0xb5814a).fillRect(0, 0, 12, 8);
  g.fillStyle(0x8a5e33).fillRect(0, 7, 12, 1);
  g.generateTexture('sign-post', 12, 16);
  g.clear();

  // Checkpoint (banderín apagado / encendido).
  const checkpoint = (key, flag) => {
    g.fillStyle(0x5c3d22).fillRect(1, 0, 2, 24);
    g.fillStyle(flag).fillRect(3, 1, 8, 6);
    g.generateTexture(key, 12, 24);
    g.clear();
  };
  checkpoint('checkpoint-off', 0x8a8f99);
  checkpoint('checkpoint-on', 0x5fd17a);

  // Chispa (partículas).
  g.fillStyle(0xffffff).fillRect(0, 0, 3, 3);
  g.generateTexture('fx-spark', 3, 3);
  g.destroy();
}

/** Punto de entrada: genera todas las texturas provisionales. */
export function generatePlaceholderTextures(scene) {
  generatePetTextures(scene);
  generateTileTextures(scene);
  generateUiTextures(scene);
  generateBackgroundTextures(scene);
  generateLevelObjectTextures(scene);
  generateAbilityObstacleTextures(scene);
}
