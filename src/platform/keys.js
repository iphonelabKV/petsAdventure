/**
 * Teclas virtuales: los controles táctiles (y el simulador de desarrollo)
 * "presionan" las mismas teclas que un teclado real, sobre el mismo elemento
 * que escucha el juego. Así toda la lógica (InputSystem, menús, HUD, mapa)
 * sigue siendo una sola: nada sabe si la tecla vino de un dedo o de un teclado.
 *
 * Sin Phaser: se puede probar con un EventTarget cualquiera.
 */
export const KEY_CODES = Object.freeze({
  ArrowRight: 39, ArrowLeft: 37, ArrowUp: 38, ArrowDown: 40, Space: 32, Enter: 13, Escape: 27, Tab: 9,
  KeyQ: 81, KeyJ: 74, KeyK: 75, KeyH: 72, KeyR: 82, KeyE: 69, KeyM: 77, KeyO: 79, KeyC: 67, KeyG: 71, KeyV: 86,
  Digit1: 49, Digit2: 50, Digit3: 51, Digit4: 52, Digit5: 53, Digit6: 54, Digit7: 55,
});

/** `key` del evento (lo que usaría un teclado real). */
const KEY_NAMES = Object.freeze({ Space: ' ', Enter: 'Enter', Escape: 'Escape', Tab: 'Tab' });
const keyName = (code) => KEY_NAMES[code] ?? (code.startsWith('Key') ? code.slice(3).toLowerCase()
  : code.startsWith('Digit') ? code.slice(5) : code);

/**
 * Despacha `keydown`/`keyup` con `keyCode` definido (Phaser lo usa; algunos
 * navegadores ignoran `keyCode` en el constructor de KeyboardEvent).
 */
export function sendKey(target, type, code) {
  const keyCode = KEY_CODES[code];
  if (!target || keyCode === undefined) return false;
  const event = new KeyboardEvent(type, { code, key: keyName(code), bubbles: true, cancelable: true });
  Object.defineProperty(event, 'keyCode', { get: () => keyCode });
  Object.defineProperty(event, 'which', { get: () => keyCode });
  target.dispatchEvent(event);
  return true;
}

/** Pulsación breve (abajo y arriba): acciones de un solo toque como M, O, R o Esc. */
export function tapKey(target, code, ms = 60) {
  sendKey(target, 'keydown', code);
  setTimeout(() => sendKey(target, 'keyup', code), ms);
}
