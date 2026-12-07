import Phaser from 'phaser';
import { SCENES, GAME_WIDTH, GAME_HEIGHT } from '../core/constants.js';
import { CHARACTER_ORDER } from '../data/characters.js';
import { registerAllAnimations } from '../core/AnimationRegistry.js';
import { ATLASES, IMAGES, JSON_FILES, petAtlas } from '../data/art/artAssets.js';
import { generatePlaceholderTextures } from '../utils/placeholderTextures.js';
import { setupScreenCamera } from '../ui/screenCamera.js';
import { audioFiles } from '../data/audio/index.js';
import AudioManager from '../systems/AudioManager.js';

/**
 * Carga de assets con barra de progreso (arte y audio).
 *  - Arte de Villa Patitas (atlas y fondos generados por `npm run art`).
 *  - Placeholders procedurales: siempre se generan; son el fallback de
 *    cualquier recurso que no cargue y la base de las hitboxes.
 */
export default class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENES.PRELOAD);
  }

  preload() {
    setupScreenCamera(this);
    this.#createProgressBar();
    this.failed = [];
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file) => this.failed.push(file.key));

    CHARACTER_ORDER.forEach((id) => {
      const atlas = petAtlas(id);
      this.load.atlas(atlas.key, atlas.image, atlas.json);
    });
    Object.values(ATLASES).forEach(({ key, image, json }) => this.load.atlas(key, image, json));
    Object.values(IMAGES).forEach(({ key, path }) => this.load.image(key, path));
    Object.values(JSON_FILES).forEach(({ key, path }) => this.load.json(key, path));
    // Audio (data/audio): si un archivo falla, ese sonido simplemente no suena.
    if (!this.sound.noAudio) audioFiles().forEach(({ key, path }) => this.load.audio(key, path));
  }

  create() {
    generatePlaceholderTextures(this);
    this.#smoothArtTextures();
    registerAllAnimations(this);
    if (this.failed.length) {
      // No es fatal: cada elemento vuelve a su placeholder.
      console.warn('[Preload] Recursos no cargados (placeholder o silencio):', this.failed);
    }
    AudioManager.of(this.game); // uno por juego, compartido por todas las escenas
    this.game.events.emit('salchilandia:ready');
    this.scene.start(SCENES.MENU);
  }

  #createProgressBar() {
    const w = 240;
    const x = (GAME_WIDTH - w) / 2;
    const y = GAME_HEIGHT / 2;
    const frame = this.add.rectangle(x, y, w, 10).setOrigin(0, 0.5).setStrokeStyle(1, 0xffd98a);
    const bar = this.add.rectangle(x + 2, y, 0, 6, 0xffd98a).setOrigin(0, 0.5);
    this.load.on('progress', (p) => {
      bar.width = (w - 4) * p;
      this.game.events.emit('salchilandia:load-progress', p); // indicador del portal
    });
    this.load.once('complete', () => { frame.destroy(); bar.destroy(); });
  }

  /**
   * Filtros: el arte del pack (atlas `art-*` y `pet-*`) usa LINEAR (se ve 1:1
   * en Full HD y suave cuando se reduce: retratos, íconos, ventanas chicas).
   * Lo generado por código (placeholders y efectos, pixel art de 16 px que se
   * agranda ×3) usa NEAREST para no verse borroso.
   */
  #smoothArtTextures() {
    const { LINEAR, NEAREST } = Phaser.Textures.FilterMode;
    this.textures.getTextureKeys().forEach((key) => {
      const isArt = (key.startsWith('art-') || key.startsWith('pet-')) && !key.startsWith('pet-placeholder-');
      this.textures.get(key).setFilter(isArt ? LINEAR : NEAREST);
    });
  }
}
