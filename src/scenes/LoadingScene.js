import Phaser from 'phaser';
import { SCENES, GAME_WIDTH, GAME_HEIGHT } from '../core/constants.js';
import { setupScreenCamera } from '../ui/screenCamera.js';
import { panel } from '../ui/medievalUi.js';
import { TEXT_STYLES } from '../ui/textStyles.js';
import { levelAssets, allBuiltAssets } from '../data/art/assetGroups.js';
import { getLevelEntry } from '../data/progression/worlds.js';
import AssetStreamer from '../systems/AssetStreamer.js';

/**
 * Pantalla de carga entre escenas: trae el arte y el audio que falten para
 * un nivel (o para la galería) y sigue a la escena pedida.
 *
 *   scene.start(SCENES.LOADING, { levelId, next: { scene, data } })
 *   scene.start(SCENES.LOADING, { all: true, next: { scene } })
 *
 * Si ya está todo (lo habitual tras una precarga), pasa de largo sin parpadeo.
 */
export default class LoadingScene extends Phaser.Scene {
  constructor() {
    super(SCENES.LOADING);
  }

  init({ levelId = null, all = false, next }) {
    this.levelId = levelId;
    this.set = all ? allBuiltAssets() : levelAssets(levelId);
    this.next = next;
  }

  create() {
    setupScreenCamera(this);
    this.cameras.main.setBackgroundColor('#0e1022');
    const streamer = AssetStreamer.of(this.game);
    if (streamer.isReady(this.set)) {
      this.#go();
      return;
    }
    let name = '';
    try { name = this.levelId ? getLevelEntry(this.levelId).name : ''; } catch { /* nivel de prueba */ }
    const w = 240;
    const x = (GAME_WIDTH - w) / 2;
    const y = GAME_HEIGHT / 2;
    panel(this, GAME_WIDTH / 2, y - 4, w + 40, 64);
    this.add.text(GAME_WIDTH / 2, y - 18, name ? `Cargando ${name}…` : 'Cargando…', TEXT_STYLES.body).setOrigin(0.5);
    this.add.rectangle(x, y + 8, w, 10).setOrigin(0, 0.5).setStrokeStyle(1, 0xffd98a);
    const bar = this.add.rectangle(x + 2, y + 8, 0, 6, 0xffd98a).setOrigin(0, 0.5);
    streamer.load(this.set, (p) => { if (bar.active) bar.width = (w - 4) * p; }).then(() => {
      if (this.sys.isActive()) this.#go();
    });
  }

  #go() {
    this.scene.start(this.next.scene, this.next.data);
  }
}
