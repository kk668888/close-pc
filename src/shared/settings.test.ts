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
    expect(
      normalizeSettings({
        dailyTime: '22:30',
        snoozeMinutes: 10,
        autoShutdownMinutes: 12,
        autoStart: true
      })
    ).toEqual({
      dailyTime: '22:30',
      snoozeMinutes: 10,
      autoShutdownMinutes: 12,
      autoStart: true
    });
  });

  it('falls back to defaults for invalid values', () => {
    expect(
      normalizeSettings({
        dailyTime: '99:99',
        snoozeMinutes: -1,
        autoShutdownMinutes: 0,
        autoStart: 'yes'
      })
    ).toEqual(DEFAULT_SETTINGS);
  });
});
