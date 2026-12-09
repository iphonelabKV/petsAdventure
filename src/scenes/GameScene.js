import Phaser from 'phaser';
import { SCENES, EVENTS, TILE_SIZE, TEAM, DEPTH, DISPLAY } from '../core/constants.js';
import { CHARACTER_ORDER, getCharacter } from '../data/characters.js';
import { secondaryWeaponOf } from '../data/weapons.js';
import { getLevel, DEFAULT_LEVEL_ID, LEVEL_DECOR } from '../data/levels/index.js';
import LevelBuilder, { setCheckpointLook } from '../systems/LevelBuilder.js';
import ParallaxBackground from '../systems/ParallaxBackground.js';
import InputSystem from '../systems/InputSystem.js';
import HealthSystem from '../systems/HealthSystem.js';
import TeamSystem from '../systems/TeamSystem.js';
import CheckpointSystem from '../systems/CheckpointSystem.js';
import AbilityController from '../systems/AbilityController.js';
import WeaponController from '../systems/WeaponController.js';
import LevelSession from '../systems/LevelSession.js';
import AudioDirector from '../systems/AudioDirector.js';
import { openAudioSettings } from './AudioSettingsScene.js';
import ProgressionSystem from '../systems/ProgressionSystem.js';
import { getSave } from '../systems/SaveSystem.js';
import { getLevelEntry } from '../data/progression/worlds.js';
import { burst } from '../factories/EffectFactory.js';
import Pet from '../entities/Pet.js';
import EventBus from '../core/EventBus.js';
import { REGISTRY_SECONDARY } from '../platform/touchModel.js';
import AssetStreamer from '../systems/AssetStreamer.js';
import GrappleController from '../abilities/GrappleController.js';
import CompanionSystem from '../systems/CompanionSystem.js';
import ManchisAura from '../abilities/ManchisAura.js';
import { resolveCompanion, nextCompanionChoice, isCompanionAiEnabled, nextCompanionMode, COMPANION_AI } from '../data/companionAi.js';
import { levelAssets } from '../data/art/assetGroups.js';

/** Margen bajo el mundo para considerar que el personaje cayó a un pozo. */
const FALL_MARGIN = TILE_SIZE * 2;
/** Adelanto de cámara hacia donde mira el personaje. */
const CAMERA_LOOKAHEAD = 48;
/** Espera entre llegar a la meta y volver a la selección. */
const LEVEL_COMPLETE_DELAY_MS = 2200;
/** Empujón al tocar un peligro (px/s). */
const KNOCKBACK = { x: 170, y: 260 };

/** Nivel elegido por URL (?level=test-level) o el predeterminado. */
function levelFromUrl() {
  return new URLSearchParams(window.location.search).get('level') ?? DEFAULT_LEVEL_ID;
}

/** Geometría de un nivel de progresión (`world1-level2` → 'jardines-perdidos'). */
function levelDataFor(levelId) {
  try {
    const entry = getLevelEntry(levelId);
    return entry.levelDataId ? getLevel(entry.levelDataId) : null;
  } catch {
    return null;
  }
}

/**
 * Escena jugable. Orquesta nivel, equipo, habilidades, jugador, cámara y HUD;
 * la lógica concreta vive en sistemas, habilidades y entidades.
 *
 * Datos de entrada (opcionales):
 *   { levelId | levelData, characterId, rosterIds, checkpointIndex, runState }
 *  - levelId    id de progresión (`world1-level2`); si no, ?level= o el tutorial
 *  - runState   avance del intento (LevelRunState) al reiniciar o continuar
 */
export default class GameScene extends Phaser.Scene {
  constructor() {
    super(SCENES.GAME);
  }

  init(data = {}) {
    this.startData = data;
    this.waitingAssets = false;
    this.levelData = data.levelData ?? (data.levelId && levelDataFor(data.levelId)) ?? getLevel(levelFromUrl());
    this.runSnapshot = data.runState ?? null;
    this.characterId = data.characterId ?? this.registry.get('activeCharacterId');
    // Fase 2–3: todas las mascotas disponibles. Fase 4: el equipo elegido.
    this.rosterIds = data.rosterIds ?? [...CHARACTER_ORDER];
    this.startCheckpointIndex = data.checkpointIndex ?? -1;
  }

  create() {
    // Carga diferida: si falta el arte o el audio del nivel, pasar por la
    // pantalla de carga y volver con los mismos datos (data/art/assetGroups.js).
    const levelId = this.startData.levelId;
    if (levelId && !AssetStreamer.of(this.game).isReady(levelAssets(levelId))) {
      this.waitingAssets = true;
      this.scene.start(SCENES.LOADING, { levelId, next: { scene: SCENES.GAME, data: this.startData } });
      return;
    }
    this.cameras.main.setBackgroundColor(this.levelData.backgroundColor);
    const level = new LevelBuilder(this).build(this.levelData, LEVEL_DECOR[this.levelData.id]);
    this.level = level;
    this.background = new ParallaxBackground(this, level, this.levelData.artTheme, this.levelData.backdrops);
    this.physics.world.setBounds(0, 0, level.worldWidth, level.worldHeight);
    // Sin colisión inferior: se puede caer a los pozos.
    this.physics.world.setBoundsCollision(true, true, true, false);

    this.isRestarting = false;
    this.isLevelComplete = false;

    this.health = new HealthSystem(TEAM.MAX_HEALTH);
    this.team = new TeamSystem(this.rosterIds, this.characterId, {
      switchCooldownMs: TEAM.SWITCH_COOLDOWN_MS,
    });
    this.checkpoints = new CheckpointSystem(level.spawn, level.checkpoints, this.startCheckpointIndex);
    this.#refreshCheckpointMarkers();
    this.inputSystem = new InputSystem(this, { switchSlots: this.rosterIds.length });

    const start = this.checkpoints.respawnPoint;
    this.pet = new Pet(this, start.x, start.y, getCharacter(this.team.activeId), this.health);
    this.abilities = new AbilityController({ scene: this, pet: this.pet, level, health: this.health });
    this.abilities.setCharacter(this.pet.character);

    // Misiones, coleccionables, mecanismos, enemigos y arena del nivel.
    this.progression = new ProgressionSystem(getSave());
    this.session = new LevelSession(this, {
      level, levelData: this.levelData, runState: this.runSnapshot, health: this.health,
      onPlayerHit: (source) => this.#onEnemyHit(source),
      onArenaIntro: (done) => this.#playStoryBeat(this.session?.entry?.cutscenes?.beforeBoss, done),
      // Escenas de una palanca (`story`), una sola vez; se lanza fuera del cuadro actual.
      onStory: (id) => this.time.delayedCall(0, () => this.#playStoryBeat(id, () => {})),
      // Fuerza ancestral (nivel 10): la mascota con esa evolución desbloqueada (Alma).
      canUseStrength: (pet) => {
        const w = secondaryWeaponOf(pet.character.id);
        return Boolean(w?.ancestralStrength && this.progression.isCompleted(w.unlockedBy));
      },
    });
    this.session.bindPet(this.pet);
    // Aura de Manchis (K, desde el nivel 9) y estados de la mascota (veneno).
    this.aura = new ManchisAura({ scene: this, pet: this.pet, health: this.health, companion: () => this.companion, enemies: this.session.enemies });
    this.weapons = new WeaponController({
      scene: this, pet: this.pet, level, enemies: this.session.enemies,
      isUnlocked: (levelId) => this.progression.isCompleted(levelId),
      energize: (x, y, flag) => this.session.mechanisms.energize(x, y, flag),
      // Gancho de Zulu: sólo en niveles con anclas (nivel 7).
      grapple: this.levelData.anchors?.length
        ? new GrappleController({ scene: this, pet: this.pet, level, anchors: this.levelData.anchors, theme: this.levelData.artTheme })
        : null,
      support: (now) => this.aura.use(now),
      // Cristales, piso frágil y placas pesadas del nivel 10 (GlacierSystem).
      smash: (rect, weapon, tryHit, opts) => this.session.glacier?.strike(rect, weapon, tryHit, opts) ?? 0,
    });
    // Botón táctil K: visible sólo si la mascota activa tiene el ataque secundario.
    this.registry.set(REGISTRY_SECONDARY, this.weapons.secondaryReady());

    // Música, ambiente y efectos del nivel (data/audio LEVEL_AUDIO).
    this.audioDirector = new AudioDirector(this, {
      levelId: this.session.entry?.id ?? this.levelData.id, pet: () => this.pet, health: this.health.current,
    });

    this.#setupCompanion();
    this.#setupCollisions();
    this.#setupCamera();
    this.#bindSystemEvents();
    this.#bindKeys();

    this.scene.launch(SCENES.HUD);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.#cleanup());
    // Escena de entrada del nivel (`cutscenes.intro`), sólo la primera vez.
    const intro = this.session?.entry?.cutscenes?.intro;
    if (intro) this.time.delayedCall(60, () => this.#playStoryBeat(intro, () => {}));
  }

  update(time, delta) {
    if (this.waitingAssets) return;
    const input = this.inputSystem.update();
    this.#handleSwitchInput(input);
    if (!this.isLevelComplete) {
      this.abilities.update(delta, input);
      this.weapons.update(input);
    }
    this.pet.update(time, delta, input);
    this.aura.update();
    if (!this.isLevelComplete) this.companion?.update(time, delta);
    if (!this.isLevelComplete && !this.isRestarting) this.session.update(delta, input);
    this.#updateCameraLookahead(delta);
    this.#updateCheckpoints();
    this.#checkFall();
    this.background.update();
    this.audioDirector.update(delta);
  }

  /** Estado que el HUD consulta al iniciar (evita perder eventos de arranque). */
  getHudState() {
    return {
      levelName: this.levelData.name,
      character: this.pet.character,
      rosterIds: this.team.rosterIds,
      activeId: this.team.activeId,
      health: { current: this.health.current, max: this.health.max },
      session: this.session.view(),
    };
  }

  /** Estado del arma de la mascota activa (HUD, sólo lectura). */
  getWeaponStatus() {
    return this.weapons?.status() ?? null;
  }

  /** Estado de la habilidad activa (el HUD lo lee cada frame; sólo lectura). */
  getAbilityStatus() {
    return this.abilities?.status() ?? null;
  }

  // ─── Colisiones ───────────────────────────────────────────────────────

  #setupCollisions() {
    const { solids, hazards, goal } = this.level;
    this.physics.add.collider(
      this.pet, solids,
      (pet, block) => this.abilities.onSolidContact(block),
      // Bloques deshabilitados (plataformas ocultas, rejas abiertas) no colisionan.
      (pet, block) => block.body.enable,
    );
    this.physics.add.overlap(this.pet, hazards, () => this.#onHazard());
    if (goal) this.physics.add.overlap(this.pet, goal, () => this.#completeLevel());
  }

  #onHazard() {
    if (this.isRestarting || this.isLevelComplete || !this.pet.takeDamage(1)) return;
    this.abilities.interrupt();
    const dir = -this.pet.movement.facing;
    this.pet.body.setVelocity(dir * KNOCKBACK.x, -KNOCKBACK.y);
  }

  /** Golpe de un enemigo, proyectil o raíz: daño (sin redondeos raros) y empujón en contra. */
  #onEnemyHit(source) {
    if (this.isRestarting || this.isLevelComplete) return;
    // Esquiva de Lilo: el golpe no llega y deja listo el contraataque.
    if (this.weapons.isDodging()) {
      this.weapons.perfectDodge();
      return;
    }
    // Barrera espiritual de Manchis: absorbe un golpe (no durante la invulnerabilidad).
    if (!this.pet.isInvulnerable && this.aura.absorb()) {
      this.pet.invulnerableUntil = this.time.now + 400;
      return;
    }
    const damage = Math.max(1, source?.config?.damage ?? 1);
    if (!this.pet.takeDamage(damage)) return;
    if (source?.config?.poison) this.aura.poison();
    this.abilities.interrupt();
    this.weapons.interrupt();
    const dir = source && Number.isFinite(source.x) ? Math.sign(this.pet.x - source.x) || -this.pet.movement.facing : -this.pet.movement.facing;
    this.pet.body.setVelocity(dir * KNOCKBACK.x, -KNOCKBACK.y);
  }

  // ─── Historia ─────────────────────────────────────────────────────────

  /**
   * Escena narrativa a mitad de nivel (p. ej. antes del jefe), sólo la primera
   * vez: pausa el juego y el HUD, la muestra encima y continúa al cerrarla.
   */
  #playStoryBeat(id, done) {
    if (!id || this.progression.hasSeenCutscene(id)) {
      done();
      return;
    }
    this.pet.body.setVelocity(0, 0);
    const onFinished = ({ id: finished }) => {
      if (finished !== id) return;
      EventBus.off(EVENTS.CUTSCENE_FINISHED, onFinished);
      this.inputSystem.keyboard.resetKeys();
      this.scene.resume();
      this.scene.resume(SCENES.HUD);
      done();
    };
    EventBus.on(EVENTS.CUTSCENE_FINISHED, onFinished);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => EventBus.off(EVENTS.CUTSCENE_FINISHED, onFinished));
    this.scene.pause();
    this.scene.pause(SCENES.HUD);
    this.scene.launch(SCENES.CUTSCENE, { id, resume: true });
  }

  // ─── Cambio de mascota ────────────────────────────────────────────────

  #handleSwitchInput(input) {
    if (this.isLevelComplete || this.isRestarting) return;
    let targetId = null;
    if (input.switchSlot !== null) targetId = this.team.idAt(input.switchSlot);
    else if (input.switchNext) targetId = this.team.neighbourId(1);
    if (targetId) this.requestSwitch(targetId);
  }

  /**
   * Intenta cambiar la mascota activa. Reglas:
   *  - TeamSystem: debe existir, ser distinta y no estar en cooldown.
   *  - Espacio: la hitbox nueva no puede quedar dentro de un sólido.
   * Se conservan posición, velocidad, vida, estado de salto y cooldowns.
   * Devuelve true si cambió.
   */
  requestSwitch(targetId) {
    const now = this.time.now;
    const check = this.team.canSwitchTo(targetId, now);
    if (!check.ok) {
      if (check.reason === 'cooldown') EventBus.emit(EVENTS.SWITCH_DENIED, { reason: 'cooldown' });
      return false;
    }
    const target = getCharacter(targetId);
    if (this.#wouldOverlapSolids(this.pet.hitboxRectFor(target))) {
      EventBus.emit(EVENTS.SWITCH_DENIED, { reason: 'blocked', character: target });
      this.cameras.main.shake(80, 0.003);
      return false;
    }
    return this.team.switchTo(targetId, now); // → listener 'changed' aplica el cambio
  }

  #wouldOverlapSolids({ x, y, width, height }) {
    // 1 px de margen: apoyar los pies en el suelo o rozar una pared no cuenta.
    const bodies = this.physics.overlapRect(x + 1, y + 1, width - 2, height - 2, false, true);
    return bodies.some((body) => body.enable && this.level.solids.contains(body.gameObject));
  }

  #applySwitch({ previousId, activeId }) {
    const character = getCharacter(activeId);
    // Cambiar a la mascota del compañero intercambia los papeles (nunca se duplica).
    if (this.companion?.characterId === activeId) this.companion.swapTo(previousId);
    // Primero se desconecta la habilidad saliente (usa los stats de la mascota anterior).
    this.abilities.detachCurrent();
    this.weapons.interrupt();
    this.pet.setCharacter(character);
    this.abilities.setCharacter(character);
    this.#playSwitchEffect();
    this.registry.set('activeCharacterId', activeId);
    this.session?.onPetChanged(activeId);
    this.registry.set(REGISTRY_SECONDARY, this.weapons.secondaryReady());
    EventBus.emit(EVENTS.PET_CHANGED, { character, activeId, rosterIds: this.team.rosterIds });
  }

  #playSwitchEffect() {
    const puff = this.add.image(this.pet.x, this.pet.y - this.pet.height / 2, 'fx-puff')
      .setDepth(DEPTH.PLAYER + 1).setAlpha(0.8).setScale(1.2);
    this.tweens.add({
      targets: puff, scale: 3, alpha: 0, duration: 260, ease: 'Quad.easeOut',
      onComplete: () => puff.destroy(),
    });
    this.pet.setScale(1.25, 0.8);
    this.tweens.add({ targets: this.pet, scaleX: 1, scaleY: 1, duration: 180, ease: 'Back.easeOut' });
  }

  // ─── Compañero autónomo (data/companionAi.js) ─────────────────────────

  get companionWorldId() {
    return this.session?.entry?.worldId ?? null;
  }

  #setupCompanion() {
    if (this.companion?.scene === this && this.companion.alive) {
      this.session.sea?.removeBody(this.companion.pet);
      this.session.glacier?.removeBody(this.companion.pet);
      this.companion.destroy();
    }
    this.companion = null;
    const id = resolveCompanion({
      chosen: getSave().data.settings.companionId, activeId: this.team.activeId,
      rosterIds: this.team.rosterIds, worldId: this.companionWorldId,
    });
    if (!id) return;
    this.companion = new CompanionSystem(this, {
      level: this.level, enemies: this.session.enemies, player: this.pet, characterId: id,
      mode: getSave().data.settings.companionMode, teamHealth: this.health,
    });
    this.session.sea?.addBody(this.companion.pet);
    this.session.glacier?.addBody(this.companion.pet); // hielo
    this.session.mechanisms.addRider(this.companion.pet); // vagonetas
  }

  /** V: modo del compañero (ofensivo · defensivo · seguir), guardado. */
  #cycleCompanionMode() {
    if (this.isLevelComplete || this.isRestarting || !this.companion) return;
    const save = getSave();
    const mode = nextCompanionMode(this.companion.mode);
    save.data.settings.companionMode = mode;
    save.save();
    this.companion.setMode(mode);
    EventBus.emit(EVENTS.ABILITY_FEEDBACK, { message: `Compañero en modo ${COMPANION_AI.modes[mode].label} (V para cambiar)` });
  }

  #cycleCompanion() {
    if (this.isLevelComplete || this.isRestarting || !isCompanionAiEnabled(this.companionWorldId)) return;
    const save = getSave();
    const next = nextCompanionChoice(this.companion?.characterId ?? null, { activeId: this.team.activeId, rosterIds: this.team.rosterIds });
    save.data.settings.companionId = next;
    save.save();
    this.#setupCompanion();
    EventBus.emit(EVENTS.ABILITY_FEEDBACK, {
      message: next ? `Compañero: ${getCharacter(next).name} (C para cambiar)` : 'Compañero apagado: modo solitario',
    });
  }

  // ─── Cámara ───────────────────────────────────────────────────────────

  #setupCamera() {
    const cam = this.cameras.main;
    // Presentación Full HD: el mundo lógico 640×360 se ve con zoom 3 (ver constants.DISPLAY).
    cam.setZoom(DISPLAY.ZOOM);
    cam.setBounds(0, 0, this.level.worldWidth, this.level.worldHeight);
    cam.startFollow(this.pet, true, 0.12, 0.12);
    cam.setDeadzone(40, 60);
    cam.setRoundPixels(true);
  }

  #updateCameraLookahead(delta) {
    const cam = this.cameras.main;
    const target = -this.pet.movement.facing * CAMERA_LOOKAHEAD;
    const t = 1 - Math.pow(0.004, delta / 1000);
    cam.followOffset.x = Phaser.Math.Linear(cam.followOffset.x, target, t);
  }

  // ─── Checkpoints, caídas y fin de nivel ───────────────────────────────

  #updateCheckpoints() {
    if (this.checkpoints.update(this.pet.x) < 0) return;
    this.#refreshCheckpointMarkers();
    const { x, y } = this.checkpoints.respawnPoint;
    burst(this, x, y - 16, 0x5fd17a, 10);
    this.companion?.onCheckpoint();
    this.#saveRun();
    EventBus.emit(EVENTS.CHECKPOINT_REACHED, { index: this.checkpoints.activeIndex });
  }

  /** Guarda el intento en la partida (para "Continuar" desde el mapa). */
  #saveRun() {
    const levelId = this.session.entry?.id;
    if (!levelId) return;
    this.progression.saveRun({
      levelId,
      checkpointIndex: this.checkpoints.activeIndex,
      characterId: this.team.activeId,
      state: this.session.snapshot(),
    });
  }

  #refreshCheckpointMarkers() {
    this.checkpoints.points.forEach((point, i) => {
      setCheckpointLook(point.marker, i <= this.checkpoints.activeIndex);
    });
  }

  #bindSystemEvents() {
    let lastHealth = this.health.current;
    this.health.on('changed', (current, max) => {
      if (current < lastHealth) {
        this.session?.onDamaged();
        this.weapons?.grapple?.cancel(); // el daño corta el gancho
      }
      lastHealth = current;
      EventBus.emit(EVENTS.PET_HEALTH_CHANGED, { current, max });
    });
    this.health.on('depleted', () => this.#restartLevel());
    this.team.on('changed', (change) => this.#applySwitch(change));
    // Pose de habilidad (sólo visual) al usar Q con éxito.
    const onAbilityUsed = () => this.pet.animator.playPose('ability');
    EventBus.on(EVENTS.ABILITY_USED, onAbilityUsed);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => EventBus.off(EVENTS.ABILITY_USED, onAbilityUsed));
  }

  #bindKeys() {
    this.input.keyboard.on('keydown-ESC', () => {
      if (this.isLevelComplete) return;
      this.scene.start(this.session.entry ? SCENES.WORLD_MAP : SCENES.MENU);
    });
    this.input.keyboard.on('keydown-R', () => this.#restartLevel());
    // Compañero autónomo (Mundo 3+): C cambia de compañero o lo apaga (modo solitario).
    this.input.keyboard.on('keydown-C', () => this.#cycleCompanion());
    this.input.keyboard.on('keydown-V', () => this.#cycleCompanionMode());
    // Ajustes de sonido: pausa el nivel y el HUD hasta cerrarlos.
    this.input.keyboard.on('keydown-O', () => {
      if (this.isLevelComplete || this.isRestarting) return;
      openAudioSettings(this, [SCENES.GAME, SCENES.HUD]);
    });
    this.events.on(Phaser.Scenes.Events.RESUME, () => this.inputSystem.keyboard.resetKeys());
    // Pausa (menú, ajustes, pestaña oculta): el gancho nunca queda colgado.
    this.events.on(Phaser.Scenes.Events.PAUSE, () => this.weapons?.grapple?.cancel());
  }

  /** Pozos: quitar 1 corazón y volver al último checkpoint. */
  #checkFall() {
    if (this.isRestarting || this.pet.y <= this.level.worldHeight + FALL_MARGIN) return;
    this.abilities.interrupt();
    this.pet.invulnerableUntil = 0; // caer siempre cuesta un corazón
    this.pet.takeDamage(1);
    if (!this.health.isDepleted) {
      const { x, y } = this.checkpoints.respawnPoint;
      this.pet.respawnAt(x, y);
      this.session?.tide?.reset(); // la marea reinicia su ciclo al reaparecer
      this.session?.sea?.reset(); // y las corrientes vuelven a la calma
      this.session?.storm?.reset(); // y la tormenta
      this.session?.glacier?.reset(); // y el piso frágil vuelve
      this.aura.clear(); // sin veneno al reaparecer
      this.cameras.main.flash(150, 255, 255, 255);
    }
  }

  #completeLevel() {
    if (this.isLevelComplete || this.isRestarting) return;
    // La bandera exige las misiones principales (jefe incluido): no se puede saltear.
    if (!this.session.canFinish) {
      if (this.time.now - (this.goalBlockedAt ?? -Infinity) > 2000) {
        this.goalBlockedAt = this.time.now;
        const missing = this.session.missions.missingMain().map((o) => o.short ?? o.text).join(', ');
        EventBus.emit(EVENTS.ABILITY_FEEDBACK, { message: `Todavía falta: ${missing}` });
      }
      return;
    }
    this.isLevelComplete = true;
    this.abilities.interrupt();
    this.pet.movement.enabled = false;
    this.pet.animator.playPose('victory', LEVEL_COMPLETE_DELAY_MS + 1000);
    EventBus.emit(EVENTS.LEVEL_COMPLETED, { levelId: this.levelData.id });
    // Resultado y recompensas (una sola vez por partida: ProgressionSystem).
    const result = this.session.finish(this.team.activeId);
    const report = result.levelId ? this.progression.completeLevel(result) : null;
    this.time.delayedCall(LEVEL_COMPLETE_DELAY_MS, () => {
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        if (report) this.scene.start(SCENES.VICTORY, { result, report, levelName: this.levelData.name });
        else this.scene.start(SCENES.CHARACTER_SELECT);
      });
    });
  }

  /** Sin corazones (o R): se reinicia desde el último checkpoint con vida completa. */
  #restartLevel() {
    if (this.isRestarting || this.isLevelComplete) return;
    this.isRestarting = true;
    this.cameras.main.fadeOut(250, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.restart({
        levelData: this.levelData,
        characterId: this.team.activeId,
        rosterIds: this.rosterIds,
        checkpointIndex: this.checkpoints.activeIndex,
        runState: this.session.snapshot(),
      });
    });
  }

  #cleanup() {
    this.aura?.destroy();
    if (this.companion) {
      this.session?.sea?.removeBody(this.companion.pet);
      this.session?.glacier?.removeBody(this.companion.pet);
    }
    this.companion?.destroy();
    this.companion = null;
    this.session?.destroy();
    this.abilities?.destroy();
    this.weapons?.destroy();
    this.health?.removeAllListeners();
    this.team?.removeAllListeners();
    this.scene.stop(SCENES.HUD);
  }
}
