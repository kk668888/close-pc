const MINUTE_MS = 60 * 1000;

export type AutoShutdownDueHandler = () => void;

export class AutoShutdownTimer {
  private timer: NodeJS.Timeout | null = null;

  constructor(private readonly onDue: AutoShutdownDueHandler) {}

  start(minutes: number): void {
    this.stop();
    this.timer = setTimeout(() => {
      this.timer = null;
      this.onDue();
    }, minutes * MINUTE_MS);
  }

  stop(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
