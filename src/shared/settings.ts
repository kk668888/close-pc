export interface AppSettings {
  dailyTime: string;
  snoozeMinutes: number;
  autoShutdownMinutes: number;
  autoStart: boolean;
}

export interface ParsedDailyTime {
  hours: number;
  minutes: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  dailyTime: '23:00',
  snoozeMinutes: 5,
  autoShutdownMinutes: 5,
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
  const dailyTime =
    typeof candidate.dailyTime === 'string' && parseDailyTime(candidate.dailyTime)
      ? candidate.dailyTime
      : DEFAULT_SETTINGS.dailyTime;
  const snoozeMinutes =
    typeof candidate.snoozeMinutes === 'number' &&
    Number.isInteger(candidate.snoozeMinutes) &&
    candidate.snoozeMinutes > 0 &&
    candidate.snoozeMinutes <= 60
      ? candidate.snoozeMinutes
      : DEFAULT_SETTINGS.snoozeMinutes;
  const autoShutdownMinutes =
    typeof candidate.autoShutdownMinutes === 'number' &&
    Number.isInteger(candidate.autoShutdownMinutes) &&
    candidate.autoShutdownMinutes > 0 &&
    candidate.autoShutdownMinutes <= 120
      ? candidate.autoShutdownMinutes
      : DEFAULT_SETTINGS.autoShutdownMinutes;
  const autoStart = typeof candidate.autoStart === 'boolean' ? candidate.autoStart : DEFAULT_SETTINGS.autoStart;

  return {
    dailyTime,
    snoozeMinutes,
    autoShutdownMinutes,
    autoStart
  };
}
