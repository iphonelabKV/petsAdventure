/**
 * Compañero IA secundario — PREPARADO, NO IMPLEMENTADO.
 *
 * Diseño (docs/GDD.md §7): desde el Mundo 3 un segundo personaje acompaña a la
 * mascota activa controlado por la IA. No es jugable: sigue, ayuda en combate
 * de forma limitada y nunca resuelve por sí solo un obstáculo de habilidad.
 *
 * Esta constante es el único punto de configuración. Mientras `implemented`
 * sea false ningún sistema crea compañeros. Para implementarlo (Fase 4 /
 * Mundo 3):
 *  1. Crear `ai/companionBehaviors.js` con los comportamientos listados en
 *     `behaviors` (elegidos por nombre, como `ai/behaviors.js`).
 *  2. Crear `entities/Companion.js` (sprite + MovementComponent + PetAnimator,
 *     sin input) y `factories/CompanionFactory.js`.
 *  3. `TeamSystem` ya administra el roster: sumar `companionIds` (máx.
 *     `maxCompanions`) y emitir 'companionsChanged'.
 *  4. `LevelSession` crea los compañeros sólo si `isCompanionAiEnabled(worldId)`.
 */
export const COMPANION_AI = Object.freeze({
  implemented: false,
  unlockWorld: 'world3',
  maxCompanions: 1,
  /** Distancia de seguimiento en px y teletransporte si queda muy lejos. */
  follow: Object.freeze({ distance: 28, teleportAfter: 320 }),
  /** Comportamientos previstos (nombres; todavía sin código). */
  behaviors: Object.freeze(['follow', 'assistAttack', 'avoidHazards', 'waitAtLedge']),
  /** Reglas de diseño: el compañero no resuelve rutas ni recibe daño compartido. */
  rules: Object.freeze({ solvesAbilityObstacles: false, sharesHealth: false, collectsItems: false }),
});

const WORLD_ORDER = ['world1', 'world2', 'world3', 'world4', 'world5'];

/** ¿Hay compañero IA en este mundo? Siempre false hasta que se implemente. */
export function isCompanionAiEnabled(worldId, config = COMPANION_AI) {
  if (!config.implemented) return false;
  const at = WORLD_ORDER.indexOf(worldId);
  return at >= 0 && at >= WORLD_ORDER.indexOf(config.unlockWorld);
}
