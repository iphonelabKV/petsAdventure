/**
 * Pantalla completa y orientación (navegador, tablet o WebView de Android).
 * Todo es opcional: si el dispositivo no lo permite, no pasa nada.
 */
export const canFullscreen = (el) => Boolean(el?.requestFullscreen);

export async function toggleFullscreen(el) {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return false;
    }
    await el.requestFullscreen({ navigationUI: 'hide' });
    // En celulares, la pantalla completa permite fijar la orientación horizontal.
    await screen.orientation?.lock?.('landscape').catch(() => {});
    return true;
  } catch {
    return Boolean(document.fullscreenElement);
  }
}

/** ¿Pantalla en vertical? (los controles táctiles piden girarla). */
export const isPortrait = () => window.matchMedia?.('(orientation: portrait)').matches ?? false;

/** ¿El dispositivo tiene pantalla táctil como entrada principal? */
export const prefersTouch = () => Boolean(window.matchMedia?.('(any-pointer: coarse)').matches && navigator.maxTouchPoints > 0);
