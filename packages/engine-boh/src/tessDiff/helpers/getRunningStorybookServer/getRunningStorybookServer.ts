import { execSync, spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
// @ts-expect-error - wait-on doesn't have TypeScript types
import waitOn from 'wait-on';
import bistroFormatter from '@vizstro/shared/dist/utils/bistroFormatter.js';

/**
 * Checks if Storybook is already running on the specified port.
 * Verifies both that the port is in use and that Storybook is responding.
 */
async function isStorybookRunning({ port }: { port: number }): Promise<boolean> {
  try {
    execSync(`lsof -iTCP:${port} -sTCP:LISTEN`, { stdio: 'ignore' });
    // Port is in use, verify it's actually Storybook by checking if it responds
    const isStorybookResponding = await checkStorybookResponse({ port });
    return isStorybookResponding;
  } catch {
    return false;
  }
}

/**
 * Checks if Storybook is actually responding on the port (not just that port is in use).
 */
async function checkStorybookResponse({ port }: { port: number }): Promise<boolean> {
  try {
    await waitOn({
      resources: [`http://localhost:${port}/iframe.html`],
      timeout: 2000,
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Checks if Storybook static build exists.
 */
function hasStorybookBuild({ projectRoot }: { projectRoot: string }): boolean {
  const staticPath = path.join(projectRoot, 'storybook-static', 'index.json');
  return fs.existsSync(staticPath);
}

/**
 * Builds Storybook using npx (works regardless of package manager).
 */
function buildStorybook({ projectRoot }: { projectRoot: string }): void {
  try {
    execSync('npx storybook build', {
      cwd: projectRoot,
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
 * Serves Storybook static build using http-server.
 */
function serveStorybook({ port, projectRoot }: { port: number; projectRoot: string }): number {
  const serverProcess = spawn('npx', ['http-server', 'storybook-static', '-p', port.toString()], {
    cwd: projectRoot,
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

/**
 * Gets a running Storybook server on the specified port.
 * If not running, builds and serves it automatically.
 * Returns the server PID if we started it, null if it was already running.
 */
async function getRunningStorybookServer({
  bistroMode = false,
  port,
  projectRoot,
}: {
  bistroMode?: boolean;
  port: number;
  projectRoot: string;
}): Promise<number | null> {
  const isRunning = await isStorybookRunning({ port });

  if (isRunning) {
    return null; // Already running, we didn't start it
  }

  // Check if port is in use by something else (not Storybook)
  const isPortInUse = checkPortInUse({ port });
  if (isPortInUse) {
    throw new Error(
      `Port ${port} is in use but Storybook is not responding. Please free the port or use a different port.`,
    );
  }

  // Check if static build exists, if not, build it
  const hasBuild = hasStorybookBuild({ projectRoot });

  if (!hasBuild) {
    console.log(
      bistroFormatter.middle({
        bistroMode,
        emoji: '🏗️',
        message: 'Building Storybook...',
      }),
    );
    buildStorybook({ projectRoot });
  }

  // Serve the static build
  console.log(
    bistroFormatter.middle({
      bistroMode,
      emoji: '🍽️',
      message: `Serving Storybook on port ${port}...`,
    }),
  );

  const serverPid = serveStorybook({ port, projectRoot });
  await waitForStorybook({ port });

  return serverPid;
}

/**
 * Checks if a port is in use (regardless of what's using it).
 */
function checkPortInUse({ port }: { port: number }): boolean {
  try {
    execSync(`lsof -iTCP:${port} -sTCP:LISTEN`, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

export default getRunningStorybookServer;
