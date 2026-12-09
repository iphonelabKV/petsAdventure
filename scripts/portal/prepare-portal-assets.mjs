/**
 * Prepara las imágenes del portal a partir del arte YA integrado en el juego
 * (public/assets) y de las capturas reales (docs/capturas). No usa láminas
 * originales ni fotografías: sólo recortes de atlas de producción. Los
 * enemigos con retrato propio (`portrait_<tipo>` en PORTRAIT_ATLASES, recortado
 * por el script de arte de su paquete) usan ese retrato en el bestiario.
 *
 *   npm run portal:assets
 *
 * Salida (se versiona, como el arte del juego):
 *   public/portal/img/pets/<id>-portrait.webp · <id>-pose.webp
 *   public/portal/img/bestiary/<tipo>.webp
 *   public/portal/img/weapons/<arma>.webp
 *   public/portal/img/ui/*.webp
 *   public/portal/img/og-image.jpg            (1200×630, Open Graph)
 *   public/favicon-32.png · public/apple-touch-icon.png
 *   public/portal/gallery/<id>.webp · <id>-thumb.webp
 *
 * Los recursos definitivos del paquete PATARIA_WEB_PORTAL reemplazan a estos
 * con el mismo nombre (ver docs/PORTAL.md).
 */
import sharp from 'sharp';
import { readFile, mkdir, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ATLASES, ENEMY_PACKS, IMAGES } from '../../src/data/art/artAssets.js';
import { CHARACTER_ORDER } from '../../src/data/characters.js';
import { ENEMY_TYPES, BOSS_TYPES } from '../../src/data/enemies/enemyTypes.js';
import { WEAPONS } from '../../src/data/weapons.js';
import { GALLERY } from '../../portal/content/gallery.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PUB = join(ROOT, 'public');
const OUT = join(PUB, 'portal');
const WEBP = { quality: 90, alphaQuality: 100, effort: 6 };
const atlasCache = new Map();
/** Retratos de enemigos fuera del juego (el juego no los carga). */
const PORTRAIT_ATLASES = [
  { image: 'assets/world4/level10/portraits.png', json: 'assets/world4/level10/portraits.json' },
];

async function atlas(def) {
  if (!atlasCache.has(def.json)) {
    const json = JSON.parse(await readFile(join(PUB, def.json), 'utf8'));
    atlasCache.set(def.json, { json, image: join(PUB, def.image) });
  }
  return atlasCache.get(def.json);
}

/** Recorta un cuadro de un atlas (con nombres alternativos) y lo guarda. */
async function frameTo(def, names, out, { maxSide = null } = {}) {
  const { json, image } = await atlas(def);
  const name = names.find((n) => json.frames[n]);
  if (!name) throw new Error(`Sin cuadro ${names.join(' | ')} en ${def.json}`);
  const { x, y, w, h } = json.frames[name].frame;
  await mkdir(dirname(out), { recursive: true });
  let img = sharp(image).extract({ left: x, top: y, width: w, height: h });
  if (maxSide && Math.max(w, h) > maxSide) img = img.resize({ width: w >= h ? maxSide : null, height: h > w ? maxSide : null, kernel: 'lanczos3' });
  await img.webp(WEBP).toFile(out);
  return out;
}


async function main() {
  const written = [];
  // Mascotas: retrato (120 px) y pose grande, del atlas Full HD.
  for (const id of CHARACTER_ORDER) {
    written.push(await frameTo(ATLASES.PETS_HI, [`${id}_portrait`], join(OUT, 'img/pets', `${id}-portrait.webp`)));
    written.push(await frameTo(ATLASES.PETS_HI, [`${id}_hi_idle_0`], join(OUT, 'img/pets', `${id}-pose.webp`)));
  }
  // Enemigos: primer cuadro de su animación idle.
  for (const [id, type] of Object.entries(ENEMY_TYPES)) {
    const idle = type.anims?.idle?.frames ?? [];
    const names = [...idle.map((f) => `${id}_${f}`), `${id}_idle_0`, `${id}_idle`];
    let def = ENEMY_PACKS[type.pack ?? 'l2'].atlas;
    for (const p of PORTRAIT_ATLASES) {
      if ((await atlas(p)).json.frames[`portrait_${id}`]) { def = p; names.unshift(`portrait_${id}`); break; }
    }
    const { json } = await atlas(def);
    const fallback = Object.keys(json.frames).find((n) => n.startsWith(`${id}_`));
    written.push(await frameTo(def, [...names, fallback].filter(Boolean), join(OUT, 'img/bestiary', `${id}.webp`), { maxSide: 260 }));
  }
  // Jefes y minijefes construidos (todos deben tener su cuadro: si falta, el script falla).
  const bossFrames = {
    devouringFlower: [ATLASES.L2_BOSS, ['flower_idle']],
    scarecrow: [ATLASES.BOSS, ['scarecrow_idle_0']],
    mysticStag: [ATLASES.L4_BOSS, ['stag_idle']],
    liria: [ATLASES.L5_BOSS, ['liria_idle_0']],
    rootGuardian: [ATLASES.L6_BOSS, ['guardian_idle']],
    krakor: [ATLASES.L7_BOSS, ['krakor_idle']],
    abyssara: [ATLASES.L8_BOSS, ['abyssara_idle']],
    leviathor: [ATLASES.L9_BOSS, ['leviathor_idle']],
    crystalPoodle: [ATLASES.L10_BOSS, ['poodle_idle']],
  };
  for (const id of Object.keys(BOSS_TYPES)) {
    if (!bossFrames[id]) throw new Error(`Falta el cuadro del jefe ${id} en bossFrames`);
    const [def, names] = bossFrames[id];
    written.push(await frameTo(def, names, join(OUT, 'img/bestiary', `${id}.webp`), { maxSide: 320 }));
  }
  // Armas e íconos.
  for (const id of Object.keys(WEAPONS)) {
    written.push(await frameTo(ATLASES.L3_OBJECTS, [`weapon_${id}`], join(OUT, 'img/weapons', `${id}.webp`)));
  }
  for (const [frame, name] of [['divider_paw', 'divider'], ['icon_paw', 'paw'], ['icon_coin', 'coin'], ['icon_flag', 'flag'], ['icon_chest', 'chest'], ['heart_full', 'heart']]) {
    written.push(await frameTo(ATLASES.UI, [frame], join(OUT, 'img/ui', `${name}.webp`)));
  }
  written.push(await frameTo(ATLASES.L3_OBJECTS, ['emerald'], join(OUT, 'img/ui', 'emerald.webp')));
  written.push(await frameTo(ATLASES.L6_OBJECTS, ['balance_fragment'], join(OUT, 'img/ui', 'balance-fragment.webp')));
  written.push(await frameTo(ATLASES.L9_OBJECTS, ['icon_fragment'], join(OUT, 'img/ui', 'tide-fragment.webp')));

  // Favicon: huella de la interfaz.
  const { json: ui, image: uiImage } = await atlas(ATLASES.UI);
  const paw = ui.frames.icon_paw.frame;
  const pawImg = () => sharp(uiImage).extract({ left: paw.x, top: paw.y, width: paw.w, height: paw.h });
  await pawImg().resize(32, 32, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(join(PUB, 'favicon-32.png'));
  await pawImg().resize(150, 150, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .extend({ top: 15, bottom: 15, left: 15, right: 15, background: { r: 43, g: 26, b: 16, alpha: 1 } })
    .flatten({ background: '#2b1a10' }).png().toFile(join(PUB, 'apple-touch-icon.png'));
  written.push(join(PUB, 'favicon-32.png'), join(PUB, 'apple-touch-icon.png'));

  // Open Graph: portada del menú + título (fuente del sistema; provisorio).
  const title = Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140b06" stop-opacity="0"/><stop offset="1" stop-color="#140b06" stop-opacity="0.85"/></linearGradient></defs>
    <rect x="0" y="330" width="1200" height="300" fill="url(#g)"/>
    <text x="600" y="520" text-anchor="middle" font-family="DejaVu Serif, serif" font-weight="bold" font-size="92" fill="#ffe6a8" stroke="#3b2414" stroke-width="6" paint-order="stroke">Salchilandia</text>
    <text x="600" y="580" text-anchor="middle" font-family="DejaVu Serif, serif" font-size="38" fill="#fff7e6" stroke="#3b2414" stroke-width="4" paint-order="stroke">El Reino de las Huellas</text>
  </svg>`);
  await mkdir(join(OUT, 'img'), { recursive: true });
  await sharp(join(PUB, IMAGES.BG_MENU?.path ?? 'assets/art/world1/bg-villa-patitas-menu.webp'))
    .resize(1200, 630, { fit: 'cover', position: 'attention' })
    .composite([{ input: title }]).jpeg({ quality: 86, mozjpeg: true }).toFile(join(OUT, 'img/og-image.jpg'));
  written.push(join(OUT, 'img/og-image.jpg'));

  // Galería: capturas reales → webp grande + miniatura.
  for (const item of GALLERY) {
    const src = join(ROOT, item.source);
    await mkdir(join(OUT, 'gallery'), { recursive: true });
    await sharp(src).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 82, effort: 6 }).toFile(join(OUT, 'gallery', `${item.id}.webp`));
    await sharp(src).resize({ width: 480 }).webp({ quality: 74, effort: 6 }).toFile(join(OUT, 'gallery', `${item.id}-thumb.webp`));
    written.push(join(OUT, 'gallery', `${item.id}.webp`));
  }

  let bytes = 0;
  for (const f of written) bytes += (await stat(f)).size;
  console.log(`Portal: ${written.length} imágenes principales (${(bytes / 1024).toFixed(0)} KiB, sin contar miniaturas).`);
}

main().catch((err) => { console.error(err); process.exit(1); });
