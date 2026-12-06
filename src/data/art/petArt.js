/**
 * Animaciones de las mascotas a partir de las poses reales de cada hoja.
 *
 * Cuadros por mascota (atlas `pet-<id>`, todos del mismo tamaño y anclados
 * en las patas; ver public/assets/art/art-manifest.json):
 *   idle_0 idle_1 idle_2 idle_blink · walk_0..3 · jump_prep jump_up jump_fall land
 *   ability_a ability_b hurt victory
 *
 * No se inventan cuadros: donde la hoja tiene una sola pose (salto, caída),
 * la animación es de un cuadro. Las poses de habilidad son distintas por
 * mascota (Alma corre con estela, Zulu olfatea, Manchis brilla, etc.).
 */
import { CHARACTER_ORDER } from '../characters.js';

/** Origen del cuadro: centro inferior; y exacto según el cuadro generado (patas). */
export const PET_FRAME_ORIGIN = Object.freeze({
  alma: 0.978, zulu: 0.9775, lilo: 0.9775, paloma: 0.9794,
  jumperWireEstanito: 0.9783, manchis: 0.9775, poli: 0.9787,
});

/**
 * Qué pose de la fila 4 representa la habilidad de cada mascota.
 *  ability_a: estela/impulso (perros), aura sanadora (Manchis), zarpazo (Poli)
 *  ability_b: olfateo/aviso (perros), giro acrobático (Jumper), huella (Manchis), zarpazo alto (Poli)
 */
const ABILITY_POSE = Object.freeze({
  alma: 'ability_a',            // Impulso → carrera con estela
  zulu: 'ability_b',            // Rastreo → olfatea
  lilo: 'ability_a',            // Embestida → carrera con estela
  paloma: 'ability_b',          // Llamado → aviso
  jumperWireEstanito: 'ability_b', // Doble salto → giro en el aire
  manchis: 'ability_a',         // Ronroneo → aura sanadora
  poli: 'ability_b',            // Trepar → zarpazo hacia arriba
});

/** fps calibrados con las velocidades actuales (≈190 px/s → 10 fps de paso). */
function animationsFor(id) {
  const ability = ABILITY_POSE[id];
  return {
    idle: { frames: ['idle_0', 'idle_1', 'idle_2', 'idle_1', 'idle_0', 'idle_blink'], frameRate: 5, repeat: -1 },
    walk: { frames: ['walk_0', 'walk_1', 'walk_2', 'walk_3'], frameRate: 10, repeat: -1 },
    jump: { frames: ['jump_up'], frameRate: 1, repeat: 0 },
    fall: { frames: ['jump_fall'], frameRate: 1, repeat: 0 },
    land: { frames: ['land'], frameRate: 1, repeat: 0 },
    special: { frames: [ability], frameRate: 1, repeat: 0 },
    ability: { frames: [ability], frameRate: 1, repeat: 0 },
    climb: { frames: ['ability_a', 'ability_b'], frameRate: 6, repeat: -1 },
    hurt: { frames: ['hurt'], frameRate: 1, repeat: 0 },
    victory: { frames: ['victory', 'idle_blink'], frameRate: 3, repeat: -1 },
  };
}

/** Datos de arte de una mascota (lo que antes era `sprite` en characters.js). */
export function getPetArt(id) {
  return {
    key: `pet-${id}`,
    origin: { x: 0.5, y: PET_FRAME_ORIGIN[id] },
    portrait: { atlas: 'art-pets-hi', frame: `${id}_portrait` },
    hiFrame: (pose = 'idle_0') => `${id}_hi_${pose}`,
    animations: animationsFor(id),
  };
}

export const PET_ART = Object.freeze(Object.fromEntries(CHARACTER_ORDER.map((id) => [id, getPetArt(id)])));

/** Clave de animación: `<atlas>-<estado>` (p. ej. `pet-alma-walk`). */
export const petAnimKey = (id, state) => `pet-${id}-${state}`;
