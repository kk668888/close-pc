import { describe, expect, it, vi } from 'vitest';
import { applyAutoStart, createLoginItemSettings } from './auto-start';

describe('createLoginItemSettings', () => {
  it('enables Windows login startup when autoStart is true', () => {
    expect(createLoginItemSettings(true)).toEqual({
      openAtLogin: true,
      openAsHidden: false
    });
  });

  it('disables Windows login startup when autoStart is false', () => {
    expect(createLoginItemSettings(false)).toEqual({
      openAtLogin: false,
      openAsHidden: false
    });
  });
});

describe('applyAutoStart', () => {
  it('passes normalized login item settings to Electron', () => {
    const setLoginItemSettings = vi.fn();

    applyAutoStart(true, setLoginItemSettings);

    expect(setLoginItemSettings).toHaveBeenCalledWith({
      openAtLogin: true,
      openAsHidden: false
    });
  });
});
