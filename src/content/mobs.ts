export interface MobType {
  id: string;
  name: string;
  hp: number;
  emeralds: number;
  /** Sprite scale; the boss is drawn bigger. */
  scale: number;
}

export const MOBS: Record<string, MobType> = {
  zombie: { id: 'zombie', name: 'Zombie', hp: 2, emeralds: 2, scale: 1 },
  skeleton: { id: 'skeleton', name: 'Skeleton', hp: 3, emeralds: 3, scale: 1 },
  giant: { id: 'giant', name: 'Giant Zombie', hp: 8, emeralds: 12, scale: 1.8 },
};

/** The plains run: three waves, then the boss. */
export const PLAINS_WAVES: string[][] = [
  ['zombie', 'zombie'],
  ['zombie', 'skeleton', 'zombie'],
  ['skeleton', 'zombie', 'skeleton'],
  ['giant'],
];
