/**
 * Preparación reproducible del arte del paquete 07 (Mundo 3 · Nivel 7 —
 * El naufragio de las almas) → public/assets/world3/level7/.
 *
 *   npm run art:level7      (también lo corre `npm run art`)
 *
 * Fuentes (PATARIA_LEVEL_07/README.md y docs/IMPLEMENTACION.md):
 *  - enemies/*_review.png: UNA pose RGBA por especie (no son ciclos). Se toma
 *    el componente principal (descarta los rótulos de la lámina) y se
 *    normaliza a celda con pivote de pies.
 *  - boss/krakor_pose_{1,2,3}_review.png: tres poses de Krakor (sin rótulos).
 *  - fx/*.png: diez tiras RGBA 6×128 → cuadros `<fx>_<n>`.
 *  - ui/*.png: seis íconos 96×96 (sello, prisma, ancla, estados del compañero).
 *  - backgrounds/costa.png (1672×941): único fondo de calidad; las demás vistas
 *    del paquete son recortes chicos de referencia y NO se usan como fondos.
 *  - Terreno: el paquete no trae tiles limpios. Se recolorean los tiles
 *    modulares del bosque (paquete 04) con paleta marina (pendiente: tiles nativos).
 * `references/` (pósteres y láminas) no se copia al repositorio ni a dist.
 */
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { loadRGBA, crop } from './lib.mjs';
import { cut, normalizeImages, writeAtlas as writeAtlasTo } from './sheet.mjs';

const SRC = 'PATARIA_LEVEL_07/assets';
const OUT = 'public/assets/world3/level7';
const PUBLIC = 'assets/world3/level7';
const L4 = 'public/assets/world2/level4';
const writeAtlas = (name, entries, opts) => writeAtlasTo(OUT, PUBLIC, name, entries, opts);
const sha = async (file) => createHash('sha256').update(await readFile(file)).digest('hex');
const identity = (p) => p;

// Especie del juego ← recorte del paquete; `target`: alto en px de pantalla.
const SPECIES = [
  { id: 'coralCrab', file: 'coral_crab_review', target: 44 },
  { id: 'electricJelly', file: 'electric_jelly_review', target: 46 },
  { id: 'shadowRay', file: 'shadow_ray_review', target: 40 },
  { id: 'crystalPiranha', file: 'crystal_fish_review', target: 36 },
  { id: 'corruptTurtle', file: 'corrupt_turtle_review', target: 46 },
  { id: 'spectralSailor', file: 'spectral_sailor_review', target: 60 },
];
const KRAKOR = { idle: 'krakor_pose_1_review', walk: 'krakor_pose_2_review', rage: 'krakor_pose_3_review' };
const KRAKOR_TARGET = 168; // ≈ 56 px lógicos
const FX = ['wave', 'splash', 'bubbles', 'coral_warning', 'current', 'hook', 'mark', 'prism_pulse', 'scan', 'shield_reflect'];
const ICONS = ['seal', 'prism', 'anchor', 'companion_follow', 'companion_attack', 'companion_recover'];

await mkdir(OUT, { recursive: true });
const manifest = {
  generatedBy: 'scripts/art/prepare-level7.mjs', zoom: 3, sources: {}, atlases: {}, images: {}, enemies: {}, boss: null, objects: {}, notes: [],
};
const track = async (file) => { manifest.sources[file] = await sha(file); return file; };
/** Componente principal de una pose RGBA (quita rótulos y bordes sueltos). */
const loadPose = async (file, { trimTop = 0 } = {}) => {
  const img = await loadRGBA(await track(file));
  return cut(img, [0, trimTop, img.width, img.height - trimTop], { clean: identity });
};

// 1. Enemigos (una pose por especie)
{
  const entries = [];
  for (const sp of SPECIES) {
    const r = await normalizeImages({ idle: await loadPose(`${SRC}/enemies/${sp.file}.png`) }, sp.id, { target: sp.target, ref: 'idle' });
    entries.push(...r.entries);
    manifest.enemies[sp.id] = r.meta;
    console.log(`· ${sp.id}: celda ${r.meta.cell.w}×${r.meta.cell.h}, escala ${r.meta.scale}`);
  }
  manifest.atlases.enemies = await writeAtlas('enemies', entries);
}

// 2. Krakor (tres poses)
{
  const raw = {};
  for (const [name, file] of Object.entries(KRAKOR)) raw[name] = await loadPose(`${SRC}/boss/${file}.png`, { trimTop: 6 }); // línea del borde de la lámina
  const r = await normalizeImages(raw, 'krakor', { target: KRAKOR_TARGET, ref: 'idle' });
  manifest.boss = r.meta;
  manifest.atlases.boss = await writeAtlas('boss', r.entries);
  console.log(`· krakor: celda ${r.meta.cell.w}×${r.meta.cell.h}, escala ${r.meta.scale}`);
}

// 3. Efectos e íconos
{
  const entries = [];
  for (const name of FX) {
    const strip = await loadRGBA(await track(`${SRC}/fx/${name}.png`));
    for (let i = 0; i < 6; i++) entries.push({ name: `${name}_${i}`, img: crop(strip, { x: i * 128, y: 0, w: 128, h: 128 }) });
    manifest.objects[name] = { group: 'fx', frames: 6, size: [128, 128] };
  }
  for (const name of ICONS) {
    entries.push({ name, img: await loadRGBA(await track(`${SRC}/ui/${name}.png`)) });
    manifest.objects[name] = { group: 'icon', size: [96, 96] };
  }
  manifest.atlases.objects = await writeAtlas('objects', entries);
}

// 4. Terreno: tiles modulares del bosque (04) recoloreados con paleta marina.
{
  const recolor = [
    ['coast_sand.png', `${L4}/forest_soil.png`, { brightness: 1.35, saturation: 0.55, hue: 18 }],
    ['coast_top.png', `${L4}/forest_top.png`, { brightness: 1.05, saturation: 1.1, hue: 150 }],
    ['coast_reef.png', `${L4}/forest_ruin.png`, { brightness: 0.95, saturation: 1.2, hue: 175 }],
  ];
  for (const [name, file, mod] of recolor) {
    await sharp(await track(file)).modulate(mod).png({ compressionLevel: 9, adaptiveFiltering: true, palette: false }).toFile(`${OUT}/${name}`);
    manifest.images[name.replace('.png', '')] = { path: `${PUBLIC}/${name}`, from: file };
  }
  manifest.notes.push('Terreno: tiles del bosque (paquete 04) recoloreados. Pendiente: tiles nativos de costa, muelle y gruta.');
}

// 5. Fondo (arte original 1672×941; se agranda ×1,155 sin deformar)
const COSTA = await track(`${SRC}/backgrounds/costa.png`);
await sharp(COSTA).resize(1932, 1087, { kernel: 'lanczos3' }).modulate({ brightness: 0.82 }).webp({ quality: 86 }).toFile(`${OUT}/bg_coast.webp`);
manifest.images.bg_coast = { path: `${PUBLIC}/bg_coast.webp`, size: [1932, 1087], upscale: 1.155 };
manifest.notes.push('Gruta, templo y abismo usan el mismo fondo teñido: las vistas del paquete son referencias de baja resolución.');

// 6. Escenas (1672×941): sólo fondo sin texto + retratos verdaderos (pose del juego).
{
  const W = 1672;
  const H = 941;
  const PETS = ['alma', 'zulu', 'lilo', 'paloma', 'jumperWireEstanito', 'manchis', 'poli'];
  const pets = await Promise.all(PETS.map(async (id) => sharp(await track(`public/portal/img/pets/${id}-pose.webp`)).png().toBuffer()));
  const fog = Buffer.from(`<svg width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0.55" stop-color="#06101e" stop-opacity="0"/><stop offset="0.85" stop-color="#06101e" stop-opacity="0.75"/>
    <stop offset="1" stop-color="#06101e" stop-opacity="0.95"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
  const glow = (color, r) => Buffer.from(`<svg width="${r * 2}" height="${r * 2}"><defs><radialGradient id="r"><stop offset="0" stop-color="${color}" stop-opacity="0.6"/>
    <stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs><circle cx="${r}" cy="${r}" r="${r}" fill="url(#r)"/></svg>`);
  async function team({ height = 250, y = H - 40, order = PETS.map((_, i) => i), flipFrom = 4 } = {}) {
    const sized = await Promise.all(order.map(async (i, k) => {
      let pipe = sharp(pets[i]).resize({ height, kernel: 'nearest' });
      if (k >= flipFrom) pipe = pipe.flop();
      const buf = await pipe.png().toBuffer();
      return { buf, width: (await sharp(buf).metadata()).width };
    }));
    const step = (W * 0.9) / sized.length;
    return [{ input: fog, top: 0, left: 0 }, ...sized.map(({ buf, width }, k) => ({
      input: buf, top: Math.round(y - height + (k % 2) * 14), left: Math.round(W * 0.05 + step * k + step / 2 - width / 2),
    }))];
  }
  const boss = JSON.parse(await readFile(`${OUT}/boss.json`, 'utf8'));
  const krakor = async (frame, height, tint = null) => {
    const f = boss.frames[`krakor_${frame}`].frame;
    let pipe = sharp(`${OUT}/boss.png`).extract({ left: f.x, top: f.y, width: f.w, height: f.h }).resize({ height, kernel: 'nearest' });
    if (tint) pipe = pipe.modulate(tint);
    const buf = await pipe.png().toBuffer();
    return { buf, width: (await sharp(buf).metadata()).width };
  };
  const bg = (mod) => sharp(COSTA).resize(W, H, { fit: 'cover', kernel: 'lanczos3' }).modulate(mod).png().toBuffer();

  // Entrada: Zulu guía al equipo hacia el naufragio (Zulu al frente).
  await sharp(await bg({ brightness: 0.9 })).composite(await team({ order: [1, 3, 4, 0, 2, 5, 6], flipFrom: 9 })).webp({ quality: 90 }).toFile(`${OUT}/cutscene_13_coast.webp`);
  // Antes del minijefe: Krakor en el abismo del prisma.
  const rage = await krakor('rage', 560, { brightness: 0.9, saturation: 1.15 });
  await sharp(await bg({ brightness: 0.42, saturation: 0.8 })).composite([
    { input: glow('#3fd6ff', 380), top: 80, left: Math.round(W / 2 - 380) },
    { input: rage.buf, top: 210, left: Math.round(W / 2 - rage.width / 2) },
  ]).webp({ quality: 90 }).toFile(`${OUT}/cutscene_14_krakor.webp`);
  // Salida: Krakor purificado indica el camino a los arrecifes.
  const calm = await krakor('idle', 330, { brightness: 1.1, saturation: 0.85 });
  await sharp(await bg({ brightness: 1.0 })).composite([
    { input: glow('#9ffcff', 280), top: 60, left: Math.round(W / 2 - 280) },
    { input: calm.buf, top: 150, left: Math.round(W / 2 - calm.width / 2) },
    ...(await team({ height: 220, order: [1, 3, 4, 0, 2, 5, 6], flipFrom: 4 })),
  ]).webp({ quality: 90 }).toFile(`${OUT}/cutscene_15_reef.webp`);
  for (const name of ['cutscene_13_coast', 'cutscene_14_krakor', 'cutscene_15_reef']) manifest.images[name] = { path: `${PUBLIC}/${name}.webp`, size: [W, H] };
}

await writeFile(`${OUT}/level7-manifest.json`, JSON.stringify(manifest, null, 2));
console.log('Listo →', OUT);
