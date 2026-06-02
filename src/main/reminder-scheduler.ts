import { parseDailyTime } from '../shared/settings.js';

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
