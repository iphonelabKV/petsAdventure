import Phaser from 'phaser';
import { SCENES, GAME_WIDTH, GAME_HEIGHT } from '../core/constants.js';
import { TEXT_STYLES } from '../ui/textStyles.js';
import { setupScreenCamera } from '../ui/screenCamera.js';
import { panel, textButton } from '../ui/medievalUi.js';
import AudioManager from '../systems/AudioManager.js';
import { VOLUME_CHANNELS } from '../systems/audio/audioSettings.js';

const LABELS = Object.freeze({ master: 'General', music: 'Música', ambience: 'Ambiente', effects: 'Efectos', ui: 'Interfaz' });
const STEP = 0.1;
const ROW_GAP = 26;

/**
 * Ajustes de sonido (encima de otra escena, que queda en pausa).
 * Botones grandes − / + por fila (sirven igual con toque o mouse) y teclado:
 * ↑↓ elegir · ←→ ajustar · M silenciar · ESC / O cerrar.
 * Datos: { resume: [claves de escenas a reanudar al cerrar] }
 */
export default class AudioSettingsScene extends Phaser.Scene {
  constructor() {
    super(SCENES.AUDIO_SETTINGS);
  }

  create({ resume = [] } = {}) {
    setupScreenCamera(this);
    this.audio = AudioManager.of(this.game);
    this.resumeKeys = resume;
    this.row = 0;
    this.closed = false;
    this.audio.playSfx('pause');

    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0e1022, 0.6).setOrigin(0).setInteractive();
    const cx = GAME_WIDTH / 2;
    const top = 80;
    panel(this, cx, GAME_HEIGHT / 2, 300, 240, 'wood');
    this.add.text(cx, top - 26, 'Sonido', TEXT_STYLES.subtitle).setOrigin(0.5);

    this.values = {};
    this.cursors = [];
    VOLUME_CHANNELS.forEach((channel, i) => {
      const y = top + i * ROW_GAP;
      this.cursors.push(this.add.text(cx - 132, y, '▶', TEXT_STYLES.small).setOrigin(0, 0.5));
      this.add.text(cx - 118, y, LABELS[channel], TEXT_STYLES.body).setOrigin(0, 0.5);
      textButton(this, cx + 16, y, '−', { kind: 'ok', width: 30, height: 20, onClick: () => this.#change(channel, -STEP, i) });
      this.values[channel] = this.add.text(cx + 62, y, '', TEXT_STYLES.body).setOrigin(0.5);
      textButton(this, cx + 108, y, '+', { kind: 'ok', width: 30, height: 20, onClick: () => this.#change(channel, STEP, i) });
    });
    const muteY = top + VOLUME_CHANNELS.length * ROW_GAP + 6;
    this.muteButton = textButton(this, cx - 62, muteY, '', { kind: 'ok', width: 120, onClick: () => this.#toggleMute() });
    textButton(this, cx + 70, muteY, 'Cerrar', { kind: 'back', width: 90, onClick: () => this.#close() });
    this.add.text(cx, muteY + 26, '↑↓ elegir · ←→ ajustar · M silenciar · ESC cerrar', TEXT_STYLES.tiny).setOrigin(0.5);

    const kb = this.input.keyboard;
    kb.on('keydown-UP', () => this.#select(this.row - 1));
    kb.on('keydown-DOWN', () => this.#select(this.row + 1));
    kb.on('keydown-LEFT', () => this.#change(VOLUME_CHANNELS[this.row], -STEP, this.row, true));
    kb.on('keydown-RIGHT', () => this.#change(VOLUME_CHANNELS[this.row], STEP, this.row, true));
    kb.on('keydown-M', () => this.#toggleMute());
    kb.on('keydown-ESC', () => this.#close());
    kb.on('keydown-O', () => this.#close());
    this.#refresh();
  }

  #select(row) {
    this.row = Phaser.Math.Wrap(row, 0, VOLUME_CHANNELS.length);
    this.audio.playSfx('select');
    this.#refresh();
  }

  /** El botón ya suena al tocarlo; con teclado suena la selección. */
  #change(channel, delta, row, fromKeyboard = false) {
    this.row = row;
    this.audio.setVolume(channel, this.audio.getSettings()[channel] + delta);
    if (fromKeyboard) this.audio.playSfx('select');
    this.#refresh();
  }

  #toggleMute() {
    this.audio.toggleMute();
    this.#refresh();
  }

  #refresh() {
    const s = this.audio.getSettings();
    VOLUME_CHANNELS.forEach((ch, i) => {
      this.values[ch].setText(`${Math.round(s[ch] * 100)}%`).setAlpha(s.muted ? 0.5 : 1);
      this.cursors[i].setVisible(i === this.row);
    });
    this.muteButton.label.setText(s.muted ? '🔇 Silenciado' : '🔊 Silenciar');
  }

  #close() {
    if (this.closed) return;
    this.closed = true;
    this.audio.playSfx('resume');
    this.resumeKeys.forEach((key) => this.scene.resume(key));
    this.scene.stop();
  }
}

/**
 * Abre los ajustes de sonido sobre `scene`, pausando las escenas indicadas
 * (por defecto, la que lo abre). Devuelve false si ya estaban abiertos.
 */
export function openAudioSettings(scene, pause = [scene.scene.key]) {
  if (scene.scene.isActive(SCENES.AUDIO_SETTINGS)) return false;
  pause.forEach((key) => scene.scene.pause(key));
  scene.scene.launch(SCENES.AUDIO_SETTINGS, { resume: pause });
  scene.scene.bringToTop(SCENES.AUDIO_SETTINGS);
  return true;
}
