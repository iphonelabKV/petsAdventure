import Phaser from 'phaser';
import { SCENES } from '../core/constants.js';
import { registerAllAnimations } from '../core/AnimationRegistry.js';

/**
 * Carga diferida de arte y audio (uno por juego). Qué cargar lo deciden los
 * datos (data/art/assetGroups.js); acá sólo se carga, se termina de preparar
 * (filtros y animaciones) y se libera.
 *
 *  - Un único cargador (el de AssetLoaderScene, siempre activa) y una cola:
 *    una precarga en segundo plano y un pedido de nivel nunca piden el mismo
 *    archivo dos veces.
 *  - Lo que falla se recuerda y no se vuelve a pedir: ese elemento usa su
 *    placeholder (o silencio), como siempre.
 */
const streamers = new WeakMap();

export default class AssetStreamer {
  static of(game) {
    if (!streamers.has(game)) streamers.set(game, new AssetStreamer(game));
    return streamers.get(game);
  }

  constructor(game) {
    this.game = game;
    this.queue = Promise.resolve();
    this.failed = new Set();
    game.events.once(Phaser.Core.Events.DESTROY, () => streamers.delete(game));
  }

  /** Elementos de `set` ({ art, audio }) que todavía no están cargados. */
  missing({ art = [], audio = [] }) {
    const { textures, cache } = this.game;
    const noAudio = this.game.sound?.noAudio;
    return [
      ...art.filter((e) => !this.failed.has(e.key) && (e.type === 'json' ? !cache.json.exists(e.key) : !textures.exists(e.key))),
      ...(noAudio ? [] : audio.filter((f) => !this.failed.has(f.key) && !cache.audio.exists(f.key)).map((f) => ({ type: 'audio', ...f }))),
    ];
  }

  isReady(set) {
    return this.missing(set).length === 0;
  }

  /**
   * Carga lo que falte de `set`. `onProgress(0..1)` opcional.
   * Devuelve una promesa que se cumple cuando todo está listo para usarse.
   */
  load(set, onProgress) {
    this.queue = this.queue.then(() => this.#loadNow(set, onProgress)).catch((err) => console.warn('[Assets]', err));
    return this.queue;
  }

  /** Precarga en segundo plano (misma cola; no bloquea a nadie). */
  prefetch(set) {
    if (!this.isReady(set)) this.load(set);
  }

  /** Libera texturas que ya no se usan (p. ej. la ilustración de una escena). */
  release(keys) {
    keys.forEach((key) => { if (this.game.textures.exists(key)) this.game.textures.remove(key); });
  }

  #loadNow(set, onProgress) {
    const files = this.missing(set);
    if (!files.length) {
      onProgress?.(1);
      return Promise.resolve();
    }
    const scene = this.game.scene.getScene(SCENES.ASSET_LOADER);
    if (!scene?.sys.isActive()) return Promise.resolve(); // juego cerrándose
    const { load } = scene;
    return new Promise((resolve) => {
      const progress = (p) => onProgress?.(p);
      const failed = (file) => this.failed.add(file.key);
      load.on(Phaser.Loader.Events.PROGRESS, progress);
      load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, failed);
      load.once(Phaser.Loader.Events.COMPLETE, () => {
        load.off(Phaser.Loader.Events.PROGRESS, progress);
        load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, failed);
        const newTextures = files.filter((f) => f.type === 'atlas' || f.type === 'image').map((f) => f.key);
        applyTextureFilters(this.game.textures, newTextures);
        registerAllAnimations(scene);
        resolve();
      });
      files.forEach((f) => {
        if (f.type === 'atlas') load.atlas(f.key, f.image, f.json);
        else if (f.type === 'image') load.image(f.key, f.path);
        else if (f.type === 'json') load.json(f.key, f.path);
        else if (f.type === 'audio') load.audio(f.key, f.path);
      });
      load.start();
    });
  }
}

/**
 * Filtros: el arte del pack (`art-*` y `pet-*`) usa LINEAR (se ve 1:1 en Full
 * HD y suave al reducirse); lo generado por código (placeholders y efectos,
 * pixel art de 16 px agrandado ×3) usa NEAREST para no verse borroso.
 */
export function applyTextureFilters(textures, keys = textures.getTextureKeys()) {
  const { LINEAR, NEAREST } = Phaser.Textures.FilterMode;
  keys.forEach((key) => {
    if (!textures.exists(key)) return;
    const isArt = (key.startsWith('art-') || key.startsWith('pet-')) && !key.startsWith('pet-placeholder-');
    textures.get(key).setFilter(isArt ? LINEAR : NEAREST);
  });
}
