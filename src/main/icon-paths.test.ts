import { describe, expect, it } from 'vitest';
import { getAppIconPath } from './icon-paths';

describe('getAppIconPath', () => {
  it('resolves the packaged Windows icon from the compiled main directory', () => {
    const iconPath = getAppIconPath('E:\\Project\\app\\dist\\main');

    expect(iconPath.replace(/\\/g, '/')).toBe('E:/Project/app/dist/assets/shutdown-icon.ico');
  });
});
