import Phaser from 'phaser';
import { SCENES, GAME_WIDTH, GAME_HEIGHT } from '../core/constants.js';
import { WORLDS, getLevelEntry } from '../data/progression/worlds.js';
import { LEVEL_DIFFICULTY } from '../data/progression/difficulty.js';
import { getMissions } from '../data/missions/index.js';
import { getLevel } from '../data/levels/index.js';
import { cutscenesOfWorld } from '../data/cutscenes/index.js';
import { IMAGES, ART_SCALE, hasArt } from '../data/art/artAssets.js';
import ProgressionSystem from '../systems/ProgressionSystem.js';
import { getSave } from '../systems/SaveSystem.js';
import { CHARACTER_ORDER, getCharacter } from '../data/characters.js';
import { isCompanionAiEnabled, nextCompanionChoice } from '../data/companionAi.js';
import { TEXT_STYLES } from '../ui/textStyles.js';
import { setupScreenCamera } from '../ui/screenCamera.js';
import { uiImage, panel, textButton } from '../ui/medievalUi.js';
import AudioManager from '../systems/AudioManager.js';
import { openAudioSettings } from './AudioSettingsScene.js';
import AssetStreamer from '../systems/AssetStreamer.js';
import { levelAssets } from '../data/art/assetGroups.js';

const NODE = { y: 132, gap: 150, radius: 22 };
const STATUS_TEXT = {
  locked: 'Bloqueado', soon: 'Próximamente', available: 'Disponible', completed: 'Completado',
};

/**
 * Mapa del reino. Muestra los 5 mundos (sólo el Mundo 1 tiene niveles
 * construidos) y los 3 niveles del mundo elegido con su estado:
 * bloqueado, disponible, completado o "próximamente".
 *
 * Teclado: ← → nivel · ↑ ↓ mundo · ENTER jugar · C continuar · H historia · ESC volver.
 * Historia: repite las escenas narrativas ya vistas del mundo elegido. Si un
 * nivel completado tiene una escena "al terminar" sin ver, se muestra al abrir.
 * Mouse: clic en un nivel o en los botones.
 */
export default class WorldMapScene extends Phaser.Scene {
  constructor() {
    super(SCENES.WORLD_MAP);
  }

  create() {
    this.progression = new ProgressionSystem(getSave());
    const pending = this.progression.pendingCutscene();
    if (pending) {
      this.scene.start(SCENES.CUTSCENE, { id: pending, next: { scene: SCENES.WORLD_MAP } });
      return;
    }
    setupScreenCamera(this);
    this.cameras.main.setBackgroundColor('#2a2550').fadeIn(200, 0, 0, 0);
    AudioManager.of(this.game).enterScene(SCENES.WORLD_MAP);
    this.isLeaving = false;
    this.storyPanel = null;
    if (hasArt(this, IMAGES.BG_MENU.key)) {
      this.add.image(0, 0, IMAGES.BG_MENU.key).setOrigin(0).setScale(ART_SCALE);
      this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1b1030, 0.28).setOrigin(0);
    }
    this.add.text(GAME_WIDTH / 2, 22, 'Reino de Pataria', TEXT_STYLES.title).setOrigin(0.5).setScale(0.85);
    uiImage(this, GAME_WIDTH / 2, 41, 'divider_flower', { width: 140 });

    const suggested = getLevelEntry(this.progression.suggestedLevel());
    this.worldIndex = Math.max(0, WORLDS.findIndex((w) => w.id === suggested.worldId));
    this.levelIndex = Math.max(0, WORLDS[this.worldIndex].levels.findIndex((l) => l.id === suggested.id));

    this.worldLayer = this.add.container(0, 0);
    this.infoLayer = this.add.container(0, 0);
    this.#createWorldTabs();
    this.#createButtons();
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 5,
      '← → nivel · ↑ ↓ mundo · ENTER jugar · C continuar · H historia · ESC volver', TEXT_STYLES.tiny).setOrigin(0.5, 1).setAlpha(0.85);
    this.#bindKeys();
    this.#render();
  }

  // ─── Construcción ────────────────────────────────────────────────────

  #createWorldTabs() {
    const width = 112;
    const startX = GAME_WIDTH / 2 - (WORLDS.length * (width + 4)) / 2 + width / 2;
    this.tabs = WORLDS.map((world, i) => {
      const x = startX + i * (width + 4);
      const status = this.progression.worldStatus(world.id);
      const bg = panel(this, x, 62, width, 24, 'wood');
      const label = this.add.text(x, 62, `${world.number}. ${world.name}`, {
        ...TEXT_STYLES.tiny, align: 'center', wordWrap: { width: width - 10 },
      }).setOrigin(0.5);
      const hit = this.add.rectangle(x, 62, width, 24, 0, 0.001).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => { this.worldIndex = i; this.levelIndex = 0; this.#render(); });
      return { bg, label, status };
    });
  }

  #createButtons() {
    this.playButton = textButton(this, GAME_WIDTH / 2 + 196, 318, 'Jugar', { kind: 'play', width: 104, onClick: () => this.#play() });
    this.continueButton = textButton(this, GAME_WIDTH / 2 + 84, 318, 'Continuar', { kind: 'ok', width: 104, onClick: () => this.#continue() });
    textButton(this, GAME_WIDTH / 2 - 196, 318, 'Volver', { kind: 'back', width: 104, onClick: () => this.#back() });
    this.storyButton = textButton(this, GAME_WIDTH / 2 - 84, 318, 'Historia', { kind: 'ok', width: 104, onClick: () => this.#toggleStory() });
    textButton(this, GAME_WIDTH - 40, 18, '♪ Sonido', { kind: 'ok', width: 68, height: 20, onClick: () => openAudioSettings(this) });
  }

  #bindKeys() {
    const kb = this.input.keyboard;
    // Con el panel de historia abierto, el mapa no responde (sólo H/ESC lo cierran).
    const map = (fn) => () => { if (!this.storyPanel) fn(); };
    kb.on('keydown-LEFT', map(() => this.#moveLevel(-1)));
    kb.on('keydown-RIGHT', map(() => this.#moveLevel(1)));
    kb.on('keydown-UP', map(() => this.#moveWorld(-1)));
    kb.on('keydown-DOWN', map(() => this.#moveWorld(1)));
    kb.on('keydown-ENTER', map(() => this.#play()));
    kb.on('keydown-SPACE', map(() => this.#play()));
    kb.on('keydown-C', map(() => this.#continue()));
    kb.on('keydown-H', () => this.#toggleStory());
    kb.on('keydown-A', () => this.#cycleCompanion());
    kb.on('keydown-O', () => openAudioSettings(this));
    kb.on('keydown-ESC', () => (this.storyPanel ? this.#toggleStory() : this.#back()));
  }

  #moveLevel(step) {
    const n = WORLDS[this.worldIndex].levels.length;
    this.levelIndex = (this.levelIndex + step + n) % n;
    this.#render();
  }

  #moveWorld(step) {
    this.worldIndex = (this.worldIndex + step + WORLDS.length) % WORLDS.length;
    this.levelIndex = 0;
    this.#render();
  }

  // ─── Render ──────────────────────────────────────────────────────────

  get selected() {
    return WORLDS[this.worldIndex].levels[this.levelIndex];
  }

  #render() {
    const world = WORLDS[this.worldIndex];
    // Precarga del nivel elegido si se queda seleccionado un momento (y es jugable).
    this.prefetchTimer?.remove();
    const pick = this.selected;
    if (pick?.levelDataId && this.progression.isPlayable(pick.id)) {
      this.prefetchTimer = this.time.delayedCall(500, () => AssetStreamer.of(this.game).prefetch(levelAssets(pick.id)));
    }
    this.tabs.forEach((tab, i) => {
      const active = i === this.worldIndex;
      tab.bg.setAlpha(active ? 1 : 0.6);
      tab.label.setColor(active ? '#ffe6a8' : tab.status.unlocked ? '#fff7e6' : '#a89a8a');
    });

    this.worldLayer.removeAll(true);
    const startX = GAME_WIDTH / 2 - NODE.gap;
    const path = this.add.graphics();
    path.lineStyle(3, 0xffd98a, 0.55);
    path.lineBetween(startX, NODE.y, startX + NODE.gap * 2, NODE.y);
    this.worldLayer.add(path);
    world.levels.forEach((level, i) => {
      const x = startX + i * NODE.gap;
      const status = this.progression.levelStatus(level.id);
      const active = i === this.levelIndex;
      const color = { locked: 0x5a5060, soon: 0x7a6a9a, available: 0xe0a040, completed: 0x6fc070 }[status];
      const ring = this.add.circle(x, NODE.y, NODE.radius + 4, 0xffe6a8, active ? 0.9 : 0);
      const node = this.add.circle(x, NODE.y, NODE.radius, color).setStrokeStyle(2, 0x3b2414);
      const mark = { locked: '🔒', soon: '…', available: String(level.number), completed: '✔' }[status];
      const num = this.add.text(x, NODE.y, mark, { ...TEXT_STYLES.hud, fontSize: '16px' }).setOrigin(0.5);
      const name = this.add.text(x, NODE.y + NODE.radius + 6, level.name, {
        ...TEXT_STYLES.small, align: 'center', wordWrap: { width: NODE.gap - 16 },
      }).setOrigin(0.5, 0);
      const state = this.add.text(x, name.y + name.height + 1, STATUS_TEXT[status], { ...TEXT_STYLES.tiny, color: '#ffd98a' }).setOrigin(0.5, 0);
      node.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
        if (this.levelIndex === i) this.#play();
        else { this.levelIndex = i; this.#render(); }
      });
      if (active) this.tweens.add({ targets: ring, scale: 1.08, duration: 500, yoyo: true, repeat: -1 });
      this.worldLayer.add([ring, node, num, name, state]);
    });
    this.#renderInfo();
  }

  #renderInfo() {
    this.infoLayer.removeAll(true);
    const level = this.selected;
    const status = this.progression.levelStatus(level.id);
    const record = this.progression.data.levels[level.id];
    const x = GAME_WIDTH / 2;
    const y = 246;
    const box = panel(this, x, y, 470, 82, 'parchment');
    const ink = { ...TEXT_STYLES.parchment };
    const title = this.add.text(x - 222, y - 33, `${level.name}`, TEXT_STYLES.parchmentTitle);
    const diff = LEVEL_DIFFICULTY[level.difficulty];
    const stars = diff ? `Dificultad: ${'★'.repeat(diff.stars)}${'☆'.repeat(4 - diff.stars)} (${diff.label})` : '';
    const lines = [];
    if (status === 'locked') lines.push('Completá el nivel anterior para desbloquearlo.');
    else if (status === 'soon') lines.push('Próximamente: este nivel todavía se está construyendo.');
    else {
      const missions = getMissions(level.missionsId);
      const done = Object.keys(record?.missions ?? {});
      const secondary = missions.secondary.map((m) => `${done.includes(m.id) ? '✔' : '·'} ${m.short ?? m.text}`);
      if (secondary.length) lines.push(`Secundarias: ${secondary.join('   ')}`);
      const paws = this.progression.collectedIds(level.id, 'goldenPaw').length;
      const pawTotal = level.levelDataId ? (getLevel(level.levelDataId).collectibles ?? []).filter((c) => c.kind === 'goldenPaw').length : 0;
      const best = record?.bestTimeMs ? `Mejor tiempo: ${formatTime(record.bestTimeMs)}` : 'Sin completar todavía';
      lines.push(`${pawTotal ? `Huellas doradas: ${paws}/${pawTotal} · ` : ''}${best} · Monedas del reino: ${this.progression.data.coins}`);
      if (isCompanionAiEnabled(WORLDS[this.worldIndex].id)) {
        const chosen = this.progression.data.settings?.companionId;
        lines.push(`Compañero: ${chosen ? getCharacter(chosen).name : 'ninguno (solitario)'} · A para cambiar (opcional)`);
      }
    }
    const sub = this.add.text(x + 222, y - 31, stars, ink).setOrigin(1, 0);
    const body = this.add.text(x - 222, y - 12, lines.join('\n'), { ...ink, wordWrap: { width: 444 }, lineSpacing: 3 });
    this.infoLayer.add([box, title, sub, body]);

    const playable = this.progression.isPlayable(level.id);
    this.playButton.setEnabled(playable);
    this.playButton.label.setText(status === 'completed' ? 'Repetir' : 'Jugar');
    const run = this.progression.runFor(level.id);
    this.continueButton.setVisible(Boolean(run) && playable);
    const seen = cutscenesOfWorld(WORLDS[this.worldIndex].id).some((c) => this.progression.hasSeenCutscene(c.id));
    this.storyButton.setEnabled(seen);
  }

  /** A: elegir el compañero autónomo del Mundo 3+ (o ninguno). Se guarda en la partida. */
  #cycleCompanion() {
    if (!isCompanionAiEnabled(WORLDS[this.worldIndex].id)) return;
    const settings = this.progression.data.settings;
    settings.companionId = nextCompanionChoice(settings.companionId ?? null, { activeId: null, rosterIds: CHARACTER_ORDER });
    getSave().save();
    this.#renderInfo();
  }

  // ─── Historia (repetir escenas vistas) ────────────────────────────────

  #toggleStory() {
    if (this.storyPanel) {
      this.storyPanel.destroy(true);
      this.storyPanel = null;
      return;
    }
    const list = cutscenesOfWorld(WORLDS[this.worldIndex].id);
    if (!list.some((c) => this.progression.hasSeenCutscene(c.id))) return;
    const c = this.add.container(0, 0).setDepth(10);
    const h = 64 + list.length * 30;
    c.add(this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0b0812, 0.6).setOrigin(0).setInteractive());
    c.add(panel(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, 300, h, 'wood'));
    c.add(this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - h / 2 + 18, `Historia · ${WORLDS[this.worldIndex].name}`, TEXT_STYLES.hud).setOrigin(0.5));
    list.forEach((scene, i) => {
      const seen = this.progression.hasSeenCutscene(scene.id);
      const y = GAME_HEIGHT / 2 - h / 2 + 46 + i * 30;
      const btn = textButton(this, GAME_WIDTH / 2, y, seen ? scene.title : '? ? ?', {
        kind: 'play', width: 230, onClick: () => seen && this.#replay(scene.id),
      }).setEnabled(seen);
      c.add(btn);
    });
    c.add(textButton(this, GAME_WIDTH / 2, GAME_HEIGHT / 2 + h / 2 - 16, 'Cerrar', { kind: 'back', width: 90, onClick: () => this.#toggleStory() }));
    this.storyPanel = c;
  }

  #replay(id) {
    if (this.isLeaving) return;
    this.isLeaving = true;
    this.scene.start(SCENES.CUTSCENE, { id, next: { scene: SCENES.WORLD_MAP } });
  }

  // ─── Acciones ────────────────────────────────────────────────────────

  #play() {
    const level = this.selected;
    if (!this.progression.isPlayable(level.id)) {
      this.cameras.main.shake(80, 0.003);
      return;
    }
    // Empezar de cero descarta la partida guardada de ese nivel.
    if (this.progression.runFor(level.id)) this.progression.clearRun();
    this.#start({ levelId: level.id, characterId: this.registry.get('activeCharacterId') });
  }

  #continue() {
    const run = this.progression.runFor(this.selected.id);
    if (!run || !this.progression.isPlayable(this.selected.id)) return;
    this.#start({ levelId: run.levelId, characterId: run.characterId, checkpointIndex: run.checkpointIndex, runState: run.state });
  }

  #start(data) {
    if (this.isLeaving) return;
    this.isLeaving = true;
    this.cameras.main.fadeOut(200, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(SCENES.GAME, data));
  }

  #back() {
    if (this.isLeaving) return;
    this.isLeaving = true;
    this.scene.start(SCENES.CHARACTER_SELECT);
  }
}

export function formatTime(ms) {
  const total = Math.round(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
