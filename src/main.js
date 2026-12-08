import Phaser from 'phaser';
import { createGameConfig } from './core/gameConfig.js';
import BootScene from './scenes/BootScene.js';
import PreloadScene from './scenes/PreloadScene.js';
import MenuScene from './scenes/MenuScene.js';
import CharacterSelectScene from './scenes/CharacterSelectScene.js';
import GameScene from './scenes/GameScene.js';
import HUDScene from './scenes/HUDScene.js';
import WorldMapScene from './scenes/WorldMapScene.js';
import VictoryScene from './scenes/VictoryScene.js';
import ArtGalleryScene from './scenes/ArtGalleryScene.js';
import CutsceneScene from './scenes/CutsceneScene.js';
import AudioSettingsScene from './scenes/AudioSettingsScene.js';
import LoadingScene from './scenes/LoadingScene.js';
import AssetLoaderScene from './scenes/AssetLoaderScene.js';
import AudioManager from './systems/AudioManager.js';
import TouchControls from './platform/TouchControls.js';
import { detectPhone } from './platform/device.js';
import { gamePause, pauseWhenHidden } from './platform/pause.js';

/**
 * Punto de entrada del JUEGO. No crea nada al importarse: el portal (página
 * Jugar, portal/pages/play.js) llama a `createGame()` y a `destroyGame()`.
 *
 * Garantías:
 *  - Una sola instancia: `createGame` destruye la anterior si existiera.
 *  - `destroyGame` destruye Phaser (canvas, texturas, escenas, listeners del
 *    teclado y del Scale Manager) y el simulador de desarrollo.
 */

// El orden importa: la primera escena es la que arranca.
const SCENES = [BootScene, PreloadScene, MenuScene, CharacterSelectScene, WorldMapScene, GameScene, HUDScene, VictoryScene, ArtGalleryScene, CutsceneScene, AudioSettingsScene, LoadingScene, AssetLoaderScene];

/** Eventos de `game.events` que el portal escucha (carga del PreloadScene). */
export const GAME_EVENTS = Object.freeze({ LOAD_PROGRESS: 'salchilandia:load-progress', READY: 'salchilandia:ready' });

let current = null;
const platformCleanups = new WeakMap();

/**
 * @param {HTMLElement} parent  contenedor (recibe también el teclado)
 * @param {object} [options]
 * @param {boolean} [options.touch=true]  controles táctiles: SÓLO en teléfonos táctiles (platform/device.js)
 * @param {HTMLElement} [options.fullscreenTarget]  elemento que pasa a pantalla completa
 * @param {boolean} [options.pauseOnHide=true]  pausar al ocultar la página o minimizar la app
 * @returns {Phaser.Game}
 */
export function createGame(parent, { assetBaseURL = import.meta.env.BASE_URL, touch = true, fullscreenTarget = parent, pauseOnHide = true } = {}) {
  if (current) destroyGame();
  const game = new Phaser.Game(createGameConfig(SCENES, { parent, keyboardTarget: parent, assetBaseURL }));
  current = game;
  // Plataforma: pausa compartida (portal, táctil, ciclo de vida) y controles táctiles.
  const pause = gamePause(game);
  game.events.once(GAME_EVENTS.READY, () => pause.markReady());
  const cleanups = [];
  if (pauseOnHide) cleanups.push(pauseWhenHidden(game));
  if (touch && typeof window !== 'undefined') cleanups.push(phoneTouchControls(game, parent, fullscreenTarget));
  platformCleanups.set(game, cleanups);
  // Útil para depurar desde la consola del navegador en desarrollo.
  if (import.meta.env.DEV) {
    window.__SALCHILANDIA__ = game;
    import('./dev/simulator.js').then(({ installSimulator }) => {
      if (current === game) installSimulator(game);
    });
  }
  return game;
}

/**
 * Controles táctiles sólo en teléfonos. En computadoras (aunque tengan
 * pantalla táctil o la ventana sea chica) no se crean: ni botones ni
 * listeners. Se recalcula al girar o redimensionar (p. ej. emulación de
 * dispositivo), creando o destruyendo los controles.
 */
function phoneTouchControls(game, parent, fullscreenTarget) {
  let controls = null;
  const sync = () => {
    const phone = detectPhone();
    if (phone && !controls) {
      if (getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
      controls = new TouchControls(game, parent, { fullscreenTarget });
    } else if (!phone && controls) {
      controls.destroy();
      controls = null;
    }
  };
  sync();
  window.addEventListener('resize', sync);
  window.addEventListener('orientationchange', sync);
  return () => {
    window.removeEventListener('resize', sync);
    window.removeEventListener('orientationchange', sync);
    controls?.destroy();
    controls = null;
  };
}

export function destroyGame() {
  if (!current) return;
  const game = current;
  current = null;
  (platformCleanups.get(game) ?? []).splice(0).forEach((fn) => fn());
  if (import.meta.env.DEV) {
    if (window.__SALCHILANDIA__ === game) delete window.__SALCHILANDIA__;
    if (window.SIM?.game === game) delete window.SIM;
  }
  game.destroy(true);
}

/** Instancia activa (o null). */
export const currentGame = () => current;

/** Audio del juego (volúmenes, silencio, pausa) para el portal; null sin juego. */
export const gameAudio = (game = current) => (game ? AudioManager.of(game) : null);

/** Pausa del juego por motivos (platform/pause.js): `.add('foco')` / `.remove('foco')`. */
export const gamePauseOf = (game = current) => (game ? gamePause(game) : null);
