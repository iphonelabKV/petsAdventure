import { burst } from '../factories/EffectFactory.js';
import { HIDDEN_ALPHA, setReceptorLook, setGateOpen } from './LevelBuilder.js';
import { audioCue } from '../core/audioCue.js';

/**
 * Acciones sobre objetos del nivel que las habilidades disparan.
 * Separado de las habilidades: una palanca, un enemigo o un jefe futuro
 * pueden reutilizar estas mismas funciones.
 */

/** `burst` vive en factories/EffectFactory.js (con Object Pool); se re-exporta por compatibilidad. */
export { burst };

/** Rompe una pared agrietada. */
export function breakBlock(scene, block) {
  if (!block.active) return;
  const { centerX, centerY } = block.getBounds();
  burst(scene, centerX, centerY, 0x9a8f86, 16);
  scene.cameras.main.shake(120, 0.006);
  audioCue('breakWall');
  block.destroy();
}

/** Muestra u oculta una plataforma revelable (Zulu). */
export function setHiddenPlatformRevealed(platform, revealed) {
  platform.body.enable = revealed;
  platform.setAlpha(revealed ? 1 : HIDDEN_ALPHA);
}

/** Abre una reja para siempre: deja de colisionar y se desvanece hacia arriba. */
export function openGate(scene, gate) {
  if (!gate.active || gate.getData('open')) return;
  gate.setData('open', true);
  gate.body.enable = false;
  scene.tweens.add({
    targets: gate, alpha: 0, y: gate.y - 24, duration: 450, ease: 'Quad.easeIn',
    onComplete: () => gate.destroy(),
  });
}

/** Enciende un receptor y abre sus rejas. Devuelve true si estaba apagado. */
export function activateReceptor(scene, receptor, gates) {
  if (receptor.getData('active')) return false;
  receptor.setData('active', true);
  setReceptorLook(receptor, true);
  burst(scene, receptor.x, receptor.y - 8, 0xffc94a, 12);
  receptor.getData('targets').forEach((id) => {
    const gate = gates.get(id);
    if (gate) openGate(scene, gate);
  });
  scene.events.emit('mechanism-activated', { id: receptor.getData('receptorId'), kind: 'receptor' });
  return true;
}

export { setGateOpen };
