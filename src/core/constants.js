/**
 * Constantes globales del juego.
 * Todo valor "mágico" compartido entre escenas/sistemas vive acá.
 */

/**
 * Resolución LÓGICA del juego (unidades de mundo, física, cámara y UI).
 * No cambia con la actualización gráfica: niveles, velocidades y colisiones
 * siguen midiéndose en este espacio de 640×360.
 */
export const GAME_WIDTH = 640;
export const GAME_HEIGHT = 360;

/**
 * Presentación: el canvas se dibuja a 1920×1080 (Full HD) y cada cámara usa
 * zoom 3, así el mundo lógico se ve igual pero el arte nuevo (preparado en
 * píxeles de pantalla) se dibuja 1:1, nítido. Luego Scale.FIT ajusta a la ventana.
 */
export const DISPLAY = Object.freeze({
  ZOOM: 3,
  WIDTH: GAME_WIDTH * 3,
  HEIGHT: GAME_HEIGHT * 3,
});

/** Tamaño de tile base en píxeles (coincidirá con los tilesets de Tiled). */
export const TILE_SIZE = 16;

export const SCENES = Object.freeze({
  BOOT: 'BootScene',
  PRELOAD: 'PreloadScene',
  MENU: 'MenuScene',
  CHARACTER_SELECT: 'CharacterSelectScene',
  GAME: 'GameScene',
  HUD: 'HUDScene',
  WORLD_MAP: 'WorldMapScene',
  VICTORY: 'VictoryScene',
  GALLERY: 'ArtGalleryScene',
  CUTSCENE: 'CutsceneScene',
  AUDIO_SETTINGS: 'AudioSettingsScene',
  LOADING: 'LoadingScene',
  ASSET_LOADER: 'AssetLoaderScene',
});

/** Eventos del EventBus (comunicación desacoplada entre escenas). */
export const EVENTS = Object.freeze({
  PET_CHANGED: 'pet:changed',
  PET_HEALTH_CHANGED: 'pet:health-changed',
  LEVEL_STARTED: 'level:started',
  LEVEL_COMPLETED: 'level:completed',
  SWITCH_DENIED: 'team:switch-denied',
  ABILITY_USED: 'ability:used',
  ABILITY_FEEDBACK: 'ability:feedback',
  PET_HURT: 'pet:hurt',
  MISSIONS_CHANGED: 'missions:changed',
  MISSION_COMPLETED: 'missions:completed',
  MISSION_FAILED: 'missions:failed',
  ITEM_COLLECTED: 'level:item-collected',
  DOOR_BLOCKED: 'level:door-blocked',
  DOOR_OPENED: 'level:door-opened',
  CHECKPOINT_REACHED: 'level:checkpoint',
  BOSS_STARTED: 'boss:started',
  BOSS_CHANGED: 'boss:changed',
  BOSS_DEFEATED: 'boss:defeated',
  CUTSCENE_FINISHED: 'story:cutscene-finished',
  WEAPON_USED: 'combat:weapon-used',
  /** Pedido de efecto de sonido: (cueId, { sound?, x? }) → AudioManager. */
  AUDIO_CUE: 'audio:cue',
});

export const PHYSICS = Object.freeze({
  GRAVITY_Y: 1100,
  MAX_FALL_SPEED: 620,
});

/** Reglas del equipo (provisionales, ajustables con playtesting). */
export const TEAM = Object.freeze({
  MAX_HEALTH: 3,            // vida compartida: cambiar de mascota no la reinicia
  SWITCH_COOLDOWN_MS: 350,  // evita cambios en ráfaga
});

/** Capas de dibujo. */
export const DEPTH = Object.freeze({
  BACKGROUND: -100,
  DECOR_BACK: -10,
  PLATFORMS: 0,
  DECOR: 5,
  PLAYER: 10,
  UI: 1000,
});

/** Debug de físicas: abrir el juego con ?debug=1 */
export const DEBUG_PHYSICS = typeof window !== 'undefined'
  && new URLSearchParams(window.location.search).has('debug');
