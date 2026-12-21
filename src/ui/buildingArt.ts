import Phaser from 'phaser';

const W_ = 150;
const H_ = 110;

/** Draw a stepped (blocky) roof as stacked rows, widest at the bottom. */
function roof(g: Phaser.GameObjects.Graphics, x: number, top: number, color: number, dark: number): void {
  const rows = 6;
  const rowH = 12;
  for (let i = 0; i < rows; i++) {
    const inset = i * 12;
    const w = W_ + 28 - inset * 2;
    const y = top - (i + 1) * rowH + 2;
    g.fillStyle(0x000000, 1);
    g.fillRect(x - w / 2 - 3, y - 3, w + 6, rowH + 3);
    g.fillStyle(i % 2 ? dark : color, 1);
    g.fillRect(x - w / 2, y, w, rowH);
    g.fillStyle(0xffffff, 0.14);
    g.fillRect(x - w / 2, y, w, 3);
  }
}

function window_(g: Phaser.GameObjects.Graphics, x: number, y: number, glow = false): void {
  g.fillStyle(0x000000, 1);
  g.fillRect(x - 2, y - 2, 30, 28);
  g.fillStyle(glow ? 0xffd45e : 0x9fd4ff, 1);
  g.fillRect(x, y, 26, 24);
  g.fillStyle(0xffffff, 0.45);
  g.fillRect(x + 3, y + 3, 8, 6);
  g.fillStyle(0x6e4524, 1);
  g.fillRect(x + 11, y, 4, 24);
  g.fillRect(x, y + 10, 26, 4);
}

function door(g: Phaser.GameObjects.Graphics, x: number, groundY: number): void {
  g.fillStyle(0x000000, 1);
  g.fillRect(x - 21, groundY - 56, 42, 56);
  g.fillStyle(0x5a3a1c, 1);
  g.fillRect(x - 18, groundY - 53, 36, 53);
  g.fillStyle(0x4a2e1a, 1);
  g.fillRect(x - 2, groundY - 53, 4, 53);
  g.fillStyle(0xffd45e, 1);
  g.fillRect(x + 8, groundY - 28, 5, 5);
}

function smoke(scene: Phaser.Scene, x: number, y: number, tint: number[], rate = 420): void {
  scene.add.particles(x, y, 'px', {
    frequency: rate,
    lifespan: 2200,
    speedY: { min: -34, max: -20 },
    speedX: { min: -6, max: 12 },
    scale: { start: 1.3, end: 3 },
    alpha: { start: 0.55, end: 0 },
    tint,
  }).setDepth(5);
}

/** Draw one village building (repaired or in ruins) centered on x, standing on groundY. */
export function drawBuildingArt(scene: Phaser.Scene, id: string, x: number, groundY: number, built: boolean): void {
  const left = x - W_ / 2;
  const top = groundY - H_;
  if (!built) {
    const g = scene.add.graphics();
    // Scorched foundation, broken wall stubs, scattered rubble.
    g.fillStyle(0x2a2420, 0.7);
    g.fillRect(left - 6, groundY - 8, W_ + 12, 8);
    for (const [dx, hh] of [[0, 3], [48, 1], [96, 2]]) {
      for (let i = 0; i < hh; i++) {
        scene.add.image(left + dx, groundY - 16 * (i + 1), 'stone').setOrigin(0, 0).setScale(1, 0.34).setTint(i === hh - 1 ? 0x777777 : 0xaaaaaa);
      }
    }
    g.fillStyle(0x3a2a1a, 1);
    g.fillRect(left + 20, groundY - 70, 60, 10);
    g.fillRect(left + 70, groundY - 40, 50, 10);
    g.fillStyle(0x151210, 1);
    g.fillRect(left + 20, groundY - 62, 14, 4);
    g.fillRect(left + 104, groundY - 38, 12, 4);
    g.fillStyle(0x6a6a6a, 1);
    for (const dx of [58, 82, 126, 140]) g.fillRect(left + dx, groundY - 7, 8, 6);
    smoke(scene, x - 10, groundY - 50, [0x555555, 0x777777, 0x333333], 600);
    return;
  }

  // Walls: plank texture with log corner posts.
  scene.add.tileSprite(left, top, W_, H_, 'plank').setOrigin(0, 0).setTileScale(1, 1);
  if (id === 'blacksmith') scene.add.tileSprite(left, top, W_, H_, 'stone').setOrigin(0, 0);
  const g = scene.add.graphics();
  g.fillStyle(0x3d2812, 1);
  g.fillRect(left - 3, top, 10, H_);
  g.fillRect(left + W_ - 7, top, 10, H_);
  g.fillStyle(0x000000, 0.25);
  g.fillRect(left, groundY - 6, W_, 6);
  g.lineStyle(3, 0x000000);
  g.strokeRect(left, top, W_, H_);

  const roofs: Record<string, [number, number]> = {
    house: [0xb5432b, 0x9a3722],
    trader: [0x3f7bc4, 0x3567a8],
    blacksmith: [0x5a5a5a, 0x474747],
    tntWorkshop: [0xc0392b, 0x962c20],
  };
  const [rc, rd] = roofs[id] ?? [0x7a3e1d, 0x62311a];
  roof(g, x, top, rc, rd);

  door(g, x, groundY);
  window_(g, left + 14, top + 22, id === 'house');
  window_(g, left + W_ - 40, top + 22, id === 'house');

  if (id === 'house') {
    // Chimney with smoke, flower box.
    g.fillStyle(0x000000, 1);
    g.fillRect(left + W_ - 50, top - 80, 24, 44);
    g.fillStyle(0x8c8c8c, 1);
    g.fillRect(left + W_ - 47, top - 77, 18, 38);
    smoke(scene, left + W_ - 38, top - 82, [0xdddddd, 0xbbbbbb]);
    g.fillStyle(0x6e4524, 1);
    g.fillRect(left + 12, top + 50, 30, 8);
    g.fillStyle(0xff5577, 1);
    for (const dx of [14, 24, 34]) g.fillRect(left + dx, top + 44, 6, 6);
  } else if (id === 'trader') {
    // Striped awning and an emerald sign.
    for (let i = 0; i < 10; i++) {
      g.fillStyle(i % 2 ? 0xf2f2f2 : 0xd23a2a, 1);
      g.fillRect(left - 6 + i * 16, top + 64, 16, 14);
    }
    g.lineStyle(2, 0x000000);
    g.strokeRect(left - 6, top + 64, 160, 14);
    scene.add.image(x, top + 36, 'emerald').setScale(0.9);
  } else if (id === 'blacksmith') {
    // Forge glow, chimney with dark smoke, sword rack.
    g.fillStyle(0x000000, 1);
    g.fillRect(left + 18, top - 70, 26, 40);
    g.fillStyle(0x6a6a6a, 1);
    g.fillRect(left + 21, top - 67, 20, 34);
    smoke(scene, left + 31, top - 72, [0x444444, 0x666666, 0x222222], 300);
    scene.add.tileSprite(left + W_ + 8, groundY - 34, 44, 34, 'stone').setOrigin(0, 0).setTint(0x888888);
    g.lineStyle(3, 0x000000);
    g.strokeRect(left + W_ + 8, groundY - 34, 44, 34);
    const glow = scene.add.rectangle(left + W_ + 30, groundY - 14, 22, 14, 0xff7a1a).setStrokeStyle(2, 0x000000);
    scene.tweens.add({ targets: glow, alpha: 0.6, yoyo: true, repeat: -1, duration: 260 });
    scene.add.image(left + W_ - 26, groundY - 70, 'sword').setScale(0.6);
  } else if (id === 'tntWorkshop') {
    // Stacked TNT crates and a warning stripe.
    scene.add.image(left - 28, groundY - 24, 'tnt').setScale(0.75);
    scene.add.image(left - 28, groundY - 52, 'tnt').setScale(0.75);
    scene.add.image(left - 4, groundY - 24, 'tnt').setScale(0.75);
    for (let i = 0; i < 10; i++) {
      g.fillStyle(i % 2 ? 0x222222 : 0xffd45e, 1);
      g.fillRect(left + i * 15, top + 78, 15, 8);
    }
    smoke(scene, left + W_ - 30, top - 40, [0x777777, 0x999999], 700);
  }
}

/** A burst of dust and wood chips for when a building is repaired. */
export function repairBurst(scene: Phaser.Scene, x: number, y: number): void {
  const e = scene.add.particles(x, y, 'px', {
    emitting: false,
    speed: { min: 80, max: 320 },
    angle: { min: 200, max: 340 },
    gravityY: 600,
    lifespan: 900,
    scale: { start: 1.6, end: 0.3 },
    tint: [0xb5884f, 0x8a6436, 0xffffff, 0xffe066],
  }).setDepth(150);
  e.explode(50);
  scene.time.delayedCall(1200, () => e.destroy());
}
