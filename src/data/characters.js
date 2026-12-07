/**
 * Definiciones de personajes (fuente de verdad: CLAUDE.md, sección 4).
 *
 * Cada personaje separa:
 *  - datos de juego  → stats, rol, `abilityId` (ver data/abilities.js)
 *  - representación  → `placeholder` (formas generadas por código; también
 *                      define el tamaño de la hitbox, que el arte NO cambia)
 *
 * El arte real (actualización gráfica 01) vive aparte, en data/art/petArt.js
 * y public/assets/art/pets/ (generado con `npm run art`). Si un atlas no carga,
 * se usa el placeholder. `sprite` queda en null: no se usa más.
 */

/** Estados de animación soportados por la arquitectura (CLAUDE.md §12). */
export const ANIMATION_STATES = Object.freeze([
  'idle', 'walk', 'run', 'jump', 'fall', 'climb', 'special', 'hurt', 'sleep', 'victory',
]);

/** Siluetas de placeholder disponibles (ver utils/placeholderTextures.js). */
export const SILHOUETTES = Object.freeze({
  DACHSHUND: 'dachshund',
  DOG: 'dog',
  CAT: 'cat',
});

/**
 * Stats base. Cada mascota sobreescribe sólo lo que la diferencia.
 * La vida NO es un stat individual: es compartida por el equipo
 * (TEAM.MAX_HEALTH en config/constants.js), así cambiar de mascota no la reinicia.
 */
const DEFAULT_STATS = Object.freeze({
  maxSpeed: 190,       // px/s
  acceleration: 1400,  // px/s²
  deceleration: 1800,  // px/s²
  airControl: 0.75,    // 0..1 — multiplicador de aceleración en el aire
  jumpVelocity: 420,   // px/s hacia arriba
});

export const CHARACTERS = Object.freeze({
  alma: {
    id: 'alma',
    // Actualización 03: Alma pasó a ser la fuerte (antes era la ágil).
    abilityId: 'charge',
    weaponId: 'hammer',
    name: 'Alma',
    species: 'perro',
    description: 'Salchicha marrón clara',
    role: 'Fuerza / rompe obstáculos',
    stats: { ...DEFAULT_STATS, maxSpeed: 165, acceleration: 1100, deceleration: 2200, jumpVelocity: 390 },
    placeholder: { silhouette: SILHOUETTES.DACHSHUND, main: 0xd9a066, secondary: 0xb07a45, detail: 0x3b2416 },
    sprite: null,
  },
  zulu: {
    id: 'zulu',
    abilityId: 'scent',
    weaponId: 'crossbow',
    name: 'Zulu',
    species: 'perro',
    description: 'Salchicha gris',
    role: 'Rastreadora',
    stats: { ...DEFAULT_STATS, maxSpeed: 195, jumpVelocity: 420 },
    placeholder: { silhouette: SILHOUETTES.DACHSHUND, main: 0x9a9ea6, secondary: 0x6b6f76, detail: 0x2a4f8a },
    sprite: null,
  },
  lilo: {
    id: 'lilo',
    // Actualización 03: Lilo pasó a ser la ágil (antes era la fuerte).
    abilityId: 'dash',
    weaponId: 'daggers',
    name: 'Lilo',
    species: 'perro',
    description: 'Salchicha marrón oscura',
    role: 'Exploradora ágil',
    stats: { ...DEFAULT_STATS, maxSpeed: 215, acceleration: 1650, jumpVelocity: 405 },
    placeholder: { silhouette: SILHOUETTES.DACHSHUND, main: 0x6b4226, secondary: 0x4a2c18, detail: 0x1a0f08 },
    sprite: null,
  },
  paloma: {
    id: 'paloma',
    abilityId: 'command',
    weaponId: 'shield',
    name: 'Paloma',
    species: 'perro',
    description: 'Border collie negra y blanca',
    role: 'Estratega / coordinadora',
    stats: { ...DEFAULT_STATS, maxSpeed: 190, airControl: 0.9, jumpVelocity: 425 },
    placeholder: { silhouette: SILHOUETTES.DOG, main: 0x1f1f24, secondary: 0xf2f2f0, detail: 0x8a5a3c },
    sprite: null,
  },
  jumperWireEstanito: {
    // Un único personaje: el gato gris. No dividir en dos.
    id: 'jumperWireEstanito',
    // El más poderoso del equipo: doble salto + espada ancestral (mayor daño).
    abilityId: 'doubleJump',
    weaponId: 'sword',
    name: 'Jumper Wire Estanito',
    species: 'gato',
    description: 'Gato gris',
    role: 'Campeón acróbata',
    stats: { ...DEFAULT_STATS, maxSpeed: 205, acceleration: 1700, airControl: 0.92, jumpVelocity: 480 },
    // Evolución eléctrica: el primer poder (rayo a distancia, K) se despierta al
    // completar el nivel 4 (data/weapons.js → SECONDARY_WEAPONS). La evolución completa sigue prevista.
    evolution: { id: 'jumperElectric', element: 'electric', unlockWorld: 'world2', implemented: false, firstPower: 'thunderBolt', firstPowerLevel: 'world2-level1' },
    placeholder: { silhouette: SILHOUETTES.CAT, main: 0x9aa0a8, secondary: 0x767c85, detail: 0x2a6b3a },
    sprite: null,
  },
  manchis: {
    id: 'manchis',
    abilityId: 'purr',
    weaponId: 'orbs',
    name: 'Manchis',
    species: 'gato',
    description: 'Felina de soporte / guardiana',
    role: 'Guardiana / soporte',
    stats: { ...DEFAULT_STATS, maxSpeed: 180, jumpVelocity: 430 },
    // Colores neutros a propósito: reemplazar cuando se carguen sus fotos reales.
    placeholder: { silhouette: SILHOUETTES.CAT, main: 0xeee6d8, secondary: 0x5a4a3e, detail: 0x3a6fa8 },
    sprite: null,
  },
  poli: {
    id: 'poli',
    abilityId: 'climb',
    weaponId: 'claws',
    name: 'Poli',
    species: 'gato',
    description: 'Gata de personalidad agria',
    role: 'Precisión y actitud',
    stats: { ...DEFAULT_STATS, maxSpeed: 200, acceleration: 1800, deceleration: 2400, jumpVelocity: 440 },
    // Colores neutros provisionales; `grumpy` dibuja cejas fruncidas.
    placeholder: { silhouette: SILHOUETTES.CAT, main: 0xc9b48a, secondary: 0x8f7a54, detail: 0x6a8a2a, grumpy: true },
    sprite: null,
  },
});

/** Orden del roster: define el orden en selección, HUD y teclas 1–7. */
export const CHARACTER_ORDER = Object.freeze(Object.keys(CHARACTERS));

/** Personaje por defecto si no hay selección previa. */
export const DEFAULT_CHARACTER_ID = 'alma';

/**
 * Rangos usados para mostrar stats como barras (0..1) en la UI.
 * Para `deceleration` y `airControl` se presenta un valor combinado de "control".
 */
const STAT_RANGES = {
  maxSpeed: [150, 230],
  jumpVelocity: [370, 490],
  control: [0.6, 1],
};

const normalize = (value, [min, max]) => Math.min(1, Math.max(0, (value - min) / (max - min)));

/** Stats legibles para la UI: { speed, jump, control } en 0..1. */
export function getStatRatings(character) {
  const { maxSpeed, jumpVelocity, acceleration, airControl } = character.stats;
  const control = (airControl + Math.min(1, acceleration / 1800)) / 2;
  return {
    speed: normalize(maxSpeed, STAT_RANGES.maxSpeed),
    jump: normalize(jumpVelocity, STAT_RANGES.jumpVelocity),
    control: normalize(control, STAT_RANGES.control),
  };
}

/** Altura máxima de salto teórica (px) con la gravedad dada: v² / 2g. */
export function maxJumpHeight(character, gravityY) {
  return (character.stats.jumpVelocity ** 2) / (2 * gravityY);
}

export function getCharacter(id) {
  const character = CHARACTERS[id];
  if (!character) throw new Error(`Personaje desconocido: "${id}"`);
  return character;
}

/** Clave de textura del placeholder de un personaje. */
export function placeholderTextureKey(characterId) {
  return `pet-placeholder-${characterId}`;
}
