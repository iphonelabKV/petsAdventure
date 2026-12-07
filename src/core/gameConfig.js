import Phaser from 'phaser';
import { DISPLAY, PHYSICS, DEBUG_PHYSICS } from './constants.js';

/**
 * Construye la configuración de Phaser. Las escenas se inyectan desde main.js
 * para que este módulo no dependa de ellas.
 *
 * @param {object} [options]
 * @param {HTMLElement|string} [options.parent='game']  contenedor del canvas
 * @param {EventTarget} [options.keyboardTarget]  elemento que recibe el
 *        teclado (el contenedor del portal). Así las teclas del juego sólo
 *        actúan con el juego enfocado y no interfieren con la página.
 * @param {string} [options.assetBaseURL]  base de las rutas `assets/...`
 *        (absoluta: el juego vive en /jugar/).
 */
export function createGameConfig(scenes, { parent = 'game', keyboardTarget, assetBaseURL = '' } = {}) {
  return {
    type: Phaser.AUTO,
    parent,
    loader: { baseURL: assetBaseURL },
    input: keyboardTarget ? { keyboard: { target: keyboardTarget } } : {},
    // Canvas Full HD; las escenas trabajan en 640×360 con zoom de cámara 3
    // (ver ui/screenCamera.js). La física no cambia de unidades.
    width: DISPLAY.WIDTH,
    height: DISPLAY.HEIGHT,
    backgroundColor: '#0e1022',
    // El arte nuevo es pintado en alta resolución y se dibuja 1:1 en Full HD:
    // filtrado lineal + antialias. Las texturas pixel art generadas por código
    // (placeholders, efectos) se marcan NEAREST en PreloadScene.
    pixelArt: false,
    antialias: true,
    roundPixels: true,
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: PHYSICS.GRAVITY_Y },
        debug: DEBUG_PHYSICS,
      },
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: scenes,
  };
}
