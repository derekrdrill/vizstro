/**
 * Options for running tessSync.
 */
type TessSyncOptions = {
  baselineRef?: string;
  bistroMode?: boolean;
  projectRoot?: string;
  skipStatusCheck?: boolean;
  storybookPort?: number;
};

/**
 * Configuration from temp tree (may not exist).
 */
type TempConfig = {
  baselineDir?: string;
  [key: string]: unknown;
};

/**
 * Playwright configuration for VRT update.
 */
type PlaywrightConfig = {
  outputDir: string;
  projects: Array<{
    name: string;
    use: {
      viewport: { height: number; width: number };
    };
  }>;
  snapshotDir: string;
  snapshotPathTemplate: string;
  testDir: string;
  testMatch: string;
};

/**
 * Cleanup function arguments.
 */
type CleanupArgs = {
  serverPid: number | null;
  tmpDir: string;
};

export type { CleanupArgs, PlaywrightConfig, TempConfig, TessSyncOptions };
