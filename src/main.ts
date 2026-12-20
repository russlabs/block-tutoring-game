import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { NewGameScene } from './scenes/NewGameScene';
import { ParentScene } from './scenes/ParentScene';
import { RunScene } from './scenes/RunScene';
import { TitleScene } from './scenes/TitleScene';
import { VillageScene } from './scenes/VillageScene';
import { H, W } from './ui/widgets';

const phaserGame = new Phaser.Game({
  type: Phaser.AUTO,
  width: W,
  height: H,
  parent: 'game',
  pixelArt: true,
  backgroundColor: '#1d1f2b',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [BootScene, TitleScene, NewGameScene, VillageScene, RunScene, ParentScene],
});

// Handy for debugging in the browser console during development.
if (import.meta.env.DEV) (window as any).phaserGame = phaserGame;
