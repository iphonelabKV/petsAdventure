import { h, sectionTitle, replace } from '../components/dom.js';
import { BUILD } from '../build.js';
import { CONTROL_GUIDE, rowKeysText } from '../../src/data/controls.js';
import { createGameSession } from '../components/gameSession.js';
import { createSaveTools } from '../components/saveTools.js';

/**
 * Página Jugar: el juego es el elemento principal.
 *
 *  - Phaser se descarga y crea recién acá (import dinámico en gameSession).
 *  - El teclado del juego escucha SÓLO su contenedor: con el foco afuera,
 *    las flechas y el espacio vuelven a mover la página normalmente.
 *  - Al perder el foco el juego se pausa; al recuperarlo, sigue.
 *  - Al salir de la página (pagehide) se destruye la instancia.
 */
export function render(main) {
  const status = h('p', { class: 'visually-hidden', role: 'status', 'aria-live': 'polite' });
  const host = h('div', {
    class: 'game-host', tabindex: 0, role: 'application',
    'aria-label': 'Juego Salchilandia. Hacé clic o presioná Enter para jugar; Shift+Tab sale del juego.',
  });
  const loaderFill = h('span', { class: 'loader__fill' });
  const overlayTitle = h('h2', null, 'Cargando el reino…');
  const overlayText = h('p', null, 'Preparando el arte de Villa Patitas.');
  const overlayButton = h('button', { type: 'button', class: 'btn btn--gold', hidden: true }, 'Continuar');
  const overlay = h('div', { class: 'game-overlay' },
    h('div', { class: 'game-overlay__box' }, overlayTitle, h('div', { class: 'loader', 'aria-hidden': 'true' }, loaderFill), overlayText, overlayButton));
  const frame = h('div', { class: 'game-frame' }, host, overlay);

  const fullscreenButton = h('button', { type: 'button', class: 'btn btn--ghost' }, '⛶ Pantalla completa');
  if (!frame.requestFullscreen) {
    fullscreenButton.disabled = true;
    fullscreenButton.title = 'Tu navegador no permite pantalla completa';
  }
  const soundButton = h('button', { type: 'button', class: 'btn btn--ghost', disabled: true, title: 'Disponible cuando cargue el juego' }, '🔊 Sonido');
  const showSound = (settings) => {
    soundButton.textContent = settings.muted ? '🔇 Sonido: apagado' : '🔊 Sonido: activado';
    soundButton.setAttribute('aria-pressed', String(settings.muted));
  };

  const session = createGameSession({
    host,
    onProgress: (p) => { loaderFill.style.width = `${Math.round(p * 100)}%`; },
    onReady: () => {
      const audio = session.audio;
      if (audio) {
        soundButton.disabled = false;
        soundButton.title = 'Silenciar o activar el sonido (volúmenes: tecla O dentro del juego)';
        showSound(audio.getSettings());
        audio.events.on('change', showSound);
      }
      overlay.hidden = true;
      status.textContent = 'Juego listo.';
      host.focus({ preventScroll: true });
    },
    onPause: () => {
      overlayTitle.textContent = 'Juego en pausa';
      overlayText.textContent = 'El juego se pausa cuando sale el foco. Hacé clic en el juego o en Continuar.';
      overlay.querySelector('.loader').hidden = true;
      overlayButton.hidden = false;
      overlay.hidden = false;
    },
    onResume: () => { overlay.hidden = true; },
    onError: (err) => {
      overlayTitle.textContent = 'No se pudo iniciar el juego';
      overlayText.textContent = `Probá recargar la página. (${err.message})`;
      overlay.hidden = false;
    },
  });

  overlayButton.addEventListener('click', () => session.resume());
  overlay.addEventListener('click', (e) => { if (e.target === overlay && !overlayButton.hidden) session.resume(); });

  fullscreenButton.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await frame.requestFullscreen({ navigationUI: 'hide' });
    } catch { /* el navegador lo rechazó: se queda como está */ }
  });
  const onFullscreen = () => {
    const on = document.fullscreenElement === frame;
    fullscreenButton.textContent = on ? '⛶ Salir de pantalla completa' : '⛶ Pantalla completa';
    session.refreshScale();
    if (on) session.resume();
  };
  document.addEventListener('fullscreenchange', onFullscreen);
  soundButton.addEventListener('click', () => {
    session.audio?.toggleMute();
    host.focus({ preventScroll: true });
  });

  const showLoading = () => {
    overlayTitle.textContent = 'Cargando el reino…';
    overlayText.textContent = 'Preparando el arte de Villa Patitas.';
    loaderFill.style.width = '0%';
    overlay.querySelector('.loader').hidden = false;
    overlayButton.hidden = true;
    overlay.hidden = false;
  };
  const saveTools = createSaveTools({
    beforeImport: () => session.stop(),
    afterImport: () => { showLoading(); session.start(); },
  });

  const controls = CONTROL_GUIDE.find((g) => g.id === 'game');
  main.append(
    h('div', { class: 'container section play-layout' },
      h('h1', { class: 'visually-hidden' }, 'Jugar Salchilandia'),
      status,
      h('div', { class: 'notice notice--mobile', role: 'note' },
        h('strong', null, '¿Desde el celular? '),
        'En el celular el juego muestra controles táctiles; en la computadora se juega con teclado. Para más espacio, ',
        h('a', { href: '/juego/' }, 'jugá a pantalla completa'), ' con el dispositivo en horizontal.'),
      frame,
      h('div', { class: 'play-toolbar' },
        h('div', { class: 'btn-row' }, fullscreenButton, soundButton,
        h('a', { class: 'btn btn--ghost', href: '/juego/', title: 'El juego solo, sin el portal (ideal en celulares)' }, '▶ Sólo el juego'),
        h('a', { class: 'btn btn--ghost', href: '/manual/' }, '📖 Manual')),
        h('p', { class: 'play-toolbar__info' }, `Versión ${BUILD.version} (${BUILD.commit})${BUILD.date ? ` · compilada el ${BUILD.date}` : ''}`)),
      h('section', { class: 'panel panel--wood', 'aria-labelledby': 'controls-title' },
        sectionTitle('Controles', { level: 2, id: 'controls-title' }),
        h('ul', { class: 'controls-mini' }, controls.rows.filter((r) => !r.reserved).map((r) => h('li', null,
          h('span', null, rowKeysText(r).split(' · ').map((k) => h('kbd', null, k))), ' ', r.action))),
        h('p', { class: 'muted small' },
          'El teclado sólo controla el juego cuando está enfocado (clic sobre el juego). ',
          h('kbd', null, 'Shift'), '+', h('kbd', null, 'Tab'), ' devuelve el foco a la página. ',
          h('a', { href: '/manual/#controles' }, 'Todos los controles'), '.')),
      saveTools.element));

  // Arranque y ciclo de vida de la página (también bfcache).
  session.start();
  window.addEventListener('pagehide', () => session.stop());
  window.addEventListener('pageshow', (e) => { if (e.persisted) { replace(status, 'Juego reiniciado.'); showLoading(); session.start(); } });
}
