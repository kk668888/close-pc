import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../shared/settings';
import { SettingsStore } from './settings-store';

const tempDirs: string[] = [];

async function createTempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'close-pc-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe('SettingsStore', () => {
  it('returns defaults when the settings file is missing', async () => {
    const store = new SettingsStore(await createTempDir());
    await expect(store.load()).resolves.toEqual(DEFAULT_SETTINGS);
  });

  it('normalizes invalid settings from disk', async () => {
    const dir = await createTempDir();
    await writeFile(join(dir, 'settings.json'), JSON.stringify({ dailyTime: '91:10', snoozeMinutes: 0 }));
    const store = new SettingsStore(dir);
    await expect(store.load()).resolves.toEqual(DEFAULT_SETTINGS);
  });

  it('saves normalized settings as formatted JSON', async () => {
    const dir = await createTempDir();
    const store = new SettingsStore(dir);
    await store.save({ dailyTime: '22:45', snoozeMinutes: 15, autoShutdownMinutes: 8, autoStart: true });
    await expect(readFile(join(dir, 'settings.json'), 'utf8')).resolves.toBe(
      '{\n  "dailyTime": "22:45",\n  "snoozeMinutes": 15,\n  "autoShutdownMinutes": 8,\n  "autoStart": true\n}\n'
    );
  });
});
