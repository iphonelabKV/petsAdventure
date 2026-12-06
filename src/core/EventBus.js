import Phaser from 'phaser';

/**
 * Bus de eventos global. Permite que escenas (ej. GameScene y HUDScene)
 * se comuniquen sin referenciarse directamente.
 * Recordar quitar listeners en el evento 'shutdown' de cada escena.
 */
const EventBus = new Phaser.Events.EventEmitter();
export default EventBus;
