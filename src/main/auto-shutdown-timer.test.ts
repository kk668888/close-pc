import { describe, expect, it, vi } from 'vitest';
import { AutoShutdownTimer } from './auto-shutdown-timer';

describe('AutoShutdownTimer', () => {
  it('runs the handler after the configured number of minutes', () => {
    vi.useFakeTimers();
    const onDue = vi.fn();
    const timer = new AutoShutdownTimer(onDue);

    timer.start(3);
    vi.advanceTimersByTime(3 * 60 * 1000 - 1);
    expect(onDue).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onDue).toHaveBeenCalledTimes(1);

    timer.stop();
    vi.useRealTimers();
  });

  it('does not run the handler after being stopped', () => {
    vi.useFakeTimers();
    const onDue = vi.fn();
    const timer = new AutoShutdownTimer(onDue);

    timer.start(2);
    timer.stop();
    vi.advanceTimersByTime(2 * 60 * 1000);

    expect(onDue).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('replaces an existing countdown when started again', () => {
    vi.useFakeTimers();
    const onDue = vi.fn();
    const timer = new AutoShutdownTimer(onDue);

    timer.start(5);
    vi.advanceTimersByTime(2 * 60 * 1000);
    timer.start(4);
    vi.advanceTimersByTime(3 * 60 * 1000 + 59 * 1000);
    expect(onDue).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1000);
    expect(onDue).toHaveBeenCalledTimes(1);

    timer.stop();
    vi.useRealTimers();
  });
});
