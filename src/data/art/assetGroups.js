/**
 * Qué arte y qué sonido necesita cada momento del juego (sin Phaser, con pruebas).
 *
 * Carga diferida por nivel:
 *  - Al iniciar se carga sólo el "arranque": arte base (mascotas, interfaz,
 *    Villa Patitas), los paquetes del Mundo 1 y los sonidos de menús, efectos
 *    y cinemáticas. Así el menú aparece sin descargar los mundos siguientes.
 *  - Un nivel pide su paquete y los anteriores (los niveles reutilizan arte
 *    de paquetes previos, nunca de los siguientes) y su música y ambiente.
 *  - Las ilustraciones de las escenas se cargan al abrir cada escena y se
 *    liberan al cerrarla (son las texturas más grandes).
 *
 * El paquete sale de la ruta (`assets/worldN/levelM/` → M), así un nivel
 * nuevo no necesita registrarse acá: basta con declarar su arte en
 * artAssets.js con la carpeta de su paquete y su audio en LEVEL_AUDIO.
 */
import { ATLASES, IMAGES, JSON_FILES, petAtlas } from './artAssets.js';
import { CHARACTER_ORDER } from '../characters.js';
import { audioFiles, LEVEL_AUDIO, SCENE_MUSIC, CUTSCENE_MUSIC } from '../audio/index.js';
import { LEVEL_SEQUENCE, WORLDS } from '../progression/worlds.js';
import { CUTSCENES } from '../cutscenes/index.js';

/** Último paquete incluido en el arranque: todo el Mundo 1 (niveles 1–3). */
export const BOOT_PACK = WORLDS[0].levels.length;

/** Número de paquete de una ruta: 0 = arte base; `world2/level5/` → 5. */
export function packOf(path) {
  const m = /assets\/world\d+\/level(\d+)\//.exec(path);
  return m ? Number(m[1]) : 0;
}

/** Posición global de un nivel (world1-level1 → 1 … world2-level3 → 6). */
export function levelNumber(levelId) {
  const i = LEVEL_SEQUENCE.findIndex((l) => l.id === levelId);
  return i < 0 ? null : i + 1;
}

/** Claves de las ilustraciones de escenas (se cargan y liberan por escena). */
export const CUTSCENE_IMAGE_KEYS = Object.freeze(new Set(Object.values(CUTSCENES).map((c) => c.imageKey).filter(Boolean)));

/**
 * Todo el arte declarado, con su paquete. `boot: true` en un atlas lo adelanta
 * al arranque (arte de habilidades que se usan en cualquier nivel).
 */
export function artEntries() {
  return [
    ...CHARACTER_ORDER.map((id) => ({ type: 'atlas', ...petAtlas(id), pack: 0 })),
    ...Object.values(ATLASES).map((a) => ({ type: 'atlas', ...a, pack: a.boot ? 0 : packOf(a.image) })),
    ...Object.values(IMAGES).map((i) => ({ type: 'image', ...i, pack: packOf(i.path) })),
    ...Object.values(JSON_FILES).map((j) => ({ type: 'json', ...j, pack: packOf(j.path) })),
  ];
}

const isCutsceneArt = (entry) => CUTSCENE_IMAGE_KEYS.has(entry.key);
const artUpTo = (pack) => artEntries().filter((e) => e.pack <= pack && !isCutsceneArt(e));

/** Sonidos por categoría e id → entrada del catálogo. */
function audioById(category, ids) {
  const wanted = new Set(ids.filter(Boolean));
  return audioFiles().filter((f) => f.category === category && wanted.has(f.id));
}

/** Música y ambiente de un nivel (LEVEL_AUDIO). */
export function levelAudio(levelId) {
  const a = LEVEL_AUDIO[levelId];
  if (!a) return [];
  return [...audioById('music', [a.music, a.boss]), ...audioById('ambience', [a.ambience])];
}

/** Arranque: arte base y del Mundo 1; efectos, interfaz, menús, escenas y audio del Mundo 1. */
export function bootAssets() {
  const world1 = WORLDS[0].levels.flatMap((l) => levelAudio(l.id));
  const audio = [
    ...audioFiles().filter((f) => f.category === 'effects' || f.category === 'ui'),
    ...audioById('music', [...Object.values(SCENE_MUSIC), ...Object.values(CUTSCENE_MUSIC)]),
    ...world1,
  ];
  return { art: artUpTo(BOOT_PACK), audio: dedupe(audio) };
}

/** Lo que necesita un nivel para empezar (su paquete y los anteriores, su audio). */
export function levelAssets(levelId) {
  const n = levelNumber(levelId) ?? BOOT_PACK;
  return { art: artUpTo(Math.max(n, BOOT_PACK)), audio: levelAudio(levelId) };
}

/** Todo lo construido (galería de arte de desarrollo). */
export function allBuiltAssets() {
  const built = LEVEL_SEQUENCE.filter((l) => l.levelDataId);
  return { art: artUpTo(levelNumber(built.at(-1)?.id) ?? BOOT_PACK), audio: dedupe(built.flatMap((l) => levelAudio(l.id))) };
}

/** Ilustración de una escena (o null). */
export function cutsceneArt(cutsceneId) {
  const key = CUTSCENES[cutsceneId]?.imageKey;
  const image = key && Object.values(IMAGES).find((i) => i.key === key);
  return image ? { type: 'image', ...image, pack: packOf(image.path) } : null;
}

/** Siguiente nivel de la secuencia (precarga), si está construido. */
export function nextBuiltLevel(levelId) {
  const i = LEVEL_SEQUENCE.findIndex((l) => l.id === levelId);
  const next = i >= 0 ? LEVEL_SEQUENCE[i + 1] : null;
  return next?.levelDataId ? next.id : null;
}

function dedupe(list) {
  const seen = new Set();
  return list.filter((f) => !seen.has(f.key) && seen.add(f.key));
}
