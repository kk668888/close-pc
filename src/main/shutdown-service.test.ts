import { describe, expect, it, vi } from 'vitest';
import { ShutdownService, createShutdownCommand } from './shutdown-service';

describe('createShutdownCommand', () => {
  it('uses fixed Windows shutdown arguments', () => {
    expect(createShutdownCommand()).toEqual({
      file: 'shutdown',
      args: ['/s', '/t', '0']
    });
  });
});

describe('ShutdownService', () => {
  it('delegates execution without using a shell string', async () => {
    const run = vi.fn().mockResolvedValue(undefined);
    const service = new ShutdownService(run);

    await service.shutdownNow();

    expect(run).toHaveBeenCalledWith('shutdown', ['/s', '/t', '0']);
  });
});
