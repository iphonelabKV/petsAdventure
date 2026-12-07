import Phaser from 'phaser';
import { createGameConfig } from './core/gameConfig.js';
import BootScene from './scenes/BootScene.js';
import PreloadScene from './scenes/PreloadScene.js';
import MenuScene from './scenes/MenuScene.js';
import CharacterSelectScene from './scenes/CharacterSelectScene.js';
import GameScene from './scenes/GameScene.js';
import HUDScene from './scenes/HUDScene.js';
import WorldMapScene from './scenes/WorldMapScene.js';
import VictoryScene from './scenes/VictoryScene.js';
import ArtGalleryScene from './scenes/ArtGalleryScene.js';
import CutsceneScene from './scenes/CutsceneScene.js';

// El orden importa: la primera escena es la que arranca.
const scenes = [BootScene, PreloadScene, MenuScene, CharacterSelectScene, WorldMapScene, GameScene, HUDScene, VictoryScene, ArtGalleryScene, CutsceneScene];

const game = new Phaser.Game(createGameConfig(scenes));

// Útil para depurar desde la consola del navegador en desarrollo.
if (import.meta.env.DEV) {
  window.__SALCHILANDIA__ = game;
  import('./dev/simulator.js').then(({ installSimulator }) => installSimulator(game));
}
