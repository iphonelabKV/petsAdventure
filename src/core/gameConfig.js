import Phaser from 'phaser';
import { DISPLAY, PHYSICS, DEBUG_PHYSICS } from './constants.js';

/**
 * Construye la configuración de Phaser. Las escenas se inyectan desde main.js
 * para que este módulo no dependa de ellas.
 */
export function createGameConfig(scenes) {
  return {
    type: Phaser.AUTO,
    parent: 'game',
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
