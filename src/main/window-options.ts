import type { BrowserWindow, BrowserWindowConstructorOptions } from 'electron';
import { getAppIconPath } from './icon-paths.js';
import { getPreloadPath } from './window-paths.js';

export type WindowKind = 'settings' | 'reminder';

export type ReminderWindowActivator = Pick<BrowserWindow, 'setAlwaysOnTop' | 'show' | 'focus'>;

export function createWindowOptions(kind: WindowKind, mainDirname: string): BrowserWindowConstructorOptions {
  const isReminder = kind === 'reminder';

  return {
    width: isReminder ? 460 : 420,
    height: isReminder ? 300 : 390,
    resizable: false,
    minimizable: !isReminder,
    maximizable: false,
    alwaysOnTop: isReminder,
    focusable: true,
    title: isReminder ? '该关闭电脑了' : '关机提醒设置',
    icon: getAppIconPath(mainDirname),
    webPreferences: {
      preload: getPreloadPath(mainDirname),
      contextIsolation: true,
      nodeIntegration: false
    }
  };
}

export function activateReminderWindow(window: ReminderWindowActivator): void {
  window.setAlwaysOnTop(true, 'screen-saver');
  window.show();
  window.focus();
}
