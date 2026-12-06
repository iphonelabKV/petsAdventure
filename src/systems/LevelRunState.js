/**
 * Estado de un intento de nivel que sobrevive a reinicios desde checkpoint
 * (y se guarda en la partida al tocar uno). Lógica pura y serializable.
 *
 *  - collected   ids de coleccionables tomados (llaves, huellas, cofres, corazones)
 *  - activated   ids de mecanismos activados (palancas, placas, campanas)
 *  - defeated    ids de enemigos vencidos (no reaparecen en este intento)
 *  - missions    avance de MissionSystem.snapshot()
 *  - usedPets    mascotas que estuvieron activas (reciben XP al terminar)
 *  - xpEarned    XP por mascota ganada en el intento (se entrega al completar)
 *  - elapsedMs   tiempo jugado
 */
export default class LevelRunState {
  constructor(snapshot = {}) {
    this.collected = new Set(snapshot.collected ?? []);
    this.activated = new Set(snapshot.activated ?? []);
    this.defeated = new Set(snapshot.defeated ?? []);
    this.missions = { ...(snapshot.missions ?? {}) };
    this.usedPets = new Set(snapshot.usedPets ?? []);
    this.xpEarned = { ...(snapshot.xpEarned ?? {}) };
    this.elapsedMs = snapshot.elapsedMs ?? 0;
  }

  addXp(petId, amount) {
    this.xpEarned[petId] = (this.xpEarned[petId] ?? 0) + amount;
  }

  /** Coleccionables de un tipo tomados en este intento (por prefijo de tipo). */
  collectedOfKind(kind, kindsById) {
    return [...this.collected].filter((id) => kindsById[id] === kind);
  }

  toJSON() {
    return {
      collected: [...this.collected],
      activated: [...this.activated],
      defeated: [...this.defeated],
      missions: this.missions,
      usedPets: [...this.usedPets],
      xpEarned: this.xpEarned,
      elapsedMs: Math.round(this.elapsedMs),
    };
  }
}
