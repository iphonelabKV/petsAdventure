import Phaser from 'phaser';
import { SCENES, GAME_WIDTH, GAME_HEIGHT } from '../core/constants.js';
import { registerAllAnimations } from '../core/AnimationRegistry.js';
import { bootAssets } from '../data/art/assetGroups.js';
import AssetStreamer, { applyTextureFilters } from '../systems/AssetStreamer.js';
import { generatePlaceholderTextures } from '../utils/placeholderTextures.js';
import { setupScreenCamera } from '../ui/screenCamera.js';
import AudioManager from '../systems/AudioManager.js';

/**
 * Carga inicial con barra de progreso: SÓLO el arranque (data/art/assetGroups.js:
 * arte base, Mundo 1, sonidos de menús, efectos y escenas). Los mundos
 * siguientes y las ilustraciones se cargan al necesitarlos (AssetStreamer).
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

    const { art, audio } = bootAssets();
    art.forEach((e) => {
      if (e.type === 'atlas') this.load.atlas(e.key, e.image, e.json);
      else if (e.type === 'image') this.load.image(e.key, e.path);
      else this.load.json(e.key, e.path);
    });
    // Audio (data/audio): si un archivo falla, ese sonido simplemente no suena.
    if (!this.sound.noAudio) audio.forEach(({ key, path }) => this.load.audio(key, path));
  }

  create() {
    generatePlaceholderTextures(this);
    applyTextureFilters(this.textures);
    registerAllAnimations(this);
    if (this.failed.length) {
      // No es fatal: cada elemento vuelve a su placeholder.
      console.warn('[Preload] Recursos no cargados (placeholder o silencio):', this.failed);
      // La carga diferida no los vuelve a pedir.
      this.failed.forEach((key) => AssetStreamer.of(this.game).failed.add(key));
    }
    AudioManager.of(this.game); // uno por juego, compartido por todas las escenas
    this.game.events.emit('salchilandia:ready');
    // Cargador de fondo (carga diferida y precargas) y menú.
    this.scene.launch(SCENES.ASSET_LOADER);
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
}
