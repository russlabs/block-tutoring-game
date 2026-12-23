import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { NewGameScene } from './scenes/NewGameScene';
import { ParentScene } from './scenes/ParentScene';
import { QuestScene } from './scenes/QuestScene';
import { RunScene } from './scenes/RunScene';
import { TitleScene } from './scenes/TitleScene';
import { VillageScene } from './scenes/VillageScene';
import { H, RENDER_SCALE, W } from './ui/widgets';

// Draw text at render resolution so it isn't blurry when the camera is zoomed.
const factory = Phaser.GameObjects.GameObjectFactory.prototype as any;
const origText = factory.text;
factory.text = function (x: number, y: number, value: string, style: any = {}) {
  return origText.call(this, x, y, value, { resolution: RENDER_SCALE, ...style });
};

const phaserGame = new Phaser.Game({
  type: Phaser.AUTO,
  width: W * RENDER_SCALE,
  height: H * RENDER_SCALE,
  parent: 'game',
  pixelArt: true,
  backgroundColor: '#1d1f2b',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  callbacks: {
    postBoot: (game) => {
      // Scenes are laid out in W x H logical pixels; zoom each camera so they fill the bigger canvas.
      for (const scene of game.scene.scenes) {
        scene.events.on(Phaser.Scenes.Events.CREATE, () => {
          scene.cameras.main.setZoom(RENDER_SCALE).centerOn(W / 2, H / 2);
        });
      }
    },
  },
  scene: [BootScene, TitleScene, NewGameScene, VillageScene, QuestScene, RunScene, ParentScene],
});

// Handy for debugging in the browser console during development.
if (import.meta.env.DEV) (window as any).phaserGame = phaserGame;
