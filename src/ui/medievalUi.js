import { ATLASES, ART_SCALE, hasArt } from '../data/art/artAssets.js';
import { PET_ART } from '../data/art/petArt.js';
import PetAnimator from '../components/PetAnimator.js';
import { fitImage } from './fitImage.js';
import { audioCue } from '../core/audioCue.js';

/**
 * Piezas de la interfaz medieval (atlas `art-ui`). Cada helper tiene un
 * respaldo simple (rectángulo / placeholder) si el atlas no cargó, así las
 * escenas no dependen de que el arte exista.
 *
 * Tamaños en px LÓGICOS (640×360). El arte está en px de pantalla (×3).
 */

const UI = ATLASES.UI.key;

export function hasUi(scene, frame) {
  return hasArt(scene, UI, frame);
}

/**
 * Imagen del atlas de UI con ancho lógico `width` (alto proporcional, sin
 * deformar). Sin arte: rectángulo de madera del mismo tamaño aproximado.
 */
export function uiImage(scene, x, y, frame, { width, height, origin = [0.5, 0.5] } = {}) {
  if (!hasUi(scene, frame)) {
    return scene.add.rectangle(x, y, width ?? 40, height ?? width ?? 20, 0x3a2414, 0.85)
      .setStrokeStyle(1, 0xffd98a, 0.8).setOrigin(...origin);
  }
  const img = scene.add.image(x, y, UI, frame).setOrigin(...origin);
  const f = img.frame;
  let scale = ART_SCALE;
  if (width) scale = width / f.width;
  else if (height) scale = height / f.height;
  return img.setScale(scale);
}

/** Retrato de una mascota (cabeza recortada de su hoja) que entra en size×size. */
export function petPortrait(scene, x, y, character, size) {
  const art = PET_ART[character.id];
  const { atlas, frame } = art.portrait;
  if (hasArt(scene, atlas, frame)) {
    const img = scene.add.image(x, y, atlas, frame);
    return img.setScale(size / Math.max(img.frame.width, img.frame.height));
  }
  return fitImage(scene.add.image(x, y, PetAnimator.textureFor(character)), size, size);
}

/** Cambia la textura de un retrato existente a otra mascota. */
export function setPortrait(image, character, size) {
  const { atlas, frame } = PET_ART[character.id].portrait;
  if (hasArt(image.scene, atlas, frame)) {
    image.setTexture(atlas, frame);
    image.setScale(size / Math.max(image.frame.width, image.frame.height));
  } else {
    image.setTexture(PetAnimator.textureFor(character));
    fitImage(image, size, size);
  }
  return image;
}

/** Mascota en pose grande (menú/selección), anclada en las patas. */
export function petLarge(scene, x, y, character, height, pose = 'idle_0') {
  const art = PET_ART[character.id];
  const frame = art.hiFrame(pose);
  if (hasArt(scene, 'art-pets-hi', frame)) {
    const img = scene.add.image(x, y, 'art-pets-hi', frame).setOrigin(0.5, 0.985); // ≈ línea de patas del cuadro
    // Escala común a todas las poses de la mascota: se toma del cuadro idle_0.
    const ref = scene.textures.getFrame('art-pets-hi', art.hiFrame('idle_0'));
    img.setScale(height / ref.height);
    return img;
  }
  return fitImage(scene.add.image(x, y, PetAnimator.textureFor(character)).setOrigin(0.5, 1), height * 1.4, height);
}

/** Corazón lleno/vacío de la hoja (o el placeholder pixel art). */
export function heartFrame(scene, full) {
  if (hasUi(scene, 'heart_full')) return { key: UI, frame: full ? 'heart_full' : 'heart_empty' };
  return { key: full ? 'ui-heart-full' : 'ui-heart-empty', frame: undefined };
}

/**
 * Botón medieval con estados normal / hover / pulsado / deshabilitado.
 * `kind`: play | ok | cancel | back. Texto opcional dinámico al costado.
 */
export function uiButton(scene, x, y, kind, { width = 48, onClick } = {}) {
  const frames = { normal: `btn_${kind}`, hover: `btn_${kind}_hover`, down: `btn_${kind}_down` };
  const btn = uiImage(scene, x, y, frames.normal, { width });
  btn.setInteractive({ useHandCursor: true });
  const set = (state) => {
    if (!hasUi(scene, frames[state])) return;
    btn.setTexture(UI, frames[state]);
    btn.setScale(width / btn.frame.width);
  };
  btn.on('pointerover', () => set('hover'));
  btn.on('pointerout', () => set('normal'));
  btn.on('pointerdown', () => set('down'));
  btn.on('pointerup', () => { set('hover'); audioCue('click'); onClick?.(); });
  btn.setEnabled = (enabled) => {
    btn.setAlpha(enabled ? 1 : 0.45);
    if (enabled) btn.setInteractive(); else btn.disableInteractive();
    return btn;
  };
  return btn;
}

// ─── Paneles y botones escalables (nine-slice) ──────────────────────────

/** Bordes (px de pantalla) de cada panel nine-slice (scripts/art/ui.mjs → NINE_SLICES). */
export const NINE_SLICES = Object.freeze({ nine_wood: 30, nine_parchment: 24, nine_inset: 14, nine_glow: 20 });
/** Ancho de las puntas de los botones de 3 partes (scripts/art/ui.mjs → BUTTON_CAP). */
const BUTTON_CAP = 40;

/**
 * Panel nine-slice de w×h px lógicos: las esquinas y bordes no se deforman.
 * kind: 'wood' | 'parchment' | 'inset' | 'glow'. Respaldo: rectángulo.
 * El objeto se construye en px de pantalla (1:1, nítido) y se escala ×1/3.
 */
export function panel(scene, x, y, w, h, kind = 'wood', { origin = [0.5, 0.5] } = {}) {
  const frame = `nine_${kind}`;
  const edge = NINE_SLICES[frame];
  if (hasUi(scene, frame) && scene.add.nineslice && scene.renderer.type === 2 /* WEBGL */) {
    const ns = scene.add.nineslice(x, y, UI, frame, w / ART_SCALE, h / ART_SCALE, edge, edge, edge, edge);
    return ns.setOrigin(...origin).setScale(ART_SCALE);
  }
  const fill = { wood: 0x3a2414, parchment: 0xf3e2bf, inset: 0x2b1a10, glow: 0xffd98a }[kind] ?? 0x3a2414;
  const alpha = kind === 'glow' ? 0.35 : 0.92;
  return scene.add.rectangle(x, y, w, h, fill, alpha).setStrokeStyle(1, 0xffd98a, 0.9).setOrigin(...origin);
}

/**
 * Botón medieval con texto dinámico (3 partes: las puntas no se estiran).
 * Estados normal / hover / pulsado / foco (teclado) y deshabilitado.
 * kind: play | ok | cancel | back. Devuelve un Container con `setFocused(bool)`.
 */
export function textButton(scene, x, y, label, { kind = 'play', width = 96, height = 24, onClick: action, style } = {}) {
  // Sonido de interfaz (data/audio): 'back' para volver/cerrar, 'click' para el resto.
  const onClick = action && (() => { audioCue(kind === 'back' ? 'back' : 'click'); action(); });
  const c = scene.add.container(x, y);
  const frames = { normal: `btn9_${kind}`, hover: `btn9_${kind}_hover`, down: `btn9_${kind}_down` };
  let bg;
  const useArt = hasUi(scene, frames.normal) && scene.add.nineslice && scene.renderer.type === 2;
  if (useArt) {
    const f = scene.textures.getFrame(UI, frames.normal);
    bg = scene.add.nineslice(0, 0, UI, frames.normal, width / ART_SCALE, f.height, BUTTON_CAP, BUTTON_CAP, 0, 0);
    bg.setScale(ART_SCALE, height / f.height);
  } else {
    bg = scene.add.rectangle(0, 0, width, height, 0x6a3a1c).setStrokeStyle(1, 0xffd98a);
  }
  const focus = scene.add.rectangle(0, 0, width + 6, height + 4).setStrokeStyle(1.5, 0xfff1b8, 1).setVisible(false);
  const text = scene.add.text(0, -1, label, style ?? { ...TEXT_STYLES_BUTTON }).setOrigin(0.5);
  c.add([focus, bg, text]);
  c.setSize(width, height);
  c.setInteractive({ useHandCursor: true });
  const set = (state) => {
    if (!useArt || !hasUi(scene, frames[state])) return;
    bg.setFrame(frames[state]);
  };
  c.on('pointerover', () => set('hover'));
  c.on('pointerout', () => set('normal'));
  c.on('pointerdown', () => { set('down'); text.y = 0; });
  c.on('pointerup', () => { set('hover'); text.y = -1; if (c.enabled !== false) onClick?.(); });
  c.setFocused = (on) => {
    focus.setVisible(on);
    set(on ? 'hover' : 'normal');
    if (on) scene.tweens.add({ targets: focus, alpha: { from: 1, to: 0.45 }, duration: 500, yoyo: true, repeat: -1 });
    else { scene.tweens.killTweensOf(focus); focus.setAlpha(1); }
    return c;
  };
  c.setEnabled = (enabled) => {
    c.enabled = enabled;
    c.setAlpha(enabled ? 1 : 0.45);
    return c;
  };
  c.press = () => onClick?.();
  c.label = text;
  return c;
}

const TEXT_STYLES_BUTTON = {
  fontFamily: 'Georgia, "Palatino Linotype", serif', fontSize: '12px', fontStyle: 'bold',
  color: '#fff1c8', stroke: '#3b2414', strokeThickness: 3, resolution: 3,
};
