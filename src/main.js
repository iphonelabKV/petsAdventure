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
import AudioManager from './systems/AudioManager.js';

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
const SCENES = [BootScene, PreloadScene, MenuScene, CharacterSelectScene, WorldMapScene, GameScene, HUDScene, VictoryScene, ArtGalleryScene, CutsceneScene, AudioSettingsScene];

/** Eventos de `game.events` que el portal escucha (carga del PreloadScene). */
export const GAME_EVENTS = Object.freeze({ LOAD_PROGRESS: 'salchilandia:load-progress', READY: 'salchilandia:ready' });

let current = null;

/**
 * @param {HTMLElement} parent  contenedor (recibe también el teclado)
 * @returns {Phaser.Game}
 */
export function createGame(parent, { assetBaseURL = import.meta.env.BASE_URL } = {}) {
  if (current) destroyGame();
  const game = new Phaser.Game(createGameConfig(SCENES, { parent, keyboardTarget: parent, assetBaseURL }));
  current = game;
  // Útil para depurar desde la consola del navegador en desarrollo.
  if (import.meta.env.DEV) {
    window.__SALCHILANDIA__ = game;
    import('./dev/simulator.js').then(({ installSimulator }) => {
      if (current === game) installSimulator(game);
    });
  }
  return game;
}

export function destroyGame() {
  if (!current) return;
  const game = current;
  current = null;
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
