import { app, BrowserWindow, dialog, ipcMain, Menu, nativeImage, Tray } from 'electron';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { AppSettings } from '../shared/settings.js';
import { applyAutoStart } from './auto-start.js';
import { AutoShutdownTimer } from './auto-shutdown-timer.js';
import { getAppIconPath } from './icon-paths.js';
import { ReminderScheduler } from './reminder-scheduler.js';
import { SettingsStore } from './settings-store.js';
import { ShutdownService } from './shutdown-service.js';
import { getPreloadPath } from './window-paths.js';
import { activateReminderWindow, createWindowOptions, type WindowKind } from './window-options.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

let tray: Tray | null = null;
let settingsWindow: BrowserWindow | null = null;
let reminderWindow: BrowserWindow | null = null;
let reminderCloseIsHandled = false;
let isQuitting = false;
let settingsStore: SettingsStore;
let settings: AppSettings;
let scheduler: ReminderScheduler;
let autoShutdownTimer: AutoShutdownTimer;

const hasSingleInstanceLock = app.requestSingleInstanceLock();

if (!hasSingleInstanceLock) {
  app.quit();
}

function rendererUrl(kind: WindowKind): string {
  const indexPath = join(__dirname, '../renderer/index.html');
  return `${pathToFileURL(indexPath).toString()}?window=${kind}`;
}

function createTrayIcon() {
  const icon = nativeImage.createFromPath(getAppIconPath(__dirname));
  if (!icon.isEmpty()) {
    return icon;
  }

  const svg = `
    <svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
      <rect width="32" height="32" rx="7" fill="#155EEF"/>
      <path d="M16 7v9" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
      <path d="M10.5 10.5a9 9 0 1 0 11 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    </svg>`;

  return nativeImage.createFromDataURL(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
}

function createWindow(kind: WindowKind): BrowserWindow {
  const window = new BrowserWindow({
    ...createWindowOptions(kind, __dirname),
    width: kind === 'settings' ? 420 : 460,
    height: kind === 'settings' ? 390 : 300,
    resizable: false,
    minimizable: kind === 'settings',
    maximizable: false,
    alwaysOnTop: kind === 'reminder',
    focusable: true,
    title: kind === 'settings' ? '关机提醒设置' : '该关闭电脑了',
    icon: getAppIconPath(__dirname),
    webPreferences: {
      preload: getPreloadPath(__dirname),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  void window.loadURL(rendererUrl(kind));
  if (kind === 'reminder') {
    activateReminderWindow(window);
  }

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

  reminderCloseIsHandled = false;
  autoShutdownTimer.start(settings.autoShutdownMinutes);
  reminderWindow = createWindow('reminder');
  reminderWindow.on('close', () => {
    if (!isQuitting && !reminderCloseIsHandled) {
      autoShutdownTimer.stop();
      scheduler.snooze(settings.snoozeMinutes);
      reminderCloseIsHandled = true;
    }
  });
  reminderWindow.on('closed', () => {
    autoShutdownTimer.stop();
    reminderWindow = null;
  });
}

async function shutdownFromReminder(): Promise<void> {
  try {
    reminderCloseIsHandled = true;
    autoShutdownTimer.stop();
    await new ShutdownService().shutdownNow();
  } catch (error) {
    await dialog.showMessageBox({
      type: 'error',
      title: '关机失败',
      message: error instanceof Error ? error.message : '未知错误'
    });
  }
}

function createTray(): void {
  tray = new Tray(createTrayIcon());
  tray.setToolTip('关机提醒');
  tray.on('click', showSettingsWindow);
  tray.on('double-click', showSettingsWindow);
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: '设置提醒时间', click: showSettingsWindow },
      { label: '立即显示提醒', click: showReminderWindow },
      { type: 'separator' },
      {
        label: '退出',
        click: () => {
          isQuitting = true;
          app.quit();
        }
      }
    ])
  );
}

function registerIpc(): void {
  ipcMain.handle('settings:get', () => settings);
  ipcMain.handle('settings:save', async (_event, nextSettings: AppSettings) => {
    settings = await settingsStore.save(nextSettings);
    applyAutoStart(settings.autoStart, app.setLoginItemSettings.bind(app));
    scheduler.start(settings.dailyTime);
    return settings;
  });
  ipcMain.handle('window:kind', (event) => {
    const sender = BrowserWindow.fromWebContents(event.sender);
    return sender === reminderWindow ? 'reminder' : 'settings';
  });
  ipcMain.handle('reminder:snooze', () => {
    reminderCloseIsHandled = true;
    autoShutdownTimer.stop();
    scheduler.snooze(settings.snoozeMinutes);
    reminderWindow?.close();
  });
  ipcMain.handle('reminder:shutdown-now', async () => {
    try {
      reminderCloseIsHandled = true;
      autoShutdownTimer.stop();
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
  if (!hasSingleInstanceLock) {
    return;
  }

  settingsStore = new SettingsStore(app.getPath('userData'));
  settings = await settingsStore.load();
  applyAutoStart(settings.autoStart, app.setLoginItemSettings.bind(app));
  scheduler = new ReminderScheduler(showReminderWindow);
  autoShutdownTimer = new AutoShutdownTimer(() => {
    void shutdownFromReminder();
  });
  scheduler.start(settings.dailyTime);
  registerIpc();
  createTray();
  showSettingsWindow();
});

app.on('second-instance', () => {
  showSettingsWindow();
});

app.on('window-all-closed', () => {
  // Keep the app alive in the system tray after windows are closed.
});

app.on('before-quit', () => {
  isQuitting = true;
  scheduler?.stop();
  autoShutdownTimer?.stop();
});
