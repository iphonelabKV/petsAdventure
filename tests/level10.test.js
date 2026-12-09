import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { LEVELS, LEVEL_DECOR } from '../src/data/levels/index.js';
import { ASCENSION_TITANES as level } from '../src/data/levels/ascensionTitanes.js';
import { getMissions } from '../src/data/missions/index.js';
import { ENEMY_TYPES, BOSS_TYPES, resolveEnemy } from '../src/data/enemies/enemyTypes.js';
import { LEVEL_DIFFICULTY, resolveDifficulty } from '../src/data/progression/difficulty.js';
import { CUTSCENES } from '../src/data/cutscenes/index.js';
import { ATLASES, LEVEL_THEMES, FX_ANIMATIONS, IMAGES, L2_COLLECTIBLE_ART } from '../src/data/art/artAssets.js';
import { ITEMS } from '../src/data/items/index.js';
import { LEVEL_AUDIO, CUTSCENE_MUSIC, AUDIO_CUES } from '../src/data/audio/index.js';
import { WEAPONS, SECONDARY_WEAPONS, weaponDps, secondaryWeaponOf } from '../src/data/weapons.js';
import { phaseForRatio, splitSlots } from '../src/ai/scarecrowPatterns.js';
import {
  ICE_TRACTION, FRAGILE_MS, crystalDamage, crystalHp, stepFragile, standsOn, tractionAt, stepPush, HEAVY_PUSH_MS,
} from '../src/systems/glacierRules.js';
import { MIN_REACH, reachBeyond } from '../src/systems/meleeRules.js';

const g = level.glacier;
const solid = new Set();
const mark = ({ x, y, w, h = 1 }) => {
  for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) solid.add(`${i},${j}`);
};
level.solids.forEach(mark);
level.platforms.forEach((p) => mark({ ...p, h: 1 }));
level.movers.forEach((m) => mark({ ...m, h: 1 }));
g.fragile.forEach((f) => mark({ ...f, h: 1 }));
g.heavyBlocks.forEach(mark);
const walls = new Set();
g.crystals.forEach(({ x, y, w, h }) => { for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) walls.add(`${i},${j}`); });
const supported = (x, y) => solid.has(`${x},${y + 1}`);
const items = level.collectibles;
const byKind = (kind) => items.filter((i) => i.kind === kind);
const frames = (json) => new Set(Object.keys(JSON.parse(readFileSync(`public/${json}`, 'utf8')).frames));
const L10_SPECIES = ['crystalWolf', 'glacierScorpion', 'spectralEagle', 'armoredYeti', 'prismElemental', 'ancientSentinel'];

describe('Nivel 10 (Mundo 4 · 1) — La Ascensión de los Titanes', () => {
  it('registrado con decoración, escenas, audio y tema crystal', () => {
    expect(LEVELS[level.id]).toBe(level);
    expect(LEVEL_DECOR[level.id].length).toBeGreaterThan(15);
    expect(level.artTheme).toBe('crystal');
    ['intro_4_1', 'before_poodle_4_1', 'after_4_1'].forEach((id) => expect(CUTSCENES[id]?.imageKey, id).toBeTruthy());
    ['before_poodle_4_1', 'after_4_1'].forEach((id) => expect(CUTSCENE_MUSIC[id], id).toBeTruthy());
    expect(LEVEL_AUDIO['world4-level1']).toMatchObject({ music: 'montanas_cristal', boss: 'boss_4', steps: 'ice' });
    ['crystalHit', 'crystalBreak', 'iceCrack', 'heavyPush', 'heavyPlate', 'seismic', 'dive', 'armorBreak', 'bossIllusion']
      .forEach((c) => expect(AUDIO_CUES[c]?.throttleMs, c).toBeGreaterThan(0));
    expect(CUTSCENES.after_4_1.pages.some((p) => p.text.includes('Laberinto de Cristal'))).toBe(true);
  });

  it('misiones: portón, reactor, caniche y Sello del Titán (no es un fragmento)', () => {
    const m = getMissions('world4-level1');
    expect(m.main.map((x) => x.target)).toEqual(['villageLever', 'reactorCore', 'boss:crystalPoodle', 'titanSeal']);
    expect(m.main[0].count).toBe(level.levers.filter((l) => l.missionTarget === 'villageLever').length);
    expect(m.main[1].count).toBe(level.levers.filter((l) => l.missionTarget === 'reactorCore').length);
    expect(m.completionReward.items).toEqual({ titanSeal: 1 });
    expect(ITEMS.titanSeal.name).toBe('Sello del Titán');
    const sec = Object.fromEntries(m.secondary.map((s) => [s.id, s]));
    expect(sec.rescues.count).toBe(byKind('rescue').length);
    expect(sec.goldenPaws.count).toBe(byKind('goldenPaw').length);
    expect(sec.runeShards.count).toBe(byKind('runeShard').length);
    expect(sec.secrets.count).toBe(level.secrets.length);
    expect(byKind('coin').length).toBeGreaterThanOrEqual(sec.coins.count);
    expect(byKind('titanSeal')).toHaveLength(1);
    expect(byKind('titanSeal')[0].appearsOn).toBe('boss');
  });

  it('ids únicos y referencias válidas (rejas, vagonetas, placas)', () => {
    const ids = [...items, ...level.levers, ...level.enemies, ...level.gates, ...level.movers, ...g.crystals, ...g.fragile, ...g.heavyBlocks, ...g.heavyPlates].map((o) => o.id);
    expect(new Set(ids).size).toBe(ids.length);
    const gates = new Set(level.gates.map((x) => x.id));
    [...level.levers, ...g.heavyPlates].forEach((l) => (l.gates ?? []).forEach((id) => expect(gates.has(id), id).toBe(true)));
    level.levers.forEach((l) => (l.movers ?? []).forEach((id) => expect(level.movers.some((m) => m.id === id), id).toBe(true)));
    level.arena.gates.forEach((id) => expect(gates.has(id), id).toBe(true));
  });

  it('camino principal: cada punto tiene suelo, sube ≤ 3 tiles y no está dentro de un sólido', () => {
    level.mainRoute.forEach((p) => expect(supported(p.x, p.y), `${p.x},${p.y}`).toBe(true));
    level.mainRoute.slice(1).forEach((p, i) => {
      const prev = level.mainRoute[i];
      expect(prev.y - p.y, `${prev.x}→${p.x}`).toBeLessThanOrEqual(3);
      expect(solid.has(`${p.x},${p.y}`) || walls.has(`${p.x},${p.y}`), `${p.x},${p.y}`).toBe(false);
    });
    expect(level.mainRoute.at(-1)).toEqual(level.goal);
    // La ruta pasa por las palancas de la aldea y los núcleos del reactor.
    level.levers.filter((l) => l.mission).forEach((c) => {
      expect(level.mainRoute.some((p) => Math.abs(p.x - c.x) <= 2 && Math.abs(p.y - c.y) <= 2), c.id).toBe(true);
    });
  });

  it('ventajas de Alma sólo en atajos y secretos: el camino nunca exige cristal reforzado ni placa pesada', () => {
    const almaOnly = g.crystals.filter((c) => c.alma);
    expect(almaOnly.length).toBeGreaterThan(0);
    const routeXs = level.mainRoute.map((p) => p.x);
    // Entre dos puntos seguidos del camino no hay cristal reforzado a la altura de los pies.
    almaOnly.forEach((c) => level.mainRoute.slice(1).forEach((p, i) => {
      const prev = level.mainRoute[i];
      const crosses = c.x > Math.min(prev.x, p.x) && c.x < Math.max(prev.x, p.x) && p.y === prev.y && p.y >= c.y && p.y < c.y + c.h;
      expect(crosses, `${c.id} en ${prev.x}→${p.x}`).toBe(false);
    }));
    const missionGates = new Set(level.levers.filter((l) => l.mission).flatMap((l) => l.gates ?? []));
    g.heavyPlates.forEach((pl) => pl.gates.forEach((id) => expect(missionGates.has(id), id).toBe(false)));
    expect(routeXs.length).toBeGreaterThan(30);
    // Los cristales del camino caen con cualquier arma cuerpo a cuerpo.
    g.crystals.filter((c) => !c.alma).forEach((c) => expect(crystalDamage(c, WEAPONS.daggers), c.id).toBeGreaterThan(0));
  });

  it('coleccionables, palancas y enemigos fuera de los sólidos; lo apoyado tiene suelo', () => {
    [...items, ...level.levers].forEach((c) => expect(solid.has(`${c.x},${c.y}`) || walls.has(`${c.x},${c.y}`), c.id).toBe(false));
    level.levers.forEach((l) => expect(supported(l.x, l.y), l.id).toBe(true));
    level.checkpoints.forEach((c) => expect(supported(c.x, c.y), `${c.x}`).toBe(true));
    level.enemies.filter((e) => ENEMY_TYPES[e.type].gravity).forEach((e) => expect(supported(e.x, e.y), e.id).toBe(true));
  });

  it('seis zonas: checkpoint en minas, islas, reactor y antes del jefe', () => {
    expect(level.checkpoints.map((c) => c.x)).toEqual([165, 251, 331, 394]);
    expect(level.checkpoints.at(-1).x).toBeLessThan(level.arena.triggerX);
    expect(level.backdrops.map((b) => b.key)).toEqual(['village', 'mines', 'islands', 'reactor', 'sanctuary']);
  });

  it('seis especies del paquete 10, con aviso ≥ 850 ms y cuadros en su atlas', () => {
    const atlas = frames(ATLASES.L10_ENEMIES.json);
    const used = new Set(level.enemies.map((e) => e.type));
    L10_SPECIES.forEach((id) => {
      expect(used.has(id), id).toBe(true);
      const t = ENEMY_TYPES[id];
      expect(t.pack).toBe('l10');
      Object.values(t.patterns).forEach((p) => p.attacks.forEach((a) => expect(a.params.telegraphMs, id).toBeGreaterThanOrEqual(850)));
      Object.values(t.anims).forEach((a) => a.frames.forEach((f) => expect(atlas.has(`${id}_${f}`), `${id}_${f}`).toBe(true)));
    });
    // Enemigos blindados: el rompearmaduras de Alma los abre.
    expect(['glacierScorpion', 'armoredYeti', 'ancientSentinel'].every((id) => ENEMY_TYPES[id].armor === 'front')).toBe(true);
  });

  it('Caniche: 3 fases, aviso ≥ 900 ms, ventana ≥ 2,8 s, copias de 2 colores que no dan experiencia', () => {
    const boss = BOSS_TYPES.crystalPoodle;
    expect(boss.phases.map((p) => p.fromHpRatio)).toEqual([1, 0.66, 0.33]);
    expect(phaseForRatio(boss.phases, 0.5).id).toBe(2);
    boss.phases.forEach((p) => {
      expect(p.windupMs * resolveDifficulty('world4', 'titanAscent').telegraphMs).toBeGreaterThanOrEqual(900);
      expect(p.recoverMs).toBeGreaterThanOrEqual(2800);
      expect(p.sequence.flat()).toContain('split');
    });
    expect(boss.phases.map((p) => p.split.copies)).toEqual([1, 2, 2]);
    expect(boss.phases[2].split.pattern).toBe('triad');
    expect(boss.illusions.tints).toHaveLength(2);
    expect(new Set(boss.illusions.tints).size).toBe(2);
    expect(boss.realMarker).toBeTruthy();
    const copy = resolveEnemy({ type: boss.illusions.copyType, pattern: 'triad', tint: boss.illusions.tints[0], lifeMs: 5000 }, resolveDifficulty('world4', 'titanAscent'));
    expect(copy).toMatchObject({ hp: 1, xp: 0, illusion: true, tint: boss.illusions.tints[0], lifeMs: 5000 });
    // Las copias atacan juntas (mismo patrón) y siempre avisan.
    expect(copy.attacks[0].params.telegraphMs).toBeGreaterThanOrEqual(900);
    const atlas = frames(ATLASES.L10_BOSS.json);
    Object.values(boss.art.anims).forEach((a) => a.frames.forEach((f) => expect(atlas.has(`poodle_${f}`), f).toBe(true)));
    expect(atlas.has('poodle_idle')).toBe(true);
  });

  it('duplicación: lugares separados, dentro de la arena, lejos del jugador', () => {
    [0, 0.4, 0.99].forEach((roll) => {
      const s = splitSlots({ minX: 6400, maxX: 7120, copies: 2, playerX: 6700, roll });
      const all = [s.real, ...s.copies].sort((a, b) => a - b);
      expect(all).toHaveLength(3);
      all.forEach((x) => { expect(x).toBeGreaterThanOrEqual(6400); expect(x).toBeLessThanOrEqual(7120); });
      all.slice(1).forEach((x, i) => expect(x - all[i]).toBeGreaterThanOrEqual(44));
    });
    const lone = splitSlots({ minX: 0, maxX: 400, copies: 1, playerX: 0, roll: 0.9 });
    expect(lone.copies).toHaveLength(1);
    expect(lone.real).not.toBe(lone.copies[0]);
  });

  it('dificultad 65/100: algo más que el nivel 9, avisos sin acortar, 1 corazón por golpe', () => {
    const l9 = resolveDifficulty('world3', 'lighthouseStorm');
    const l10 = resolveDifficulty('world4', 'titanAscent');
    expect(l10.enemyHp).toBeGreaterThan(l9.enemyHp);
    expect(l10.enemyDamage).toBeGreaterThan(l9.enemyDamage);
    expect(l10.enemyDamage).toBeLessThan(2);
    expect(l10.telegraphMs).toBe(LEVEL_DIFFICULTY.lighthouseStorm.telegraphMs);
    expect(l10.stars).toBe(4);
  });

  it('glaciar: hielo, piso frágil, cristales y fuerza ancestral', () => {
    const ice = [{ x0: 0, x1: 64, top: 576 }];
    expect(tractionAt({ x: 10, bottom: 576, onGround: true }, ice)).toBe(ICE_TRACTION);
    expect(tractionAt({ x: 10, bottom: 576, onGround: false }, ice)).toBe(1);
    expect(tractionAt({ x: 90, bottom: 576, onGround: true }, ice)).toBe(1);
    let s = stepFragile({ phase: 'solid', t: 0 }, { standing: true, dt: 16 });
    expect(s.phase).toBe('cracking');
    s = stepFragile(s, { standing: false, dt: FRAGILE_MS });
    expect(s.phase).toBe('broken');
    expect(stepFragile(s, { standing: false, dt: 99999, blocked: true }).phase).toBe('broken');
    expect(stepFragile(s, { standing: false, dt: 99999 }).phase).toBe('solid');
    expect(stepFragile(s, { standing: false, dt: 99999, respawnMs: Infinity }).phase).toBe('broken');
    expect(standsOn({ x: 5, bottom: 100, onGround: true }, { x0: 0, x1: 10, top: 101 })).toBe(true);
    expect(crystalDamage({ alma: true }, WEAPONS.sword)).toBe(0);
    expect(crystalDamage({ alma: true }, WEAPONS.hammer)).toBe(Infinity);
    expect(crystalDamage({}, SECONDARY_WEAPONS.thunderBolt)).toBe(0);
    expect(crystalHp({})).toBe(3);
    // Reforzado: el martillo lo quiebra de un golpe; las dagas, nunca.
    expect(crystalHp({ alma: true }) - crystalDamage({ alma: true }, WEAPONS.hammer)).toBeLessThanOrEqual(0);
    expect(crystalHp({ alma: true }) - crystalDamage({ alma: true }, SECONDARY_WEAPONS.seismicHammer)).toBeLessThanOrEqual(0);
    expect(crystalHp({ alma: true }) - crystalDamage({ alma: true }, WEAPONS.daggers)).toBe(1);
    expect(stepPush(0, { strong: false, pressing: true, towardTarget: true, dt: 1000 }).ready).toBe(false);
    expect(stepPush(0, { strong: true, pressing: true, towardTarget: true, dt: HEAVY_PUSH_MS }).ready).toBe(true);
  });

  it('Alma evoluciona (martillo sísmico desde el nivel 9) y Jumper sigue siendo el más fuerte', () => {
    const seismic = secondaryWeaponOf('alma');
    expect(seismic.id).toBe('seismicHammer');
    expect(seismic.unlockedBy).toBe('world3-level3');
    expect(seismic.ancestralStrength && seismic.breaksWalls && seismic.armorBreak).toBeTruthy();
    expect(WEAPONS.hammer.armorBreak).toBe('world3-level3');
    const best = weaponDps(WEAPONS.sword);
    [...Object.values(WEAPONS), ...Object.values(SECONDARY_WEAPONS)].filter((w) => w.id !== 'sword' && w.damage > 0)
      .forEach((w) => expect(weaponDps(w), w.id).toBeLessThan(best));
    expect(reachBeyond(seismic)).toBeGreaterThanOrEqual(MIN_REACH);
  });

  it('tema, efectos, ilustraciones y arte con archivos existentes', () => {
    const theme = LEVEL_THEMES.crystal;
    const objects = frames(ATLASES.L10_OBJECTS.json);
    Object.values(theme.objects).filter((o) => o.atlas === ATLASES.L10_OBJECTS.key).forEach((o) => expect(objects.has(o.frame), o.frame).toBe(true));
    ['seismicWave', 'hammerImpact', 'crystalBreak', 'prismSwirl', 'cloneRing', 'iceWave', 'crystalSpikes', 'prismPillar'].forEach((id) => {
      const fx = FX_ANIMATIONS[id];
      for (let i = 0; i < fx.frames; i++) expect(objects.has(`${fx.prefix}${i}`), `${fx.prefix}${i}`).toBe(true);
    });
    ['titanSeal', 'runeShard'].forEach((k) => expect(objects.has(L2_COLLECTIBLE_ART[k].frame), k).toBe(true));
    level.movers.filter((m) => m.art).forEach((m) => expect(objects.has(theme.objects[m.art].frame), m.art).toBe(true));
    [...Object.values(theme.tiles), ...Object.values(theme.tops)].forEach((key) => {
      const img = Object.values(IMAGES).find((i) => i.key === key);
      expect(existsSync(`public/${img.path}`), key).toBe(true);
    });
    LEVEL_DECOR[level.id].forEach((d) => expect(objects.has(d.obj), d.obj).toBe(true));
  });
});
