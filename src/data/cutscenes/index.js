import WORLD1 from './world1.json';
import { IMAGES } from '../art/artAssets.js';

/**
 * Escenas narrativas entre capítulos (Data-Driven). Cada archivo JSON es una
 * lista de escenas con el formato del storyboard del paquete 03:
 *
 *   { id, title, world, image, camera?, pages: [{ speaker, text }] }
 *
 *  - image   ruta de la ilustración en el paquete; IMAGE_KEYS la traduce a la
 *            textura cargada (data/art/artAssets.js). Sin textura: fondo liso.
 *  - camera  movimiento suave opcional de la ilustración: { from, to } con
 *            zoom (1 = cubre la pantalla) y foco x/y en 0..1.
 *  - pages   diálogo; el texto NO va dentro de la imagen.
 *
 * Cuándo se muestran: data/progression/worlds.js → cutscenes de cada nivel
 * ({ after, beforeBoss }). Una escena vista se puede repetir desde el mapa.
 */
const IMAGE_KEYS = Object.freeze({
  'cutscenes/01_gardens_to_mill.png': IMAGES.CUTSCENE_GARDENS_TO_MILL.key,
  'cutscenes/02_mill_entrance.png': IMAGES.CUTSCENE_MILL_ENTRANCE.key,
  'cutscenes/03_victory.png': IMAGES.CUTSCENE_VICTORY_W1.key,
});

export const CUTSCENES = Object.freeze(Object.fromEntries(
  [...WORLD1].map((c) => [c.id, Object.freeze({ ...c, imageKey: IMAGE_KEYS[c.image] ?? null })]),
));

export function getCutscene(id) {
  const scene = CUTSCENES[id];
  if (!scene) throw new Error(`Escena narrativa desconocida: "${id}"`);
  return scene;
}

/** Escenas de un mundo, en orden de historia. */
export function cutscenesOfWorld(worldId) {
  return Object.values(CUTSCENES).filter((c) => c.world === worldId);
}
