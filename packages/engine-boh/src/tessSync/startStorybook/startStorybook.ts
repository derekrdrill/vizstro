import { execSync, spawn } from "child_process";
import fs from "fs";
import path from "path";

/**
 * Builds and serves Storybook from the temp tree.
 * Uses Vizstro's own implementation - completely self-contained.
 */
async function startStorybook({
  tmpDir,
  port,
}: {
  tmpDir: string;
  port: number;
}): Promise<number> {
  console.log("[vizstro-baseline] Building Storybook");

  const isPortAvailable = checkPortAvailability({ port });
  if (!isPortAvailable) {
    throw new Error(
      `Port ${port} is in use; set a different port or free the port.`,
    );
  }

  buildStorybook({ tmpDir });
  cacheStoryIndex({ tmpDir });

  console.log(
    `[vizstro-baseline] Serving Storybook from ${tmpDir}/storybook-static on port ${port}`,
  );

  const serverPid = serveStorybook({ tmpDir, port });
  await waitForStorybook({ port });

  return serverPid;
}

/**
 * Checks if the specified port is available.
 */
function checkPortAvailability({ port }: { port: number }): boolean {
  try {
    execSync(`lsof -iTCP:${port} -sTCP:LISTEN`, { stdio: "ignore" });
    return false;
  } catch (error: any) {
    // lsof returns 1 when port is free, other errors are real
    const isPortFree = error.status === 1;
    return isPortFree;
  }
}

/**
 * Builds Storybook using npx (works regardless of package manager).
 */
function buildStorybook({ tmpDir }: { tmpDir: string }): void {
  execSync("npx storybook build", {
    cwd: tmpDir,
    stdio: "inherit",
  });
}

/**
 * Caches the Storybook story index if it exists.
 */
function cacheStoryIndex({ tmpDir }: { tmpDir: string }): void {
  const cachePath = path.join(tmpDir, "vizstro", "story-index-cache.json");
  const storybookStaticIndex = path.join(
    tmpDir,
    "storybook-static",
    "index.json",
  );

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
function serveStorybook({
  tmpDir,
  port,
}: {
  tmpDir: string;
  port: number;
}): number {
  const serverProcess = spawn(
    "npx",
    ["http-server", "storybook-static", "-p", port.toString()],
    {
      cwd: tmpDir,
      stdio: "pipe",
      detached: false,
    },
  );

  return serverProcess.pid || 0;
}

/**
 * Waits for Storybook to be ready at the specified port.
 */
async function waitForStorybook({ port }: { port: number }): Promise<void> {
  const waitOn = require("wait-on");
  await waitOn({
    resources: [`http://localhost:${port}`],
    timeout: 120000,
  });
}

export default startStorybook;

