import Phaser from 'phaser';
import { SCENES } from '../core/constants.js';

/**
 * Escena invisible y siempre activa: aloja el cargador de AssetStreamer
 * (carga diferida y precargas en segundo plano). No dibuja ni recibe input.
 */
export default class AssetLoaderScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENES.ASSET_LOADER, active: false });
  }

  create() {
    this.input.enabled = false;
    this.cameras.main.setVisible(false);
  }
}
