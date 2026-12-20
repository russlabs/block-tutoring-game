# Block Quest notes for Claude

- Player is an 11-year-old who loves Minecraft (adventure, villages, TNT) and struggles in school. Keep it
  fun, forgiving, and fast-paced; aim for 70-85% of problems answered correctly.
- Stack: TypeScript, Phaser 4.3, Vite, Vitest. Phaser 4 ships agent docs in `node_modules/phaser/skills/`;
  check `v3-to-v4-migration` before using APIs remembered from Phaser 3.
- PC first (keyboard), mouse number pad as backup.
- Always pass a data object to `scene.start` / `scene.restart` (`{}` if none): Phaser reuses the previous
  data otherwise.
- Save format is versioned in `src/save/schema.ts`. Any breaking change bumps `SAVE_VERSION` and adds a
  migration; never break existing saves.
- Run `npm test` and `npm run build` before committing.
