import Phaser from 'phaser';
import { game, hasSave, replaceSave } from '../state';
import { importSave } from '../save/storage';
import { HERO_SCALE, heroTextureKey } from '../ui/textures';
import { H, W, button, ground, scenery, shadow, sky, text, vignette } from '../ui/widgets';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    sky(this, 0x3a6fd8, 0x9fd4ff);
    scenery(this, 420);
    ground(this, 420);
    shadow(this, 250, 420);
    shadow(this, 710, 420);
    shadow(this, W / 2, 420);
    const logo = text(this, W / 2, 96, 'BLOCK QUEST', 72, '#7cfc00').setStroke('#1a3a00', 12).setShadow(0, 6, '#0b1a00', 0, true, true);
    this.tweens.add({ targets: logo, y: 104, yoyo: true, repeat: -1, duration: 1400, ease: 'Sine.easeInOut' });
    vignette(this);
    text(this, W / 2, 162, 'Village Defender', 30, '#ffe066');

    const zombie = this.add.image(250, 420, 'zombie').setOrigin(0.5, 1).setScale(HERO_SCALE).setFlipX(true);
    const skel = this.add.image(710, 420, 'skeleton').setOrigin(0.5, 1).setScale(HERO_SCALE);
    this.tweens.add({ targets: zombie, scaleY: 1.03, yoyo: true, repeat: -1, duration: 700 });
    this.tweens.add({ targets: skel, scaleY: 1.03, yoyo: true, repeat: -1, duration: 900 });
    const tnt = this.add.image(780, 404, 'tnt');
    this.tweens.add({ targets: tnt, y: 396, yoyo: true, repeat: -1, duration: 600, ease: 'Sine.easeInOut' });

    let y = 250;
    if (hasSave()) {
      const s = game();
      this.add.image(W / 2, 420, heroTextureKey(s.hero.outfit)).setOrigin(0.5, 1).setScale(HERO_SCALE);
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
