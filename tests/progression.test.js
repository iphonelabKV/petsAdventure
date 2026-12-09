import { describe, it, expect } from 'vitest';
import SaveSystem, { createMemoryStorage, migrate, SAVE_KEY, SAVE_VERSION } from '../src/systems/SaveSystem.js';
import ProgressionSystem from '../src/systems/ProgressionSystem.js';
import { COMPANION_AI, isCompanionAiEnabled } from '../src/data/companionAi.js';
import MissionSystem from '../src/systems/MissionSystem.js';
import LevelRunState from '../src/systems/LevelRunState.js';
import { WORLDS, LEVEL_SEQUENCE, requirementsOf } from '../src/data/progression/worlds.js';
import { resolveDifficulty, scaleDamage, scaleHp } from '../src/data/progression/difficulty.js';
import { levelFromXp, xpForLevel, XP_CONFIG } from '../src/data/progression/experience.js';
import { getMissions } from '../src/data/missions/index.js';
import { CHARACTER_ORDER } from '../src/data/characters.js';

const fresh = () => new SaveSystem(createMemoryStorage());

describe('Mundos', () => {
  it('5 mundos × 3 niveles, ids únicos', () => {
    expect(WORLDS).toHaveLength(5);
    WORLDS.forEach((w) => expect(w.levels).toHaveLength(3));
    const ids = LEVEL_SEQUENCE.map((l) => l.id);
    expect(new Set(ids).size).toBe(15);
  });

  it('cada mundo termina en un nivel de jefe', () => {
    WORLDS.forEach((w) => expect(w.levels[2].bossLevel).toBe(true));
  });

  it('requisitos por defecto: el nivel anterior', () => {
    expect(requirementsOf('world1-level1')).toEqual([]);
    expect(requirementsOf('world1-level2')).toEqual(['world1-level1']);
    expect(requirementsOf('world2-level1')).toEqual(['world1-level3']);
  });

  it('los Mundos 2 y 3 están construidos (niveles 4–9); del 4 sólo el nivel 10; el 5, no', () => {
    const [w2, w3, w4, ...rest] = WORLDS.slice(1);
    expect(w2.levels.map((l) => l.levelDataId)).toEqual(['sendero-encantado', 'sendero-lunar', 'arbol-ancestral']);
    expect(w3.levels.map((l) => l.levelDataId)).toEqual(['naufragio-almas', 'arrecifes-profundos', 'faro-equilibrio']);
    expect(w4.levels.map((l) => l.levelDataId)).toEqual(['ascension-titanes', null, null]);
    rest.forEach((w) => w.levels.forEach((l) => expect(l.levelDataId).toBeNull()));
  });
});

describe('SaveSystem', () => {
  it('sin datos crea una partida nueva con todas las mascotas', () => {
    const save = fresh();
    expect(save.data.version).toBe(SAVE_VERSION);
    expect(Object.keys(save.data.pets).sort()).toEqual([...CHARACTER_ORDER].sort());
    expect(save.data.run).toBeNull();
  });

  it('guarda y vuelve a leer', () => {
    const storage = createMemoryStorage();
    const a = new SaveSystem(storage);
    a.addPetXp('alma', 120);
    a.data.coins = 7;
    expect(a.save()).toBe(true);
    const b = new SaveSystem(storage);
    expect(b.petXp('alma')).toBe(120);
    expect(b.data.coins).toBe(7);
  });

  it('migra datos sin versión (prototipo) conservando la mascota elegida', () => {
    const out = migrate({ activeCharacterId: 'poli' });
    expect(out.version).toBe(SAVE_VERSION);
    expect(out.selectedCharacterId).toBe('poli');
    expect(out.levels).toEqual({});
  });

  it('completa campos faltantes y conserva desconocidos', () => {
    const out = migrate({ version: 1, pets: { alma: { xp: 50 } }, futureField: 42 });
    expect(out.pets.alma.xp).toBe(50);
    expect(out.pets.poli.xp).toBe(0);
    expect(out.futureField).toBe(42);
    expect(out.settings.missionLogExpanded).toBe(false);
  });

  it('JSON roto: respalda y empieza de cero', () => {
    const storage = createMemoryStorage({ [SAVE_KEY]: '{roto' });
    const save = new SaveSystem(storage);
    expect(save.loadError).toBe('corrupt');
    expect(storage.getItem(`${SAVE_KEY}.corrupt`)).toBe('{roto');
    expect(save.data.version).toBe(SAVE_VERSION);
  });

  it('almacenamiento que falla no rompe el juego', () => {
    const broken = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); } };
    const save = new SaveSystem(broken);
    expect(save.save()).toBe(false);
    expect(save.data.version).toBe(SAVE_VERSION);
  });

  it('mascota elegida inválida vuelve a la predeterminada', () => {
    expect(migrate({ version: 1, selectedCharacterId: 'dragon' }).selectedCharacterId).toBe('alma');
  });
});

describe('ProgressionSystem', () => {
  it('al inicio sólo el tutorial está disponible', () => {
    const p = new ProgressionSystem(fresh());
    expect(p.levelStatus('world1-level1')).toBe('available');
    expect(p.levelStatus('world1-level2')).toBe('locked');
    expect(p.levelStatus('world2-level1')).toBe('locked');
    expect(p.worldStatus('world2').unlocked).toBe(false);
  });

  it('completar desbloquea el siguiente; un nivel sin construir queda "soon"', () => {
    const p = new ProgressionSystem(fresh());
    const r1 = p.completeLevel({ levelId: 'world1-level1', usedPets: ['alma'], finisherId: 'alma' });
    expect(r1.newlyUnlocked).toEqual(['world1-level2']);
    expect(p.levelStatus('world1-level1')).toBe('completed');
    expect(p.levelStatus('world1-level2')).toBe('available');
    const r2 = p.completeLevel({ levelId: 'world1-level2', usedPets: ['lilo'] });
    expect(r2.newlyUnlocked).toEqual(['world1-level3']);
    expect(p.levelStatus('world1-level3')).toBe('available');
    // Completar el Mundo 1 desbloquea el nivel 4 (Mundo 2), ya construido.
    const r3 = p.completeLevel({ levelId: 'world1-level3', usedPets: ['alma'] });
    expect(r3.newlyUnlocked).toEqual(['world2-level1']);
    expect(r3.worldCompleted).toBe('world1');
    expect(p.levelStatus('world2-level1')).toBe('available');
    expect(p.isPlayable('world2-level1')).toBe(true);
    // Completar el nivel 4 desbloquea el 5 (construido); el 5 desbloquea el 6.
    const r4 = p.completeLevel({ levelId: 'world2-level1', usedPets: ['jumperWireEstanito'] });
    expect(r4.newlyUnlocked).toEqual(['world2-level2']);
    expect(p.levelStatus('world2-level2')).toBe('available');
    expect(p.isPlayable('world2-level2')).toBe(true);
    const r5 = p.completeLevel({ levelId: 'world2-level2', usedPets: ['paloma'] });
    expect(r5.newlyUnlocked).toEqual(['world2-level3']);
    expect(p.isPlayable('world2-level3')).toBe(true);
    // El nivel 6 cierra el Mundo 2 y desbloquea el nivel 7 (construido).
    const r6 = p.completeLevel({ levelId: 'world2-level3', usedPets: ['jumperWireEstanito'] });
    expect(r6.newlyUnlocked).toEqual(['world3-level1']);
    expect(r6.worldCompleted).toBe('world2');
    expect(p.levelStatus('world3-level1')).toBe('available');
    expect(p.isPlayable('world3-level1')).toBe(true);
    // El nivel 7 desbloquea el 8; el 8 el 9 (construido); el 9 cierra el Mundo 3 y deja el 10 "próximamente".
    const r7 = p.completeLevel({ levelId: 'world3-level1', usedPets: ['zulu'] });
    expect(r7.newlyUnlocked).toEqual(['world3-level2']);
    expect(p.levelStatus('world3-level2')).toBe('available');
    expect(p.isPlayable('world3-level2')).toBe(true);
    const r8 = p.completeLevel({ levelId: 'world3-level2', usedPets: ['lilo'] });
    expect(r8.newlyUnlocked).toEqual(['world3-level3']);
    expect(p.levelStatus('world3-level3')).toBe('available');
    expect(p.isPlayable('world3-level3')).toBe(true);
    const r9 = p.completeLevel({ levelId: 'world3-level3', usedPets: ['manchis'] });
    expect(r9.newlyUnlocked).toEqual(['world4-level1']);
    expect(r9.worldCompleted).toBe('world3');
    expect(p.levelStatus('world4-level1')).toBe('available');
    expect(p.isPlayable('world4-level1')).toBe(true);
    // El nivel 11 sigue sin construir: queda "soon".
    const r10 = p.completeLevel({ levelId: 'world4-level1', usedPets: ['alma'] });
    expect(r10.newlyUnlocked).toEqual(['world4-level2']);
    expect(p.levelStatus('world4-level2')).toBe('soon');
    expect(p.isPlayable('world4-level2')).toBe(false);
  });

  it('XP: cierre a cada mascota usada + bonus a la que termina + lo ganado en el nivel', () => {
    const save = fresh();
    const p = new ProgressionSystem(save);
    const reward = getMissions('world1-level1').completionReward.xp;
    const res = p.completeLevel({
      levelId: 'world1-level1', usedPets: ['alma', 'zulu'], finisherId: 'zulu', xpEarned: { alma: 30 },
    });
    expect(save.petXp('alma')).toBe(30 + XP_CONFIG.LEVEL_CLEAR + reward);
    expect(save.petXp('zulu')).toBe(XP_CONFIG.LEVEL_CLEAR + reward + XP_CONFIG.FINISHER_BONUS);
    expect(res.xpByPet.zulu.levelAfter).toBeGreaterThanOrEqual(1);
  });

  it('las recompensas secundarias se cobran una sola vez', () => {
    const save = fresh();
    const p = new ProgressionSystem(save);
    p.completeLevel({ levelId: 'world1-level1' });
    const missions = [{ id: 'chest', kind: 'secondary', complete: true, reward: { coins: 40, xp: 30 } }];
    const first = p.completeLevel({ levelId: 'world1-level2', missions, collected: { chest: ['c1'] } });
    const again = p.completeLevel({ levelId: 'world1-level2', missions, collected: { chest: ['c1'] } });
    expect(first.newSecondary).toEqual(['chest']);
    expect(again.newSecondary).toEqual([]);
    expect(again.coins).toBe(0);
    expect(p.collectedIds('world1-level2', 'chest')).toEqual(['c1']);
  });

  it('las monedas del nivel se cobran una vez por id', () => {
    const save = fresh();
    const p = new ProgressionSystem(save);
    p.completeLevel({ levelId: 'world1-level1' });
    const base = save.data.coins;
    const a = p.completeLevel({ levelId: 'world1-level2', collected: { coin: ['c1', 'c2'] } });
    expect(a.pickedCoins).toBe(2);
    const b = p.completeLevel({ levelId: 'world1-level2', collected: { coin: ['c1', 'c2', 'c3'] } });
    expect(b.pickedCoins).toBe(1);
    expect(save.data.coins).toBeGreaterThan(base);
  });

  it('el nivel 2 desbloquea el 3 (jugable) y nunca el Mundo 2', () => {
    const p = new ProgressionSystem(fresh());
    p.completeLevel({ levelId: 'world1-level1' });
    p.completeLevel({ levelId: 'world1-level2' });
    expect(p.levelStatus('world1-level3')).toBe('available');
    expect(p.levelStatus('world2-level1')).toBe('locked');
  });

  it('el Mundo 1 se registra completo una sola vez (repetir el 1-3 no lo duplica)', () => {
    const save = fresh();
    const p = new ProgressionSystem(save);
    ['world1-level1', 'world1-level2', 'world1-level3'].forEach((id) => p.completeLevel({ levelId: id }));
    const again = p.completeLevel({ levelId: 'world1-level3' });
    expect(again.worldCompleted).toBeNull();
    expect(again.newlyUnlocked).toEqual([]);
    expect(save.data.worldsCompleted).toEqual(['world1']);
  });

  it('escenas: vistas una vez, la pendiente es la del nivel completado sin ver', () => {
    const p = new ProgressionSystem(fresh());
    expect(p.pendingCutscene()).toBeNull();
    p.completeLevel({ levelId: 'world1-level1' });
    p.completeLevel({ levelId: 'world1-level2' });
    expect(p.pendingCutscene()).toBe('after_1_2');
    expect(p.markCutsceneSeen('after_1_2')).toBe(true);
    expect(p.markCutsceneSeen('after_1_2')).toBe(false);
    expect(p.pendingCutscene()).toBeNull();
  });

  it('partida en curso: se guarda y se borra al completar', () => {
    const save = fresh();
    const p = new ProgressionSystem(save);
    p.saveRun({ levelId: 'world1-level1', checkpointIndex: 2, characterId: 'lilo', state: {} });
    expect(p.runFor('world1-level1').checkpointIndex).toBe(2);
    expect(p.runFor('world1-level2')).toBeNull();
    p.completeLevel({ levelId: 'world1-level1' });
    expect(save.data.run).toBeNull();
  });

  it('mejor tiempo', () => {
    const p = new ProgressionSystem(fresh());
    p.completeLevel({ levelId: 'world1-level1', timeMs: 9000 });
    p.completeLevel({ levelId: 'world1-level1', timeMs: 7000 });
    p.completeLevel({ levelId: 'world1-level1', timeMs: 8000 });
    expect(p.data.levels['world1-level1'].bestTimeMs).toBe(7000);
  });
});

describe('MissionSystem', () => {
  const def = getMissions('world1-level2');

  it('cada id cuenta una sola vez y avisa al completar', () => {
    const m = new MissionSystem(def);
    const completed = [];
    m.on('completed', (o) => completed.push(o.id));
    m.record({ type: 'collect', target: 'key', id: 'k1' });
    m.record({ type: 'collect', target: 'key', id: 'k1' });
    expect(m.progress('keys').current).toBe(1);
    m.record({ type: 'collect', target: 'key', id: 'k2' });
    m.record({ type: 'collect', target: 'key', id: 'k3' });
    expect(completed).toEqual(['keys']);
  });

  it('las principales bloquean hasta completarse', () => {
    const m = new MissionSystem(def);
    let mainDone = false;
    m.on('main-completed', () => { mainDone = true; });
    ['k1', 'k2', 'k3'].forEach((id) => m.record({ type: 'collect', target: 'key', id }));
    m.record({ type: 'activate', target: 'mechanism', id: 'lever' });
    expect(m.mainComplete).toBe(false);
    expect(m.missingMain().map((o) => o.id)).toEqual(['mechanisms', 'miniboss']);
    m.record({ type: 'activate', target: 'mechanism', id: 'plate' });
    m.record({ type: 'defeat', target: 'boss:devouringFlower', id: 'boss' });
    expect(m.mainComplete).toBe(true);
    expect(mainDone).toBe(true);
  });

  it('se restaura desde un snapshot (checkpoint)', () => {
    const a = new MissionSystem(def);
    a.record({ type: 'collect', target: 'goldenPaw', id: 'gp1' });
    const b = new MissionSystem(def, a.snapshot());
    expect(b.progress('goldenPaws').current).toBe(1);
  });

  it('misiones del paquete 02: 3 llaves, 2 mecanismos, Flor, puerta; 50 monedas, 3 huellas, rescate, sin daño', () => {
    expect(def.main.map((o) => o.id)).toEqual(['keys', 'mechanisms', 'miniboss', 'door']);
    expect(def.secondary.map((o) => o.id)).toEqual(['coins', 'goldenPaws', 'rescue', 'flawless']);
    expect(def.secondary.find((o) => o.id === 'coins').count).toBe(50);
  });

  it('"sin daño" falla con el primer golpe y queda fallido aunque se vuelva a un checkpoint', () => {
    const a = new MissionSystem(def);
    const failed = [];
    a.on('failed', (o) => failed.push(o.id));
    a.record({ type: 'damage', target: 'pet', id: 'hit-1' });
    a.record({ type: 'damage', target: 'pet', id: 'hit-2' });
    expect(failed).toEqual(['flawless']);
    const b = new MissionSystem(def, JSON.parse(JSON.stringify(a.snapshot())));
    b.record({ type: 'finish', target: 'level', id: 'finish' });
    expect(b.progress('flawless')).toMatchObject({ complete: false, failed: true });
  });

  it('"sin daño" se cumple al terminar sin golpes', () => {
    const m = new MissionSystem(def);
    m.record({ type: 'finish', target: 'level', id: 'finish' });
    expect(m.progress('flawless').complete).toBe(true);
    expect(m.view().find((o) => o.id === 'flawless').failed).toBe(false);
  });

  it('un hecho sin id es un error de programación', () => {
    expect(() => new MissionSystem(def).record({ type: 'collect', target: 'key' })).toThrow();
  });
});

describe('Experiencia', () => {
  it('curva creciente y tope', () => {
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(2)).toBe(100);
    expect(xpForLevel(3)).toBe(300);
    expect(levelFromXp(0).level).toBe(1);
    expect(levelFromXp(150).level).toBe(2);
    expect(levelFromXp(150).progress).toBeCloseTo(0.25);
    expect(levelFromXp(1e9).level).toBe(XP_CONFIG.MAX_LEVEL);
    expect(levelFromXp(1e9).isMax).toBe(true);
  });
});

describe('Dificultad', () => {
  it('nivel 1-2: vida ×1,15 y velocidad ×1,08 respecto del nivel 1; daño igual', () => {
    const d = resolveDifficulty('world1', 'garden');
    expect(d.enemyHp).toBeCloseTo(1.15);
    expect(d.enemySpeed).toBeCloseTo(1.08);
    expect(d.enemyDamage).toBe(1);
    const t = resolveDifficulty('world1', 'tutorial');
    expect([t.enemyHp, t.enemySpeed, t.enemyDamage]).toEqual([1, 1, 1]);
  });

  it('la escala de mundo es referencia futura y se compone una sola vez', () => {
    const d = resolveDifficulty('world5', 'expert');
    expect(d.enemySpeed).toBeCloseTo(1.2 * 1.4);
    expect(d.enemyHp).toBeCloseTo(1.2 * 2.8);
  });

  it('redondeo: el daño nunca pasa de 1 a 2 por multiplicadores chicos; la vida no baja', () => {
    expect(scaleDamage(1, 1.2)).toBe(1);
    expect(scaleDamage(1, 1.9)).toBe(1);
    expect(scaleDamage(2, 1.4)).toBe(2);
    expect(scaleHp(1, 1.15)).toBe(1);
    expect(scaleHp(6, 1.15)).toBe(7);
  });

  it('claves desconocidas caen en neutro', () => {
    const d = resolveDifficulty('w9', 'nada');
    expect(d.id).toBe('normal');
    expect(d.enemySpeed).toBe(1);
  });
});

describe('LevelRunState', () => {
  it('es serializable ida y vuelta', () => {
    const run = new LevelRunState();
    run.collected.add('k1');
    run.addXp('alma', 10);
    run.addXp('alma', 5);
    const back = new LevelRunState(JSON.parse(JSON.stringify(run)));
    expect([...back.collected]).toEqual(['k1']);
    expect(back.xpEarned.alma).toBe(15);
  });
});

describe('compañero IA (V1, opcional)', () => {
  it('sólo desde el Mundo 3: los mundos 1 y 2 no cambian', () => {
    expect(COMPANION_AI.implemented).toBe(true);
    ['world1', 'world2'].forEach((w) => expect(isCompanionAiEnabled(w)).toBe(false));
    ['world3', 'world5'].forEach((w) => expect(isCompanionAiEnabled(w)).toBe(true));
    expect(isCompanionAiEnabled('world3', { ...COMPANION_AI, implemented: false })).toBe(false);
  });
});
