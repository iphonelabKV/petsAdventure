import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { LEVELS, LEVEL_DECOR } from '../src/data/levels/index.js';
import { NAUFRAGIO_ALMAS as level } from '../src/data/levels/naufragioAlmas.js';
import { LEVEL_SEQUENCE, requirementsOf } from '../src/data/progression/worlds.js';
import { getMissions } from '../src/data/missions/index.js';
import { ENEMY_TYPES, BOSS_TYPES, PROJECTILES, resolveEnemy } from '../src/data/enemies/enemyTypes.js';
import { LEVEL_DIFFICULTY, WORLD_SCALING, resolveDifficulty } from '../src/data/progression/difficulty.js';
import { CUTSCENES } from '../src/data/cutscenes/index.js';
import { ATLASES, IMAGES, LEVEL_THEMES, FX_ANIMATIONS } from '../src/data/art/artAssets.js';
import { ITEMS } from '../src/data/items/index.js';
import { LEVEL_AUDIO, CUTSCENE_MUSIC, AUDIO_CUES } from '../src/data/audio/index.js';
import { WEAPONS, SECONDARY_WEAPONS, weaponDps, secondaryWeaponOf } from '../src/data/weapons.js';
import { tideConfig, tideState, surfaceY, immersion, tideExposure } from '../src/systems/TideModel.js';
import { TRACKER, selectAnchor, hookShouldEnd, applyMark, markFactor, isMarked } from '../src/abilities/tracker.js';
import { COMPANION_AI, resolveCompanion, nextCompanionChoice } from '../src/data/companionAi.js';
import { decide, shouldJump, companionAttack } from '../src/ai/companionBrain.js';
import { CHARACTER_ORDER } from '../src/data/characters.js';

const T = 16;

/** Tiles ocupados (sólidos, plataformas, rejas cerradas). `hidden`: incluye el rastro de Zulu. */
function occupancy({ hidden = false } = {}) {
  const solid = new Set();
  const mark = ({ x, y, w, h = 1 }) => {
    for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) solid.add(`${i},${j}`);
  };
  level.solids.forEach(mark);
  level.platforms.forEach((p) => mark({ ...p, h: 1 }));
  level.gates.filter((g) => !g.startsOpen).forEach(mark);
  if (hidden) level.hiddenPlatforms.forEach((p) => mark({ ...p, h: 1 }));
  return solid;
}
const solid = occupancy();
const withTrail = occupancy({ hidden: true });
const supported = (x, y, set = withTrail) => set.has(`${x},${y + 1}`);
const items = level.collectibles;
const byKind = (kind) => items.filter((i) => i.kind === kind);
const frames = (json) => new Set(Object.keys(JSON.parse(readFileSync(`public/${json}`, 'utf8')).frames));
const seals = level.levers.filter((l) => l.missionTarget === 'marineSeal');
const prism = level.levers.find((l) => l.missionTarget === 'marinePrism');
const inSecret = (c) => level.secrets.some((s) => c.x >= s.x && c.x < s.x + s.w && c.y >= s.y && c.y < s.y + s.h);
const cfg = tideConfig(level.tide);

describe('Nivel 7 (Mundo 3 · 1) — El naufragio de las almas', () => {
  it('registrado como world3-level1 tras el nivel 6, con escenas, audio y jefe; le sigue el nivel 8', () => {
    const entry = LEVEL_SEQUENCE.find((l) => l.id === 'world3-level1');
    expect(LEVELS[level.id]).toBe(level);
    expect(LEVEL_DECOR[level.id].length).toBeGreaterThan(8);
    expect(entry.levelDataId).toBe(level.id);
    expect(entry.difficulty).toBe('coast');
    expect(requirementsOf('world3-level1')).toEqual(['world2-level3']);
    expect(LEVEL_SEQUENCE.find((l) => l.id === 'world3-level2').levelDataId).toBe('arrecifes-profundos');
    ['intro_3_1', 'before_krakor_3_1', 'after_3_1'].forEach((id) => expect(CUTSCENES[id]?.imageKey, id).toBeTruthy());
    Object.values(entry.cutscenes).forEach((id) => expect(CUTSCENES[id], id).toBeTruthy());
    expect(LEVEL_AUDIO['world3-level1']).toEqual({ music: 'costa_mareas', ambience: 'waves', steps: 'sand', boss: 'boss_3' });
    expect(CUTSCENE_MUSIC.before_krakor_3_1).toBeTruthy();
    ['tideWarning', 'tideRise', 'hook', 'hookDenied', 'mark', 'pulley', 'companionAttack', 'companionRecover'].forEach((c) => expect(AUDIO_CUES[c], c).toBeTruthy());
  });

  it('escenas: diálogos del storyboard, con las mascotas reales y Krakor', () => {
    const lines = (id) => CUTSCENES[id].pages.filter((p) => p.speaker !== 'Narrador').map((p) => `${p.speaker}: ${p.text}`);
    const board = JSON.parse(readFileSync('PATARIA_LEVEL_07/storyboard.json', 'utf8'));
    const expected = Object.fromEntries(board.map((s) => [s.id, s.lines.map((l) => `${l.speaker}: ${l.text}`)]));
    expect(lines('intro_3_1')).toEqual(expected.intro07);
    expect(lines('before_krakor_3_1')).toEqual(expected.preboss07);
    expect(lines('after_3_1')).toEqual(expected.outro07);
  });

  it('contenido: 3 sellos + prisma, 3 cofres, 2 rescates, tesoro del capitán, 3 checkpoints', () => {
    expect(seals).toHaveLength(3);
    [...seals, prism].forEach((l) => expect(l.gates).toEqual(['gate-abyss']));
    expect(prism.pulley).toBe(true);
    expect(byKind('chest')).toHaveLength(3);
    expect(byKind('rescue')).toHaveLength(2);
    expect(byKind('captainTreasure')).toHaveLength(1);
    expect(level.checkpoints).toHaveLength(3);
    expect(level.checkpoints.some((c) => c.x > 270 && c.x < level.arena.triggerX)).toBe(true);
    expect(level.boss.type).toBe('krakor');
  });

  it('misiones coinciden con el contenido; premio: Prisma Marino (no es un fragmento)', () => {
    const m = getMissions('world3-level1');
    const main = Object.fromEntries(m.main.map((o) => [o.id, o]));
    expect(main.seals.count).toBe(seals.length);
    expect(main.prism.target).toBe('marinePrism');
    expect(main.krakor.target).toBe('boss:krakor');
    const sec = Object.fromEntries(m.secondary.map((o) => [o.id, o]));
    expect(sec.chests.count).toBe(byKind('chest').length);
    expect(sec.rescues.count).toBe(byKind('rescue').length);
    expect(sec.coins.count).toBe(120);
    expect(sec.captainTreasure.target).toBe('captainTreasure');
    expect(m.completionReward.items).toEqual({ marinePrism: 1 });
    expect(ITEMS.marinePrism.name).toBe('Prisma Marino');
    expect(m.completionReward.items.greatPawShard).toBeUndefined();
  });

  it('ids únicos, referencias válidas y las 6 especies del paquete', () => {
    const ids = [...items.map((i) => i.id), ...level.enemies.map((e) => e.id), level.boss.id, ...level.levers.map((l) => l.id), ...level.anchors.map((a) => a.id)];
    expect(new Set(ids).size).toBe(ids.length);
    const gates = new Set(level.gates.map((g) => g.id));
    level.levers.forEach((l) => (l.gates ?? []).forEach((g) => expect(gates.has(g), g).toBe(true)));
    const movers = new Set(level.movers.map((m) => m.id));
    level.levers.forEach((l) => (l.movers ?? []).forEach((m) => expect(movers.has(m), m).toBe(true)));
    level.enemies.forEach((e) => expect(ENEMY_TYPES[e.type], e.type).toBeTruthy());
    const species = new Set(level.enemies.map((e) => e.type));
    ['coralCrab', 'electricJelly', 'shadowRay', 'crystalPiranha', 'corruptTurtle', 'spectralSailor'].forEach((t) => expect(species.has(t), t).toBe(true));
  });

  it('nada dentro de sólidos; lo apoyado tiene suelo; las pirañas sólo en el agua', () => {
    const points = [['spawn', level.spawn], ['goal', level.goal], ...items.map((i) => [i.id, i]), ...level.enemies.map((e) => [e.id, e]),
      ...level.levers.map((l) => [l.id, l]), ...level.checkpoints.map((c, i) => [`checkpoint ${i}`, c]), [level.boss.id, level.boss]];
    points.forEach(([name, { x, y }]) => expect(withTrail.has(`${x},${y}`), `${name} en (${x},${y})`).toBe(false));
    const grounded = [['spawn', level.spawn], ['goal', level.goal], ...items.filter((i) => i.kind !== 'coin' && i.kind !== 'heart').map((i) => [i.id, i]),
      ...level.levers.map((l) => [l.id, l]), ...level.checkpoints.map((c, i) => [`checkpoint ${i}`, c]),
      ...level.enemies.filter((e) => ENEMY_TYPES[e.type].gravity).map((e) => [e.id, e]), [level.boss.id, level.boss]];
    grounded.forEach(([name, { x, y }]) => expect(supported(x, y), `${name} en (${x},${y}) flota`).toBe(true));
    level.enemies.filter((e) => e.type === 'crystalPiranha').forEach((e) => {
      expect(level.tide.basins.some((b) => e.x >= b.x && e.x < b.x + b.w && e.y + 1 === b.bottomY), e.id).toBe(true);
    });
  });

  it('camino principal: sube ≤ 3, huecos ≤ 4, pasa por sellos y prisma, sin gancho ni poleas', () => {
    const route = level.mainRoute;
    for (let i = 1; i < route.length; i++) {
      const [a, b] = [route[i - 1], route[i]];
      expect(solid.has(`${b.x},${b.y + 1}`), `paso ${b.x},${b.y} sin suelo`).toBe(true);
      expect(a.y - b.y, `${a.x},${a.y} → ${b.x},${b.y}`).toBeLessThanOrEqual(3);
    }
    // Huecos horizontales entre superficies pisables (suelo o plataformas, filas 30–36).
    let gap = 0;
    for (let x = 0; x < level.widthTiles; x++) {
      const standable = [30, 31, 32, 33, 34, 35, 36].some((y) => solid.has(`${x},${y}`));
      gap = standable ? 0 : gap + 1;
      expect(gap, `hueco en x=${x}`).toBeLessThanOrEqual(4);
    }
    // Sello de la gruta: en el fondo, con isla de escape a ≤ 3 de altura.
    [...seals.filter((s) => s.id !== 'seal-cave'), prism].forEach((l) => expect(route.some((p) => Math.abs(p.x - l.x) <= 6 && p.y === l.y), l.id).toBe(true));
    const cave = level.levers.find((l) => l.id === 'seal-cave');
    expect(level.platforms.some((p) => Math.abs(p.x - cave.x) <= 4 && cave.y - (p.y - 1) <= 3)).toBe(true);
    // El camino no pisa ni el rastro oculto ni el ascensor de la polea.
    route.forEach((p) => expect(level.hiddenPlatforms.some((h) => p.x >= h.x && p.x < h.x + h.w && p.y + 1 === h.y), `${p.x},${p.y}`).toBe(false));
    route.forEach((p) => expect(level.movers.some((m) => p.x >= m.x && p.x < m.x + m.w), `${p.x},${p.y} en el ascensor`).toBe(false));
  });

  it('≥ 120 monedas fuera de los secretos (la misión de monedas no exige secretos)', () => {
    expect(byKind('coin').filter((c) => !inSecret(c)).length).toBeGreaterThanOrEqual(120 + 20);
  });

  it('rejas del abismo y de la arena selladas hasta el borde del mapa', () => {
    ['gate-abyss', 'gate-arena-in', 'gate-arena-out'].forEach((id) => {
      const g = level.gates.find((x) => x.id === id);
      for (let y = 0; y < g.y; y++) expect(solid.has(`${g.x},${y}`), `${id}: hueco en (${g.x},${y})`).toBe(true);
    });
  });

  it('al principio hay como máximo 2 amenazas fuertes', () => {
    const strong = ['shadowRay', 'spectralSailor', 'corruptTurtle', 'electricJelly'];
    expect(level.enemies.filter((e) => e.x < 40).length).toBeLessThanOrEqual(2);
    expect(level.enemies.filter((e) => e.x < 75 && strong.includes(e.type)).length).toBeLessThanOrEqual(2);
  });
});

describe('Nivel 7 — mareas', () => {
  it('ciclo del paquete: 14 s, subida de 3 s, aviso ≥ 1,5 s, ≤ 2 tiles', () => {
    expect(cfg.periodMs).toBe(14000);
    expect(cfg.transitionMs).toBe(3000);
    expect(cfg.warningMs).toBeGreaterThanOrEqual(1500);
    expect(cfg.rangeTiles).toBeLessThanOrEqual(2);
    level.tide.basins.forEach((b) => expect(b.rangeTiles ?? cfg.rangeTiles, b.id).toBeLessThanOrEqual(2));
  });

  it('el aviso llega ≥ 1,5 s antes de que el agua suba y el ciclo se repite', () => {
    const rise = cfg.holdMs;
    expect(tideState(rise - 1600, cfg).warning).toBe(false);
    expect(tideState(rise - 1500, cfg).warning).toBe(true);
    expect(tideState(rise - 1, cfg)).toMatchObject({ phase: 'low', level: 0, warning: true });
    expect(tideState(rise + 1500, cfg).phase).toBe('rising');
    expect(tideState(rise + cfg.transitionMs + 10, cfg)).toMatchObject({ phase: 'high', level: 1 });
    expect(tideState(cfg.periodMs - 10, cfg).phase).toBe('falling');
    expect(tideState(cfg.periodMs + 5, cfg)).toMatchObject({ phase: 'low', level: 0 });
    for (let t = 0; t < cfg.periodMs; t += 250) {
      const { level: l } = tideState(t, cfg);
      expect(l).toBeGreaterThanOrEqual(0);
      expect(l).toBeLessThanOrEqual(1);
    }
  });

  it('la pleamar nunca cubre el camino principal ni los checkpoints (rutas recuperables)', () => {
    const wet = (p) => immersion({ left: p.x * T + 2, right: p.x * T + 14, top: (p.y + 1) * T - 12, bottom: (p.y + 1) * T }, level.tide.basins, 1, cfg);
    level.mainRoute.forEach((p) => expect(wet(p), `${p.x},${p.y}`).not.toBe('submerged'));
    level.checkpoints.forEach((p) => expect(wet(p), `checkpoint ${p.x}`).toBe('dry'));
    // Cubetas hondas: el agua alta queda bajo el borde del suelo (se sale saltando ≤ 3).
    level.tide.basins.filter((b) => b.bottomY > 36).forEach((b) => {
      expect(b.bottomY - 36, b.id).toBeLessThanOrEqual(3);
      expect(surfaceY(b, 1, cfg), b.id).toBeGreaterThan(36 * T);
    });
  });

  it('daño de la marea: alta + contacto 1,2 s (en cada ciclo); saltar no reinicia; bajamar sólo si sumergida', () => {
    const run = (where, level, ms, step = 100) => {
      let st = { ms: 0, hit: false };
      let hits = 0;
      for (let t = 0; t < ms; t += step) { st = tideExposure(st.ms, typeof where === 'function' ? where(t) : where, level, step, cfg); if (st.hit) hits++; }
      return hits;
    };
    expect(run('wading', 0, 5000)).toBe(0); // bajamar: sólo frena
    expect(run('wading', 1, 1300)).toBe(1); // pleamar: duele
    expect(run('wading', 1, 3700)).toBe(3); // y vuelve a doler cada vez
    expect(run((t) => (t % 400 < 300 ? 'wading' : 'dry'), 1, 3000)).toBeGreaterThan(0); // saltando igual duele
    expect(run('submerged', 0, 2600)).toBe(1);
    expect(run('dry', 1, 5000)).toBe(0);
  });

  it('la arena de Krakor no tiene marea', () => {
    const [minX, maxX] = level.boss.arena;
    expect(level.tide.basins.some((b) => b.x + b.w > minX && b.x < maxX)).toBe(false);
  });

  it('inmersión: seco, mojado y sumergido', () => {
    const cave = level.tide.basins.find((b) => b.id === 'cave');
    const box = (y) => ({ left: 166 * T, right: 166 * T + 12, top: y - 12, bottom: y });
    expect(immersion(box(39 * T), [cave], 0, cfg)).toBe('wading');
    expect(immersion(box(39 * T), [cave], 1, cfg)).toBe('submerged');
    expect(immersion(box(36 * T), [cave], 1, cfg)).toBe('dry');
  });
});

describe('Nivel 7 — Zulu: gancho, tracción y marca', () => {
  const anchors = level.anchors.map((a) => ({ id: a.id, x: (a.x + 0.5) * T, y: (a.y + 0.5) * T }));

  it('ancla válida e inválida: alcance 6 tiles, hacia donde mira y con línea de visión', () => {
    const [cave] = anchors;
    expect(selectAnchor({ x: cave.x - 3 * T, y: cave.y + 4 * T, facing: 1 }, anchors)?.id).toBe('anchor-cave');
    expect(selectAnchor({ x: cave.x - 3 * T, y: cave.y + 4 * T, facing: -1 }, anchors)).toBeNull(); // de espaldas
    expect(selectAnchor({ x: cave.x - 7 * T, y: cave.y, facing: 1 }, anchors)).toBeNull(); // > 6 tiles
    expect(selectAnchor({ x: cave.x - 3 * T, y: cave.y + 4 * T, facing: 1 }, anchors, () => false)).toBeNull(); // sin visión
  });

  it('cada ancla se alcanza desde una superficie pisable (centro de la mascota a ≤ 6 tiles)', () => {
    anchors.forEach((a) => {
      let ok = false;
      for (let x = Math.floor(a.x / T) - 6; x <= a.x / T + 6 && !ok; x++) {
        for (let y = 20; y < 40 && !ok; y++) {
          if (!solid.has(`${x},${y + 1}`) || solid.has(`${x},${y}`)) continue;
          const pet = { x: (x + 0.5) * T, y: (y + 1) * T - 8 };
          ok = Math.hypot(a.x - pet.x, a.y - pet.y) <= TRACKER.hook.rangeTiles * T;
        }
      }
      expect(ok, a.id).toBe(true);
    });
  });

  it('el prisma se activa con la flecha desde la repisa (misma altura, sin sólidos en el medio, dentro del alcance)', () => {
    const arrow = SECONDARY_WEAPONS.trackerArrow.projectile;
    const ledge = level.platforms.filter((p) => p.y - 1 === prism.y && p.x < prism.x - 4).sort((a, b) => b.x - a.x)[0];
    expect(ledge).toBeTruthy();
    const from = ledge.x + ledge.w - 1;
    expect((prism.x - from) * T).toBeLessThanOrEqual((arrow.speed * arrow.lifeMs) / 1000);
    for (let x = from + 1; x < prism.x; x++) expect(solid.has(`${x},${prism.y}`), `obstáculo en ${x}`).toBe(false);
    level.enemies.filter((e) => e.y === prism.y && e.x > from && e.x < prism.x).forEach((e) => expect.fail(`${e.id} tapa la flecha`));
  });

  it('gancho: dura ≤ 1,2 s, enfriamiento 1,5 s; termina al llegar o al chocar', () => {
    expect(TRACKER.hook).toMatchObject({ rangeTiles: 6, maxMs: 1200, cooldownMs: 1500 });
    expect(hookShouldEnd({ elapsedMs: 1200, distance: 99, blocked: false })).toBe(true);
    expect(hookShouldEnd({ elapsedMs: 100, distance: 5, blocked: false })).toBe(true);
    expect(hookShouldEnd({ elapsedMs: 100, distance: 99, blocked: true })).toBe(true);
    expect(hookShouldEnd({ elapsedMs: 100, distance: 99, blocked: false })).toBe(false);
  });

  it('marca: +15 % por 4 s, enfriamiento 8 s, no se acumula', () => {
    const enemy = {};
    expect(applyMark(enemy, 0)).toBe(true);
    expect(markFactor(enemy, 100)).toBeCloseTo(1.15);
    expect(applyMark(enemy, 1000)).toBe(false); // no se renueva ni acumula
    expect(enemy.markedUntil).toBe(4000);
    expect(isMarked(enemy, 4001)).toBe(false);
    expect(markFactor(enemy, 4001)).toBe(1);
    expect(applyMark(enemy, 7999)).toBe(false);
    expect(applyMark(enemy, 8000)).toBe(true);
  });

  it('Zulu conserva Rastreo (Q) y la ballesta; la flecha no perfora; Jumper sigue siendo el más fuerte', () => {
    const arrow = secondaryWeaponOf('zulu');
    expect(arrow.id).toBe('trackerArrow');
    expect(arrow.projectile.pierce).toBe(false);
    expect(arrow.unlockedBy).toBe('world2-level3');
    expect(WEAPONS.crossbow.owner).toBe('zulu');
    const jumper = Math.max(weaponDps(WEAPONS.sword), weaponDps(SECONDARY_WEAPONS.thunderBolt));
    [...Object.values(WEAPONS).filter((w) => w.id !== 'sword'), arrow].forEach((w) => expect(weaponDps(w), w.id).toBeLessThan(jumper));
  });
});

describe('Nivel 7 — compañero autónomo V1', () => {
  it('configuración del paquete y opcional', () => {
    const pkg = JSON.parse(readFileSync('PATARIA_LEVEL_07/companion_config.json', 'utf8'));
    expect(COMPANION_AI).toMatchObject({
      optional: true, maxCompanions: pkg.maxActive, suggestedCompanion: pkg.suggestedCompanion,
      followDistanceTiles: pkg.followDistanceTiles, catchupDistanceTiles: pkg.catchupDistanceTiles,
    });
    // Ajustado tras probarlo: algo más de daño que el paquete, siempre por debajo de Jumper.
    expect(COMPANION_AI.damageMultiplier).toBeGreaterThanOrEqual(pkg.damageMultiplier);
    expect(COMPANION_AI.attackCooldownMultiplier).toBeLessThanOrEqual(pkg.attackCooldownMultiplier);
    expect([...COMPANION_AI.states]).toEqual(pkg.states);
    expect(COMPANION_AI.rules).toMatchObject({ canCollectMissionItems: false, canTriggerMechanisms: false, canBlockPlayer: false, sharesHealth: false });
  });

  it('nunca duplica a la mascota activa; null = modo solitario; sólo desde el Mundo 3', () => {
    const base = { activeId: 'jumperWireEstanito', rosterIds: CHARACTER_ORDER, worldId: 'world3' };
    expect(resolveCompanion({ ...base, chosen: undefined })).toBe('zulu');
    expect(resolveCompanion({ ...base, chosen: null })).toBeNull();
    expect(resolveCompanion({ ...base, chosen: 'paloma' })).toBe('paloma');
    expect(resolveCompanion({ ...base, chosen: 'jumperWireEstanito' })).toBe('zulu');
    expect(resolveCompanion({ ...base, activeId: 'zulu', chosen: 'zulu' })).not.toBe('zulu');
    expect(resolveCompanion({ ...base, worldId: 'world2', chosen: 'zulu' })).toBeNull();
    // El selector recorre todas las opciones menos la activa y vuelve a "solo".
    const seen = [];
    let c = null;
    do { c = nextCompanionChoice(c, base); seen.push(c); } while (c !== null && seen.length < 20);
    expect(seen.at(-1)).toBeNull();
    expect(seen).not.toContain('jumperWireEstanito');
    expect(seen.length).toBe(CHARACTER_ORDER.length);
  });

  it('estados: sigue, alcanza, ataca, se recupera y se reagrupa', () => {
    expect(decide({ dx: 20, dy: 0 }).state).toBe('follow');
    expect(decide({ dx: 20, dy: 0 }).dir).toBe(0); // dentro de la distancia de seguimiento
    expect(decide({ dx: 5 * T, dy: 0 })).toMatchObject({ state: 'follow', dir: 1 });
    expect(decide({ dx: -12 * T, dy: 0 })).toMatchObject({ state: 'catchup', dir: -1, regroup: false });
    expect(decide({ dx: 25 * T, dy: 0 }).regroup).toBe(true);
    expect(decide({ dx: 2 * T, dy: 0, fallen: true }).regroup).toBe(true);
    expect(decide({ dx: 2 * T, dy: 0, stuck: true }).regroup).toBe(true);
    expect(decide({ dx: 2 * T, dy: 0, enemy: { dx: T, dy: 0 } })).toMatchObject({ state: 'attack', attack: true });
    expect(decide({ dx: 2 * T, dy: 0, enemy: { dx: 3 * T, dy: 0 } })).toMatchObject({ state: 'attack', attack: false, dir: 1 });
    expect(decide({ dx: 2 * T, dy: 0, recovering: true }).state).toBe('recover');
  });

  it('combate: esquiva avisos, guarda distancia, no golpea escudos y no se pega al enemigo', () => {
    // gap = borde a borde; dx sólo da la dirección.
    const at = (enemy) => decide({ dx: 2 * T, dy: 0, enemy: { dy: 0, dx: enemy.gap + T, ...enemy } });
    expect(at({ gap: 0.8 * T })).toMatchObject({ attack: true, dir: 0 }); // en su alcance
    expect(at({ gap: T, threat: true })).toMatchObject({ attack: false, dir: -1, jump: true }); // aviso encima: salta atrás
    expect(at({ gap: 3 * T, threat: true })).toMatchObject({ attack: false, dir: -1, jump: false }); // aviso: retrocede
    expect(at({ gap: T, dx: -2 * T, threat: true })).toMatchObject({ dir: 1 });
    expect(at({ gap: 0.6 * T, cooling: true })).toMatchObject({ attack: false, dir: -1 }); // enfriando: se aparta
    expect(at({ gap: T, shielded: true })).toMatchObject({ attack: false, dir: 0 }); // escudo: espera en su alcance
    expect(at({ gap: 3 * T, shielded: true })).toMatchObject({ attack: false, dir: 1 }); // y se acerca hasta él
    expect(at({ gap: 0.2 * T })).toMatchObject({ dir: -1 }); // pegado: toma distancia
    expect(at({ gap: 3 * T })).toMatchObject({ attack: false, dir: 1 }); // lejos: se acerca
  });

  it('fuera de combate vuelve tarde (checkpoint o 30 s), con invulnerabilidad y empujón', () => {
    expect(COMPANION_AI.recoverMs).toBeGreaterThanOrEqual(30000);
    expect(COMPANION_AI.hurtInvulnerableMs).toBeGreaterThanOrEqual(1500);
    expect(COMPANION_AI.minGapTiles).toBeLessThan(COMPANION_AI.attackRangeTiles);
  });

  it('salta obstáculos simples y huecos; ataque reducido, por debajo de Jumper', () => {
    expect(shouldJump({ onGround: true, dir: 1, blockedAhead: true, dx: 50, dy: 0 })).toBe(true);
    expect(shouldJump({ onGround: true, dir: 1, gapAhead: true, dx: 50, dy: 0 })).toBe(true);
    expect(shouldJump({ onGround: true, dir: 1, dx: 30, dy: -3 * T })).toBe(true);
    expect(shouldJump({ onGround: false, dir: 1, blockedAhead: true, dx: 50, dy: 0 })).toBe(false);
    expect(shouldJump({ onGround: true, dir: 0, blockedAhead: true, dx: 0, dy: 0 })).toBe(false);
    const a = companionAttack(WEAPONS.crossbow);
    expect(a.damage).toBeCloseTo(WEAPONS.crossbow.damage * COMPANION_AI.damageMultiplier);
    expect(a.cooldownMs).toBeCloseTo(WEAPONS.crossbow.cooldownMs * COMPANION_AI.attackCooldownMultiplier);
    expect(a.damage).toBeLessThan(WEAPONS.crossbow.damage);
    expect(weaponDps({ damage: a.damage, cooldownMs: a.cooldownMs })).toBeLessThan(weaponDps(WEAPONS.sword));
  });
});

describe('Nivel 7 — Krakor, arte y dificultad', () => {
  it('Krakor: minijefe de 2 fases (50 %), aviso ≥ 850 ms, ventana 2,4 s, máximo 2 invocaciones', () => {
    const k = BOSS_TYPES.krakor;
    expect(k.rank).toBe('miniboss');
    expect(k.phases.map((p) => p.fromHpRatio)).toEqual([1, 0.5]);
    expect(k.maxSummons).toBe(2);
    expect(ENEMY_TYPES[k.summonType]).toBeTruthy();
    k.phases.forEach((p) => {
      expect(p.recoverMs).toBe(2400);
      expect(p.windupMs * LEVEL_DIFFICULTY.coast.telegraphMs, `aviso fase ${p.id}`).toBeGreaterThanOrEqual(850);
    });
    const kinds = (p) => new Set(p.sequence.flat());
    expect([...kinds(k.phases[0])].sort()).toEqual(['slam', 'swipe']);
    ['summon', 'coral'].forEach((x) => expect(kinds(k.phases[1]).has(x), x).toBe(true));
    expect(k.phases[1].coral.width).toBeGreaterThan(0);
    expect(PROJECTILES[k.projectile]).toBeTruthy();
    // El jefe del nivel 6 no cambió.
    expect(BOSS_TYPES.rootGuardian.phases.map((p) => p.fromHpRatio)).toEqual([1, 0.65, 0.3]);
  });

  it('Krakor recorre todo el arena sin obstáculos', () => {
    const tall = Math.ceil(BOSS_TYPES.krakor.body.height / T);
    const [minX, maxX] = level.boss.arena;
    const floor = level.boss.y + 1;
    for (let x = minX + 1; x < maxX; x++) {
      for (let y = floor - tall; y < floor; y++) expect(solid.has(`${x},${y}`), `obstáculo en (${x},${y})`).toBe(false);
    }
  });

  it('arte del paquete 07: tema, enemigos, Krakor, efectos, íconos y escenas', () => {
    const objects = frames(ATLASES.L7_OBJECTS.json);
    const enemies = frames(ATLASES.L7_ENEMIES.json);
    const boss = frames(ATLASES.L7_BOSS.json);
    Object.values(LEVEL_THEMES.coast.objects).filter((o) => o.atlas === ATLASES.L7_OBJECTS.key)
      .forEach(({ frame }) => expect(objects.has(frame), frame).toBe(true));
    [LEVEL_THEMES.coast.background.base, ...Object.values(LEVEL_THEMES.coast.backdrops)]
      .forEach((key) => expect(Object.values(IMAGES).some((img) => img.key === key), key).toBe(true));
    Object.values(FX_ANIMATIONS).filter((fx) => fx.atlas === ATLASES.L7_OBJECTS.key).forEach(({ prefix, frames: n }) => {
      for (let i = 0; i < n; i++) expect(objects.has(`${prefix}${i}`), `${prefix}${i}`).toBe(true);
    });
    Object.values(ENEMY_TYPES).filter((t) => t.pack === 'l7').forEach((t) => Object.values(t.anims)
      .forEach((a) => a.frames.forEach((f) => expect(enemies.has(`${t.id}_${f}`), `${t.id}_${f}`).toBe(true))));
    const k = BOSS_TYPES.krakor;
    Object.values(k.art.anims).forEach((a) => a.frames.forEach((f) => expect(boss.has(`${k.art.prefix}_${f}`), f).toBe(true)));
    ['jellySpark', 'spectralShot', 'bubbleShot'].forEach((p) => expect(objects.has(PROJECTILES[p].art), p).toBe(true));
    ['companion_follow', 'companion_attack', 'companion_recover', 'anchor', 'seal', 'prism'].forEach((f) => expect(objects.has(f), f).toBe(true));
  });

  it('dificultad 46/100: respecto del nivel 6, vida ×1,06, daño ×1,04, velocidad ×1,02', () => {
    const l6 = resolveDifficulty('world2', 'ancientTree');
    const l7 = resolveDifficulty('world3', 'coast');
    expect(l7.enemyHp / l6.enemyHp).toBeCloseTo(1.06, 2);
    expect(l7.enemyDamage / l6.enemyDamage).toBeCloseTo(1.04, 2);
    expect(l7.enemySpeed / l6.enemySpeed).toBeCloseTo(1.02, 2);
    expect(WORLD_SCALING.world3.hp).toBe(1.75);
    level.enemies.forEach((e) => resolveEnemy(e, l7).attacks.forEach((a) => {
      if (a.params.telegraphMs != null) expect(a.params.telegraphMs, e.id).toBeGreaterThanOrEqual(750);
    }));
  });
});
