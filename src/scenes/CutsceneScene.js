import Phaser from 'phaser';
import { SCENES, EVENTS, GAME_WIDTH, GAME_HEIGHT } from '../core/constants.js';
import EventBus from '../core/EventBus.js';
import { getCutscene } from '../data/cutscenes/index.js';
import DialogueRunner from '../systems/DialogueRunner.js';
import ProgressionSystem from '../systems/ProgressionSystem.js';
import { getSave } from '../systems/SaveSystem.js';
import { TEXT_STYLES } from '../ui/textStyles.js';
import { setupScreenCamera } from '../ui/screenCamera.js';
import { panel } from '../ui/medievalUi.js';
import AudioManager from '../systems/AudioManager.js';
import { CUTSCENE_MUSIC, AUDIO_FADE } from '../data/audio/index.js';
import { cutsceneArt } from '../data/art/assetGroups.js';
import AssetStreamer from '../systems/AssetStreamer.js';

/** Alto de las franjas de cine (px lógicos). */
const BAR = 16;
/** Ignora entradas apenas abre (evita saltear con la tecla que la abrió). */
const INPUT_GRACE_MS = 300;
/** Duración del movimiento de cámara sobre la ilustración. */
const CAMERA_MS = 16000;
const DIALOG = { x: GAME_WIDTH / 2, y: GAME_HEIGHT - BAR - 44, w: 560, h: 70 };

/**
 * Escena narrativa reutilizable (Data-Driven: data/cutscenes/*.json).
 *
 *  - Ilustración a pantalla completa (cubre sin deformar) con movimiento de
 *    cámara suave opcional, franjas de cine y fundidos.
 *  - Diálogo en panel de pergamino: nombre del que habla y texto que aparece
 *    de a poco (DialogueRunner). Sin autoavance.
 *  - ENTER / ESPACIO / clic: completa el texto o pasa de página. ESC: omitir.
 *  - Al terminar u omitir se marca como vista (las recompensas no dependen
 *    de verla) y:
 *      · `next`: { scene, data } → arranca esa escena (mapa, etc.), o
 *      · `resume`: true → se cierra y emite CUTSCENE_FINISHED para que la
 *        escena pausada debajo (GameScene + HUD) continúe.
 *
 * Mientras está abierta la escena de juego queda en pausa: no recibe input.
 */
export default class CutsceneScene extends Phaser.Scene {
  constructor() {
    super(SCENES.CUTSCENE);
  }

  init({ id, next = null, resume = false }) {
    this.cutscene = getCutscene(id);
    this.next = next;
    this.resumeMode = resume;
    this.closing = false;
  }

  /**
   * La ilustración se carga al abrir la escena y se libera al cerrarla: son
   * las texturas más grandes del juego y cada una se ve una sola vez.
   */
  preload() {
    const art = cutsceneArt(this.cutscene.id);
    if (art && !this.textures.exists(art.key)) this.load.image(art.key, art.path);
    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      if (art && this.textures.exists(art.key)) this.textures.get(art.key).setFilter(Phaser.Textures.FilterMode.LINEAR);
    });
  }

  create() {
    const artKey = this.cutscene.imageKey;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      // Después de que la escena soltó sus imágenes.
      setTimeout(() => AssetStreamer.of(this.game).release([artKey].filter(Boolean)), 0);
    });
    setupScreenCamera(this);
    this.scene.bringToTop();
    this.cameras.main.setBackgroundColor('#0b0812').fadeIn(450, 0, 0, 0);
    this.openedAt = this.time.now;
    this.dialogue = new DialogueRunner(this.cutscene.pages);
    this.audio = AudioManager.of(this.game);
    this.audio.stopAmbience();
    this.audio.playMusic(CUTSCENE_MUSIC[this.cutscene.id] ?? CUTSCENE_MUSIC.default, { fadeMs: AUDIO_FADE.cutscene });

    this.#createIllustration();
    this.#createBars();
    this.#createDialog();
    this.#bindInput();
    this.#showTitle();
    this.#renderPage();
  }

  update(time, delta) {
    if (this.closing) return;
    this.dialogue.update(delta);
    this.text.setText(this.dialogue.visibleText);
    this.more.setVisible(!this.dialogue.typing);
  }

  // ─── Construcción ────────────────────────────────────────────────────

  #createIllustration() {
    const key = this.cutscene.imageKey;
    if (!key || !this.textures.exists(key)) {
      this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x2a2550).setOrigin(0);
      return;
    }
    const image = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, key);
    const cover = Math.max(GAME_WIDTH / image.width, GAME_HEIGHT / image.height);
    const cam = this.cutscene.camera;
    const place = ({ zoom = 1, x = 0.5, y = 0.5 } = {}) => {
      const scale = cover * zoom;
      const w = image.width * scale;
      const h = image.height * scale;
      // El foco (x, y en 0..1 de la imagen) va al centro, sin mostrar bordes.
      const cx = Phaser.Math.Clamp(GAME_WIDTH / 2 + (0.5 - x) * w, GAME_WIDTH - w / 2, w / 2);
      const cy = Phaser.Math.Clamp(GAME_HEIGHT / 2 + (0.5 - y) * h, GAME_HEIGHT - h / 2, h / 2);
      return { scale, x: cx, y: cy };
    };
    const from = place(cam?.from);
    image.setScale(from.scale).setPosition(from.x, from.y);
    if (cam?.to) {
      const to = place(cam.to);
      this.tweens.add({ targets: image, scale: to.scale, x: to.x, y: to.y, duration: CAMERA_MS, ease: 'Sine.easeInOut' });
    }
  }

  #createBars() {
    [0, GAME_HEIGHT - BAR].forEach((y) => {
      const bar = this.add.rectangle(0, y, GAME_WIDTH, BAR, 0x000000).setOrigin(0).setAlpha(0);
      this.tweens.add({ targets: bar, alpha: 1, duration: 500 });
    });
  }

  #createDialog() {
    const { x, y, w, h } = DIALOG;
    this.box = this.add.container(0, 0).setAlpha(0);
    const bg = panel(this, x, y, w, h, 'parchment');
    const plate = panel(this, x - w / 2 + 70, y - h / 2 - 2, 128, 20, 'wood');
    this.speaker = this.add.text(plate.x, plate.y, '', { ...TEXT_STYLES.hud, fontSize: '11px' }).setOrigin(0.5);
    this.text = this.add.text(x - w / 2 + 18, y - h / 2 + 14, '', {
      ...TEXT_STYLES.parchment, fontSize: '12px', lineSpacing: 4, wordWrap: { width: w - 36 },
    });
    this.more = this.add.text(x + w / 2 - 14, y + h / 2 - 8, '▸', { ...TEXT_STYLES.parchmentTitle, fontSize: '12px' }).setOrigin(1, 1);
    this.tweens.add({ targets: this.more, x: this.more.x + 2, duration: 400, yoyo: true, repeat: -1 });
    const hint = this.add.text(GAME_WIDTH - 8, GAME_HEIGHT - BAR / 2, 'ENTER / clic: seguir · ESC: omitir', TEXT_STYLES.tiny)
      .setOrigin(1, 0.5).setAlpha(0.85);
    this.box.add([bg, plate, this.speaker, this.text, this.more, hint]);
    this.tweens.add({ targets: this.box, alpha: 1, duration: 350, delay: 250 });
  }

  #showTitle() {
    if (!this.cutscene.title) return;
    const title = this.add.text(GAME_WIDTH / 2, BAR + 16, this.cutscene.title, TEXT_STYLES.subtitle).setOrigin(0.5).setAlpha(0);
    this.tweens.chain({
      targets: title,
      tweens: [{ alpha: 1, duration: 500 }, { alpha: 1, duration: 1800 }, { alpha: 0, duration: 600 }],
    });
  }

  #bindInput() {
    const kb = this.input.keyboard;
    kb.on('keydown-ENTER', () => this.#advance());
    kb.on('keydown-SPACE', () => this.#advance());
    kb.on('keydown-ESC', () => this.#finish());
    this.input.on('pointerdown', () => this.#advance());
  }

  // ─── Avance ──────────────────────────────────────────────────────────

  #renderPage() {
    const page = this.dialogue.page;
    this.speaker.setText(page.speaker);
    this.text.setText('');
  }

  #advance() {
    if (this.closing || this.time.now - this.openedAt < INPUT_GRACE_MS) return;
    const step = this.dialogue.advance();
    if (step === 'next') {
      this.audio.playSfx('dialogue');
      this.#renderPage();
    }
    else if (step === 'end') this.#finish();
  }

  /** Fin u omisión: se marca vista y se sigue con lo que corresponda. */
  #finish() {
    if (this.closing) return;
    if (this.time.now - this.openedAt < INPUT_GRACE_MS) return;
    this.closing = true;
    this.dialogue.skip();
    new ProgressionSystem(getSave()).markCutsceneSeen(this.cutscene.id);
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      if (this.resumeMode) {
        EventBus.emit(EVENTS.CUTSCENE_FINISHED, { id: this.cutscene.id });
        this.scene.stop();
      } else {
        this.scene.start(this.next?.scene ?? SCENES.WORLD_MAP, this.next?.data ?? {});
      }
    });
  }
}
