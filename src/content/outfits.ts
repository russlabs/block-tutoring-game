/** Colors for the blocky hero sprite. */
export interface Outfit {
  id: string;
  name: string;
  price: number;
  shirt: number;
  pants: number;
  /** Optional helmet or hood color drawn over the hair. */
  head?: number;
  /** Optional chest detail color. */
  trim?: number;
  /** Optional tint for the sword so gear sets match. */
  swordTint?: number;
}

export const OUTFITS: Outfit[] = [
  { id: 'default', name: 'Adventurer', price: 0, shirt: 0x3fb7c9, pants: 0x3d3fa8 },
  { id: 'miner', name: 'Miner', price: 15, shirt: 0x8a5a2b, pants: 0x4a3420, head: 0xf2c230, trim: 0xf2c230 },
  { id: 'knight', name: 'Iron Knight', price: 30, shirt: 0xb8bcc4, pants: 0x7d828c, head: 0xd6d9de, trim: 0xc23b3b, swordTint: 0xe6e9ee },
  { id: 'ninja', name: 'Ninja', price: 45, shirt: 0x222228, pants: 0x18181c, head: 0x222228, trim: 0xc23b3b },
  { id: 'creeper', name: 'Creeper Hoodie', price: 60, shirt: 0x4fb34a, pants: 0x2e6e2b, head: 0x4fb34a, trim: 0x1a1a1a },
  { id: 'diamond', name: 'Diamond Armor', price: 100, shirt: 0x5de0e6, pants: 0x3bb3bb, head: 0x8ef3f5, trim: 0xffffff, swordTint: 0x7ff3f5 },
];

export function outfitById(id: string): Outfit {
  return OUTFITS.find((o) => o.id === id) ?? OUTFITS[0];
}
