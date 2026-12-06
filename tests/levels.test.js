import { describe, it, expect } from 'vitest';
import { LEVELS } from '../src/data/levels/index.js';
import { JARDINES_PERDIDOS } from '../src/data/levels/jardinesPerdidos.js';
import { TRAINING_LEVEL } from '../src/data/levels/trainingLevel.js';
import { LEVEL_SEQUENCE } from '../src/data/progression/worlds.js';
import { getMissions } from '../src/data/missions/index.js';
import { ENEMY_TYPES, BOSS_TYPES } from '../src/data/enemies/enemyTypes.js';

/** Celdas sólidas al iniciar el nivel (rejas cerradas salvo startsOpen; ocultas no). */
function occupancy(level) {
  const solid = new Set();
  const mark = ({ x, y, w, h = 1 }) => {
    for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) solid.add(`${i},${j}`);
  };
  (level.solids ?? []).forEach(mark);
  (level.platforms ?? []).forEach((p) => mark({ ...p, h: 1 }));
  (level.breakables ?? []).forEach(mark);
  (level.climbables ?? []).forEach(mark);
  (level.doors ?? []).forEach(mark);
  (level.gates ?? []).filter((g) => !g.startsOpen).forEach(mark);
  return solid;
}

/** Soporte para algo apoyado en la fila y: sólido, oculta o plataforma móvil en reposo. */
function supported(level, solid, x, y) {
  const cell = `${Math.floor(x)},${y + 1}`;
  if (solid.has(cell)) return true;
  const inside = (b) => x >= b.x && x < b.x + b.w && y + 1 >= b.y && y + 1 < b.y + (b.h ?? 1);
  return (level.hiddenPlatforms ?? []).some(inside) || (level.movers ?? []).some(inside);
}

describe('Nivel 1-2 — Los jardines perdidos', () => {
  const level = JARDINES_PERDIDOS;
  const solid = occupancy(level);
  const items = level.collectibles;

  it('está registrado y es el world1-level2 de la progresión', () => {
    expect(LEVELS[level.id]).toBe(level);
    expect(LEVEL_SEQUENCE.find((l) => l.id === 'world1-level2').levelDataId).toBe(level.id);
  });

  it('el tutorial sigue intacto y registrado', () => {
    expect(LEVELS.training).toBe(TRAINING_LEVEL);
    expect(TRAINING_LEVEL.widthTiles).toBe(232);
  });

  it('contenido pedido: 3 llaves, 3 huellas, 2 mecanismos, checkpoints, puerta y minijefe', () => {
    const keys = items.filter((i) => i.kind === 'key');
    expect(keys).toHaveLength(3);
    expect(new Set(keys.map((k) => k.variant)).size).toBe(3);
    expect(items.filter((i) => i.kind === 'rescue')).toHaveLength(1);
    expect(level.checkpoints.some((c) => c.x < level.arena.triggerX && c.x > level.arena.triggerX - 10),
      'checkpoint justo antes de la arena').toBe(true);
    expect(items.filter((i) => i.kind === 'goldenPaw')).toHaveLength(3);
    expect(level.levers.length + level.plates.length).toBe(2);
    expect(level.checkpoints.length).toBeGreaterThanOrEqual(3);
    expect(level.doors).toHaveLength(1);
    expect(BOSS_TYPES[level.boss.type].rank).toBe('miniboss');
  });

  it('enemigos variados: varias especies y rangos', () => {
    const species = new Set(level.enemies.map((e) => e.type));
    const ranks = new Set(level.enemies.map((e) => e.rank));
    expect(species.size).toBeGreaterThanOrEqual(4);
    expect([...ranks].sort()).toEqual(['elite', 'normal', 'veteran']);
    level.enemies.forEach((e) => expect(ENEMY_TYPES[e.type], e.id).toBeTruthy());
  });

  it('ids únicos', () => {
    const ids = [...items.map((i) => i.id), ...level.enemies.map((e) => e.id), level.boss.id,
      ...level.levers.map((l) => l.id), ...level.plates.map((p) => p.id), ...level.movers.map((m) => m.id)];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('hay al menos 50 monedas alcanzables sin habilidades', () => {
    const allCoins = items.filter((i) => i.kind === 'coin');
    const tunnel = allCoins.filter((c) => solid.has(`${c.x},${c.y - 1}`)); // techo a 1 tile: túnel
    expect(allCoins.length - tunnel.length).toBeGreaterThanOrEqual(50);
  });

  it('las misiones principales coinciden con el contenido del nivel', () => {
    const missions = getMissions('world1-level2');
    const keys = missions.main.find((m) => m.id === 'keys');
    const mech = missions.main.find((m) => m.id === 'mechanisms');
    expect(keys.count).toBe(items.filter((i) => i.kind === 'key').length);
    expect(mech.count).toBe(level.levers.length + level.plates.length);
    expect(missions.main.find((m) => m.id === 'miniboss').target).toBe(`boss:${level.boss.type}`);
    expect(missions.secondary.find((m) => m.id === 'goldenPaws').count).toBe(3);
    expect(missions.secondary.find((m) => m.id === 'rescue').count).toBe(items.filter((i) => i.kind === 'rescue').length);
  });

  it('referencias entre objetos existen', () => {
    const gates = new Set(level.gates.map((g) => g.id));
    const movers = new Set(level.movers.map((m) => m.id));
    level.plates.forEach((p) => p.gates.forEach((g) => expect(gates.has(g), g).toBe(true)));
    level.levers.forEach((l) => l.movers.forEach((m) => expect(movers.has(m), m).toBe(true)));
    level.receptors.forEach((r) => r.targets.forEach((g) => expect(gates.has(g), g).toBe(true)));
    level.arena.gates.forEach((g) => {
      expect(gates.has(g), g).toBe(true);
      expect(level.gates.find((x) => x.id === g).startsOpen, `${g} debe empezar abierta`).toBe(true);
    });
  });

  it('nada aparece dentro de un bloque sólido y todo queda dentro del mundo', () => {
    const points = [
      ['spawn', level.spawn], ['goal', level.goal],
      ...items.map((i) => [i.id, i]),
      ...level.enemies.map((e) => [e.id, e]),
      ...level.levers.map((l) => [l.id, l]),
      ...level.plates.map((p) => [p.id, p]),
      ...level.checkpoints.map((c, i) => [`checkpoint ${i}`, c]),
      ...level.signs.map((s) => [`cartel "${s.text}"`, s]),
      [level.boss.id, level.boss],
    ];
    points.forEach(([name, { x, y }]) => {
      expect(solid.has(`${x},${y}`), `${name} en (${x},${y}) está dentro de un sólido`).toBe(false);
      expect(x >= 0 && x < level.widthTiles && y >= 0 && y < level.heightTiles, `${name} fuera del mundo`).toBe(true);
    });
  });

  it('lo que va apoyado tiene suelo debajo', () => {
    const grounded = [
      ['spawn', level.spawn], ['goal', level.goal],
      ...items.map((i) => [i.id, i]),
      ...level.levers.map((l) => [l.id, l]),
      ...level.plates.map((p) => [p.id, p]),
      ...level.checkpoints.map((c, i) => [`checkpoint ${i}`, c]),
      ...level.enemies.filter((e) => ENEMY_TYPES[e.type].gravity).map((e) => [e.id, e]),
      [level.boss.id, level.boss],
    ];
    grounded.forEach(([name, { x, y }]) => {
      expect(supported(level, solid, x, y), `${name} en (${x},${y}) flota`).toBe(true);
    });
  });

  it('el túnel secreto mide 1 tile (sólo salchichas) y tiene una huella', () => {
    const paw = items.find((i) => i.id === 'paw-tunnel');
    expect(solid.has(`${paw.x},${paw.y}`)).toBe(false);
    expect(solid.has(`${paw.x},${paw.y - 1}`)).toBe(true);
    expect(solid.has(`${paw.x},${paw.y + 1}`)).toBe(true);
  });

  it('el camino principal sube ≤ 3 tiles por salto y cruza huecos ≤ 4 (cualquier mascota)', () => {
    const route = level.mainRoute;
    for (let i = 1; i < route.length; i++) {
      const a = route[i - 1];
      const b = route[i];
      if (b.lift) continue; // ascensor (mecanismo 1)
      const rise = a.y - b.y;
      expect(rise, `${a.x},${a.y} → ${b.x},${b.y}`).toBeLessThanOrEqual(3);
      expect(supported(level, solid, b.x, b.y), `paso ${b.x},${b.y} sin suelo`).toBe(true);
    }
    // Huecos del suelo principal (fila 36) ≤ 4 tiles.
    let gap = 0;
    for (let x = 0; x < level.widthTiles; x++) {
      gap = solid.has(`${x},36`) || (level.movers ?? []).some((m) => x >= m.x && x < m.x + m.w) ? 0 : gap + 1;
      expect(gap, `hueco en x=${x}`).toBeLessThanOrEqual(4);
    }
  });

  it('las llaves y mecanismos no exigen habilidades (sin ocultas, rompibles ni trepables en el camino)', () => {
    const special = [...(level.hiddenPlatforms ?? []), ...(level.climbables ?? [])];
    const needs = (x, y) => special.some((b) => x >= b.x && x < b.x + b.w && y + 1 >= b.y && y + 1 < b.y + (b.h ?? 1));
    items.filter((i) => i.kind === 'key').forEach((k) => expect(needs(k.x, k.y), k.id).toBe(false));
    level.mainRoute.forEach((p) => expect(needs(p.x, p.y), `${p.x},${p.y}`).toBe(false));
  });
});
