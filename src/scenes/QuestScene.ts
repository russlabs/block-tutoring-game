import Phaser from 'phaser';
import { QUEST_CATALOG } from '../skills';
import { selectPack, selectedPackId } from '../state';
import { H, W, button, ground, panel, scenery, sky, text, vignette } from '../ui/widgets';

/** "Pick your quest": choose which problem bank this adventure draws from. */
export class QuestScene extends Phaser.Scene {
  constructor() {
    super('Quest');
  }

  create(): void {
    sky(this);
    scenery(this, 420);
    ground(this, 420);
    vignette(this);
    text(this, W / 2, 56, 'Pick your quest', 40, '#7cfc00');

    const n = QUEST_CATALOG.length;
    const cardW = 250;
    const gap = 30;
    const startX = W / 2 - ((n - 1) * (cardW + gap)) / 2;
    QUEST_CATALOG.forEach((q, i) => {
      const x = startX + i * (cardW + gap);
      const open = !!q.packId;
      const chosen = q.packId === selectedPackId();
      panel(this, x, 240, cardW, 200).setStrokeStyle(4, chosen ? 0xffe066 : 0x000000);
      text(this, x, 180, q.title, 26, open ? '#ffffff' : '#888888');
      text(this, x, 222, q.blurb, 16, open ? '#cccccc' : '#777777');
      button(
        this,
        x,
        290,
        open ? 'GO!' : 'Coming soon',
        () => {
          if (!q.packId) return;
          selectPack(q.packId);
          this.scene.start('Run', { packId: q.packId });
        },
        { width: 180, height: 48, color: 0xc0392b, disabled: !open, size: 20 },
      );
    });

    button(this, 100, H - 40, 'Back', () => this.scene.start('Village', {}), { width: 130, height: 40, color: 0x34495e, size: 16 });
  }
}
