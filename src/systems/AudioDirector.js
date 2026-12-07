import Phaser from 'phaser';
import EventBus from '../core/EventBus.js';
import { EVENTS } from '../core/constants.js';
import AudioManager from './AudioManager.js';
import { levelAudio, AUDIO_FADE, SPECIES_VOICE } from '../data/audio/index.js';
import { SECONDARY_WEAPONS } from '../data/weapons.js';

/** Velocidad horizontal mínima para que suenen los pasos (px/s). */
const STEP_MIN_SPEED = 30;
/** Intervalo entre pasos (ms); más rápido = pasos más seguidos. */
const STEP_INTERVAL_MS = 300;
/** Tiempo mínimo en el aire para que suene el aterrizaje (ms). */
const LAND_MIN_AIR_MS = 140;

/**
 * Audio de UN nivel (lo crea GameScene). Traduce hechos del juego a sonido:
 *  - música y ambiente del nivel según data/audio LEVEL_AUDIO; música de jefe
 *    al activarse la arena y vuelta a la del nivel al vencerlo;
 *  - efectos de eventos (EventBus) y de movimiento (aterrizaje y pasos, por
 *    transición de estado, nunca por cuadro);
 *  - restaura la música tras una escena narrativa a mitad de nivel.
 * Los saltos, golpes, mecanismos y coleccionables emiten su propio
 * EVENTS.AUDIO_CUE desde el sistema que los ejecuta.
 */
export default class AudioDirector {
  /** @param {Phaser.Scene} scene  @param {{ levelId, pet: () => Pet, health: number }} opts */
  constructor(scene, { levelId, pet, health }) {
    this.scene = scene;
    this.audio = AudioManager.of(scene.game);
    this.config = levelAudio(levelId);
    this.getPet = pet;
    this.bossActive = false;
    this.wasOnGround = true;
    this.airMs = 0;
    this.stepMs = 0;

    const fresh = this.audio.current('music') !== this.config.music;
    this.audio.playMusic(this.config.music);
    this.audio.playAmbience(this.config.ambience);
    if (fresh) this.audio.playSfx('levelStart');

    let lastHealth = health ?? null;
    this.handlers = {
      [EVENTS.PET_CHANGED]: ({ character }) => {
        this.audio.playSfx('switchPet');
        const voice = SPECIES_VOICE[character?.species];
        if (voice) this.audio.playSfx(voice);
      },
      [EVENTS.SWITCH_DENIED]: () => this.audio.playSfx('denied'),
      [EVENTS.ABILITY_USED]: ({ abilityId, cue }) => this.audio.playSfx(cue ?? `ability:${abilityId}`),
      [EVENTS.WEAPON_USED]: ({ weaponId }) => this.audio.playSfx(SECONDARY_WEAPONS[weaponId] ? 'bolt' : 'attack'),
      [EVENTS.PET_HEALTH_CHANGED]: ({ current }) => {
        if (lastHealth !== null && current < lastHealth) this.audio.playSfx(current <= 0 ? 'death' : 'damage');
        else if (lastHealth !== null && current > lastHealth) this.audio.playSfx('heal');
        lastHealth = current;
      },
      [EVENTS.CHECKPOINT_REACHED]: () => this.audio.playSfx('checkpoint'),
      [EVENTS.MISSION_COMPLETED]: () => this.audio.playSfx('mission'),
      [EVENTS.DOOR_OPENED]: () => this.audio.playSfx('door'),
      [EVENTS.BOSS_STARTED]: () => {
        this.bossActive = true;
        if (this.config.boss) this.audio.playMusic(this.config.boss, { fadeMs: AUDIO_FADE.boss });
      },
      [EVENTS.BOSS_DEFEATED]: () => {
        this.bossActive = false;
        this.audio.playMusic(this.config.music);
      },
      [EVENTS.LEVEL_COMPLETED]: () => {
        this.audio.stopSceneAudio({ fadeMs: 700 });
        this.audio.playSfx('victory');
      },
      // Escena narrativa encima del nivel: al cerrarla vuelve la música que corresponda
      // (un tick después, cuando la arena ya pudo arrancar).
      [EVENTS.CUTSCENE_FINISHED]: () => scene.time.delayedCall(0, () => this.#restore()),
    };
    Object.entries(this.handlers).forEach(([event, fn]) => EventBus.on(event, fn));
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroy());
  }

  #restore() {
    if (!this.scene) return;
    this.audio.playMusic(this.bossActive && this.config.boss ? this.config.boss : this.config.music);
    this.audio.playAmbience(this.config.ambience);
  }

  /** Aterrizaje y pasos: llamar en GameScene.update. */
  update(delta) {
    const pet = this.getPet();
    const movement = pet?.movement;
    if (!movement || !pet.body) return;
    const onGround = movement.onGround;
    if (!onGround) {
      this.airMs += delta;
    } else if (!this.wasOnGround) {
      if (this.airMs >= LAND_MIN_AIR_MS) this.audio.playSfx('land');
      this.airMs = 0;
      this.stepMs = 0;
    }
    this.wasOnGround = onGround;
    const walking = onGround && movement.enabled && !movement.override && Math.abs(pet.body.velocity.x) > STEP_MIN_SPEED;
    if (!walking) {
      this.stepMs = STEP_INTERVAL_MS * 0.6; // el primer paso suena enseguida
      return;
    }
    this.stepMs += delta;
    if (this.stepMs >= STEP_INTERVAL_MS) {
      this.stepMs = 0;
      this.audio.playSfx('step', { sound: `step_${this.config.steps ?? 'grass'}` });
    }
  }

  /** Al reiniciar o salir: el nivel siguiente decide; la misma pista no se reinicia. */
  destroy() {
    if (!this.handlers) return;
    Object.entries(this.handlers).forEach(([event, fn]) => EventBus.off(event, fn));
    this.handlers = null;
    this.scene = null;
  }
}
