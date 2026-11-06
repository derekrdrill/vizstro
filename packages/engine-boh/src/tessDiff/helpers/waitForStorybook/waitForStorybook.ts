import type { ChildProcess } from 'child_process';

async function waitForStorybook({
  port,
  serverProc,
  timeoutMs,
}: {
  port: number;
  serverProc: ChildProcess;
  timeoutMs: number;
}): Promise<void> {
  const start = Date.now();

  while (Date.now() - start < timeoutMs) {
    if (serverProc.exitCode !== null || serverProc.killed) {
      throw new Error(
        `Storybook server exited before it was ready (code ${serverProc.exitCode ?? 'unknown'})`,
      );
    }

    try {
      const response = await fetch(`http://localhost:${port}`);
      if (response.ok) {
        return;
      }
    } catch {
      // Server not ready yet.
    }

    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  throw new Error('Storybook failed to start within the expected timeout.');
}

export default waitForStorybook;
