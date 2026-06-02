import type { AppSettings } from './settings.js';

export interface ClosePcApi {
  getSettings: () => Promise<AppSettings>;
  saveSettings: (settings: AppSettings) => Promise<AppSettings>;
  shutdownNow: () => Promise<void>;
  snooze: () => Promise<void>;
  getWindowKind: () => Promise<'settings' | 'reminder'>;
}
