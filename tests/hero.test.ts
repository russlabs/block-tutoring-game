import { describe, expect, it } from 'vitest';
import { OUTFITS } from '../src/content/outfits';
import { HERO_H, HERO_W, heroRows } from '../src/ui/heroGrid';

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
});
