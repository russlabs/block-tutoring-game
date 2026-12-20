import { parseSave, serializeSave, type SaveData } from './schema';

const KEY = 'block-quest-save';

export function loadSave(): SaveData | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? parseSave(raw) : null;
  } catch (e) {
    console.warn('Could not load save', e);
    return null;
  }
}

export function writeSave(save: SaveData): void {
  try {
    localStorage.setItem(KEY, serializeSave(save));
  } catch (e) {
    console.warn('Could not write save', e);
  }
}

/** Download the save as a .json file. */
export function exportSave(save: SaveData): void {
  const blob = new Blob([serializeSave(save)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safe = save.hero.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'hero';
  a.href = url;
  a.download = `block-quest-${safe}-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Ask for a .json file and parse it. Resolves null if cancelled. */
export function importSave(): Promise<SaveData | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      try {
        resolve(parseSave(await file.text()));
      } catch (e) {
        reject(e);
      }
    });
    input.click();
  });
}
