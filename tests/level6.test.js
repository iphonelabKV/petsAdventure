import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { LEVELS, LEVEL_DECOR } from '../src/data/levels/index.js';
import { ARBOL_ANCESTRAL as level } from '../src/data/levels/arbolAncestral.js';
import { LEVEL_SEQUENCE, requirementsOf } from '../src/data/progression/worlds.js';
import { getMissions } from '../src/data/missions/index.js';
import { ENEMY_TYPES, BOSS_TYPES, PROJECTILES, resolveEnemy } from '../src/data/enemies/enemyTypes.js';
import { LEVEL_DIFFICULTY, resolveDifficulty } from '../src/data/progression/difficulty.js';
import { CUTSCENES } from '../src/data/cutscenes/index.js';
import { ATLASES, IMAGES, LEVEL_THEMES, L2_COLLECTIBLE_ART, FX_ANIMATIONS } from '../src/data/art/artAssets.js';
import { ITEMS } from '../src/data/items/index.js';
import { LEVEL_AUDIO } from '../src/data/audio/index.js';

function occupancy() {
  const solid = new Set();
  const mark = ({ x, y, w, h = 1 }) => {
    for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) solid.add(`${i},${j}`);
  };
  level.solids.forEach(mark);
  level.platforms.forEach((p) => mark({ ...p, h: 1 }));
  level.breakables.forEach(mark);
  level.doors.forEach(mark);
  level.gates.filter((g) => !g.startsOpen).forEach(mark);
  return solid;
}
const solid = occupancy();
const supported = (x, y) => solid.has(`${x},${y + 1}`);
const items = level.collectibles;
const byKind = (kind) => items.filter((i) => i.kind === kind);
const frames = (json) => new Set(Object.keys(JSON.parse(readFileSync(`public/${json}`, 'utf8')).frames));
const cores = level.levers.filter((l) => l.missionTarget === 'vitalityCore');
const inSecret = (c) => level.secrets.some((s) => c.x >= s.x && c.x < s.x + s.w && c.y >= s.y && c.y < s.y + s.h);

describe('Nivel 6 (Mundo 2 · 3) — El Árbol Ancestral', () => {
  it('registrado como world2-level3 tras el nivel 5, con escenas y audio; desbloquea el Mundo 3', () => {
    const entry = LEVEL_SEQUENCE.find((l) => l.id === 'world2-level3');
    expect(LEVELS[level.id]).toBe(level);
    expect(LEVEL_DECOR[level.id].length).toBeGreaterThan(10);
    expect(entry.levelDataId).toBe(level.id);
    expect(entry.bossLevel).toBe(true);
    expect(requirementsOf('world2-level3')).toEqual(['world2-level2']);
    expect(requirementsOf('world3-level1')).toEqual(['world2-level3']);
    expect(LEVEL_SEQUENCE.find((l) => l.id === 'world3-level1').levelDataId).toBe('naufragio-almas');
    ['intro_2_3', 'before_guardian_2_3', 'after_2_3'].forEach((id) => expect(CUTSCENES[id]?.imageKey, id).toBeTruthy());
    Object.values(entry.cutscenes).forEach((id) => expect(CUTSCENES[id], id).toBeTruthy());
    expect(LEVEL_AUDIO['world2-level3']).toMatchObject({ music: expect.any(String), ambience: expect.any(String), boss: expect.any(String) });
  });

  it('contenido: 3 núcleos, fragmento tras el jefe, 3 semillas, 2 rescates, 3 huellas, 2 secretos, 3 checkpoints', () => {
    expect(cores).toHaveLength(3);
    cores.forEach((c) => expect(c.gates).toContain('gate-heart'));
    expect(cores.filter((c) => c.conductor)).toHaveLength(1);
    expect(byKind('balanceFragment')).toHaveLength(1);
    expect(byKind('balanceFragment')[0].appearsOn).toBe('boss');
    expect(level.boss.type).toBe('rootGuardian');
    expect(byKind('ancientSeed')).toHaveLength(3);
    expect(byKind('rescue')).toHaveLength(2);
    expect(byKind('goldenPaw')).toHaveLength(3);
    expect(level.secrets).toHaveLength(2);
    expect(level.checkpoints).toHaveLength(3);
    expect(level.checkpoints.some((c) => c.x > 230 && c.x < level.arena.triggerX)).toBe(true);
  });

  it('misiones coinciden con el contenido; premio: Fragmento del Equilibrio', () => {
    const m = getMissions('world2-level3');
    const main = Object.fromEntries(m.main.map((o) => [o.id, o]));
    expect(main.vitality.count).toBe(cores.length);
    expect(main.guardian.target).toBe('boss:rootGuardian');
    expect(main.balanceFragment.target).toBe('balanceFragment');
    const sec = Object.fromEntries(m.secondary.map((o) => [o.id, o]));
    expect(sec.ancientSeeds.count).toBe(byKind('ancientSeed').length);
    expect(sec.rescues.count).toBe(byKind('rescue').length);
    expect(sec.goldenPaws.count).toBe(byKind('goldenPaw').length);
    expect(sec.secrets.count).toBe(level.secrets.length);
    expect(sec.guardianFlawless.failOn).toBe('bossDamage');
    expect(m.completionReward.items.balanceFragment).toBe(1);
    expect(ITEMS.balanceFragment.name).toBe('Fragmento del Equilibrio');
    expect(m.completionReward.xp).toBeGreaterThan(getMissions('world2-level2').completionReward.xp);
  });

  it('ids únicos y referencias válidas', () => {
    const ids = [...items.map((i) => i.id), ...level.enemies.map((e) => e.id), level.boss.id, ...level.levers.map((l) => l.id)];
    expect(new Set(ids).size).toBe(ids.length);
    const gates = new Set(level.gates.map((g) => g.id));
    level.levers.forEach((l) => l.gates.forEach((g) => expect(gates.has(g), g).toBe(true)));
    level.enemies.forEach((e) => {
      expect(ENEMY_TYPES[e.type], e.type).toBeTruthy();
      if (e.pattern) expect(ENEMY_TYPES[e.type].patterns[e.pattern], `${e.id}: ${e.pattern}`).toBeTruthy();
    });
    const species = new Set(level.enemies.map((e) => e.type));
    ['corruptedRoot', 'sleepShroom', 'runeBeetle', 'vineTrap', 'forestSpirit', 'treeGuard'].forEach((t) => expect(species.has(t), t).toBe(true));
  });

  it('nada dentro de sólidos; lo apoyado tiene suelo', () => {
    const points = [['spawn', level.spawn], ['goal', level.goal], ...items.map((i) => [i.id, i]), ...level.enemies.map((e) => [e.id, e]),
      ...level.levers.map((l) => [l.id, l]), ...level.checkpoints.map((c, i) => [`checkpoint ${i}`, c]), [level.boss.id, level.boss]];
    points.forEach(([name, { x, y }]) => expect(solid.has(`${x},${y}`), `${name} en (${x},${y})`).toBe(false));
    const grounded = [['spawn', level.spawn], ['goal', level.goal], ...items.filter((i) => i.kind !== 'coin' && i.kind !== 'heart').map((i) => [i.id, i]),
      ...level.levers.map((l) => [l.id, l]), ...level.checkpoints.map((c, i) => [`checkpoint ${i}`, c]),
      ...level.enemies.filter((e) => ENEMY_TYPES[e.type].gravity).map((e) => [e.id, e]), [level.boss.id, level.boss]];
    grounded.forEach(([name, { x, y }]) => expect(supported(x, y), `${name} en (${x},${y}) flota`).toBe(true));
    level.fans.forEach((f) => expect(supported(f.x, f.y), `${f.id} sin base`).toBe(true));
  });

  it('camino principal: sube ≤ 3, huecos ≤ 4, pasa por los núcleos, sin corrientes ni romper paredes', () => {
    const route = level.mainRoute;
    for (let i = 1; i < route.length; i++) {
      const [a, b] = [route[i - 1], route[i]];
      expect(solid.has(`${b.x},${b.y + 1}`), `paso ${b.x},${b.y} sin suelo`).toBe(true);
      expect(a.y - b.y, `${a.x},${a.y} → ${b.x},${b.y}`).toBeLessThanOrEqual(3);
    }
    let gap = 0;
    for (let x = 0; x < level.widthTiles; x++) {
      gap = solid.has(`${x},36`) ? 0 : gap + 1;
      expect(gap, `hueco en x=${x}`).toBeLessThanOrEqual(4);
    }
    cores.forEach((l) => expect(route.some((p) => Math.abs(p.x - l.x) <= 3 && p.y === l.y), l.id).toBe(true));
    const inFan = (x, y) => level.fans.some((f) => x >= f.x && x < f.x + f.w && y <= f.y && y > f.y - f.h);
    for (let i = 1; i < route.length; i++) {
      const [a, b] = [route[i - 1], route[i]];
      if (a.y !== b.y) continue;
      for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) expect(inFan(x, a.y), `corriente en ${x},${a.y}`).toBe(false);
    }
    route.forEach((p) => expect(level.breakables.some((b) => p.x >= b.x && p.x < b.x + b.w && p.y + 1 >= b.y && p.y + 1 < b.y + b.h)).toBe(false));
  });

  it('≥ 100 monedas fuera de los secretos', () => {
    expect(byKind('coin').filter((c) => !inSecret(c)).length).toBeGreaterThanOrEqual(100);
  });

  it('reja del corazón y de la arena selladas hasta el borde del mapa', () => {
    ['gate-heart', 'gate-arena-in', 'gate-arena-out'].forEach((id) => {
      const g = level.gates.find((x) => x.id === id);
      for (let y = 0; y < g.y; y++) expect(solid.has(`${g.x},${y}`), `${id}: hueco en (${g.x},${y})`).toBe(true);
    });
  });

  it('arte del paquete 06: tema, enemigos, Guardián, efectos, coleccionables', () => {
    const objects = frames(ATLASES.L6_OBJECTS.json);
    const enemies = frames(ATLASES.L6_ENEMIES.json);
    const boss = frames(ATLASES.L6_BOSS.json);
    Object.values(LEVEL_THEMES.ancientTree.objects).filter((o) => o.atlas === ATLASES.L6_OBJECTS.key)
      .forEach(({ frame }) => expect(objects.has(frame), frame).toBe(true));
    [LEVEL_THEMES.ancientTree.background.base, ...Object.values(LEVEL_THEMES.ancientTree.backdrops)]
      .forEach((key) => expect(Object.values(IMAGES).some((img) => img.key === key), key).toBe(true));
    Object.values(FX_ANIMATIONS).filter((fx) => fx.atlas === ATLASES.L6_OBJECTS.key).forEach(({ prefix, frames: n }) => {
      for (let i = 0; i < n; i++) expect(objects.has(`${prefix}${i}`), `${prefix}${i}`).toBe(true);
    });
    Object.values(ENEMY_TYPES).filter((t) => t.pack === 'l6').forEach((t) => Object.values(t.anims)
      .forEach((a) => a.frames.forEach((f) => expect(enemies.has(`${t.id}_${f}`), `${t.id}_${f}`).toBe(true))));
    const g = BOSS_TYPES.rootGuardian;
    Object.values(g.art.anims).forEach((a) => a.frames.forEach((f) => expect(boss.has(`${g.art.prefix}_${f}`), f).toBe(true)));
    expect(objects.has(PROJECTILES.corruptionOrb.art)).toBe(true);
    ['ancientSeed', 'balanceFragment'].forEach((k) => expect(objects.has(L2_COLLECTIBLE_ART[k].frame), k).toBe(true));
  });

  it('Guardián: 3 fases (65 % y 30 %), avisos ≥ 0,8 s, descanso ≥ 2,4 s, máximo 2 invocaciones', () => {
    const g = BOSS_TYPES.rootGuardian;
    expect(g.rank).toBe('boss');
    expect(g.phases.map((p) => p.fromHpRatio)).toEqual([1, 0.65, 0.3]);
    expect(g.maxSummons).toBe(2);
    g.phases.forEach((p) => {
      expect(p.recoverMs).toBeGreaterThanOrEqual(2400);
      expect(p.windupMs * LEVEL_DIFFICULTY.ancientTree.telegraphMs, `aviso fase ${p.id}`).toBeGreaterThanOrEqual(800);
    });
    expect(g.hp).toBeGreaterThan(BOSS_TYPES.liria.hp);
  });

  it('el Guardián recorre todo el arena: nada lo traba por debajo de sus plataformas', () => {
    const tall = Math.ceil(BOSS_TYPES.rootGuardian.body.height / 16);
    const [minX, maxX] = level.boss.arena;
    const floor = level.boss.y + 1;
    for (let x = minX + 1; x < maxX; x++) {
      for (let y = floor - tall; y < floor; y++) expect(solid.has(`${x},${y}`), `obstáculo en (${x},${y})`).toBe(false);
    }
  });

  it('dificultad: respecto del nivel 5, vida ×1,12, daño ×1,08, velocidad ×1,03', () => {
    const [l5, l6] = [LEVEL_DIFFICULTY.moonpath, LEVEL_DIFFICULTY.ancientTree];
    expect(l6.enemyHp / l5.enemyHp).toBeCloseTo(1.12, 2);
    expect(l6.enemyDamage / l5.enemyDamage).toBeCloseTo(1.08, 1);
    expect(l6.enemySpeed / l5.enemySpeed).toBeCloseTo(1.03, 1);
    const d = resolveDifficulty('ancientTree', 'world2');
    level.enemies.forEach((e) => resolveEnemy(e, d).attacks.forEach((a) => {
      if (a.params.telegraphMs != null) expect(a.params.telegraphMs, e.id).toBeGreaterThanOrEqual(600);
    }));
  });
});
