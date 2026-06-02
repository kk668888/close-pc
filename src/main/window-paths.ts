import { join } from 'node:path';

export function getPreloadPath(baseDir: string): string {
  return join(baseDir, 'preload.cjs');
}
