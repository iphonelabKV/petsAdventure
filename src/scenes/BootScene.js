import Phaser from 'phaser';
import { SCENES } from '../core/constants.js';
import { DEFAULT_CHARACTER_ID } from '../data/characters.js';

/**
 * Primera escena: configuración global mínima y estado inicial del registry.
 * (A futuro: cargar assets diminutos de la barra de carga y el SaveSystem.)
 */
export default class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  create() {
    this.registry.set('activeCharacterId', DEFAULT_CHARACTER_ID);
    this.scene.start(SCENES.PRELOAD);
  }
}
