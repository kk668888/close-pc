import { describe, expect, it, vi } from 'vitest';
import { activateReminderWindow, createWindowOptions } from './window-options';

describe('createWindowOptions', () => {
  it('keeps the settings window as a normal application window', () => {
    const options = createWindowOptions('settings', 'C:\\app\\dist\\main');

    expect(options.alwaysOnTop).toBe(false);
    expect(options.focusable).toBe(true);
    expect(options.width).toBe(420);
    expect(options.height).toBe(390);
  });

  it('creates reminder windows as always-on-top focused windows', () => {
    const options = createWindowOptions('reminder', 'C:\\app\\dist\\main');

    expect(options.alwaysOnTop).toBe(true);
    expect(options.focusable).toBe(true);
    expect(options.width).toBe(460);
    expect(options.height).toBe(300);
  });
});

describe('activateReminderWindow', () => {
  it('raises the reminder window above other applications and focuses it', () => {
    const window = {
      setAlwaysOnTop: vi.fn(),
      show: vi.fn(),
      focus: vi.fn()
    };

    activateReminderWindow(window);

    expect(window.setAlwaysOnTop).toHaveBeenCalledWith(true, 'screen-saver');
    expect(window.show).toHaveBeenCalledTimes(1);
    expect(window.focus).toHaveBeenCalledTimes(1);
  });
});
