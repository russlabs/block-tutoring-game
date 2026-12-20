# Block Quest: Village Defender

A Minecraft-style math adventure. Mobs wrecked the village: go on adventure runs, beat mobs by solving
multiplication problems, charge up TNT with answer streaks, and bring loot home to rebuild the village and
buy outfits.

## Run it

You need [Node.js](https://nodejs.org/) 20 or newer.

```
npm install
npm run dev
```

Then open http://localhost:5173 (it opens by itself on most PCs).

## How to play

- **Village:** click a broken building to repair it with blocks. The Trader Hut unlocks outfits, the
  Blacksmith gives +1 damage, the TNT Workshop charges TNT faster.
- **Adventure:** each mob shows a problem on its sign. Type the answer and press Enter (or click the number
  pad). Answer before the green bar runs out for a critical hit.
- **Special attacks:** each has its own meter.
  - **TNT** (press **T**): every correct answer adds to the TNT meter. Full = blast the whole wave.
  - **GINGER ATTACK** (press **G**): every critical (fast) answer adds to the ginger meter. 4 fills it, and
    a ginger cat dashes in and pounces on every mob.
  Both wipe out normal mobs and take 4 hearts off the boss. Use three specials in one run to open a hidden
  cave chest.
- **Misses:** a wrong answer costs a heart and shows the answer as a block grid. That fact comes back a
  couple of problems later. Losing all hearts sends you home with half your loot.
- **Parent View:** a 13 × 13 times table colored by how well each fact is known, plus accuracy and the most
  missed facts.

## Saves

The game autosaves to the browser after every adventure and every purchase. **Save File > Download** gives
a `.json` copy; **Load File** (or **Load Save File** on the title screen) restores it.

## Project layout

```
src/
  main.ts          Phaser config and scene list
  state.ts         the live save and derived values (damage, TNT charge)
  scenes/          Boot, Title, NewGame, Village, Run, Parent
  skills/          SkillPack interface and the multiplication pack
  content/         data: outfits, buildings, mobs and waves, XP rules
  save/            save schema, validation and migration, localStorage, export/import
  ui/              procedural pixel-art textures and UI widgets
tests/             Vitest tests for the skill pack, saves and progression
```

All art is drawn in code (`src/ui/textures.ts`), so there are no asset files yet.

## Adding a subject

Write a new `SkillPack` in `src/skills/` (see `types.ts`), register it in `src/skills/index.ts`, and its
state gets its own key in the save file automatically.

## Scripts

- `npm run dev`: dev server with hot reload
- `npm test`: unit tests
- `npm run build`: type-check and production build into `dist/`
