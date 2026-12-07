/**
 * Ciclo de vida del juego dentro del portal (una sola instancia).
 *
 *  start()  importa el módulo del juego (chunk de Phaser) y lo crea en `host`.
 *  stop()   lo destruye y quita TODOS los listeners que agregó esta sesión.
 *  pause()/resume()  duermen o despiertan el bucle de Phaser según el foco.
 *
 * Teclado: Phaser escucha `host` (gameConfig keyboardTarget). Además acá se
 * evita que flechas, espacio y PageUp/PageDown desplacen la página mientras
 * el juego tiene el foco (los menús del juego no "capturan" esas teclas).
 */
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Spacebar', 'PageUp', 'PageDown', 'Home', 'End']);

export function createGameSession({ host, onProgress, onReady, onPause, onResume, onError }) {
  let game = null;
  let api = null;
  let starting = null;
  let ready = false; // no pausar durante la carga (el cargador necesita el bucle)
  const cleanups = [];

  const listen = (target, type, fn, opts) => {
    target.addEventListener(type, fn, opts);
    cleanups.push(() => target.removeEventListener(type, fn, opts));
  };

  /** El simulador de desarrollo (window.SIM) maneja el bucle a mano: no tocarlo. */
  const simActive = () => Boolean(import.meta.env.DEV && window.SIM?.active);
  /**
   * Pausa compartida del juego (src/platform/pause.js): el portal sólo agrega
   * o quita su motivo ('foco'); los controles táctiles y el ciclo de vida
   * agregan los suyos sin pisarse.
   */
  const pauseControl = () => (game ? api?.gamePauseOf?.(game) ?? null : null);

  function pause() {
    const control = pauseControl();
    if (!control || !ready || control.has('focus') || simActive()) return;
    control.add('focus');
    onPause?.();
  }

  function resume() {
    if (!game) return;
    if (document.activeElement !== host) host.focus({ preventScroll: true });
    const control = pauseControl();
    if (!control?.has('focus')) return;
    control.remove('focus');
    onResume?.();
  }

  async function start() {
    if (game || starting) return starting;
    starting = (async () => {
      try {
        api = await import('../../src/main.js');
        // Pantalla completa táctil: el marco del portal (juego + controles).
        game = api.createGame(host, { fullscreenTarget: host.parentElement ?? host });
        game.events.on(api.GAME_EVENTS.LOAD_PROGRESS, (p) => onProgress?.(p));
        game.events.once(api.GAME_EVENTS.READY, () => { ready = true; onReady?.(); });
        listen(host, 'keydown', (e) => {
          if (SCROLL_KEYS.has(e.key) && !e.altKey && !e.ctrlKey && !e.metaKey) e.preventDefault();
        });
        // El marco cambia de tamaño sin que la ventana lo haga (diseño, barra
        // de desplazamiento, pantalla completa): reajustar el canvas.
        if ('ResizeObserver' in window) {
          let frame = 0;
          const ro = new ResizeObserver(() => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => game?.scale.refresh());
          });
          ro.observe(host);
          cleanups.push(() => { cancelAnimationFrame(frame); ro.disconnect(); });
        }
        listen(host, 'pointerdown', () => resume());
        listen(host, 'focus', () => resume());
        listen(host, 'blur', () => {
          // Pantalla completa o cambio de pestaña también quitan el foco; si
          // el foco quedó dentro del juego (overlay), no pausar.
          requestAnimationFrame(() => { if (document.activeElement !== host) pause(); });
        });
      } catch (err) {
        console.error('[juego]', err);
        onError?.(err);
      } finally {
        starting = null;
      }
    })();
    return starting;
  }

  function stop() {
    cleanups.splice(0).forEach((fn) => fn());
    if (api) api.destroyGame();
    game = null;
    ready = false;
  }

  return {
    start,
    stop,
    pause,
    resume,
    refreshScale: () => game?.scale.refresh(),
    get game() { return game; },
    /** AudioManager del juego cuando ya cargó (o null). */
    get audio() { return ready && game ? api?.gameAudio?.(game) ?? null : null; },
  };
}
