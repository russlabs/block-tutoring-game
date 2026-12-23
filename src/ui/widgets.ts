import Phaser from 'phaser';
import { game } from '../state';
import { xpForNextLevel } from '../content/progression';

export const W = 960;
export const H = 540;
/** The canvas is drawn at this multiple of the logical W x H so everything stays crisp on big/hi-DPI screens. */
export const RENDER_SCALE = 2;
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
  const bevelTop = scene.add.rectangle(0, -h / 2 + 5, w - 6, 4, 0xffffff, opts.disabled ? 0.08 : 0.28);
  const bevelBottom = scene.add.rectangle(0, h / 2 - 5, w - 6, 4, 0x000000, 0.22);
  const c = scene.add.container(x, y, [shadow, face, bevelTop, bevelBottom, label_]);
  c.setSize(w, h + 5);

  if (!opts.disabled) {
    face.setInteractive({ useHandCursor: true });
    face.on('pointerover', () => face.setFillStyle(light));
    face.on('pointerout', () => {
      face.setFillStyle(base);
      face.y = 0;
      bevelTop.y = -h / 2 + 5;
      bevelBottom.y = h / 2 - 5;
      label_.y = 0;
    });
    face.on('pointerdown', () => {
      face.y = 3;
      bevelTop.y = -h / 2 + 8;
      bevelBottom.y = h / 2 - 2;
      label_.y = 3;
    });
    face.on('pointerup', () => {
      face.y = 0;
      bevelTop.y = -h / 2 + 5;
      bevelBottom.y = h / 2 - 5;
      label_.y = 0;
      onClick();
    });
  }
  return c;
}

/** A dark panel with a border, for menus and popups. */
export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number): Phaser.GameObjects.Rectangle {
  return scene.add.rectangle(x, y, w, h, 0x1d1f2b, 0.96).setStrokeStyle(4, 0x000000);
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

/** Tiled ground strip of grass on top of dirt, with a few grass tufts. */
export function ground(scene: Phaser.Scene, y: number): void {
  for (let x = 0; x < W; x += 48) {
    scene.add.image(x, y, 'grass').setOrigin(0, 0);
    scene.add.image(x, y + 48, 'dirt').setOrigin(0, 0);
    scene.add.image(x, y + 96, 'dirt').setOrigin(0, 0);
    scene.add.image(x, y + 144, 'dirt').setOrigin(0, 0);
  }
  const g = scene.add.graphics();
  // Darker band under the grass, and little tufts sticking up.
  g.fillStyle(0x000000, 0.18);
  g.fillRect(0, y + 48, W, 6);
  g.fillStyle(0x4a9632, 1);
  for (let x = 14; x < W; x += 58 + ((x * 7) % 31)) g.fillRect(x, y - 6, 4, 6);
  g.fillStyle(0x6fc24a, 1);
  for (let x = 40; x < W; x += 73 + ((x * 5) % 23)) g.fillRect(x, y - 4, 4, 4);
}

/** Layered blocky hills and trees behind the action. Pass the ground line. */
export function scenery(scene: Phaser.Scene, groundY: number, treeXs: number[] = [90, 330, 610, 880]): void {
  const g = scene.add.graphics();
  const layer = (color: number, base: number, step: number, amp: number, seed: number) => {
    g.fillStyle(color, 1);
    for (let x = -20; x < W + step; x += step) {
      const h = base + ((Math.sin(x * 0.013 + seed) + Math.sin(x * 0.031 + seed * 2)) * amp) / 2;
      g.fillRect(x, groundY - h, step, h + 4);
    }
  };
  layer(0x9ccf8a, 120, 40, 32, 1);
  layer(0x7fb069, 80, 32, 22, 4);
  treeXs.forEach((x, i) => scene.add.image(x, groundY + 4, 'tree').setOrigin(0.5, 1).setScale(0.75 + (i % 3) * 0.12));
}

/** Sky gradient, sun, and clouds that drift slowly across. */
export function sky(scene: Phaser.Scene, top = 0x6ec6ff, bottom = 0xbfe8ff): void {
  const g = scene.add.graphics();
  g.fillLinearGradient(0, 0, 0, H, [top, bottom]);
  g.fillRect(0, 0, W, H);
  scene.add.image(870, 160, 'sun').setAlpha(0.95);
  for (const [cx, cy, sc, speed] of [[120, 90, 1, 60000], [420, 66, 1.3, 90000], [760, 150, 0.9, 70000]] as const) {
    const c = scene.add.image(cx, cy, 'cloud').setScale(sc).setAlpha(0.95);
    scene.tweens.add({ targets: c, x: cx + W, duration: speed * (1 - cx / (2 * W)), onComplete: () => c.setX(-100) });
    scene.tweens.add({ targets: c, x: { from: -100, to: W + 100 }, delay: speed * (1 - cx / (2 * W)), duration: speed, repeat: -1 });
  }
}

/** A character shadow on the ground, centered on x. */
export function shadow(scene: Phaser.Scene, x: number, y: number, scale = 1): Phaser.GameObjects.Image {
  return scene.add.image(x, y - 2, 'shadow').setScale(scale).setDepth(1);
}

/** Dim the screen edges slightly so the middle pops. */
export function vignette(scene: Phaser.Scene): void {
  const g = scene.add.graphics().setDepth(95);
  for (let i = 0; i < 10; i++) {
    g.lineStyle(6, 0x000000, 0.035 * (1 - i / 10));
    g.strokeRect(i * 6 - 3, i * 6 - 3, W - i * 12 + 6, H - i * 12 + 6);
  }
}
