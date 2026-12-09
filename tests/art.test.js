import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { CHARACTER_ORDER } from '../src/data/characters.js';
import { PET_ART, PET_FRAME_ORIGIN } from '../src/data/art/petArt.js';
import {
  ATLASES, IMAGES, TILE_ART, LEVEL_OBJECT_ART, LEVEL_THEMES, L2_COLLECTIBLE_ART, JSON_FILES, petAtlas,
} from '../src/data/art/artAssets.js';
import { LEVEL_DECOR } from '../src/data/levels/index.js';

/**
 * Coherencia entre los datos de arte (src/data/art) y lo que genera
 * `npm run art` (public/assets/art). Evita claves o cuadros inexistentes.
 */
const pub = (path) => `public/${path}`;
const framesOf = (json) => Object.keys(JSON.parse(readFileSync(pub(json), 'utf8')).frames);
const manifest = JSON.parse(readFileSync('public/assets/art/art-manifest.json', 'utf8'));

describe('arte de las mascotas', () => {
  it('hay atlas para las 7 mascotas', () => {
    CHARACTER_ORDER.forEach((id) => {
      const atlas = petAtlas(id);
      expect(existsSync(pub(atlas.image)), atlas.image).toBe(true);
      expect(existsSync(pub(atlas.json)), atlas.json).toBe(true);
    });
  });

  it('cada animación usa cuadros que existen en su atlas', () => {
    CHARACTER_ORDER.forEach((id) => {
      const frames = framesOf(petAtlas(id).json);
      Object.entries(PET_ART[id].animations).forEach(([state, anim]) => {
        anim.frames.forEach((f) => expect(frames, `${id}/${state}/${f}`).toContain(f));
      });
    });
  });

  it('todos los cuadros de una mascota tienen el mismo tamaño (ancla estable)', () => {
    CHARACTER_ORDER.forEach((id) => {
      const { frames } = JSON.parse(readFileSync(pub(petAtlas(id).json), 'utf8'));
      const sizes = new Set(Object.values(frames).map((f) => `${f.frame.w}x${f.frame.h}`));
      expect(sizes.size, id).toBe(1);
    });
  });

  it('el origen (línea de patas) coincide con el manifiesto generado', () => {
    CHARACTER_ORDER.forEach((id) => {
      expect(PET_FRAME_ORIGIN[id], id).toBeCloseTo(manifest.pets[id].origin.y, 3);
    });
  });

  it('hay retrato y pose grande de cada mascota', () => {
    const hi = framesOf(ATLASES.PETS_HI.json);
    CHARACTER_ORDER.forEach((id) => {
      expect(hi).toContain(`${id}_portrait`);
      expect(hi).toContain(PET_ART[id].hiFrame('idle_0'));
    });
  });
});

describe('arte del mundo y la interfaz', () => {
  it('existen las imágenes sueltas (fondos y terreno)', () => {
    Object.values(IMAGES).forEach(({ path }) => expect(existsSync(pub(path)), path).toBe(true));
    Object.values(TILE_ART).forEach((key) => {
      expect(Object.values(IMAGES).some((img) => img.key === key), key).toBe(true);
    });
  });

  it('los objetos del nivel apuntan a cuadros existentes', () => {
    Object.entries(LEVEL_OBJECT_ART).forEach(([name, { atlas, frame }]) => {
      const def = Object.values(ATLASES).find((a) => a.key === atlas);
      expect(def, name).toBeTruthy();
      expect(framesOf(def.json), name).toContain(frame);
    });
  });

  it('la decoración usa props existentes (paquete 1, 02, 03, 04, 05, 06 o 10)', () => {
    const props = framesOf(ATLASES.PROPS.json);
    const objects = framesOf(ATLASES.L2_OBJECTS.json);
    const sets = { l3: framesOf(ATLASES.L3_OBJECTS.json), l4: framesOf(ATLASES.L4_OBJECTS.json), l5: framesOf(ATLASES.L5_OBJECTS.json), l6: framesOf(ATLASES.L6_OBJECTS.json), l10: framesOf(ATLASES.L10_OBJECTS.json) };
    Object.values(LEVEL_DECOR).flat().forEach(({ prop, obj, set }) => {
      if (obj) expect(sets[set] ?? objects, obj).toContain(obj);
      else expect(props, prop).toContain(prop);
    });
  });

  it('paquete 02: temas y coleccionables apuntan a cuadros existentes', () => {
    const objects = framesOf(ATLASES.L2_OBJECTS.json);
    Object.values(LEVEL_THEMES.garden.objects).forEach(({ frame }) => expect(objects, frame).toContain(frame));
    Object.values(LEVEL_THEMES.garden.tiles).forEach((key) => {
      expect(Object.values(IMAGES).some((img) => img.key === key), key).toBe(true);
    });
    expect(objects).toContain(L2_COLLECTIBLE_ART.coin.frame);
    Object.values(L2_COLLECTIBLE_ART.key).forEach(({ frame }) => expect(objects).toContain(frame));
    ['seed', 'seed_burst', 'root_0', 'root_5'].forEach((f) => expect(objects).toContain(f));
  });

  it('paquete 02: el jefe tiene todas sus poses y el manifiesto registra lo reescalado', () => {
    expect(framesOf(ATLASES.L2_BOSS.json).sort()).toEqual(
      ['flower_attack', 'flower_defeat_0', 'flower_defeat_1', 'flower_hurt', 'flower_idle', 'flower_summon', 'flower_windup'],
    );
    const manifest = JSON.parse(readFileSync(`public/${JSON_FILES.L2_MANIFEST.path}`, 'utf8'));
    expect(manifest.upscaled.length).toBeGreaterThan(0);
    expect(Object.keys(manifest.enemies).sort()).toEqual(['bee', 'crow', 'mole', 'slime']);
  });

  it('la interfaz no incluye retratos genéricos de la hoja (perro/conejo/pájaro)', () => {
    const ui = framesOf(ATLASES.UI.json);
    ['heart_full', 'heart_empty', 'frame_portrait', 'slot', 'panel_board', 'btn_play'].forEach((f) => expect(ui).toContain(f));
    expect(ui.some((f) => /corgi|rabbit|bird|bunny/.test(f))).toBe(false);
  });

  it('enemigos (4×12) y jefe (6×6) completos para la galería', () => {
    expect(framesOf(ATLASES.ENEMIES.json)).toHaveLength(48);
    expect(framesOf(ATLASES.BOSS.json)).toHaveLength(36);
  });
});
