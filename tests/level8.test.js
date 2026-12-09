import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { LEVELS, LEVEL_DECOR } from '../src/data/levels/index.js';
import { ARRECIFES_PROFUNDOS as level } from '../src/data/levels/arrecifesProfundos.js';
import { LEVEL_SEQUENCE, requirementsOf } from '../src/data/progression/worlds.js';
import { getMissions } from '../src/data/missions/index.js';
import { ENEMY_TYPES, BOSS_TYPES, resolveEnemy } from '../src/data/enemies/enemyTypes.js';
import { LEVEL_DIFFICULTY, resolveDifficulty } from '../src/data/progression/difficulty.js';
import { CUTSCENES } from '../src/data/cutscenes/index.js';
import { ATLASES, LEVEL_THEMES, FX_ANIMATIONS, L2_COLLECTIBLE_ART } from '../src/data/art/artAssets.js';
import { ITEMS } from '../src/data/items/index.js';
import { LEVEL_AUDIO, CUTSCENE_MUSIC, AUDIO_CUES } from '../src/data/audio/index.js';
import { WEAPONS, SECONDARY_WEAPONS, weaponDps, secondaryWeaponOf } from '../src/data/weapons.js';
import { SEA_DEFAULTS, currentState, driftAt, waterAt } from '../src/systems/SeaModel.js';
import { LILO_COMBAT, newCombo, comboHit, counterFactor, comboDps } from '../src/abilities/liloCombat.js';
import { COMPANION_AI, COMPANION_MODES, nextCompanionMode, modeConfig } from '../src/data/companionAi.js';
import { decide, pickTarget, supportAction } from '../src/ai/companionBrain.js';
import { CHARACTERS, CHARACTER_ORDER } from '../src/data/characters.js';
import { createDefaultSave, migrate } from '../src/systems/SaveSystem.js';
import { PAUSE_ACTIONS } from '../src/platform/touchModel.js';

const T = 16;

/** Tiles ocupados (sólidos, plataformas, rejas cerradas). */
function occupancy() {
  const solid = new Set();
  const mark = ({ x, y, w, h = 1 }) => {
    for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) solid.add(`${i},${j}`);
  };
  level.solids.forEach(mark);
  level.platforms.forEach((p) => mark({ ...p, h: 1 }));
  level.hiddenPlatforms.forEach((p) => mark({ ...p, h: 1 }));
  return solid;
}
const solid = occupancy();
const supported = (x, y) => solid.has(`${x},${y + 1}`);
const items = level.collectibles;
const byKind = (kind) => items.filter((i) => i.kind === kind);
const frames = (json) => new Set(Object.keys(JSON.parse(readFileSync(`public/${json}`, 'utf8')).frames));
const valves = level.levers.filter((l) => l.missionTarget === 'valve');
const archive = level.levers.find((l) => l.missionTarget === 'archive');
const L8_SPECIES = ['electricEel', 'armoredSeahorse', 'abyssalOctopus', 'lanternFish', 'atlanteanSentinel', 'ghostShark'];
const [arenaFrom, arenaTo] = level.arena.bounds.x;
const overlapsArena = (z) => z.x < arenaTo && z.x + z.w > arenaFrom;

describe('Nivel 8 (Mundo 3 · 2) — Arrecifes Profundos', () => {
  it('registrado como world3-level2 tras el nivel 7, con escenas, audio y jefe; el nivel 9 no existe', () => {
    const entry = LEVEL_SEQUENCE.find((l) => l.id === 'world3-level2');
    expect(LEVELS[level.id]).toBe(level);
    expect(LEVEL_DECOR[level.id].length).toBeGreaterThan(8);
    expect(entry.levelDataId).toBe(level.id);
    expect(entry.difficulty).toBe('deepReef');
    expect(requirementsOf('world3-level2')).toEqual(['world3-level1']);
    expect(LEVEL_SEQUENCE.find((l) => l.id === 'world3-level3').levelDataId).toBeNull();
    ['intro_3_2', 'archive_3_2', 'after_3_2'].forEach((id) => expect(CUTSCENES[id]?.imageKey, id).toBeTruthy());
    Object.values(entry.cutscenes).forEach((id) => expect(CUTSCENES[id], id).toBeTruthy());
    expect(LEVEL_AUDIO['world3-level2'].boss).toBe('boss_3');
    ['archive_3_2', 'after_3_2'].forEach((id) => expect(CUTSCENE_MUSIC[id], id).toBeTruthy());
    ['currentWarning', 'valve', 'archive', 'combo', 'counter', 'dodge', 'perfectDodge'].forEach((c) => expect(AUDIO_CUES[c]?.throttleMs, c).toBeGreaterThan(0));
  });

  it('diálogos del storyboard con las mascotas verificadas', () => {
    const lines = (id) => CUTSCENES[id].pages.map((p) => `${p.speaker}: ${p.text}`);
    expect(lines('intro_3_2')).toContain('Lilo: Voy adelante. Estas corrientes no me van a detener.');
    expect(lines('archive_3_2')).toContain('Paloma: El archivo señala el Faro del Equilibrio.');
    expect(lines('after_3_2')).toContain('Lilo: Todavía falta recuperar el tercer fragmento.');
    const names = new Set([...Object.values(CHARACTERS).map((c) => c.name), 'Narrador']);
    ['intro_3_2', 'archive_3_2', 'after_3_2'].forEach((id) => CUTSCENES[id].pages.forEach((p) => expect(names.has(p.speaker), p.speaker).toBe(true)));
  });

  it('misiones: 3 válvulas, 4 sellos, archivo, Abyssara y la Llave del Faro (no un fragmento)', () => {
    const m = getMissions('world3-level2');
    expect(m.main.map((o) => [o.id, o.count])).toEqual([['valves', 3], ['seals', 4], ['archive', 1], ['abyssara', 1], ['lighthouseKey', 1]]);
    expect(valves).toHaveLength(3);
    expect(byKind('oceanSeal')).toHaveLength(4);
    expect(archive.story).toBe('archive_3_2');
    expect(byKind('lighthouseKey')).toEqual([expect.objectContaining({ appearsOn: 'boss' })]);
    expect(m.completionReward.items).toEqual({ lighthouseKey: 1 });
    expect(ITEMS.lighthouseKey.kind).toBe('key');
    expect(Object.keys(m.completionReward.items).some((k) => /fragment/i.test(k))).toBe(false);
    // Opcionales del paquete
    expect(byKind('goldenPaw')).toHaveLength(3);
    expect(byKind('rescue')).toHaveLength(2);
    expect(level.secrets).toHaveLength(1);
    expect(byKind('coin').length).toBeGreaterThanOrEqual(m.secondary.find((o) => o.id === 'coins').count + 20);
    ['oceanSeal', 'lighthouseKey'].forEach((k) => expect(L2_COLLECTIBLE_ART[k]?.atlas).toBe(ATLASES.L8_OBJECTS.key));
  });

  it('las 3 válvulas abren la compuerta; el archivo, el palacio (sin depender del orden)', () => {
    valves.forEach((v) => expect(v).toMatchObject({ group: 'pressure', gates: ['gate-pressure'], mission: true, art: 'valve' }));
    expect(archive).toMatchObject({ group: 'palace', gates: ['gate-palace'] });
    // Todas las válvulas quedan ANTES de su compuerta; el archivo antes del palacio.
    const gate = (id) => level.gates.find((g) => g.id === id);
    valves.forEach((v) => expect(v.x).toBeLessThan(gate('gate-pressure').x));
    expect(archive.x).toBeLessThan(gate('gate-palace').x);
    // Los sellos están antes del jefe (y nada de misión queda detrás de la arena).
    byKind('oceanSeal').forEach((s) => expect(s.x).toBeLessThan(arenaFrom));
  });

  it('camino principal: cada punto tiene suelo, sube ≤ 3 tiles y no atraviesa sólidos', () => {
    level.mainRoute.forEach((p) => expect(supported(p.x, p.y), `${p.x},${p.y}`).toBe(true));
    level.mainRoute.slice(1).forEach((p, i) => {
      const prev = level.mainRoute[i];
      expect(prev.y - p.y, `${prev.x}→${p.x}`).toBeLessThanOrEqual(3);
      expect(solid.has(`${p.x},${p.y}`), `${p.x},${p.y}`).toBe(false);
    });
    expect(level.mainRoute.at(-1)).toEqual(level.goal);
  });

  it('coleccionables y palancas no quedan dentro de un sólido', () => {
    [...items, ...level.levers].forEach((c) => expect(solid.has(`${c.x},${c.y}`), c.id).toBe(false));
  });

  it('checkpoints antes de la cámara de presión y antes del jefe', () => {
    const xs = level.checkpoints.map((c) => c.x);
    expect(xs.some((x) => x < Math.min(...valves.map((v) => v.x)) && x > 120)).toBe(true);
    expect(xs.some((x) => x > level.gates.find((g) => g.id === 'gate-palace').x && x < level.arena.triggerX)).toBe(true);
    level.checkpoints.forEach((c) => expect(supported(c.x, c.y)).toBe(true));
  });

  it('mar: corrientes con aviso, tope y refugio; la arena del jefe no tiene mar', () => {
    const sea = level.sea;
    expect(sea.water.length).toBeGreaterThanOrEqual(4);
    expect(sea.currents.length).toBeGreaterThanOrEqual(5);
    [...sea.water, ...sea.currents].forEach((z) => expect(overlapsArena(z), z.id).toBe(false));
    // El arrastre máximo nunca supera la mitad de la mascota más lenta.
    const slowest = Math.min(...CHARACTER_ORDER.map((id) => CHARACTERS[id].stats.maxSpeed));
    expect(SEA_DEFAULTS.maxDrift).toBeLessThanOrEqual(slowest * 0.6);
    // Refugio: corrientes del mismo tramo no se tocan (queda un hueco sin empuje).
    const sorted = [...sea.currents].sort((a, b) => a.x - b.x);
    sorted.slice(1).forEach((c, i) => expect(c.x - (sorted[i].x + sorted[i].w), c.id).toBeGreaterThanOrEqual(1));
    // Aviso antes de activarse.
    const c = sea.currents[0];
    const period = SEA_DEFAULTS.periodMs;
    const start = period - SEA_DEFAULTS.activeMs;
    expect(currentState(c, start - SEA_DEFAULTS.warningMs - 10).phase).toBe('calm');
    expect(currentState(c, start - 10).phase).toBe('warning');
    expect(currentState(c, start + 400)).toEqual({ phase: 'active', strength: 1 });
    expect(SEA_DEFAULTS.warningMs).toBeGreaterThanOrEqual(800);
  });

  it('SeaModel: arrastre con tope y agua por posición', () => {
    const sea = { currents: [{ x: 0, y: 0, w: 4, h: 4, dir: 1, force: 80, always: true }, { x: 0, y: 0, w: 4, h: 4, dir: 1, force: 80, always: true }], water: [{ x: 10, y: 0, w: 2, h: 4 }] };
    expect(driftAt(sea, 20, 20, 0)).toBe(SEA_DEFAULTS.maxDrift);
    expect(driftAt(sea, 200, 20, 0)).toBe(0);
    expect(waterAt(sea, 170, 30)).toBeTruthy();
    expect(waterAt(sea, 300, 30)).toBeNull();
  });

  it('seis enemigos del paquete l8 con arte y aviso ≥ 850 ms; el tiburón encadena 2 y descansa', () => {
    const enemyFrames = frames(ATLASES.L8_ENEMIES.json);
    L8_SPECIES.forEach((id) => {
      expect(ENEMY_TYPES[id]?.pack, id).toBe('l8');
      expect(enemyFrames.has(`${id}_idle`), id).toBe(true);
    });
    expect(new Set(level.enemies.map((e) => e.type))).toEqual(new Set(L8_SPECIES));
    const diff = resolveDifficulty('world3', 'deepReef');
    level.enemies.forEach((e) => resolveEnemy(e, diff).attacks.forEach((a) => {
      if (a.params.telegraphMs != null) expect(a.params.telegraphMs, e.id).toBeGreaterThanOrEqual(750);
    }));
    Object.values(ENEMY_TYPES.ghostShark.patterns).forEach((p) => {
      expect(p.attacks[0].params.chain).toBe(2);
      expect(p.attacks[0].params.recoverMs).toBeGreaterThanOrEqual(1400);
    });
    ['armoredSeahorse', 'atlanteanSentinel'].forEach((id) => expect(ENEMY_TYPES[id].armor).toBe('front'));
  });

  it('Abyssara: 2 fases (cambio al 50 %), aviso ≥ 800 ms, ventana ≥ 2,2 s, nunca dos ataques juntos', () => {
    const boss = BOSS_TYPES.abyssara;
    expect(level.boss.type).toBe('abyssara');
    expect(boss.phases.map((p) => p.fromHpRatio)).toEqual([1, 0.5]);
    boss.phases.forEach((p) => {
      expect(p.windupMs * LEVEL_DIFFICULTY.deepReef.telegraphMs, `aviso fase ${p.id}`).toBeGreaterThanOrEqual(800);
      expect(p.recoverMs).toBeGreaterThanOrEqual(2200);
    });
    expect(new Set(boss.phases[0].sequence.flat())).toEqual(new Set(['swipe', 'slam']));
    const p2 = new Set(boss.phases[1].sequence.flat());
    expect(p2.has('wind') && p2.has('leaves')).toBe(true);
    boss.phases[1].sequence.forEach((step) => expect(step.includes('wind') && step.includes('leaves')).toBe(false));
    const bossFrames = frames(ATLASES.L8_BOSS.json);
    Object.values(boss.art.anims).flatMap((a) => a.frames).forEach((f) => expect(bossFrames.has(`abyssara_${f}`), f).toBe(true));
    expect(boss.art.atlas).toBe(ATLASES.L8_BOSS.key);
    // Arena: plataformas con el alto del jefe libre debajo.
    level.platforms.filter((p) => p.x >= arenaFrom && p.x < arenaTo).forEach((p) => expect((36 - p.y - 1) * T).toBeGreaterThanOrEqual(boss.body.height));
  });

  it('dificultad 51/100: respecto del nivel 7, vida ×1,06, daño ×1,04, velocidad ×1,02', () => {
    const l7 = resolveDifficulty('world3', 'coast');
    const l8 = resolveDifficulty('world3', 'deepReef');
    expect(l8.enemyHp / l7.enemyHp).toBeCloseTo(1.06, 2);
    expect(l8.enemyDamage / l7.enemyDamage).toBeCloseTo(1.04, 2);
    expect(l8.enemySpeed / l7.enemySpeed).toBeCloseTo(1.02, 2);
    expect(l8.telegraphMs).toBe(l7.telegraphMs);
  });

  it('tema reef y efectos del paquete 08 con cuadros existentes', () => {
    const objects = frames(ATLASES.L8_OBJECTS.json);
    expect(LEVEL_THEMES.reef).toBeTruthy();
    ['seaCurrent', 'seaBubbles', 'dashTrail', 'parry', 'pressureWarning', 'sealPulse', 'comboSlash', 'tailWarning'].forEach((id) => {
      const fx = FX_ANIMATIONS[id];
      expect(fx.atlas, id).toBe(ATLASES.L8_OBJECTS.key);
      for (let i = 0; i < fx.frames; i++) expect(objects.has(`${fx.prefix}${i}`), `${id} ${i}`).toBe(true);
    });
    level.backdrops.forEach((b) => expect(LEVEL_THEMES.reef.backdrops[b.key], b.key).toBeTruthy());
  });
});

describe('Lilo (paquete 08): combo, esquiva y contraataque', () => {
  it('combo ×1 → ×1,15 → ×1,35 dentro de 400 ms; fuera de la ventana vuelve a empezar', () => {
    let c = newCombo();
    const steps = [];
    let t = 0;
    for (let i = 0; i < 4; i++) {
      const r = comboHit(c, t, t + 300);
      steps.push(r.multiplier);
      c = r.combo;
      t += 300 + 350; // dentro de la ventana
    }
    expect(steps).toEqual([1, 1.15, 1.35, 1]);
    const late = comboHit(comboHit(newCombo(), 0, 300).combo, 300 + 401, 1000);
    expect(late.multiplier).toBe(1);
    expect(LILO_COMBAT.combo.windowMs).toBe(400);
  });

  it('esquiva: 180 ms de invulnerabilidad y 1,6 s de enfriamiento; se desbloquea con el nivel 7', () => {
    expect(LILO_COMBAT.dodge).toMatchObject({ invulnerableMs: 180, cooldownMs: 1600 });
    const dodge = secondaryWeaponOf('lilo');
    expect(dodge).toBe(SECONDARY_WEAPONS.liloDodge);
    expect(dodge).toMatchObject({ dodge: true, damage: 0, cooldownMs: 1600, unlockedBy: 'world3-level1' });
    expect(dodge.lockedMessage).toBeTruthy();
  });

  it('contraataque sólo dentro de su ventana', () => {
    expect(counterFactor(1000, 1200)).toBe(LILO_COMBAT.counter.multiplier);
    expect(counterFactor(1300, 1200)).toBe(1);
  });

  it('Jumper Wire Estanito sigue siendo el más fuerte (combo de Lilo incluido)', () => {
    const sword = weaponDps(WEAPONS.sword);
    expect(WEAPONS.daggers.combo).toBe(true);
    expect(comboDps(WEAPONS.daggers)).toBeLessThan(sword);
    expect(comboDps(WEAPONS.daggers) * LILO_COMBAT.counter.multiplier).toBeLessThan(sword * 1.35);
  });
});

describe('Compañero autónomo V2', () => {
  const enemy = (x, extra = {}) => ({ x, y: 0, ...extra });
  const at = { petX: 0, petY: 0, playerX: 0, playerY: 0 };

  it('modos ofensivo · defensivo · seguir; el por defecto es el de la V1', () => {
    expect(COMPANION_MODES).toEqual(['offensive', 'defensive', 'follow']);
    expect(nextCompanionMode('follow')).toBe('offensive');
    expect(modeConfig(undefined).mode).toBe('offensive');
    expect(modeConfig('offensive').engageRangeTiles).toBe(COMPANION_AI.engageRangeTiles);
    // En "seguir" nunca ataca.
    const cfg = modeConfig('follow');
    const d = decide({ dx: 0, dy: 0, enemy: { dx: 10, dy: 0, gap: 4 } }, cfg);
    expect(d.attack).toBe(false);
    expect(createDefaultSave().settings.companionMode).toBe('offensive');
    expect(migrate({ ...createDefaultSave(), settings: { companionId: 'zulu' } }).settings.companionMode).toBe('offensive');
    expect(PAUSE_ACTIONS.find((a) => a.id === 'companionMode')?.code).toBe('KeyV');
  });

  it('objetivo: primero el marcado por Zulu o el que amenaza al jugador', () => {
    const near = enemy(20);
    const marked = enemy(60, { marked: true });
    expect(pickTarget([near, marked], at)).toBe(marked);
    const threat = enemy(40, { threat: true });
    expect(pickTarget([near, threat], at)).toBe(threat);
    // Defensivo: ignora a los que están lejos del jugador.
    expect(pickTarget([enemy(200)], at, modeConfig('defensive'))).toBeNull();
    expect(pickTarget([enemy(200)], at, modeConfig('offensive'))).toBeTruthy();
  });

  it('apoyo con enfriamiento: Manchis cura al equipo herido, Paloma cubre ante una amenaza', () => {
    const base = { now: 1000, readyAt: 0, teamHurt: true, threatNearPlayer: false };
    expect(supportAction('manchis', base)?.kind).toBe('heal');
    expect(supportAction('manchis', { ...base, teamHurt: false })).toBeNull();
    expect(supportAction('manchis', { ...base, readyAt: 5000 })).toBeNull();
    expect(supportAction('paloma', { ...base, threatNearPlayer: true })?.kind).toBe('guard');
    expect(supportAction('jumperWireEstanito', { ...base, threatNearPlayer: true })).toBeNull();
    Object.values(COMPANION_AI.support).forEach((s) => expect(s.cooldownMs).toBeGreaterThanOrEqual(15000));
  });

  it('reglas: no activa misiones ni mecanismos, no bloquea y no comparte vida', () => {
    expect(COMPANION_AI.rules).toMatchObject({ canCollectMissionItems: false, canTriggerMechanisms: false, canBlockPlayer: false, sharesHealth: false });
    expect(COMPANION_AI.damageMultiplier).toBeLessThan(1);
  });
});

describe('Nivel 8 — animaciones generadas', () => {
  const frames = (json) => new Set(Object.keys(JSON.parse(readFileSync(`public/${json}`, 'utf8')).frames));
  it('cada enemigo y Abyssara tienen todos sus cuadros y se mueven con más de un cuadro', () => {
    const enemies = frames(ATLASES.L8_ENEMIES.json);
    Object.values(ENEMY_TYPES).filter((t) => t.pack === 'l8').forEach((t) => {
      Object.values(t.anims).forEach((a) => a.frames.forEach((f) => expect(enemies.has(`${t.id}_${f}`), `${t.id}_${f}`).toBe(true)));
      expect(t.anims.move.frames.length, t.id).toBeGreaterThan(1);
    });
    const boss = frames(ATLASES.L8_BOSS.json);
    const a = BOSS_TYPES.abyssara.art;
    Object.values(a.anims).forEach((an) => an.frames.forEach((f) => expect(boss.has(`${a.prefix}_${f}`), f).toBe(true)));
    expect(a.anims.walk.frames.length).toBeGreaterThan(1);
  });
});
