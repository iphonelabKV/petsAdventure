/**
 * Controles del juego — FUENTE ÚNICA.
 *
 *  - GAMEPLAY_KEYS: teclas que lee InputSystem (nombres de Phaser KeyCodes).
 *    Cambiar una tecla acá la cambia en el juego y en el manual del portal.
 *  - CONTROL_GUIDE: tabla legible por contexto (juego, mapa, menús, escenas).
 *    La usan el portal (Jugar y Manual) y el README. Las teclas de menús y
 *    del mapa están en cada escena (`keydown-X`); tests/controls.test.js
 *    verifica que la guía coincida con el código.
 *
 * Sólo datos: no importa Phaser.
 */
export const GAMEPLAY_KEYS = Object.freeze({
  left: ['LEFT', 'A'],
  right: ['RIGHT', 'D'],
  up: ['UP', 'W'],
  down: ['DOWN', 'S'],
  jump: ['SPACE'],
  ability: ['Q'],
  attack: ['J'],
  secondary: ['K'],
  interact: ['E'],
  nextPet: ['TAB'],
  petSlots: ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'],
});

/** Nombre visible de cada tecla. */
export const KEY_LABELS = Object.freeze({
  LEFT: '←', RIGHT: '→', UP: '↑', DOWN: '↓', SPACE: 'Espacio', TAB: 'Tab', ENTER: 'Enter', ESC: 'Esc',
  ONE: '1', TWO: '2', THREE: '3', FOUR: '4', FIVE: '5', SIX: '6', SEVEN: '7', EIGHT: '8', NINE: '9',
});

export const keyLabel = (key) => KEY_LABELS[key] ?? key;

/**
 * Guía por contexto. `keys`: lista de teclas (nombres de Phaser); `scene`:
 * escena que las escucha (para la prueba de coherencia). `reserved`: tecla
 * leída pero todavía sin función.
 */
export const CONTROL_GUIDE = Object.freeze([
  {
    id: 'game',
    title: 'En el nivel',
    rows: [
      { action: 'Moverse', keys: [...GAMEPLAY_KEYS.left, ...GAMEPLAY_KEYS.right] },
      { action: 'Saltar (mantener = más alto)', keys: [...GAMEPLAY_KEYS.jump, 'UP', 'W'] },
      { action: 'Habilidad de la mascota (Paloma: Llamado junto a un receptor; si no, escudo de viento)', keys: GAMEPLAY_KEYS.ability },
      { action: 'Planear en el aire (Paloma: mantener salto al caer)', keys: [...GAMEPLAY_KEYS.jump, 'UP', 'W'] },
      { action: 'Atacar con el arma', keys: GAMEPLAY_KEYS.attack },
      { action: 'Ataque secundario: rayo de Jumper Wire Estanito (nivel 4) · flecha de tracción y gancho de Zulu (nivel 6) · esquiva de Lilo (nivel 7)', keys: GAMEPLAY_KEYS.secondary },
      { action: 'Usar (palancas, runas, santuarios, cristales, núcleo)', keys: GAMEPLAY_KEYS.interact },
      { action: 'Cambiar de mascota', keys: ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', ...GAMEPLAY_KEYS.nextPet] },
      { action: 'Trepar / bajar por paredes (Poli)', keys: [...GAMEPLAY_KEYS.up, ...GAMEPLAY_KEYS.down] },
      { action: 'Misiones: compacto / expandido', keys: ['M'], scene: 'HUDScene' },
      { action: 'Compañero autónomo (Mundo 3): cambiar o apagar', keys: ['C'], scene: 'GameScene' },
      { action: 'Modo del compañero: ofensivo · defensivo · seguir', keys: ['V'], scene: 'GameScene' },
      { action: 'Reiniciar desde el último checkpoint', keys: ['R'], scene: 'GameScene' },
      { action: 'Volver al mapa del reino', keys: ['ESC'], scene: 'GameScene' },
      { action: 'Sonido: volumen y silencio (pausa el nivel)', keys: ['O'], scene: 'GameScene' },
    ],
  },
  {
    id: 'map',
    title: 'Mapa del reino',
    rows: [
      { action: 'Elegir nivel', keys: ['LEFT', 'RIGHT'], scene: 'WorldMapScene' },
      { action: 'Elegir mundo', keys: ['UP', 'DOWN'], scene: 'WorldMapScene' },
      { action: 'Jugar el nivel', keys: ['ENTER', 'SPACE'], scene: 'WorldMapScene' },
      { action: 'Continuar desde el checkpoint', keys: ['C'], scene: 'WorldMapScene' },
      { action: 'Historia (repetir escenas vistas)', keys: ['H'], scene: 'WorldMapScene' },
      { action: 'Elegir compañero autónomo (Mundo 3, opcional)', keys: ['A'], scene: 'WorldMapScene' },
      { action: 'Volver / cerrar panel', keys: ['ESC'], scene: 'WorldMapScene' },
      { action: 'Sonido: volumen y silencio', keys: ['O'], scene: 'WorldMapScene' },
    ],
  },
  {
    id: 'menus',
    title: 'Menú y selección de mascota',
    rows: [
      { action: 'Empezar', keys: ['ENTER', 'SPACE'], scene: 'MenuScene' },
      { action: 'Galería de arte', keys: ['G'], scene: 'MenuScene' },
      { action: 'Sonido: volumen y silencio', keys: ['O'], scene: 'MenuScene' },
      { action: 'Elegir mascota', keys: ['LEFT', 'RIGHT', 'A', 'D', 'ONE', 'SEVEN'], scene: 'CharacterSelectScene', range: true },
      { action: 'Confirmar', keys: ['ENTER', 'SPACE'], scene: 'CharacterSelectScene' },
      { action: 'Volver', keys: ['ESC'], scene: 'CharacterSelectScene' },
    ],
  },
  {
    id: 'story',
    title: 'Escenas narrativas y resultados',
    rows: [
      { action: 'Seguir / pasar página', keys: ['ENTER', 'SPACE'], scene: 'CutsceneScene' },
      { action: 'Omitir la escena', keys: ['ESC'], scene: 'CutsceneScene' },
      { action: 'Continuar desde los resultados', keys: ['ENTER', 'SPACE', 'ESC'], scene: 'VictoryScene' },
    ],
  },
  {
    id: 'sound',
    title: 'Ajustes de sonido',
    rows: [
      { action: 'Elegir canal (general, música, ambiente, efectos, interfaz)', keys: ['UP', 'DOWN'], scene: 'AudioSettingsScene' },
      { action: 'Bajar / subir volumen', keys: ['LEFT', 'RIGHT'], scene: 'AudioSettingsScene' },
      { action: 'Silenciar / activar sonido', keys: ['M'], scene: 'AudioSettingsScene' },
      { action: 'Cerrar', keys: ['ESC', 'O'], scene: 'AudioSettingsScene' },
    ],
  },
]);

/** Texto de teclas de una fila ("←, →, A, D" o "1–7"). */
export function rowKeysText(row) {
  if (row.range) {
    const named = row.keys.filter((k) => !['ONE', 'SEVEN'].includes(k)).map(keyLabel);
    return [...named, '1–7'].join(' · ');
  }
  return row.keys.map(keyLabel).join(' · ');
}
