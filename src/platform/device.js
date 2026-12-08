/**
 * ¿Es un TELÉFONO táctil? Decide si existen los controles táctiles.
 * Puro (recibe lo que lee del navegador) y con pruebas (tests/device.test.js).
 *
 * Reglas (paquete 08):
 *  - Hace falta pantalla táctil (`maxTouchPoints > 0`)…
 *  - …y que el navegador diga que es un móvil: `navigator.userAgentData.mobile`
 *    cuando existe; si no, la heurística de teléfono del user agent.
 *  - Nunca por ancho de ventana ni por orientación: una ventana chica o una PC
 *    con pantalla táctil NO son teléfonos. Las tablets quedan fuera.
 */
const PHONE_UA = /iPhone|iPod|Android.+Mobile|Mobile.+Android|Windows Phone|IEMobile|BlackBerry|BB10|Opera Mini|webOS.+Mobile|Mobile Safari(?!.*iPad)/i;
const TABLET_UA = /iPad|Tablet|Silk|Kindle|PlayBook/i;

export function isPhone({ uaData = null, userAgent = '', maxTouchPoints = 0 } = {}) {
  if (!(maxTouchPoints > 0)) return false;
  if (uaData && typeof uaData.mobile === 'boolean') return uaData.mobile;
  if (TABLET_UA.test(userAgent)) return false;
  return PHONE_UA.test(userAgent);
}

/** Lectura del navegador actual (false fuera del navegador). */
export function detectPhone(nav = typeof navigator === 'undefined' ? null : navigator) {
  if (!nav) return false;
  return isPhone({ uaData: nav.userAgentData ?? null, userAgent: nav.userAgent ?? '', maxTouchPoints: nav.maxTouchPoints ?? 0 });
}
