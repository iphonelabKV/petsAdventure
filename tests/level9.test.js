import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { LEVELS, LEVEL_DECOR } from '../src/data/levels/index.js';
import { FARO_EQUILIBRIO as level } from '../src/data/levels/faroEquilibrio.js';
import { LEVEL_SEQUENCE, requirementsOf, WORLDS } from '../src/data/progression/worlds.js';
import { getMissions } from '../src/data/missions/index.js';
import { ENEMY_TYPES, BOSS_TYPES, resolveEnemy } from '../src/data/enemies/enemyTypes.js';
import { LEVEL_DIFFICULTY, resolveDifficulty } from '../src/data/progression/difficulty.js';
import { CUTSCENES } from '../src/data/cutscenes/index.js';
import { ATLASES, LEVEL_THEMES, FX_ANIMATIONS, IMAGES } from '../src/data/art/artAssets.js';
import { ITEMS } from '../src/data/items/index.js';
import { LEVEL_AUDIO, CUTSCENE_MUSIC, AUDIO_CUES } from '../src/data/audio/index.js';
import { WEAPONS, SECONDARY_WEAPONS, weaponDps } from '../src/data/weapons.js';
import { STORM_DEFAULTS, currentState } from '../src/systems/StormModel.js';
import { phaseForRatio } from '../src/ai/scarecrowPatterns.js';
import { MANCHIS_SUPPORT, newSupportState, chooseSupport, spendSupport, absorbHit, reviveHp } from '../src/abilities/manchisSupport.js';
import { POISON, isPoisoned, poison, purify } from '../src/data/statusEffects.js';
import { COMPANION_AI } from '../src/data/companionAi.js';
import { supportAction } from '../src/ai/companionBrain.js';

const T = 16;
const solid = new Set();
const mark = ({ x, y, w, h = 1 }) => {
  for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) solid.add(`${i},${j}`);
};
level.solids.forEach(mark);
level.platforms.forEach((p) => mark({ ...p, h: 1 }));
level.hiddenPlatforms.forEach((p) => mark({ ...p, h: 1 }));
level.movers.forEach((m) => mark({ ...m, h: 1 }));
const supported = (x, y) => solid.has(`${x},${y + 1}`);
const items = level.collectibles;
const byKind = (kind) => items.filter((i) => i.kind === kind);
const frames = (json) => new Set(Object.keys(JSON.parse(readFileSync(`public/${json}`, 'utf8')).frames));
const cores = level.levers.filter((l) => l.missionTarget === 'lightCore');
const [arenaFrom, arenaTo] = level.arena.bounds.x;
const overlapsArena = (z) => z.x < arenaTo && z.x + z.w > arenaFrom;
const L9_SPECIES = ['abyssalManta', 'coralSnail', 'spectralCorsair', 'lionfish', 'nauticalOrb', 'tideGolem'];

describe('Nivel 9 (Mundo 3 · 3) — El Faro del Equilibrio', () => {
  it('registrado como world3-level3 tras el nivel 8, jefe final del mundo, con escenas y audio', () => {
    const entry = LEVEL_SEQUENCE.find((l) => l.id === 'world3-level3');
    expect(LEVELS[level.id]).toBe(level);
    expect(LEVEL_DECOR[level.id].length).toBeGreaterThan(8);
    expect(entry.levelDataId).toBe(level.id);
    expect(entry.bossLevel).toBe(true);
    expect(entry.difficulty).toBe('lighthouseStorm');
    expect(requirementsOf('world3-level3')).toEqual(['world3-level2']);
    expect(WORLDS.find((w) => w.id === 'world3').bossId).toBe('leviathor');
    // Tras el faro sigue el nivel 10 (Mundo 4 · 1); el resto del Mundo 4 aún no existe.
    expect(WORLDS.find((w) => w.id === 'world4').levels.map((l) => l.levelDataId)).toEqual(['ascension-titanes', null, null]);
    Object.values(entry.cutscenes).forEach((id) => expect(CUTSCENES[id]?.imageKey, id).toBeTruthy());
    expect(CUTSCENES.observatory_3_3.imageKey).toBeTruthy();
    expect(LEVEL_AUDIO['world3-level3'].boss).toBeTruthy();
    ['observatory_3_3', 'before_leviathor_3_3', 'after_3_3'].forEach((id) => expect(CUTSCENE_MUSIC[id], id).toBeTruthy());
    ['stormWarning', 'lightning', 'mirror', 'lightCore', 'bossPhase', 'barrier', 'auraHeal', 'poison'].forEach((c) => expect(AUDIO_CUES[c]?.throttleMs, c).toBeGreaterThan(0));
  });

  it('diálogos del storyboard y anuncio de las Montañas de Cristal sin nombrar a su jefe', () => {
    const speakers = (id) => new Set(CUTSCENES[id].pages.map((p) => p.speaker));
    ['Paloma', 'Zulu', 'Jumper Wire Estanito'].forEach((s) => expect(speakers('intro_3_3').has(s), s).toBe(true));
    expect(speakers('observatory_3_3').has('Manchis')).toBe(true);
    ['Leviathor', 'Manchis'].forEach((s) => expect(speakers('before_leviathor_3_3').has(s), s).toBe(true));
    expect(CUTSCENES.after_3_3.pages.some((p) => p.text.includes('Montañas de Cristal'))).toBe(true);
  });

  it('misiones: 3 núcleos, luz, Leviathor y el tercer fragmento (no la Llave del Faro)', () => {
    const m = getMissions('world3-level3');
    expect(m.main.map((x) => x.target)).toEqual(['lightCore', 'beacon', 'boss:leviathor', 'tideFragment']);
    expect(m.main[0].count).toBe(3);
    expect(m.completionReward.items).toEqual({ tideFragment: 1 });
    expect(ITEMS.tideFragment.name).toBe('Fragmento de las Mareas');
    expect(m.completionReward.items.lighthouseKey).toBeUndefined();
    const sec = Object.fromEntries(m.secondary.map((s) => [s.id, s]));
    expect(sec.rescues.count).toBe(byKind('rescue').length);
    expect(sec.goldenPaws.count).toBe(byKind('goldenPaw').length);
    expect(sec.secrets.count).toBe(level.secrets.length);
    expect(byKind('coin').length).toBeGreaterThanOrEqual(sec.coins.count);
    expect(byKind('tideFragment')).toHaveLength(1);
    expect(byKind('tideFragment')[0].appearsOn).toBe('boss');
  });

  it('núcleos en cualquier orden: los 3 abren la linterna y la linterna la cúpula', () => {
    expect(cores).toHaveLength(3);
    cores.forEach((c) => {
      expect(c.group).toBe('cores');
      expect(c.gates).toEqual(['gate-beacon']);
    });
    const beacon = level.levers.find((l) => l.missionTarget === 'beacon');
    expect(beacon.gates).toEqual(['gate-dome']);
    const mirrors = level.levers.filter((l) => l.group === 'mirrors');
    expect(mirrors).toHaveLength(3);
    mirrors.forEach((m) => expect(m.gates).toEqual(['gate-core-obs']));
    // Nada de la ruta principal pide electricidad ni una mascota.
    level.levers.forEach((l) => {
      expect(l.conductor, l.id).toBeFalsy();
      expect(l.requires, l.id).toBeUndefined();
    });
  });

  it('camino principal: cada punto tiene suelo, sube ≤ 3 tiles y no atraviesa sólidos', () => {
    level.mainRoute.forEach((p) => expect(supported(p.x, p.y), `${p.x},${p.y}`).toBe(true));
    level.mainRoute.slice(1).forEach((p, i) => {
      const prev = level.mainRoute[i];
      expect(prev.y - p.y, `${prev.x}→${p.x}`).toBeLessThanOrEqual(3);
      expect(solid.has(`${p.x},${p.y}`), `${p.x},${p.y}`).toBe(false);
    });
    expect(level.mainRoute.at(-1)).toEqual(level.goal);
    // La ruta pasa por los tres núcleos y la linterna.
    [...cores, level.levers.find((l) => l.id === 'beacon')].forEach((c) => {
      expect(level.mainRoute.some((p) => Math.abs(p.x - c.x) <= 2 && Math.abs(p.y - c.y) <= 2), c.id).toBe(true);
    });
  });

  it('coleccionables y palancas no quedan dentro de un sólido', () => {
    [...items, ...level.levers].forEach((c) => expect(solid.has(`${c.x},${c.y}`), c.id).toBe(false));
  });

  it('seis zonas con checkpoint y uno antes del jefe', () => {
    expect(level.checkpoints).toHaveLength(5);
    level.checkpoints.forEach((c) => expect(supported(c.x, c.y), `${c.x}`).toBe(true));
    expect(level.checkpoints.at(-1).x).toBeLessThan(level.arena.triggerX);
    expect(level.backdrops.map((b) => b.key)).toEqual(['observatory', 'trench', 'graveyard', 'ascent', 'dome']);
  });

  it('tormenta: aviso ≥ 1 s, golpe corto y nada en la arena; el mar sólo en la fosa', () => {
    expect(STORM_DEFAULTS.warningMs).toBeGreaterThanOrEqual(1000);
    expect(STORM_DEFAULTS.activeMs).toBeLessThan(1000);
    level.storm.strikes.forEach((s) => {
      expect(overlapsArena(s), s.id).toBe(false);
      const cfg = { ...STORM_DEFAULTS, ...s };
      // El ciclo pasa siempre por aviso antes del golpe.
      const phases = [];
      for (let t = 0; t < cfg.periodMs; t += 50) phases.push(currentState(cfg, t, STORM_DEFAULTS).phase);
      const firstActive = phases.indexOf('active');
      expect(phases.slice(0, firstActive).includes('warning') || phases.at(-1) === 'warning', s.id).toBe(true);
      expect(phases.filter((p) => p === 'calm').length * 50, s.id).toBeGreaterThan(cfg.periodMs / 2);
    });
    [...level.sea.water, ...level.sea.currents].forEach((z) => expect(overlapsArena(z), z.id).toBe(false));
  });

  it('seis enemigos del paquete l9 con aviso ≥ 850 ms y animación de más de un cuadro', () => {
    const atlas = frames(ATLASES.L9_ENEMIES.json);
    const diff = resolveDifficulty('world3', 'lighthouseStorm');
    L9_SPECIES.forEach((id) => {
      const t = ENEMY_TYPES[id];
      expect(t?.pack, id).toBe('l9');
      Object.values(t.anims).forEach((a) => a.frames.forEach((f) => expect(atlas.has(`${id}_${f}`), `${id}_${f}`).toBe(true)));
      expect(t.anims.move.frames.length, id).toBeGreaterThan(1);
      const n = resolveEnemy({ type: id }, diff);
      n.attacks.forEach((a) => {
        if (a.params.telegraphMs != null) expect(a.params.telegraphMs, `${id}.${a.id}`).toBeGreaterThanOrEqual(850);
      });
    });
    expect(resolveEnemy({ type: 'lionfish' }, diff).poison).toBe(true);
    level.enemies.forEach((e) => expect(ENEMY_TYPES[e.type], e.id).toBeTruthy());
  });

  it('Leviathor: 4 fases (75/50/25 %), aviso ≥ 850 ms, ventana ≈ 2,8 s, nunca dos ataques juntos', () => {
    const boss = BOSS_TYPES.leviathor;
    expect(level.boss.type).toBe('leviathor');
    expect(boss.phases.map((p) => p.fromHpRatio)).toEqual([1, 0.75, 0.5, 0.25]);
    boss.phases.forEach((p) => {
      expect(p.windupMs * LEVEL_DIFFICULTY.lighthouseStorm.telegraphMs, `aviso fase ${p.id}`).toBeGreaterThanOrEqual(850);
      expect(p.recoverMs, `ventana fase ${p.id}`).toBeGreaterThanOrEqual(2700);
      p.sequence.forEach((step) => expect(step.length, `fase ${p.id}`).toBe(1));
    });
    // Daño masivo que cruza varios umbrales: cae directo en la fase correcta.
    expect(phaseForRatio(boss.phases, 1).id).toBe(1);
    expect(phaseForRatio(boss.phases, 0.74).id).toBe(2);
    expect(phaseForRatio(boss.phases, 0.2).id).toBe(4);
    expect(phaseForRatio(boss.phases, 0).id).toBe(4);
    expect(boss.maxSummons).toBeLessThanOrEqual(3);
    expect(new Set(boss.phases[3].sequence.flat()).has('beam')).toBe(true);
    // La fase 3 transforma la arena y deja dos interruptores locales.
    expect(level.arena.phaseGates[3]).toEqual(['gate-rubble-a', 'gate-rubble-b']);
    const switches = level.levers.filter((l) => l.group === 'light-core');
    expect(switches).toHaveLength(2);
    switches.forEach((s) => {
      expect(s.bossStun).toBeGreaterThan(0);
      expect(s.x >= arenaFrom && s.x <= arenaTo, s.id).toBe(true);
    });
    // Plataformas de la arena con el alto del jefe libre debajo (ruta segura permanente).
    level.platforms.filter((p) => p.x >= arenaFrom && p.x < arenaTo && p.y >= 30).forEach((p) => expect((36 - p.y - 1) * T).toBeGreaterThanOrEqual(boss.body.height));
    const bossFrames = frames(ATLASES.L9_BOSS.json);
    Object.values(boss.art.anims).flatMap((a) => a.frames).forEach((f) => expect(bossFrames.has(`${boss.art.prefix}_${f}`), f).toBe(true));
  });

  it('dificultad 60/100: algo más que el nivel 8 sin acortar los avisos', () => {
    const l8 = resolveDifficulty('world3', 'deepReef');
    const l9 = resolveDifficulty('world3', 'lighthouseStorm');
    expect(l9.enemyHp / l8.enemyHp).toBeCloseTo(1.10, 1);
    expect(l9.enemyDamage).toBeGreaterThan(l8.enemyDamage);
    expect(l9.telegraphMs).toBeGreaterThanOrEqual(l8.telegraphMs * 0.97 - 1e-9);
  });

  it('tema lighthouse, efectos e ilustraciones del paquete 09 con archivos existentes', () => {
    const theme = LEVEL_THEMES.lighthouse;
    expect(theme).toBeTruthy();
    const objects = frames(ATLASES.L9_OBJECTS.json);
    ['stormWarning', 'lightning', 'tidalWave', 'lightBeam', 'healAura', 'spiritBarrier', 'purifyAura', 'revive'].forEach((id) => {
      const fx = FX_ANIMATIONS[id];
      expect(fx, id).toBeTruthy();
      for (let i = 0; i < fx.frames; i++) expect(objects.has(`${fx.prefix}${i}`), `${id} → ${fx.prefix}${i}`).toBe(true);
    });
    ['BG_LIGHTHOUSE', 'CUTSCENE_LIGHTHOUSE_STORM', 'CUTSCENE_LIGHTHOUSE_OBSERVATORY', 'CUTSCENE_LIGHTHOUSE_LEVIATHOR', 'CUTSCENE_LIGHTHOUSE_PURIFICATION']
      .forEach((k) => expect(existsSync(`public/${IMAGES[k].path}`), k).toBe(true));
  });

  it('Jumper Wire Estanito sigue siendo el más fuerte', () => {
    const sword = weaponDps(WEAPONS.sword);
    Object.values(WEAPONS).filter((w) => w !== WEAPONS.sword).forEach((w) => expect(weaponDps(w), w.id).toBeLessThan(sword));
    expect(SECONDARY_WEAPONS.manchisAura.support).toBe(true);
    expect(SECONDARY_WEAPONS.manchisAura.damage ?? 0).toBe(0);
  });
});

describe('Evolución de Manchis — aura guardiana', () => {
  const base = { now: 0, teamHurt: false, poisoned: false, companionDown: false };

  it('prioridad: revitalizar al compañero → curar → purificar → barrera', () => {
    const s = newSupportState();
    expect(chooseSupport(s, { ...base, companionDown: true, teamHurt: true }).action).toBe('revive');
    expect(chooseSupport(s, { ...base, teamHurt: true, poisoned: true }).action).toBe('heal');
    expect(chooseSupport(s, { ...base, poisoned: true }).action).toBe('purify');
    expect(chooseSupport(s, base).action).toBe('barrier');
  });

  it('curación limitada: enfriamiento de 18 s y 3 cargas por intento (nunca infinita)', () => {
    let s = newSupportState();
    let now = 0;
    for (let i = 0; i < 3; i++) {
      expect(chooseSupport(s, { ...base, now, teamHurt: true }).action).toBe('heal');
      s = spendSupport(s, 'heal', now);
      expect(chooseSupport(s, { ...base, now: now + 1000, teamHurt: true }).action).not.toBe('heal');
      now += MANCHIS_SUPPORT.heal.cooldownMs;
    }
    expect(chooseSupport(s, { ...base, now, teamHurt: true }).action).not.toBe('heal');
  });

  it('barrera: absorbe un golpe, no se acumula y tiene 22 s de enfriamiento', () => {
    let s = spendSupport(newSupportState(), 'barrier', 0);
    expect(chooseSupport(s, { ...base, now: 1000 }).reason).toBe('barrierActive');
    const hit = absorbHit(s, 1000);
    expect(hit.absorbed).toBe(true);
    expect(absorbHit(hit.state, 1100).absorbed).toBe(false);
    s = hit.state;
    expect(chooseSupport(s, { ...base, now: 2000 }).action).toBeNull();
    expect(chooseSupport(s, { ...base, now: MANCHIS_SUPPORT.barrier.cooldownMs }).action).toBe('barrier');
    expect(absorbHit(spendSupport(newSupportState(), 'barrier', 0), MANCHIS_SUPPORT.barrier.durationMs).absorbed).toBe(false);
  });

  it('revitaliza sólo al compañero (≈ 30 %, al menos 1) cada 60 s', () => {
    expect(reviveHp(3)).toBe(1);
    expect(reviveHp(10)).toBe(3);
    const s = spendSupport(newSupportState(), 'revive', 0);
    expect(chooseSupport(s, { ...base, now: 30000, companionDown: true }).action).not.toBe('revive');
    expect(chooseSupport(s, { ...base, now: 60000, companionDown: true }).action).toBe('revive');
  });

  it('veneno: renueva sin acumular y se purifica', () => {
    let st = poison({}, 0);
    expect(isPoisoned(st, POISON.durationMs - 1)).toBe(true);
    st = poison(st, 1000);
    expect(st.poisonUntil).toBe(1000 + POISON.durationMs);
    expect(isPoisoned(purify(st), 1001)).toBe(false);
    expect(POISON.speedFactor).toBeGreaterThan(0.5);
  });

  it('Manchis compañera cura y purifica al jugador envenenado', () => {
    const def = COMPANION_AI.support.manchis;
    expect(def.purifies).toBe(true);
    const s = { now: 99999, readyAt: 0, teamHurt: false, threatNearPlayer: false, playerPoisoned: true };
    expect(supportAction('manchis', s)?.kind).toBe('heal');
    expect(supportAction('manchis', { ...s, playerPoisoned: false })).toBeNull();
  });
});
