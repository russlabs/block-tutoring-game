import Phaser from 'phaser';
import { game, hasSave, replaceSave } from '../state';
import { importSave } from '../save/storage';
import { heroTextureKey } from '../ui/textures';
import { H, W, button, ground, sky, text } from '../ui/widgets';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    sky(this, 0x3a6fd8, 0x9fd4ff);
    ground(this, 420);
    text(this, W / 2, 96, 'BLOCK QUEST', 72, '#7cfc00').setStroke('#1a3a00', 12);
    text(this, W / 2, 162, 'Village Defender', 30, '#ffe066');

    this.add.image(250, 420, 'zombie').setOrigin(0.5, 1).setFlipX(true);
    this.add.image(710, 420, 'skeleton').setOrigin(0.5, 1);
    const tnt = this.add.image(780, 404, 'tnt');
    this.tweens.add({ targets: tnt, y: 396, yoyo: true, repeat: -1, duration: 600, ease: 'Sine.easeInOut' });

    let y = 250;
    if (hasSave()) {
      const s = game();
      this.add.image(W / 2, 420, heroTextureKey(s.hero.outfit)).setOrigin(0.5, 1);
      button(this, W / 2, y, `Continue as ${s.hero.name}`, () => this.scene.start('Village', {}), { width: 340, color: 0x2e9e3e });
      y += 70;
    }
    button(this, W / 2, y, 'New Game', () => this.scene.start('NewGame', {}), { width: 340, color: 0x3d7dd8 });
    y += 70;
    button(this, W / 2, y, 'Load Save File', () => this.load_(), { width: 340, color: 0x8a6436, size: 18 });

    this.add
      .text(W - 8, H - 8, 'v0.1 prototype', { fontFamily: 'monospace', fontSize: '12px', color: '#ffffffaa' })
      .setOrigin(1, 1);
  }

  private async load_(): Promise<void> {
    try {
      const save = await importSave();
      if (save) {
        replaceSave(save);
        this.scene.start('Village', {});
      }
    } catch (e) {
      text(this, W / 2, 470, (e as Error).message, 18, '#ff8080');
    }
  }
}
