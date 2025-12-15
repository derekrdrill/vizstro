import { execSync, spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
// @ts-expect-error - wait-on doesn't have TypeScript types
import waitOn from 'wait-on';

/**
 * Builds and serves Storybook from the temp tree.
 * Uses Vizstro's own implementation - completely self-contained.
 */
async function startStorybook({ port, tmpDir }: { tmpDir: string; port: number }): Promise<number> {
  const isPortAvailable = checkPortAvailability({ port });
  if (!isPortAvailable) {
    throw new Error(`Port ${port} is in use; set a different port or free the port.`);
  }

  buildStorybook({ tmpDir });
  cacheStoryIndex({ tmpDir });

  const serverPid = serveStorybook({ port, tmpDir });
  await waitForStorybook({ port });

  return serverPid;
}

/**
 * Checks if the specified port is available.
 */
function checkPortAvailability({ port }: { port: number }): boolean {
  try {
    execSync(`lsof -iTCP:${port} -sTCP:LISTEN`, { stdio: 'ignore' });
    return false;
  } catch (error: unknown) {
    // lsof returns 1 when port is free, other errors are real
    const isErrorObject = error && typeof error === 'object' && 'status' in error;
    if (!isErrorObject) {
      return false;
    }

    const errorStatus = (error as { status: number }).status;
    const hasPortFreeStatus = errorStatus === 1;
    return hasPortFreeStatus;
  }
}

/**
 * Builds Storybook using npx (works regardless of package manager).
 * Suppresses verbose output, only shows errors.
 */
function buildStorybook({ tmpDir }: { tmpDir: string }): void {
  try {
    execSync('npx storybook build', {
      cwd: tmpDir,
      stdio: 'pipe', // Suppress verbose output
    });
  } catch (error) {
    // On error, show the output
    if (error instanceof Error && 'stdout' in error) {
      const stdout = (error as { stdout?: Buffer }).stdout;
      const stderr = (error as { stderr?: Buffer }).stderr;
      if (stdout) {
        console.error(stdout.toString());
      }
      if (stderr) {
        console.error(stderr.toString());
      }
    }
    throw error;
  }
}

/**
 * Caches the Storybook story index if it exists.
 */
function cacheStoryIndex({ tmpDir }: { tmpDir: string }): void {
  const cachePath = path.join(tmpDir, 'vizstro', 'story-index-cache.json');
  const storybookStaticIndex = path.join(tmpDir, 'storybook-static', 'index.json');

  const hasStorybookIndex = fs.existsSync(storybookStaticIndex);
  if (!hasStorybookIndex) {
    return;
  }

  fs.mkdirSync(path.dirname(cachePath), { recursive: true });
  fs.copyFileSync(storybookStaticIndex, cachePath);
}

/**
 * Starts http-server to serve Storybook and returns the process PID.
 */
function serveStorybook({ port, tmpDir }: { tmpDir: string; port: number }): number {
  const serverProcess = spawn('npx', ['http-server', 'storybook-static', '-p', port.toString()], {
    cwd: tmpDir,
    detached: false,
    stdio: 'pipe',
  });

  return serverProcess.pid || 0;
}

/**
 * Waits for Storybook to be ready at the specified port.
 */
async function waitForStorybook({ port }: { port: number }): Promise<void> {
  await waitOn({
    resources: [`http://localhost:${port}`],
    timeout: 120000,
  });
}

export default startStorybook;
