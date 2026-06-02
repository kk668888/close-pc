# Shutdown Reminder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Windows 11 Electron + TypeScript tray app that reminds the user to shut down at a configured daily time and only shuts down after explicit confirmation.

**Architecture:** Keep business logic independent from Electron. Unit-test settings parsing, scheduling, and shutdown command creation first, then wire them into the Electron main process, tray menu, reminder window, and settings window.

**Tech Stack:** Electron, TypeScript, Vite, React, Vitest, Node.js `fs`, Node.js `child_process.spawn`.

---

## File Structure

- Create: `package.json` - scripts and dependencies.
- Create: `tsconfig.json` - shared TypeScript options.
- Create: `tsconfig.main.json` - Electron main/preload build target.
- Create: `tsconfig.renderer.json` - renderer build target.
- Create: `vite.renderer.config.ts` - Vite renderer config.
- Create: `vitest.config.ts` - unit test config.
- Create: `index.html` - Vite renderer entry.
- Create: `src/shared/settings.ts` - settings schema, defaults, validation.
- Create: `src/shared/settings.test.ts` - settings tests.
- Create: `src/main/settings-store.ts` - JSON persistence.
- Create: `src/main/settings-store.test.ts` - persistence tests.
- Create: `src/main/reminder-scheduler.ts` - pure scheduling logic.
- Create: `src/main/reminder-scheduler.test.ts` - scheduler tests.
- Create: `src/main/shutdown-service.ts` - Windows shutdown command wrapper.
- Create: `src/main/shutdown-service.test.ts` - shutdown command tests.
- Create: `src/main/preload.ts` - safe renderer IPC bridge.
- Create: `src/main/main.ts` - Electron app lifecycle, tray, windows, IPC.
- Create: `src/renderer/main.tsx` - React renderer entry.
- Create: `src/renderer/App.tsx` - route between reminder/settings views.
- Create: `src/renderer/styles.css` - compact desktop UI styles.
- Create: `assets/tray.svg` - tray source icon for development.
- Create: `README.md` - run, build, and safety notes.

## Task 1: Project Scaffold

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsconfig.main.json`
- Create: `tsconfig.renderer.json`
- Create: `vite.renderer.config.ts`
- Create: `vitest.config.ts`
- Create: `index.html`
- Create: `src/shared/.gitkeep`
- Create: `src/main/.gitkeep`
- Create: `src/renderer/.gitkeep`

- [ ] **Step 1: Create package and TypeScript/Vite/Vitest config**

Write `package.json`:

```json
{
  "name": "close-pc-reminder",
  "version": "0.1.0",
  "private": true,
  "description": "Windows shutdown reminder tray app",
  "main": "dist/main/main.js",
  "type": "module",
  "scripts": {
    "dev": "concurrently -k \"npm:dev:renderer\" \"npm:dev:main\"",
    "dev:renderer": "vite --host 127.0.0.1",
    "dev:main": "tsc -p tsconfig.main.json --watch --preserveWatchOutput",
    "start": "wait-on http://127.0.0.1:5173 && electron .",
    "build": "tsc -p tsconfig.main.json && vite build",
    "test": "vitest run",
    "typecheck": "tsc -p tsconfig.main.json --noEmit && tsc -p tsconfig.renderer.json --noEmit"
  },
  "dependencies": {
    "@vitejs/plugin-react": "^5.0.0",
    "electron": "^37.0.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@types/node": "^22.0.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "concurrently": "^9.0.0",
    "typescript": "^5.8.0",
    "vite": "^6.0.0",
    "vitest": "^3.0.0",
    "wait-on": "^8.0.0"
  }
}
```

Write `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "noImplicitOverride": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "skipLibCheck": true,
    "resolveJsonModule": true
  }
}
```

Write `tsconfig.main.json`:

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "outDir": "dist",
    "rootDir": "src",
    "types": ["node", "electron"],
    "sourceMap": true
  },
  "include": ["src/main/**/*.ts", "src/shared/**/*.ts"]
}
```

Write `tsconfig.renderer.json`:

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "jsx": "react-jsx",
    "types": ["vite/client"],
    "noEmit": true
  },
  "include": ["src/renderer/**/*.ts", "src/renderer/**/*.tsx", "src/shared/**/*.ts"]
}
```

Write `vite.renderer.config.ts`:

```typescript
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  root: '.',
  build: {
    outDir: 'dist/renderer',
    emptyOutDir: false
  },
  server: {
    host: '127.0.0.1',
    port: 5173
  }
});
```

Write `vitest.config.ts`:

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    coverage: {
      reporter: ['text']
    }
  }
});
```

Write `index.html`:

```html
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>关机提醒</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/renderer/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 2: Install dependencies**

Run:

```powershell
npm install
```

Expected: dependencies install and `package-lock.json` is created.

- [ ] **Step 3: Verify scaffold**

Run:

```powershell
npm run typecheck
npm test
```

Expected: typecheck succeeds. Tests may report no tests found before later tasks.

## Task 2: Settings Validation

**Files:**
- Create: `src/shared/settings.test.ts`
- Create: `src/shared/settings.ts`

- [ ] **Step 1: Write failing settings tests**

Write `src/shared/settings.test.ts`:

```typescript
import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, normalizeSettings, parseDailyTime } from './settings';

describe('parseDailyTime', () => {
  it('parses a valid HH:mm value', () => {
    expect(parseDailyTime('23:05')).toEqual({ hours: 23, minutes: 5 });
  });

  it('rejects invalid time values', () => {
    expect(parseDailyTime('24:00')).toBeNull();
    expect(parseDailyTime('12:60')).toBeNull();
    expect(parseDailyTime('abc')).toBeNull();
  });
});

describe('normalizeSettings', () => {
  it('keeps valid settings', () => {
    expect(normalizeSettings({ dailyTime: '22:30', snoozeMinutes: 10, autoStart: true })).toEqual({
      dailyTime: '22:30',
      snoozeMinutes: 10,
      autoStart: true
    });
  });

  it('falls back to defaults for invalid values', () => {
    expect(normalizeSettings({ dailyTime: '99:99', snoozeMinutes: -1, autoStart: 'yes' })).toEqual(DEFAULT_SETTINGS);
  });
});
```

- [ ] **Step 2: Run settings tests to verify failure**

Run:

```powershell
npm test -- src/shared/settings.test.ts
```

Expected: FAIL because `src/shared/settings.ts` does not exist.

- [ ] **Step 3: Implement settings module**

Write `src/shared/settings.ts`:

```typescript
export interface AppSettings {
  dailyTime: string;
  snoozeMinutes: number;
  autoStart: boolean;
}

export interface ParsedDailyTime {
  hours: number;
  minutes: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  dailyTime: '23:00',
  snoozeMinutes: 5,
  autoStart: false
};

export function parseDailyTime(value: unknown): ParsedDailyTime | null {
  if (typeof value !== 'string') {
    return null;
  }

  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) {
    return null;
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) {
    return null;
  }

  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return null;
  }

  return { hours, minutes };
}

export function normalizeSettings(value: unknown): AppSettings {
  if (!value || typeof value !== 'object') {
    return DEFAULT_SETTINGS;
  }

  const candidate = value as Partial<Record<keyof AppSettings, unknown>>;
  const dailyTime = parseDailyTime(candidate.dailyTime) ? candidate.dailyTime : DEFAULT_SETTINGS.dailyTime;
  const snoozeMinutes =
    typeof candidate.snoozeMinutes === 'number' &&
    Number.isInteger(candidate.snoozeMinutes) &&
    candidate.snoozeMinutes > 0 &&
    candidate.snoozeMinutes <= 60
      ? candidate.snoozeMinutes
      : DEFAULT_SETTINGS.snoozeMinutes;
  const autoStart = typeof candidate.autoStart === 'boolean' ? candidate.autoStart : DEFAULT_SETTINGS.autoStart;

  return {
    dailyTime,
    snoozeMinutes,
    autoStart
  };
}
```

- [ ] **Step 4: Run settings tests to verify pass**

Run:

```powershell
npm test -- src/shared/settings.test.ts
```

Expected: PASS.

## Task 3: Settings Store

**Files:**
- Create: `src/main/settings-store.test.ts`
- Create: `src/main/settings-store.ts`

- [ ] **Step 1: Write failing persistence tests**

Write `src/main/settings-store.test.ts`:

```typescript
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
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
    await store.save({ dailyTime: '22:45', snoozeMinutes: 15, autoStart: true });
    await expect(readFile(join(dir, 'settings.json'), 'utf8')).resolves.toBe(
      '{\n  "dailyTime": "22:45",\n  "snoozeMinutes": 15,\n  "autoStart": true\n}\n'
    );
  });
});
```

- [ ] **Step 2: Run store tests to verify failure**

Run:

```powershell
npm test -- src/main/settings-store.test.ts
```

Expected: FAIL because `SettingsStore` does not exist.

- [ ] **Step 3: Implement settings store**

Write `src/main/settings-store.ts`:

```typescript
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { AppSettings, DEFAULT_SETTINGS, normalizeSettings } from '../shared/settings';

export class SettingsStore {
  private readonly filePath: string;

  constructor(private readonly userDataPath: string) {
    this.filePath = join(userDataPath, 'settings.json');
  }

  async load(): Promise<AppSettings> {
    try {
      const raw = await readFile(this.filePath, 'utf8');
      return normalizeSettings(JSON.parse(raw));
    } catch {
      return DEFAULT_SETTINGS;
    }
  }

  async save(settings: AppSettings): Promise<AppSettings> {
    const normalized = normalizeSettings(settings);
    await mkdir(this.userDataPath, { recursive: true });
    await writeFile(this.filePath, `${JSON.stringify(normalized, null, 2)}\n`, 'utf8');
    return normalized;
  }
}
```

- [ ] **Step 4: Run store tests to verify pass**

Run:

```powershell
npm test -- src/main/settings-store.test.ts
```

Expected: PASS.

## Task 4: Reminder Scheduler

**Files:**
- Create: `src/main/reminder-scheduler.test.ts`
- Create: `src/main/reminder-scheduler.ts`

- [ ] **Step 1: Write failing scheduler tests**

Write `src/main/reminder-scheduler.test.ts`:

```typescript
import { describe, expect, it, vi } from 'vitest';
import { ReminderScheduler, calculateNextDailyReminder } from './reminder-scheduler';

describe('calculateNextDailyReminder', () => {
  it('returns today when the configured time is still ahead', () => {
    const now = new Date('2026-06-01T20:00:00+08:00');
    expect(calculateNextDailyReminder(now, '23:00').toISOString()).toBe('2026-06-01T15:00:00.000Z');
  });

  it('returns tomorrow when the configured time has already passed', () => {
    const now = new Date('2026-06-01T23:30:00+08:00');
    expect(calculateNextDailyReminder(now, '23:00').toISOString()).toBe('2026-06-02T15:00:00.000Z');
  });
});

describe('ReminderScheduler', () => {
  it('schedules a snooze using the configured minutes', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-01T22:00:00+08:00'));
    const onDue = vi.fn();
    const scheduler = new ReminderScheduler(onDue);

    scheduler.snooze(5);
    vi.advanceTimersByTime(4 * 60 * 1000 + 59 * 1000);
    expect(onDue).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1000);
    expect(onDue).toHaveBeenCalledTimes(1);
    scheduler.stop();
    vi.useRealTimers();
  });
});
```

- [ ] **Step 2: Run scheduler tests to verify failure**

Run:

```powershell
npm test -- src/main/reminder-scheduler.test.ts
```

Expected: FAIL because `reminder-scheduler.ts` does not exist.

- [ ] **Step 3: Implement scheduler**

Write `src/main/reminder-scheduler.ts`:

```typescript
import { parseDailyTime } from '../shared/settings';

const MINUTE_MS = 60 * 1000;

export type ReminderDueHandler = () => void;

export function calculateNextDailyReminder(now: Date, dailyTime: string): Date {
  const parsed = parseDailyTime(dailyTime) ?? { hours: 23, minutes: 0 };
  const next = new Date(now);
  next.setHours(parsed.hours, parsed.minutes, 0, 0);

  if (next.getTime() <= now.getTime()) {
    next.setDate(next.getDate() + 1);
  }

  return next;
}

export class ReminderScheduler {
  private timer: NodeJS.Timeout | null = null;

  constructor(private readonly onDue: ReminderDueHandler) {}

  start(dailyTime: string, now = new Date()): Date {
    const next = calculateNextDailyReminder(now, dailyTime);
    this.scheduleAt(next, now);
    return next;
  }

  snooze(minutes: number, now = new Date()): Date {
    const next = new Date(now.getTime() + minutes * MINUTE_MS);
    this.scheduleAt(next, now);
    return next;
  }

  stop(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private scheduleAt(next: Date, now: Date): void {
    this.stop();
    const delay = Math.max(0, next.getTime() - now.getTime());
    this.timer = setTimeout(() => {
      this.timer = null;
      this.onDue();
    }, delay);
  }
}
```

- [ ] **Step 4: Run scheduler tests to verify pass**

Run:

```powershell
npm test -- src/main/reminder-scheduler.test.ts
```

Expected: PASS.

## Task 5: Shutdown Service

**Files:**
- Create: `src/main/shutdown-service.test.ts`
- Create: `src/main/shutdown-service.ts`

- [ ] **Step 1: Write failing shutdown tests**

Write `src/main/shutdown-service.test.ts`:

```typescript
import { describe, expect, it, vi } from 'vitest';
import { createShutdownCommand, ShutdownService } from './shutdown-service';

describe('createShutdownCommand', () => {
  it('uses fixed Windows shutdown arguments', () => {
    expect(createShutdownCommand()).toEqual({
      file: 'shutdown',
      args: ['/s', '/t', '0']
    });
  });
});

describe('ShutdownService', () => {
  it('delegates execution without using a shell string', async () => {
    const run = vi.fn().mockResolvedValue(undefined);
    const service = new ShutdownService(run);

    await service.shutdownNow();

    expect(run).toHaveBeenCalledWith('shutdown', ['/s', '/t', '0']);
  });
});
```

- [ ] **Step 2: Run shutdown tests to verify failure**

Run:

```powershell
npm test -- src/main/shutdown-service.test.ts
```

Expected: FAIL because `shutdown-service.ts` does not exist.

- [ ] **Step 3: Implement shutdown service**

Write `src/main/shutdown-service.ts`:

```typescript
import { spawn } from 'node:child_process';

export interface ShutdownCommand {
  file: string;
  args: string[];
}

export type CommandRunner = (file: string, args: string[]) => Promise<void>;

export function createShutdownCommand(): ShutdownCommand {
  return {
    file: 'shutdown',
    args: ['/s', '/t', '0']
  };
}

export function runCommand(file: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(file, args, {
      shell: false,
      windowsHide: true
    });

    child.once('error', reject);
    child.once('exit', (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(`${file} exited with code ${code ?? 'unknown'}`));
    });
  });
}

export class ShutdownService {
  constructor(private readonly runner: CommandRunner = runCommand) {}

  async shutdownNow(): Promise<void> {
    const command = createShutdownCommand();
    await this.runner(command.file, command.args);
  }
}
```

- [ ] **Step 4: Run shutdown tests to verify pass**

Run:

```powershell
npm test -- src/main/shutdown-service.test.ts
```

Expected: PASS.

## Task 6: Electron Main Process and Preload

**Files:**
- Create: `src/main/preload.ts`
- Create: `src/main/main.ts`
- Create: `assets/tray.svg`

- [ ] **Step 1: Create preload IPC bridge**

Write `src/main/preload.ts`:

```typescript
import { contextBridge, ipcRenderer } from 'electron';
import { AppSettings } from '../shared/settings';

export interface ClosePcApi {
  getSettings: () => Promise<AppSettings>;
  saveSettings: (settings: AppSettings) => Promise<AppSettings>;
  shutdownNow: () => Promise<void>;
  snooze: () => Promise<void>;
  getWindowKind: () => Promise<'settings' | 'reminder'>;
}

const api: ClosePcApi = {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings),
  shutdownNow: () => ipcRenderer.invoke('reminder:shutdown-now'),
  snooze: () => ipcRenderer.invoke('reminder:snooze'),
  getWindowKind: () => ipcRenderer.invoke('window:kind')
};

contextBridge.exposeInMainWorld('closePc', api);
```

- [ ] **Step 2: Create Electron main process**

Write `src/main/main.ts`:

```typescript
import { app, BrowserWindow, ipcMain, Menu, nativeImage, Tray, dialog } from 'electron';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pathToFileURL } from 'node:url';
import { AppSettings } from '../shared/settings';
import { ReminderScheduler } from './reminder-scheduler';
import { SettingsStore } from './settings-store';
import { ShutdownService } from './shutdown-service';

const __dirname = dirname(fileURLToPath(import.meta.url));
const isDev = !app.isPackaged;

let tray: Tray | null = null;
let settingsWindow: BrowserWindow | null = null;
let reminderWindow: BrowserWindow | null = null;
let settingsStore: SettingsStore;
let settings: AppSettings;
let scheduler: ReminderScheduler;

function rendererUrl(kind: 'settings' | 'reminder'): string {
  if (isDev) {
    return `http://127.0.0.1:5173/?window=${kind}`;
  }

  const indexPath = join(__dirname, '../renderer/index.html');
  return `${pathToFileURL(indexPath).toString()}?window=${kind}`;
}

function createWindow(kind: 'settings' | 'reminder'): BrowserWindow {
  const window = new BrowserWindow({
    width: kind === 'settings' ? 420 : 460,
    height: kind === 'settings' ? 320 : 260,
    resizable: false,
    minimizable: kind === 'settings',
    maximizable: false,
    title: kind === 'settings' ? '关机提醒设置' : '该关闭电脑了',
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  window.loadURL(rendererUrl(kind));
  return window;
}

function showSettingsWindow(): void {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.focus();
    return;
  }

  settingsWindow = createWindow('settings');
  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });
}

function showReminderWindow(): void {
  if (reminderWindow && !reminderWindow.isDestroyed()) {
    reminderWindow.focus();
    return;
  }

  reminderWindow = createWindow('reminder');
  reminderWindow.on('close', () => {
    scheduler.snooze(settings.snoozeMinutes);
  });
  reminderWindow.on('closed', () => {
    reminderWindow = null;
  });
}

function createTray(): void {
  const icon = nativeImage.createFromPath(join(app.getAppPath(), 'assets', 'tray.svg'));
  tray = new Tray(icon);
  tray.setToolTip('关机提醒');
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: '设置提醒时间', click: showSettingsWindow },
      { label: '立即显示提醒', click: showReminderWindow },
      { type: 'separator' },
      { label: '退出', click: () => app.quit() }
    ])
  );
}

function registerIpc(): void {
  ipcMain.handle('settings:get', () => settings);
  ipcMain.handle('settings:save', async (_event, nextSettings: AppSettings) => {
    settings = await settingsStore.save(nextSettings);
    scheduler.start(settings.dailyTime);
    return settings;
  });
  ipcMain.handle('window:kind', (event) => {
    const sender = BrowserWindow.fromWebContents(event.sender);
    return sender === reminderWindow ? 'reminder' : 'settings';
  });
  ipcMain.handle('reminder:snooze', () => {
    scheduler.snooze(settings.snoozeMinutes);
    reminderWindow?.close();
  });
  ipcMain.handle('reminder:shutdown-now', async () => {
    try {
      await new ShutdownService().shutdownNow();
    } catch (error) {
      await dialog.showMessageBox({
        type: 'error',
        title: '关机失败',
        message: error instanceof Error ? error.message : '未知错误'
      });
    }
  });
}

app.whenReady().then(async () => {
  settingsStore = new SettingsStore(app.getPath('userData'));
  settings = await settingsStore.load();
  scheduler = new ReminderScheduler(showReminderWindow);
  scheduler.start(settings.dailyTime);
  registerIpc();
  createTray();
});

app.on('window-all-closed', (event: Event) => {
  event.preventDefault();
});

app.on('before-quit', () => {
  scheduler?.stop();
});
```

- [ ] **Step 3: Create tray icon source**

Write `assets/tray.svg`:

```xml
<svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
  <rect width="32" height="32" rx="7" fill="#155EEF"/>
  <path d="M16 7v9" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
  <path d="M10.5 10.5a9 9 0 1 0 11 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
</svg>
```

- [ ] **Step 4: Run main typecheck**

Run:

```powershell
npm run typecheck
```

Expected: PASS after any Electron type import adjustments required by the installed version.

## Task 7: Renderer UI

**Files:**
- Create: `src/renderer/main.tsx`
- Create: `src/renderer/App.tsx`
- Create: `src/renderer/styles.css`

- [ ] **Step 1: Create renderer types and entry**

Write `src/renderer/main.tsx`:

```typescript
import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';

createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

- [ ] **Step 2: Create app UI**

Write `src/renderer/App.tsx`:

```typescript
import { FormEvent, useEffect, useState } from 'react';
import { AppSettings, DEFAULT_SETTINGS } from '../shared/settings';
import { ClosePcApi } from '../main/preload';

declare global {
  interface Window {
    closePc: ClosePcApi;
  }
}

export function App() {
  const [kind, setKind] = useState<'settings' | 'reminder'>('settings');
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [status, setStatus] = useState('');

  useEffect(() => {
    void Promise.all([window.closePc.getWindowKind(), window.closePc.getSettings()]).then(([windowKind, loaded]) => {
      setKind(windowKind);
      setSettings(loaded);
    });
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus('正在保存...');
    const saved = await window.closePc.saveSettings(settings);
    setSettings(saved);
    setStatus('已保存');
  }

  if (kind === 'reminder') {
    return (
      <main className="shell reminder">
        <h1>该关闭电脑了</h1>
        <p>已经到达你设置的关机提醒时间。点击立即关机才会执行系统关机。</p>
        <div className="actions">
          <button className="primary" type="button" onClick={() => void window.closePc.shutdownNow()}>
            立即关机
          </button>
          <button type="button" onClick={() => void window.closePc.snooze()}>
            延后 {settings.snoozeMinutes} 分钟
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="shell">
      <h1>关机提醒设置</h1>
      <form onSubmit={(event) => void save(event)}>
        <label>
          <span>每天提醒时间</span>
          <input
            type="time"
            value={settings.dailyTime}
            onChange={(event) => setSettings({ ...settings, dailyTime: event.currentTarget.value })}
            required
          />
        </label>
        <label>
          <span>延后分钟数</span>
          <input
            type="number"
            min="1"
            max="60"
            value={settings.snoozeMinutes}
            onChange={(event) => setSettings({ ...settings, snoozeMinutes: Number(event.currentTarget.value) })}
            required
          />
        </label>
        <button className="primary" type="submit">保存设置</button>
        <p className="status">{status || `当前每天 ${settings.dailyTime} 提醒`}</p>
      </form>
    </main>
  );
}
```

- [ ] **Step 3: Create compact styles**

Write `src/renderer/styles.css`:

```css
:root {
  color: #151922;
  background: #f5f7fb;
  font-family: "Microsoft YaHei", "Segoe UI", system-ui, sans-serif;
}

body {
  margin: 0;
}

button,
input {
  font: inherit;
}

.shell {
  box-sizing: border-box;
  min-height: 100vh;
  padding: 28px;
}

h1 {
  margin: 0 0 18px;
  font-size: 24px;
  font-weight: 700;
}

p {
  margin: 0 0 20px;
  line-height: 1.6;
}

form {
  display: grid;
  gap: 16px;
}

label {
  display: grid;
  gap: 8px;
}

label span {
  font-size: 14px;
  color: #4a5365;
}

input {
  box-sizing: border-box;
  width: 100%;
  height: 40px;
  border: 1px solid #c8cfdd;
  border-radius: 6px;
  padding: 0 10px;
  background: #fff;
}

.actions {
  display: flex;
  gap: 12px;
}

button {
  height: 40px;
  border: 1px solid #c8cfdd;
  border-radius: 6px;
  padding: 0 16px;
  background: #fff;
  cursor: pointer;
}

button.primary {
  border-color: #155eef;
  background: #155eef;
  color: #fff;
}

.status {
  color: #4a5365;
  font-size: 13px;
}
```

- [ ] **Step 4: Run renderer typecheck**

Run:

```powershell
npm run typecheck
```

Expected: PASS.

## Task 8: README and Verification

**Files:**
- Create: `README.md`

- [ ] **Step 1: Write README**

Write `README.md`:

```markdown
# 关机提醒

Windows 11 托盘小软件。到达每天设置的时间后弹窗提醒关机；只有点击“立即关机”才会执行系统关机。如果点击延后或关闭弹窗，默认 5 分钟后再次提醒。

## 开发运行

```powershell
npm install
npm run build
npm run start
```

## 测试

```powershell
npm test
npm run typecheck
```

## 安全说明

- 软件不会在到点后自动关机。
- 只有点击提醒窗口里的“立即关机”才会运行 `shutdown /s /t 0`。
- 测试不会执行真实关机命令。
```

- [ ] **Step 2: Run full automated verification**

Run:

```powershell
npm test
npm run typecheck
npm run build
```

Expected: all commands pass.

- [ ] **Step 3: Manual smoke test**

Run:

```powershell
npm run start
```

Expected:

- Tray icon appears.
- Tray menu can open settings.
- Settings window saves a near-future time.
- Reminder window opens at the configured time.
- Clicking delay closes the window and schedules another reminder.
- Do not click real shutdown unless prepared for the PC to shut down.

## Self-Review

- Spec coverage: the plan covers tray app, settings, scheduled reminder, 5-minute retry, explicit-only shutdown, invalid config fallback, and safe tests.
- Red-flag scan: no banned keywords or unspecified implementation steps remain.
- Type consistency: `AppSettings`, `ReminderScheduler`, `SettingsStore`, `ShutdownService`, and `ClosePcApi` names are consistent across tasks.
- Known constraint: current workspace is not a Git repository, so commit steps are intentionally omitted from task bodies.
