import { execSync } from "child_process";
import fs from "fs";
import path from "path";

/**
 * Runs VRT update against the temp Storybook.
 * Uses Vizstro's own tessDiff implementation (will be implemented next).
 * For now, uses Playwright directly with Vizstro's configuration.
 */
async function runVrtUpdate({
  tmpDir,
  port,
}: {
  tmpDir: string;
  port: number;
}): Promise<void> {
  console.log(`[vizstro-baseline] Running VRT update`);

  // TODO: Once tessDiff is implemented, use it here instead
  // This will be: await tessDiff({ projectRoot: tmpDir, update: true, port, ... })

  const config = getTempConfig({ tmpDir });
  const baselineDir = getBaselineDir({ tmpDir, config });
  const testResultsDir = getTestResultsDir({ tmpDir });

  ensureDirectoriesExist({ baselineDir, testResultsDir });

  const playwrightConfig = createPlaywrightConfig({
    baselineDir,
    testResultsDir,
    tmpDir,
  });
  const configPath = writePlaywrightConfig({ tmpDir, config: playwrightConfig });

  runPlaywrightTests({ tmpDir, configPath, port });

  // Clean up temp config
  fs.unlinkSync(configPath);
}

/**
 * Gets the temp tree config if it exists.
 */
function getTempConfig({
  tmpDir,
}: {
  tmpDir: string;
}): Record<string, any> | null {
  const tempConfigPath = path.join(tmpDir, "vizstro.config.json");
  const hasConfig = fs.existsSync(tempConfigPath);

  if (!hasConfig) {
    return null;
  }

  const configContent = fs.readFileSync(tempConfigPath, "utf8");
  return JSON.parse(configContent);
}

/**
 * Gets the baseline directory path from config or defaults.
 */
function getBaselineDir({
  tmpDir,
  config,
}: {
  tmpDir: string;
  config: Record<string, any> | null;
}): string {
  const defaultBaselineDir = path.join(tmpDir, "vizstro", "baselines");

  if (!config || !config.baselineDir) {
    return defaultBaselineDir;
  }

  return path.join(tmpDir, config.baselineDir);
}

/**
 * Gets the test results directory path.
 */
function getTestResultsDir({ tmpDir }: { tmpDir: string }): string {
  return path.join(tmpDir, "vizstro", "test-results");
}

/**
 * Ensures required directories exist.
 */
function ensureDirectoriesExist({
  baselineDir,
  testResultsDir,
}: {
  baselineDir: string;
  testResultsDir: string;
}): void {
  fs.mkdirSync(baselineDir, { recursive: true });
  fs.mkdirSync(testResultsDir, { recursive: true });
}

/**
 * Creates a Playwright config for Vizstro's test execution.
 */
function createPlaywrightConfig({
  baselineDir,
  testResultsDir,
  tmpDir,
}: {
  baselineDir: string;
  testResultsDir: string;
  tmpDir: string;
}): Record<string, any> {
  return {
    outputDir: testResultsDir,
    snapshotDir: baselineDir,
    snapshotPathTemplate: "{snapshotDir}/{arg}-{platform}{ext}",
    testDir: tmpDir,
    testMatch: "**/*.visual.test.ts",
    projects: [
      {
        name: "chromium",
        use: {
          viewport: { width: 1280, height: 720 },
        },
      },
    ],
  };
}

/**
 * Writes the Playwright config to a temporary file.
 */
function writePlaywrightConfig({
  tmpDir,
  config,
}: {
  tmpDir: string;
  config: Record<string, any>;
}): string {
  const configPath = path.join(tmpDir, "playwright.config.vizstro.js");
  const configContent = `module.exports = ${JSON.stringify(config, null, 2)};`;

  fs.writeFileSync(configPath, configContent);
  return configPath;
}

/**
 * Runs Playwright tests with update flag.
 */
function runPlaywrightTests({
  tmpDir,
  configPath,
  port,
}: {
  tmpDir: string;
  configPath: string;
  port: number;
}): void {
  execSync(`npx playwright test --config="${configPath}" --update-snapshots`, {
    cwd: tmpDir,
    stdio: "inherit",
    env: {
      ...process.env,
      VRT_STORYBOOK_PORT: port.toString(),
    },
  });
}

export default runVrtUpdate;

