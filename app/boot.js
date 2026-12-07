import './app.css';
import { createGame, GAME_EVENTS } from '../src/main.js';
import { tapKey } from '../src/platform/keys.js';

/**
 * Punto de entrada EXCLUSIVO del juego, sin el portal.
 *  - Web: /juego/ (lo arma la compilación del portal; comparte /assets/ y Phaser).
 *  - App: `npm run build:app` → dist-app/ (rutas relativas, todo local: base de
 *    la futura app Android con Capacitor, ver docs/ANDROID.md).
 *
 * El juego es el mismo código (src/main.js): controles táctiles, pausa al
 * ocultarse/minimizarse, partidas y preferencias en localStorage.
 */
const host = document.getElementById('game');
const loader = document.getElementById('loader');
const fill = loader.querySelector('.app-loader__fill');

const game = createGame(host, { fullscreenTarget: document.documentElement });
game.events.on(GAME_EVENTS.LOAD_PROGRESS, (p) => { fill.style.width = `${Math.round(p * 100)}%`; });
game.events.once(GAME_EVENTS.READY, () => {
  loader.hidden = true;
  host.focus({ preventScroll: true });
});

// El teclado del juego escucha este contenedor: mantenerlo enfocado.
host.addEventListener('pointerdown', () => host.focus({ preventScroll: true }));
window.addEventListener('focus', () => host.focus({ preventScroll: true }));
// Sin menú contextual ni gestos del navegador sobre el juego.
host.addEventListener('contextmenu', (e) => e.preventDefault());

// Partidas: pedir almacenamiento persistente para que el sistema no borre la
// partida al liberar espacio (navegador o WebView). Si no se concede, sigue
// funcionando igual con localStorage.
navigator.storage?.persist?.().catch(() => {});

// Android (Capacitor): el botón "atrás" equivale a Esc (volver / mapa).
// Sólo si la app nativa expone el plugin App; en la web no hace nada.
window.Capacitor?.Plugins?.App?.addListener?.('backButton', () => tapKey(host, 'Escape'));
