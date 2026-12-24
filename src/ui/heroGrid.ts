/**
 * Hero pixel grids, 16 × 32 cells (twice the detail of the mobs). No Phaser here so tests can import it.
 *
 * Letters: h/j/H hair (base, light, dark), n brow, s/S skin (base, shade), e eye white, i iris, p pupil,
 * m mouth, t/u/T shirt (base, light, dark), r/R trim (base, dark), l/L pants (base, dark), b/B boots,
 * g/q/G headgear (base, light, dark), k black detail, w white, a lamp light, y buckle.
 */
export const HERO_W = 16;
export const HERO_H = 32;

const HEAD = [
  '..hhhhhhhhhhhh..',
  '.hjjhhhhhhhhhhh.',
  'hjhhhhhhhhhhhhHh',
  'hhhhHhhhhhhhhhHh',
  'hhhhhhhhhhhhhhhh',
  'hhsssssssssssshh',
  'hsssnnnssnnnsssh',
  'ssseeiissiieesss',
  'ssseppissippesss',
  'sssssssSSsssssss',
  'ssssssssssssssss',
  'sssssmmmmmmsssss',
  'sSSSSSSSSSSSSSSs',
  '....SSSSSSSS....',
];

/** Arm columns (4 each side) around an 8 cell wide torso. */
const row = (left: string, torso: string, right: string) => left + torso + right;
const SLEEVE = ['uttT', 'TttT'];
const FOREARM = ['sssS', 'Ssss'];

const BODY: string[] = [];
BODY.push(
  row(SLEEVE[0], 'ttSSSStt', SLEEVE[1]),
  row(SLEEVE[0], 'tttttttt', SLEEVE[1]),
  row(SLEEVE[0], 'tttttttt', SLEEVE[1]),
  row(SLEEVE[0], 'tttttttt', SLEEVE[1]),
  row(FOREARM[0], 'tttttttt', FOREARM[1]),
  row(FOREARM[0], 'tttttttt', FOREARM[1]),
  row(FOREARM[0], 'tttttttt', FOREARM[1]),
  row(FOREARM[0], 'tttttttt', FOREARM[1]),
  row(FOREARM[0], 'kkkyykkk', FOREARM[1]),
  row(FOREARM[0], 'TTTTTTTT', FOREARM[1]),
);

const LEGS = [
  '....LLLLLLLL....',
  '....lllLLlll....',
  '....lllLLlll....',
  '....lllLLlll....',
  '....lllLLlll....',
  '...bbbbBBbbbb...',
  '...bbbbBBbbbb...',
  '...KKKKKKKKKK...',
];

const BASE = [...HEAD, ...BODY, ...LEGS];

/** A patch row of spaces keeps the base cell; any other character replaces it. */
const pad = (s: string) => s.padEnd(HERO_W, ' ');
const sp = (n: number) => ' '.repeat(n);
const arms = (l: string, r: string) => l + sp(8) + r;

const gorget = '  ' + 'q' + 'g'.repeat(9) + 'GG' + '  ';
const SPIKES = 'g  g  gggg  g  g'.replace(/ /g, '.');

const PATCHES: Record<string, Record<number, string>> = {
  default: {},
  // Hard hat with a headlamp, brim, suspenders and a belt.
  miner: {
    0: '...qqqqqqqqqq...', 1: '..qggggaagggggG.', 2: '.ggggggaaggggGG.', 3: 'GGGGGGGGGGGGGGGG',
    15: pad(sp(5) + 'r' + sp(4) + 'r'), 16: pad(sp(5) + 'r' + sp(4) + 'r'), 17: pad(sp(5) + 'r' + sp(4) + 'r'),
    18: pad(sp(5) + 'r' + sp(4) + 'r'), 19: pad(sp(5) + 'r' + sp(4) + 'r'), 20: pad(sp(5) + 'r' + sp(4) + 'r'),
    21: pad(sp(5) + 'r' + sp(4) + 'r'), 22: pad(sp(4) + 'rrrrrrrr'),
  },
  // Great helm with a plume, visor, cheek plates, pauldrons and a red cross.
  knight: {
    0: '......rrrr......', 1: '.qggggrrgggggGG.', 2: 'qgggggrrggggggGG', 3: 'qggggggggggggggG',
    4: 'qggggggggggggggG', 5: 'qggggggggggggggG', 6: 'GGGGGGGGGGGGGGGG',
    7: 'ggg' + sp(4) + 'gg' + sp(4) + 'ggg', 8: 'ggg' + sp(4) + 'gg' + sp(4) + 'ggg',
    9: 'gggg' + sp(3) + 'gg' + sp(3) + 'gggg', 10: 'ggggg' + sp(2) + 'gg' + sp(2) + 'ggggg',
    11: 'gggggg' + sp(4) + 'gggggg', 12: 'GGGGGGGGGGGGGGGG', 13: '  qgggggggggGG  ',
    14: arms('qggG', 'GggG'), 15: pad('qggG' + sp(3) + 'rr' + sp(3) + 'GggG'), 16: pad('qggG' + sp(3) + 'rr' + sp(3) + 'GggG'),
    17: pad(sp(5) + 'rrrrrr'), 18: pad(sp(5) + 'rrrrrr'), 19: pad(sp(7) + 'rr'), 20: pad(sp(7) + 'rr'),
  },
  // Hood and mask with only an eye band showing, red headband, scarf, straps and gloves.
  ninja: {
    0: '..gggggggggggg..', 1: '.gqqgggggggggGg.', 2: 'gqgggggggggggggG', 3: 'gggggggggggggggG',
    4: 'rrrrrrrrrrrrrrrr', 5: 'RRRRRRRRRRRRRRRR', 6: 'gggggggggggggggg',
    7: 'gg' + sp(12) + 'gg', 8: 'gg' + sp(12) + 'gg', 9: 'gggggggggggggggg', 10: 'gggggggggggggggg',
    11: 'gggggggggggggggg', 12: 'GGGGGGGGGGGGGGGG', 13: '..rrrrrrrrrrRR..',
    14: pad(sp(4) + 'gg' + sp(4) + 'gg'),
    15: pad(sp(5) + 'r'), 16: pad(sp(6) + 'r'), 17: pad(sp(7) + 'r'), 18: pad(sp(8) + 'r'), 19: pad(sp(9) + 'r'), 20: pad(sp(10) + 'r'),
  },
  // Green hood with strings, and a creeper face on the chest.
  creeper: {
    0: '...gggggggggg...', 1: '.gqqqgggggggggG.', 2: 'gqgggggggggggggG', 3: 'ggggggggggggggGG', 4: 'GGGGGGGGGGGGGGGG',
    5: 'gg' + sp(12) + 'gg', 6: 'gg' + sp(12) + 'gg', 7: 'gg' + sp(12) + 'gg', 8: 'gg' + sp(12) + 'gg',
    9: 'gg' + sp(12) + 'gg', 10: 'gg' + sp(12) + 'gg', 11: 'gg' + sp(12) + 'gg', 12: 'gg' + sp(12) + 'gg',
    13: '..gggggggggggg..', 14: pad(sp(4) + 'gg' + sp(4) + 'gg'),
    15: pad(sp(6) + 'w' + sp(2) + 'w'), 16: pad(sp(5) + 'kk' + sp(2) + 'kk'), 17: pad(sp(5) + 'kk' + sp(2) + 'kk'),
    18: pad(sp(7) + 'kk'), 19: pad(sp(6) + 'kkkk'), 20: pad(sp(5) + 'kk' + sp(2) + 'kk'), 21: pad(sp(5) + 'kk' + sp(2) + 'kk'),
  },
  // Spiked crown helm, side guards, gleaming chest gem, gauntlets and knee plates.
  diamond: {
    0: SPIKES, 1: 'qqggggggggggggGG', 2: 'qgggggggggggggGG', 3: 'qggggggggggggggG', 4: 'GGGGGGGGGGGGGGGG',
    5: 'qg' + sp(12) + 'gG', 6: 'qg' + sp(12) + 'gG', 7: 'qg' + sp(12) + 'gG', 8: 'qg' + sp(12) + 'gG',
    9: 'qg' + sp(12) + 'gG', 10: 'qg' + sp(12) + 'gG', 11: 'qg' + sp(12) + 'gG', 13: gorget,
    14: arms('qggG', 'GggG'), 15: arms('qggG', 'GggG'), 16: pad('qggG' + sp(3) + 'ww' + sp(3) + 'GggG'),
    17: pad(sp(6) + 'wwww'), 18: pad(sp(6) + 'wwww'), 19: pad(sp(7) + 'ww'),
    20: arms('qggG', 'GggG'), 21: arms('qggG', 'GggG'), 22: pad('qggG' + 'GGGwwGGG' + 'GggG'), 23: arms('qggG', 'GggG'),
    26: pad(sp(4) + 'qggGqggG'), 27: pad(sp(4) + 'qggGqggG'),
  },
};
// The ninja forearms are black gloves wrapped in red.
Object.assign(PATCHES.ninja, {
  18: 'uttT' + sp(4) + 'r' + sp(3) + 'TttT', 19: 'uttT' + sp(5) + 'r' + sp(2) + 'TttT', 20: 'uttT' + sp(6) + 'r' + sp(1) + 'TttT', 21: 'uttT' + sp(8) + 'TttT',
  22: 'rrrR' + sp(8) + 'Rrrr', 23: 'rrrR' + sp(8) + 'Rrrr',
});

function applyPatch(patch: Record<number, string>): string[] {
  return BASE.map((baseRow, y) => {
    const p = patch[y];
    if (!p) return baseRow;
    return [...baseRow].map((c, x) => (p[x] && p[x] !== ' ' ? p[x] : c)).join('');
  });
}

/** The finished grid for an outfit id (unknown ids get the default look). */
export function heroRows(outfitId: string): string[] {
  return applyPatch(PATCHES[outfitId] ?? {});
}

const ribs = (even: boolean) => (even ? 'TtTtTtTt' : 'ttttTTtt');

const MOB_PATCHES: Record<string, Record<number, string>> = {
  // Green head with dark empty eye sockets, torn teal shirt, blue pants.
  zombie: {
    5: 'ssssssssssssssss', 6: 'ssssnnnssnnnssss', 7: 'sssppppssppppsss', 8: 'sssppppssppppsss', 11: 'ssssmmmmmmmmssss',
    16: pad(sp(5) + 'T'), 18: pad(sp(9) + 'TT'), 20: pad(sp(4) + 'TT'),
  },
  // A bony skull with dark sockets and teeth, ribs, thin arms and legs.
  skeleton: {
    5: 'ssssssssssssssss', 6: 'ssssssssssssssss', 7: 'sssppppssppppsss', 8: 'sssppppssppppsss', 11: 'sssskmkmkmkmssss',
    14: '.ttT' + sp(8) + 'Ttt.',
    ...Object.fromEntries(
      [15, 16, 17, 18, 19, 20, 21].map((y) => [y, '.ssS' + ribs(y % 2 === 1) + 'Sss.']),
    ),
    22: '.ssS' + 'TTTTTTTT' + 'Sss.', 23: '.ssS' + sp(8) + 'Sss.',
    24: '.....LLLLLL.....', 25: '.....llLLll.....', 26: '.....llLLll.....', 27: '.....llLLll.....', 28: '.....llLLll.....',
  },
  // Bald head with a long nose and unibrow, brown robe with folded arms.
  villager: {
    6: 'hssnnnnnnnnnnssh', 8: pad(sp(7) + 'SS'), 9: pad(sp(7) + 'SS'), 10: pad(sp(6) + 'SSSS'),
    ...Object.fromEntries([20, 21, 23].map((y) => [y, 'uttT' + sp(8) + 'TttT'])),
    17: pad(sp(2) + 'uuuuuuuuuuuu'), 18: 'uttT' + 'TTTTTTTT' + 'TttT', 19: 'uttT' + 'uuuuuuuu' + 'TttT',
    22: 'uttT' + 'rrrrrrrr' + 'TttT',
    24: '....tttttttt....', 25: '....tttttttt....', 26: '....tttttttt....', 27: '....tttttttt....', 28: '....TTTTTTTT....',
  },
};

/** Grids for the zombie, skeleton and villager (the giant reuses the zombie). */
export function mobRows(id: string): string[] {
  return applyPatch(MOB_PATCHES[id] ?? {});
}
