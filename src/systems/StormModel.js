/**
 * Ciclo de un golpe de tormenta (nivel 9), sin Phaser: calma → aviso → golpe.
 * Mismo modelo que las corrientes del mar (SeaModel.currentState).
 */
export { currentState } from './SeaModel.js';
export const STORM_DEFAULTS = Object.freeze({ periodMs: 5200, activeMs: 650, warningMs: 1100 });
