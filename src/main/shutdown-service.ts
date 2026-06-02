import { spawn } from 'node:child_process';

export interface ShutdownCommand {
  file: string;
  args: string[];
}

export type CommandRunner = (file: string, args: string[]) => Promise<void>;

export function createShutdownCommand(): ShutdownCommand {
  return {
    file: 'shutdown',
    args: ['/s', '/t', '0']
  };
}

export function runCommand(file: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(file, args, {
      shell: false,
      windowsHide: true
    });

    child.once('error', reject);
    child.once('exit', (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(`${file} exited with code ${code ?? 'unknown'}`));
    });
  });
}

export class ShutdownService {
  constructor(private readonly runner: CommandRunner = runCommand) {}

  async shutdownNow(): Promise<void> {
    const command = createShutdownCommand();
    await this.runner(command.file, command.args);
  }
}
