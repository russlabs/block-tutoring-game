import Phaser from 'phaser';
import { OUTFITS, type Outfit } from '../content/outfits';

/** Pixel size used when turning the little character grids into textures. */
export const PX = 5;

/**
 * Character template, 8 × 16. Letters are looked up in a palette:
 * h hair, s skin, w eye white, p pupil, m mouth, t shirt, r trim, l pants, b boots, H headgear.
 */
const BODY = [
  'hhhhhhhh',
  'hhhhhhhh',
  'hssssssh',
  'swpsspws',
  'ssssssss',
  'sssmmsss',
  'ssssssss',
  'ssssssss',
  'tttttttt',
  'tttrrttt',
  'tttttttt',
  'stttttts',
  '.llllll.',
  '.llllll.',
  '.ll..ll.',
  '.bb..bb.',
];

type Palette = Record<string, number>;

const GINGER = [
  '...........o...o',
  '...........ooooo',
  'O..........okook',
  'O..........ooppo',
  '.O.ooOooOooooww.',
  '..oooOooOoooooo.',
  '..ooOooOoooooo..',
  '..ooooooooooo...',
  '..oo.oo...oo.oo.',
  '..ww.ww...ww.ww.',
];
const GINGER_PALETTE: Palette = { o: 0xf28c28, O: 0xc4621a, k: 0x1a1a1a, p: 0xff9fb0, w: 0xffffff };

function tweakColor(color: number, amount: number): number {
  const c = Phaser.Display.Color.IntegerToColor(color);
  return amount > 0 ? c.lighten(amount).color : c.darken(-amount).color;
}

function drawGrid(scene: Phaser.Scene, key: string, rows: string[], palette: Palette, px = PX, shade = true): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const g = scene.make.graphics({}, false);
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      let color = palette[ch];
      if (color === undefined) return;
      // Light top edges and dark bottom edges give the flat sprites some depth (skip eyes and mouths).
      if (!'wpmk'.includes(ch)) {
        const above = rows[y - 1]?.[x];
        const below = rows[y + 1]?.[x];
        if (shade && (above === undefined || above === '.')) color = tweakColor(color, 22);
        else if (shade && (below === undefined || below === '.' || below !== ch) && ch !== 'h') color = tweakColor(color, -28);
      }
      g.fillStyle(color, 1);
      g.fillRect(x * px, y * px, px, px);
    });
  });
  g.generateTexture(key, rows[0].length * px, rows.length * px);
  g.destroy();
}

function withHeadgear(rows: string[]): string[] {
  const out = [...rows];
  out[0] = 'HHHHHHHH';
  out[1] = 'HHHHHHHH';
  out[2] = 'HssssssH';
  return out;
}

/**
 * Per-outfit row overrides so every outfit looks like its own gear, not just a recolor.
 * Letters: H headgear, t shirt, r trim, k dark detail, a lamp light, w white.
 */
const OUTFIT_ROWS: Record<string, Record<number, string>> = {
  // Hard hat with a lamp, suspenders and a belt.
  miner: { 0: '.HHHHHH.', 1: 'HHHaaHHH', 2: 'HHHHHHHH', 8: 'trttttrt', 9: 'trttttrt', 10: 'trrrrrrt' },
  // Full helm with a visor slit, red plume, pauldrons and a red cross.
  knight: {
    0: '...rr...', 1: 'HHHrrHHH', 2: 'HHHHHHHH', 3: 'HkwpwpkH', 4: 'HHssssHH', 5: 'HHsmmsHH',
    8: 'HttttttH', 9: 'tttrrttt', 10: 'ttttrttt',
  },
  // Mask with an eye band, red headband and a scarf tail.
  ninja: {
    0: '.HHHHHH.', 1: 'rrrrrrrr', 2: 'HHHHHHHr', 3: 'swpsspws', 4: 'HHHHHHHH', 5: 'HHHHHHHH', 6: 'HHHHHHHH', 7: 'HHHHHHHH',
    9: 'tttrrttt', 10: 'tttttttt',
  },
  // Green hood and a creeper face on the chest.
  creeper: { 2: 'HssssssH', 3: 'HwpssspH', 4: 'HssssssH', 5: 'HssmmssH', 6: 'HssssssH', 8: 'ttkttktt', 9: 'tttkkttt', 10: 'ttkttktt' },
  // Spiky crown helm, shoulder plates and a gleaming chest.
  diamond: { 0: 'H.H..H.H', 1: 'HHHHHHHH', 2: 'HssssssH', 8: 'HttttttH', 9: 'tttwwttt', 10: 'ttwttwtt', 11: 'HttttttH' },
};

function outfitRows(o: Outfit): string[] {
  const base = o.head ? withHeadgear(BODY) : [...BODY];
  const out = [...base];
  for (const [row, value] of Object.entries(OUTFIT_ROWS[o.id] ?? {})) out[Number(row)] = value;
  return out;
}

export function heroTextureKey(outfitId: string): string {
  return `hero-${outfitId}`;
}

function makeHero(scene: Phaser.Scene, o: Outfit): void {
  const palette: Palette = {
    h: 0x4a2e1a,
    s: 0xe0a77a,
    w: 0xffffff,
    p: 0x4a3aa8,
    m: 0x8a4a3a,
    t: o.shirt,
    r: o.trim ?? o.shirt,
    l: o.pants,
    b: 0x5a5a5a,
    H: o.head ?? 0x4a2e1a,
    k: 0x1a1a1a,
    a: 0xfff7b0,
  };
  drawGrid(scene, heroTextureKey(o.id), outfitRows(o), palette);
}

/** Make every texture the game uses. Everything is drawn in code, so no asset files are needed. */
export function makeTextures(scene: Phaser.Scene): void {
  for (const o of OUTFITS) makeHero(scene, o);

  const zombieEyes = [...BODY];
  zombieEyes[3] = 'sppsspps';
  zombieEyes[5] = 'ssmmmmss';
  drawGrid(scene, 'zombie', zombieEyes, {
    h: 0x2f5e24, s: 0x5a9e46, p: 0x111111, m: 0x2f5e24, t: 0x2e9fa8, r: 0x2e9fa8, l: 0x3d3fa8, b: 0x2b2b55,
  });

  const skel = [...BODY];
  skel[3] = 'sppsspps';
  skel[5] = 'smmmmmms';
  skel[9] = 'trtrtrtr';
  skel[10] = 'rtrtrtrt';
  drawGrid(scene, 'skeleton', skel, {
    h: 0xcfcfcf, s: 0xd8d8d8, p: 0x222222, m: 0x555555, t: 0xc4c4c4, r: 0x6b6b6b, l: 0xb0b0b0, b: 0x8a8a8a,
  });

  drawGrid(scene, 'villager', [
    '..hhhh..', '.hhhhhh.', '.ssssss.', '.wpsspw.', '.ssnnss.', '.ssnnss.', '..ssss..', '..tttt..',
    '.tttttt.', 'tttttttt', 'tssssssst'.slice(0, 8), 'tttttttt', '.tttttt.', '.tttttt.', '.tt..tt.', '.bb..bb.',
  ], { h: 0x5a3a22, s: 0xc89a72, w: 0xffffff, p: 0x2f7d3a, n: 0xa7764f, t: 0x7a4f2a, b: 0x3a2a1a });

  // The ginger cat for GINGER ATTACK, side view facing right.
  drawGrid(scene, 'ginger', GINGER, GINGER_PALETTE);
  // Run frame 2 (legs swapped) and a stretched pounce frame with paws reaching forward.
  const gingerRun = [...GINGER];
  gingerRun[8] = '.oo....oo.oo...o';
  gingerRun[9] = '.ww....ww.ww...w';
  drawGrid(scene, 'ginger-run2', gingerRun, GINGER_PALETTE);
  const gingerPounce = [...GINGER];
  gingerPounce[8] = '.oo..........ooo';
  gingerPounce[9] = '.ww..........www';
  drawGrid(scene, 'ginger-pounce', gingerPounce, GINGER_PALETTE);

  // 16 × 16 blocks at 3 px.
  const block = (key: string, rows: string[], pal: Palette) => drawGrid(scene, key, rows, pal, 3, false);
  const n = (s: string) => s.repeat(16 / s.length);
  block('grass', [
    n('gG'), n('Gg'), n('gggG'), 'gddgggdgggdggdgg', ...Array.from({ length: 12 }, (_, i) => (i % 3 ? n('dDdd') : n('ddDd'))),
  ], { g: 0x5fae3e, G: 0x4a9632, d: 0x8a5a33, D: 0x6e4524 });
  block('dirt', Array.from({ length: 16 }, (_, i) => (i % 2 ? n('dDdd') : n('ddDd'))), { d: 0x8a5a33, D: 0x6e4524 });
  block('stone', Array.from({ length: 16 }, (_, i) => (i % 3 ? n('sSss') : n('ssSs'))), { s: 0x8c8c8c, S: 0x6f6f6f });
  block('plank', Array.from({ length: 16 }, (_, i) => (i % 4 === 3 ? n('P') : n('ppppppPp'))), { p: 0xb5884f, P: 0x8a6436 });
  block('tnt', [
    n('rrrR'), n('rRrr'), n('rrrR'), n('rRrr'),
    n('w'), 'wwbbbwbwwbwbbbww', 'wwwbwwbbwbwwbwww', 'wwwbwwbwbbwwbwww', 'wwwbwwbwwbwwbwww', n('w'),
    n('rrrR'), n('rRrr'), n('rrrR'), n('rRrr'), n('rrrR'), n('rRrr'),
  ], { r: 0xd23a2a, R: 0xa82a1e, w: 0xf2f2f2, b: 0x222222 });
  block('emerald', [
    '................', '......eeee......', '.....eEEEEe.....', '....eEeeeeEe....', '...eEeLLeeeEe...', '..eEeLLeeeeeEe..',
    '..eEeLeeeeeeEe..', '..eEeeeeeeeeEe..', '..eEeeeeeeeeEe..', '..eEeeeeeeeeEe..', '...eEeeeeeeEe...', '....eEeeeeEe....',
    '.....eEEEEe.....', '......eeee......', '................', '................',
  ], { e: 0x17a34a, E: 0x2fd46a, L: 0xb9ffd0 });
  block('heart', [
    '................', '..rrrr....rrrr..', '.rRRRRr..rRRRRr.', 'rRWWRRRrrRRRRRRr', 'rRWRRRRRRRRRRRRr', 'rRRRRRRRRRRRRRRr',
    'rRRRRRRRRRRRRRRr', '.rRRRRRRRRRRRRr.', '..rRRRRRRRRRRr..', '...rRRRRRRRRr...', '....rRRRRRRr....', '.....rRRRRr.....',
    '......rRRr......', '.......rr.......', '................', '................',
  ], { r: 0x6e1010, R: 0xe03030, W: 0xffc0c0 });
  block('heart-empty', [
    '................', '..rrrr....rrrr..', '.rkkkkr..rkkkkr.', 'rkkkkkkrrkkkkkkr', 'rkkkkkkkkkkkkkkr', 'rkkkkkkkkkkkkkkr',
    'rkkkkkkkkkkkkkkr', '.rkkkkkkkkkkkkr.', '..rkkkkkkkkkkr..', '...rkkkkkkkkr...', '....rkkkkkkr....', '.....rkkkkr.....',
    '......rkkr......', '.......rr.......', '................', '................',
  ], { r: 0x3a3a3a, k: 0x222222 });
  block('sword', [
    '..............ww', '.............wSw', '............wSw.', '...........wSw..', '..........wSw...', '.........wSw....',
    '........wSw.....', '.......wSw......', '..b...wSw.......', '..bb.wSw........', '...bbSw.........', '....bb..........',
    '...hbbb.........', '..hh..bb........', '.hh.............', 'hh..............',
  ], { w: 0xe8e8e8, S: 0xa8a8a8, b: 0x6b4a2a, h: 0x4a2e1a });

  const g = scene.make.graphics({}, false);
  g.fillStyle(0xffffff, 1);
  g.fillRect(0, 0, 8, 8);
  g.generateTexture('px', 8, 8);
  g.clear();

  // Soft blocky ground shadow for characters.
  g.fillStyle(0x000000, 0.18);
  g.fillRect(0, 4, 60, 8);
  g.fillStyle(0x000000, 0.22);
  g.fillRect(6, 0, 48, 16);
  g.generateTexture('shadow', 60, 16);
  g.clear();

  // Oak tree: trunk plus blocky leaf clusters.
  g.fillStyle(0x6e4524, 1);
  g.fillRect(28, 60, 16, 60);
  g.fillStyle(0x553416, 1);
  g.fillRect(28, 60, 4, 60);
  for (const [x, y, w, h] of [[0, 20, 72, 40], [10, 0, 52, 30], [4, 40, 64, 30]]) {
    g.fillStyle(0x3f8a2e, 1);
    g.fillRect(x, y, w, h);
    g.fillStyle(0x4fa83a, 1);
    g.fillRect(x + 4, y + 4, w / 2, 8);
    g.fillStyle(0x2f6e22, 1);
    g.fillRect(x, y + h - 8, w, 8);
  }
  g.generateTexture('tree', 72, 120);
  g.clear();

  // Torch.
  g.fillStyle(0x6b4a2a, 1);
  g.fillRect(4, 10, 6, 26);
  g.fillStyle(0xff8c1a, 1);
  g.fillRect(2, 0, 10, 12);
  g.fillStyle(0xffe066, 1);
  g.fillRect(5, 2, 4, 6);
  g.generateTexture('torch', 14, 36);
  g.clear();

  // Fence section.
  g.fillStyle(0x8a6436, 1);
  g.fillRect(0, 6, 8, 30);
  g.fillRect(40, 6, 8, 30);
  g.fillRect(0, 12, 48, 6);
  g.fillRect(0, 24, 48, 6);
  g.fillStyle(0x6e4e28, 1);
  g.fillRect(0, 16, 48, 2);
  g.fillRect(0, 28, 48, 2);
  g.generateTexture('fence', 48, 36);
  g.clear();

  // Pixel cloud and sun.
  g.fillStyle(0xffffff, 0.95);
  g.fillRect(0, 16, 120, 24);
  g.fillRect(20, 0, 70, 16);
  g.fillStyle(0xdbe9f7, 1);
  g.fillRect(0, 32, 120, 8);
  g.generateTexture('cloud', 120, 40);
  g.clear();
  g.fillStyle(0xfff3a0, 0.35);
  g.fillRect(0, 0, 96, 96);
  g.fillStyle(0xffe066, 1);
  g.fillRect(16, 16, 64, 64);
  g.fillStyle(0xfff3a0, 1);
  g.fillRect(24, 24, 48, 48);
  g.generateTexture('sun', 96, 96);
  g.destroy();
}

/** Re-make a hero texture after changing outfit colors at runtime (not needed yet, kept for later skins). */
export function refreshHero(scene: Phaser.Scene, outfitId: string): void {
  const o = OUTFITS.find((x) => x.id === outfitId);
  if (o) makeHero(scene, o);
}
