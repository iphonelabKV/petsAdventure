/**
 * Audio del juego (datos). Sin Phaser: lo usan systems/AudioManager (reproduce),
 * systems/AudioDirector (eventos del nivel) y las pruebas.
 *
 * Fuente: paquete PetsAdventure_Audio (docs/audio/). 78 OGG procedurales
 * originales, provisionales (sin atribución obligatoria). audioManifest.json es
 * el catálogo del paquete; tiene la clave "crystal" repetida (efecto y
 * ambiente), por eso el catálogo se arma POR CATEGORÍA y el ambiente de
 * cristal se agrega acá.
 *
 * REGLA (CLAUDE.md §20): todo nivel nuevo declara su entrada en LEVEL_AUDIO
 * (música, ambiente, pasos y jefe si corresponde) antes de darse por terminado.
 */
import MANIFEST from './audioManifest.json';

export const AUDIO_CATEGORIES = Object.freeze(['music', 'ambience', 'effects', 'ui']);

/** Clave de la caché de Phaser para un sonido del catálogo. */
export const audioKey = (category, id) => `audio-${category}-${id}`;

/** Catálogo { categoría: { id: { path, loop } } }. */
export const AUDIO_CATALOG = Object.freeze((() => {
  const catalog = Object.fromEntries(AUDIO_CATEGORIES.map((c) => [c, {}]));
  Object.entries(MANIFEST).forEach(([id, { path, category, loop }]) => {
    catalog[category][id] = Object.freeze({ path, loop: Boolean(loop) });
  });
  catalog.ambience.crystal = Object.freeze({ path: 'assets/audio/ambience/crystal.ogg', loop: true });
  return Object.fromEntries(Object.entries(catalog).map(([c, v]) => [c, Object.freeze(v)]));
})());

/** Lista plana para precargar: [{ key, path, category, id }]. */
export function audioFiles() {
  return Object.entries(AUDIO_CATALOG).flatMap(([category, entries]) => Object.entries(entries)
    .map(([id, { path }]) => ({ key: audioKey(category, id), path, category, id })));
}

/** Fundidos (ms). */
export const AUDIO_FADE = Object.freeze({ music: 600, ambience: 500, boss: 400, cutscene: 450 });

/**
 * Efectos: nombre de evento (cue) → sonido. `volume` relativo a su categoría,
 * `rate` (tono), `throttleMs` (no repetir antes de ese tiempo), `max`
 * (instancias simultáneas). Evita superposiciones innecesarias.
 */
export const AUDIO_CUES = Object.freeze({
  // Movimiento
  jump: { sound: 'jump', volume: 0.7, throttleMs: 120 },
  airJump: { sound: 'double_jump', volume: 0.8, throttleMs: 120 },
  land: { sound: 'land', volume: 0.6, throttleMs: 200 },
  step: { sound: 'step_grass', volume: 0.35, throttleMs: 240, max: 1 },
  glide: { sound: 'wind_gust', volume: 0.45, throttleMs: 600 },
  climb: { sound: 'step_wood', volume: 0.3, throttleMs: 300, max: 1 },
  // Mascotas
  switchPet: { sound: 'switch_leader', volume: 0.8, throttleMs: 200 },
  dogVoice: { sound: 'bark', volume: 0.45, throttleMs: 400, max: 1 },
  catVoice: { sound: 'meow', volume: 0.45, throttleMs: 400, max: 1 },
  damage: { sound: 'damage', volume: 0.9, throttleMs: 250 },
  death: { sound: 'death', volume: 1, throttleMs: 800 },
  heal: { sound: 'heal', volume: 0.8, throttleMs: 200 },
  denied: { sound: 'button_back', category: 'ui', volume: 0.6, throttleMs: 300 },
  // Habilidades (data/abilities ids, o el `cue` que devuelve la habilidad)
  'ability:dash': { sound: 'wind_gust', volume: 0.7, rate: 1.3, throttleMs: 200 },
  'ability:scent': { sound: 'chirp', volume: 0.7, throttleMs: 300 },
  'ability:charge': { sound: 'boss_attack', volume: 0.55, rate: 1.4, throttleMs: 300 },
  'ability:call': { sound: 'bark', volume: 0.6, throttleMs: 300 },
  'ability:shield': { sound: 'wind_gust', volume: 0.7, rate: 0.85, throttleMs: 300 },
  'ability:purr': { sound: 'pet_happy', volume: 0.7, throttleMs: 300 },
  // Armas
  attack: { sound: 'attack', volume: 0.6, throttleMs: 90, max: 2 },
  bolt: { sound: 'teleport', volume: 0.6, rate: 1.4, throttleMs: 150 },
  enemyHit: { sound: 'enemy_hit', volume: 0.7, throttleMs: 60, max: 3 },
  enemyDefeat: { sound: 'enemy_defeat', volume: 0.75, throttleMs: 80, max: 2 },
  shieldBlock: { sound: 'enemy_hit', volume: 0.5, rate: 1.5, throttleMs: 100 },
  shieldReflect: { sound: 'crystal', volume: 0.7, rate: 1.3, throttleMs: 150 },
  // Jefes
  bossWarning: { sound: 'warning', volume: 0.55, throttleMs: 500, max: 1 },
  bossAttack: { sound: 'boss_attack', volume: 0.7, throttleMs: 300 },
  bossHit: { sound: 'boss_hit', volume: 0.8, throttleMs: 120 },
  bossDefeat: { sound: 'boss_defeat', volume: 1, throttleMs: 1000 },
  windGust: { sound: 'wind_gust', volume: 0.8, throttleMs: 400 },
  // Coleccionables (kind de data/levels)
  'collect:coin': { sound: 'paw_collect', volume: 0.35, rate: 1.6, throttleMs: 45, max: 2 },
  'collect:goldenPaw': { sound: 'paw_collect', volume: 0.9, throttleMs: 150 },
  'collect:key': { sound: 'key_collect', volume: 0.85, throttleMs: 150 },
  'collect:chest': { sound: 'key_collect', volume: 0.8, rate: 0.85, throttleMs: 150 },
  'collect:gear': { sound: 'platform', volume: 0.7, rate: 1.3, throttleMs: 150 },
  'collect:rescue': { sound: 'pet_rescue', volume: 0.9, throttleMs: 300 },
  'collect:treasure': { sound: 'crystal', volume: 0.9, throttleMs: 300 },
  // Mecanismos y nivel
  lever: { sound: 'lever', volume: 0.8, throttleMs: 150 },
  windShrine: { sound: 'wind_gust', volume: 0.75, throttleMs: 200 },
  conductor: { sound: 'crystal', volume: 0.8, throttleMs: 200 },
  plate: { sound: 'platform', volume: 0.7, throttleMs: 200 },
  core: { sound: 'puzzle_solved', volume: 0.8, throttleMs: 300 },
  gate: { sound: 'door_open', volume: 0.7, throttleMs: 300 },
  door: { sound: 'door_open', volume: 0.9, throttleMs: 500 },
  puzzle: { sound: 'puzzle_solved', volume: 0.8, throttleMs: 500 },
  breakWall: { sound: 'ice_break', volume: 0.7, rate: 0.7, throttleMs: 200 },
  reveal: { sound: 'teleport', volume: 0.5, throttleMs: 400 },
  secret: { sound: 'unlock', category: 'ui', volume: 0.8, throttleMs: 500 },
  checkpoint: { sound: 'checkpoint', volume: 0.85, throttleMs: 500 },
  splash: { sound: 'water_splash', volume: 0.7, throttleMs: 300 },
  // Nivel 7 — costa (sin audio nuevo: reutiliza el catálogo)
  tideWarning: { sound: 'warning', volume: 0.35, rate: 0.8, throttleMs: 4000, max: 1 },
  tideRise: { sound: 'water_splash', volume: 0.45, rate: 0.75, throttleMs: 4000, max: 1 },
  seal: { sound: 'puzzle_solved', volume: 0.75, rate: 1.15, throttleMs: 300 },
  pulley: { sound: 'platform', volume: 0.75, rate: 0.9, throttleMs: 300 },
  hook: { sound: 'wind_gust', volume: 0.55, rate: 1.6, throttleMs: 200 },
  hookDenied: { sound: 'button_back', category: 'ui', volume: 0.5, throttleMs: 400 },
  mark: { sound: 'crystal', volume: 0.55, rate: 1.6, throttleMs: 300 },
  trackerShot: { sound: 'attack', volume: 0.5, rate: 1.5, throttleMs: 150 },
  companionAttack: { sound: 'attack', volume: 0.35, rate: 1.2, throttleMs: 250, max: 1 },
  companionRecover: { sound: 'teleport', volume: 0.35, throttleMs: 1000 },
  mission: { sound: 'notification', category: 'ui', volume: 0.7, throttleMs: 300 },
  // Nivel 8 — arrecifes (sin audio nuevo: reutiliza el catálogo)
  currentWarning: { sound: 'warning', volume: 0.3, rate: 1.2, throttleMs: 3000, max: 1 },
  valve: { sound: 'lever', volume: 0.8, rate: 0.8, throttleMs: 300 },
  archive: { sound: 'puzzle_solved', volume: 0.8, rate: 0.9, throttleMs: 500 },
  combo: { sound: 'attack', volume: 0.5, rate: 1.35, throttleMs: 100, max: 1 },
  counter: { sound: 'crystal', volume: 0.6, rate: 1.3, throttleMs: 300 },
  dodge: { sound: 'wind_gust', volume: 0.45, rate: 1.8, throttleMs: 200 },
  perfectDodge: { sound: 'crystal', volume: 0.7, rate: 1.6, throttleMs: 400 },
  // Nivel 9 — el faro (sin audio nuevo: reutiliza el catálogo)
  stormWarning: { sound: 'warning', volume: 0.3, rate: 0.9, throttleMs: 2500, max: 1 },
  lightning: { sound: 'ice_break', volume: 0.55, rate: 1.4, throttleMs: 400, max: 1 },
  mirror: { sound: 'crystal', volume: 0.75, rate: 0.9, throttleMs: 300 },
  lightCore: { sound: 'puzzle_solved', volume: 0.85, rate: 0.85, throttleMs: 500 },
  bossPhase: { sound: 'boss_attack', volume: 0.8, rate: 0.7, throttleMs: 1500, max: 1 },
  barrier: { sound: 'crystal', volume: 0.6, rate: 1.1, throttleMs: 300 },
  auraHeal: { sound: 'heal', volume: 0.8, rate: 0.9, throttleMs: 400 },
  poison: { sound: 'damage', volume: 0.45, rate: 1.4, throttleMs: 1500, max: 1 },
  // Nivel 10 — Montañas de Cristal (sin audio nuevo: reutiliza el catálogo)
  crystalHit: { sound: 'crystal', volume: 0.55, rate: 1.4, throttleMs: 90, max: 2 },
  crystalBreak: { sound: 'ice_break', volume: 0.8, rate: 1.1, throttleMs: 150, max: 2 },
  iceCrack: { sound: 'ice_break', volume: 0.4, rate: 1.6, throttleMs: 300, max: 1 },
  heavyPush: { sound: 'platform', volume: 0.75, rate: 0.6, throttleMs: 500 },
  heavyPlate: { sound: 'lever', volume: 0.85, rate: 0.6, throttleMs: 400 },
  seismic: { sound: 'boss_attack', volume: 0.7, rate: 1.25, throttleMs: 300 },
  dive: { sound: 'wind_gust', volume: 0.5, rate: 1.5, throttleMs: 300 },
  armorBreak: { sound: 'ice_break', volume: 0.6, rate: 0.85, throttleMs: 250 },
  bossIllusion: { sound: 'teleport', volume: 0.7, rate: 0.8, throttleMs: 800, max: 1 },
  // Interfaz
  click: { sound: 'button_click', category: 'ui', volume: 0.8, throttleMs: 60 },
  back: { sound: 'button_back', category: 'ui', volume: 0.8, throttleMs: 60 },
  select: { sound: 'menu_select', category: 'ui', volume: 0.6, throttleMs: 50, max: 1 },
  dialogue: { sound: 'dialogue', category: 'ui', volume: 0.6, throttleMs: 120, max: 1 },
  levelStart: { sound: 'level_start', category: 'ui', volume: 0.8, throttleMs: 500 },
  victory: { sound: 'victory', category: 'ui', volume: 0.9, throttleMs: 1000 },
  unlock: { sound: 'unlock', category: 'ui', volume: 0.8, throttleMs: 500 },
  gameOver: { sound: 'game_over', category: 'ui', volume: 0.8, throttleMs: 1000 },
  pause: { sound: 'pause', category: 'ui', volume: 0.7, throttleMs: 200 },
  resume: { sound: 'resume', category: 'ui', volume: 0.7, throttleMs: 200 },
});

/** Sonido de cada coleccionable (kind) → cue. Los "tesoros" de misión comparten uno. */
export function collectCue(kind) {
  if (AUDIO_CUES[`collect:${kind}`]) return `collect:${kind}`;
  if (['crystal', 'emerald', 'stormCore'].includes(kind)) return 'collect:treasure';
  return kind === 'heart' ? null : 'collect:coin'; // el corazón suena por la curación
}

/** Voz de la mascota según su especie (data/characters `species`, verificada). */
export const SPECIES_VOICE = Object.freeze({ perro: 'dogVoice', gato: 'catVoice' });

/** Música de las escenas fuera del nivel. */
export const SCENE_MUSIC = Object.freeze({
  MenuScene: 'menu',
  CharacterSelectScene: 'menu',
  ArtGalleryScene: 'menu',
  WorldMapScene: 'refuge', // mapa del reino = refugio hasta que exista el hub
});

/** Música de cada escena narrativa (por defecto: intro). */
export const CUTSCENE_MUSIC = Object.freeze({
  default: 'cinematic_intro',
  before_boss: 'cinematic_sad',
  before_guardian_2_1: 'cinematic_sad',
  before_liria_2_2: 'cinematic_sad',
  after_1_2: 'cinematic_hope',
  after_1_3: 'cinematic_hope',
  after_2_1: 'cinematic_hope',
  after_2_2: 'cinematic_hope',
  before_guardian_2_3: 'cinematic_sad',
  after_2_3: 'cinematic_hope',
  before_krakor_3_1: 'cinematic_sad',
  after_3_1: 'cinematic_hope',
  archive_3_2: 'cinematic_sad',
  after_3_2: 'cinematic_hope',
  observatory_3_3: 'cinematic_intro',
  before_leviathor_3_3: 'cinematic_sad',
  after_3_3: 'cinematic_hope',
  before_poodle_4_1: 'cinematic_sad',
  after_4_1: 'cinematic_hope',
});

/**
 * Registro de audio por nivel (ids de data/progression/worlds.js).
 *  - music / ambience: del catálogo; boss: música al activarse la arena.
 *    En los niveles con minijefe (1-2, 2-1, 2-2) suena la del jefe del mundo.
 *  - steps: superficie de los pasos (fallback 'grass').
 * Los niveles sin construir quedan configurados para el futuro.
 */
export const LEVEL_AUDIO = Object.freeze({
  'world1-level1': { music: 'villa_patitas', ambience: 'village', steps: 'grass' },
  'world1-level2': { music: 'villa_patitas', ambience: 'forest', steps: 'grass', boss: 'boss_1' },
  'world1-level3': { music: 'villa_patitas', ambience: 'mill', steps: 'wood', boss: 'boss_1' },
  'world2-level1': { music: 'bosque_susurros', ambience: 'forest', steps: 'grass', boss: 'boss_2' },
  'world2-level2': { music: 'bosque_susurros', ambience: 'forest', steps: 'grass', boss: 'boss_2' },
  'world2-level3': { music: 'bosque_susurros', ambience: 'forest', steps: 'wood', boss: 'boss_2' },
  'world3-level1': { music: 'costa_mareas', ambience: 'waves', steps: 'sand', boss: 'boss_3' },
  'world3-level2': { music: 'costa_mareas', ambience: 'cave', steps: 'stone', boss: 'boss_3' },
  'world3-level3': { music: 'costa_mareas', ambience: 'storm', steps: 'stone', boss: 'boss_3' },
  'world4-level1': { music: 'montanas_cristal', ambience: 'wind', steps: 'ice', boss: 'boss_4' },
  'world4-level2': { music: 'montanas_cristal', ambience: 'crystal', steps: 'ice' },
  'world4-level3': { music: 'montanas_cristal', ambience: 'wind', steps: 'ice', boss: 'boss_4' },
  'world5-level1': { music: 'reino_sombras', ambience: 'shadows', steps: 'stone' },
  'world5-level2': { music: 'reino_sombras', ambience: 'cave', steps: 'stone' },
  'world5-level3': { music: 'reino_sombras', ambience: 'shadows', steps: 'stone', boss: 'boss_5' },
});

/** Audio de un nivel; sin entrada (nivel de prueba) → música del mundo 1. */
export function levelAudio(levelId) {
  return LEVEL_AUDIO[levelId] ?? { music: 'villa_patitas', ambience: 'village', steps: 'grass' };
}
