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

function drawGrid(scene: Phaser.Scene, key: string, rows: string[], palette: Palette, px = PX): void {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const g = scene.make.graphics({}, false);
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const color = palette[ch];
      if (color === undefined) return;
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
  };
  drawGrid(scene, heroTextureKey(o.id), o.head ? withHeadgear(BODY) : BODY, palette);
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
  drawGrid(scene, 'ginger', [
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
  ], { o: 0xf28c28, O: 0xc4621a, k: 0x1a1a1a, p: 0xff9fb0, w: 0xffffff });

  // 16 × 16 blocks at 3 px.
  const block = (key: string, rows: string[], pal: Palette) => drawGrid(scene, key, rows, pal, 3);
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
  g.destroy();
}

/** Re-make a hero texture after changing outfit colors at runtime (not needed yet, kept for later skins). */
export function refreshHero(scene: Phaser.Scene, outfitId: string): void {
  const o = OUTFITS.find((x) => x.id === outfitId);
  if (o) makeHero(scene, o);
}
