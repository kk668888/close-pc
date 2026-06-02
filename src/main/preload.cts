import { contextBridge, ipcRenderer } from 'electron';
import type { AppSettings } from '../shared/settings.js';
import type { ClosePcApi } from '../shared/api.js';

const api: ClosePcApi = {
  getSettings: () => ipcRenderer.invoke('settings:get') as Promise<AppSettings>,
  saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings) as Promise<AppSettings>,
  shutdownNow: () => ipcRenderer.invoke('reminder:shutdown-now') as Promise<void>,
  snooze: () => ipcRenderer.invoke('reminder:snooze') as Promise<void>,
  getWindowKind: () => ipcRenderer.invoke('window:kind') as Promise<'settings' | 'reminder'>
};

contextBridge.exposeInMainWorld('closePc', api);
