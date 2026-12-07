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
 *  - Ataque básico automático: 60 % del daño del arma, enfriamiento ×1,3.
 *  - Su derrota nunca bloquea: queda fuera de combate hasta el próximo
 *    checkpoint (o 30 s), y jamás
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
  /**
   * Paquete 07: 0,4 y ×1,6. Subido tras probarlo (el compañero casi no hacía
   * daño); sigue muy por debajo de Jumper.
   */
  damageMultiplier: 0.6,
  attackCooldownMultiplier: 1.3,
  /**
   * Distancias de combate en tiles, de BORDE a BORDE entre los cuerpos (el
   * contacto con un enemigo lastima): alcance del golpe, interés por un
   * enemigo, hueco mínimo y distancia para esperar escudo o enfriamiento.
   */
  attackRangeTiles: 1.1,
  engageRangeTiles: 4,
  minGapTiles: 0.45,
  keepAwayTiles: 0.9,
  /** Ante un ataque avisado a menos de esto, retrocede (las embestidas llegan a ~4 tiles)… */
  evadeRangeTiles: 4,
  /** …y si está a menos de esto, salta hacia atrás. */
  dodgeJumpTiles: 1.5,
  /** Vida propia del compañero (no es la del equipo) y recuperación. */
  hp: 3,
  /** Fuera de combate: vuelve en el próximo checkpoint o tras este tiempo. */
  recoverMs: 30000,
  hurtInvulnerableMs: 1500,
  /** Empujón al recibir daño (px/s). */
  hurtKnockback: 160,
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
