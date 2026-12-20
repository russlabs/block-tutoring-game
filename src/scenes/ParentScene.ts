import Phaser from 'phaser';
import { game } from '../state';
import { MAX, MIN, factKey, getStat, type MultiplicationState } from '../skills/multiplication';
import { W, button, text } from '../ui/widgets';

function levelColor(seen: number, level: number): number {
  if (seen === 0) return 0x3a3a3a;
  if (level <= 1) return 0xc0392b;
  if (level === 2) return 0xe67e22;
  if (level === 3) return 0xf1c40f;
  return 0x27ae60;
}

/** A grown-up view: which facts are solid, which are shaky, and recent accuracy. */
export class ParentScene extends Phaser.Scene {
  constructor() {
    super('Parent');
  }

  create(): void {
    const s = game();
    const state = s.skills.multiplication as MultiplicationState;
    this.cameras.main.setBackgroundColor('#1d1f2b');
    text(this, W / 2, 26, `Parent View: ${s.hero.name}`, 24, '#ffe066');

    // 13 × 13 times table grid, colored by mastery.
    const cell = 30;
    const x0 = 50;
    const y0 = 70;
    for (let i = MIN; i <= MAX; i++) {
      text(this, x0 + (i + 1) * cell, y0, String(i), 13, '#ffe066');
      text(this, x0, y0 + (i + 1) * cell, String(i), 13, '#ffe066');
    }
    text(this, x0, y0, '×', 15, '#ffffff');
    for (let a = MIN; a <= MAX; a++) {
      for (let b = MIN; b <= MAX; b++) {
        const st = getStat(state, factKey(a, b));
        const x = x0 + (b + 1) * cell;
        const y = y0 + (a + 1) * cell;
        this.add.rectangle(x, y, cell - 2, cell - 2, levelColor(st.seen, st.level));
        this.add.text(x, y, String(a * b), { fontFamily: 'Arial', fontSize: '11px', color: '#ffffff' }).setOrigin(0.5);
      }
    }
    const legend: [number, string][] = [
      [0x3a3a3a, 'Not seen yet'],
      [0xc0392b, 'Struggling'],
      [0xe67e22, 'Learning'],
      [0xf1c40f, 'Getting it'],
      [0x27ae60, 'Solid'],
    ];
    legend.forEach(([c, label], i) => {
      const x = x0 + 10 + i * 88;
      this.add.rectangle(x, 500, 14, 14, c);
      this.add.text(x + 10, 500, label, { fontFamily: 'Arial', fontSize: '12px', color: '#cccccc' }).setOrigin(0, 0.5);
    });

    // Stats column.
    const hist = s.history.filter((h) => h.pack === 'multiplication');
    const recent = hist.slice(-50);
    const acc = recent.length ? Math.round((100 * recent.filter((h) => h.ok).length) / recent.length) : 0;
    const okTimes = recent.filter((h) => h.ok).map((h) => h.ms);
    const avg = okTimes.length ? (okTimes.reduce((a, b) => a + b, 0) / okTimes.length / 1000).toFixed(1) : '-';

    const misses = new Map<string, number>();
    for (const h of hist) if (!h.ok) misses.set(h.q, (misses.get(h.q) ?? 0) + 1);
    const weakest = [...misses.entries()]
      .filter(([k]) => getStat(state, k).level < 4)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([k, n]) => `${k.replace('x', ' × ')}  (missed ${n})`);

    const lines = [
      `Adventures: ${s.stats.runs}   Wins: ${s.stats.wins}`,
      `Problems answered: ${hist.length}`,
      `Last 50 accuracy: ${recent.length ? acc + '%' : '-'}`,
      `Avg time when right: ${avg}s`,
      `Badges: ${s.badges.length ? s.badges.map((b) => b.replace('times-', '×')).join(' ') : 'none yet'}`,
      '',
      'Most missed facts:',
      ...(weakest.length ? weakest : ['None yet']),
    ];
    const sx = 520;
    lines.forEach((l, i) => {
      this.add.text(sx, 70 + i * 28, l, { fontFamily: 'Arial', fontSize: '17px', color: i === 6 ? '#ffe066' : '#ffffff' });
    });

    button(this, 840, 500, 'Back', () => this.scene.start('Village', {}), { width: 160, height: 44, color: 0x777777 });
  }
}
