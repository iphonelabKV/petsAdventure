import WORLD1 from './world1.json';
import WORLD2 from './world2.json';
import WORLD3 from './world3.json';
import WORLD4 from './world4.json';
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
 * ({ intro, beforeBoss, after }). Una escena vista se puede repetir desde el mapa.
 */
const IMAGE_KEYS = Object.freeze({
  'cutscenes/01_gardens_to_mill.png': IMAGES.CUTSCENE_GARDENS_TO_MILL.key,
  'cutscenes/02_mill_entrance.png': IMAGES.CUTSCENE_MILL_ENTRANCE.key,
  'cutscenes/03_victory.png': IMAGES.CUTSCENE_VICTORY_W1.key,
  // Paquete 04: ilustraciones recompuestas con las 7 mascotas del juego (scripts/art/prepare-level4.mjs).
  'cutscenes/04_intro.png': IMAGES.CUTSCENE_FOREST_INTRO.key,
  'cutscenes/05_shrine.png': IMAGES.CUTSCENE_FOREST_SHRINE.key,
  'cutscenes/06_crystal.png': IMAGES.CUTSCENE_FOREST_CRYSTAL.key,
  // Paquete 05: fondo lunar + Liria + las 7 mascotas (scripts/art/prepare-level5.mjs).
  'cutscenes/07_path.png': IMAGES.CUTSCENE_LUNAR_PATH.key,
  'cutscenes/08_liria.png': IMAGES.CUTSCENE_LUNAR_LIRIA.key,
  'cutscenes/09_dawn.png': IMAGES.CUTSCENE_LUNAR_DAWN.key,
  // Paquete 06: fondos del árbol + Guardián + las 7 mascotas (scripts/art/prepare-level6.mjs).
  'cutscenes/10_roots.png': IMAGES.CUTSCENE_TREE_ROOTS.key,
  'cutscenes/11_guardian.png': IMAGES.CUTSCENE_TREE_GUARDIAN.key,
  'cutscenes/12_balance.png': IMAGES.CUTSCENE_TREE_BALANCE.key,
  // Paquete 07: fondo de la costa sin texto + Krakor + las 7 mascotas (scripts/art/prepare-level7.mjs).
  'cutscenes/13_coast.png': IMAGES.CUTSCENE_COAST_INTRO.key,
  'cutscenes/14_krakor.png': IMAGES.CUTSCENE_COAST_KRAKOR.key,
  'cutscenes/15_reef.png': IMAGES.CUTSCENE_COAST_REEF.key,
  // Paquete 08: fondo de la ciudad sumergida + las mascotas (scripts/art/prepare-level8.mjs).
  'cutscenes/16_city.png': IMAGES.CUTSCENE_REEF_CITY.key,
  'cutscenes/17_archive.png': IMAGES.CUTSCENE_REEF_ARCHIVE.key,
  'cutscenes/18_lighthouse.png': IMAGES.CUTSCENE_REEF_LIGHTHOUSE.key,
  // Paquete 09: fondo del faro, cabeza real de Leviathor, purificación del paquete y las mascotas (prepare-level9.mjs).
  'cutscenes/19_storm.png': IMAGES.CUTSCENE_LIGHTHOUSE_STORM.key,
  'cutscenes/20_observatory.png': IMAGES.CUTSCENE_LIGHTHOUSE_OBSERVATORY.key,
  'cutscenes/21_leviathor.png': IMAGES.CUTSCENE_LIGHTHOUSE_LEVIATHOR.key,
  'cutscenes/22_purification.png': IMAGES.CUTSCENE_LIGHTHOUSE_PURIFICATION.key,
  // Paquete 10: panorama de las montañas, santuario del caniche (sin los héroes genéricos) y las mascotas (prepare-level10.mjs).
  'cutscenes/23_valley.png': IMAGES.CUTSCENE_CRYSTAL_VALLEY.key,
  'cutscenes/24_poodle.png': IMAGES.CUTSCENE_CRYSTAL_POODLE.key,
  'cutscenes/25_seal.png': IMAGES.CUTSCENE_CRYSTAL_SEAL.key,
});

export const CUTSCENES = Object.freeze(Object.fromEntries(
  [...WORLD1, ...WORLD2, ...WORLD3, ...WORLD4].map((c) => [c.id, Object.freeze({ ...c, imageKey: IMAGE_KEYS[c.image] ?? null })]),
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
