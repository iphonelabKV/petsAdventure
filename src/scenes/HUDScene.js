import Phaser from 'phaser';
import { SCENES, EVENTS, GAME_WIDTH, GAME_HEIGHT } from '../core/constants.js';
import { getCharacter } from '../data/characters.js';
import { TEXT_STYLES } from '../ui/textStyles.js';
import { setupScreenCamera } from '../ui/screenCamera.js';
import { uiImage, petPortrait, setPortrait, heartFrame, panel } from '../ui/medievalUi.js';
import { getSave } from '../systems/SaveSystem.js';
import EventBus from '../core/EventBus.js';
import { ATLASES } from '../data/art/artAssets.js';

/** Medidas en px lógicos (640×360). */
const PANEL = { x: 30, y: 5, width: 190 };
const PORTRAIT = { x: 27, y: 31, frame: 46, size: 30 };
const TEXT_X = 70;
const HEART = { y: 28, size: 12, gap: 13 };
const ABILITY = { y: 43, barX: 156, barWidth: 52, barHeight: 4 };
const WEAPON = { x: 10, y: 62, width: 112, height: 16, icon: 12 };
const ROSTER = { x: 238, y: 24, slot: 25, icon: 18 };
const TRACKER = { right: GAME_WIDTH - 8, y: 36, width: 168, line: 11 };
const BOSS_BAR = { y: GAME_HEIGHT - 26, width: 220, height: 7 };

/**
 * HUD medieval en escena paralela a GameScene (no se mueve con la cámara).
 * Muestra: mascota activa (retrato real + nombre), corazones compartidos,
 * habilidad (nombre, cooldown, usos), barra del equipo con teclas 1..n y
 * mensajes breves. Sólo presenta estado: no decide reglas de juego.
 * Todo texto y número es dinámico (nada horneado en las imágenes).
 */
export default class HUDScene extends Phaser.Scene {
  constructor() {
    super(SCENES.HUD);
  }

  create() {
    setupScreenCamera(this);
    this.gameScene = this.scene.get(SCENES.GAME);
    const state = this.gameScene.getHudState();

    uiImage(this, PANEL.x, PANEL.y, 'panel_board', { width: PANEL.width, origin: [0, 0] });
    uiImage(this, PORTRAIT.x, PORTRAIT.y, 'frame_portrait', { width: PORTRAIT.frame });
    this.portrait = petPortrait(this, PORTRAIT.x, PORTRAIT.y + 1, state.character, PORTRAIT.size);
    this.nameText = this.add.text(TEXT_X, 13, '', TEXT_STYLES.hud).setOrigin(0, 0.5);
    this.hearts = [];
    this.#createAbilityPanel();
    this.#createWeaponPanel();

    this.levelText = this.add.text(GAME_WIDTH - 8, 7, state.levelName, {
      ...TEXT_STYLES.small, align: 'right', wordWrap: { width: 190 },
    }).setOrigin(1, 0);
    uiImage(this, GAME_WIDTH - 8, this.levelText.y + this.levelText.height + 1, 'divider_flower', { width: 110, origin: [1, 0] });

    this.#createRosterBar(state.rosterIds);
    this.toast = this.add.text(GAME_WIDTH / 2, 92, '', { ...TEXT_STYLES.body, align: 'center' }).setOrigin(0.5).setAlpha(0);

    this.#showCharacter(state.character, state.activeId);
    this.#renderHearts(state.health);
    this.#createTracker(state.session);
    this.#createBossBar(state.session?.boss);
    this.#showControlsHint();
    this.#subscribe();
  }

  #subscribe() {
    const handlers = {
      [EVENTS.PET_HEALTH_CHANGED]: (health) => this.#renderHearts(health),
      [EVENTS.PET_CHANGED]: ({ character, activeId }) => this.#showCharacter(character, activeId),
      [EVENTS.SWITCH_DENIED]: ({ reason, character }) => {
        if (reason === 'blocked') this.#showToast(`¡${character.name} no entra acá!`);
      },
      [EVENTS.LEVEL_COMPLETED]: () => this.#showBanner('¡Zona completada!'),
      [EVENTS.MISSIONS_CHANGED]: (view) => this.#renderTracker(view),
      [EVENTS.MISSION_COMPLETED]: ({ text, kind }) => this.#showToast(kind === 'main' ? `✔ ${text}` : `★ ${text}`),
      [EVENTS.MISSION_FAILED]: ({ text }) => this.#showToast(`✘ ${text}: fallida en este intento`),
      [EVENTS.DOOR_BLOCKED]: ({ missing }) => this.#showToast(`La puerta sigue cerrada. Falta: ${missing.join(' · ')}`, 2200),
      [EVENTS.DOOR_OPENED]: () => this.#showBanner('¡La puerta se abrió!', 1800),
      [EVENTS.CHECKPOINT_REACHED]: () => this.#showToast('Checkpoint · partida guardada'),
      [EVENTS.BOSS_STARTED]: (boss) => this.#showBoss(boss),
      [EVENTS.BOSS_CHANGED]: (boss) => this.#showBoss(boss),
      [EVENTS.BOSS_DEFEATED]: ({ name, text }) => { this.#hideBoss(); this.#showBanner(text ?? `¡${name} vencido!`, 1800); },
      [EVENTS.ABILITY_FEEDBACK]: ({ message }) => this.#showToast(message),
      [EVENTS.ABILITY_USED]: () => this.#flashAbility(),
      [EVENTS.WEAPON_USED]: () => this.tweens.add({ targets: this.weaponIcon, scale: this.weaponIcon.scale * 1.25, duration: 70, yoyo: true }),
    };
    Object.entries(handlers).forEach(([event, fn]) => EventBus.on(event, fn));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      Object.entries(handlers).forEach(([event, fn]) => EventBus.off(event, fn));
    });
  }

  update() {
    this.#renderAbility(this.gameScene.getAbilityStatus());
    this.#renderWeapon(this.gameScene.getWeaponStatus?.());
  }

  // ─── Arma ────────────────────────────────────────────────────────────

  #createWeaponPanel() {
    const { x, y, width, height } = WEAPON;
    this.weaponId = null; // la escena se reutiliza entre intentos: forzar el primer render
    panel(this, x + width / 2, y, width, height, 'wood');
    this.weaponIcon = this.add.image(x + 10, y, ATLASES.L3_OBJECTS.key).setVisible(false);
    this.weaponText = this.add.text(x + 20, y - 1, '', { ...TEXT_STYLES.small, fontSize: '9px' }).setOrigin(0, 0.5);
    this.weaponBar = this.add.rectangle(x + 20, y + 5, width - 28, 2, 0xffd98a).setOrigin(0, 0.5);
  }

  #renderWeapon(status) {
    if (!status) return;
    const { weapon } = status;
    if (this.weaponId !== weapon.id) {
      this.weaponId = weapon.id;
      const tex = this.textures.get(ATLASES.L3_OBJECTS.key);
      if (tex?.has?.(weapon.art)) {
        this.weaponIcon.setTexture(ATLASES.L3_OBJECTS.key, weapon.art).setVisible(true);
        this.weaponIcon.setScale(WEAPON.icon / this.weaponIcon.frame.height);
      } else {
        this.weaponIcon.setVisible(false);
      }
      this.weaponText.setText(`J ${weapon.name}`);
    }
    this.weaponText.setAlpha(status.ready ? 1 : 0.6);
    this.weaponBar.width = (WEAPON.width - 28) * Math.min(1, status.progress);
    this.weaponBar.setFillStyle(status.ready ? 0xffd98a : 0x9a7a4a);
  }

  // ─── Habilidad ───────────────────────────────────────────────────────

  #createAbilityPanel() {
    const { y, barX, barWidth, barHeight } = ABILITY;
    this.abilityText = this.add.text(TEXT_X, y, '', TEXT_STYLES.small).setOrigin(0, 0.5);
    this.abilityBarBg = this.add.rectangle(barX, y, barWidth, barHeight, 0x2b1a10, 0.9)
      .setOrigin(0, 0.5).setStrokeStyle(1, 0xffd98a, 0.6);
    this.abilityBar = this.add.rectangle(barX, y, barWidth, barHeight, 0xffd98a).setOrigin(0, 0.5);
  }

  #renderAbility(status) {
    if (!status) return;
    const { definition } = status;
    if (status.type === 'passive') {
      this.abilityText.setText(`Pasiva: ${definition.name}`).setAlpha(1);
      this.abilityBar.setVisible(false);
      this.abilityBarBg.setVisible(false);
      return;
    }
    const charges = status.maxCharges ? ` ${status.charges}/${status.maxCharges}` : '';
    this.abilityText.setText(`Q ${definition.name}${charges}`).setAlpha(status.ready ? 1 : 0.6);
    this.abilityBar.setVisible(true).setFillStyle(status.ready ? 0xffd98a : 0x9a7a4a);
    this.abilityBarBg.setVisible(true);
    this.abilityBar.width = ABILITY.barWidth * (status.charges === 0 ? 0 : status.progress);
  }

  #flashAbility() {
    this.tweens.add({ targets: this.abilityText, scale: 1.2, duration: 80, yoyo: true });
  }

  // ─── Mascota activa y vida ───────────────────────────────────────────

  #showCharacter(character, activeId) {
    setPortrait(this.portrait, character, PORTRAIT.size);
    this.nameText.setText(character.name);
    this.#highlightSlot(activeId);
  }

  #renderHearts({ current, max }) {
    this.hearts.forEach((h) => h.destroy());
    this.hearts = [];
    for (let i = 0; i < max; i++) {
      const { key, frame } = heartFrame(this, i < current);
      const heart = this.add.image(TEXT_X + 6 + i * HEART.gap, HEART.y, key, frame);
      heart.setScale(HEART.size / Math.max(heart.frame.width, heart.frame.height));
      this.hearts.push(heart);
    }
  }

  // ─── Barra del equipo ────────────────────────────────────────────────

  #createRosterBar(rosterIds) {
    const { x: startX, y, slot, icon } = ROSTER;
    this.slots = new Map();
    rosterIds.forEach((id, i) => {
      const x = startX + i * slot;
      const glow = this.add.rectangle(x, y, slot - 1, slot - 1, 0xffd98a, 0).setStrokeStyle(2, 0xffd98a, 0);
      const frame = uiImage(this, x, y, 'slot', { width: slot - 2 });
      const portrait = petPortrait(this, x, y, getCharacter(id), icon);
      const key = this.add.text(x - slot / 2 + 2, y + slot / 2 - 1, String(i + 1), TEXT_STYLES.tiny).setOrigin(0, 1);
      this.slots.set(id, { frame, portrait, glow, key });
    });
  }

  #highlightSlot(activeId) {
    this.slots?.forEach(({ portrait, glow, frame }, id) => {
      const active = id === activeId;
      glow.setStrokeStyle(2, 0xffd98a, active ? 1 : 0);
      portrait.setAlpha(active ? 1 : 0.55);
      frame.setAlpha(active ? 1 : 0.8);
      this.tweens.killTweensOf(portrait);
      portrait.y = ROSTER.y;
      if (active) this.tweens.add({ targets: portrait, y: ROSTER.y - 1.5, duration: 160, yoyo: true });
    });
  }

  // ─── Mensajes ────────────────────────────────────────────────────────

  #showToast(message, holdMs = 900) {
    this.tweens.killTweensOf(this.toast);
    this.toast.setText(message).setAlpha(1).setWordWrapWidth(380);
    this.tweens.add({ targets: this.toast, alpha: 0, delay: holdMs, duration: 400 });
  }

  /** Cartel grande; con `lifeMs` desaparece solo. */
  #showBanner(message, lifeMs = 0) {
    const y = GAME_HEIGHT / 2 - 30;
    const banner = this.add.container(GAME_WIDTH / 2, y);
    banner.add(this.add.text(0, 0, message, TEXT_STYLES.title).setOrigin(0.5));
    banner.add(uiImage(this, 0, 24, 'divider_paw', { width: 180 }));
    banner.setScale(0.5);
    this.tweens.add({ targets: banner, scale: 1, duration: 350, ease: 'Back.easeOut' });
    if (lifeMs) this.tweens.add({ targets: banner, alpha: 0, delay: lifeMs, duration: 400, onComplete: () => banner.destroy() });
  }

  // ─── Misiones (compacto + panel expandible con M) ────────────────────

  #createTracker(session) {
    const missions = session?.missions ?? [];
    this.tracker = this.add.container(0, 0);
    this.trackerData = missions;
    const save = getSave();
    this.trackerExpanded = save.data.settings.missionLogExpanded !== false;
    this.input.keyboard.on('keydown-M', () => {
      this.trackerExpanded = !this.trackerExpanded;
      save.data.settings.missionLogExpanded = this.trackerExpanded;
      save.save();
      this.#renderTracker(this.trackerData);
    });
    this.#renderTracker(missions);
  }

  /**
   * Compacto: principales con su avance ("Llaves 1/3"). Expandido (M):
   * además las secundarias, con ✔ cumplida, ✘ fallida y recompensa.
   * Todo el texto se mide: el panel crece con su contenido.
   */
  #renderTracker(missions) {
    this.trackerData = missions;
    this.tracker.removeAll(true);
    if (!missions?.length || (missions.length === 1 && missions[0].id === 'goal')) return;
    const { right, y, width, line } = TRACKER;
    const rows = [];
    const show = this.trackerExpanded ? missions : missions.filter((m) => m.kind === 'main');
    let lastKind = null;
    show.forEach((m) => {
      if (this.trackerExpanded && m.kind !== lastKind) {
        rows.push({ header: m.kind === 'main' ? 'Principales' : 'Secundarias' });
        lastKind = m.kind;
      }
      rows.push(m);
    });
    const x = right - width;
    const texts = [];
    let cy = y + 5;
    rows.forEach((row) => {
      if (row.header) {
        texts.push(this.add.text(x + 6, cy, row.header, { ...TEXT_STYLES.tiny, color: '#ffd98a' }));
        cy += line - 2;
        return;
      }
      const mark = row.complete ? '✔' : row.failed ? '✘' : '•';
      const count = row.count > 1 ? ` ${row.current}/${row.count}` : '';
      const color = row.complete ? '#a8f0a0' : row.failed ? '#ff9a8a' : '#fff7e6';
      const label = (row.short ?? row.text);
      const t = this.add.text(x + 6, cy, `${mark} ${this.trackerExpanded ? row.text : label}${count}`, {
        ...TEXT_STYLES.tiny, color, wordWrap: { width: width - 12 },
      });
      texts.push(t);
      cy += Math.max(line, t.height + 2);
    });
    const hint = this.add.text(right - 6, cy + 1, this.trackerExpanded ? 'M: compactar' : 'M: misiones', { ...TEXT_STYLES.tiny, color: '#d8c8a8' })
      .setOrigin(1, 0).setAlpha(0.8);
    cy += line;
    const bg = panel(this, x, y, width, cy - y + 4, 'inset', { origin: [0, 0] }).setAlpha(0.9);
    this.tracker.add([bg, ...texts, hint]);
  }

  // ─── Vida del jefe ───────────────────────────────────────────────────

  #createBossBar(boss) {
    const { y, width, height } = BOSS_BAR;
    const cx = GAME_WIDTH / 2;
    this.bossUi = this.add.container(0, 0).setVisible(false);
    const frame = panel(this, cx, y, width + 16, 26, 'wood');
    this.bossName = this.add.text(cx, y - 6, '', { ...TEXT_STYLES.small, color: '#ffe6a8' }).setOrigin(0.5);
    const back = this.add.rectangle(cx - width / 2, y + 5, width, height, 0x2b1a10).setOrigin(0, 0.5).setStrokeStyle(1, 0xffd98a, 0.8);
    this.bossFill = this.add.rectangle(cx - width / 2, y + 5, width, height, 0xd9426a).setOrigin(0, 0.5);
    this.bossUi.add([frame, this.bossName, back, this.bossFill]);
    this.bossMarks = [];
    if (boss) this.#showBoss(boss);
  }

  #showBoss({ name, hp, maxHp, phase, marks = [0.5], phaseTitle }) {
    this.bossUi.setVisible(true).setAlpha(1);
    // Marcas de cambio de fase (datos del jefe: fromHpRatio de cada fase).
    const key = marks.join(',');
    if (this.bossMarksKey !== key) {
      this.bossMarksKey = key;
      this.bossMarks.forEach((m) => m.destroy());
      const { y, width, height } = BOSS_BAR;
      this.bossMarks = marks.map((r) => this.add.rectangle(GAME_WIDTH / 2 - width / 2 + width * r, y + 5, 1, height + 2, 0xffe6a8, 0.8));
      this.bossUi.add(this.bossMarks);
    }
    this.bossName.setText(`${name}${phase > 1 && phaseTitle ? ` · ${phaseTitle}` : ''}`);
    this.tweens.add({ targets: this.bossFill, width: (BOSS_BAR.width * hp) / maxHp, duration: 220 });
    this.bossFill.setFillStyle(phase > 1 ? 0xff7a3a : 0xd9426a);
  }

  #hideBoss() {
    this.tweens.add({ targets: this.bossUi, alpha: 0, duration: 400, onComplete: () => this.bossUi.setVisible(false) });
  }

  #showControlsHint() {
    const hint = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 6,
        '← → mover · ↑/ESPACIO saltar · J atacar · Q habilidad · E usar · 1-7 / TAB cambiar · M misiones · R reiniciar · ESC mapa',
        { ...TEXT_STYLES.small, backgroundColor: '#2b1a10cc', padding: { x: 6, y: 3 } })
      .setOrigin(0.5, 1);
    this.tweens.add({ targets: hint, alpha: 0, delay: 7000, duration: 1200 });
  }
}
