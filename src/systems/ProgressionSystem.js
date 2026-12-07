import { WORLDS, LEVEL_SEQUENCE, getLevelEntry, requirementsOf } from '../data/progression/worlds.js';
import { getMissions } from '../data/missions/index.js';
import { XP_CONFIG, levelFromXp } from '../data/progression/experience.js';
import { mergeRewards, applyReward } from './RewardSystem.js';

/**
 * Reglas de progresión sobre una partida (SaveSystem). Lógica pura.
 *  - desbloqueo de niveles y mundos
 *  - partida en curso (checkpoint)
 *  - cierre de nivel: misiones, coleccionables, recompensas y experiencia
 */
export default class ProgressionSystem {
  /** @param {import('./SaveSystem.js').default} saveSystem */
  constructor(saveSystem) {
    this.store = saveSystem;
  }

  get data() {
    return this.store.data;
  }

  isCompleted(levelId) {
    return Boolean(this.data.levels[levelId]?.completed);
  }

  isUnlocked(levelId) {
    return requirementsOf(levelId).every((req) => this.isCompleted(req));
  }

  /**
   * 'locked'    falta completar requisitos
   * 'soon'      desbloqueado pero todavía no construido
   * 'available' se puede jugar
   * 'completed' ya se completó (se puede repetir)
   */
  levelStatus(levelId) {
    const entry = getLevelEntry(levelId);
    if (!this.isUnlocked(levelId)) return 'locked';
    if (!entry.levelDataId) return 'soon';
    return this.isCompleted(levelId) ? 'completed' : 'available';
  }

  isPlayable(levelId) {
    const status = this.levelStatus(levelId);
    return status === 'available' || status === 'completed';
  }

  /** Resumen de un mundo para el mapa. */
  worldStatus(worldId) {
    const world = WORLDS.find((w) => w.id === worldId);
    const statuses = world.levels.map((l) => this.levelStatus(l.id));
    return {
      unlocked: statuses[0] !== 'locked',
      built: world.levels.some((l) => l.levelDataId),
      completed: statuses.filter((s) => s === 'completed').length,
      total: world.levels.length,
    };
  }

  /** Primer nivel jugable sin completar (o el último completado). */
  suggestedLevel() {
    const next = LEVEL_SEQUENCE.find((l) => this.levelStatus(l.id) === 'available');
    if (next) return next.id;
    const done = LEVEL_SEQUENCE.filter((l) => this.levelStatus(l.id) === 'completed');
    return done.length ? done[done.length - 1].id : LEVEL_SEQUENCE[0].id;
  }

  collectedIds(levelId, kind) {
    return this.data.levels[levelId]?.collected?.[kind] ?? [];
  }

  totalCollected(kind) {
    return Object.values(this.data.levels).reduce((n, r) => n + (r.collected?.[kind]?.length ?? 0), 0);
  }

  // ─── Historia ─────────────────────────────────────────────────────────

  hasSeenCutscene(id) {
    return this.data.cutscenesSeen.includes(id);
  }

  /** Marca una escena como vista (omitirla también cuenta). Idempotente. */
  markCutsceneSeen(id) {
    if (this.hasSeenCutscene(id)) return false;
    this.data.cutscenesSeen.push(id);
    this.store.save();
    return true;
  }

  /**
   * Escena "al terminar" de un nivel completado que todavía no se vio
   * (p. ej. partidas anteriores a la escena). La primera en orden de juego.
   */
  pendingCutscene() {
    const level = LEVEL_SEQUENCE.find((l) => l.cutscenes?.after && this.isCompleted(l.id) && !this.hasSeenCutscene(l.cutscenes.after));
    return level?.cutscenes.after ?? null;
  }

  isWorldCompleted(worldId) {
    return this.data.worldsCompleted.includes(worldId);
  }

  // ─── Partida en curso (checkpoints) ───────────────────────────────────

  saveRun(run) {
    this.data.run = { ...run, savedAt: Date.now() };
    return this.store.save();
  }

  runFor(levelId) {
    return this.data.run?.levelId === levelId ? this.data.run : null;
  }

  clearRun() {
    this.data.run = null;
    return this.store.save();
  }

  // ─── Cierre de nivel ──────────────────────────────────────────────────

  /**
   * Registra un nivel completado y entrega recompensas.
   * Las recompensas de misiones secundarias se cobran sólo la primera vez.
   *
   * @param result {
   *   levelId, missions: MissionSystem.view(), collected: { kind: ids[] },
   *   usedPets: string[], finisherId, xpEarned: { [petId]: n }, timeMs
   * }
   */
  completeLevel(result) {
    const entry = getLevelEntry(result.levelId);
    const definition = getMissions(entry.missionsId);
    const record = this.store.levelRecord(result.levelId);
    const unlockedBefore = new Set(LEVEL_SEQUENCE.filter((l) => this.isUnlocked(l.id)).map((l) => l.id));
    const firstClear = !record.completed;

    // Misiones y recompensas nuevas (formato único de RewardSystem).
    const rewards = [firstClear ? definition.completionReward : null];
    const newSecondary = [];
    (result.missions ?? []).forEach((m) => {
      if (!m.complete) return;
      if (!record.missions[m.id] && m.kind === 'secondary') {
        newSecondary.push(m.id);
        rewards.push(m.reward);
      }
      record.missions[m.id] = true;
    });

    // Monedas del nivel: cada moneda (id) se cobra una sola vez en la partida.
    const knownCoins = new Set(record.collected.coin ?? []);
    const pickedCoins = (result.collected?.coin ?? []).filter((id) => !knownCoins.has(id)).length;
    rewards.push({ coins: pickedCoins });
    const reward = mergeRewards(...rewards);
    const missionXp = reward.xp;

    // Coleccionables permanentes (unión con lo ya encontrado).
    Object.entries(result.collected ?? {}).forEach(([kind, ids]) => {
      const set = new Set([...(record.collected[kind] ?? []), ...ids]);
      record.collected[kind] = [...set].sort();
    });

    record.completed = true;
    record.timesCompleted += 1;
    if (result.timeMs != null && (record.bestTimeMs == null || result.timeMs < record.bestTimeMs)) {
      record.bestTimeMs = result.timeMs;
    }

    // Experiencia: lo ganado en el nivel + cierre para cada mascota usada.
    const used = [...new Set(result.usedPets ?? [])];
    const xpByPet = {};
    const grant = (id, amount) => {
      if (!amount) return;
      if (!xpByPet[id]) xpByPet[id] = { before: this.store.petXp(id), gained: 0 };
      xpByPet[id].gained += amount;
      this.store.addPetXp(id, amount);
    };
    Object.entries(result.xpEarned ?? {}).forEach(([id, amount]) => grant(id, amount));
    used.forEach((id) => grant(id, XP_CONFIG.LEVEL_CLEAR + missionXp));
    if (result.finisherId) grant(result.finisherId, XP_CONFIG.FINISHER_BONUS);
    Object.entries(xpByPet).forEach(([id, entryXp]) => {
      entryXp.after = this.store.petXp(id);
      entryXp.levelBefore = levelFromXp(entryXp.before).level;
      entryXp.levelAfter = levelFromXp(entryXp.after).level;
    });

    const paid = applyReward(this.store, { coins: reward.coins, items: reward.items });
    const coins = paid.coins;
    if (this.data.run?.levelId === result.levelId) this.data.run = null;
    const newlyUnlocked = LEVEL_SEQUENCE.filter((l) => this.isUnlocked(l.id) && !unlockedBefore.has(l.id)).map((l) => l.id);
    // Mundo completo: se registra una sola vez (el siguiente se desbloquea por requisitos).
    const world = WORLDS.find((w) => w.id === entry.worldId);
    let worldCompleted = null;
    if (world && world.levels.every((l) => this.isCompleted(l.id)) && !this.isWorldCompleted(world.id)) {
      this.data.worldsCompleted.push(world.id);
      worldCompleted = world.id;
    }
    const saved = this.store.save();
    return { firstClear, coins, pickedCoins, items: paid.items, newSecondary, xpByPet, newlyUnlocked, worldCompleted, saved };
  }
}
