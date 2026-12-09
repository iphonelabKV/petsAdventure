/**
 * Qué controles táctiles mostrar según las escenas activas (regla pura).
 *  - 'gameplay': en el nivel (palanca, salto, ataque, habilidad, usar, cambiar, pausa).
 *  - 'menu': escenas con navegación de teclado (flechas, aceptar, volver).
 *  - 'none': cargando.
 */
export function touchContext(activeScenes) {
  const has = (k) => activeScenes.includes(k);
  if (!activeScenes.length || has('BootScene') || has('PreloadScene')) return 'none';
  if (has('GameScene') && !has('CutsceneScene') && !has('AudioSettingsScene')) return 'gameplay';
  return 'menu';
}

/**
 * Botones de acción del nivel: tecla, rótulo y si se muestra.
 * `secondary` (K: rayo, gancho, esquiva o aura según la mascota) sólo cuando la mascota activa lo tiene desbloqueado.
 */
export function actionButtons({ secondary = false } = {}) {
  return [
    { id: 'jump', code: 'Space', label: 'Saltar', glyph: '⤒', visible: true },
    { id: 'attack', code: 'KeyJ', label: 'Atacar', glyph: '⚔', visible: true },
    { id: 'ability', code: 'KeyQ', label: 'Habilidad', glyph: '✦', visible: true },
    { id: 'interact', code: 'KeyE', label: 'Usar', glyph: '✋', visible: true },
    { id: 'secondary', code: 'KeyK', label: 'Especial', glyph: 'ϟ', visible: secondary },
    { id: 'switch', code: 'Tab', label: 'Cambiar mascota', glyph: '⇄', visible: true },
  ];
}

/** Acciones del menú de pausa táctil (las mismas teclas del juego). */
export const PAUSE_ACTIONS = Object.freeze([
  { id: 'resume', label: 'Continuar', code: null },
  { id: 'missions', label: 'Misiones', code: 'KeyM' },
  { id: 'audio', label: 'Sonido', code: 'KeyO' },
  { id: 'companion', label: 'Compañero', code: 'KeyC' },
  { id: 'companionMode', label: 'Modo del compañero', code: 'KeyV' },
  { id: 'restart', label: 'Reiniciar nivel', code: 'KeyR' },
  { id: 'map', label: 'Salir al mapa', code: 'Escape' },
]);

/** Registro del juego donde GameScene publica si el ataque secundario está disponible. */
export const REGISTRY_SECONDARY = 'controls.secondaryReady';
