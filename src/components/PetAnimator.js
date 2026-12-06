import Phaser from 'phaser';
import { placeholderTextureKey } from '../data/characters.js';
import { PET_ART, petAnimKey } from '../data/art/petArt.js';
import { ART_SCALE } from '../data/art/artAssets.js';

/** Duración de las poses breves (ms). */
const POSE_MS = { land: 90, hurt: 380, ability: 450 };

/**
 * Representación visual de una mascota, separada de su lógica.
 *
 * Con arte real (atlas `pet-<id>` cargado):
 *   - El cuerpo físico (Pet) conserva SU textura placeholder invisible: así la
 *     hitbox, las colisiones y el cambio de mascota no dependen del dibujo.
 *   - Un sprite aparte (`view`) dibuja la mascota a escala 1/3 (1:1 en Full HD)
 *     y copia cada frame posición, alfa, escala y orientación del cuerpo, tras
 *     la física (POST_UPDATE): los efectos existentes (parpadeo de daño,
 *     "squash" al cambiar) se siguen viendo sin tocarlos.
 *   - Animaciones `pet-<id>-<estado>` + poses breves (aterrizar, daño,
 *     habilidad, victoria). Nunca se reinician en cada update.
 *
 * Sin arte: usa el placeholder estático con pequeños efectos (fallback).
 */
export default class PetAnimator {
  constructor(body, character) {
    this.body = body;
    this.scene = body.scene;
    this.view = null;
    this.walkClock = 0;
    this.facing = 1;
    this.pose = null;
    this.poseUntil = 0;
    this.lastState = 'idle';
    this.scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.sync, this);
    body.once(Phaser.GameObjects.Events.DESTROY, () => this.destroy());
    this.setCharacter(character);
  }

  /** Textura del cuerpo físico / icono de respaldo (siempre el placeholder). */
  static textureFor(character) {
    return placeholderTextureKey(character.id);
  }

  /** Arte de la mascota si su atlas está cargado; si no, null. */
  static artFor(scene, character) {
    const art = PET_ART[character.id];
    return art && scene.textures.exists(art.key) ? art : null;
  }

  setCharacter(character) {
    this.character = character;
    this.art = PetAnimator.artFor(this.scene, character);
    this.pose = null;
    this.lastState = null;
    this.body.setAngle(0);

    if (!this.art) {
      this.view?.setVisible(false);
      this.body.setVisible(true);
      return;
    }
    if (!this.view) this.view = this.scene.add.sprite(this.body.x, this.body.y, this.art.key, 'idle_0');
    this.view.anims.stop();
    this.view.setTexture(this.art.key, 'idle_0').setOrigin(this.art.origin.x, this.art.origin.y).setVisible(true);
    this.body.setVisible(false);
    this.sync();
  }

  /** Pose breve que tiene prioridad sobre el estado de movimiento. */
  playPose(name, durationMs = POSE_MS[name] ?? 300) {
    if (!this.art) return;
    this.pose = name;
    this.poseUntil = this.scene.time.now + durationMs;
  }

  update(delta, state, facing) {
    this.facing = facing;
    if (!this.art) {
      this.body.setFlipX(facing < 0);
      this.#placeholderEffects(delta, state, facing);
      return;
    }
    const landed = (this.lastState === 'fall') && (state === 'idle' || state === 'walk');
    if (landed && !this.#poseActive()) this.playPose('land');
    this.lastState = state;

    const animState = this.#poseActive() ? this.pose : state;
    const key = petAnimKey(this.character.id, animState);
    if (this.scene.anims.exists(key)) this.view.anims.play(key, true);
  }

  #poseActive() {
    if (this.pose && this.scene.time.now >= this.poseUntil) this.pose = null;
    return this.pose !== null;
  }

  /** Copia el estado del cuerpo al dibujo (después de la física). */
  sync() {
    const { view, body } = this;
    if (!view || !this.art || !body.active) return;
    view.setPosition(body.x, body.y);
    view.setAlpha(body.alpha);
    view.setScale(body.scaleX * ART_SCALE, body.scaleY * ART_SCALE);
    view.setAngle(body.angle);
    view.setFlipX(this.facing < 0);
    view.setDepth(body.depth);
  }

  destroy() {
    this.scene?.events.off(Phaser.Scenes.Events.POST_UPDATE, this.sync, this);
    this.view?.destroy();
    this.view = null;
  }

  #placeholderEffects(delta, state, facing) {
    const s = this.body;
    switch (state) {
      case 'walk':
        this.walkClock += delta;
        s.setAngle(Math.sin(this.walkClock / 55) * 3);
        break;
      case 'jump':
        s.setAngle(-8 * facing);
        break;
      case 'fall':
        s.setAngle(6 * facing);
        break;
      case 'climb':
        // Inclinación leve hacia arriba (rota sobre los pies).
        this.walkClock += delta;
        s.setAngle(-28 * facing + Math.sin(this.walkClock / 90) * 2);
        break;
      default:
        this.walkClock = 0;
        s.setAngle(0);
    }
  }
}
