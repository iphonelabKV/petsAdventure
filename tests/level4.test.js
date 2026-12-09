import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { LEVELS, LEVEL_DECOR } from '../src/data/levels/index.js';
import { SENDERO_ENCANTADO as level } from '../src/data/levels/senderoEncantado.js';
import { LEVEL_SEQUENCE, requirementsOf } from '../src/data/progression/worlds.js';
import { getMissions } from '../src/data/missions/index.js';
import { ENEMY_TYPES, BOSS_TYPES, PROJECTILES } from '../src/data/enemies/enemyTypes.js';
import { CUTSCENES } from '../src/data/cutscenes/index.js';
import { ATLASES, IMAGES, LEVEL_THEMES, L2_COLLECTIBLE_ART } from '../src/data/art/artAssets.js';
import { SECONDARY_WEAPONS, secondaryWeaponOf, WEAPONS, weaponDps } from '../src/data/weapons.js';
import { ITEMS } from '../src/data/items/index.js';

/** Celdas sólidas al iniciar (rejas cerradas salvo startsOpen; ocultas no). */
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
const supported = (x, y) => solid.has(`${x},${y + 1}`)
  || level.hiddenPlatforms.some((b) => x >= b.x && x < b.x + b.w && y + 1 === b.y);
const items = level.collectibles;
const byKind = (kind) => items.filter((i) => i.kind === kind);
const frames = (json) => new Set(Object.keys(JSON.parse(readFileSync(`public/${json}`, 'utf8')).frames));

describe('Nivel 4 (Mundo 2 · 1) — Sendero Encantado', () => {
  it('registrado como world2-level1, con escenas de entrada, guardián y cierre', () => {
    const entry = LEVEL_SEQUENCE.find((l) => l.id === 'world2-level1');
    expect(LEVELS[level.id]).toBe(level);
    expect(LEVEL_DECOR[level.id].length).toBeGreaterThan(10);
    expect(entry.levelDataId).toBe(level.id);
    expect(requirementsOf('world2-level1')).toEqual(['world1-level3']);
    expect(requirementsOf('world2-level2')).toEqual(['world2-level1']);
    Object.values(entry.cutscenes).forEach((id) => expect(CUTSCENES[id], id).toBeTruthy());
    expect(Object.keys(entry.cutscenes).sort()).toEqual(['after', 'beforeBoss', 'intro']);
  });

  it('contenido del paquete: 3 runas, cristal, guardián, 6 especies, 2 secretos, checkpoints', () => {
    expect(level.levers.filter((l) => l.mission && l.group === 'shrine')).toHaveLength(3);
    expect(byKind('crystal')).toHaveLength(1);
    expect(byKind('crystal')[0].appearsOn).toBe('boss');
    expect(level.boss.type).toBe('mysticStag');
    const species = new Set(level.enemies.map((e) => e.type));
    ['thornSlime', 'whisperBat', 'sporeSprite', 'rootling', 'owlScout', 'fireflySwarm'].forEach((t) => expect(species.has(t), t).toBe(true));
    expect(level.secrets).toHaveLength(2);
    expect(byKind('goldenPaw')).toHaveLength(3);
    expect(level.checkpoints.length).toBeGreaterThanOrEqual(2);
    expect(level.hazards.every((h) => h.style === 'water' && h.w <= 4)).toBe(true);
  });

  it('misiones coinciden con el contenido y premian con el Cristal Espiritual', () => {
    const m = getMissions('world2-level1');
    const main = Object.fromEntries(m.main.map((o) => [o.id, o]));
    expect(main.runes.count).toBe(level.levers.filter((l) => l.mission).length);
    expect(main.guardian.target).toBe('boss:mysticStag');
    expect(main.crystal.count).toBe(byKind('crystal').length);
    const sec = Object.fromEntries(m.secondary.map((o) => [o.id, o]));
    expect(sec.secrets.count).toBe(level.secrets.length);
    expect(sec.goldenPaws.count).toBe(byKind('goldenPaw').length);
    expect(m.completionReward.items.spiritCrystal).toBe(1);
    expect(ITEMS.spiritCrystal).toBeTruthy();
  });

  it('ids únicos y referencias válidas', () => {
    const ids = [...items.map((i) => i.id), ...level.enemies.map((e) => e.id), level.boss.id, ...level.levers.map((l) => l.id)];
    expect(new Set(ids).size).toBe(ids.length);
    const gates = new Set(level.gates.map((g) => g.id));
    level.levers.forEach((l) => l.gates.forEach((g) => expect(gates.has(g), g).toBe(true)));
    level.arena.gates.forEach((g) => expect(level.gates.find((x) => x.id === g).startsOpen, g).toBe(true));
    level.enemies.forEach((e) => expect(ENEMY_TYPES[e.type], e.type).toBeTruthy());
  });

  it('nada dentro de sólidos; lo apoyado tiene suelo', () => {
    const points = [['spawn', level.spawn], ['goal', level.goal], ...items.map((i) => [i.id, i]), ...level.enemies.map((e) => [e.id, e]),
      ...level.levers.map((l) => [l.id, l]), ...level.checkpoints.map((c, i) => [`checkpoint ${i}`, c]), [level.boss.id, level.boss]];
    points.forEach(([name, { x, y }]) => {
      expect(solid.has(`${x},${y}`), `${name} en (${x},${y}) dentro de un sólido`).toBe(false);
      expect(x >= 0 && x < level.widthTiles && y >= 0 && y < level.heightTiles, `${name} fuera`).toBe(true);
    });
    const grounded = [['spawn', level.spawn], ['goal', level.goal], ...items.map((i) => [i.id, i]), ...level.levers.map((l) => [l.id, l]),
      ...level.checkpoints.map((c, i) => [`checkpoint ${i}`, c]), ...level.enemies.filter((e) => ENEMY_TYPES[e.type].gravity).map((e) => [e.id, e]),
      [level.boss.id, level.boss]];
    grounded.forEach(([name, { x, y }]) => expect(supported(x, y), `${name} en (${x},${y}) flota`).toBe(true));
  });

  it('camino principal: sube ≤ 3, huecos ≤ 4, sin habilidades; pasa por las 3 runas', () => {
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
    const special = [...level.breakables, ...level.hiddenPlatforms.map((p) => ({ ...p, h: 1 }))];
    const needs = (x, y) => special.some((b) => x >= b.x && x < b.x + b.w && y + 1 >= b.y && y + 1 < b.y + b.h);
    route.forEach((p) => expect(needs(p.x, p.y), `${p.x},${p.y}`).toBe(false));
  });

  it('≥ 75 monedas alcanzables sin habilidades (fuera de los secretos)', () => {
    const inSecret = (c) => level.secrets.some((s) => c.x >= s.x && c.x < s.x + s.w && c.y >= s.y && c.y < s.y + s.h);
    expect(byKind('coin').filter((c) => !inSecret(c)).length).toBeGreaterThanOrEqual(75);
  });

  it('secretos: mirador sólo por plataformas ocultas (Zulu) y sala tras pared agrietada', () => {
    const [lookout, ruins] = level.secrets;
    const top = Math.min(...level.hiddenPlatforms.map((p) => p.y));
    expect(top).toBeLessThan(level.spawn.y);
    expect(lookout.y + lookout.h).toBeLessThanOrEqual(level.spawn.y - 10);
    expect(level.breakables.some((b) => b.x === ruins.x - 1)).toBe(true);
    expect(byKind('goldenPaw').some((p) => p.x >= ruins.x && p.x < ruins.x + ruins.w)).toBe(true);
  });

  it('santuario y arena sellados hasta el borde del mapa (no se saltean)', () => {
    ['gate-shrine', 'gate-arena-in', 'gate-arena-out'].forEach((id) => {
      const g = level.gates.find((x) => x.id === id);
      for (let y = 0; y < g.y; y++) expect(solid.has(`${g.x},${y}`), `${id}: hueco en (${g.x},${y})`).toBe(true);
    });
  });

  it('arte: tema, enemigos, jefe, proyectiles y coleccionables apuntan a cuadros existentes', () => {
    const objects = frames(ATLASES.L4_OBJECTS.json);
    const enemies = frames(ATLASES.L4_ENEMIES.json);
    const boss = frames(ATLASES.L4_BOSS.json);
    Object.values(LEVEL_THEMES.forest.objects).filter((o) => o.atlas === ATLASES.L4_OBJECTS.key)
      .forEach(({ frame }) => expect(objects.has(frame), frame).toBe(true));
    [...Object.values(LEVEL_THEMES.forest.tiles), ...Object.values(LEVEL_THEMES.forest.tops), ...Object.values(LEVEL_THEMES.forest.hazards),
      LEVEL_THEMES.forest.background.base, ...Object.values(LEVEL_THEMES.forest.backdrops)]
      .forEach((key) => expect(Object.values(IMAGES).some((img) => img.key === key), key).toBe(true));
    Object.values(ENEMY_TYPES).filter((t) => t.pack === 'l4').forEach((t) => Object.values(t.anims)
      .forEach((a) => a.frames.forEach((f) => expect(enemies.has(`${t.id}_${f}`), `${t.id}_${f}`).toBe(true))));
    const stag = BOSS_TYPES.mysticStag;
    Object.values(stag.art.anims).forEach((a) => a.frames.forEach((f) => expect(boss.has(`${stag.art.prefix}_${f}`), f).toBe(true)));
    [PROJECTILES.spore, PROJECTILES.runeOrb, SECONDARY_WEAPONS.thunderBolt.projectile].forEach((p) => expect(objects.has(p.art), p.art).toBe(true));
    expect(objects.has(L2_COLLECTIBLE_ART.crystal.frame)).toBe(true);
  });

  it('guardián: fases decrecientes, invoca raicitas y nunca es más débil que la Flor', () => {
    const stag = BOSS_TYPES.mysticStag;
    const ratios = stag.phases.map((p) => p.fromHpRatio);
    expect(ratios).toEqual([...ratios].sort((a, b) => b - a));
    expect(ENEMY_TYPES[stag.summonType]).toBeTruthy();
    expect(PROJECTILES[stag.projectile]).toBeTruthy();
    expect(stag.hp).toBeGreaterThan(BOSS_TYPES.devouringFlower.hp);
    stag.phases.forEach((p) => expect(p.recoverMs, `fase ${p.id}`).toBeGreaterThanOrEqual(1500));
  });

  it('rayo eléctrico: es de Jumper, se desbloquea con el nivel 4 y no desplaza a la espada', () => {
    const bolt = secondaryWeaponOf('jumperWireEstanito');
    expect(bolt.id).toBe('thunderBolt');
    expect(bolt.unlockedBy).toBe('world2-level1');
    expect(bolt.kind).toBe('projectile');
    // Alma recibe su martillo sísmico recién al completar el nivel 9 (paquete 10).
    expect(secondaryWeaponOf('alma').unlockedBy).toBe('world3-level3');
    expect(weaponDps(WEAPONS.sword)).toBeGreaterThan(weaponDps(bolt));
  });
});
