import { describe, expect, it } from 'vitest';
import { OUTFITS } from '../src/content/outfits';
import { HERO_H, HERO_W, heroRows, mobRows } from '../src/ui/heroGrid';

describe('hero grids', () => {
  for (const o of OUTFITS) {
    it(`${o.id} is ${HERO_W}x${HERO_H} and only uses known letters`, () => {
      const rows = heroRows(o.id);
      expect(rows).toHaveLength(HERO_H);
      for (const r of rows) {
        expect(r).toHaveLength(HERO_W);
        expect(r).toMatch(/^[.hjHnsSeipmtuTrRlLbBKgqGkwayky]+$/);
      }
    });
  }

  for (const id of ['zombie', 'skeleton', 'villager']) {
    it(`${id} is ${HERO_W}x${HERO_H}`, () => {
      const rows = mobRows(id);
      expect(rows).toHaveLength(HERO_H);
      for (const r of rows) expect(r).toHaveLength(HERO_W);
    });
  }
});
