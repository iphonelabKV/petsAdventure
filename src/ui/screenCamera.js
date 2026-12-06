import { DISPLAY, GAME_WIDTH, GAME_HEIGHT } from '../core/constants.js';

/**
 * Cámara de una escena de interfaz (menú, selección, HUD): muestra el espacio
 * lógico 640×360 completo sobre el canvas Full HD. Las coordenadas de los
 * objetos y del puntero siguen siendo las de siempre.
 */
export function setupScreenCamera(scene) {
  const cam = scene.cameras.main;
  cam.setZoom(DISPLAY.ZOOM);
  cam.centerOn(GAME_WIDTH / 2, GAME_HEIGHT / 2);
  return cam;
}
