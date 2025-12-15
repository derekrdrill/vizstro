/**
 * Simple spinner implementation that works reliably.
 * Note: Spinner animation may pause during blocking operations (like execSync),
 * but will resume when the event loop is free again.
 */
class SimpleSpinner {
  private intervalId: NodeJS.Timeout | null = null;
  private text: string;
  private frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
  private frameIndex = 0;
  private isRunning = false;
  private lastWrite = '';

  constructor({ text }: { text: string }) {
    this.text = text;
  }

  start(): void {
    if (this.isRunning) {
      return;
    }
    this.isRunning = true;
    this.frameIndex = 0;
    this.lastWrite = `${this.frames[0]} ${this.text}`;
    process.stdout.write(`\r${this.lastWrite}`);

    // Use setImmediate to ensure the first frame is written before starting the interval
    setImmediate(() => {
      this.intervalId = setInterval(() => {
        this.frameIndex = (this.frameIndex + 1) % this.frames.length;
        this.lastWrite = `${this.frames[this.frameIndex]} ${this.text}`;
        process.stdout.write(`\r${this.lastWrite}`);
      }, 80); // Slightly faster animation
    });
  }

  succeed(message?: string): void {
    this.stop();
    const finalMessage = message || this.text;
    // Clear the line and write success message
    process.stdout.write(`\r${' '.repeat(this.lastWrite.length)}\r✔ ${finalMessage}\n`);
  }

  fail(message?: string): void {
    this.stop();
    const finalMessage = message || this.text;
    // Clear the line and write failure message
    process.stdout.write(`\r${' '.repeat(this.lastWrite.length)}\r✖ ${finalMessage}\n`);
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
  }

  clear(): void {
    this.stop();
    // Clear the line without printing anything
    process.stdout.write(`\r${' '.repeat(this.lastWrite.length)}\r`);
  }
}

/**
 * Creates a simple spinner for long-running operations.
 */
function createSpinner({ text }: { text: string }): SimpleSpinner {
  return new SimpleSpinner({ text });
}

export default createSpinner;
