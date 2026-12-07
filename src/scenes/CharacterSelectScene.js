import Phaser from 'phaser';
import { SCENES, GAME_WIDTH, GAME_HEIGHT } from '../core/constants.js';
import { CHARACTER_ORDER, DEFAULT_CHARACTER_ID, getCharacter, getStatRatings } from '../data/characters.js';
import { getAbility } from '../data/abilities.js';
import { IMAGES, ART_SCALE, hasArt } from '../data/art/artAssets.js';
import { levelFromXp } from '../data/progression/experience.js';
import { getSave } from '../systems/SaveSystem.js';
import { TEXT_STYLES } from '../ui/textStyles.js';
import { setupScreenCamera } from '../ui/screenCamera.js';
import { uiImage, petPortrait, petLarge, panel, textButton } from '../ui/medievalUi.js';
import AudioManager from '../systems/AudioManager.js';
import { audioCue } from '../core/audioCue.js';

/**
 * Medidas en px lógicos (640×360 → 1920×1080 con zoom 3).
 * Layout del paquete 02: título · fila de retratos · panel (personaje a la
 * izquierda, habilidad y descripción al centro, stats a la derecha) ·
 * botones Volver / Jugar FUERA del borde del panel.
 */
const ROW = { y: 84, card: 74, gap: 5, frame: 48, portrait: 34, nameLines: 2 };
const PANEL = { x: 24, y: 150, w: GAME_WIDTH - 48, h: 138 };
const COL = {
  left: { x: PANEL.x + 10, w: 150 },
  center: { x: PANEL.x + 172, w: 236 },
  right: { x: PANEL.x + 420, w: 162 },
};
const STAT_LABELS = { speed: 'Velocidad', jump: 'Salto', control: 'Control' };
const BUTTONS = { y: 316, w: 120 };

/**
 * Selección de mascota (líder del equipo).
 * Teclado: ← → / A D / 1–7 eligen · ↓ ↑ mueven el foco entre retratos y
 * botones · ENTER / ESPACIO activan el foco (en los retratos: Jugar) · ESC vuelve.
 * Mouse: clic en un retrato elige; clic en la elegida o en Jugar continúa.
 * El foco de teclado siempre se ve (marco dorado titilante).
 */
export default class CharacterSelectScene extends Phaser.Scene {
  constructor() {
    super(SCENES.CHARACTER_SELECT);
  }

  create() {
    setupScreenCamera(this);
    this.cameras.main.setBackgroundColor('#2a2550').fadeIn(200, 0, 0, 0);
    this.#drawBackground();
    AudioManager.of(this.game).enterScene(SCENES.CHARACTER_SELECT);
    this.save = getSave();
    const savedId = this.registry.get('activeCharacterId') ?? this.save.data.selectedCharacterId;
    this.selectedIndex = Math.max(0, CHARACTER_ORDER.indexOf(savedId ?? DEFAULT_CHARACTER_ID));
    this.focus = 'cards';
    this.isLeaving = false;

    this.add.text(GAME_WIDTH / 2, 22, 'Elegí tu mascota', TEXT_STYLES.title).setOrigin(0.5).setScale(0.85);
    uiImage(this, GAME_WIDTH / 2, 41, 'divider_flower', { width: 150 });

    this.#createRow();
    this.#createPanel();
    this.#createButtons();
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 4,
      '← → elegir · ↓ ↑ foco · ENTER aceptar · ESC volver', { ...TEXT_STYLES.tiny }).setOrigin(0.5, 1).setAlpha(0.85);

    this.#bindInput();
    this.#select(this.selectedIndex);
    this.#setFocus('cards');
  }

  /** Paisaje del menú con un velo suave (se ve el fondo; el texto se lee). */
  #drawBackground() {
    if (!hasArt(this, IMAGES.BG_MENU.key)) return;
    this.add.image(0, 0, IMAGES.BG_MENU.key).setOrigin(0).setScale(ART_SCALE);
    const veil = this.add.graphics();
    veil.fillGradientStyle(0x1b1030, 0x1b1030, 0x1b1030, 0x1b1030, 0.42, 0.42, 0.18, 0.18);
    veil.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  }

  // ─── Construcción ────────────────────────────────────────────────────

  #createRow() {
    const n = CHARACTER_ORDER.length;
    const total = n * ROW.card + (n - 1) * ROW.gap;
    const startX = (GAME_WIDTH - total) / 2 + ROW.card / 2;
    this.cards = CHARACTER_ORDER.map((id, i) => {
      const character = getCharacter(id);
      const x = startX + i * (ROW.card + ROW.gap);
      const glow = panel(this, x, ROW.y + 4, ROW.card, ROW.card - 2, 'glow').setAlpha(0);
      const frame = uiImage(this, x, ROW.y - 6, 'frame_portrait', { width: ROW.frame });
      const icon = petPortrait(this, x, ROW.y - 5, character, ROW.portrait);
      // Nombre: hasta 2 líneas reservadas (Jumper Wire Estanito), centrado y medido.
      const label = this.add.text(x, ROW.y + 22, character.name, {
        ...TEXT_STYLES.tiny, align: 'center', wordWrap: { width: ROW.card - 6 }, maxLines: ROW.nameLines,
      }).setOrigin(0.5, 0);
      this.add.text(x - ROW.frame / 2 + 1, ROW.y - 6 - ROW.frame / 2, String(i + 1), TEXT_STYLES.tiny);
      const hit = this.add.rectangle(x, ROW.y + 4, ROW.card, ROW.card - 2, 0, 0.001).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => {
        this.#setFocus('cards');
        if (i === this.selectedIndex) this.#play(); else this.#select(i);
      });
      return { id, glow, frame, icon, label, baseY: icon.y };
    });
    // Flechas a los costados de la fila.
    const arrow = (x, dir, text) => this.add.text(x, ROW.y - 4, text, { ...TEXT_STYLES.hud, fontSize: '16px' })
      .setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.#move(dir));
    arrow(startX - ROW.card / 2 - 8, -1, '◀');
    arrow(startX + (n - 1) * (ROW.card + ROW.gap) + ROW.card / 2 + 8, 1, '▶');
  }

  #createPanel() {
    panel(this, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 'wood', { origin: [0, 0] });
    const inner = (col, kind) => panel(this, col.x, PANEL.y + 10, col.w, PANEL.h - 20, kind, { origin: [0, 0] });
    inner(COL.left, 'inset');
    inner(COL.center, 'parchment');
    inner(COL.right, 'inset');

    // Izquierda: la mascota grande, apoyada en una sombra.
    this.previewFeet = { x: COL.left.x + COL.left.w / 2, y: PANEL.y + PANEL.h - 18 };
    this.add.ellipse(this.previewFeet.x, this.previewFeet.y, 96, 8, 0x000000, 0.35);
    this.preview = null;

    // Centro: nombre, especie/rol, habilidad (texto medido, nunca se pisa).
    const cx = COL.center.x + 10;
    const width = COL.center.w - 20;
    this.nameText = this.add.text(cx, PANEL.y + 18, '', { ...TEXT_STYLES.parchmentTitle, wordWrap: { width } });
    this.roleText = this.add.text(cx, 0, '', { ...TEXT_STYLES.parchment, color: '#7a4a1a', wordWrap: { width } });
    this.abilityTitle = this.add.text(cx, 0, '', { ...TEXT_STYLES.parchment, fontStyle: 'bold', wordWrap: { width } });
    this.abilityText = this.add.text(cx, 0, '', { ...TEXT_STYLES.parchment, wordWrap: { width }, lineSpacing: 2 });

    // Derecha: stats y nivel de experiencia.
    const rx = COL.right.x + 10;
    const barX = rx + 52;
    const barW = COL.right.w - 70;
    this.statBars = {};
    Object.entries(STAT_LABELS).forEach(([key, label], i) => {
      const y = PANEL.y + 26 + i * 18;
      this.add.text(rx, y, label, TEXT_STYLES.small).setOrigin(0, 0.5);
      this.add.rectangle(barX, y, barW, 6, 0x2b1a10, 0.95).setOrigin(0, 0.5).setStrokeStyle(1, 0xffd98a, 0.6);
      this.statBars[key] = this.add.rectangle(barX, y, 0, 6, 0xffd98a).setOrigin(0, 0.5);
    });
    this.statMax = barW;
    this.levelText = this.add.text(rx, PANEL.y + 80, '', { ...TEXT_STYLES.small, color: '#ffe6a8', lineSpacing: 1 });
    this.xpBack = this.add.rectangle(rx, PANEL.y + 116, COL.right.w - 20, 5, 0x2b1a10).setOrigin(0, 0.5).setStrokeStyle(1, 0xffd98a, 0.5);
    this.xpBar = this.add.rectangle(rx, PANEL.y + 116, 0, 5, 0x8fd16f).setOrigin(0, 0.5);
    this.xpMax = COL.right.w - 20;
  }

  #createButtons() {
    const y = BUTTONS.y;
    this.backButton = textButton(this, PANEL.x + BUTTONS.w / 2, y, 'Volver', {
      kind: 'back', width: BUTTONS.w, onClick: () => this.#back(),
    });
    this.playButton = textButton(this, PANEL.x + PANEL.w - BUTTONS.w / 2 - 10, y, 'Jugar', {
      kind: 'play', width: BUTTONS.w + 20, height: 28, onClick: () => this.#play(),
    });
  }

  #bindInput() {
    const kb = this.input.keyboard;
    const horizontal = (dir) => {
      audioCue('select');
      if (this.focus === 'cards') this.#move(dir);
      else this.#setFocus(dir < 0 ? 'back' : 'play');
    };
    kb.on('keydown-LEFT', () => horizontal(-1));
    kb.on('keydown-A', () => horizontal(-1));
    kb.on('keydown-RIGHT', () => horizontal(1));
    kb.on('keydown-D', () => horizontal(1));
    kb.on('keydown-DOWN', () => this.#setFocus(this.focus === 'cards' ? 'play' : this.focus));
    kb.on('keydown-UP', () => this.#setFocus('cards'));
    const accept = () => (this.focus === 'back' ? this.#back() : this.#play());
    kb.on('keydown-ENTER', accept);
    kb.on('keydown-SPACE', accept);
    kb.on('keydown-ESC', () => this.#back());
    kb.on('keydown', (event) => {
      const n = Number.parseInt(event.key, 10);
      if (n >= 1 && n <= this.cards.length) { this.#setFocus('cards'); this.#select(n - 1); }
    });
  }

  // ─── Estado ──────────────────────────────────────────────────────────

  #move(dir) {
    this.#select((this.selectedIndex + dir + this.cards.length) % this.cards.length);
  }

  #setFocus(focus) {
    this.focus = focus;
    this.playButton.setFocused(focus === 'play');
    this.backButton.setFocused(focus === 'back');
    const card = this.cards[this.selectedIndex];
    this.cards.forEach((c) => c.glow.setAlpha(c === card ? (focus === 'cards' ? 1 : 0.55) : 0));
  }

  #select(index) {
    if (this.isLeaving) return;
    this.selectedIndex = index;
    const character = getCharacter(this.cards[index].id);
    this.cards.forEach((card, i) => {
      const active = i === index;
      card.glow.setAlpha(active ? (this.focus === 'cards' ? 1 : 0.55) : 0);
      card.frame.setAlpha(active ? 1 : 0.8);
      card.icon.setAlpha(active ? 1 : 0.7);
      card.label.setColor(active ? '#ffe6a8' : '#fff7e6');
      this.tweens.killTweensOf(card.icon);
      card.icon.y = card.baseY;
      if (active) this.tweens.add({ targets: card.icon, y: card.baseY - 2, duration: 320, yoyo: true, repeat: -1 });
    });

    this.preview?.destroy();
    this.preview = petLarge(this, this.previewFeet.x, this.previewFeet.y, character, 76);
    // Que nunca se salga de su columna (mascotas anchas).
    const maxW = COL.left.w - 14;
    if (this.preview.displayWidth > maxW) this.preview.setScale(this.preview.scaleX * (maxW / this.preview.displayWidth));

    // Centro: cada bloque se ubica debajo del anterior según su alto real.
    const ability = getAbility(character.abilityId);
    this.nameText.setText(character.name);
    this.roleText.setText(`${character.description} · ${character.role}`).setY(this.nameText.y + this.nameText.height + 2);
    this.abilityTitle.setText(`${ability.type === 'active' ? 'Q' : 'Pasiva'} · ${ability.name}`).setY(this.roleText.y + this.roleText.height + 8);
    this.abilityText.setText(ability.description).setY(this.abilityTitle.y + this.abilityTitle.height + 2);
    const bottom = PANEL.y + PANEL.h - 14;
    const fits = this.abilityText.y + this.abilityText.height <= bottom;
    this.abilityText.setScale(fits ? 1 : 0.9);

    const ratings = getStatRatings(character);
    Object.entries(this.statBars).forEach(([key, bar]) => {
      this.tweens.add({ targets: bar, width: Math.max(4, ratings[key] * this.statMax), duration: 180, ease: 'Quad.easeOut' });
    });
    const xp = levelFromXp(this.save.petXp(character.id));
    this.levelText.setText(`Nivel ${xp.level}${xp.isMax ? ' (máx.)' : ''}\n${xp.isMax ? '' : `${xp.intoLevel}/${xp.toNext} XP`}`);
    this.xpBar.width = this.xpMax * (xp.isMax ? 1 : xp.progress);
  }

  #play() {
    if (this.isLeaving) return;
    this.isLeaving = true;
    const characterId = this.cards[this.selectedIndex].id;
    this.registry.set('activeCharacterId', characterId);
    this.save.data.selectedCharacterId = characterId;
    this.save.save();
    this.cameras.main.fadeOut(200, 0, 0, 0);
    // Atajo de desarrollo: con ?level=<id> en la URL se va directo a ese nivel (sin mapa).
    const urlLevel = new URLSearchParams(window.location.search).get('level');
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => (urlLevel
      ? this.scene.start(SCENES.GAME, { characterId })
      : this.scene.start(SCENES.WORLD_MAP)));
  }

  #back() {
    if (this.isLeaving) return;
    this.isLeaving = true;
    this.scene.start(SCENES.MENU);
  }
}
