import Phaser from 'phaser';
import { SCENES, GAME_WIDTH, GAME_HEIGHT } from '../core/constants.js';
import { getCharacter } from '../data/characters.js';
import { getLevelEntry } from '../data/progression/worlds.js';
import { getItem } from '../data/items/index.js';
import { IMAGES, ART_SCALE, hasArt } from '../data/art/artAssets.js';
import { TEXT_STYLES } from '../ui/textStyles.js';
import { setupScreenCamera } from '../ui/screenCamera.js';
import { uiImage, panel, textButton, petPortrait } from '../ui/medievalUi.js';
import { formatTime } from './WorldMapScene.js';
import AudioManager from '../systems/AudioManager.js';
import AssetStreamer from '../systems/AssetStreamer.js';
import { levelAssets, nextBuiltLevel } from '../data/art/assetGroups.js';

/**
 * Resultados de un nivel: misiones (✔ cumplida · ✘ fallida · · pendiente),
 * monedas, huellas, tiempo, experiencia por mascota y lo que se desbloqueó.
 * Datos: { result (LevelSession.finish), report (ProgressionSystem.completeLevel), levelName }
 */
export default class VictoryScene extends Phaser.Scene {
  constructor() {
    super(SCENES.VICTORY);
  }

  create({ result, report, levelName }) {
    setupScreenCamera(this);
    this.cameras.main.setBackgroundColor('#2a2550').fadeIn(250, 0, 0, 0);
    if (hasArt(this, IMAGES.BG_MENU.key)) {
      this.add.image(0, 0, IMAGES.BG_MENU.key).setOrigin(0).setScale(ART_SCALE);
      this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1b1030, 0.35).setOrigin(0);
    }
    const cx = GAME_WIDTH / 2;
    // Mientras se leen los resultados, precargar el nivel siguiente.
    const next = nextBuiltLevel(result?.levelId);
    if (next) this.time.delayedCall(600, () => AssetStreamer.of(this.game).prefetch(levelAssets(next)));
    this.add.text(cx, 26, '¡Nivel completado!', TEXT_STYLES.title).setOrigin(0.5).setScale(0.9);
    this.add.text(cx, 48, levelName ?? '', TEXT_STYLES.subtitle).setOrigin(0.5);
    uiImage(this, cx, 62, 'divider_paw', { width: 160 });

    // Izquierda: misiones.
    panel(this, 164, 168, 288, 172, 'parchment');
    this.add.text(30, 90, 'Misiones', TEXT_STYLES.parchmentTitle);
    let y = 110;
    // Muchas misiones (1-3 tiene 11): letra y separación más compactas para que entren en el panel.
    const compact = result.missions.length > 8;
    const lineGap = compact ? 0 : 3;
    ['main', 'secondary'].forEach((kind) => {
      result.missions.filter((m) => m.kind === kind).forEach((m) => {
        const mark = m.complete ? '✔' : m.failed ? '✘' : '·';
        const color = m.complete ? '#2f6a1a' : m.failed ? '#9a2a1a' : '#6a5a4a';
        const count = m.count > 1 ? ` (${m.current}/${m.count})` : '';
        const isNew = report.newSecondary.includes(m.id) ? '  ¡nueva!' : '';
        const t = this.add.text(32, y, `${mark} ${m.text}${count}${isNew}`, {
          ...TEXT_STYLES.parchment, color, wordWrap: { width: 262 }, ...(compact ? { fontSize: '9px' } : {}),
        });
        y += t.height + lineGap;
      });
      y += compact ? 2 : 4;
    });

    // Derecha: botín y experiencia.
    panel(this, 476, 168, 300, 172, 'wood');
    const totals = result.totals ?? {};
    const got = (kind) => result.collected[kind]?.length ?? 0;
    const lines = [
      `Monedas: ${got('coin')}/${totals.coin ?? 0}  (+${report.coins} al tesoro)`,
      `Huellas doradas: ${got('goldenPaw')}/${totals.goldenPaw ?? 0}`,
      `Tiempo: ${formatTime(result.timeMs)}`,
    ];
    const items = Object.entries(report.items ?? {}).map(([id, n]) => `${getItem(id)?.name ?? id} ×${n}`);
    if (items.length) lines.push(`Objetos: ${items.join(', ')}`);
    const loot = this.add.text(338, 92, lines.join('\n'), { ...TEXT_STYLES.small, lineSpacing: 4 });
    const xpTitle = this.add.text(338, loot.y + loot.height + 8, 'Experiencia', { ...TEXT_STYLES.hud });
    const py = xpTitle.y + xpTitle.height + 14;
    Object.entries(report.xpByPet).forEach(([id, xp], i) => {
      const character = getCharacter(id);
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 350 + col * 144;
      const yy = py + row * 30;
      petPortrait(this, x, yy, character, 22);
      const up = xp.levelAfter > xp.levelBefore ? `  ¡Nivel ${xp.levelAfter}!` : `  Nivel ${xp.levelAfter}`;
      this.add.text(x + 16, yy - 9, `${character.name}`, { ...TEXT_STYLES.small, wordWrap: { width: 118 }, maxLines: 1 });
      this.add.text(x + 16, yy + 3, `+${xp.gained} XP${up}`, { ...TEXT_STYLES.tiny, color: '#ffd98a' });
    });

    const unlocked = report.newlyUnlocked.map((id) => {
      const entry = getLevelEntry(id);
      return entry.levelDataId ? `Nuevo nivel: ${entry.name}` : `${entry.name}: próximamente`;
    });
    if (unlocked.length) {
      this.add.text(cx, 266, unlocked.join(' · '), { ...TEXT_STYLES.body, color: '#ffe6a8', align: 'center' }).setOrigin(0.5);
    }

    // El jingle de victoria ya sonó al llegar a la meta; acá vuelve la música del refugio.
    const audio = AudioManager.of(this.game);
    audio.enterScene(SCENES.WORLD_MAP);
    if (report.newlyUnlocked.length) this.time.delayedCall(500, () => audio.playSfx('unlock'));
    const goOn = () => {
      if (this.leaving) return;
      this.leaving = true;
      this.scene.start(SCENES.WORLD_MAP);
    };
    const btn = textButton(this, cx, 312, 'Continuar', { kind: 'play', width: 120, onClick: goOn }).setFocused(true);
    this.input.keyboard.once('keydown-ENTER', () => btn.press());
    this.input.keyboard.once('keydown-SPACE', () => btn.press());
    this.input.keyboard.once('keydown-ESC', () => btn.press());
    if (!report.saved) {
      this.add.text(cx, GAME_HEIGHT - 6, 'Aviso: no se pudo guardar la partida en este navegador.', TEXT_STYLES.tiny).setOrigin(0.5, 1);
    }
  }
}
