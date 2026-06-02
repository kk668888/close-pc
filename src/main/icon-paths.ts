import { join } from 'node:path';

export function getAppIconPath(mainDir: string): string {
  return join(mainDir, '../assets/shutdown-icon.ico');
}
