import { describe, expect, it, vi } from 'vitest';
import { ReminderScheduler, calculateNextDailyReminder } from './reminder-scheduler';

describe('calculateNextDailyReminder', () => {
  it('returns today when the configured time is still ahead', () => {
    const now = new Date(2026, 5, 1, 20, 0, 0, 0);
    const next = calculateNextDailyReminder(now, '23:00');

    expect(next.getFullYear()).toBe(2026);
    expect(next.getMonth()).toBe(5);
    expect(next.getDate()).toBe(1);
    expect(next.getHours()).toBe(23);
    expect(next.getMinutes()).toBe(0);
  });

  it('returns tomorrow when the configured time has already passed', () => {
    const now = new Date(2026, 5, 1, 23, 30, 0, 0);
    const next = calculateNextDailyReminder(now, '23:00');

    expect(next.getFullYear()).toBe(2026);
    expect(next.getMonth()).toBe(5);
    expect(next.getDate()).toBe(2);
    expect(next.getHours()).toBe(23);
    expect(next.getMinutes()).toBe(0);
  });
});

describe('ReminderScheduler', () => {
  it('schedules a snooze using the configured minutes', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 1, 22, 0, 0, 0));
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
