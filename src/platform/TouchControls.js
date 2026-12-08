import './touchControls.css';
import { sendKey, tapKey } from './keys.js';
import { stickDirections, STICK_KEYS } from './stick.js';
import { touchContext, actionButtons, PAUSE_ACTIONS, REGISTRY_SECONDARY } from './touchModel.js';
import { gamePause } from './pause.js';
import { toggleFullscreen, canFullscreen, isPortrait } from './display.js';

/**
 * Controles táctiles del juego (capa DOM sobre el canvas).
 *
 * No duplican lógica: cada botón "presiona" la tecla equivalente sobre el
 * elemento que escucha el teclado del juego (ver keys.js). InputSystem,
 * menús, HUD y mapa reciben lo mismo que con un teclado real.
 *
 *  - Sólo existen en teléfonos (main.js + device.js). Se ocultan al usar un
 *    teclado físico (eventos `isTrusted`) y vuelven al tocar la pantalla.
 *  - Ninguna tecla queda pegada: se sueltan todas al ocultarse, al perder el
 *    foco, al cambiar de pestaña, al pausar, con pointercancel y al destruirse.
 *  - Multitáctil: cada botón sigue su propio puntero (pointer capture).
 *  - En vertical piden girar el dispositivo y pausan el juego.
 *  - Pausa táctil con las acciones del teclado (misiones, sonido, reiniciar, mapa).
 */
export default class TouchControls {
  constructor(game, host, { fullscreenTarget = host } = {}) {
    this.game = game;
    this.host = host;
    this.fullscreenTarget = fullscreenTarget;
    this.pause = gamePause(game);
    this.keyTarget = () => game.input?.keyboard?.target ?? host;
    this.held = new Map(); // pointerId → code (botones) · 'stick' → códigos
    this.enabled = true; // sólo se crean en teléfonos
    this.context = 'none';
    this.cleanups = [];

    this.root = el('div', 'touch-ui');
    this.root.setAttribute('aria-hidden', 'true');
    this.#buildGameplay();
    this.#buildMenuPad();
    this.#buildTopBar();
    this.#buildPauseMenu();
    this.rotate = el('div', 'touch-rotate', el('p', null, 'Girá el dispositivo para jugar en horizontal'));
    this.root.append(this.rotate);
    host.append(this.root);

    // Detección del tipo de entrada.
    this.#listen(host, 'pointerdown', (e) => { if (e.pointerType === 'touch') this.#setEnabled(true); }, true);
    this.#listen(window, 'keydown', (e) => { if (e.isTrusted) this.#setEnabled(false); }, true);
    this.#listen(window, 'blur', () => this.#releaseAll());
    this.#listen(document, 'visibilitychange', () => { if (document.hidden) this.#releaseAll(); });
    this.timer = setInterval(() => this.#refresh(), 200);
    this.#refresh();
  }

  destroy() {
    clearInterval(this.timer);
    this.#releaseAll();
    this.cleanups.splice(0).forEach((fn) => fn());
    this.pause.remove('touch-menu');
    this.pause.remove('portrait');
    this.root.remove();
  }

  // ─── Construcción ─────────────────────────────────────────────────────

  #buildGameplay() {
    this.stick = el('div', 'touch-stick', el('span', 'touch-stick__knob'));
    this.knob = this.stick.firstChild;
    this.#bindStick();
    this.actions = el('div', 'touch-actions');
    this.actionEls = {};
    actionButtons({ secondary: true }).forEach((b) => {
      const btn = button(`touch-btn touch-btn--${b.id}`, b.glyph, b.label);
      this.#bindHold(btn, b.code);
      this.actionEls[b.id] = btn;
      this.actions.append(btn);
    });
    this.gameplay = el('div', 'touch-gameplay', this.stick, this.actions);
    this.root.append(this.gameplay);
  }

  #buildMenuPad() {
    const pad = el('div', 'touch-pad');
    [['ArrowUp', '▲', 'Arriba', 'up'], ['ArrowLeft', '◀', 'Izquierda', 'left'], ['ArrowRight', '▶', 'Derecha', 'right'], ['ArrowDown', '▼', 'Abajo', 'down']]
      .forEach(([code, glyph, label, pos]) => {
        const btn = button(`touch-btn touch-btn--small touch-pad__${pos}`, glyph, label);
        this.#bindHold(btn, code);
        pad.append(btn);
      });
    const ok = button('touch-btn touch-btn--ok', 'OK', 'Aceptar');
    const back = button('touch-btn touch-btn--small touch-btn--back', '✕', 'Volver');
    this.#bindHold(ok, 'Enter');
    this.#bindHold(back, 'Escape');
    this.menu = el('div', 'touch-menu', pad, el('div', 'touch-menu__right', back, ok));
    this.root.append(this.menu);
  }

  #buildTopBar() {
    const pauseBtn = button('touch-btn touch-btn--small touch-btn--pause', 'Ⅱ', 'Pausa');
    this.#onTap(pauseBtn, () => this.#openPause());
    this.topBar = el('div', 'touch-top', pauseBtn);
    if (canFullscreen(this.fullscreenTarget)) {
      const full = button('touch-btn touch-btn--small', '⛶', 'Pantalla completa');
      this.#onTap(full, () => toggleFullscreen(this.fullscreenTarget));
      this.topBar.append(full);
    }
    this.root.append(this.topBar);
  }

  #buildPauseMenu() {
    const list = el('div', 'touch-pause__list');
    PAUSE_ACTIONS.forEach((a) => {
      const btn = button('touch-pause__btn', a.label, a.label);
      btn.textContent = a.label;
      this.#onTap(btn, () => this.#closePause(a.code));
      list.append(btn);
    });
    if (canFullscreen(this.fullscreenTarget)) {
      const full = button('touch-pause__btn', 'Pantalla completa', 'Pantalla completa');
      full.textContent = 'Pantalla completa';
      this.#onTap(full, () => toggleFullscreen(this.fullscreenTarget));
      list.append(full);
    }
    this.pausePanel = el('div', 'touch-pause', el('div', 'touch-pause__box', el('h2', null, 'Pausa'), list));
    this.pausePanel.hidden = true;
    this.root.append(this.pausePanel);
  }

  // ─── Entrada ──────────────────────────────────────────────────────────

  #bindHold(btn, code) {
    this.#listen(btn, 'pointerdown', (e) => {
      e.preventDefault();
      capture(btn, e.pointerId);
      this.held.set(e.pointerId, code);
      btn.classList.add('is-pressed');
      sendKey(this.keyTarget(), 'keydown', code);
    });
    const release = (e) => {
      if (this.held.get(e.pointerId) !== code) return;
      this.held.delete(e.pointerId);
      btn.classList.remove('is-pressed');
      sendKey(this.keyTarget(), 'keyup', code);
    };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => this.#listen(btn, t, release));
  }

  #onTap(btn, fn) {
    this.#listen(btn, 'pointerdown', (e) => e.preventDefault());
    this.#listen(btn, 'click', (e) => { e.preventDefault(); fn(); });
  }

  #bindStick() {
    let pointer = null;
    let active = new Set();
    const set = (dirs) => {
      Object.entries(STICK_KEYS).forEach(([dir, code]) => {
        if (dirs[dir] && !active.has(code)) { active.add(code); sendKey(this.keyTarget(), 'keydown', code); }
        if (!dirs[dir] && active.has(code)) { active.delete(code); sendKey(this.keyTarget(), 'keyup', code); }
      });
    };
    const move = (e) => {
      const r = this.stick.getBoundingClientRect();
      const radius = r.width / 2;
      const dx = e.clientX - (r.left + radius);
      const dy = e.clientY - (r.top + radius);
      const k = Math.min(1, radius / Math.max(1, Math.hypot(dx, dy)));
      this.knob.style.transform = `translate(${dx * k * 0.55}px, ${dy * k * 0.55}px)`;
      set(stickDirections(dx, dy, radius));
    };
    this.#listen(this.stick, 'pointerdown', (e) => {
      e.preventDefault();
      if (pointer !== null) return;
      pointer = e.pointerId;
      capture(this.stick, pointer);
      this.stick.classList.add('is-pressed');
      move(e);
    });
    this.#listen(this.stick, 'pointermove', (e) => { if (e.pointerId === pointer) move(e); });
    const end = (e) => {
      if (e.pointerId !== pointer) return;
      pointer = null;
      this.stick.classList.remove('is-pressed');
      this.knob.style.transform = '';
      set({});
    };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => this.#listen(this.stick, t, end));
    this.releaseStick = () => { pointer = null; this.knob.style.transform = ''; set({}); active = new Set(); };
  }

  #releaseAll() {
    this.held.forEach((code) => sendKey(this.keyTarget(), 'keyup', code));
    this.held.clear();
    this.root.querySelectorAll('.is-pressed').forEach((b) => b.classList.remove('is-pressed'));
    this.releaseStick?.();
  }

  // ─── Pausa ────────────────────────────────────────────────────────────

  #openPause() {
    this.#releaseAll();
    this.pausePanel.hidden = false;
    this.pause.add('touch-menu');
  }

  #closePause(code) {
    this.pausePanel.hidden = true;
    this.pause.remove('touch-menu');
    // La acción la procesa el juego en su bucle: después de reanudar.
    if (code) setTimeout(() => tapKey(this.keyTarget(), code), 30);
  }

  // ─── Estado ───────────────────────────────────────────────────────────

  #setEnabled(on) {
    if (this.enabled === on) return;
    this.enabled = on;
    if (!on) this.#releaseAll();
    this.#refresh();
  }

  #refresh() {
    const active = this.game.scene?.getScenes?.(true)?.map((s) => s.scene.key) ?? [];
    const context = this.enabled ? touchContext(active) : 'none';
    if (context !== this.context) {
      this.#releaseAll();
      this.context = context;
      if (context !== 'gameplay' && !this.pausePanel.hidden) this.#closePause(null);
    }
    this.root.dataset.context = context;
    this.root.classList.toggle('is-on', context !== 'none');
    this.actionEls.secondary.hidden = !this.game.registry?.get(REGISTRY_SECONDARY);
    // Vertical en un dispositivo táctil: pedir girar y pausar.
    const portrait = this.enabled && context !== 'none' && isPortrait();
    this.rotate.hidden = !portrait;
    if (portrait) this.pause.add('portrait');
    else this.pause.remove('portrait');
  }

  #listen(target, type, fn, capture = false) {
    target.addEventListener(type, fn, capture);
    this.cleanups.push(() => target.removeEventListener(type, fn, capture));
  }
}

/** Seguir al dedo aunque salga del botón (si el navegador no puede, sigue igual). */
function capture(node, pointerId) {
  try { node.setPointerCapture?.(pointerId); } catch { /* puntero no activo (p. ej. eventos sintéticos) */ }
}

function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children.filter(Boolean));
  return node;
}

function button(className, glyph, label) {
  const b = el('button', className, glyph);
  b.type = 'button';
  b.tabIndex = -1; // no robar el foco del teclado del juego
  b.setAttribute('aria-label', label);
  b.title = label;
  return b;
}
