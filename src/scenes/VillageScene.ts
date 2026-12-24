import Phaser from 'phaser';
import { BUILDINGS, type Building } from '../content/buildings';
import { OUTFITS } from '../content/outfits';
import { exportSave, importSave } from '../save/storage';
import { game, hasBuilding, persist, replaceSave } from '../state';
import { drawBuildingArt, repairBurst } from '../ui/buildingArt';
import { HERO_SCALE, heroTextureKey } from '../ui/textures';
import { H, W, button, floatText, ground, hud, panel, scenery, shadow, sky, text, vignette } from '../ui/widgets';

const GROUND_Y = 400;
const SLOTS: Record<string, number> = { house: 120, trader: 330, blacksmith: 630, tntWorkshop: 845 };

export class VillageScene extends Phaser.Scene {
  private popup: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('Village');
  }

  create(data: { fresh?: boolean; message?: string; repaired?: string } = {}): void {
    this.popup = null;
    sky(this);
    scenery(this, GROUND_Y, []);
    ground(this, GROUND_Y);
    this.add.image(730, GROUND_Y, 'fence').setOrigin(0.5, 1);
    for (const tx of [405, 555]) {
      const t = this.add.image(tx, GROUND_Y, 'torch').setOrigin(0.5, 1);
      this.tweens.add({ targets: t, alpha: 0.85, yoyo: true, repeat: -1, duration: 250 + (tx % 7) * 20 });
    }
    shadow(this, 480, GROUND_Y);
    for (const b of BUILDINGS) this.drawBuilding(b);

    const s = game();
    const hero = this.add.image(480, GROUND_Y, heroTextureKey(s.hero.outfit)).setOrigin(0.5, 1).setScale(HERO_SCALE);
    this.tweens.add({ targets: hero, scaleY: 1.03 * HERO_SCALE, yoyo: true, repeat: -1, duration: 800 });
    text(this, 480, GROUND_Y - 96, s.hero.name, 16, '#ffe066');

    vignette(this);
    hud(this);
    if (s.badges.length) {
      const names = s.badges.map((b) => b.replace('times-', '×')).join('  ');
      this.add.text(14, 52, `Badges: ${names}`, { fontFamily: 'monospace', fontSize: '14px', color: '#ffe066', backgroundColor: '#00000080', padding: { x: 6, y: 3 } });
    }

    button(this, 480, 470, '⚔  ADVENTURE!', () => this.scene.start('Quest', {}), { width: 260, height: 60, color: 0xc0392b, size: 24 });
    button(this, 150, 470, 'Outfits', () => this.outfitShop(), { width: 160, color: 0x8e44ad, disabled: !hasBuilding('trader') });
    button(this, 790, 470, 'Parent View', () => this.scene.start('Parent', {}), { width: 170, color: 0x34495e, size: 17 });
    button(this, 790, 520, 'Save File', () => this.saveMenu(), { width: 170, height: 36, color: 0x8a6436, size: 15 });

    if (data.fresh) {
      this.message(
        `Welcome, ${s.hero.name}!`,
        'Mobs wrecked the village. Go on adventures, beat mobs by solving problems, and bring back blocks to rebuild. Click a building to repair it.',
      );
    } else if (data.message) {
      if (data.repaired) {
        repairBurst(this, SLOTS[data.repaired], GROUND_Y - 50);
        this.cameras.main.flash(160, 255, 240, 200);
      }
      floatText(this, 480, 200, data.message, '#ffe066', 28);
    }
  }

  private drawBuilding(b: Building): void {
    const x = SLOTS[b.id];
    const built = hasBuilding(b.id);
    const w = 150;
    const h = 110;
    const top = GROUND_Y - h;
    drawBuildingArt(this, b.id, x, GROUND_Y, built);
    if (built && (b.id === 'house' || b.id === 'trader')) {
      const left = x - w / 2;
      const v = this.add.image(left + w + 28, GROUND_Y, 'villager').setOrigin(0.5, 1).setScale(0.9 * HERO_SCALE);
      shadow(this, v.x, GROUND_Y);
      this.tweens.add({ targets: v, y: GROUND_Y - 6, yoyo: true, repeat: -1, duration: 500 + Math.random() * 400 });
    }

    const label = built ? b.name : `${b.name}\n(broken)`;
    text(this, x, built ? top - 100 : GROUND_Y + 22, label, 14, built ? '#ffffff' : '#ffb0b0').setAlign('center');

    const hit = this.add.rectangle(x, GROUND_Y - h / 2 - 20, w + 20, h + 60, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    hit.on('pointerup', () => this.buildingPopup(b));
  }

  private closePopup(): void {
    this.popup?.destroy();
    this.popup = null;
  }

  private openPopup(w: number, h: number): Phaser.GameObjects.Container {
    this.closePopup();
    const c = this.add.container(0, 0).setDepth(300);
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.5).setInteractive();
    c.add([dim, panel(this, W / 2, H / 2, w, h)]);
    this.popup = c;
    return c;
  }

  private message(title: string, body: string): void {
    const c = this.openPopup(600, 260);
    c.add(text(this, W / 2, H / 2 - 80, title, 28, '#ffe066'));
    c.add(
      this.add
        .text(W / 2, H / 2 - 10, body, { fontFamily: 'Arial', fontSize: '19px', color: '#ffffff', align: 'center', wordWrap: { width: 540 } })
        .setOrigin(0.5),
    );
    c.add(button(this, W / 2, H / 2 + 85, "Let's go!", () => this.closePopup(), { width: 180 }));
  }

  private buildingPopup(b: Building): void {
    if (this.popup) return;
    const s = game();
    if (hasBuilding(b.id)) {
      if (b.id === 'trader') return this.outfitShop();
      const c = this.openPopup(520, 220);
      c.add(text(this, W / 2, H / 2 - 60, b.name, 26, '#ffe066'));
      c.add(text(this, W / 2, H / 2 - 10, b.perk, 16));
      c.add(button(this, W / 2, H / 2 + 60, 'Nice!', () => this.closePopup(), { width: 160 }));
      return;
    }
    const c = this.openPopup(560, 260);
    const can = s.inventory.blocks >= b.cost;
    c.add(text(this, W / 2, H / 2 - 90, `Repair the ${b.name}?`, 24, '#ffe066'));
    c.add(text(this, W / 2, H / 2 - 40, b.perk, 16));
    c.add(text(this, W / 2, H / 2 + 5, `Costs ${b.cost} blocks. You have ${s.inventory.blocks}.`, 18, can ? '#7cfc00' : '#ff8080'));
    c.add(
      button(this, W / 2 - 100, H / 2 + 75, 'Repair!', () => {
        s.inventory.blocks -= b.cost;
        s.village.buildings[b.id] = 1;
        persist();
        this.scene.restart({ message: `${b.name} repaired!`, repaired: b.id });
      }, { width: 170, disabled: !can }),
    );
    c.add(button(this, W / 2 + 100, H / 2 + 75, can ? 'Not yet' : 'Go get blocks', () => this.closePopup(), { width: 170, color: 0x777777, size: 16 }));
  }

  private outfitShop(): void {
    const s = game();
    const c = this.openPopup(820, 420);
    c.add(text(this, W / 2, 90, 'Villager Trader: Outfits', 26, '#ffe066'));
    OUTFITS.forEach((o, i) => {
      const x = 170 + (i % 3) * 310;
      const y = 175 + Math.floor(i / 3) * 170;
      const owned = s.hero.unlockedOutfits.includes(o.id);
      const wearing = s.hero.outfit === o.id;
      const preview = this.add.image(x - 90, y + 50, heroTextureKey(o.id)).setOrigin(0.5, 1).setScale(HERO_SCALE);
      this.tweens.add({ targets: preview, scaleY: 1.04, yoyo: true, repeat: -1, duration: 700 + i * 60 });
      c.add(preview);
      c.add(text(this, x + 20, y - 10, o.name, 16));
      let label: string;
      let onClick: () => void;
      let disabled = false;
      if (wearing) {
        label = 'Wearing';
        disabled = true;
        onClick = () => {};
      } else if (owned) {
        label = 'Wear';
        onClick = () => {
          s.hero.outfit = o.id;
          persist();
          this.scene.restart({});
        };
      } else {
        label = `${o.price} emeralds`;
        disabled = s.inventory.emeralds < o.price;
        onClick = () => {
          s.inventory.emeralds -= o.price;
          s.hero.unlockedOutfits.push(o.id);
          s.hero.outfit = o.id;
          persist();
          this.scene.restart({ message: `New outfit: ${o.name}!` });
        };
      }
      c.add(button(this, x + 20, y + 30, label, onClick, { width: 150, height: 40, size: 15, color: 0x2e9e3e, disabled }));
    });
    c.add(button(this, W / 2, 485, 'Close', () => this.closePopup(), { width: 150, height: 40, color: 0x777777 }));
  }

  private saveMenu(): void {
    const s = game();
    const c = this.openPopup(560, 280);
    c.add(text(this, W / 2, H / 2 - 100, 'Save File', 26, '#ffe066'));
    c.add(text(this, W / 2, H / 2 - 60, 'The game saves by itself after every adventure.', 15, '#cccccc'));
    c.add(text(this, W / 2, H / 2 - 35, 'Download a copy to keep it safe or move it to another PC.', 15, '#cccccc'));
    c.add(button(this, W / 2 - 130, H / 2 + 20, 'Download', () => exportSave(s), { width: 200, color: 0x2e9e3e }));
    c.add(
      button(this, W / 2 + 130, H / 2 + 20, 'Load File', async () => {
        try {
          const loaded = await importSave();
          if (loaded) {
            replaceSave(loaded);
            this.scene.restart({ message: `Loaded ${loaded.hero.name}!` });
          }
        } catch (e) {
          c.add(text(this, W / 2, H / 2 + 70, (e as Error).message, 15, '#ff8080'));
        }
      }, { width: 200, color: 0x3d7dd8 }),
    );
    c.add(button(this, W / 2, H / 2 + 100, 'Close', () => this.closePopup(), { width: 150, height: 40, color: 0x777777 }));
  }
}
