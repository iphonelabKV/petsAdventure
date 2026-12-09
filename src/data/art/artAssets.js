/**
 * Registro central del arte integrado (Villa Patitas / actualización gráfica 01).
 *
 * Los archivos los genera `npm run art` (scripts/art/prepare-art.mjs) a partir
 * de PATARIA_ART_PACK/art_originals. Acá sólo viven claves y rutas: escenas y
 * entidades piden texturas por clave y, si una no cargó, usan el placeholder.
 *
 * Todo el arte está en "píxeles de pantalla" (zoom 3): se dibuja con
 * ART_SCALE = 1/3 en el mundo lógico de 640×360, o sea 1:1 en Full HD.
 */
import { DISPLAY } from '../../core/constants.js';

export const ART_SCALE = 1 / DISPLAY.ZOOM;

const BASE = 'assets/art';
const L2 = 'assets/world1/level2';
const L3 = 'assets/world1/level3';
const L4 = 'assets/world2/level4';
const L5 = 'assets/world2/level5';
const L6 = 'assets/world2/level6';
const L7 = 'assets/world3/level7';
const L8 = 'assets/world3/level8';
const L9 = 'assets/world3/level9';
const L10 = 'assets/world4/level10';

/** Atlas JSON (formato JSON Hash de Phaser). */
export const ATLASES = Object.freeze({
  PETS_HI: { key: 'art-pets-hi', image: `${BASE}/pets/pets_hi.png`, json: `${BASE}/pets/pets_hi.json` },
  PROPS: { key: 'art-props', image: `${BASE}/world1/props.png`, json: `${BASE}/world1/props.json` },
  ITEMS: { key: 'art-items', image: `${BASE}/world1/items.png`, json: `${BASE}/world1/items.json` },
  ENEMIES: { key: 'art-enemies', image: `${BASE}/world1/enemies.png`, json: `${BASE}/world1/enemies.json` },
  BOSS: { key: 'art-boss', image: `${BASE}/world1/boss.png`, json: `${BASE}/world1/boss.json` },
  UI: { key: 'art-ui', image: `${BASE}/ui/ui.png`, json: `${BASE}/ui/ui.json` },
  // Paquete 02 — Mundo 1, nivel 2 (scripts/art/prepare-level2.mjs).
  L2_ENEMIES: { key: 'art-l2-enemies', image: `${L2}/enemies.png`, json: `${L2}/enemies.json` },
  L2_BOSS: { key: 'art-l2-boss', image: `${L2}/boss.png`, json: `${L2}/boss.json` },
  L2_OBJECTS: { key: 'art-l2-objects', image: `${L2}/objects.png`, json: `${L2}/objects.json` },
  // Paquete 03 — Mundo 1, nivel 3 (scripts/art/prepare-level3.mjs).
  L3_ENEMIES: { key: 'art-l3-enemies', image: `${L3}/enemies.png`, json: `${L3}/enemies.json` },
  L3_OBJECTS: { key: 'art-l3-objects', image: `${L3}/objects.png`, json: `${L3}/objects.json` },
  // Paquete 04 — Mundo 2, nivel 4 (scripts/art/prepare-level4.mjs).
  L4_ENEMIES: { key: 'art-l4-enemies', image: `${L4}/enemies.png`, json: `${L4}/enemies.json` },
  L4_BOSS: { key: 'art-l4-boss', image: `${L4}/boss.png`, json: `${L4}/boss.json` },
  L4_OBJECTS: { key: 'art-l4-objects', image: `${L4}/objects.png`, json: `${L4}/objects.json` },
  // Paquete 05 — Mundo 2, nivel 5 (scripts/art/prepare-level5.mjs). Enemigos y terreno: los del 04.
  L5_BOSS: { key: 'art-l5-boss', image: `${L5}/boss.png`, json: `${L5}/boss.json` },
  // `boot`: escudo, reflejo y planeo de Paloma se usan en TODOS los niveles (no sólo desde el 5).
  L5_OBJECTS: { key: 'art-l5-objects', image: `${L5}/objects.png`, json: `${L5}/objects.json`, boot: true },
  // Paquete 06 — Mundo 2, nivel 6 (scripts/art/prepare-level6.mjs). Terreno: el del 04.
  L6_ENEMIES: { key: 'art-l6-enemies', image: `${L6}/enemies.png`, json: `${L6}/enemies.json` },
  L6_BOSS: { key: 'art-l6-boss', image: `${L6}/boss.png`, json: `${L6}/boss.json` },
  L6_OBJECTS: { key: 'art-l6-objects', image: `${L6}/objects.png`, json: `${L6}/objects.json` },
  // Paquete 07 — Mundo 3, nivel 7 (scripts/art/prepare-level7.mjs). Una pose por especie.
  L7_ENEMIES: { key: 'art-l7-enemies', image: `${L7}/enemies.png`, json: `${L7}/enemies.json` },
  L7_BOSS: { key: 'art-l7-boss', image: `${L7}/boss.png`, json: `${L7}/boss.json` },
  L7_OBJECTS: { key: 'art-l7-objects', image: `${L7}/objects.png`, json: `${L7}/objects.json` },
  // Paquete 08 — Mundo 3, nivel 8 (scripts/art/prepare-level8.mjs). Una pose por especie.
  L8_ENEMIES: { key: 'art-l8-enemies', image: `${L8}/enemies.png`, json: `${L8}/enemies.json` },
  L8_BOSS: { key: 'art-l8-boss', image: `${L8}/boss.png`, json: `${L8}/boss.json` },
  L8_OBJECTS: { key: 'art-l8-objects', image: `${L8}/objects.png`, json: `${L8}/objects.json` },
  L9_ENEMIES: { key: 'art-l9-enemies', image: `${L9}/enemies.png`, json: `${L9}/enemies.json` },
  L9_BOSS: { key: 'art-l9-boss', image: `${L9}/boss.png`, json: `${L9}/boss.json` },
  L9_OBJECTS: { key: 'art-l9-objects', image: `${L9}/objects.png`, json: `${L9}/objects.json` },
  L10_ENEMIES: { key: 'art-l10-enemies', image: `${L10}/enemies.png`, json: `${L10}/enemies.json` },
  L10_BOSS: { key: 'art-l10-boss', image: `${L10}/boss.png`, json: `${L10}/boss.json` },
  L10_OBJECTS: { key: 'art-l10-objects', image: `${L10}/objects.png`, json: `${L10}/objects.json` },
});

/** Manifiesto del paquete 02: pivotes de pies por especie, piezas reescaladas. */
export const JSON_FILES = Object.freeze({
  L2_MANIFEST: { key: 'art-l2-manifest', path: `${L2}/level2-manifest.json` },
  L3_MANIFEST: { key: 'art-l3-manifest', path: `${L3}/level3-manifest.json` },
  L4_MANIFEST: { key: 'art-l4-manifest', path: `${L4}/level4-manifest.json` },
  L5_MANIFEST: { key: 'art-l5-manifest', path: `${L5}/level5-manifest.json` },
  L6_MANIFEST: { key: 'art-l6-manifest', path: `${L6}/level6-manifest.json` },
  L7_MANIFEST: { key: 'art-l7-manifest', path: `${L7}/level7-manifest.json` },
  L8_MANIFEST: { key: 'art-l8-manifest', path: `${L8}/level8-manifest.json` },
  L9_MANIFEST: { key: 'art-l9-manifest', path: `${L9}/level9-manifest.json` },
  L10_MANIFEST: { key: 'art-l10-manifest', path: `${L10}/level10-manifest.json` },
});

/** Pivote de pies de una especie del atlas del nivel 2 (o del jefe). */
export function level2Pivot(scene, group, id) {
  const manifest = scene.cache.json.get(JSON_FILES.L2_MANIFEST.key);
  const entry = group === 'boss' ? manifest?.boss : manifest?.enemies?.[id];
  return entry?.pivot ?? { x: 0.5, y: 0.96 };
}

/**
 * Atlas y manifiesto de enemigos por paquete (ENEMY_TYPES[*].pack).
 * Cada paquete normaliza sus celdas con un pivote de pies propio por especie.
 */
export const ENEMY_PACKS = Object.freeze({
  l2: { atlas: ATLASES.L2_ENEMIES, manifest: JSON_FILES.L2_MANIFEST },
  l3: { atlas: ATLASES.L3_ENEMIES, manifest: JSON_FILES.L3_MANIFEST },
  l4: { atlas: ATLASES.L4_ENEMIES, manifest: JSON_FILES.L4_MANIFEST },
  l6: { atlas: ATLASES.L6_ENEMIES, manifest: JSON_FILES.L6_MANIFEST },
  l7: { atlas: ATLASES.L7_ENEMIES, manifest: JSON_FILES.L7_MANIFEST },
  l8: { atlas: ATLASES.L8_ENEMIES, manifest: JSON_FILES.L8_MANIFEST },
  l9: { atlas: ATLASES.L9_ENEMIES, manifest: JSON_FILES.L9_MANIFEST },
  l10: { atlas: ATLASES.L10_ENEMIES, manifest: JSON_FILES.L10_MANIFEST },
});

/** Pivote de pies de una especie según su paquete. */
export function enemyPivot(scene, packId, species) {
  const pack = ENEMY_PACKS[packId] ?? ENEMY_PACKS.l2;
  return scene.cache.json.get(pack.manifest.key)?.enemies?.[species]?.pivot ?? { x: 0.5, y: 0.96 };
}

/** Atlas de cada mascota: clave `pet-<id>`. */
export function petAtlas(characterId) {
  return {
    key: `pet-${characterId}`,
    image: `${BASE}/pets/${characterId}.png`,
    json: `${BASE}/pets/${characterId}.json`,
  };
}

/** Imágenes sueltas (fondos y texturas repetibles del terreno). */
export const IMAGES = Object.freeze({
  BG_LEVEL: { key: 'art-bg-villa-patitas', path: `${BASE}/world1/bg-villa-patitas.webp` },
  BG_MENU: { key: 'art-bg-villa-patitas-menu', path: `${BASE}/world1/bg-villa-patitas-menu.webp` },
  TERRAIN_GRASS: { key: 'art-terrain-grass', path: `${BASE}/world1/terrain/grass.png` },
  TERRAIN_DIRT: { key: 'art-terrain-dirt', path: `${BASE}/world1/terrain/dirt.png` },
  TERRAIN_STONE: { key: 'art-terrain-stone', path: `${BASE}/world1/terrain/stone.png` },
  TERRAIN_STONE_CRACKED: { key: 'art-terrain-stone-cracked', path: `${BASE}/world1/terrain/stone_cracked.png` },
  TERRAIN_PLANK: { key: 'art-terrain-plank', path: `${BASE}/world1/terrain/plank.png` },
  TERRAIN_LADDER: { key: 'art-terrain-ladder', path: `${BASE}/world1/terrain/ladder.png` },
  TERRAIN_VINES: { key: 'art-terrain-vines', path: `${BASE}/world1/terrain/vines.png` },
  // Paquete 02
  BG_GARDEN: { key: 'art-l2-bg-garden', path: `${L2}/bg_garden_panorama.webp` },
  TERRAIN_RUIN: { key: 'art-l2-ruin-stone', path: `${L2}/terrain_ruin_stone.png` },
  TERRAIN_MOSS_BRIDGE: { key: 'art-l2-moss-bridge', path: `${L2}/terrain_moss_bridge.png` },
  TERRAIN_WOOD_BRIDGE: { key: 'art-l2-wood-bridge', path: `${L2}/terrain_wood_bridge.png` },
  // Paquete 03
  TERRAIN_PURPLE_BRICK: { key: 'art-l3-purple-brick', path: `${L3}/terrain_purple_brick.png` },
  TERRAIN_GEAR_PLATE: { key: 'art-l3-gear-plate', path: `${L3}/terrain_gear_plate.png` },
  BG_MILL_FIELDS: { key: 'art-l3-bg-fields', path: `${L3}/bg_mill_fields.webp` },
  BG_MILL_INTERIOR: { key: 'art-l3-bg-interior', path: `${L3}/bg_mill_interior.webp` },
  BG_CATACOMBS: { key: 'art-l3-bg-catacombs', path: `${L3}/bg_catacombs.webp` },
  // Ilustraciones de historia (CutsceneScene; claves usadas por data/cutscenes).
  CUTSCENE_GARDENS_TO_MILL: { key: 'art-cutscene-gardens-to-mill', path: `${L3}/cutscene_01_gardens_to_mill.webp` },
  CUTSCENE_MILL_ENTRANCE: { key: 'art-cutscene-mill-entrance', path: `${L3}/cutscene_02_mill_entrance.webp` },
  CUTSCENE_VICTORY_W1: { key: 'art-cutscene-victory-w1', path: `${L3}/cutscene_03_victory.webp` },
  // Paquete 04
  BG_FOREST: { key: 'art-l4-bg-forest', path: `${L4}/bg_forest.webp` },
  BG_SHRINE: { key: 'art-l4-bg-shrine', path: `${L4}/bg_shrine.webp` },
  TERRAIN_FOREST_SOIL: { key: 'art-l4-soil', path: `${L4}/forest_soil.png` },
  TERRAIN_FOREST_TOP: { key: 'art-l4-top', path: `${L4}/forest_top.png` },
  TERRAIN_FOREST_RUIN: { key: 'art-l4-ruin', path: `${L4}/forest_ruin.png` },
  TERRAIN_FOREST_ROOT: { key: 'art-l4-root', path: `${L4}/forest_root.png` },
  TERRAIN_FOREST_WATER: { key: 'art-l4-water', path: `${L4}/forest_water.png` },
  CUTSCENE_FOREST_INTRO: { key: 'art-cutscene-forest-intro', path: `${L4}/cutscene_04_intro.webp` },
  CUTSCENE_FOREST_SHRINE: { key: 'art-cutscene-forest-shrine', path: `${L4}/cutscene_05_shrine.webp` },
  CUTSCENE_FOREST_CRYSTAL: { key: 'art-cutscene-forest-crystal', path: `${L4}/cutscene_06_crystal.webp` },
  // Paquete 05
  BG_LUNAR: { key: 'art-l5-bg-lunar', path: `${L5}/bg_lunar.webp` },
  CUTSCENE_LUNAR_PATH: { key: 'art-cutscene-lunar-path', path: `${L5}/cutscene_07_path.webp` },
  CUTSCENE_LUNAR_LIRIA: { key: 'art-cutscene-lunar-liria', path: `${L5}/cutscene_08_liria.webp` },
  CUTSCENE_LUNAR_DAWN: { key: 'art-cutscene-lunar-dawn', path: `${L5}/cutscene_09_dawn.webp` },
  // Paquete 06
  BG_ROOTS: { key: 'art-l6-bg-roots', path: `${L6}/bg_roots.webp` },
  BG_HEART: { key: 'art-l6-bg-heart', path: `${L6}/bg_heart.webp` },
  CUTSCENE_TREE_ROOTS: { key: 'art-cutscene-tree-roots', path: `${L6}/cutscene_10_roots.webp` },
  CUTSCENE_TREE_GUARDIAN: { key: 'art-cutscene-tree-guardian', path: `${L6}/cutscene_11_guardian.webp` },
  CUTSCENE_TREE_BALANCE: { key: 'art-cutscene-tree-balance', path: `${L6}/cutscene_12_balance.webp` },
  // Paquete 07 (terreno: tiles del 04 recoloreados; ver prepare-level7.mjs)
  BG_COAST: { key: 'art-l7-bg-coast', path: `${L7}/bg_coast.webp` },
  TERRAIN_COAST_SAND: { key: 'art-l7-sand', path: `${L7}/coast_sand.png` },
  TERRAIN_COAST_TOP: { key: 'art-l7-top', path: `${L7}/coast_top.png` },
  TERRAIN_COAST_REEF: { key: 'art-l7-reef', path: `${L7}/coast_reef.png` },
  CUTSCENE_COAST_INTRO: { key: 'art-cutscene-coast-intro', path: `${L7}/cutscene_13_coast.webp` },
  CUTSCENE_COAST_KRAKOR: { key: 'art-cutscene-coast-krakor', path: `${L7}/cutscene_14_krakor.webp` },
  CUTSCENE_COAST_REEF: { key: 'art-cutscene-coast-reef', path: `${L7}/cutscene_15_reef.webp` },
  // Paquete 08 (terreno: el de la costa del 07)
  BG_REEF: { key: 'art-l8-bg-reef', path: `${L8}/bg_reef.webp` },
  CUTSCENE_REEF_CITY: { key: 'art-cutscene-reef-city', path: `${L8}/cutscene_16_city.webp` },
  CUTSCENE_REEF_ARCHIVE: { key: 'art-cutscene-reef-archive', path: `${L8}/cutscene_17_archive.webp` },
  CUTSCENE_REEF_LIGHTHOUSE: { key: 'art-cutscene-reef-lighthouse', path: `${L8}/cutscene_18_lighthouse.webp` },
  // Paquete 09 (terreno: costa del 07 y arrecife del 08)
  BG_LIGHTHOUSE: { key: 'art-l9-bg-lighthouse', path: `${L9}/bg_lighthouse.webp` },
  CUTSCENE_LIGHTHOUSE_STORM: { key: 'art-cutscene-lighthouse-storm', path: `${L9}/cutscene_19_storm.webp` },
  CUTSCENE_LIGHTHOUSE_OBSERVATORY: { key: 'art-cutscene-lighthouse-observatory', path: `${L9}/cutscene_20_observatory.webp` },
  CUTSCENE_LIGHTHOUSE_LEVIATHOR: { key: 'art-cutscene-lighthouse-leviathor', path: `${L9}/cutscene_21_leviathor.webp` },
  CUTSCENE_LIGHTHOUSE_PURIFICATION: { key: 'art-cutscene-lighthouse-purification', path: `${L9}/cutscene_22_purification.webp` },
  // Paquete 10 (tiles: el centro de cada bloque del tileset, 48 px)
  BG_CRYSTAL: { key: 'art-l10-bg-crystal', path: `${L10}/bg_crystal.webp` },
  TERRAIN_SNOW: { key: 'art-l10-snow', path: `${L10}/tile_snow.png` },
  TERRAIN_SNOW_TOP: { key: 'art-l10-snow-top', path: `${L10}/tile_snow_top.png` },
  TERRAIN_CRYSTALROCK: { key: 'art-l10-crystalrock', path: `${L10}/tile_crystalrock.png` },
  TERRAIN_CRYSTALROCK_TOP: { key: 'art-l10-crystalrock-top', path: `${L10}/tile_crystalrock_top.png` },
  TERRAIN_ICE: { key: 'art-l10-ice', path: `${L10}/tile_ice.png` },
  TERRAIN_ICE_TOP: { key: 'art-l10-ice-top', path: `${L10}/tile_ice_top.png` },
  TERRAIN_CRYSTAL: { key: 'art-l10-crystal', path: `${L10}/tile_crystal.png` },
  TERRAIN_REACTOR: { key: 'art-l10-reactor', path: `${L10}/tile_reactor.png` },
  CUTSCENE_CRYSTAL_VALLEY: { key: 'art-cutscene-crystal-valley', path: `${L10}/cutscene_23_valley.webp` },
  CUTSCENE_CRYSTAL_POODLE: { key: 'art-cutscene-crystal-poodle', path: `${L10}/cutscene_24_poodle.webp` },
  CUTSCENE_CRYSTAL_SEAL: { key: 'art-cutscene-crystal-seal', path: `${L10}/cutscene_25_seal.webp` },
});

/**
 * Qué textura de arte reemplaza a cada textura placeholder de bloque.
 * LevelBuilder la usa si está cargada; si no, queda el placeholder.
 */
export const TILE_ART = Object.freeze({
  'tile-grass': IMAGES.TERRAIN_GRASS.key,
  'tile-dirt': IMAGES.TERRAIN_DIRT.key,
  'tile-wood': IMAGES.TERRAIN_PLANK.key,
  'tile-crack': IMAGES.TERRAIN_STONE_CRACKED.key,
  'tile-ghost': IMAGES.TERRAIN_PLANK.key,
  'tile-gate': IMAGES.TERRAIN_LADDER.key,
  'tile-climb': IMAGES.TERRAIN_VINES.key,
  'tile-door': IMAGES.TERRAIN_STONE.key,
  'tile-stone': IMAGES.TERRAIN_STONE.key,
});

/** Objetos del nivel con arte: atlas + cuadro + escala extra + origen. */
export const LEVEL_OBJECT_ART = Object.freeze({
  goal: { atlas: ATLASES.ITEMS.key, frame: 'flag', origin: [0.5, 1] },
  receptorOff: { atlas: ATLASES.ITEMS.key, frame: 'bell_off', origin: [0.5, 1] },
  receptorOn: { atlas: ATLASES.ITEMS.key, frame: 'bell', origin: [0.5, 1] },
  checkpoint: { atlas: ATLASES.UI.key, frame: 'icon_banner', scale: 0.62, origin: [0.5, 1] },
  sign: { atlas: ATLASES.PROPS.key, frame: 'signpost', origin: [0.5, 1] },
  lock: { atlas: ATLASES.ITEMS.key, frame: 'key', scale: 0.8, origin: [0.5, 0.5] },
  lever: { atlas: ATLASES.ITEMS.key, frame: 'lever', scale: 0.75, origin: [0.5, 1] },
  plate: { atlas: ATLASES.ITEMS.key, frame: 'button', scale: 0.55, origin: [0.5, 1] },
});

/** Coleccionables (items de Villa Patitas): cuadro + alto en px lógicos. */
export const COLLECTIBLE_ART = Object.freeze({
  key: { atlas: ATLASES.ITEMS.key, frame: 'key', height: 11, color: 0xffd84a },
  goldenPaw: { atlas: ATLASES.ITEMS.key, frame: 'paw_gold', height: 11, color: 0xffc23a },
  heart: { atlas: ATLASES.ITEMS.key, frame: 'heart', height: 10, color: 0xff6a7a },
  chest: { atlas: ATLASES.ITEMS.key, frame: 'chest_closed', openFrame: 'chest_open', height: 13, color: 0xb8743a },
});

/** Tinte del checkpoint aún no activado (estado derivado, sin textura nueva). */
export const CHECKPOINT_OFF_TINT = 0x6f6a80;

/** ¿Está cargada esta textura (y este cuadro, si se indica)? */
export function hasArt(scene, key, frame) {
  if (!scene.textures.exists(key)) return false;
  return frame ? scene.textures.get(key).has(frame) : true;
}

/** Imagen del atlas a escala de mundo (1:1 en pantalla). */
export function addArtImage(scene, x, y, { atlas, frame, scale = 1, origin = [0.5, 0.5] }) {
  return scene.add.image(x, y, atlas, frame).setScale(ART_SCALE * scale).setOrigin(...origin);
}

/**
 * Temas de arte por nivel (levelData.artTheme). Reemplazan objetos y texturas
 * de bloque del tema base sin tocar hitboxes ni lógica. Si el atlas del tema
 * no cargó, se usa el arte base (y si tampoco, el placeholder).
 */
const THEMES = {
  garden: {
    objects: {
      checkpoint: { atlas: ATLASES.L2_OBJECTS.key, frame: 'banner', scale: 0.62, origin: [0.5, 1] },
      lever: { atlas: ATLASES.L2_OBJECTS.key, frame: 'lever', scale: 0.85, origin: [0.5, 1] },
      plate: { atlas: ATLASES.L2_OBJECTS.key, frame: 'plate', scale: 1, origin: [0.5, 1] },
      lock: { atlas: ATLASES.L2_OBJECTS.key, frame: 'key_gold', scale: 0.8, origin: [0.5, 0.5] },
      door: { atlas: ATLASES.L2_OBJECTS.key, frame: 'gate', scale: 0.72, origin: [0.5, 1] },
      cage: { atlas: ATLASES.L2_OBJECTS.key, frame: 'cage', scale: 0.8, origin: [0.5, 1] },
    },
    /** Estilos de bloque: solids/platforms con `style`. */
    tiles: {
      ruin: IMAGES.TERRAIN_RUIN.key,
      moss: IMAGES.TERRAIN_MOSS_BRIDGE.key,
      bridge: IMAGES.TERRAIN_WOOD_BRIDGE.key,
    },
    background: { mid: IMAGES.BG_GARDEN.key },
  },
  /** Nivel 1-3 — El molino abandonado (paquete 03 + pack 1 + paquete 02). */
  mill: {
    objects: {
      checkpoint: { atlas: ATLASES.L2_OBJECTS.key, frame: 'banner', scale: 0.62, origin: [0.5, 1] },
      lever: { atlas: ATLASES.L3_OBJECTS.key, frame: 'lever', scale: 1, origin: [0.5, 1] },
      plate: { atlas: ATLASES.L2_OBJECTS.key, frame: 'plate', scale: 1, origin: [0.5, 1] },
      lock: { atlas: ATLASES.L3_OBJECTS.key, frame: 'gear_bronze', scale: 0.8, origin: [0.5, 0.5] },
      door: { atlas: ATLASES.L3_OBJECTS.key, frame: 'door', scale: 1, origin: [0.5, 1] },
      cage: { atlas: ATLASES.L2_OBJECTS.key, frame: 'cage', scale: 0.8, origin: [0.5, 1] },
      core: { atlas: ATLASES.L3_OBJECTS.key, frame: 'gear_silver', scale: 1.2, origin: [0.5, 0.5] },
      fan: { atlas: ATLASES.L3_OBJECTS.key, frame: 'fan', scale: 0.6, origin: [0.5, 1] },
    },
    tiles: {
      ruin: IMAGES.TERRAIN_RUIN.key,
      brick: IMAGES.TERRAIN_PURPLE_BRICK.key,
      gear: IMAGES.TERRAIN_GEAR_PLATE.key,
      bridge: IMAGES.TERRAIN_WOOD_BRIDGE.key,
      moss: IMAGES.TERRAIN_MOSS_BRIDGE.key,
    },
    background: { mid: IMAGES.BG_MILL_FIELDS.key },
    /** Fondos por zona (LevelBuilder: levelData.backdrops). */
    backdrops: {
      interior: IMAGES.BG_MILL_INTERIOR.key,
      catacombs: IMAGES.BG_CATACOMBS.key,
    },
  },
  /**
   * Nivel 2-1 (nivel 4) — Sendero Encantado (paquete 04): bosque nocturno
   * bioluminiscente. `tops`: borde de pasto sobre los bloques de ese estilo;
   * `hazards`: textura de las zonas de daño con `style` (pozas luminosas).
   */
  forest: {
    objects: {
      checkpoint: { atlas: ATLASES.L4_OBJECTS.key, frame: 'rune_stone_moon', scale: 0.62, origin: [0.5, 1] },
      lever: { atlas: ATLASES.L4_OBJECTS.key, frame: 'rune_switch', scale: 0.8, origin: [0.5, 1] },
      plate: { atlas: ATLASES.L2_OBJECTS.key, frame: 'plate', scale: 1, origin: [0.5, 1] },
      lock: { atlas: ATLASES.L4_OBJECTS.key, frame: 'forest_key', scale: 0.8, origin: [0.5, 0.5] },
      door: { atlas: ATLASES.L4_OBJECTS.key, frame: 'shrine', scale: 0.8, origin: [0.5, 1] },
      cage: { atlas: ATLASES.L4_OBJECTS.key, frame: 'spirit_cage', scale: 0.8, origin: [0.5, 1] },
      sign: { atlas: ATLASES.L4_OBJECTS.key, frame: 'sign', scale: 0.7, origin: [0.5, 1] },
      goal: { atlas: ATLASES.L4_OBJECTS.key, frame: 'portal', scale: 0.9, origin: [0.5, 1] },
    },
    tiles: {
      soil: IMAGES.TERRAIN_FOREST_SOIL.key,
      ruin: IMAGES.TERRAIN_FOREST_RUIN.key,
      root: IMAGES.TERRAIN_FOREST_ROOT.key,
    },
    tops: { soil: IMAGES.TERRAIN_FOREST_TOP.key },
    hazards: { water: IMAGES.TERRAIN_FOREST_WATER.key },
    background: { base: IMAGES.BG_FOREST.key },
    backdrops: { shrine: IMAGES.BG_SHRINE.key },
  },
};

/**
 * Nivel 2-2 (nivel 5) — Sendero lunar (paquete 05): terreno y objetos del
 * bosque (04) con fondo lunar propio, santuarios de viento (`windShrine`),
 * cristales conductores (`conductor`), brasero de corriente (`fan`) y el
 * santuario de Liria como puerta final.
 */
const L5_OBJ = (frame, scale = 1, origin = [0.5, 1]) => ({ atlas: ATLASES.L5_OBJECTS.key, frame, scale, origin });
THEMES.moonpath = {
  ...THEMES.forest,
  objects: {
    ...THEMES.forest.objects,
    door: L5_OBJ('liria_shrine'),
    fan: L5_OBJ('wind_vent'),
    windShrine: L5_OBJ('wind_shrine', 0.8),
    conductor: L5_OBJ('conductor_crystal', 0.8),
  },
  background: { base: IMAGES.BG_LUNAR.key },
  /** Santuario aéreo: el mismo fondo, oscurecido por el nivel (`tint`) para leer a Liria. */
  backdrops: { sky: IMAGES.BG_LUNAR.key },
};

/**
 * Nivel 2-3 (nivel 6) — El Árbol Ancestral (paquete 06): terreno del bosque
 * (04), fondo de raíces, núcleos de vitalidad (`vitalityCore`), cristal
 * conductor del 05 y la puerta del árbol. El corazón (arena) usa su propio fondo.
 */
const L6_OBJ = (frame, scale = 1, origin = [0.5, 1]) => ({ atlas: ATLASES.L6_OBJECTS.key, frame, scale, origin });
THEMES.ancientTree = {
  ...THEMES.forest,
  objects: {
    ...THEMES.forest.objects,
    door: L6_OBJ('tree_door', 0.85),
    checkpoint: L6_OBJ('rune_stone', 1),
    vitalityCore: L6_OBJ('vitality_core', 0.75),
    conductor: L5_OBJ('conductor_crystal', 0.8),
    fan: L5_OBJ('wind_vent'),
  },
  background: { base: IMAGES.BG_ROOTS.key },
  backdrops: { heart: IMAGES.BG_HEART.key },
};

/**
 * Nivel 3-1 (nivel 7) — El naufragio de las almas (paquete 07): costa al
 * atardecer. Terreno del bosque recoloreado (arena, arrecife), muelles de
 * madera (02), sellos, prisma, anclas y poleas del paquete 07. La gruta, el
 * templo y el abismo reutilizan el fondo de la costa teñido (`backdrops`).
 */
const L7_OBJ = (frame, scale = 1, origin = [0.5, 1]) => ({ atlas: ATLASES.L7_OBJECTS.key, frame, scale, origin });
THEMES.coast = {
  ...THEMES.forest,
  objects: {
    ...THEMES.forest.objects,
    seal: L7_OBJ('seal', 0.62),
    prism: L7_OBJ('prism', 0.62),
    anchor: L7_OBJ('anchor', 0.42, [0.5, 0.5]),
    pulley: { atlas: ATLASES.L3_OBJECTS.key, frame: 'gear_bronze', scale: 1, origin: [0.5, 1] },
  },
  tiles: {
    sand: IMAGES.TERRAIN_COAST_SAND.key,
    reef: IMAGES.TERRAIN_COAST_REEF.key,
    dock: IMAGES.TERRAIN_WOOD_BRIDGE.key,
    ruin: IMAGES.TERRAIN_FOREST_RUIN.key,
  },
  tops: { sand: IMAGES.TERRAIN_COAST_TOP.key },
  hazards: { water: IMAGES.TERRAIN_FOREST_WATER.key },
  background: { base: IMAGES.BG_COAST.key },
  backdrops: { cave: IMAGES.BG_COAST.key, temple: IMAGES.BG_COAST.key },
};

/**
 * Nivel 3-2 (nivel 8) — Arrecifes Profundos (paquete 08): ciudad sumergida,
 * coral, cámara de presión, abismo y palacio. Terreno de la costa (07), fondo
 * submarino propio; válvulas y archivo con íconos del paquete 08.
 */
const L8_OBJ = (frame, scale = 1, origin = [0.5, 1]) => ({ atlas: ATLASES.L8_OBJECTS.key, frame, scale, origin });
THEMES.reef = {
  ...THEMES.coast,
  objects: {
    ...THEMES.coast.objects,
    valve: L8_OBJ('valve', 0.5),
    archive: L8_OBJ('seal', 0.62),
  },
  background: { base: IMAGES.BG_REEF.key },
  backdrops: { abyss: IMAGES.BG_REEF.key, palace: IMAGES.BG_REEF.key },
};

/**
 * Nivel 3-3 (nivel 9) — El Faro del Equilibrio (paquete 09): acantilados,
 * observatorio, fosa, cementerio de barcos, ascenso y cúpula. Terreno de la
 * costa y del arrecife; espejos, núcleos y sellos con íconos del paquete 09.
 */
const L9_OBJ = (frame, scale = 1, origin = [0.5, 1]) => ({ atlas: ATLASES.L9_OBJECTS.key, frame, scale, origin });
THEMES.lighthouse = {
  ...THEMES.reef,
  objects: {
    ...THEMES.reef.objects,
    mirror: L9_OBJ('icon_mirror', 0.5),
    lightCore: L9_OBJ('icon_core', 0.55),
    beacon: L9_OBJ('icon_seal', 0.62),
  },
  background: { base: IMAGES.BG_LIGHTHOUSE.key },
  backdrops: {
    observatory: IMAGES.BG_LIGHTHOUSE.key, trench: IMAGES.BG_LIGHTHOUSE.key, graveyard: IMAGES.BG_LIGHTHOUSE.key,
    ascent: IMAGES.BG_LIGHTHOUSE.key, dome: IMAGES.BG_LIGHTHOUSE.key,
  },
};

/**
 * Nivel 4-1 (nivel 10) — La Ascensión de los Titanes (paquete 10): nieve,
 * roca de cristal, hielo y reactor. Bloques pesados, placas pesadas,
 * vagonetas y cristales con objetos del paquete 10.
 */
const L10_OBJ = (frame, scale = 1, origin = [0.5, 1]) => ({ atlas: ATLASES.L10_OBJECTS.key, frame, scale, origin });
THEMES.crystal = {
  ...THEMES.forest,
  objects: {
    ...THEMES.forest.objects,
    checkpoint: L10_OBJ('pedestal_glow', 0.42),
    lever: L10_OBJ('pillar_small', 0.5),
    door: L10_OBJ('door_crystal', 0.55),
    lock: L10_OBJ('key_crystal', 0.35, [0.5, 0.5]),
    sign: L10_OBJ('sign_flag', 0.45),
    goal: L10_OBJ('portal', 0.5),
    conductor: L10_OBJ('pillar', 0.42),
    reactor: L10_OBJ('pedestal', 0.45),
    crystalCluster: L10_OBJ('cluster_a', 0.3),
    crystalReinforced: L10_OBJ('cluster_b', 0.32),
    heavyPlate: L10_OBJ('plate_heavy', 0.7),
    heavyPlateOn: L10_OBJ('plate_heavy_on', 0.7),
    heavyBlock: L10_OBJ('block_rune', 0.72),
    cart: L10_OBJ('cart_crystal', 0.55),
  },
  tiles: {
    snow: IMAGES.TERRAIN_SNOW.key,
    crystalrock: IMAGES.TERRAIN_CRYSTALROCK.key,
    ice: IMAGES.TERRAIN_ICE.key,
    crystal: IMAGES.TERRAIN_CRYSTAL.key,
    reactor: IMAGES.TERRAIN_REACTOR.key,
  },
  tops: {
    snow: IMAGES.TERRAIN_SNOW_TOP.key,
    crystalrock: IMAGES.TERRAIN_CRYSTALROCK_TOP.key,
    ice: IMAGES.TERRAIN_ICE_TOP.key,
  },
  hazards: {},
  background: { base: IMAGES.BG_CRYSTAL.key },
  backdrops: { village: IMAGES.BG_CRYSTAL.key, mines: IMAGES.BG_CRYSTAL.key, islands: IMAGES.BG_CRYSTAL.key, reactor: IMAGES.BG_CRYSTAL.key, sanctuary: IMAGES.BG_CRYSTAL.key },
};
export const LEVEL_THEMES = Object.freeze(THEMES);

/**
 * Efectos animados (tiras de 6 cuadros del paquete 05). Las animaciones se
 * registran en core/AnimationRegistry (`fx-<id>`).
 */
export const FX_ANIMATIONS = Object.freeze({
  shield: { atlas: ATLASES.L5_OBJECTS.key, prefix: 'shield_', frames: 6, fps: 12, repeat: 0 },
  reflect: { atlas: ATLASES.L5_OBJECTS.key, prefix: 'reflect_', frames: 6, fps: 12, repeat: 0 },
  wind: { atlas: ATLASES.L5_OBJECTS.key, prefix: 'wind_', frames: 6, fps: 10, repeat: -1 },
  conductor: { atlas: ATLASES.L5_OBJECTS.key, prefix: 'conductor_', frames: 6, fps: 8, repeat: -1 },
  // Paquete 06 (los tiempos de daño los decide el juego, no los fps).
  corePulse: { atlas: ATLASES.L6_OBJECTS.key, prefix: 'core_pulse_', frames: 6, fps: 8, repeat: -1 },
  purify: { atlas: ATLASES.L6_OBJECTS.key, prefix: 'purify_', frames: 6, fps: 10, repeat: 0 },
  shockwave: { atlas: ATLASES.L6_OBJECTS.key, prefix: 'shockwave_', frames: 6, fps: 12, repeat: 0 },
  rootWarning: { atlas: ATLASES.L6_OBJECTS.key, prefix: 'root_warning_', frames: 6, fps: 10, repeat: -1 },
  rootStrike: { atlas: ATLASES.L6_OBJECTS.key, prefix: 'root_strike_', frames: 6, fps: 12, repeat: 0 },
  corruptionOrb: { atlas: ATLASES.L6_OBJECTS.key, prefix: 'corruption_orb_', frames: 6, fps: 10, repeat: -1 },
  // Paquete 07: tiras 6×128 a 12 fps (sugerido por el paquete).
  wave: { atlas: ATLASES.L7_OBJECTS.key, prefix: 'wave_', frames: 6, fps: 8, repeat: -1 },
  splash: { atlas: ATLASES.L7_OBJECTS.key, prefix: 'splash_', frames: 6, fps: 12, repeat: 0 },
  bubbles: { atlas: ATLASES.L7_OBJECTS.key, prefix: 'bubbles_', frames: 6, fps: 10, repeat: -1 },
  coralWarning: { atlas: ATLASES.L7_OBJECTS.key, prefix: 'coral_warning_', frames: 6, fps: 12, repeat: -1 },
  current: { atlas: ATLASES.L7_OBJECTS.key, prefix: 'current_', frames: 6, fps: 12, repeat: -1 },
  hook: { atlas: ATLASES.L7_OBJECTS.key, prefix: 'hook_', frames: 6, fps: 18, repeat: 0 },
  mark: { atlas: ATLASES.L7_OBJECTS.key, prefix: 'mark_', frames: 6, fps: 12, repeat: -1 },
  prismPulse: { atlas: ATLASES.L7_OBJECTS.key, prefix: 'prism_pulse_', frames: 6, fps: 10, repeat: -1 },
  scan: { atlas: ATLASES.L7_OBJECTS.key, prefix: 'scan_', frames: 6, fps: 12, repeat: 0 },
  shieldReflect: { atlas: ATLASES.L7_OBJECTS.key, prefix: 'shield_reflect_', frames: 6, fps: 12, repeat: 0 },
  // Paquete 08
  seaCurrent: { atlas: ATLASES.L8_OBJECTS.key, prefix: 'current_', frames: 6, fps: 12, repeat: -1 },
  seaBubbles: { atlas: ATLASES.L8_OBJECTS.key, prefix: 'bubbles_', frames: 6, fps: 10, repeat: -1 },
  dashTrail: { atlas: ATLASES.L8_OBJECTS.key, prefix: 'dash_', frames: 6, fps: 20, repeat: 0 },
  parry: { atlas: ATLASES.L8_OBJECTS.key, prefix: 'parry_', frames: 6, fps: 16, repeat: 0 },
  pressureWarning: { atlas: ATLASES.L8_OBJECTS.key, prefix: 'pressure_warning_', frames: 6, fps: 10, repeat: -1 },
  sealPulse: { atlas: ATLASES.L8_OBJECTS.key, prefix: 'seal_pulse_', frames: 6, fps: 10, repeat: -1 },
  comboSlash: { atlas: ATLASES.L8_OBJECTS.key, prefix: 'slash_', frames: 6, fps: 20, repeat: 0 },
  tailWarning: { atlas: ATLASES.L8_OBJECTS.key, prefix: 'tail_warning_', frames: 6, fps: 12, repeat: -1 },
  // Paquete 09 (10 fps sugeridos; los tiempos de daño los decide el juego)
  // `box`: parte visible de TODOS los cuadros (128 px) [x0, y0, x1, y1]; StormSystem la ajusta al peligro.
  stormWarning: { atlas: ATLASES.L9_OBJECTS.key, prefix: 'warning_', frames: 6, fps: 10, repeat: -1, box: [12, 72, 118, 106] },
  lightning: { atlas: ATLASES.L9_OBJECTS.key, prefix: 'lightning_', frames: 6, fps: 14, repeat: 0, box: [40, 2, 84, 124] },
  tidalWave: { atlas: ATLASES.L9_OBJECTS.key, prefix: 'wave_', frames: 6, fps: 10, repeat: -1, box: [4, 34, 124, 94] },
  tidalSplash: { atlas: ATLASES.L9_OBJECTS.key, prefix: 'splash_', frames: 6, fps: 12, repeat: 0 },
  lightBeam: { atlas: ATLASES.L9_OBJECTS.key, prefix: 'beam_', frames: 6, fps: 12, repeat: -1 },
  lightCore: { atlas: ATLASES.L9_OBJECTS.key, prefix: 'core_', frames: 6, fps: 10, repeat: -1 },
  healAura: { atlas: ATLASES.L9_OBJECTS.key, prefix: 'heal_', frames: 6, fps: 10, repeat: 0 },
  spiritBarrier: { atlas: ATLASES.L9_OBJECTS.key, prefix: 'barrier_', frames: 6, fps: 10, repeat: -1 },
  purifyAura: { atlas: ATLASES.L9_OBJECTS.key, prefix: 'purify_', frames: 6, fps: 10, repeat: 0 },
  revive: { atlas: ATLASES.L9_OBJECTS.key, prefix: 'revive_', frames: 6, fps: 10, repeat: 0 },
  // Paquete 10 (los cuadros vienen de la lámina de efectos: sólo las partes de efecto)
  seismicWave: { atlas: ATLASES.L10_OBJECTS.key, prefix: 'quake_', frames: 3, fps: 12, repeat: 0 },
  hammerImpact: { atlas: ATLASES.L10_OBJECTS.key, prefix: 'impact_', frames: 3, fps: 12, repeat: 0 },
  crystalBreak: { atlas: ATLASES.L10_OBJECTS.key, prefix: 'crystalBreak_', frames: 3, fps: 10, repeat: 0 },
  prismSwirl: { atlas: ATLASES.L10_OBJECTS.key, prefix: 'prismSwirl_', frames: 3, fps: 10, repeat: 0 },
  cloneRing: { atlas: ATLASES.L10_OBJECTS.key, prefix: 'cloneRing_', frames: 2, fps: 6, repeat: -1 },
  iceWave: { atlas: ATLASES.L10_OBJECTS.key, prefix: 'iceWave_', frames: 3, fps: 10, repeat: 0 },
  crystalSpikes: { atlas: ATLASES.L10_OBJECTS.key, prefix: 'crystalSpikes_', frames: 3, fps: 10, repeat: 0 },
  prismPillar: { atlas: ATLASES.L10_OBJECTS.key, prefix: 'prismPillar_', frames: 1, fps: 1, repeat: -1 },
});

/** Arte de un objeto de nivel: el del tema si está cargado; si no, el base. */
export function objectArt(scene, themeId, id) {
  const themed = LEVEL_THEMES[themeId]?.objects?.[id];
  if (themed && hasArt(scene, themed.atlas, themed.frame)) return themed;
  return LEVEL_OBJECT_ART[id] ?? null;
}

/** Coleccionables del paquete 02 (si cargaron): llaves de 3 colores y monedas. */
export const L2_COLLECTIBLE_ART = Object.freeze({
  coin: { atlas: ATLASES.L2_OBJECTS.key, frame: 'coin', height: 8, color: 0xffd84a },
  key: {
    gold: { atlas: ATLASES.L2_OBJECTS.key, frame: 'key_gold', height: 12, color: 0xffd84a },
    rose: { atlas: ATLASES.L2_OBJECTS.key, frame: 'key_rose', height: 12, color: 0xff8ab0 },
    sky: { atlas: ATLASES.L2_OBJECTS.key, frame: 'key_sky', height: 12, color: 0x8ad0ff },
  },
  rescue: { atlas: ATLASES.L2_OBJECTS.key, frame: 'cage', height: 22, color: 0xc8a070 },
  /** Paquete 03: engranajes del molino y la Esmeralda de la Vida. */
  gear: { atlas: ATLASES.L3_OBJECTS.key, frame: 'gear_bronze', height: 12, color: 0xd9a040 },
  /** Gema del paquete 02 recoloreada a verde (scripts/art/prepare-level3.mjs). */
  emerald: { atlas: ATLASES.L3_OBJECTS.key, frame: 'emerald', height: 16, color: 0x5fe08a },
  /** Paquete 04: cristal espiritual del Sendero Encantado. */
  crystal: { atlas: ATLASES.L4_OBJECTS.key, frame: 'spirit_crystal', height: 16, color: 0x8ef0ff },
  /** Paquete 05: núcleo de la tormenta (cuadro del efecto conductor). */
  stormCore: { atlas: ATLASES.L5_OBJECTS.key, frame: 'conductor_0', height: 18, color: 0x9ffcff },
  /** Paquete 06: semilla ancestral y Fragmento del Equilibrio (2.º fragmento de la Gran Huella). */
  ancientSeed: { atlas: ATLASES.L6_OBJECTS.key, frame: 'ancient_seed', height: 12, color: 0xffe066 },
  balanceFragment: { atlas: ATLASES.L6_OBJECTS.key, frame: 'balance_fragment', height: 18, color: 0xffb347 },
  /** Paquete 07: tesoro del capitán (cofre dorado, coleccionable opcional). */
  captainTreasure: { atlas: ATLASES.ITEMS.key, frame: 'chest_closed', height: 17, color: 0xffd84a },
  /** Paquete 08: sellos oceánicos y la Llave del Faro. */
  oceanSeal: { atlas: ATLASES.L8_OBJECTS.key, frame: 'seal', height: 14, color: 0x6fe0ff },
  lighthouseKey: { atlas: ATLASES.L8_OBJECTS.key, frame: 'lighthouse_key', height: 16, color: 0xffd84a },
  /** Paquete 09: Fragmento de las Mareas (3.º fragmento de la Gran Huella). */
  tideFragment: { atlas: ATLASES.L9_OBJECTS.key, frame: 'icon_fragment', height: 18, color: 0x8ef0ff },
  /** Paquete 10: Sello del Titán (recompensa del capítulo) y fragmento rúnico (misión opcional). */
  titanSeal: { atlas: ATLASES.L10_OBJECTS.key, frame: 'titan_seal', height: 20, color: 0xd8b0ff },
  runeShard: { atlas: ATLASES.L10_OBJECTS.key, frame: 'fx_gem', height: 11, color: 0xc8a8ff },
});

/** Íconos de armas (atlas de objetos del paquete 03). */
export const WEAPON_ART = Object.freeze({
  hammer: 'weapon_hammer', daggers: 'weapon_daggers', crossbow: 'weapon_crossbow', shield: 'weapon_shield',
  sword: 'weapon_sword', orbs: 'weapon_orbs', claws: 'weapon_claws',
});
