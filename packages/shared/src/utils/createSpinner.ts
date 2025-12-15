/**
 * Simple spinner implementation that works reliably.
 */
class SimpleSpinner {
  private intervalId: NodeJS.Timeout | null = null;
  private text: string;
  private frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
  private frameIndex = 0;
  private isRunning = false;

  constructor({ text }: { text: string }) {
    this.text = text;
  }

  start(): void {
    if (this.isRunning) {
      return;
    }
    this.isRunning = true;
    this.frameIndex = 0;
    process.stdout.write(`\r${this.frames[0]} ${this.text}`);
    this.intervalId = setInterval(() => {
      this.frameIndex = (this.frameIndex + 1) % this.frames.length;
      process.stdout.write(`\r${this.frames[this.frameIndex]} ${this.text}`);
    }, 100);
  }

  succeed(message?: string): void {
    this.stop();
    const finalMessage = message || this.text;
    process.stdout.write(`\r✔ ${finalMessage}\n`);
  }

  fail(message?: string): void {
    this.stop();
    const finalMessage = message || this.text;
    process.stdout.write(`\r✖ ${finalMessage}\n`);
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
  }
}

/**
 * Creates a simple spinner for long-running operations.
 */
function createSpinner({ text }: { text: string }): SimpleSpinner {
  return new SimpleSpinner({ text });
}

export default createSpinner;
