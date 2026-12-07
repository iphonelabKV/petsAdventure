import Phaser from 'phaser';
import { SCENES, GAME_WIDTH, GAME_HEIGHT } from '../core/constants.js';
import { ATLASES, ART_SCALE, hasArt } from '../data/art/artAssets.js';
import { TEXT_STYLES } from '../ui/textStyles.js';
import { setupScreenCamera } from '../ui/screenCamera.js';
import { uiImage } from '../ui/medievalUi.js';
import AudioManager from '../systems/AudioManager.js';

const ENEMIES = [
  { id: 'crow', name: 'Cuervo' },
  { id: 'slime', name: 'Slime floral' },
  { id: 'mole', name: 'Topo' },
  { id: 'bee', name: 'Abeja' },
];
const GROUPS = [['idle', 'reposo', 5], ['move', 'movimiento', 8], ['attack', 'ataque', 7]];
const BOSS_ROWS = [['idle', 'reposo'], ['walk', 'paso'], ['windup', 'preparación'], ['attack', 'ataque'], ['hurt', 'daño'], ['defeat', 'derrota']];

/**
 * Galería de arte AISLADA (Menú → G). Muestra recursos del paquete que aún
 * no tienen jugabilidad: enemigos, jefe, objetos y decoración. No forma parte
 * de ningún nivel ni cambia reglas: sirve para validar recortes y animaciones.
 * ← → cambia de página · ESC vuelve al menú.
 */
export default class ArtGalleryScene extends Phaser.Scene {
  constructor() {
    super(SCENES.GALLERY);
  }

  create() {
    setupScreenCamera(this);
    this.cameras.main.setBackgroundColor('#3a3350');
    AudioManager.of(this.game).enterScene(SCENES.GALLERY);
    this.page = 0;
    this.pages = [() => this.#pageEnemies(), () => this.#pageBoss(), () => this.#pageItems(), () => this.#pageProps()];
    this.layer = this.add.container(0, 0);
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 6, '← → página · ESC menú · Recursos sin jugabilidad todavía (galería de prueba)', TEXT_STYLES.tiny)
      .setOrigin(0.5, 1);
    this.input.keyboard.on('keydown-RIGHT', () => this.#show(this.page + 1));
    this.input.keyboard.on('keydown-LEFT', () => this.#show(this.page - 1));
    this.input.keyboard.on('keydown-ESC', () => this.scene.start(SCENES.MENU));
    this.#show(0);
  }

  #show(page) {
    this.page = (page + this.pages.length) % this.pages.length;
    this.layer.removeAll(true);
    this.pages[this.page]();
  }

  #title(text) {
    this.layer.add(this.add.text(GAME_WIDTH / 2, 16, `${text}  (${this.page + 1}/${this.pages.length})`, TEXT_STYLES.subtitle).setOrigin(0.5));
    this.layer.add(uiImage(this, GAME_WIDTH / 2, 36, 'divider_flower', { width: 130 }));
  }

  #anim(key, atlas, frames, frameRate) {
    if (!this.anims.exists(key)) {
      this.anims.create({ key, frames: frames.map((frame) => ({ key: atlas, frame })), frameRate, repeat: -1 });
    }
    return key;
  }

  #missing() {
    this.layer.add(this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'Arte no cargado (ejecutá npm run art)', TEXT_STYLES.body).setOrigin(0.5));
  }

  #pageEnemies() {
    this.#title('Enemigos de Villa Patitas');
    const atlas = ATLASES.ENEMIES.key;
    if (!hasArt(this, atlas)) { this.#missing(); return; }
    ENEMIES.forEach(({ id, name }, row) => {
      const y = 96 + row * 68;
      this.layer.add(this.add.text(24, y - 14, name, TEXT_STYLES.body).setOrigin(0, 0.5));
      GROUPS.forEach(([group, label, fps], g) => {
        const x = 200 + g * 150;
        const frames = [0, 1, 2, 3].map((i) => `${id}_${group}_${i}`);
        const sprite = this.add.sprite(x, y + 14, atlas, frames[0]).setOrigin(0.5, 1).setScale(ART_SCALE * 2.6);
        sprite.play(this.#anim(`gallery-${id}-${group}`, atlas, frames, fps));
        this.layer.add([sprite, this.add.text(x, y + 18, label, TEXT_STYLES.tiny).setOrigin(0.5, 0)]);
      });
    });
  }

  #pageBoss() {
    this.#title('Jefe: Espantapájaros Encantado');
    const atlas = ATLASES.BOSS.key;
    if (!hasArt(this, atlas)) { this.#missing(); return; }
    BOSS_ROWS.forEach(([row, label], i) => {
      const x = 120 + (i % 3) * 200;
      const y = 180 + Math.floor(i / 3) * 150;
      const frames = [0, 1, 2, 3, 4, 5].map((c) => `scarecrow_${row}_${c}`);
      const sprite = this.add.sprite(x, y, atlas, frames[0]).setOrigin(0.5, 0.95).setScale(ART_SCALE * 2.2);
      sprite.play(this.#anim(`gallery-boss-${row}`, atlas, frames, row === 'defeat' ? 5 : 8));
      this.layer.add([sprite, this.add.text(x, y + 4, label, TEXT_STYLES.small).setOrigin(0.5, 0)]);
    });
  }

  #pageItems() {
    this.#title('Objetos y coleccionables');
    const atlas = ATLASES.ITEMS.key;
    if (!hasArt(this, atlas)) { this.#missing(); return; }
    const names = Object.keys(this.textures.get(atlas).frames).filter((n) => n !== '__BASE').sort();
    names.forEach((name, i) => {
      const x = 60 + (i % 7) * 86;
      const y = 120 + Math.floor(i / 7) * 110;
      const img = this.add.image(x, y, atlas, name).setOrigin(0.5, 1);
      img.setScale(Math.min(ART_SCALE, 70 / img.frame.height));
      this.layer.add([img, this.add.text(x, y + 4, name, TEXT_STYLES.tiny).setOrigin(0.5, 0)]);
    });
  }

  #pageProps() {
    this.#title('Decoración medieval');
    const atlas = ATLASES.PROPS.key;
    if (!hasArt(this, atlas)) { this.#missing(); return; }
    const names = Object.keys(this.textures.get(atlas).frames).filter((n) => n !== '__BASE').sort();
    const cols = 14;
    names.forEach((name, i) => {
      const x = 26 + (i % cols) * 45;
      const y = 74 + Math.floor(i / cols) * 46;
      const img = this.add.image(x, y, atlas, name).setOrigin(0.5, 1);
      img.setScale(Math.min(ART_SCALE, 34 / img.frame.height, 40 / img.frame.width));
      this.layer.add(img);
    });
  }
}
