import Phaser from 'phaser';
import EventBus from '../core/EventBus.js';
import Emitter from '../core/Emitter.js';
import { EVENTS } from '../core/constants.js';
import { AUDIO_CATALOG, AUDIO_CUES, AUDIO_FADE, SCENE_MUSIC, audioKey } from '../data/audio/index.js';
import {
  effectiveVolume, loadAudioSettings, saveAudioSettings, sanitizeAudioSettings, createThrottle, VOLUME_CHANNELS,
} from './audio/audioSettings.js';

const MAX_SFX = 12; // tope global de efectos simultáneos
const managers = new WeakMap();

/**
 * Audio centralizado: UNO por juego (compartido por todas las escenas).
 *  - Música y ambiente: una pista por canal, en bucle, con fundidos. Pedir la
 *    misma pista que ya suena no la reinicia (sin duplicados al reiniciar).
 *  - Efectos e interfaz: por "cue" (data/audio AUDIO_CUES) con limitador de
 *    repetición y de instancias simultáneas. Nunca se llaman por cuadro.
 *  - Preferencias (volúmenes y silencio) en localStorage.
 *  - Si el navegador bloquea el audio, la música pedida arranca al primer
 *    clic/toque/tecla (Phaser 'unlocked'); los efectos se omiten mientras tanto.
 *  - Un sonido que no cargó se ignora: el audio nunca bloquea el juego.
 * Las escenas lo piden con `AudioManager.of(scene.game)`; los sistemas emiten
 * `EVENTS.AUDIO_CUE` en el EventBus.
 */
export default class AudioManager {
  static of(game) {
    if (!managers.has(game)) managers.set(game, new AudioManager(game));
    return managers.get(game);
  }

  constructor(game) {
    this.game = game;
    this.sound = game.sound;
    this.settings = loadAudioSettings();
    this.events = new Emitter();
    this.throttle = createThrottle();
    this.channels = { music: null, ambience: null };
    this.fading = new Set();
    this.clock = 0; // ms de juego transcurridos (limitador de efectos)
    this.onStep = (_time, delta) => { this.clock += delta; this.#stepFades(delta); };
    this.onCue = (cue, opts) => this.playSfx(cue, opts);
    this.onUnlocked = () => this.#applyVolumes();
    game.events.on(Phaser.Core.Events.STEP, this.onStep);
    game.events.once(Phaser.Core.Events.DESTROY, () => this.destroy());
    EventBus.on(EVENTS.AUDIO_CUE, this.onCue);
    this.sound?.on?.(Phaser.Sound.Events.UNLOCKED, this.onUnlocked);
  }

  // ─── Música y ambiente ───────────────────────────────────────────────

  playMusic(id, { fadeMs = AUDIO_FADE.music } = {}) { return this.#playLoop('music', id, fadeMs); }

  playAmbience(id, { fadeMs = AUDIO_FADE.ambience } = {}) { return this.#playLoop('ambience', id, fadeMs); }

  stopMusic({ fadeMs = AUDIO_FADE.music } = {}) { this.#stopChannel('music', fadeMs); }

  stopAmbience({ fadeMs = AUDIO_FADE.ambience } = {}) { this.#stopChannel('ambience', fadeMs); }

  /** Corta música y ambiente (al salir de un nivel o escena). */
  stopSceneAudio({ fadeMs = AUDIO_FADE.music } = {}) {
    this.#stopChannel('music', fadeMs);
    this.#stopChannel('ambience', fadeMs);
  }

  /** Música de una escena fuera del nivel (data/audio SCENE_MUSIC); sin ambiente. */
  enterScene(sceneKey) {
    this.stopAmbience();
    const music = SCENE_MUSIC[sceneKey];
    if (music) this.playMusic(music);
  }

  /** Pista actual de un canal (o null). */
  current(channel) { return this.channels[channel]?.id ?? null; }

  #playLoop(channel, id, fadeMs) {
    const now = this.channels[channel];
    if (now && now.id === id) return true;
    this.#stopChannel(channel, fadeMs);
    const key = audioKey(channel, id);
    if (!id || !this.sound || !this.game.cache.audio.exists(key)) return false;
    let sound;
    try {
      sound = this.sound.add(key, { loop: true, volume: 0 });
      sound.play();
    } catch {
      sound?.destroy();
      return false;
    }
    const track = { id, channel, sound, fade: 0, target: 1, fadeMs: Math.max(1, fadeMs), stopAfter: false };
    this.channels[channel] = track;
    this.#fade(track, 1, fadeMs);
    return true;
  }

  #stopChannel(channel, fadeMs) {
    const track = this.channels[channel];
    if (!track) return;
    this.channels[channel] = null;
    track.stopAfter = true;
    this.#fade(track, 0, fadeMs);
  }

  #fade(track, target, ms) {
    track.target = target;
    track.fadeMs = Math.max(1, ms);
    if (ms <= 0) track.fade = target;
    this.fading.add(track);
    this.#stepFades(0);
  }

  #stepFades(delta) {
    this.fading.forEach((t) => {
      const dir = Math.sign(t.target - t.fade);
      t.fade = dir === 0 ? t.target : Math.min(1, Math.max(0, t.fade + dir * (delta / t.fadeMs)));
      if ((dir > 0 && t.fade > t.target) || (dir < 0 && t.fade < t.target)) t.fade = t.target;
      if (t.fade === t.target) {
        this.fading.delete(t);
        if (t.stopAfter) {
          t.sound.stop();
          t.sound.destroy();
          return;
        }
      }
      this.#setTrackVolume(t);
    });
  }

  #setTrackVolume(t) {
    if (!t.sound || t.sound.pendingRemove) return;
    t.sound.setVolume(effectiveVolume(this.settings, t.channel) * t.fade);
  }

  // ─── Efectos e interfaz ──────────────────────────────────────────────

  /**
   * @param {string} cueId  clave de AUDIO_CUES
   * @param {object} [opts] { sound } reemplaza el sonido (ej. pasos por superficie)
   */
  playSfx(cueId, { sound: soundOverride } = {}) {
    const cue = AUDIO_CUES[cueId];
    if (!cue || !this.sound || this.sound.locked || this.settings.muted) return false;
    const category = cue.category ?? 'effects';
    const id = soundOverride && AUDIO_CATALOG[category][soundOverride] ? soundOverride : cue.sound;
    const key = audioKey(category, id);
    if (!this.game.cache.audio.exists(key)) return false;
    const volume = effectiveVolume(this.settings, category, cue.volume ?? 1);
    if (volume <= 0) return false;
    const playing = this.sound.getAll(key).filter((s) => s.isPlaying).length;
    if (this.#sfxCount() >= MAX_SFX) return false;
    if (!this.throttle.allow(cueId, cue, this.clock, playing)) return false;
    try {
      const s = this.sound.add(key, { volume, rate: cue.rate ?? 1 });
      s.once(Phaser.Sound.Events.COMPLETE, () => s.destroy());
      s.play();
      return true;
    } catch {
      return false;
    }
  }

  /** Atajo para escenas de interfaz. */
  ui(cueId) { return this.playSfx(cueId); }

  #sfxCount() {
    const loops = new Set([this.channels.music?.sound, this.channels.ambience?.sound, ...[...this.fading].map((t) => t.sound)]);
    return this.sound.sounds.filter((s) => s.isPlaying && !loops.has(s)).length;
  }

  // ─── Preferencias ────────────────────────────────────────────────────

  getSettings() { return { ...this.settings }; }

  setVolume(channel, value) {
    if (!VOLUME_CHANNELS.includes(channel)) return;
    this.#update({ ...this.settings, [channel]: value });
  }

  mute(muted = true) { this.#update({ ...this.settings, muted: Boolean(muted) }); }

  toggleMute() { this.mute(!this.settings.muted); return this.settings.muted; }

  #update(next) {
    this.settings = sanitizeAudioSettings(next);
    saveAudioSettings(this.settings);
    this.#applyVolumes();
    this.events.emit('change', this.getSettings());
  }

  #applyVolumes() {
    Object.values(this.channels).forEach((t) => t && this.#setTrackVolume(t));
    this.fading.forEach((t) => this.#setTrackVolume(t));
  }

  /** Pausa/reanuda todo (portal, pestaña oculta). */
  pauseAll() { this.sound?.pauseAll(); }

  resumeAll() { this.sound?.resumeAll(); }

  destroy() {
    if (!this.game) return;
    EventBus.off(EVENTS.AUDIO_CUE, this.onCue);
    this.game.events.off(Phaser.Core.Events.STEP, this.onStep);
    this.sound?.off?.(Phaser.Sound.Events.UNLOCKED, this.onUnlocked);
    this.events.removeAllListeners();
    this.fading.clear();
    managers.delete(this.game);
    this.game = null;
  }
}

