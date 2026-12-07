import AudioManager from '../systems/AudioManager.js';
import { createPauseState } from './pauseState.js';

export { createPauseState };

/**
 * Pausa del juego por motivos ("foco", "menú", "oculto", "vertical"…).
 * El juego queda en pausa mientras haya al menos un motivo y vuelve sólo
 * cuando se quitan todos: así el portal, los controles táctiles y el ciclo
 * de vida de la app (minimizar, bloquear pantalla) no se pisan entre sí.
 *
 * `createPauseState` es la regla pura (con pruebas); `gamePause(game)` la
 * aplica a una instancia: duerme el bucle de Phaser y pausa el audio.
 */
/** Evento de `game.events` al cambiar la pausa: `(paused, reasons)`. */
export const PAUSE_EVENT = 'salchilandia:pause';

const controllers = new WeakMap();

/** El simulador de desarrollo maneja el bucle a mano: no tocarlo. */
const simDriven = () => Boolean(import.meta.env?.DEV && typeof window !== 'undefined' && window.SIM?.active);

export function gamePause(game) {
  if (controllers.has(game)) return controllers.get(game);
  const state = createPauseState();
  let ready = false;
  let sleeping = false;

  const apply = () => {
    // Durante la carga el bucle debe seguir (el cargador lo necesita).
    const shouldSleep = ready && state.paused;
    if (shouldSleep === sleeping) return;
    sleeping = shouldSleep;
    if (shouldSleep) {
      if (!simDriven()) game.loop.sleep();
      AudioManager.of(game).pauseAll();
      // Soltar teclas: evita movimientos "pegados" al volver.
      game.scene.getScenes(true).forEach((s) => s.input?.keyboard?.resetKeys());
    } else {
      if (!simDriven()) game.loop.wake();
      AudioManager.of(game).resumeAll();
    }
  };
  const emit = () => game.events.emit(PAUSE_EVENT, state.paused, state.reasons);

  const controller = {
    add(reason) { if (state.add(reason)) emit(); apply(); },
    remove(reason) { if (state.remove(reason)) emit(); apply(); },
    has: (reason) => state.has(reason),
    get paused() { return state.paused; },
    get reasons() { return state.reasons; },
    /** Lo llama main.js cuando terminó la carga. */
    markReady() { ready = true; apply(); },
  };
  controllers.set(game, controller);
  game.events.once('destroy', () => controllers.delete(game));
  return controller;
}

/**
 * Ciclo de vida de la página o de la app (Capacitor usa el mismo evento):
 * al ocultarse o minimizarse se pausa y al volver continúa.
 * Devuelve una función que quita los listeners.
 */
export function pauseWhenHidden(game) {
  const pause = gamePause(game);
  const onVisibility = () => (document.hidden ? pause.add('hidden') : pause.remove('hidden'));
  document.addEventListener('visibilitychange', onVisibility);
  onVisibility();
  return () => {
    document.removeEventListener('visibilitychange', onVisibility);
    pause.remove('hidden');
  };
}
