import { DEPTH, DISPLAY, GAME_WIDTH, GAME_HEIGHT } from '../core/constants.js';
import { IMAGES, ART_SCALE, LEVEL_THEMES, hasArt } from '../data/art/artAssets.js';

/**
 * Corrección de posición para objetos con scrollFactor ≠ 1 cuando la cámara
 * tiene zoom (Phaser hace el zoom alrededor del centro del canvas). Con esto,
 * un objeto con scrollFactor f puesto en (q + offset) se ve en la posición
 * lógica q de la pantalla cuando la cámara está en el origen.
 */
export function scrollFactorOffset(fx, fy = fx) {
  const k = 1 - 1 / DISPLAY.ZOOM;
  return { x: (DISPLAY.WIDTH / 2) * k * (1 - fx), y: (DISPLAY.HEIGHT / 2) * k * (1 - fy) };
}

/** Capas procedurales (fallback si el fondo pintado no cargó). */
const FALLBACK_LAYERS = [
  { texture: 'bg-clouds', factor: 0.1 },
  { texture: 'bg-hills-far', factor: 0.25 },
  { texture: 'bg-hills-near', factor: 0.5 },
];

/**
 * Fondo del nivel.
 *
 * Con arte: el paisaje de Villa Patitas es UNA ilustración completa (no capas
 * separadas). Se muestra apenas más grande que la pantalla y se desplaza muy
 * lento (parallax suave) de modo que en todo el nivel nunca asoma un borde.
 * Soporta capas futuras: pasar `layers` con más imágenes.
 *
 * Sin arte: tres capas procedurales repetidas (comportamiento anterior).
 */
export default class ParallaxBackground {
  constructor(scene, { worldWidth, worldHeight } = {}, themeId = null, backdrops = []) {
    this.camera = scene.cameras.main;
    this.layers = [];
    // El tema puede traer su propio paisaje completo (`background.base`, p. ej.
    // el bosque del Mundo 2); si no, el de Villa Patitas.
    const base = LEVEL_THEMES[themeId]?.background?.base;
    const baseKey = base && hasArt(scene, base) ? base : IMAGES.BG_LEVEL.key;
    if (hasArt(scene, baseKey)) this.#createPainted(scene, worldWidth, worldHeight, baseKey);
    else this.#createFallback(scene);
    const mid = LEVEL_THEMES[themeId]?.background?.mid;
    if (mid && hasArt(scene, mid)) this.#createBand(scene, mid, worldWidth);
    backdrops.forEach((b) => this.#createBackdrop(scene, LEVEL_THEMES[themeId]?.backdrops?.[b.key], b));
  }

  /**
   * Fondo de zona (interior del molino, catacumbas): ilustración fija que
   * cubre la pantalla y aparece con un fundido mientras la cámara está entre
   * `from` y `to` (tiles). Datos: levelData.backdrops: [{ key, from, to }].
   */
  #createBackdrop(scene, key, { from, to, fade = 6, tint = null }) {
    if (!key || !hasArt(scene, key)) return;
    const offset = scrollFactorOffset(0, 0);
    const image = scene.add.image(offset.x + GAME_WIDTH / 2, offset.y + GAME_HEIGHT / 2, key)
      .setScrollFactor(0).setDepth(DEPTH.BACKGROUND + 3).setAlpha(0);
    image.setScale(Math.max(GAME_WIDTH / image.width, GAME_HEIGHT / image.height));
    if (tint) image.setTint(tint);
    this.layers.push({ sprite: image, static: true, zone: { from: from * 16, to: to * 16, fade: fade * 16 } });
  }

  /**
   * Banda lejana del tema (panorama del jardín, paquete 02): sin deformar,
   * 1:1, apoyada en el borde inferior de la pantalla y con bruma para que se
   * lea como fondo y nunca como plataformas. Su parallax recorre exactamente
   * su ancho a lo largo del nivel (no se repite ni muestra bordes).
   */
  #createBand(scene, key, worldWidth = GAME_WIDTH) {
    const image = scene.add.image(0, 0, key).setOrigin(0, 1).setScale(ART_SCALE).setDepth(DEPTH.BACKGROUND + 1);
    const spareX = Math.max(0, image.displayWidth - GAME_WIDTH);
    const fx = worldWidth > GAME_WIDTH ? spareX / (worldWidth - GAME_WIDTH) : 0;
    const offset = scrollFactorOffset(fx, 0);
    image.setScrollFactor(fx, 0).setPosition(offset.x, offset.y + GAME_HEIGHT + 6).setAlpha(0.6);
    const hazeOffset = scrollFactorOffset(0, 0);
    const haze = scene.add.rectangle(hazeOffset.x, hazeOffset.y + GAME_HEIGHT + 6, GAME_WIDTH, image.displayHeight, 0xe8f3fa, 0.42)
      .setOrigin(0, 1).setScrollFactor(0).setDepth(DEPTH.BACKGROUND + 2);
    this.layers.push({ sprite: image, static: true }, { sprite: haze, static: true });
  }

  #createPainted(scene, worldWidth = GAME_WIDTH, worldHeight = GAME_HEIGHT, key = IMAGES.BG_LEVEL.key) {
    const image = scene.add.image(0, 0, key).setOrigin(0).setDepth(DEPTH.BACKGROUND);
    // Nunca más chica que la pantalla (si la ilustración es baja, se agranda para cubrirla).
    image.setScale(Math.max(ART_SCALE, GAME_WIDTH / image.width, GAME_HEIGHT / image.height));
    // Margen sobrante de la imagen respecto de la pantalla → recorrido del parallax.
    const spareX = Math.max(0, image.displayWidth - GAME_WIDTH);
    const spareY = Math.max(0, image.displayHeight - GAME_HEIGHT);
    const fx = worldWidth > GAME_WIDTH ? spareX / (worldWidth - GAME_WIDTH) : 0;
    const fy = worldHeight > GAME_HEIGHT ? spareY / (worldHeight - GAME_HEIGHT) : 0;
    const offset = scrollFactorOffset(fx, fy);
    image.setScrollFactor(fx, fy).setPosition(offset.x, offset.y);
    this.layers.push({ sprite: image, static: true });
  }

  #createFallback(scene) {
    const offset = scrollFactorOffset(0);
    this.layers = FALLBACK_LAYERS.map(({ texture, factor }, i) => ({
      factor,
      sprite: scene.add
        .tileSprite(offset.x, offset.y, GAME_WIDTH, GAME_HEIGHT, texture)
        .setOrigin(0)
        .setScrollFactor(0)
        .setDepth(DEPTH.BACKGROUND + i),
    }));
  }

  update() {
    const { scrollX } = this.camera;
    const midX = this.camera.midPoint.x;
    this.layers.forEach(({ sprite, factor, static: isStatic, zone }) => {
      if (!isStatic) sprite.tilePositionX = scrollX * factor;
      if (zone) {
        const inside = Math.min(midX - (zone.from - zone.fade), (zone.to + zone.fade) - midX) / zone.fade;
        sprite.setAlpha(Math.max(0, Math.min(1, inside)));
      }
    });
  }
}
