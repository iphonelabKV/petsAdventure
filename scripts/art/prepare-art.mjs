/**
 * Preparación reproducible del arte de PATARIA_ART_PACK → public/assets/art/.
 *
 *   npm run art
 *
 * - Lee los originales (no los modifica) y genera derivados: atlas JSON de
 *   Phaser (formato "JSON Hash"), fondos reescalados y un manifiesto con
 *   tamaños, escalas, rectángulos de origen y anclas.
 * - Resolución: el juego conserva su mundo lógico de 640×360 y se presenta a
 *   1920×1080 (zoom 3). Los derivados se generan en píxeles de pantalla, así
 *   se dibujan 1:1 (escala 1/3 en el mundo) sin desenfoque.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { packAtlas, savePNG } from './lib.mjs';
import { PETS, preparePet } from './pets.mjs';
import { prepareBackground, prepareTerrain, prepareProps, prepareItems, prepareEnemies, prepareBoss } from './world.mjs';
import { prepareUi } from './ui.mjs';

const ZOOM = 3;
const TILE = 16 * ZOOM;
const SRC = 'PATARIA_ART_PACK/art_originals';
const OUT = 'public/assets/art';

async function writeAtlas(dir, name, entries, opts) {
  const { image, json } = packAtlas(entries, `${name}.png`, opts);
  await savePNG(image, `${dir}/${name}.png`);
  await writeFile(`${dir}/${name}.json`, JSON.stringify(json, null, 1));
  return { image: `${dir.replace('public/', '')}/${name}.png`, json: `${dir.replace('public/', '')}/${name}.json`, size: json.meta.size, frames: Object.keys(json.frames).length };
}

async function sha(file) {
  return createHash('sha256').update(await readFile(file)).digest('hex');
}

const manifest = { generatedBy: 'scripts/art/prepare-art.mjs', zoom: ZOOM, tilePx: TILE, sources: {}, atlases: {}, images: {}, pets: {}, enemies: {}, boss: null };
for (const d of ['pets', 'world1', 'ui']) await mkdir(`${OUT}/${d}`, { recursive: true });

// 1. Mascotas
const hiEntries = [];
for (const pet of PETS) {
  const src = `${SRC}/characters/${pet.file}`;
  manifest.sources[src] = await sha(src);
  const r = await preparePet(pet, `${SRC}/characters`, ZOOM);
  await savePNG(r.atlas.image, `${OUT}/pets/${pet.id}.png`);
  await writeFile(`${OUT}/pets/${pet.id}.json`, JSON.stringify(r.atlas.json, null, 1));
  manifest.atlases[`pet-${pet.id}`] = { image: `assets/art/pets/${pet.id}.png`, json: `assets/art/pets/${pet.id}.json`, size: r.atlas.json.meta.size, frames: 16 };
  manifest.pets[pet.id] = r.meta;
  hiEntries.push(...r.hiEntries, { name: `${pet.id}_portrait`, img: r.portrait });
  console.log(`· ${pet.id}: cuadro ${r.meta.frameSize.w}×${r.meta.frameSize.h}, escala ${r.meta.scale}`);
}
manifest.atlases['pets-hi'] = await writeAtlas(`${OUT}/pets`, 'pets_hi', hiEntries, { maxWidth: 2048 });

// 2. Fondos (derivados reescalados desde 1672×941)
for (const [key, file, opts] of [
  ['bg-villa-patitas', 'villa_patitas_open.png', { width: 2112, height: 1188, haze: { from: 0.5, opacity: 0.45, blur: 3 } }],
  ['bg-villa-patitas-menu', 'villa_patitas.png', { width: 1920, height: 1080 }],
]) {
  const src = `${SRC}/world1/backgrounds/${file}`;
  manifest.sources[src] = await sha(src);
  await prepareBackground(src, `${OUT}/world1/${key}.webp`, opts);
  manifest.images[key] = { path: `assets/art/world1/${key}.webp`, width: opts.width, height: opts.height, source: file, note: 'reescalado lanczos3 desde 1672×941' };
}

// 3. Terreno, decoración, objetos, enemigos, jefe
const terrainSrc = `${SRC}/world1/tilesets/terrain.png`;
manifest.sources[terrainSrc] = await sha(terrainSrc);
// Texturas repetibles: imágenes sueltas (TileSprite repite la textura completa).
await mkdir(`${OUT}/world1/terrain`, { recursive: true });
manifest.terrain = {};
for (const { name, img } of await prepareTerrain(terrainSrc, TILE)) {
  await savePNG(img, `${OUT}/world1/terrain/${name}.png`);
  manifest.terrain[name] = { path: `assets/art/world1/terrain/${name}.png`, width: img.width, height: img.height };
}

const propsSrc = `${SRC}/world1/props/medieval_props.png`;
manifest.sources[propsSrc] = await sha(propsSrc);
manifest.atlases.props = await writeAtlas(`${OUT}/world1`, 'props', await prepareProps(propsSrc), { maxWidth: 1024 });

const itemsSrc = `${SRC}/world1/collectibles/items.png`;
manifest.sources[itemsSrc] = await sha(itemsSrc);
manifest.atlases.items = await writeAtlas(`${OUT}/world1`, 'items', await prepareItems(itemsSrc), { maxWidth: 1024 });

const enemiesSrc = `${SRC}/world1/enemies/enemies.png`;
manifest.sources[enemiesSrc] = await sha(enemiesSrc);
const enemies = await prepareEnemies(enemiesSrc);
manifest.atlases.enemies = await writeAtlas(`${OUT}/world1`, 'enemies', enemies.entries, { maxWidth: 1024 });
manifest.enemies = enemies.meta;

const bossSrc = `${SRC}/world1/boss/scarecrow.png`;
manifest.sources[bossSrc] = await sha(bossSrc);
const boss = await prepareBoss(bossSrc);
manifest.atlases.boss = await writeAtlas(`${OUT}/world1`, 'boss', boss.entries, { maxWidth: 2048 });
manifest.boss = boss.meta;

// 4. Interfaz
const uiSrc = `${SRC}/ui/medieval_ui.png`;
manifest.sources[uiSrc] = await sha(uiSrc);
manifest.atlases.ui = await writeAtlas(`${OUT}/ui`, 'ui', await prepareUi(uiSrc), { maxWidth: 2048 });

await writeFile(`${OUT}/art-manifest.json`, JSON.stringify(manifest, null, 2));
console.log('Listo →', OUT);
