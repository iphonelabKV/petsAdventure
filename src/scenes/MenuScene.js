import Phaser from 'phaser';
import { SCENES, GAME_WIDTH, GAME_HEIGHT } from '../core/constants.js';
import { CHARACTERS } from '../data/characters.js';
import { IMAGES, ART_SCALE, hasArt } from '../data/art/artAssets.js';
import { TEXT_STYLES } from '../ui/textStyles.js';
import { setupScreenCamera } from '../ui/screenCamera.js';
import { uiImage, petLarge, uiButton, textButton } from '../ui/medievalUi.js';
import AudioManager from '../systems/AudioManager.js';
import { openAudioSettings } from './AudioSettingsScene.js';
import AssetStreamer from '../systems/AssetStreamer.js';
import ProgressionSystem from '../systems/ProgressionSystem.js';
import { getSave } from '../systems/SaveSystem.js';
import { levelAssets } from '../data/art/assetGroups.js';

/**
 * Menú principal: paisaje de Villa Patitas, título y las siete mascotas.
 * ENTER / ESPACIO / clic → selección de mascota. G → galería de arte (pruebas).
 */
export default class MenuScene extends Phaser.Scene {
  constructor() {
    super(SCENES.MENU);
  }

  create() {
    setupScreenCamera(this);
    const cx = GAME_WIDTH / 2;
    this.cameras.main.setBackgroundColor('#2a2550');
    this.cameras.main.fadeIn(250, 0, 0, 0);
    // Precarga en segundo plano del nivel sugerido (el de "Continuar").
    this.time.delayedCall(400, () => AssetStreamer.of(this.game).prefetch(levelAssets(new ProgressionSystem(getSave()).suggestedLevel())));
    this.#drawBackground();

    this.add.text(cx, 58, 'Salchilandia', TEXT_STYLES.title).setOrigin(0.5).setScale(1.5);
    uiImage(this, cx, 88, 'divider_paw', { width: 200 });
    this.add.text(cx, 104, 'Las mascotas de Pataria', TEXT_STYLES.subtitle).setOrigin(0.5);

    this.#drawRoster(cx, 262);
    AudioManager.of(this.game).enterScene(SCENES.MENU);

    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      this.scene.start(SCENES.CHARACTER_SELECT);
    };
    uiButton(this, cx, 308, 'play', { width: 52, onClick: start });
    const prompt = this.add.text(cx, 330, 'ENTER o ESPACIO para jugar', TEXT_STYLES.body).setOrigin(0.5);
    this.tweens.add({ targets: prompt, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 });

    this.add.text(GAME_WIDTH - 6, GAME_HEIGHT - 4, 'G: galería de arte · Actualización gráfica 01 — Villa Patitas', TEXT_STYLES.tiny)
      .setOrigin(1, 1).setAlpha(0.85);

    this.input.keyboard.once('keydown-ENTER', start);
    this.input.keyboard.once('keydown-SPACE', start);
    // Sonido (O): fuera del "clic en cualquier parte" para no empezar el juego al tocarlo.
    const sound = textButton(this, GAME_WIDTH - 40, 18, '♪ Sonido', { kind: 'ok', width: 68, height: 20, onClick: () => openAudioSettings(this) });
    this.input.on('pointerdown', (pointer, over) => { if (!over.includes(sound)) start(); }); // clic en cualquier parte
    this.input.keyboard.once('keydown-G', () => this.scene.start(SCENES.LOADING, { all: true, next: { scene: SCENES.GALLERY } }));
    this.input.keyboard.on('keydown-O', () => openAudioSettings(this));
  }

  #drawBackground() {
    if (!hasArt(this, IMAGES.BG_MENU.key)) return;
    this.add.image(0, 0, IMAGES.BG_MENU.key).setOrigin(0).setScale(ART_SCALE);
    // Velo para que título y nombres se lean sobre el paisaje.
    const veil = this.add.graphics();
    veil.fillGradientStyle(0x1b1030, 0x1b1030, 0x1b1030, 0x1b1030, 0.55, 0.55, 0.1, 0.1);
    veil.fillRect(0, 0, GAME_WIDTH, 130);
    veil.fillGradientStyle(0x1b1030, 0x1b1030, 0x1b1030, 0x1b1030, 0.05, 0.05, 0.6, 0.6);
    veil.fillRect(0, 190, GAME_WIDTH, GAME_HEIGHT - 190);
  }

  #drawRoster(cx, baselineY) {
    const characters = Object.values(CHARACTERS);
    const spacing = 84;
    const startX = cx - ((characters.length - 1) * spacing) / 2;

    characters.forEach((character, i) => {
      const x = startX + i * spacing;
      this.add.ellipse(x, baselineY, 52, 7, 0x000000, 0.3);
      const pet = petLarge(this, x, baselineY, character, 42);
      this.tweens.add({
        targets: pet, y: baselineY - 3, duration: 420, yoyo: true, repeat: -1,
        delay: i * 90, ease: 'Sine.easeInOut',
      });
      this.add
        .text(x, baselineY + 6, character.name, { ...TEXT_STYLES.small, align: 'center', wordWrap: { width: 80 } })
        .setOrigin(0.5, 0);
    });
  }
}
