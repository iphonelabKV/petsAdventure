/**
 * Compañero autónomo — versión 1, OPCIONAL (paquete 07, companion_config.json).
 *
 * Desde el Mundo 3 una segunda mascota puede acompañar a la activa, controlada
 * por la IA (ai/companionBrain.js + systems/CompanionSystem.js). Reglas:
 *  - Máximo 1. Nunca repite a la mascota activa. Al cambiar a la mascota del
 *    compañero, los roles se intercambian (cada una conserva su progreso).
 *  - Sigue por el suelo, salta obstáculos simples y, si queda atrás o cae,
 *    reaparece cerca de un punto seguro (con fundido, nunca en cada cuadro).
 *  - Sin colisión con la mascota del jugador; no junta objetos de misión, no
 *    activa mecanismos y no bloquea el paso.
 *  - Ataque básico automático: 40 % del daño del arma, enfriamiento ×1,6.
 *  - Su derrota nunca bloquea: se recupera solo (o en un checkpoint) y jamás
 *    consume los corazones del equipo.
 *  - Se apaga con un botón (tecla C en el nivel o "Compañero" en la pausa
 *    táctil; A en el mapa elige cuál). El juego funciona igual en solitario.
 * Sin navegación general ni multijugador.
 */
export const COMPANION_AI = Object.freeze({
  implemented: true,
  optional: true,
  unlockWorld: 'world3',
  maxCompanions: 1,
  defaultHero: 'jumperWireEstanito',
  suggestedCompanion: 'zulu',
  followDistanceTiles: 3,
  catchupDistanceTiles: 10,
  /** Más lejos que esto (o caído / trabado) → reaparece junto al jugador. */
  regroupDistanceTiles: 20,
  stuckMs: 2500,
  regroupCooldownMs: 2000,
  damageMultiplier: 0.4,
  attackCooldownMultiplier: 1.6,
  /** Alcance del ataque básico (tiles) y del interés por un enemigo cercano. */
  attackRangeTiles: 1.6,
  engageRangeTiles: 4,
  /** Vida propia del compañero (no es la del equipo) y recuperación. */
  hp: 3,
  recoverMs: 6000,
  hurtInvulnerableMs: 1000,
  states: Object.freeze(['follow', 'catchup', 'attack', 'recover']),
  rules: Object.freeze({
    canCollectMissionItems: false, canTriggerMechanisms: false, canBlockPlayer: false,
    solvesAbilityObstacles: false, sharesHealth: false,
  }),
});

const WORLD_ORDER = ['world1', 'world2', 'world3', 'world4', 'world5'];

/** ¿Puede haber compañero en este mundo? (desde el Mundo 3). */
export function isCompanionAiEnabled(worldId, config = COMPANION_AI) {
  if (!config.implemented) return false;
  const at = WORLD_ORDER.indexOf(worldId);
  return at >= 0 && at >= WORLD_ORDER.indexOf(config.unlockWorld);
}

/**
 * Compañero efectivo para un nivel: el elegido (o el sugerido si nunca se
 * eligió), nunca la mascota activa ni una fuera del equipo. `null` = solo.
 * @param chosen   save.settings.companionId (undefined = sin elegir, null = apagado)
 */
export function resolveCompanion({ chosen, activeId, rosterIds, worldId }, config = COMPANION_AI) {
  if (!isCompanionAiEnabled(worldId, config)) return null;
  const id = chosen === undefined ? config.suggestedCompanion : chosen;
  if (!id || !rosterIds.includes(id)) return null;
  if (id !== activeId) return id;
  // Elegido = activa: otra mascota del equipo (la sugerida o la primera libre).
  const alt = config.suggestedCompanion !== activeId ? config.suggestedCompanion : rosterIds.find((r) => r !== activeId);
  return rosterIds.includes(alt) ? alt : null;
}

/** Siguiente opción del selector: apagado → cada mascota del equipo (menos la activa) → apagado. */
export function nextCompanionChoice(current, { activeId, rosterIds }) {
  const options = [null, ...rosterIds.filter((id) => id !== activeId)];
  const at = options.indexOf(current ?? null);
  return options[(at + 1) % options.length];
}
