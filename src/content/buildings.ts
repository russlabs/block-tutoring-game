export interface Building {
  id: string;
  name: string;
  /** Block cost to repair. */
  cost: number;
  /** What repairing it does, shown to the player. */
  perk: string;
}

export const BUILDINGS: Building[] = [
  { id: 'house', name: 'Villager House', cost: 20, perk: 'A villager moves back in and cheers you on.' },
  { id: 'trader', name: 'Trader Hut', cost: 30, perk: 'The trader sells outfits for emeralds.' },
  { id: 'blacksmith', name: 'Blacksmith', cost: 50, perk: 'Iron sword: every hit does +1 damage.' },
  { id: 'tntWorkshop', name: 'TNT Workshop', cost: 70, perk: 'TNT charges with 1 fewer correct answer.' },
];
