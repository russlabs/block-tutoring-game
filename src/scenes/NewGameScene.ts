import Phaser from 'phaser';
import { hasSave, startNewGame } from '../state';
import { HERO_SCALE, heroTextureKey } from '../ui/textures';
import { W, button, ground, panel, sky, text } from '../ui/widgets';

const MAX_NAME = 12;

export class NewGameScene extends Phaser.Scene {
  private name = '';
  private nameText!: Phaser.GameObjects.Text;
  private cursor!: Phaser.GameObjects.Text;

  constructor() {
    super('NewGame');
  }

  create(): void {
    this.name = '';
    sky(this);
    ground(this, 420);
    const hero = this.add.image(W / 2, 420, heroTextureKey('default')).setOrigin(0.5, 1).setScale(1.2 * HERO_SCALE);
    this.tweens.add({ targets: hero, scaleY: 1.24 * HERO_SCALE, yoyo: true, repeat: -1, duration: 700 });

    panel(this, W / 2, 190, 620, 250);
    text(this, W / 2, 100, 'Name your hero!', 34, '#ffe066');
    text(this, W / 2, 140, 'Type on the keyboard, then press Enter', 16, '#cccccc');
    this.add.rectangle(W / 2, 200, 420, 60, 0x000000).setStrokeStyle(3, 0x7cfc00);
    this.nameText = text(this, W / 2, 200, '', 32);
    this.cursor = text(this, W / 2, 200, '_', 32, '#7cfc00');
    this.time.addEvent({ delay: 450, loop: true, callback: () => this.cursor.setVisible(!this.cursor.visible) });

    button(this, W / 2 + 130, 275, 'Start!', () => this.start(), { width: 160, color: 0x2e9e3e });
    button(this, W / 2 - 130, 275, 'Back', () => this.scene.start('Title', {}), { width: 160, color: 0x777777 });
    if (hasSave()) text(this, W / 2, 330, 'Starting a new game replaces the saved hero on this computer.', 14, '#ffb0b0');

    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter') return this.start();
      if (e.key === 'Backspace') this.name = this.name.slice(0, -1);
      else if (/^[a-zA-Z0-9 _-]$/.test(e.key) && this.name.length < MAX_NAME) this.name += e.key;
      this.refresh();
    });
    this.refresh();
  }

  private refresh(): void {
    this.nameText.setText(this.name);
    this.cursor.x = W / 2 + this.nameText.width / 2 + 10;
  }

  private start(): void {
    if (!this.name.trim()) {
      this.cameras.main.shake(150, 0.004);
      return;
    }
    startNewGame(this.name);
    this.scene.start('Village', { fresh: true });
  }
}
