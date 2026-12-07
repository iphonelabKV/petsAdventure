import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { LEVELS, LEVEL_DECOR } from '../src/data/levels/index.js';
import { SENDERO_LUNAR as level } from '../src/data/levels/senderoLunar.js';
import { LEVEL_SEQUENCE, requirementsOf } from '../src/data/progression/worlds.js';
import { getMissions } from '../src/data/missions/index.js';
import { ENEMY_TYPES, BOSS_TYPES, PROJECTILES, resolveEnemy } from '../src/data/enemies/enemyTypes.js';
import { LEVEL_DIFFICULTY, resolveDifficulty } from '../src/data/progression/difficulty.js';
import { CUTSCENES } from '../src/data/cutscenes/index.js';
import { ATLASES, IMAGES, LEVEL_THEMES, L2_COLLECTIBLE_ART, FX_ANIMATIONS } from '../src/data/art/artAssets.js';
import { ABILITIES } from '../src/data/abilities.js';
import { CHARACTERS } from '../src/data/characters.js';
import { ITEMS } from '../src/data/items/index.js';
import AbilitySystem from '../src/systems/AbilitySystem.js';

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
const shrines = level.levers.filter((l) => l.missionTarget === 'windShrine');
const conductors = level.levers.filter((l) => l.missionTarget === 'conductor');

describe('Nivel 5 (Mundo 2 · 2) — Sendero Encantado II', () => {
  it('registrado como world2-level2 tras el nivel 4, con escenas; desbloquea el 6 sin construirlo', () => {
    const entry = LEVEL_SEQUENCE.find((l) => l.id === 'world2-level2');
    expect(LEVELS[level.id]).toBe(level);
    expect(LEVEL_DECOR[level.id].length).toBeGreaterThan(10);
    expect(entry.levelDataId).toBe(level.id);
    expect(entry.name).toBe('Sendero Encantado II');
    expect(LEVEL_SEQUENCE.find((l) => l.id === 'world2-level1').name).toBe('Sendero Encantado');
    expect(requirementsOf('world2-level2')).toEqual(['world2-level1']);
    expect(requirementsOf('world2-level3')).toEqual(['world2-level2']);
    Object.values(entry.cutscenes).forEach((id) => expect(CUTSCENES[id], id).toBeTruthy());
  });

  it('contenido: 4 santuarios con su corriente, 3 cristales, núcleo, Liria, 2 secretos, 3 huellas', () => {
    expect(shrines).toHaveLength(4);
    expect(conductors).toHaveLength(3);
    const fans = new Set(level.fans.map((f) => f.id));
    shrines.forEach((s) => s.fans.forEach((f) => expect(fans.has(f), f).toBe(true)));
    conductors.forEach((c) => expect(c.conductor).toBe(true));
    expect(byKind('stormCore')).toHaveLength(1);
    expect(byKind('stormCore')[0].appearsOn).toBe('boss');
    expect(level.boss.type).toBe('liria');
    expect(level.secrets).toHaveLength(2);
    expect(byKind('goldenPaw')).toHaveLength(3);
    expect(level.checkpoints.length).toBeGreaterThanOrEqual(2);
    expect(level.checkpoints.some((c) => c.x > 220 && c.x < level.arena.triggerX)).toBe(true);
  });

  it('misiones coinciden con el contenido; premio: núcleo (no un fragmento)', () => {
    const m = getMissions('world2-level2');
    const main = Object.fromEntries(m.main.map((o) => [o.id, o]));
    expect(main.shrines.count).toBe(shrines.length);
    expect(main.conductors.count).toBe(conductors.length);
    expect(main.liria.target).toBe('boss:liria');
    expect(main.core.target).toBe('stormCore');
    const sec = Object.fromEntries(m.secondary.map((o) => [o.id, o]));
    expect(sec.secrets.count).toBe(level.secrets.length);
    expect(sec.goldenPaws.count).toBe(byKind('goldenPaw').length);
    expect(m.completionReward.items.stormCore).toBe(1);
    expect(ITEMS.stormCore.name).not.toMatch(/huella/i);
    const prev = getMissions('world2-level1').completionReward;
    expect(m.completionReward.xp).toBeGreaterThan(prev.xp);
    expect(m.completionReward.xp).toBeLessThan(prev.xp * 1.3);
  });

  it('ids únicos y referencias válidas (rejas, patrones de enemigos)', () => {
    const ids = [...items.map((i) => i.id), ...level.enemies.map((e) => e.id), level.boss.id, ...level.levers.map((l) => l.id)];
    expect(new Set(ids).size).toBe(ids.length);
    const gates = new Set(level.gates.map((g) => g.id));
    level.levers.forEach((l) => l.gates.forEach((g) => expect(gates.has(g), g).toBe(true)));
    level.enemies.forEach((e) => {
      expect(ENEMY_TYPES[e.type], e.type).toBeTruthy();
      if (e.pattern) expect(ENEMY_TYPES[e.type].patterns[e.pattern], `${e.id}: ${e.pattern}`).toBeTruthy();
    });
  });

  it('nada dentro de sólidos; lo apoyado tiene suelo', () => {
    const points = [['spawn', level.spawn], ['goal', level.goal], ...items.map((i) => [i.id, i]), ...level.enemies.map((e) => [e.id, e]),
      ...level.levers.map((l) => [l.id, l]), ...level.checkpoints.map((c, i) => [`checkpoint ${i}`, c]), [level.boss.id, level.boss]];
    points.forEach(([name, { x, y }]) => expect(solid.has(`${x},${y}`), `${name} en (${x},${y})`).toBe(false));
    const grounded = [['spawn', level.spawn], ['goal', level.goal], ...items.map((i) => [i.id, i]), ...level.levers.map((l) => [l.id, l]),
      ...level.checkpoints.map((c, i) => [`checkpoint ${i}`, c]), ...level.enemies.filter((e) => ENEMY_TYPES[e.type].gravity).map((e) => [e.id, e]),
      [level.boss.id, level.boss]];
    grounded.forEach(([name, { x, y }]) => expect(supported(x, y), `${name} en (${x},${y}) flota`).toBe(true));
    level.fans.forEach((f) => expect(supported(f.x, f.y), `${f.id} sin base`).toBe(true));
  });

  it('camino principal: sube ≤ 3, huecos ≤ 4; pasa por santuarios y cristales; sin corrientes ni habilidades', () => {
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
    level.levers.forEach((l) => expect(route.some((p) => Math.abs(p.x - l.x) <= 3 && p.y === l.y), l.id).toBe(true));
    // Las corrientes nacen sobre plataformas apartadas: el camino nunca cruza su zona.
    const inFan = (x, y) => level.fans.some((f) => x >= f.x && x < f.x + f.w && y <= f.y && y > f.y - f.h);
    for (let i = 1; i < route.length; i++) {
      const [a, b] = [route[i - 1], route[i]];
      if (a.y !== b.y) continue;
      for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) expect(inFan(x, a.y), `corriente en ${x},${a.y}`).toBe(false);
    }
    route.forEach((p) => expect(level.breakables.some((b) => p.x >= b.x && p.x < b.x + b.w && p.y + 1 >= b.y && p.y + 1 < b.y + b.h)).toBe(false));
  });

  it('≥ 80 monedas fuera de los secretos', () => {
    const inSecret = (c) => level.secrets.some((s) => c.x >= s.x && c.x < s.x + s.w && c.y >= s.y && c.y < s.y + s.h);
    expect(byKind('coin').filter((c) => !inSecret(c)).length).toBeGreaterThanOrEqual(80);
  });

  it('rejas de viento, tormenta y arena selladas hasta el borde del mapa', () => {
    ['gate-wind', 'gate-storm', 'gate-arena-in', 'gate-arena-out'].forEach((id) => {
      const g = level.gates.find((x) => x.id === id);
      for (let y = 0; y < g.y; y++) expect(solid.has(`${g.x},${y}`), `${id}: hueco en (${g.x},${y})`).toBe(true);
    });
    expect(shrines.every((s) => s.gates.includes('gate-wind'))).toBe(true);
    expect(conductors.every((c) => c.gates.includes('gate-storm'))).toBe(true);
  });

  it('arte del paquete 05: tema, Liria, efectos, núcleo, escenas', () => {
    const objects = frames(ATLASES.L5_OBJECTS.json);
    const boss = frames(ATLASES.L5_BOSS.json);
    Object.values(LEVEL_THEMES.moonpath.objects).filter((o) => o.atlas === ATLASES.L5_OBJECTS.key)
      .forEach(({ frame }) => expect(objects.has(frame), frame).toBe(true));
    expect(Object.values(IMAGES).some((img) => img.key === LEVEL_THEMES.moonpath.background.base)).toBe(true);
    Object.values(FX_ANIMATIONS).filter((fx) => fx.atlas === ATLASES.L5_OBJECTS.key).forEach(({ prefix, frames: n }) => {
      for (let i = 0; i < n; i++) expect(objects.has(`${prefix}${i}`), `${prefix}${i}`).toBe(true);
    });
    const liria = BOSS_TYPES.liria;
    Object.values(liria.art.anims).forEach((a) => a.frames.forEach((f) => expect(boss.has(`${liria.art.prefix}_${f}`), f).toBe(true)));
    expect(objects.has(PROJECTILES.windGust.art)).toBe(true);
    expect(objects.has(L2_COLLECTIBLE_ART.stormCore.frame)).toBe(true);
    ['intro_2_2', 'before_liria_2_2', 'after_2_2'].forEach((id) => expect(CUTSCENES[id].imageKey, id).toBeTruthy());
  });

  it('Liria: minijefe de 2 fases (50 %), descanso vulnerable, sin invocaciones', () => {
    const liria = BOSS_TYPES.liria;
    expect(liria.rank).toBe('miniboss');
    expect(liria.phases.map((p) => p.fromHpRatio)).toEqual([1, 0.5]);
    expect(liria.maxSummons).toBe(0);
    expect(liria.phases[1].sequence.flat()).toContain('wind');
    liria.phases.forEach((p) => {
      expect(p.recoverMs).toBeGreaterThanOrEqual(1500);
      expect(p.windupMs * LEVEL_DIFFICULTY.moonpath.telegraphMs, `aviso fase ${p.id}`).toBeGreaterThanOrEqual(600);
    });
    expect(liria.hp).toBeGreaterThan(BOSS_TYPES.mysticStag.hp);
    expect(liria.hp).toBeLessThan(BOSS_TYPES.mysticStag.hp * 1.25);
  });

  it('dificultad: respecto del nivel 4, vida ×1,10, daño ×1,05, velocidad ×1,03; avisos ≥ 0,6 s', () => {
    const [l4, l5] = [LEVEL_DIFFICULTY.forest, LEVEL_DIFFICULTY.moonpath];
    expect(l5.enemyHp / l4.enemyHp).toBeCloseTo(1.1, 2);
    expect(l5.enemyDamage / l4.enemyDamage).toBeCloseTo(1.05, 2);
    expect(l5.enemySpeed / l4.enemySpeed).toBeCloseTo(1.03, 1);
    const d = resolveDifficulty('moonpath', 'world2');
    level.enemies.filter((e) => e.pattern).forEach((e) => {
      resolveEnemy(e, d).attacks.forEach((a) => expect(a.params.telegraphMs, `${e.id}`).toBeGreaterThanOrEqual(600));
    });
  });

  it('Paloma: escudo y planeo en datos; el escudo usa su propio cooldown', () => {
    const def = ABILITIES[CHARACTERS.paloma.abilityId];
    expect(def.params.shield).toMatchObject({ durationMs: 1200, reflectMs: 250 });
    expect(def.params.shield.cooldownMs).toBeGreaterThan(def.cooldownMs);
    expect(def.params.glide.durationMs).toBe(1300);
    expect(CHARACTERS.paloma.weaponId).toBe('shield');
    const rules = new AbilitySystem(ABILITIES);
    expect(rules.commit('paloma', 'command', 0, def.params.shield.cooldownMs)).toBe(true);
    expect(rules.canUse('paloma', 'command', def.cooldownMs + 1).ok).toBe(false);
    expect(rules.canUse('paloma', 'command', def.params.shield.cooldownMs).ok).toBe(true);
    expect(rules.commit('paloma', 'command', 10000)).toBe(true);
    expect(rules.canUse('paloma', 'command', 10000 + def.cooldownMs).ok).toBe(true);
  });
});
