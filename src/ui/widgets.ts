import Phaser from 'phaser';
import { game } from '../state';
import { xpForNextLevel } from '../content/progression';

export const W = 960;
export const H = 540;
export const FONT = '"Arial Black", "Arial Bold", Arial, sans-serif';

export function text(
  scene: Phaser.Scene,
  x: number,
  y: number,
  value: string,
  size = 20,
  color = '#ffffff',
): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, value, { fontFamily: FONT, fontSize: `${size}px`, color, stroke: '#000000', strokeThickness: Math.max(2, size / 6) })
    .setOrigin(0.5);
}

export interface ButtonOptions {
  width?: number;
  height?: number;
  color?: number;
  size?: number;
  disabled?: boolean;
}

/** A chunky blocky button. Returns the container so callers can move or destroy it. */
export function button(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onClick: () => void,
  opts: ButtonOptions = {},
): Phaser.GameObjects.Container {
  const w = opts.width ?? 220;
  const h = opts.height ?? 52;
  const base = opts.disabled ? 0x555555 : (opts.color ?? 0x6b8e23);
  const shade = Phaser.Display.Color.IntegerToColor(base).darken(30).color;
  const light = Phaser.Display.Color.IntegerToColor(base).lighten(15).color;

  const shadow = scene.add.rectangle(0, 5, w, h, shade).setStrokeStyle(3, 0x000000);
  const face = scene.add.rectangle(0, 0, w, h, base).setStrokeStyle(3, 0x000000);
  const label_ = text(scene, 0, 0, label, opts.size ?? 20, opts.disabled ? '#bbbbbb' : '#ffffff');
  const c = scene.add.container(x, y, [shadow, face, label_]);
  c.setSize(w, h + 5);

  if (!opts.disabled) {
    face.setInteractive({ useHandCursor: true });
    face.on('pointerover', () => face.setFillStyle(light));
    face.on('pointerout', () => {
      face.setFillStyle(base);
      face.y = 0;
      label_.y = 0;
    });
    face.on('pointerdown', () => {
      face.y = 3;
      label_.y = 3;
    });
    face.on('pointerup', () => {
      face.y = 0;
      label_.y = 0;
      onClick();
    });
  }
  return c;
}

/** A dark panel with a border, for menus and popups. */
export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number): Phaser.GameObjects.Rectangle {
  return scene.add.rectangle(x, y, w, h, 0x1d1f2b, 0.94).setStrokeStyle(4, 0x000000);
}

/** Top bar: name, level, XP bar, emeralds and blocks. */
export function hud(scene: Phaser.Scene): Phaser.GameObjects.Container {
  const s = game();
  const c = scene.add.container(0, 0);
  c.add(scene.add.rectangle(W / 2, 22, W, 44, 0x000000, 0.55));
  c.add(
    scene.add
      .text(14, 22, `${s.hero.name}  Lv ${s.hero.level}`, { fontFamily: FONT, fontSize: '18px', color: '#ffe066' })
      .setOrigin(0, 0.5),
  );
  const need = xpForNextLevel(s.hero.level);
  c.add(scene.add.rectangle(330, 22, 200, 16, 0x222222).setStrokeStyle(2, 0x000000));
  c.add(scene.add.rectangle(231, 22, Math.max(2, (198 * s.hero.xp) / need), 12, 0x7cfc00).setOrigin(0, 0.5));
  c.add(scene.add.text(330, 22, `XP ${s.hero.xp}/${need}`, { fontFamily: FONT, fontSize: '11px', color: '#ffffff' }).setOrigin(0.5));
  c.add(scene.add.image(720, 22, 'emerald').setScale(0.6));
  c.add(scene.add.text(740, 22, String(s.inventory.emeralds), { fontFamily: FONT, fontSize: '18px' }).setOrigin(0, 0.5));
  c.add(scene.add.image(830, 22, 'plank').setScale(0.55));
  c.add(scene.add.text(850, 22, String(s.inventory.blocks), { fontFamily: FONT, fontSize: '18px' }).setOrigin(0, 0.5));
  c.setDepth(100);
  return c;
}

/** Pop up a short floating message that drifts up and fades. */
export function floatText(scene: Phaser.Scene, x: number, y: number, value: string, color = '#ffffff', size = 26): void {
  const t = text(scene, x, y, value, size, color).setDepth(200);
  scene.tweens.add({ targets: t, y: y - 60, alpha: 0, duration: 1100, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
}

/** Tiled ground strip of grass on top of dirt. */
export function ground(scene: Phaser.Scene, y: number): void {
  for (let x = 0; x < W; x += 48) {
    scene.add.image(x, y, 'grass').setOrigin(0, 0);
    scene.add.image(x, y + 48, 'dirt').setOrigin(0, 0);
    scene.add.image(x, y + 96, 'dirt').setOrigin(0, 0);
    scene.add.image(x, y + 144, 'dirt').setOrigin(0, 0);
  }
}

/** Sky gradient with a few blocky clouds. */
export function sky(scene: Phaser.Scene, top = 0x6ec6ff, bottom = 0xbfe8ff): void {
  const g = scene.add.graphics();
  g.fillLinearGradient(0, 0, 0, H, [top, bottom]);
  g.fillRect(0, 0, W, H);
  g.fillStyle(0xffffff, 0.9);
  for (const [cx, cy, cw] of [[120, 90, 120], [420, 70, 160], [760, 110, 130]] as const) {
    g.fillRect(cx, cy, cw, 24);
    g.fillRect(cx + 20, cy - 16, cw - 50, 16);
  }
}
