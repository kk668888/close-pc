import { describe, expect, it } from 'vitest';
import { getPreloadPath } from './window-paths';

describe('getPreloadPath', () => {
  it('uses a CommonJS preload file so Electron can inject the bridge', () => {
    expect(getPreloadPath('C:\\app\\dist\\main')).toBe('C:\\app\\dist\\main\\preload.cjs');
  });
});
