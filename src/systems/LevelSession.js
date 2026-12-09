import { EVENTS, TILE_SIZE } from '../core/constants.js';
import { getMissions } from '../data/missions/index.js';
import { findEntryByLevelData, getWorld } from '../data/progression/worlds.js';
import { resolveDifficulty } from '../data/progression/difficulty.js';
import MissionSystem from './MissionSystem.js';
import CollectibleSystem from './CollectibleSystem.js';
import MechanismSystem from './MechanismSystem.js';
import EnemyManager from './EnemyManager.js';
import ArenaSystem from './ArenaSystem.js';
import LevelRunState from './LevelRunState.js';
import TideSystem from './TideSystem.js';
import SeaSystem from './SeaSystem.js';
import StormSystem from './StormSystem.js';
import GlacierSystem from './GlacierSystem.js';
import EventBus from '../core/EventBus.js';
import { audioCue } from '../core/audioCue.js';
import { collectCue } from '../data/audio/index.js';

/** Distancia horizontal (px) para considerar que se cruzó la puerta final. */
const DOOR_PASS_PX = 6;

/**
 * Sesión de un nivel con contenido de progresión (misiones, coleccionables,
 * mecanismos, enemigos, arena). Conecta los sistemas entre sí y con la
 * partida, para que GameScene sólo la cree, le pase la mascota y la actualice.
 *
 * Reglas que viven acá:
 *  - Cada hecho (llave, mecanismo, enemigo, rescate…) se informa UNA vez a
 *    MissionSystem con un id estable; el avance viaja en LevelRunState y
 *    sobrevive a los reinicios desde checkpoint (nada se cobra dos veces).
 *  - Al completar las principales se abre la puerta final; tocarla antes
 *    avisa qué falta.
 *  - El daño recibido marca "sin daño" como fallido para todo el intento.
 *  - El jefe vencido cuenta su misión una vez, se apaga y abre la arena.
 *
 * Comunica a la interfaz por EventBus: MISSIONS_CHANGED, MISSION_COMPLETED,
 * MISSION_FAILED, DOOR_BLOCKED, BOSS_STARTED, BOSS_CHANGED, BOSS_DEFEATED.
 */
export default class LevelSession {
  /**
   * @param scene
   * @param opts { level (LevelBuilder), levelData, runState (snapshot), health, onPlayerHit(source), onArenaIntro(done), onStory(id) }
   */
  constructor(scene, { level, levelData, runState, health, onPlayerHit, onArenaIntro, onStory, canUseStrength }) {
    this.scene = scene;
    this.levelData = levelData;
    this.entry = findEntryByLevelData(levelData.id);
    this.definition = getMissions(this.entry?.missionsId);
    this.run = runState instanceof LevelRunState ? runState : new LevelRunState(runState ?? {});
    this.hits = 0;
    this.finished = false;

    const world = this.entry ? getWorld(this.entry.worldId) : null;
    this.difficulty = resolveDifficulty(world?.difficulty ?? 'world1', this.entry?.difficulty ?? 'tutorial');

    this.missions = new MissionSystem(this.definition, this.run.missions);
    this.missions.on('progress', () => this.#syncMissions());
    this.missions.on('completed', (o) => EventBus.emit(EVENTS.MISSION_COMPLETED, { id: o.id, text: o.short ?? o.text, kind: o.kind }));
    this.missions.on('failed', (o) => {
      this.#syncMissions();
      EventBus.emit(EVENTS.MISSION_FAILED, { id: o.id, text: o.short ?? o.text });
    });
    this.missions.on('main-completed', () => {
      this.mechanisms.openDoors();
      EventBus.emit(EVENTS.DOOR_OPENED);
    });

    this.collectibles = new CollectibleSystem(scene, {
      levelData, runState: this.run, health,
      callbacks: { onCollected: (fact) => this.#onCollected(fact) },
    });
    this.mechanisms = new MechanismSystem(scene, {
      level, levelData, runState: this.run,
      callbacks: {
        onActivated: ({ id, kind, mission, target, story }) => {
          if (mission) this.missions.record({ type: 'activate', target: kind === 'core' ? 'core' : (target ?? 'mechanism'), id });
          this.#syncMissions();
          // Escena narrativa a mitad de nivel (p. ej. el archivo del nivel 8).
          if (story) onStory?.(story);
        },
        // Interruptores con `bossStun` (luz del faro, nivel 9): aturden al jefe una vez.
        onGroupComplete: (group, defs) => {
          const ms = defs.find((d) => d.bossStun)?.bossStun;
          if (ms && this.enemies?.boss?.stun(ms)) {
            EventBus.emit(EVENTS.ABILITY_FEEDBACK, { message: '¡La luz del faro aturde al jefe!' });
            audioCue('lightCore');
          }
        },
        onCoreBlocked: ({ have, need }) => EventBus.emit(EVENTS.ABILITY_FEEDBACK, {
          message: `El núcleo necesita ${need} engranajes (tenés ${have})`,
        }),
        onDoorBlocked: () => EventBus.emit(EVENTS.DOOR_BLOCKED, {
          missing: this.missions.missingMain().map((o) => this.#describe(o)),
        }),
      },
    });
    this.enemies = new EnemyManager(scene, {
      level, levelData, difficulty: this.difficulty, defeatedIds: this.run.defeated,
      callbacks: {
        onDefeated: (enemy) => this.#onDefeated(enemy),
        onPlayerHit: (source) => onPlayerHit?.(source),
        onBossHurt: (boss) => EventBus.emit(EVENTS.BOSS_CHANGED, this.#bossView(boss)),
        onBossPhase: (boss, phase) => {
          // La arena se transforma (datos: `arena.phaseGates`, p. ej. caen los escombros).
          // Un golpe que salta fases abre también las compuertas de las fases saltadas.
          Object.entries(levelData.arena?.phaseGates ?? {})
            .filter(([p]) => Number(p) <= phase)
            .forEach(([, ids]) => this.mechanisms.openGates(ids));
          audioCue('bossPhase');
          EventBus.emit(EVENTS.BOSS_CHANGED, { ...this.#bossView(boss), phase });
        },
      },
    });
    this.arena = new ArenaSystem(scene, {
      level, levelData, boss: this.enemies.boss,
      callbacks: {
        onStart: (boss) => EventBus.emit(EVENTS.BOSS_STARTED, this.#bossView(boss)),
        intro: onArenaIntro,
      },
    });

    // Mareas (nivel 7): sólo si el nivel las declara.
    this.tide = levelData.tide ? new TideSystem(scene, { levelData }) : null;
    // Mar profundo (nivel 8): agua con gravedad reducida y corrientes.
    this.sea = levelData.sea ? new SeaSystem(scene, { levelData }) : null;
    // Tormenta del faro (nivel 9): rayos y olas con aviso (mismo ciclo que las corrientes).
    this.storm = levelData.storm ? new StormSystem(scene, { levelData, onHit: (source) => onPlayerHit?.(source) }) : null;
    // Montañas de Cristal (nivel 10): hielo, cristales, piso frágil y fuerza ancestral.
    this.glacier = levelData.glacier
      ? new GlacierSystem(scene, { level, levelData, runState: this.run, mechanisms: this.mechanisms, canUseStrength: (pet) => canUseStrength?.(pet) })
      : null;

    // Jefe ya vencido en este intento: su botín sigue a la vista.
    if (levelData.boss && this.run.defeated.has(levelData.boss.id)) this.collectibles.revealBossLoot();
    this.secrets = (levelData.secrets ?? []).map((s) => ({
      ...s, found: this.run.activated.has(`secret:${s.id}`),
      rect: { left: s.x * TILE_SIZE, right: (s.x + s.w) * TILE_SIZE, top: s.y * TILE_SIZE, bottom: (s.y + s.h) * TILE_SIZE },
    }));

    // Reinicio desde checkpoint con las principales ya cumplidas: puerta abierta.
    if (this.missions.gateObjectives().length && this.missions.mainComplete) this.mechanisms.openDoors({ instant: true });
    this.door = level.doors.size ? [...level.doors.values()][0] : null;
  }

  bindPet(pet) {
    this.pet = pet;
    this.collectibles.bindPet(pet);
    this.mechanisms.bindPet(pet);
    this.enemies.bindPet(pet);
    this.tide?.bindPet(pet);
    this.sea?.bindPet(pet);
    this.storm?.bindPet(pet);
    this.glacier?.bindPet(pet);
    this.run.usedPets.add(pet.character.id);
  }

  /** Mascota activa nueva (recibe XP al terminar). */
  onPetChanged(characterId) {
    this.run.usedPets.add(characterId);
  }

  update(delta, input) {
    if (this.finished) return;
    this.run.elapsedMs += delta;
    this.mechanisms.update(delta, input);
    this.enemies.update(delta);
    this.tide?.update(delta);
    this.sea?.update(delta);
    this.storm?.update(delta);
    this.glacier?.update(delta, input);
    this.arena.update(this.pet);
    this.#checkSecrets();
    if (this.door && this.pet && this.pet.x > this.door.x + this.door.width + DOOR_PASS_PX) {
      this.missions.record({ type: 'reach', target: 'door', id: this.door.getData('doorId') });
    }
  }

  /** La mascota recibió daño (enemigo, peligro o caída). */
  onDamaged() {
    this.hits += 1;
    const id = `hit-${this.run.elapsedMs | 0}-${this.hits}`;
    this.missions.record({ type: 'damage', target: 'pet', id });
    // "Jefe sin daño": sólo cuentan los golpes durante el combate.
    if (this.arena.fighting) this.missions.record({ type: 'bossDamage', target: 'pet', id });
  }

  /** Salas secretas: entrar cuenta una vez (misión 'reach' con target 'secret'). */
  #checkSecrets() {
    const b = this.pet?.body;
    if (!b) return;
    this.secrets.forEach((s) => {
      if (s.found || b.right < s.rect.left || b.left > s.rect.right || b.bottom < s.rect.top || b.top > s.rect.bottom) return;
      s.found = true;
      this.run.activated.add(`secret:${s.id}`);
      this.missions.record({ type: 'reach', target: 'secret', id: s.id });
      audioCue('secret');
      EventBus.emit(EVENTS.ABILITY_FEEDBACK, { message: s.text ?? '¡Sala secreta!' });
      this.#syncMissions();
    });
  }

  /** ¿Se puede terminar el nivel? (bandera detrás de la puerta). */
  get canFinish() {
    return this.missions.mainComplete;
  }

  /**
   * Cierra el intento: registra "llegar" y "terminar". Devuelve el resultado
   * listo para ProgressionSystem.completeLevel().
   */
  finish(finisherId) {
    this.finished = true;
    this.missions.record({ type: 'reach', target: 'goal', id: 'goal' });
    this.missions.record({ type: 'finish', target: 'level', id: 'finish' });
    this.run.missions = this.missions.snapshot();
    const collected = {};
    const kinds = Object.fromEntries((this.levelData.collectibles ?? []).map((c) => [c.id, c.kind]));
    this.run.collected.forEach((id) => {
      const kind = kinds[id];
      if (kind) (collected[kind] ??= []).push(id);
    });
    return {
      levelId: this.entry?.id,
      missions: this.missions.view(),
      collected,
      totals: this.totals(),
      usedPets: [...this.run.usedPets],
      finisherId,
      xpEarned: { ...this.run.xpEarned },
      timeMs: Math.round(this.run.elapsedMs),
    };
  }

  /** Cantidades por tipo en el nivel (para resultados). */
  totals() {
    const out = {};
    (this.levelData.collectibles ?? []).forEach((c) => { out[c.kind] = (out[c.kind] ?? 0) + 1; });
    return out;
  }

  /** Vista para el HUD. */
  view() {
    return {
      missions: this.missions.view(),
      boss: this.arena.fighting && this.enemies.boss?.alive ? this.#bossView(this.enemies.boss) : null,
    };
  }

  snapshot() {
    this.run.missions = this.missions.snapshot();
    return this.run.toJSON();
  }

  destroy() {
    this.enemies.destroy();
    this.tide?.destroy();
    this.sea?.destroy();
    this.storm?.destroy();
    this.glacier?.destroy();
    this.missions.removeAllListeners?.();
  }

  // ─── Hechos ───────────────────────────────────────────────────────────

  #onCollected({ id, kind }) {
    const sound = collectCue(kind);
    if (sound) audioCue(sound);
    if (kind === 'rescue') this.missions.record({ type: 'rescue', target: 'animal', id });
    else if (kind !== 'heart') this.missions.record({ type: 'collect', target: kind, id });
    if (kind === 'key' || kind === 'goldenPaw' || kind === 'rescue') {
      EventBus.emit(EVENTS.ITEM_COLLECTED, { id, kind });
    }
    this.#syncMissions();
  }

  #onDefeated(enemy) {
    if (enemy.config.illusion) return; // copia del jefe: no cuenta
    this.run.defeated.add(enemy.enemyId);
    const petId = this.pet?.character.id;
    if (petId) this.run.addXp(petId, enemy.config.xp ?? 0);
    if (enemy.isBoss) {
      this.missions.record({ type: 'defeat', target: `boss:${enemy.type.id}`, id: enemy.enemyId });
      this.arena.clear();
      this.collectibles.revealBossLoot();
      EventBus.emit(EVENTS.BOSS_DEFEATED, { name: enemy.type.name, text: enemy.type.defeatText });
    } else {
      this.missions.record({ type: 'defeat', target: 'enemy', id: enemy.enemyId });
    }
  }

  #syncMissions() {
    this.run.missions = this.missions.snapshot();
    EventBus.emit(EVENTS.MISSIONS_CHANGED, this.missions.view());
  }

  #bossView(boss) {
    const phases = boss.type?.phases ?? [];
    const phase = boss.phase?.id ?? 1;
    return {
      name: boss.type?.name ?? boss.config.name, hp: boss.hp, maxHp: boss.maxHp, phase,
      marks: phases.slice(1).map((p) => p.fromHpRatio),
      phaseTitle: boss.type?.phaseTitles?.[phase] ?? null,
    };
  }

  #describe(objective) {
    const p = this.missions.progress(objective.id);
    return `${objective.short ?? objective.text} ${p.current}/${p.count}`;
  }
}
