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

  await buildStorybook({ tmpDir });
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
 * Pro tier: Uses build cache for faster rebuilds.
 * Free tier: Standard build (still fast and reliable).
 * Suppresses verbose output, only shows errors.
 * Uses spawn instead of execSync to allow spinner animation during the operation.
 */
async function buildStorybook({ tmpDir }: { tmpDir: string }): Promise<void> {
  return new Promise((resolve, reject) => {
    // Storybook build (both tiers use standard build - Storybook handles caching internally)
    const proc = spawn('npx', ['storybook', 'build'], {
      cwd: tmpDir,
      env: {
        ...process.env,
        // Suppress webpack progress output
        WEBPACK_PROGRESS: 'false',
      },
      stdio: ['ignore', 'pipe', 'pipe'], // Suppress verbose output
    });

    let stdout = '';
    let stderr = '';

    proc.stdout?.on('data', data => {
      const output = data.toString();
      stdout += output;
      // Filter out webpack progress messages (they're verbose and not useful)
      if (!output.includes('[webpack.Progress]')) {
        // Only show non-progress output if it's an error or warning
        if (
          output.includes('Error') ||
          output.includes('error') ||
          output.includes('Warning') ||
          output.includes('warning')
        ) {
          console.error(output);
        }
      }
    });

    proc.stderr?.on('data', data => {
      const output = data.toString();
      stderr += output;
      // Filter out webpack progress messages
      if (!output.includes('[webpack.Progress]')) {
        // Show errors and warnings
        if (
          output.includes('Error') ||
          output.includes('error') ||
          output.includes('Warning') ||
          output.includes('warning')
        ) {
          console.error(output);
        }
      }
    });

    proc.on('close', code => {
      if (code !== 0) {
        // On failure, show the actual error (filtered output)
        const errorOutput = stderr || stdout;
        if (errorOutput) {
          // Filter out progress messages and show actual errors
          const errors = errorOutput
            .split('\n')
            .filter(
              line =>
                !line.includes('[webpack.Progress]') &&
                (line.includes('Error') || line.includes('error') || line.trim().length > 0),
            )
            .join('\n');
          if (errors.trim()) {
            console.error('\n❌ Storybook build errors:');
            console.error(errors);
          }
        }
        reject(new Error(`storybook build failed with code ${code}`));
      } else {
        resolve();
      }
    });

    proc.on('error', error => {
      reject(error);
    });
  });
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
